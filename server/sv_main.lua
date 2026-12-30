local QBCore = exports['qb-core']:GetCoreObject()

-- Convierte lo que devuelve la base de datos (1/0, true/false o "1"/"0") en un booleano estricto.
local function dbBool(value)
    return value == true or value == 1 or value == '1' or tonumber(value) == 1
end

local function srvCfg(key, default)
    local value = ServerConfig and ServerConfig[key]
    if value == nil then
        return default
    end
    return value
end

local scheduledRestartAt = 0
local currentBlackout = false

-- ==========================================================
-- ESTADO POR JUGADOR (se limpia al desconectarse)
-- ==========================================================
local ActivePhone = {} -- [src] = imei del móvil que tiene abierto ahora mismo
local UnlockedPhones = {} -- [src] = { [imei] = true } móviles que ha desbloqueado en esta sesión
local PinAttempts = {} -- [imei] = { fails = n, lockouts = n, lockedUntil = os.time() }
local RateLimits = {} -- [src] = { [accion] = GetGameTimer() }
local SnakeSessions = {} -- [src] = os.time() al empezar partida

AddEventHandler('playerDropped', function()
    local src = source
    local oldImei = ActivePhone[src]
    ActivePhone[src] = nil
    UnlockedPhones[src] = nil
    RateLimits[src] = nil
    SnakeSessions[src] = nil
    if oldImei and ImeiOnlineCache and ImeiOnlineCache[oldImei] then
        ImeiOnlineCache[oldImei] = nil
    end
end)

-- ==========================================================
-- UTILS
-- ==========================================================
local function debugPrint(msg)
    if Config.debug then
        print('^3[DP-Phone] ^7' .. msg .. '^0')
    end
end

local function warnPrint(src, msg)
    print(('^1[DP-Phone] %s (id %s): %s^0'):format(GetPlayerName(src) or '?', tostring(src), msg))
end

-- true si el jugador ha repetido la misma acción hace menos de `ms` milisegundos
local function rateLimited(src, action, ms)
    local now = GetGameTimer()
    RateLimits[src] = RateLimits[src] or {}
    local last = RateLimits[src][action]
    if last and now - last < ms then
        return true
    end
    RateLimits[src][action] = now
    return false
end

local function isAdmin(src)
    if IsPlayerAceAllowed(src, 'command') then
        return true
    end
    for _, perm in ipairs(srvCfg('adminPermissions', {'god', 'admin'})) do
        if QBCore.Functions.HasPermission(src, perm) then
            return true
        end
    end
    return false
end

local function isValidString(value, minLen, maxLen)
    return type(value) == 'string' and #value >= minLen and #value <= maxLen
end

-- Busca en el inventario del jugador el móvil con ese IMEI (nil si no lo lleva encima)
local function findPhoneItem(src, imei)
    if not isValidString(imei, 1, 50) then
        return nil
    end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return nil
    end
    for _, it in pairs(Player.PlayerData.items or {}) do
        if it and it.name == Config.itemName and it.info and it.info.imei == imei then
            return it
        end
    end
    return nil
end

local function isUnlocked(src, imei)
    return UnlockedPhones[src] ~= nil and UnlockedPhones[src][imei] == true
end

local function markUnlocked(src, imei)
    UnlockedPhones[src] = UnlockedPhones[src] or {}
    UnlockedPhones[src][imei] = true
end

local function getStoredPin(imei)
    local pin = MySQL.scalar.await('SELECT pin FROM dp_phone_hardware WHERE imei = ? LIMIT 1', {imei})
    if pin == nil or pin == '' then
        return nil
    end
    return tostring(pin)
end

-- Puede ver/cambiar el contenido del móvil: lo lleva encima y, si tiene PIN, lo ha desbloqueado
local function canUsePhone(src, imei)
    if not findPhoneItem(src, imei) then
        return false
    end
    if isUnlocked(src, imei) then
        return true
    end
    if not getStoredPin(imei) then
        markUnlocked(src, imei)
        return true
    end
    return false
end

-- IMEI del móvil que el jugador tiene abierto, solo si sigue llevándolo encima y está desbloqueado.
-- (Antes se cogía el PRIMER móvil del inventario: con dos móviles, notas y fotos iban al que no era.)
local function getUsableActiveImei(src)
    local imei = ActivePhone[src]
    if imei and canUsePhone(src, imei) then
        return imei
    end
    return nil
end

-- Genera un IMEI que no exista ya (lo reserva en la base de datos en el mismo paso)
local function generateImei()
    for _ = 1, 50 do
        local imei = ('IMEI-%05d%s%s'):format(math.random(11111, 99999), string.char(math.random(65, 90)),
            string.char(math.random(65, 90)))
        local affected = MySQL.update.await('INSERT IGNORE INTO dp_phone_hardware (imei, is_configured) VALUES (?, 0)',
            {imei})
        if affected and affected > 0 then
            return imei
        end
    end
    return nil
end

-- Genera un número tipo XXX-XXXX-XXX único
local function generateSimNumber()
    local number
    local exists = true
    while exists do
        number = string.format('%03d-%04d-%03d', math.random(100, 999), math.random(1000, 9999), math.random(100, 999))
        exists = MySQL.scalar.await('SELECT 1 FROM dp_phone_sim WHERE sim_number = ?', {number}) ~= nil
    end
    return number
end

local function columnExists(tableName, columnName)
    return (MySQL.scalar.await([[
        SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
    ]], {tableName, columnName}) or 0) > 0
end

-- ==========================================================
-- 1. INYECCIÓN DE BASE DE DATOS
-- ==========================================================
CreateThread(function()
    Wait(500)

    -- Hardware del teléfono
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_hardware` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `imei` varchar(50) NOT NULL UNIQUE,
            `pin` varchar(64) DEFAULT NULL,
            `faceid` tinyint(1) DEFAULT 0,
            `fingerprint` tinyint(1) DEFAULT 0,
            `settings` LONGTEXT DEFAULT NULL,
            `installed_apps` LONGTEXT DEFAULT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- MIGRACIONES SEGURAS (solo si falta algo)
    if not columnExists('dp_phone_hardware', 'is_configured') then
        MySQL.query.await('ALTER TABLE `dp_phone_hardware` ADD COLUMN `is_configured` tinyint(1) DEFAULT 0')
        print("^2[DP-Phone] ^7Columna 'is_configured' añadida.^0")
    end
    if not columnExists('dp_phone_hardware', 'cloud_user') then
        MySQL.query.await('ALTER TABLE `dp_phone_hardware` ADD COLUMN `cloud_user` varchar(50) DEFAULT NULL')
        print("^2[DP-Phone] ^7Columna 'cloud_user' añadida.^0")
    end
    -- Dueño del móvil (quien hizo la configuración inicial): solo él puede usar huella / Face ID
    if not columnExists('dp_phone_hardware', 'owner_citizenid') then
        MySQL.query.await('ALTER TABLE `dp_phone_hardware` ADD COLUMN `owner_citizenid` varchar(60) DEFAULT NULL')
        print("^2[DP-Phone] ^7Columna 'owner_citizenid' añadida.^0")
    end
    -- El PIN era varchar(10) pero el asistente permite contraseñas de hasta 25 caracteres
    local pinLength = MySQL.scalar.await([[
        SELECT CHARACTER_MAXIMUM_LENGTH FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_hardware' AND COLUMN_NAME = 'pin'
    ]])
    if pinLength and tonumber(pinLength) < 64 then
        MySQL.query.await('ALTER TABLE `dp_phone_hardware` MODIFY `pin` varchar(64) DEFAULT NULL')
        print("^2[DP-Phone] ^7Columna 'pin' ampliada a 64 caracteres.^0")
    end

    -- SIM
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_sim` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `sim_number` varchar(20) NOT NULL UNIQUE,
            `account_username` varchar(50) DEFAULT NULL,
            `account_password` varchar(255) DEFAULT NULL,
            `imei` varchar(50) DEFAULT NULL,
            `activated` tinyint(1) DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_sim_imei` (`imei`),
            KEY `idx_sim_number` (`sim_number`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Galería
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_gallery` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `imei` varchar(50) NOT NULL,
            `image_url` MEDIUMTEXT NOT NULL,
            `is_favorite` tinyint(1) DEFAULT 0,
            `metadata` TEXT DEFAULT NULL,
            `date` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_gallery_imei` (`imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    if not columnExists('dp_phone_gallery', 'is_favorite') then
        MySQL.query.await('ALTER TABLE `dp_phone_gallery` ADD COLUMN `is_favorite` tinyint(1) DEFAULT 0')
    end

    if not columnExists('dp_phone_gallery', 'metadata') then
        MySQL.query.await('ALTER TABLE `dp_phone_gallery` ADD COLUMN `metadata` TEXT DEFAULT NULL')
    end

    -- Álbumes / Carpetas de galería
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_albums` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `imei` varchar(50) NOT NULL,
            `title` varchar(60) NOT NULL,
            `description` varchar(220) DEFAULT '',
            `color` varchar(20) DEFAULT '#e5a93c',
            `is_collaborative` tinyint(1) DEFAULT 0,
            `shared_from` varchar(50) DEFAULT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_albums_imei` (`imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Elementos dentro de cada álbum
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_album_items` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `album_id` int(11) NOT NULL,
            `media_id` int(11) NOT NULL,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_album_media` (`album_id`, `media_id`),
            KEY `idx_album_items_album` (`album_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Enlaces de álbumes colaboradores entre dispositivos
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_album_collab_links` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `source_imei` varchar(50) NOT NULL,
            `source_album_id` int(11) NOT NULL,
            `target_imei` varchar(50) NOT NULL,
            `target_album_id` int(11) NOT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_collab_source` (`source_imei`, `source_album_id`),
            KEY `idx_collab_target` (`target_imei`, `target_album_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Invitaciones persistentes de carpetas compartidas (online y offline)
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_album_invites` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `from_imei` varchar(50) NOT NULL,
            `from_name` varchar(80) NOT NULL DEFAULT 'Contacto',
            `target_imei` varchar(50) NOT NULL,
            `target_number` varchar(32) NOT NULL,
            `source_album_id` int(11) NOT NULL,
            `title` varchar(80) NOT NULL,
            `description` varchar(220) DEFAULT '',
            `color` varchar(16) DEFAULT '#ffffff',
            `mode` varchar(16) NOT NULL DEFAULT 'collab',
            `status` varchar(16) NOT NULL DEFAULT 'pending',
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_album_inv_target` (`target_imei`, `status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    local galleryUrlType = MySQL.scalar.await([[
        SELECT DATA_TYPE FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_gallery' AND COLUMN_NAME = 'image_url'
    ]])
    if galleryUrlType and tostring(galleryUrlType):lower() ~= 'mediumtext' and tostring(galleryUrlType):lower() ~= 'longtext' then
        MySQL.query.await('ALTER TABLE `dp_phone_gallery` MODIFY `image_url` MEDIUMTEXT NOT NULL')
        print("^2[DP-Phone] ^7Columna 'dp_phone_gallery.image_url' actualizada a MEDIUMTEXT.^0")
    end

    -- Contactos
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_contacts` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `sim_number` varchar(20) NOT NULL,
            `name` varchar(50) NOT NULL,
            `number` varchar(20) NOT NULL,
            `avatar_url` varchar(512) DEFAULT NULL,
            `email` varchar(120) DEFAULT NULL,
            `address_text` varchar(255) DEFAULT NULL,
            PRIMARY KEY (`id`),
            KEY `idx_contacts_sim` (`sim_number`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    local contactEmailColumn = MySQL.scalar.await([[
        SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_contacts' AND COLUMN_NAME = 'email'
    ]])
    if tonumber(contactEmailColumn) == 0 then
        MySQL.query.await('ALTER TABLE `dp_phone_contacts` ADD COLUMN `email` varchar(120) DEFAULT NULL')
    end
    local contactAddressColumn = MySQL.scalar.await([[
        SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_contacts' AND COLUMN_NAME = 'address_text'
    ]])
    if tonumber(contactAddressColumn) == 0 then
        MySQL.query.await('ALTER TABLE `dp_phone_contacts` ADD COLUMN `address_text` varchar(255) DEFAULT NULL')
    end
    local contactAvatarLength = MySQL.scalar.await([[
        SELECT CHARACTER_MAXIMUM_LENGTH FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_contacts' AND COLUMN_NAME = 'avatar_url'
    ]])
    if tonumber(contactAvatarLength) and tonumber(contactAvatarLength) < 512 then
        MySQL.query.await('ALTER TABLE `dp_phone_contacts` MODIFY COLUMN `avatar_url` varchar(512) DEFAULT NULL')
    end

    -- Perfil compartido entre las apps, independiente de la SIM activa.
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_profiles` (
            `citizenid` varchar(64) NOT NULL,
            `first_name` varchar(50) DEFAULT NULL,
            `last_name` varchar(50) DEFAULT NULL,
            `avatar_url` varchar(512) DEFAULT NULL,
            `email` varchar(120) DEFAULT NULL,
            `address_text` varchar(255) DEFAULT NULL,
            `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
            PRIMARY KEY (`citizenid`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Mensajes
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_messages` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `sim_number` varchar(20) NOT NULL,
            `target_number` varchar(20) NOT NULL,
            `message` text DEFAULT NULL,
            `image_url` TEXT DEFAULT NULL,
            `time` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_messages_sim` (`sim_number`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])
    local messageImageType = MySQL.scalar.await([[
        SELECT DATA_TYPE FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_messages' AND COLUMN_NAME = 'image_url'
    ]])
    if messageImageType and tostring(messageImageType):lower() ~= 'text' then
        MySQL.query.await('ALTER TABLE `dp_phone_messages` MODIFY `image_url` TEXT DEFAULT NULL')
    end

    -- Usuarios de juegos
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_game_users` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `imei` varchar(50) NOT NULL,
            `username` varchar(50) NOT NULL UNIQUE,
            `max_score` int(11) DEFAULT 0,
            `total_time_played` int(11) DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_imei` (`imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Notas
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_notes` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `imei` varchar(50) NOT NULL,
            `title` varchar(255) DEFAULT '',
            `content` LONGTEXT DEFAULT NULL,
            `color` varchar(20) DEFAULT '#ffffff',
            `is_pinned` tinyint(1) DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_imei` (`imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Mensajes: leído / no leído y ubicación compartida
    if not columnExists('dp_phone_messages', 'is_read') then
        MySQL.query.await('ALTER TABLE `dp_phone_messages` ADD COLUMN `is_read` tinyint(1) DEFAULT 0')
    end
    if not columnExists('dp_phone_messages', 'is_delivered') then
        MySQL.query.await('ALTER TABLE `dp_phone_messages` ADD COLUMN `is_delivered` tinyint(1) NOT NULL DEFAULT 0')
    end
    if not columnExists('dp_phone_messages', 'location') then
        MySQL.query.await('ALTER TABLE `dp_phone_messages` ADD COLUMN `location` varchar(64) DEFAULT NULL')
    end
    if not columnExists('dp_phone_messages', 'media_type') then
        MySQL.query.await('ALTER TABLE `dp_phone_messages` ADD COLUMN `media_type` varchar(12) DEFAULT NULL')
    end
    if not columnExists('dp_phone_messages', 'media_duration') then
        MySQL.query.await('ALTER TABLE `dp_phone_messages` ADD COLUMN `media_duration` int(11) DEFAULT NULL')
    end
    -- Índices compuestos para cargar rápido conversaciones bidireccionales con 350+ jugadores simultáneos
    local msgIndexes = {
        { name = 'idx_messages_pair', cols = '(`sim_number`, `target_number`)' },
        { name = 'idx_messages_target', cols = '(`target_number`, `id`)' },
        { name = 'idx_messages_sim_id', cols = '(`sim_number`, `id`)' },
    }
    for _, idx in ipairs(msgIndexes) do
        if (MySQL.scalar.await([[
            SELECT COUNT(*) FROM information_schema.STATISTICS
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_messages' AND INDEX_NAME = ?
        ]], { idx.name }) or 0) == 0 then
            MySQL.query.await(('ALTER TABLE `dp_phone_messages` ADD KEY `%s` %s'):format(idx.name, idx.cols))
        end
    end

    -- Grupos de Mensajes (separados de DarkChat)
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_message_groups` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `owner_sim` varchar(20) NOT NULL,
            `group_key` varchar(32) NOT NULL,
            `name` varchar(100) NOT NULL,
            `group_number` varchar(32) NOT NULL,
            `avatar_url` varchar(255) DEFAULT NULL,
            `simulate_receipts` tinyint(1) NOT NULL DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_message_group_owner_key` (`owner_sim`, `group_key`),
            UNIQUE KEY `uq_message_group_owner_number` (`owner_sim`, `group_number`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_message_group_members` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `group_id` int(11) NOT NULL,
            `member_number` varchar(20) NOT NULL,
            `name` varchar(80) NOT NULL,
            `role` varchar(80) DEFAULT NULL,
            `avatar_url` varchar(255) DEFAULT NULL,
            `is_owner` tinyint(1) NOT NULL DEFAULT 0,
            `last_read_id` int(11) NOT NULL DEFAULT 0,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_message_group_member` (`group_id`, `member_number`),
            KEY `idx_message_group_member_number` (`member_number`),
            CONSTRAINT `fk_phone_message_group_member`
                FOREIGN KEY (`group_id`) REFERENCES `dp_phone_message_groups` (`id`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_message_group_messages` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `group_id` int(11) NOT NULL,
            `seed_key` varchar(64) DEFAULT NULL,
            `sender_number` varchar(20) NOT NULL,
            `sender_name` varchar(80) NOT NULL,
            `message` text DEFAULT NULL,
            `image_url` TEXT DEFAULT NULL,
            `media_type` varchar(12) DEFAULT NULL,
            `media_duration` int(11) DEFAULT NULL,
            `delivery_status` varchar(12) NOT NULL DEFAULT 'sent',
            `location` varchar(64) DEFAULT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_message_group_seed` (`group_id`, `seed_key`),
            KEY `idx_message_group_history` (`group_id`, `id`),
            CONSTRAINT `fk_phone_message_group_message`
                FOREIGN KEY (`group_id`) REFERENCES `dp_phone_message_groups` (`id`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])
    local groupMessageImageType = MySQL.scalar.await([[
        SELECT DATA_TYPE FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'dp_phone_message_group_messages'
          AND COLUMN_NAME = 'image_url'
    ]])
    if groupMessageImageType and tostring(groupMessageImageType):lower() ~= 'text' then
        MySQL.query.await('ALTER TABLE `dp_phone_message_group_messages` MODIFY `image_url` TEXT DEFAULT NULL')
    end
    if not columnExists('dp_phone_message_groups', 'simulate_receipts') then
        MySQL.query.await(
            'ALTER TABLE `dp_phone_message_groups` ADD COLUMN `simulate_receipts` tinyint(1) NOT NULL DEFAULT 0')
    end
    if not columnExists('dp_phone_message_group_messages', 'delivery_status') then
        MySQL.query.await(
            "ALTER TABLE `dp_phone_message_group_messages` ADD COLUMN `delivery_status` varchar(12) NOT NULL DEFAULT 'sent'")
    end

    -- Historial de llamadas
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_calls` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `caller` varchar(20) NOT NULL,
            `receiver` varchar(20) NOT NULL,
            `status` varchar(12) NOT NULL DEFAULT 'missed',
            `duration` int(11) NOT NULL DEFAULT 0,
            `time` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_calls_caller` (`caller`),
            KEY `idx_calls_receiver` (`receiver`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Buzón de voz (mensajes dejados cuando el destinatario está offline/ocupado/no contesta)
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_voicemails` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `from_number` varchar(20) NOT NULL,
            `to_number` varchar(20) NOT NULL,
            `sender_name` varchar(80) DEFAULT NULL,
            `message_text` varchar(400) DEFAULT NULL,
            `audio_url` TEXT DEFAULT NULL,
            `duration` int(11) NOT NULL DEFAULT 0,
            `is_listened` tinyint(1) NOT NULL DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_voicemail_to` (`to_number`, `id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    if not srvCfg('fivemanageAPIKey') or ServerConfig.fivemanageAPIKey == 'PON_AQUI_TU_NUEVA_API_KEY' then
        print('^1[DP-Phone] Falta la API key de Fivemanage en config.lua: la cámara no podrá subir fotos.^0')
    end
end)

-- ==========================================================
-- 2. APERTURA Y CARGA DE DATOS (con SIM)
-- ==========================================================
local function OpenPhoneData(source, item)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then
        return
    end

    local imei = item.info and item.info.imei
    if not imei then
        return
    end

    ActivePhone[source] = imei

    -- Insertar si no existe (por defecto is_configured = 0)
    MySQL.insert.await('INSERT IGNORE INTO dp_phone_hardware (imei, is_configured) VALUES (?, 0)', {imei})

    local hardwareData = MySQL.single.await('SELECT * FROM dp_phone_hardware WHERE imei = ?', {imei}) or {}
    local simRow = MySQL.single.await('SELECT * FROM dp_phone_sim WHERE imei = ? LIMIT 1', {imei})

    local simData = {}
    if simRow then
        simData = {
            number = simRow.sim_number,
            activated = dbBool(simRow.activated)
        }
    end

    local pin = hardwareData.pin
    local hasPin = pin ~= nil and pin ~= ''
    local isOwner = hardwareData.owner_citizenid ~= nil and hardwareData.owner_citizenid == Player.PlayerData.citizenid

    debugPrint(('OpenPhoneData %s: configurado=%s, PIN=%s, dueño=%s'):format(imei, tostring(
        dbBool(hardwareData.is_configured)), tostring(hasPin), tostring(isOwner)))

    local okSettings, settingsDecoded = pcall(json.decode, hardwareData.settings or '{}')
    local okApps, appsDecoded = pcall(json.decode, hardwareData.installed_apps or '[]')

    -- ⚠️ El PIN y la API key ya NO se mandan al cliente: el PIN se comprueba en el servidor.
    TriggerClientEvent('dp-phone:client:loadSettings', source, {
        imei = imei,
        sim_number = simRow and simRow.sim_number or nil,
        hardware = {
            has_pin = hasPin,
            pin_type = hasPin and (tostring(pin):match('^%d%d%d%d$') and 'pin' or 'password') or nil,
            unlocked = (not hasPin) or isUnlocked(source, imei),
            is_owner = isOwner,
            faceid = dbBool(hardwareData.faceid),
            fingerprint = dbBool(hardwareData.fingerprint),
            settings = okSettings and type(settingsDecoded) == 'table' and settingsDecoded or {},
            installed_apps = okApps and type(appsDecoded) == 'table' and appsDecoded or {},
            is_configured = dbBool(hardwareData.is_configured),
            cloud_user = hardwareData.cloud_user
        },
        sim_data = simData
    })

    -- Estado actual de la cobertura (por si hay un apagón en marcha)
    TriggerClientEvent('dp-phone:client:setBlackout', source, currentBlackout)
end

-- ==========================================================
-- 3. ITEM USABLE (TELÉFONO)
-- ==========================================================
QBCore.Functions.CreateUseableItem(Config.itemName, function(source, item)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return
    end

    if item.amount > 1 then
        local newImei = generateImei()
        if not newImei then
            return TriggerClientEvent('QBCore:Notify', src, 'No se pudo preparar el teléfono. Inténtalo de nuevo.',
                'error')
        end
        Player.Functions.RemoveItem(item.name, 1, item.slot)
        local newInfo = {}
        for k, v in pairs(item.info or {}) do
            newInfo[k] = v
        end
        newInfo.imei = newImei
        Player.Functions.AddItem(item.name, 1, false, newInfo)
        TriggerClientEvent('QBCore:Notify', src, 'Has separado un teléfono del grupo para encenderlo.', 'primary')
        return
    end

    if not item.info then
        item.info = {}
    end
    if not item.info.imei then
        item.info.imei = generateImei()
        if not item.info.imei then
            return TriggerClientEvent('QBCore:Notify', src, 'No se pudo preparar el teléfono. Inténtalo de nuevo.',
                'error')
        end
        Player.PlayerData.items[item.slot].info = item.info
        Player.Functions.SetInventory(Player.PlayerData.items)
    end

    OpenPhoneData(src, item)
end)

RegisterNetEvent('dp-phone:server:requestOpen', function(slot)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(slot) ~= 'number' then
        return
    end
    local item = Player.PlayerData.items[slot]
    if not item or item.name ~= Config.itemName then
        return
    end
    OpenPhoneData(src, item)
end)

local function ensurePhoneItemImei(src, Player, item)
    if not item or item.name ~= Config.itemName then
        return nil
    end

    -- Si hay más de 1 apilado, separamos 1 unidad con su propio IMEI único
    if (item.amount or 1) > 1 then
        local newImei = generateImei()
        if not newImei then
            return nil
        end
        Player.Functions.RemoveItem(item.name, 1, item.slot)
        local newInfo = {}
        for k, v in pairs(item.info or {}) do
            newInfo[k] = v
        end
        newInfo.imei = newImei
        Player.Functions.AddItem(item.name, 1, false, newInfo)
        local createdItem = findPhoneItem(src, newImei)
        return createdItem or {
            name = item.name,
            slot = item.slot,
            amount = 1,
            info = newInfo
        }
    end

    if not item.info then
        item.info = {}
    end
    if not item.info.imei then
        item.info.imei = generateImei()
        if not item.info.imei then
            return nil
        end
        if item.slot and Player.PlayerData.items[item.slot] then
            Player.PlayerData.items[item.slot].info = item.info
            Player.Functions.SetInventory(Player.PlayerData.items)
        end
    end

    return item
end

RegisterNetEvent('dp-phone:server:openPhoneByItem', function(clientItem)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return
    end

    local targetSlot = type(clientItem) == 'table' and tonumber(clientItem.slot) or nil
    local targetImei = type(clientItem) == 'table' and clientItem.info and clientItem.info.imei or nil

    local item = nil
    if targetSlot and Player.PlayerData.items[targetSlot] and Player.PlayerData.items[targetSlot].name ==
        Config.itemName then
        item = Player.PlayerData.items[targetSlot]
    elseif targetImei then
        item = findPhoneItem(src, targetImei)
    end

    if not item then
        return TriggerClientEvent('QBCore:Notify', src, 'No llevas ese móvil en tu inventario.', 'error')
    end

    item = ensurePhoneItemImei(src, Player, item)
    if not item or not item.info or not item.info.imei then
        return TriggerClientEvent('QBCore:Notify', src, 'No se pudo preparar el teléfono.', 'error')
    end

    OpenPhoneData(src, item)
end)

RegisterNetEvent('dp-phone:server:preloadPhone', function(imei)
    local src = source
    if not isValidString(imei, 1, 50) then
        return
    end
    local item = findPhoneItem(src, imei)
    if item then
        OpenPhoneData(src, item)
    end
end)

-- ==========================================================
-- 3b. TARJETA SIM (no usable: se inserta desde la app)
-- ==========================================================
RegisterNetEvent('dp-phone:server:autoActivateSim', function(slot)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(slot) ~= 'number' then
        return
    end
    local item = Player.PlayerData.items[slot]
    if not item or item.name ~= Config.simItemName then
        return
    end
    if item.info and item.info.sim_number then
        return
    end

    local newNumber = generateSimNumber()
    MySQL.insert.await('INSERT INTO dp_phone_sim (sim_number, activated) VALUES (?, 0)', {newNumber})
    local newInfo = item.info or {}
    newInfo.sim_number = newNumber
    Player.Functions.SetItemInfo(slot, newInfo)

    TriggerClientEvent('QBCore:Notify', src, ('SIM activada. Número: %s'):format(newNumber), 'success')
end)

-- ==========================================================
-- 3c. INSERTAR / EXTRAER SIM (desde la app o desde otros scripts)
-- ==========================================================
local function insertSimInto(src, imei)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return false
    end
    if not findPhoneItem(src, imei) then
        return false, 'No llevas este teléfono encima.'
    end
    if MySQL.scalar.await('SELECT sim_number FROM dp_phone_sim WHERE imei = ? LIMIT 1', {imei}) then
        return false, 'Este teléfono ya tiene una SIM insertada.'
    end

    -- Preferimos una SIM ya activada; si solo hay una nueva, se activa al meterla
    local simItem
    for _, it in pairs(Player.PlayerData.items) do
        if it and it.name == Config.simItemName then
            if it.info and it.info.sim_number then
                simItem = it
                break
            end
            simItem = simItem or it
        end
    end
    if not simItem then
        return false, 'No llevas ninguna SIM encima.'
    end

    local simNumber = simItem.info and simItem.info.sim_number
    if not simNumber then
        simNumber = generateSimNumber()
        MySQL.insert.await('INSERT INTO dp_phone_sim (sim_number, activated) VALUES (?, 0)', {simNumber})
    end

    MySQL.update.await('UPDATE dp_phone_sim SET imei = ?, activated = 1 WHERE sim_number = ?', {imei, simNumber})
    Player.Functions.RemoveItem(Config.simItemName, 1, simItem.slot)

    TriggerClientEvent('dp-phone:client:simChanged', src, {
        imei = imei,
        sim_number = simNumber,
        sim_data = {
            number = simNumber,
            activated = true
        }
    })
    return true, ('SIM %s insertada correctamente.'):format(simNumber), simNumber
end

local endCallsForNumber -- se define en la sección de llamadas

local function extractSimFrom(src, imei)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return false
    end
    if not findPhoneItem(src, imei) then
        return false, 'No llevas este teléfono encima.'
    end

    local simRow = MySQL.single.await('SELECT sim_number FROM dp_phone_sim WHERE imei = ? LIMIT 1', {imei})
    if not simRow then
        return false, 'Este teléfono no tiene ninguna SIM.'
    end

    local simNumber = simRow.sim_number
    if endCallsForNumber then
        endCallsForNumber(simNumber, 'offline')
    end
    MySQL.update.await('UPDATE dp_phone_sim SET imei = NULL, activated = 0 WHERE sim_number = ?', {simNumber})
    Player.Functions.AddItem(Config.simItemName, 1, false, {
        sim_number = simNumber
    })

    TriggerClientEvent('dp-phone:client:simChanged', src, {
        imei = imei,
        sim_number = nil,
        sim_data = {}
    })
    return true, ('SIM %s extraída del teléfono.'):format(simNumber)
end

RegisterNetEvent('dp-phone:server:insertSim', function(imei)
    local src = source
    local ok, msg = insertSimInto(src, imei)
    if msg then
        TriggerClientEvent('QBCore:Notify', src, msg, ok and 'success' or 'error')
    end
end)

RegisterNetEvent('dp-phone:server:extractSim', function(imei)
    local src = source
    local ok, msg = extractSimFrom(src, imei)
    if msg then
        TriggerClientEvent('QBCore:Notify', src, msg, ok and 'primary' or 'error')
    end
end)

-- Desde la interfaz: sobre el móvil que tienes abierto (y desbloqueado)
lib.callback.register('dp-phone:server:insertSimActive', function(src)
    local imei = getUsableActiveImei(src)
    if not imei then
        return {
            ok = false,
            message = 'Desbloquea el móvil primero.'
        }
    end
    local ok, msg, number = insertSimInto(src, imei)
    return {
        ok = ok,
        message = msg,
        number = number
    }
end)

lib.callback.register('dp-phone:server:extractSimActive', function(src)
    local imei = getUsableActiveImei(src)
    if not imei then
        return {
            ok = false,
            message = 'Desbloquea el móvil primero.'
        }
    end
    local ok, msg = extractSimFrom(src, imei)
    return {
        ok = ok,
        message = msg
    }
end)

-- ==========================================================
-- 3e. ACTIVAR SIM
-- ==========================================================
RegisterNetEvent('dp-phone:server:activateSim', function()
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return
    end

    local simItem, simSlot
    for _, it in pairs(Player.PlayerData.items) do
        if it and it.name == Config.simItemName and (not it.info or not it.info.sim_number) then
            simItem = it
            simSlot = it.slot
            break
        end
    end
    if not simItem then
        return TriggerClientEvent('QBCore:Notify', src, 'No llevas ninguna SIM sin activar.', 'error')
    end

    local newNumber = generateSimNumber()
    MySQL.insert.await('INSERT INTO dp_phone_sim (sim_number, activated) VALUES (?, 0)', {newNumber})
    local newInfo = simItem.info or {}
    newInfo.sim_number = newNumber
    Player.Functions.SetItemInfo(simSlot, newInfo)

    TriggerClientEvent('QBCore:Notify', src, ('SIM activada. Número asignado: %s'):format(newNumber), 'success')
end)

-- ==========================================================
-- 4. GUARDAR DATOS (Hardware)
-- Solo si llevas ese móvil encima y está desbloqueado (antes valía cualquier IMEI).
-- ==========================================================
RegisterNetEvent('dp-phone:server:saveHardware', function(imei, settings, installed_apps)
    local src = source
    if not canUsePhone(src, imei) then
        -- Normal si el móvil está bloqueado (la interfaz guarda ajustes al abrir); solo lo avisamos en debug
        return debugPrint(('Ajustes de %s ignorados: el jugador %s no puede usar ese móvil.'):format(tostring(imei),
            src))
    end
    if rateLimited(src, 'saveHardware', 250) then
        return
    end

    local settingsJson = json.encode(type(settings) == 'table' and settings or {})
    local appsJson = json.encode(type(installed_apps) == 'table' and installed_apps or {})
    if appsJson == '{}' then
        appsJson = '[]'
    end
    if settingsJson == '[]' then
        settingsJson = '{}'
    end
    -- Ajustes absurdamente grandes = alguien intentando llenar la base de datos
    if #settingsJson > 65535 or #appsJson > 8192 then
        return warnPrint(src, 'mandó ajustes demasiado grandes.')
    end

    MySQL.update('UPDATE dp_phone_hardware SET settings = ?, installed_apps = ? WHERE imei = ?',
        {settingsJson, appsJson, imei})

    debugPrint('Datos guardados en DB para el IMEI: ' .. imei)
end)

-- ==========================================================
-- 4b. GUARDAR SETUP INICIAL
-- ==========================================================
RegisterNetEvent('dp-phone:server:saveSetup', function(imei, pin, cloudUser)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not findPhoneItem(src, imei) then
        return warnPrint(src, ('intentó configurar el móvil %s sin llevarlo encima.'):format(tostring(imei)))
    end

    -- Un móvil ya configurado solo se puede volver a configurar si está desbloqueado
    -- (si no, un ladrón podría repetir el asistente y poner su propio PIN).
    local configured = MySQL.scalar.await('SELECT is_configured FROM dp_phone_hardware WHERE imei = ? LIMIT 1', {imei})
    if dbBool(configured) and not canUsePhone(src, imei) then
        return warnPrint(src, ('intentó reconfigurar el móvil bloqueado %s.'):format(imei))
    end

    local pinValue = ''
    if pin ~= nil and pin ~= '' then
        pin = tostring(pin)
        -- PIN de 4 cifras o contraseña de 5 a 25 caracteres (lo mismo que permite el asistente)
        if not (pin:match('^%d%d%d%d$') or (#pin >= 5 and #pin <= 25)) then
            return warnPrint(src, 'mandó un PIN con formato no válido.')
        end
        pinValue = pin
    end

    local cloudValue = ''
    if cloudUser ~= nil and cloudUser ~= '' then
        cloudValue = tostring(cloudUser):sub(1, 50)
    end

    -- Crea la fila si no existe, la marca como configurada y guarda quién es el dueño
    -- (el dueño solo se fija la primera vez: un móvil comprado de segunda mano sigue siendo del primero
    -- hasta que se restablezca).
    MySQL.query.await([[
        INSERT INTO dp_phone_hardware (imei, is_configured, pin, cloud_user, owner_citizenid)
        VALUES (?, 1, NULLIF(?, ''), NULLIF(?, ''), ?)
        ON DUPLICATE KEY UPDATE
            is_configured = 1,
            pin = COALESCE(NULLIF(?, ''), pin),
            cloud_user = COALESCE(NULLIF(?, ''), cloud_user),
            owner_citizenid = COALESCE(owner_citizenid, ?)
    ]], {imei, pinValue, cloudValue, Player.PlayerData.citizenid, pinValue, cloudValue, Player.PlayerData.citizenid})

    -- Quien acaba de configurar el móvil lo tiene desbloqueado
    markUnlocked(src, imei)
    debugPrint(('Dispositivo %s configurado por %s.'):format(imei, Player.PlayerData.citizenid))
end)

-- ==========================================================
-- 4c. BLOQUEO: PIN, HUELLA Y FACE ID (comprobados en el servidor)
-- ==========================================================
lib.callback.register('dp-phone:server:verifyPin', function(src, imei, pin)
    if not findPhoneItem(src, imei) then
        return {
            ok = false,
            reason = 'nophone'
        }
    end

    local now = os.time()
    local attempt = PinAttempts[imei]
    if attempt and attempt.lockedUntil and attempt.lockedUntil > now then
        return {
            ok = false,
            reason = 'locked',
            wait = math.floor(attempt.lockedUntil - now)
        }
    end

    local stored = getStoredPin(imei)
    if not stored or (pin ~= nil and tostring(pin) == stored) then
        PinAttempts[imei] = nil
        markUnlocked(src, imei)
        return {
            ok = true
        }
    end

    attempt = attempt or {
        fails = 0,
        lockouts = 0
    }
    attempt.fails = attempt.fails + 1
    local maxAttempts = srvCfg('pinMaxAttempts', 5)

    if attempt.fails >= maxAttempts then
        -- Cada bloqueo dura el doble que el anterior (60s, 120s, 240s...)
        attempt.lockedUntil = now + srvCfg('pinLockSeconds', 60) * (2 ^ attempt.lockouts)
        attempt.lockouts = attempt.lockouts + 1
        attempt.fails = 0
        PinAttempts[imei] = attempt
        return {
            ok = false,
            reason = 'locked',
            wait = math.floor(attempt.lockedUntil - now)
        }
    end

    PinAttempts[imei] = attempt
    return {
        ok = false,
        reason = 'wrong',
        left = maxAttempts - attempt.fails
    }
end)

-- Huella / Face ID: solo funcionan si están activadas en ese móvil y quien lo usa es su dueño
lib.callback.register('dp-phone:server:biometricUnlock', function(src, imei, method)
    if method ~= 'fingerprint' and method ~= 'faceid' then
        return false
    end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not findPhoneItem(src, imei) then
        return false
    end

    local row = MySQL.single.await('SELECT faceid, fingerprint, owner_citizenid FROM dp_phone_hardware WHERE imei = ?',
        {imei})
    if not row or not dbBool(row[method]) or row.owner_citizenid ~= Player.PlayerData.citizenid then
        return false
    end

    markUnlocked(src, imei)
    return true
end)

-- Activar/desactivar huella y Face ID desde Ajustes (solo el dueño y con el móvil desbloqueado)
RegisterNetEvent('dp-phone:server:saveBiometrics', function(imei, fingerprint, faceid)
    local src = source
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not canUsePhone(src, imei) then
        return
    end
    MySQL.update.await([[
        UPDATE dp_phone_hardware SET fingerprint = ?, faceid = ?
        WHERE imei = ? AND owner_citizenid = ?
    ]], {fingerprint == true and 1 or 0, faceid == true and 1 or 0, imei, Player.PlayerData.citizenid})
end)

-- "Ver PIN" en Ajustes: solo con el móvil desbloqueado
lib.callback.register('dp-phone:server:getPin', function(src, imei)
    if not canUsePhone(src, imei) then
        return nil
    end
    return getStoredPin(imei)
end)

-- ==========================================================
-- 5. REINICIO, COBERTURA Y NOTIFICACIONES
-- ==========================================================
AddEventHandler('txAdmin:events:scheduledRestart', function(eventData)
    local secondsRemaining = type(eventData) == 'table' and tonumber(eventData.secondsRemaining)
    if not secondsRemaining then
        return
    end
    scheduledRestartAt = secondsRemaining > 0 and (os.time() + math.ceil(secondsRemaining)) or 0
    TriggerClientEvent('dp-phone:client:setScheduledRestart', -1, scheduledRestartAt)
end)

function SendPhoneNotification(targetPlayerId, title, message, appName, icon, avatar, duration)
    TriggerClientEvent('dp-phone:client:showNotification', targetPlayerId, {
        title = title,
        message = message,
        appName = appName or 'Sistema',
        icon = icon or 'info-circle',
        avatar = avatar,
        duration = duration or 4000
    })
end
exports('SendPhoneNotification', SendPhoneNotification)

local function SetPhoneBlackout(isBlackout)
    currentBlackout = isBlackout == true
    TriggerClientEvent('dp-phone:client:setBlackout', -1, currentBlackout)
end
-- Para otros scripts del servidor: exports['DP-Phone']:SetBlackout(true/false)
exports('SetBlackout', SetPhoneBlackout)

-- Antes cualquier jugador podía lanzar este evento y dejar sin cobertura a todo el servidor.
-- Ahora solo funciona desde otro script del servidor o si lo lanza un admin.
RegisterNetEvent('dp-phone:server:setBlackout', function(isBlackout)
    local src = tonumber(source)
    if src and src > 0 and not isAdmin(src) then
        return warnPrint(src, 'intentó cambiar la cobertura de todo el servidor sin permiso.')
    end
    SetPhoneBlackout(isBlackout)
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        TriggerClientEvent('dp-phone:client:ClosePhone', -1)
    end
end)

-- ==========================================================
-- SISTEMA DE RANKING MENSUAL Y ASPECTOS DE TEMPORADA VÍBORA
-- ==========================================================
local SNAKE_COSMETICS_CATALOG = {
    { id = 'trail_fire',      rarity = 'epic' },
    { id = 'map_space',       rarity = 'epic' },
    { id = 'skin_gold',       rarity = 'legendary' },
    { id = 'food_crystal',    rarity = 'rare' },
    { id = 'acc_laser',       rarity = 'epic' },
    { id = 'fx_neon',         rarity = 'epic' },
    { id = 'food_football',   rarity = 'common' },
    { id = 'skin_robot',      rarity = 'rare' },
    { id = 'trail_rainbow',   rarity = 'legendary' },
    { id = 'food_gold',       rarity = 'epic' },
    { id = 'map_matrix',      rarity = 'legendary' },
    { id = 'skin_ninja',      rarity = 'rare' },
    { id = 'trail_ice',       rarity = 'rare' },
    { id = 'map_desert',      rarity = 'common' },
    { id = 'skin_emerald',    rarity = 'rare' },
    { id = 'acc_glasses',     rarity = 'common' },
    { id = 'fx_retro',        rarity = 'rare' },
    { id = 'trail_stars',     rarity = 'epic' },
    { id = 'food_plasma',     rarity = 'epic' },
    { id = 'map_cyberpunk',   rarity = 'legendary' },
    { id = 'skin_ghost',      rarity = 'epic' },
    { id = 'trail_blood',     rarity = 'rare' },
    { id = 'acc_crown',       rarity = 'legendary' },
    { id = 'fx_dark',         rarity = 'epic' },
    { id = 'skin_dragon',     rarity = 'legendary' },
    { id = 'trail_lightning', rarity = 'epic' },
    { id = 'map_galaxy',      rarity = 'legendary' },
    { id = 'map_volcano',     rarity = 'epic' },
    { id = 'acc_headset',     rarity = 'rare' },
    { id = 'fx_vaporwave',    rarity = 'epic' },
}

local SNAKE_STARTER_UNLOCKS = {
    'trail_fire', 'map_space', 'skin_gold', 'food_crystal', 'acc_laser', 'fx_neon', 'map_matrix', 'acc_crown'
}

local SNAKE_MONTH_NAMES = {
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
}

local function initSnakeSeasonTables()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_snake_seasons` (
            `season_key` VARCHAR(16) NOT NULL PRIMARY KEY,
            `status` VARCHAR(16) NOT NULL DEFAULT 'active',
            `winners_json` TEXT DEFAULT NULL,
            `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            `closed_at` TIMESTAMP NULL DEFAULT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_snake_cosmetics` (
            `imei` VARCHAR(64) NOT NULL PRIMARY KEY,
            `unlocked_json` TEXT NOT NULL,
            `equipped_json` TEXT NOT NULL,
            `pending_rewards_json` TEXT DEFAULT NULL,
            `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])
end

local function snakeGetCosmeticsForImei(imei)
    if not imei or imei == '' then
        return { unlocked = SNAKE_STARTER_UNLOCKS, equipped = {}, pendingRewards = nil }
    end
    local row = MySQL.single.await(
        'SELECT unlocked_json, equipped_json, pending_rewards_json FROM dp_phone_snake_cosmetics WHERE imei = ? LIMIT 1',
        { imei }
    )
    if not row then
        local defUnlocked = json.encode(SNAKE_STARTER_UNLOCKS)
        local defEquipped = json.encode({})
        MySQL.query.await(
            'INSERT IGNORE INTO dp_phone_snake_cosmetics (imei, unlocked_json, equipped_json) VALUES (?, ?, ?)',
            { imei, defUnlocked, defEquipped }
        )
        return { unlocked = SNAKE_STARTER_UNLOCKS, equipped = {}, pendingRewards = nil }
    end
    local unlocked = row.unlocked_json and json.decode(row.unlocked_json) or SNAKE_STARTER_UNLOCKS
    local equipped = row.equipped_json and json.decode(row.equipped_json) or {}
    local pending = row.pending_rewards_json and json.decode(row.pending_rewards_json) or nil
    return {
        unlocked = type(unlocked) == 'table' and unlocked or SNAKE_STARTER_UNLOCKS,
        equipped = type(equipped) == 'table' and equipped or {},
        pendingRewards = pending
    }
end

local function snakeGrantRandomRewards(imei, count, rankPos, seasonKey, cashPrize)
    local cur = snakeGetCosmeticsForImei(imei)
    local ownedMap = {}
    for _, id in ipairs(cur.unlocked) do ownedMap[id] = true end
    local pool = {}
    for _, item in ipairs(SNAKE_COSMETICS_CATALOG) do
        if not ownedMap[item.id] then
            pool[#pool + 1] = item.id
        end
    end
    local granted = {}
    for _ = 1, count do
        if #pool == 0 then break end
        local pickIdx = math.random(1, #pool)
        local id = table.remove(pool, pickIdx)
        cur.unlocked[#cur.unlocked + 1] = id
        granted[#granted + 1] = id
    end
    local rewardNotice = {
        seasonKey = seasonKey,
        rank = rankPos,
        cashPrize = cashPrize or 0,
        items = granted
    }
    MySQL.query.await([[
        UPDATE dp_phone_snake_cosmetics
        SET unlocked_json = ?, pending_rewards_json = ?
        WHERE imei = ?
    ]], { json.encode(cur.unlocked), json.encode(rewardNotice), imei })
    return granted
end

local function snakeCloseSeasonAndReset(oldSeasonKey, newSeasonKey)
    local topRows = MySQL.query.await([[
        SELECT imei, username, max_score
        FROM dp_phone_game_users
        WHERE max_score > 0
        ORDER BY max_score DESC
        LIMIT 100
    ]]) or {}

    local winners = {}
    for idx, row in ipairs(topRows) do
        local rewardCount = (idx <= 2) and 3 or (idx == 3 and 2 or 1)
        local cashPrize = (idx == 1 and 15000) or (idx == 2 and 10000) or (idx == 3 and 5000) or 0
        snakeGrantRandomRewards(row.imei, rewardCount, idx, oldSeasonKey, cashPrize)
        if idx <= 3 then
            winners[#winners + 1] = {
                rank = idx,
                username = row.username,
                score = tonumber(row.max_score) or 0,
                prize = cashPrize
            }
        end
    end

    MySQL.update.await([[
        UPDATE dp_phone_snake_seasons
        SET status = 'closed', winners_json = ?, closed_at = NOW()
        WHERE season_key = ?
    ]], { json.encode(winners), oldSeasonKey })

    -- Reseteo mensual automático del ranking
    MySQL.update.await('UPDATE dp_phone_game_users SET max_score = 0')

    if newSeasonKey then
        MySQL.query.await(
            'INSERT IGNORE INTO dp_phone_snake_seasons (season_key, status) VALUES (?, "active")',
            { newSeasonKey }
        )
    end
    print(('^2[DP-Phone] ^7Temporada Víbora %s cerrada (%d jugadores premiados). Nueva temporada: %s^0'):format(
        oldSeasonKey, #topRows, tostring(newSeasonKey or oldSeasonKey)
    ))
    return winners
end

local function snakeEnsureCurrentSeason()
    local nowKey = os.date('%Y-%m')
    local activeRow = MySQL.single.await('SELECT season_key FROM dp_phone_snake_seasons WHERE status = "active" ORDER BY created_at DESC LIMIT 1')
    if not activeRow then
        MySQL.query.await('INSERT IGNORE INTO dp_phone_snake_seasons (season_key, status) VALUES (?, "active")', { nowKey })
    elseif activeRow.season_key ~= nowKey then
        snakeCloseSeasonAndReset(activeRow.season_key, nowKey)
    end

    local lastClosed = MySQL.single.await('SELECT season_key, winners_json FROM dp_phone_snake_seasons WHERE status = "closed" ORDER BY closed_at DESC LIMIT 1')
    local yr = tonumber(os.date('%Y')) or 2026
    local mo = tonumber(os.date('%m')) or 12
    local day = tonumber(os.date('%d')) or 1
    local daysInMonth = tonumber(os.date('%d', os.time({ year = yr, month = mo + 1, day = 0 }))) or 30
    local daysLeft = math.max(1, daysInMonth - day + 1)

    return {
        key = nowKey,
        label = ('%s %d'):format(SNAKE_MONTH_NAMES[mo] or 'Temporada', yr),
        daysLeft = daysLeft,
        lastSeasonKey = lastClosed and lastClosed.season_key or nil,
        lastWinners = lastClosed and lastClosed.winners_json and json.decode(lastClosed.winners_json) or {}
    }
end

CreateThread(function()
    Wait(700)
    pcall(initSnakeSeasonTables)
    pcall(snakeEnsureCurrentSeason)
end)

lib.callback.register('dp-phone:server:getSnakeRanking', function(source, imei)
    local okSeason, seasonInfo = pcall(snakeEnsureCurrentSeason)
    local userData = nil
    local cosmetics = nil
    if findPhoneItem(source, imei) then
        local userRow = MySQL.single.await(
            'SELECT username, max_score, total_time_played FROM dp_phone_game_users WHERE imei = ?', {imei})
        if userRow then
            userData = {
                username = userRow.username,
                max_score = userRow.max_score,
                time_played = userRow.total_time_played
            }
        end
        local okCos, cData = pcall(snakeGetCosmeticsForImei, imei)
        if okCos then cosmetics = cData end
    end

    local rankingRows = MySQL.query.await(
        'SELECT username, max_score, total_time_played FROM dp_phone_game_users ORDER BY max_score DESC LIMIT 100')

    local ranking = {}
    for _, row in ipairs(rankingRows or {}) do
        ranking[#ranking + 1] = {
            username = row.username,
            max_score = row.max_score,
            time_played = row.total_time_played
        }
    end

    return {
        ranking = ranking,
        user = userData,
        season = okSeason and seasonInfo or nil,
        cosmetics = cosmetics or { unlocked = SNAKE_STARTER_UNLOCKS, equipped = {}, pendingRewards = nil }
    }
end)

lib.callback.register('dp-phone:server:saveSnakeCosmetics', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' or type(data.equipped) ~= 'table' then
        return { ok = false }
    end
    local cur = snakeGetCosmeticsForImei(imei)
    local owned = {}
    for _, id in ipairs(cur.unlocked) do owned[id] = true end

    local cleanEquipped = {}
    for _, slot in ipairs({ 'skin', 'trail', 'map', 'food', 'accessory', 'effect' }) do
        local v = data.equipped[slot]
        if type(v) == 'string' and owned[v] then
            cleanEquipped[slot] = v
        end
    end

    MySQL.query.await(
        'UPDATE dp_phone_snake_cosmetics SET equipped_json = ? WHERE imei = ?',
        { json.encode(cleanEquipped), imei }
    )
    return { ok = true, equipped = cleanEquipped }
end)

lib.callback.register('dp-phone:server:claimSnakeRewards', function(source)
    local imei = getUsableActiveImei(source)
    if not imei then return { ok = false } end
    local cur = snakeGetCosmeticsForImei(imei)
    local cash = cur.pendingRewards and tonumber(cur.pendingRewards.cashPrize) or 0
    if cash > 0 then
        local Player = QBCore.Functions.GetPlayer(source)
        if Player then
            Player.Functions.AddMoney('bank', cash, 'Premio Temporada Víbora')
        end
    end
    MySQL.query.await('UPDATE dp_phone_snake_cosmetics SET pending_rewards_json = NULL WHERE imei = ?', { imei })
    return { ok = true, cashPaid = cash }
end)

RegisterCommand('dp_snake_season', function(source, args)
    if source ~= 0 and not QBCore.Functions.HasPermission(source, 'admin') and not QBCore.Functions.HasPermission(source, 'god') then
        return
    end
    local action = tostring(args[1] or 'unlock_all'):lower()
    if action == 'unlock_all' then
        local imei = args[2] or (source ~= 0 and getUsableActiveImei(source))
        if not imei then
            print('[DP-Phone] Uso: dp_snake_season unlock_all <IMEI>')
            return
        end
        local allIds = {}
        for _, it in ipairs(SNAKE_COSMETICS_CATALOG) do allIds[#allIds + 1] = it.id end
        snakeGetCosmeticsForImei(imei)
        MySQL.query.await('UPDATE dp_phone_snake_cosmetics SET unlocked_json = ? WHERE imei = ?', { json.encode(allIds), imei })
        print(('^2[DP-Phone] ^7Todos los %d Aspectos de Temporada desbloqueados para %s^0'):format(#allIds, imei))
    elseif action == 'close_month' then
        local curKey = os.date('%Y-%m')
        snakeCloseSeasonAndReset(curKey, curKey)
    end
end, false)

lib.callback.register('dp-phone:server:registerSnakeUser', function(source, imei, username)
    if not canUsePhone(source, imei) then
        return false
    end
    -- 3-15 caracteres: letras, números, punto, guion y guion bajo
    if not isValidString(username, 3, 15) or not username:match('^[%w_%.%-]+$') then
        return false
    end

    if MySQL.scalar.await('SELECT 1 FROM dp_phone_game_users WHERE username = ?', {username}) then
        return false -- El nombre ya está en uso
    end
    if MySQL.scalar.await('SELECT 1 FROM dp_phone_game_users WHERE imei = ?', {imei}) then
        return false -- Este móvil ya tiene un usuario registrado
    end

    local inserted = MySQL.insert.await('INSERT INTO dp_phone_game_users (imei, username, max_score) VALUES (?, ?, 0)',
        {imei, username})
    return inserted ~= nil
end)

-- La interfaz avisa al empezar cada partida: así el servidor sabe cuánto ha durado de verdad
lib.callback.register('dp-phone:server:snakeStart', function(source)
    if not getUsableActiveImei(source) then
        return false
    end
    SnakeSessions[source] = os.time()
    return true
end)

lib.callback.register('dp-phone:server:saveSnakeScore', function(source, imei, score)
    if not canUsePhone(source, imei) then
        return false
    end

    score = math.tointeger(tonumber(score))
    local startedAt = SnakeSessions[source]
    SnakeSessions[source] = nil
    if not score or score < 0 or score % 10 ~= 0 or not startedAt then
        return false
    end

    -- Comprobación anti-trampas: no se pueden hacer más puntos de los que permite el tiempo jugado
    local elapsed = math.max(1, os.time() - startedAt)
    local maxPossible = math.min(srvCfg('snakeMaxScore', 20000), (elapsed + 2) * srvCfg('snakeMaxPointsPerSecond', 20))
    if score > maxPossible then
        warnPrint(source, ('puntuación de Víbora imposible: %d pts en %d s.'):format(score, elapsed))
        return false
    end

    local currentData = MySQL.single.await(
        'SELECT max_score, total_time_played FROM dp_phone_game_users WHERE imei = ?', {imei})
    if not currentData then
        return false
    end

    -- Tiempo jugado REAL en minutos (antes la interfaz mandaba siempre 1)
    local minutes = math.ceil(elapsed / 60)
    MySQL.update.await('UPDATE dp_phone_game_users SET max_score = ?, total_time_played = ? WHERE imei = ?', {math.max(
        currentData.max_score or 0, score), (currentData.total_time_played or 0) + minutes, imei})
    return true
end)

-- ==========================================================
-- SISTEMA DE NOTAS (siempre del móvil que tienes abierto y desbloqueado)
-- ==========================================================
local function sanitizeNote(noteData)
    if type(noteData) ~= 'table' then
        return nil
    end
    local title = type(noteData.title) == 'string' and noteData.title:sub(1, 255) or ''
    local content = type(noteData.content) == 'string' and noteData.content or ''
    if #content > 60000 then
        return nil
    end
    local color = type(noteData.color) == 'string' and noteData.color:match('^#%x%x%x%x?%x?%x?$') or '#ffffff'
    return title, content, color, noteData.is_pinned and 1 or 0
end

lib.callback.register('dp-phone:server:getNotes', function(source)
    local imei = getUsableActiveImei(source)
    if not imei then
        return {}
    end
    return MySQL.query.await('SELECT * FROM dp_phone_notes WHERE imei = ? ORDER BY is_pinned DESC, updated_at DESC',
        {imei}) or {}
end)

lib.callback.register('dp-phone:server:saveNote', function(source, noteData)
    local imei = getUsableActiveImei(source)
    if not imei then
        return false
    end

    local title, content, color, isPinned = sanitizeNote(noteData)
    if not title then
        return false
    end

    local noteId = tonumber(noteData.id)
    if noteId then
        MySQL.update.await(
            'UPDATE dp_phone_notes SET title = ?, content = ?, color = ?, is_pinned = ? WHERE id = ? AND imei = ?',
            {title, content, color, isPinned, noteId, imei})
        return true
    end

    local insertId = MySQL.insert.await(
        'INSERT INTO dp_phone_notes (imei, title, content, color, is_pinned) VALUES (?, ?, ?, ?, ?)',
        {imei, title, content, color, isPinned})
    if insertId then
        noteData.id = insertId
        return noteData
    end
    return false
end)

lib.callback.register('dp-phone:server:deleteNote', function(source, noteId)
    local imei = getUsableActiveImei(source)
    noteId = tonumber(noteId)
    if not imei or not noteId then
        return false
    end
    local affected = MySQL.update.await('DELETE FROM dp_phone_notes WHERE id = ? AND imei = ?', {noteId, imei})
    return (affected or 0) > 0
end)

-- ==========================================================
-- CÁMARA Y GALERÍA
-- La API key vive SOLO en el servidor. El cliente pide una URL de subida de un solo uso
-- (presigned URL de Fivemanage), sube la foto ahí y nos devuelve el enlace final.
-- ==========================================================
lib.callback.register('dp-phone:server:getPhotoUploadUrl', function(source)
    if not getUsableActiveImei(source) then
        return nil
    end
    if rateLimited(source, 'photo', 1500) then
        return nil
    end

    local apiKey = srvCfg('fivemanageAPIKey')
    if not apiKey or apiKey == '' or apiKey == 'PON_AQUI_TU_NUEVA_API_KEY' then
        print('^1[DP-Phone] No hay API key de Fivemanage en config.lua.^0')
        return nil
    end

    local p = promise.new()
    PerformHttpRequest(('https://api.fivemanage.com/api/v3/file/presigned-url?expiresAt=%d'):format(os.time() + 120),
        function(status, body)
            if status ~= 200 or not body then
                print(('^1[DP-Phone] Fivemanage no dio URL de subida (HTTP %s).^0'):format(tostring(status)))
                return p:resolve(nil)
            end
            local ok, data = pcall(json.decode, body)
            p:resolve(ok and type(data) == 'table' and data.data and data.data.presignedUrl or nil)
        end, 'GET', '', {
            ['Authorization'] = apiKey,
            ['User-Agent'] = 'DP-Phone'
        })
    return Citizen.Await(p)
end)

local function isAllowedMediaUrl(url)
    if not isValidString(url, 10, 2048) then
        return false
    end
    for _, prefix in ipairs(srvCfg('allowedImagePrefixes', {'https://r2.fivemanage.com/'})) do
        if url:sub(1, #prefix) == prefix then
            return true
        end
    end
    return false
end

lib.callback.register('dp-phone:server:savePhoto', function(source, imageUrl)
    local imei = getUsableActiveImei(source)
    if not imei then
        return false
    end
    if not isAllowedMediaUrl(imageUrl) then
        warnPrint(source, ('intentó guardar una foto con un enlace no permitido: %s'):format(tostring(imageUrl)))
        return false
    end
    MySQL.insert.await('INSERT INTO dp_phone_gallery (imei, image_url) VALUES (?, ?)', {imei, imageUrl})
    return true
end)

lib.callback.register('dp-phone:server:saveScreenshot', function(source, payload)
    local imei = getUsableActiveImei(source)
    if not imei then
        return { success = false, message = 'Dispositivo no activo.' }
    end
    if rateLimited(source, 'screenshot', 900) then
        return { success = false, message = 'Espera un momento antes de hacer otra captura.' }
    end
    if type(payload) ~= 'table' or type(payload.imageUrl) ~= 'string' then
        return { success = false, message = 'Captura inválida.' }
    end

    local imageUrl = payload.imageUrl
    local isDataImage = imageUrl:sub(1, 22) == 'data:image/webp;base64'
        or imageUrl:sub(1, 22) == 'data:image/jpeg;base64'
        or imageUrl:sub(1, 21) == 'data:image/png;base64'
    if not isDataImage or #imageUrl < 64 or #imageUrl > 2500000 then
        return { success = false, message = 'Formato o tamaño de captura no permitido.' }
    end

    local metaObj = type(payload.metadata) == 'table' and payload.metadata or {}
    local cleanMeta = {
        type = 'screenshot',
        source = 'Captura de pantalla',
        appId = tostring(metaObj.appId or 'desktop'):sub(1, 48),
        appName = tostring(metaObj.appName or 'Escritorio'):sub(1, 64),
        width = tonumber(metaObj.width) or 0,
        height = tonumber(metaObj.height) or 0,
        format = tostring(metaObj.format or 'WEBP'):sub(1, 16),
        sizeBytes = tonumber(metaObj.sizeBytes) or #imageUrl,
        device = tostring(metaObj.device or 'iFruit Tri-Fold'):sub(1, 48),
        imei = imei,
        capturedAt = os.date('!%Y-%m-%dT%H:%M:%SZ'),
    }
    local metaJson = json.encode(cleanMeta)

    local insertId = MySQL.insert.await(
        'INSERT INTO dp_phone_gallery (imei, image_url, is_favorite, metadata) VALUES (?, ?, 0, ?)',
        { imei, imageUrl, metaJson }
    )
    if not insertId then
        return { success = false, message = 'No se pudo guardar en la base de datos.' }
    end

    return {
        success = true,
        item = {
            id = insertId,
            imei = imei,
            image_url = imageUrl,
            is_favorite = 0,
            metadata = metaJson,
            date = os.date('%Y-%m-%d %H:%M:%S'),
        }
    }
end)

lib.callback.register('dp-phone:server:getGalleryPhotos', function(source, clientImei)
    local imei = getUsableActiveImei(source)
    if not imei and isValidString(clientImei, 1, 50) and canUsePhone(source, clientImei) then
        ActivePhone[source] = clientImei
        imei = clientImei
    end
    if not imei then
        return {}
    end
    return MySQL.query.await('SELECT * FROM dp_phone_gallery WHERE imei = ? ORDER BY date DESC LIMIT 50', {imei}) or {}
end)

lib.callback.register('dp-phone:server:captureAndUploadPhoto', function(source)
    local imei = getUsableActiveImei(source)
    if not imei then
        return {
            success = false
        }
    end
    if rateLimited(source, 'photo', 1500) then
        return {
            success = false
        }
    end

    local apiKey = srvCfg('fivemanageAPIKey')
    if not apiKey or apiKey == '' or apiKey == 'PON_AQUI_TU_NUEVA_API_KEY' then
        print('^1[DP-Phone] Falta fivemanageAPIKey en config.lua.^0')
        return {
            success = false
        }
    end

    local p = promise.new()
    exports.screencapture:remoteUpload(source, 'https://api.fivemanage.com/api/v3/file', {
        encoding = 'webp',
        maxWidth = 1280,
        maxHeight = 720,
        filename = ('phone_%s_%d'):format(imei, os.time()),
        headers = {
            ['Authorization'] = apiKey
        }
    }, function(response)

        local data = response
        if type(response) == 'string' then
            local ok, decoded = pcall(json.decode, response)
            data = ok and decoded or nil
        end

        local imageUrl = type(data) == 'table' and ((data.data and data.data.url) or data.url) or nil
        if not imageUrl or not isAllowedMediaUrl(imageUrl) then
            print('^1[DP-Phone] Respuesta inválida de remoteUpload: ' .. tostring(json.encode(response or {})) .. '^0')
            return p:resolve({
                success = false
            })
        end

        MySQL.insert.await('INSERT INTO dp_phone_gallery (imei, image_url) VALUES (?, ?)', {imei, imageUrl})
        p:resolve({
            success = true,
            url = imageUrl
        })
    end, 'blob')

    return Citizen.Await(p)
end)

-- ==========================================================
-- PRUEBA DE GRABACIÓN DE VÍDEO (screencapture en servidor)
-- ==========================================================
local ActiveVideoCaptures = {} -- [source] = captureId

local function extractUploadedUrl(payload)
    local data = payload
    if type(payload) == 'string' then
        local ok, decoded = pcall(json.decode, payload)
        data = ok and decoded or nil
    end
    if type(data) ~= 'table' then
        return nil
    end
    if type(data.data) == 'table' and type(data.data.url) == 'string' then
        return data.data.url
    end
    if type(data.url) == 'string' then
        return data.url
    end
    if type(data.response) == 'table' then
        if type(data.response.data) == 'table' and type(data.response.data.url) == 'string' then
            return data.response.data.url
        end
        if type(data.response.url) == 'string' then
            return data.response.url
        end
    end
    return nil
end

lib.callback.register('dp-phone:server:startVideoCapture', function(source)
    local imei = getUsableActiveImei(source)
    if not imei then
        return {
            ok = false,
            reason = 'locked'
        }
    end
    if ActiveVideoCaptures[source] then
        return {
            ok = false,
            reason = 'already_recording'
        }
    end

    local apiKey = srvCfg('fivemanageAPIKey')
    if not apiKey or apiKey == '' or apiKey == 'PON_AQUI_TU_NUEVA_API_KEY' then
        print('^1[DP-Phone] Falta fivemanageAPIKey en config.lua.^0')
        return {
            ok = false,
            reason = 'no_api_key'
        }
    end

    local ok, captureId = pcall(function()
        return exports.screencapture:startVideoCaptureUpload(source, 'https://api.fivemanage.com/api/v3/file', {
            duration = 30,
            maxWidth = 1920,
            maxHeight = 1080,
            filename = ('video_%s_%d'):format(imei, os.time()),
            headers = {
                ['Authorization'] = apiKey
            }
        }, function(result)
            ActiveVideoCaptures[source] = nil
            if type(result) ~= 'table' or result.status ~= 'success' then
                print(('^1[DP-Phone] Error en captura de vídeo: %s^0'):format(
                    tostring(type(result) == 'table' and result.error or result)))
                return
            end

            local videoUrl = extractUploadedUrl(result.response or result)
            print(('^2[DP-Phone] Vídeo subido (%s): %s^0'):format(tostring(result.captureId), tostring(videoUrl)))

            if videoUrl and isAllowedMediaUrl(videoUrl) then
                MySQL.insert.await('INSERT INTO dp_phone_gallery (imei, image_url) VALUES (?, ?)', {imei, videoUrl})
            else
                print('^3[DP-Phone] Revisa allowedImagePrefixes o la URL devuelta para el vídeo: ' ..
                          tostring(videoUrl) .. '^0')
            end
        end)
    end)

    if not ok or not captureId then
        print('^1[DP-Phone] No se pudo iniciar startVideoCaptureUpload: ' .. tostring(captureId) .. '^0')
        return {
            ok = false
        }
    end

    ActiveVideoCaptures[source] = captureId
    print(('^3[DP-Phone] Vídeo iniciado con captureId=%s^0'):format(tostring(captureId)))
    return {
        ok = true,
        captureId = captureId
    }
end)

lib.callback.register('dp-phone:server:stopVideoCapture', function(source)
    local captureId = ActiveVideoCaptures[source]
    if not captureId then
        return {
            ok = false
        }
    end

    local ok, err = pcall(function()
        if exports.screencapture:isVideoCaptureActive(captureId) then
            exports.screencapture:stopVideoCapture(captureId)
        end
    end)

    if not ok then
        print('^1[DP-Phone] Error al detener vídeo: ' .. tostring(err) .. '^0')
        return {
            ok = false
        }
    end

    return {
        ok = true
    }
end)

-- ==========================================================
-- SUBIDA DE NOTAS DE VOZ A FIVEMANAGE
-- ==========================================================
lib.callback.register('dp-phone:server:getVoiceUploadUrl', function(source)
    local imei = getUsableActiveImei(source)
    if not imei then
        return {
            success = false,
            error = 'No se pudo validar el teléfono.'
        }
    end
    if rateLimited(source, 'voice_upload_url', 250) then
        return {
            success = false,
            error = 'Espera un momento antes de solicitar otra subida.'
        }
    end

    local apiKey = srvCfg('fivemanageAPIKey')
    if not apiKey or apiKey == '' or apiKey == 'PON_AQUI_TU_NUEVA_API_KEY' then
        print('^1[DP-Phone] Falta fivemanageAPIKey en config.lua.^0')
        return {
            success = false,
            error = 'Falta configurar la API key de Fivemanage.'
        }
    end

    local p = promise.new()
    PerformHttpRequest(('https://api.fivemanage.com/api/v3/file/presigned-url?expiresAt=%d'):format(os.time() + 120),
        function(status, resBody)
            if status ~= 200 or type(resBody) ~= 'string' or resBody == '' then
                local errorBody = type(resBody) == 'string' and resBody or tostring(resBody or '')
                if #errorBody > 500 then
                    errorBody = errorBody:sub(1, 500) .. '...'
                end
                print(
                    ('^1[DP-Phone] Error pidiendo URL de subida de audio a Fivemanage (HTTP %s): %s^0'):format(
                        tostring(status), errorBody))
                return p:resolve({
                    success = false,
                    error = ('Fivemanage respondió HTTP %s al solicitar la subida.'):format(tostring(status))
                })
            end

            local ok, response = pcall(json.decode, resBody)
            local uploadUrl = ok and type(response) == 'table' and type(response.data) == 'table' and
                                  response.data.presignedUrl or nil
            if type(uploadUrl) ~= 'string' or uploadUrl:sub(1, 8) ~= 'https://' then
                print(
                    ('^1[DP-Phone] Respuesta inválida al solicitar URL de subida de audio: %s^0'):format(resBody:sub(1,
                        500)))
                return p:resolve({
                    success = false,
                    error = 'Fivemanage devolvió una URL de subida no válida.'
                })
            end

            p:resolve({
                success = true,
                url = uploadUrl
            })
        end, 'GET', '', {
            ['Authorization'] = apiKey,
            ['User-Agent'] = 'DP-Phone'
        })

    return Citizen.Await(p)
end)

lib.callback.register('dp-phone:server:validateVoiceUploadUrl', function(source, url)
    if not getUsableActiveImei(source) then
        return {
            success = false,
            error = 'No se pudo validar el teléfono.'
        }
    end

    if not isAllowedMediaUrl(url) then
        warnPrint(source, ('intentó usar una URL no permitida para una nota de voz: %s'):format(tostring(url)))
        return {
            success = false,
            error = 'La URL devuelta no pertenece a un dominio de medios permitido.'
        }
    end

    print(('^2[DP-Phone] Nota de voz subida correctamente a Fivemanage: %s^0'):format(url))
    return {
        success = true,
        url = url
    }
end)

AddEventHandler('playerDropped', function()
    local src = source
    local captureId = ActiveVideoCaptures[src]
    ActiveVideoCaptures[src] = nil
    if captureId then
        pcall(function()
            exports.screencapture:stopVideoCapture(captureId)
        end)
    end
end)

-- ==========================================================
-- ==========================================================
--  COMUNICACIÓN: CONTACTOS, MENSAJES Y LLAMADAS
-- ==========================================================
-- ==========================================================
local MAX_CONTACTS = 300
local MAX_MESSAGE_LENGTH = 500
local RING_SECONDS = 30

-- "123 4567 890", "1234567890", "123-4567-890" -> "123-4567-890" (nil si no es un número válido)
local function normalizeNumber(value)
    if type(value) ~= 'string' and type(value) ~= 'number' then
        return nil
    end
    local digits = tostring(value):gsub('%D', '')
    if #digits ~= 10 then
        return nil
    end
    return ('%s-%s-%s'):format(digits:sub(1, 3), digits:sub(4, 7), digits:sub(8, 10))
end

-- Número de la SIM que hay en el móvil que el jugador tiene abierto (y desbloqueado)
local function getActiveNumber(src)
    local imei = getUsableActiveImei(src)
    if not imei then
        return nil
    end
    return MySQL.scalar.await('SELECT sim_number FROM dp_phone_sim WHERE imei = ? AND activated = 1 LIMIT 1', {imei}),
        imei
end

-- ¿Quién está conectado llevando encima el móvil con este número? (nil si está "apagado o fuera de cobertura")
-- Caché O(1) de IMEI -> source conectado (evita escanear 350+ inventarios en cada mensaje/grupo)
local ImeiOnlineCache = {} -- [imei] = { src = number, exp = os.clock() + 15 }

local function findOnlineSrcByImeiFast(imei)
    if not imei or imei == '' then return nil end
    -- 1. Lookup O(1) en ActivePhone / caché reciente
    local cached = ImeiOnlineCache[imei]
    local now = os.clock()
    if cached and cached.exp > now then
        if cached.src and GetPlayerPing(cached.src) > 0 then
            return cached.src
        end
        ImeiOnlineCache[imei] = nil
    end
    for pSrc, pImei in pairs(ActivePhone) do
        if pImei == imei and GetPlayerPing(pSrc) > 0 then
            ImeiOnlineCache[imei] = { src = pSrc, exp = now + 15 }
            return pSrc
        end
    end
    -- 2. Fallback: comprobar inventarios solo si el jugador aún no abrió el móvil en esta sesión
    for _, playerSrc in pairs(QBCore.Functions.GetPlayers()) do
        if findPhoneItem(playerSrc, imei) then
            ImeiOnlineCache[imei] = { src = playerSrc, exp = now + 15 }
            return playerSrc
        end
    end
    ImeiOnlineCache[imei] = { src = false, exp = now + 5 }
    return nil
end

-- Marca en silencio los mensajes recibidos mientras el jugador estaba desconectado (sin spamear notificaciones)
-- y actualiza a doble check (✓✓) al remitente si está conectado
local function syncOfflineDeliveriesForPlayer(src)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return end
    local items = Player.PlayerData.items
    if type(items) ~= 'table' then return end

    local imeis = {}
    for _, item in pairs(items) do
        if type(item) == 'table' and item.info and item.info.imei and tostring(item.info.imei) ~= '' then
            imeis[tostring(item.info.imei)] = true
        end
    end
    if not next(imeis) then return end

    local now = os.clock()
    for imei in pairs(imeis) do
        ImeiOnlineCache[imei] = { src = src, exp = now + 60 }
        local simNum = MySQL.scalar.await(
            'SELECT sim_number FROM dp_phone_sim WHERE imei = ? AND activated = 1 LIMIT 1',
            { imei }
        )
        if simNum and simNum ~= '' then
            local pendingSenders = MySQL.query.await(
                'SELECT DISTINCT sim_number FROM dp_phone_messages WHERE target_number = ? AND is_delivered = 0 LIMIT 100',
                { simNum }
            ) or {}
            if #pendingSenders > 0 then
                MySQL.update.await(
                    'UPDATE dp_phone_messages SET is_delivered = 1 WHERE target_number = ? AND is_delivered = 0',
                    { simNum }
                )
                for _, row in ipairs(pendingSenders) do
                    local senderNum = row.sim_number
                    if senderNum and senderNum ~= '' then
                        local senderSrc = findOnlineByNumber(senderNum)
                        if senderSrc then
                            TriggerClientEvent('dp-phone:client:messageStatus', senderSrc, {
                                number = simNum,
                                status = 'delivered'
                            })
                        end
                    end
                end
            end
        end
    end
end

AddEventHandler('QBCore:Server:PlayerLoaded', function(Player)
    local src = Player and Player.PlayerData and Player.PlayerData.source
    if not src then return end
    SetTimeout(2500, function()
        if GetPlayerPing(src) > 0 then
            pcall(syncOfflineDeliveriesForPlayer, src)
        end
    end)
end)

local function findOnlineByNumber(number)
    local imei = MySQL.scalar.await('SELECT imei FROM dp_phone_sim WHERE sim_number = ? AND activated = 1 LIMIT 1',
        {number})
    if not imei then
        return nil
    end
    local playerSrc = findOnlineSrcByImeiFast(imei)
    if playerSrc then
        return playerSrc, imei
    end
    return nil, imei
end

local function numberExists(number)
    return MySQL.scalar.await('SELECT 1 FROM dp_phone_sim WHERE sim_number = ? LIMIT 1', {number}) ~= nil
end

-- Nombre con el que `ownerNumber` tiene guardado a `number` en sus contactos
local function contactName(ownerNumber, number)
    return MySQL.scalar.await('SELECT name FROM dp_phone_contacts WHERE sim_number = ? AND number = ? LIMIT 1',
        {ownerNumber, number})
end

local function cleanText(value, maxLen)
    if type(value) ~= 'string' then
        return nil
    end
    value = value:gsub('[%c]', function(c)
        return c == '\n' and '\n' or ''
    end)
    value = value:match('^%s*(.-)%s*$')
    if value == '' then
        return nil
    end
    return value:sub(1, maxLen)
end

local function loadPhoneProfile(src)
    local Player = QBCore.Functions.GetPlayer(src)
    local citizenid = Player and Player.PlayerData and Player.PlayerData.citizenid
    if not citizenid then
        return nil
    end

    local profile = MySQL.single.await(
        'SELECT first_name, last_name, avatar_url, email, address_text FROM dp_phone_profiles WHERE citizenid = ? LIMIT 1',
        {citizenid})
    if not profile then
        local charinfo = Player.PlayerData.charinfo or {}
        MySQL.insert.await('INSERT IGNORE INTO dp_phone_profiles (citizenid, first_name, last_name) VALUES (?, ?, ?)',
            {citizenid, cleanText(charinfo.firstname, 50), cleanText(charinfo.lastname, 50)})
        profile = MySQL.single.await(
            'SELECT first_name, last_name, avatar_url, email, address_text FROM dp_phone_profiles WHERE citizenid = ? LIMIT 1',
            {citizenid})
    end
    if not profile then
        return nil
    end

    local number = getActiveNumber(src)
    return {
        firstName = profile.first_name or '',
        lastName = profile.last_name or '',
        name = table.concat({profile.first_name or '', profile.last_name or ''}, ' '):match('^%s*(.-)%s*$'),
        avatarUrl = profile.avatar_url or '',
        email = profile.email or '',
        address = profile.address_text or '',
        number = number or ''
    }
end

lib.callback.register('dp-phone:server:getPhoneProfile', function(src)
    local profile = loadPhoneProfile(src)
    if not profile then
        return {
            ok = false,
            message = 'No se pudo cargar el perfil del personaje.'
        }
    end
    return {
        ok = true,
        profile = profile
    }
end)

lib.callback.register('dp-phone:server:savePhoneProfile', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    local citizenid = Player and Player.PlayerData and Player.PlayerData.citizenid
    if not citizenid or type(data) ~= 'table' then
        return {
            ok = false,
            message = 'No se pudo identificar al personaje.'
        }
    end
    if rateLimited(src, 'profile', 300) then
        return {
            ok = false,
            message = 'Espera un momento antes de volver a guardar el perfil.'
        }
    end

    local firstName = cleanText(data.firstName, 50) or ''
    local lastName = cleanText(data.lastName, 50) or ''
    if firstName == '' and lastName == '' then
        return {
            ok = false,
            message = 'Escribe al menos un nombre.'
        }
    end

    local rawAvatar = cleanText(data.avatarUrl, 512)
    local avatarUrl = rawAvatar and (rawAvatar:match('^https://') or rawAvatar:match('^http://')) and rawAvatar or nil
    local email = cleanText(data.email, 120)
    local address = cleanText(data.address, 255)
    MySQL.update.await([[
        INSERT INTO dp_phone_profiles (citizenid, first_name, last_name, avatar_url, email, address_text)
        VALUES (?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE first_name = VALUES(first_name), last_name = VALUES(last_name),
            avatar_url = VALUES(avatar_url), email = VALUES(email), address_text = VALUES(address_text)
    ]], {citizenid, firstName, lastName, avatarUrl, email, address})

    local profile = loadPhoneProfile(src)
    if not profile then
        return {
            ok = false,
            message = 'No se pudo confirmar el perfil guardado.'
        }
    end
    return {
        ok = true,
        profile = profile
    }
end)

-- ----------------------------------------------------------
-- DATOS BÁSICOS (mi número + contactos)
-- ----------------------------------------------------------
lib.callback.register('dp-phone:server:getCommsData', function(src)
    local imei = getUsableActiveImei(src)
    if not imei then
        return {
            locked = true
        }
    end
    local number = MySQL.scalar.await('SELECT sim_number FROM dp_phone_sim WHERE imei = ? AND activated = 1 LIMIT 1',
        {imei})
    if not number then
        return {
            number = nil,
            contacts = {}
        }
    end
    local contacts = MySQL.query.await(
        'SELECT id, name, number, avatar_url, email, address_text FROM dp_phone_contacts WHERE sim_number = ? ORDER BY name ASC LIMIT ?',
        {number, MAX_CONTACTS}) or {}

    -- Perfiles públicos (1 sola query SQL + cruce en memoria O(1), apto para 350+ jugadores)
    local publicProfiles = {}
    pcall(function()
        local imeiToCid = {}
        for playerSrc, playerImei in pairs(ActivePhone) do
            if playerImei then
                local P = QBCore.Functions.GetPlayer(playerSrc)
                local cid = P and P.PlayerData and P.PlayerData.citizenid
                if cid then
                    imeiToCid[tostring(playerImei)] = tostring(cid)
                end
            end
        end
        if not next(imeiToCid) then return end

        local pubRows = MySQL.query.await(
            'SELECT citizenid, first_name, last_name, avatar_url FROM dp_phone_profiles LIMIT 500'
        ) or {}
        local byCid = {}
        for _, r in ipairs(pubRows) do
            local fullName = table.concat({r.first_name or '', r.last_name or ''}, ' '):match('^%s*(.-)%s*$')
            byCid[tostring(r.citizenid)] = {
                name = fullName,
                avatarUrl = r.avatar_url or ''
            }
        end

        local simRows = MySQL.query.await(
            'SELECT sim_number, imei FROM dp_phone_sim WHERE activated = 1 AND imei IS NOT NULL LIMIT 1000'
        ) or {}
        for _, sr in ipairs(simRows) do
            local cid = imeiToCid[tostring(sr.imei)]
            local prof = cid and byCid[cid] or nil
            if prof and sr.sim_number and sr.sim_number ~= '' then
                publicProfiles[tostring(sr.sim_number)] = {
                    name = (prof.name ~= '' and prof.name) or tostring(sr.sim_number),
                    avatarUrl = prof.avatarUrl or ''
                }
            end
        end
    end)

    return {
        number = number,
        contacts = contacts,
        publicProfiles = publicProfiles,
        blackout = currentBlackout
    }
end)

-- Aceptar tarjeta de contacto compartida: SIEMPRE crea un nuevo contacto con el snapshot congelado (nombre, número, foto, email, dirección)
lib.callback.register('dp-phone:server:acceptSharedContact', function(src, data)
    local myNumber = getActiveNumber(src)
    if not myNumber then
        return { ok = false, message = 'No tienes una tarjeta SIM activa.' }
    end
    if type(data) ~= 'table' then
        return { ok = false, message = 'Datos de contacto inválidos.' }
    end
    local contactNumber = cleanText(data.number, 20)
    if not contactNumber or contactNumber == '' then
        return { ok = false, message = 'La tarjeta no contiene un número válido.' }
    end
    local contactName = cleanText(data.name, 50)
    if not contactName or contactName == '' then
        contactName = contactNumber
    end
    local rawAvatar = cleanText(data.avatarUrl, 512)
    local avatarUrl = rawAvatar and (rawAvatar:match('^https://') or rawAvatar:match('^http://')) and rawAvatar or nil
    local email = cleanText(data.email, 120)
    local address = cleanText(data.address, 255)

    local insertId = MySQL.insert.await(
        'INSERT INTO dp_phone_contacts (sim_number, name, number, avatar_url, email, address_text) VALUES (?, ?, ?, ?, ?, ?)',
        { myNumber, contactName, contactNumber, avatarUrl, email, address }
    )
    if not insertId then
        return { ok = false, message = 'No se pudo guardar el contacto en tu agenda.' }
    end

    return {
        ok = true,
        contact = {
            id = insertId,
            name = contactName,
            number = contactNumber,
            avatar_url = avatarUrl or '',
            email = email or '',
            address_text = address or ''
        }
    }
end)

local TEST_UNKNOWN_SENDERS = {{
    number = '555-0199-104',
    name = '555-0199-104'
}, {
    number = '555-0184-219',
    name = '555-0184-219'
}, {
    number = '555-0172-883',
    name = '555-0172-883'
}, {
    number = '555-0165-410',
    name = '555-0165-410'
}}

local TEST_RANDOM_MESSAGES = {'Oye, ¿sigues disponible por la zona ahora mismo?',
                              'Acabo de pasar por el taller y me acordé de ti.',
                              '¿Me confirmas a qué hora quedamos al final?',
                              'Te dejé un aviso pendiente hace un rato, revísalo cuando puedas.',
                              '¡Qué locura de tarde por aquí! Todo en orden por ahora.',
                              '¿Tienes un momento para hablar rápido?'}

lib.callback.register('dp-phone:server:buildTestMessage', function(src, mode)
    local myNumber = getActiveNumber(src)
    if not myNumber then
        return {
            ok = false,
            message = 'Necesitas una SIM activa.'
        }
    end

    local text = TEST_RANDOM_MESSAGES[math.random(1, #TEST_RANDOM_MESSAGES)]

    -- Si se pide grupo (o aleatoriamente si hay grupos disponibles)
    if mode == 'group' then
        local groupRow = MySQL.single.await([[
            SELECT g.id, g.name, g.group_number
            FROM dp_phone_message_groups g
            JOIN dp_phone_message_group_members gm ON gm.group_id = g.id
            WHERE BINARY gm.member_number = BINARY ?
            ORDER BY RAND() LIMIT 1
        ]], {myNumber})

        if groupRow then
            local senderRow = MySQL.single.await([[
                SELECT member_number, name FROM dp_phone_message_group_members
                WHERE group_id = ? AND BINARY member_number <> BINARY ?
                ORDER BY RAND() LIMIT 1
            ]], {groupRow.id, myNumber}) or {
                member_number = '555-0182-101',
                name = 'Sofía Ruiz'
            }

            local insertId = MySQL.insert.await([[
                INSERT INTO dp_phone_message_group_messages
                    (group_id, sender_number, sender_name, message, delivery_status, created_at)
                VALUES (?, ?, ?, ?, 'sent', NOW())
            ]], {groupRow.id, senderRow.member_number, senderRow.name, text})

            if insertId then
                return {
                    ok = true,
                    isGroup = true,
                    groupId = tonumber(groupRow.id),
                    groupName = groupRow.name,
                    message = {
                        id = insertId,
                        groupId = tonumber(groupRow.id),
                        groupName = groupRow.name,
                        from = senderRow.member_number,
                        from_name = senderRow.name,
                        to = groupRow.group_number,
                        mine = false,
                        text = text,
                        read = false,
                        delivered = true,
                        status = 'sent',
                        time = os.date('%Y-%m-%d %H:%M:%S')
                    }
                }
            end
        end
    end

    -- Chat privado 1 a 1: contacto guardado o número externo que exista como SIM
    local contacts = MySQL.query.await('SELECT name, number FROM dp_phone_contacts WHERE sim_number = ? LIMIT 100',
        {myNumber}) or {}

    local senderNumber
    local senderLabel

    if #contacts > 0 and math.random(1, 100) <= 60 then
        local picked = contacts[math.random(1, #contacts)]
        senderNumber = tostring(picked.number)
        senderLabel = tostring(picked.name or picked.number)
    else
        local pickedUnknown = TEST_UNKNOWN_SENDERS[math.random(1, #TEST_UNKNOWN_SENDERS)]
        senderNumber = pickedUnknown.number
        senderLabel = pickedUnknown.name
    end

    local insertId = MySQL.insert.await([[
        INSERT INTO dp_phone_messages
            (sim_number, target_number, message, time, is_read, is_delivered)
        VALUES (?, ?, ?, NOW(), 0, 1)
    ]], {senderNumber, myNumber, text})

    if not insertId then
        return {
            ok = false,
            message = 'No se pudo guardar el mensaje en la base de datos.'
        }
    end

    return {
        ok = true,
        isGroup = false,
        message = {
            id = insertId,
            from = senderNumber,
            from_name = senderLabel,
            to = myNumber,
            mine = false,
            text = text,
            read = false,
            delivered = true,
            status = 'delivered',
            time = os.date('%Y-%m-%d %H:%M:%S')
        }
    }
end)

-- ----------------------------------------------------------
-- CONTACTOS
-- ----------------------------------------------------------
lib.callback.register('dp-phone:server:saveContact', function(src, data)
    local myNumber = getActiveNumber(src)
    if not myNumber or type(data) ~= 'table' then
        return {
            ok = false,
            message = 'Necesitas una SIM.'
        }
    end
    if rateLimited(src, 'contact', 300) then
        return {
            ok = false
        }
    end

    local name = cleanText(data.name, 40)
    local number = normalizeNumber(data.number)
    if not name then
        return {
            ok = false,
            message = 'Escribe un nombre.'
        }
    end
    if not number then
        return {
            ok = false,
            message = 'El número debe tener 10 cifras (XXX-XXXX-XXX).'
        }
    end

    local avatarUrl = nil
    if data.avatarUrl ~= nil or data.avatar_url ~= nil then
        local rawAv = tostring(data.avatarUrl or data.avatar_url or ''):match('^%s*(.-)%s*$')
        if rawAv ~= '' and #rawAv <= 512 and (rawAv:match('^https://') or rawAv:match('^http://')) then
            avatarUrl = rawAv
        end
    end
    local email = cleanText(data.email, 120)
    local address = cleanText(data.address, 255)

    local id = tonumber(data.id)
    if id then
        local exists = MySQL.scalar.await('SELECT 1 FROM dp_phone_contacts WHERE id = ? AND sim_number = ? LIMIT 1',
            {id, myNumber})
        if not exists then
            return {
                ok = false,
                message = 'Ese contacto no existe.'
            }
        end
        MySQL.update.await(
            'UPDATE dp_phone_contacts SET name = ?, number = ?, avatar_url = ?, email = ?, address_text = ? WHERE id = ? AND sim_number = ?',
            {name, number, avatarUrl, email, address, id, myNumber})
    else
        local count = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_contacts WHERE sim_number = ?', {myNumber}) or 0
        if count >= MAX_CONTACTS then
            return {
                ok = false,
                message = ('Máximo %d contactos.'):format(MAX_CONTACTS)
            }
        end
        id = MySQL.insert.await(
            'INSERT INTO dp_phone_contacts (sim_number, name, number, avatar_url, email, address_text) VALUES (?, ?, ?, ?, ?, ?)',
            {myNumber, name, number, avatarUrl, email, address})
    end

    return {
        ok = true,
        contact = {
            id = id,
            name = name,
            number = number,
            avatarUrl = avatarUrl,
            avatar_url = avatarUrl,
            email = email,
            address = address
        }
    }
end)

lib.callback.register('dp-phone:server:deleteContact', function(src, data)
    local myNumber = getActiveNumber(src)
    local id = type(data) == 'table' and tonumber(data.id) or nil
    if not myNumber or not id then
        return false
    end
    local affected = MySQL.update.await('DELETE FROM dp_phone_contacts WHERE id = ? AND sim_number = ?', {id, myNumber})
    return (affected or 0) > 0
end)

-- ----------------------------------------------------------
-- MENSAJES  (sim_number = quien envía, target_number = quien recibe)
-- ----------------------------------------------------------
local function formatMessage(row, myNumber)
    local image = row.image_url
    local mine = row.sim_number == myNumber
    local read = dbBool(row.is_read)
    local delivered = dbBool(row.is_delivered) or read
    return {
        id = row.id,
        from = row.sim_number,
        to = row.target_number,
        mine = mine,
        text = row.message,
        image = image,
        mediaType = row.media_type or (image and 'image' or nil),
        mediaDuration = tonumber(row.media_duration),
        location = row.location,
        read = read,
        delivered = delivered,
        status = read and 'read' or delivered and 'delivered' or mine and 'sent' or nil,
        time = row.time
    }
end

lib.callback.register('dp-phone:server:getConversations', function(src)
    local myNumber = getActiveNumber(src)
    if not myNumber then
        return {}
    end

    -- Último mensaje de cada conversación + no leídos
    local rows = MySQL.query.await([[
        SELECT m.*, c.other, c.unread FROM dp_phone_messages m
        JOIN (
            SELECT IF(sim_number = ?, target_number, sim_number) AS other,
                   MAX(id) AS last_id,
                   SUM(target_number = ? AND is_read = 0) AS unread
            FROM dp_phone_messages
            WHERE sim_number = ? OR target_number = ?
            GROUP BY other
        ) c ON m.id = c.last_id
        ORDER BY m.id DESC
        LIMIT 100
    ]], {myNumber, myNumber, myNumber, myNumber}) or {}

    local names = {}
    for _, row in ipairs(MySQL.query
                             .await('SELECT name, number FROM dp_phone_contacts WHERE sim_number = ?', {myNumber}) or {}) do
        names[row.number] = row.name
    end

    local list = {}
    for _, row in ipairs(rows) do
        local msg = formatMessage(row, myNumber)
        list[#list + 1] = {
            number = row.other,
            name = names[row.other],
            unread = tonumber(row.unread) or 0,
            last = msg
        }
    end

    local groupRows = MySQL.query.await([[
        SELECT g.id AS group_id, g.group_key, g.name, g.group_number, g.avatar_url,
               gm.last_read_id,
               (SELECT COUNT(*) FROM dp_phone_message_group_messages unread
                WHERE unread.group_id = g.id AND unread.id > gm.last_read_id
                  AND BINARY unread.sender_number <> BINARY ?) AS unread,
               (SELECT last.id FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_id,
               (SELECT last.sender_number FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_sender_number,
               (SELECT last.sender_name FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_sender_name,
               (SELECT last.message FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_message,
               (SELECT last.image_url FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_image,
               (SELECT last.media_type FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_media_type,
               (SELECT last.media_duration FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_media_duration,
               (SELECT last.delivery_status FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_status,
               (SELECT last.location FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_location,
               (SELECT last.created_at FROM dp_phone_message_group_messages last
                WHERE last.group_id = g.id ORDER BY last.id DESC LIMIT 1) AS last_time
        FROM dp_phone_message_groups g
        JOIN dp_phone_message_group_members gm ON gm.group_id = g.id
        WHERE BINARY gm.member_number = BINARY ?
        ORDER BY last_id DESC
        LIMIT 100
    ]], {myNumber, myNumber}) or {}

    local groupIds = {}
    local placeholders = {}
    for _, row in ipairs(groupRows) do
        local groupId = tonumber(row.group_id)
        if groupId then
            groupIds[#groupIds + 1] = groupId
            placeholders[#placeholders + 1] = '?'
        end
    end

    local membersByGroup = {}
    if #groupIds > 0 then
        local memberRows = MySQL.query.await(
            ('SELECT group_id, member_number, name, role, avatar_url FROM dp_phone_message_group_members WHERE group_id IN (%s) AND is_owner = 0 ORDER BY id ASC'):format(
                table.concat(placeholders, ',')), groupIds) or {}
        for _, member in ipairs(memberRows) do
            local groupId = tonumber(member.group_id)
            membersByGroup[groupId] = membersByGroup[groupId] or {}
            membersByGroup[groupId][#membersByGroup[groupId] + 1] = {
                name = member.name,
                number = member.member_number,
                role = member.role,
                avatarUrl = member.avatar_url
            }
        end
    end

    for _, row in ipairs(groupRows) do
        local groupId = tonumber(row.group_id)
        local last = nil
        if row.last_id then
            last = {
                id = row.last_id,
                from = row.last_sender_number,
                to = row.group_number,
                mine = row.last_sender_number == myNumber,
                sender = row.last_sender_name,
                text = row.last_message,
                image = row.last_image,
                mediaType = row.last_media_type,
                mediaDuration = tonumber(row.last_media_duration),
                location = row.last_location,
                read = false,
                status = row.last_status or 'sent',
                time = row.last_time
            }
        end
        list[#list + 1] = {
            groupId = groupId,
            groupKey = row.group_key,
            number = row.group_number,
            name = row.name,
            avatarUrl = row.avatar_url,
            isGroup = true,
            members = membersByGroup[groupId] or {},
            unread = tonumber(row.unread) or 0,
            last = last
        }
    end
    return list
end)


lib.callback.register('dp-phone:server:getMessages', function(src, data)
    local myNumber = getActiveNumber(src)
    local other = type(data) == 'table' and normalizeNumber(data.number) or nil
    if not myNumber or not other then
        return {}
    end

    local rows = MySQL.query.await([[
        SELECT * FROM (
            SELECT * FROM dp_phone_messages
            WHERE (sim_number = ? AND target_number = ?) OR (sim_number = ? AND target_number = ?)
            ORDER BY id DESC LIMIT 150
        ) t ORDER BY id ASC
    ]], {myNumber, other, other, myNumber}) or {}

    local unreadIds = {}
    for _, row in ipairs(rows) do
        if row.sim_number == other and not dbBool(row.is_read) then
            unreadIds[#unreadIds + 1] = row.id
        end
    end

    -- Al abrir la conversación, lo recibido queda leído
    MySQL.update.await(
        'UPDATE dp_phone_messages SET is_read = 1, is_delivered = 1 WHERE sim_number = ? AND target_number = ? AND is_read = 0',
        {other, myNumber})

    local senderSrc = #unreadIds > 0 and findOnlineByNumber(other) or nil
    if senderSrc then
        for _, messageId in ipairs(unreadIds) do
            TriggerClientEvent('dp-phone:client:messageStatus', senderSrc, {
                messageId = messageId,
                number = myNumber,
                status = 'read'
            })
        end
    end

    local list = {}
    for i, row in ipairs(rows) do
        list[i] = formatMessage(row, myNumber)
    end
    return list
end)


local function getPhoneMessageGroupMember(groupId, number)
    return MySQL.single.await([[
        SELECT g.id, g.name, g.group_number, g.simulate_receipts, gm.member_number
        FROM dp_phone_message_groups g
        JOIN dp_phone_message_group_members gm ON gm.group_id = g.id
        WHERE g.id = ? AND BINARY gm.member_number = BINARY ?
        LIMIT 1
    ]], {groupId, number})
end

local function formatPhoneMessageGroupMessage(row, myNumber, groupNumber)
    local mine = row.sender_number == myNumber
    return {
        id = row.id,
        from = row.sender_number,
        to = groupNumber,
        mine = mine,
        sender = mine and 'Tú' or row.sender_name,
        text = row.message,
        image = row.image_url,
        mediaType = row.media_type or (row.image_url and 'image' or nil),
        mediaDuration = tonumber(row.media_duration),
        location = row.location,
        read = false,
        status = row.delivery_status or 'sent',
        time = row.created_at
    }
end

lib.callback.register('dp-phone:server:getGroupMessages', function(src, data)
    local myNumber = getActiveNumber(src)
    local groupId = type(data) == 'table' and tonumber(data.groupId) or nil
    if not myNumber or not groupId or groupId < 1 then
        return {}
    end

    groupId = math.floor(groupId)
    local group = getPhoneMessageGroupMember(groupId, myNumber)
    if not group then
        return {}
    end

    local rows = MySQL.query.await([[
        SELECT * FROM (
            SELECT * FROM dp_phone_message_group_messages
            WHERE group_id = ? ORDER BY id DESC LIMIT 150
        ) recent ORDER BY id ASC
    ]], {groupId}) or {}

    MySQL.update.await([[
        UPDATE dp_phone_message_group_members gm
        SET gm.last_read_id = (
            SELECT COALESCE(MAX(message.id), 0)
            FROM dp_phone_message_group_messages message
            WHERE message.group_id = ?
        )
        WHERE gm.group_id = ? AND BINARY gm.member_number = BINARY ?
    ]], {groupId, groupId, myNumber})

    local messages = {}
    for i, row in ipairs(rows) do
        messages[i] = formatPhoneMessageGroupMessage(row, myNumber, group.group_number)
    end
    return messages
end)

local function isAllowedSmsMediaUrl(url)
    if type(url) ~= 'string' or #url > 2048 then
        return false
    end
    for _, prefix in ipairs(srvCfg('allowedImagePrefixes', {'https://r2.fivemanage.com/'})) do
        if url:sub(1, #prefix) == prefix then
            return true
        end
    end
    return false
end

lib.callback.register('dp-phone:server:sendMessage', function(src, data)
    local myNumber = getActiveNumber(src)
    if not myNumber then
        return {
            ok = false,
            message = 'Necesitas una SIM.'
        }
    end
    if type(data) ~= 'table' then
        return {
            ok = false
        }
    end
    if currentBlackout then
        return {
            ok = false,
            message = 'Sin cobertura.'
        }
    end
    if rateLimited(src, 'message', 700) then
        return {
            ok = false,
            message = 'Vas demasiado rápido.'
        }
    end

    local to = normalizeNumber(data.number)
    if not to then
        return {
            ok = false,
            message = 'Número no válido.'
        }
    end
    if to == myNumber then
        return {
            ok = false,
            message = 'No puedes escribirte a ti mismo.'
        }
    end
    local isDemoNumber = tostring(to):sub(1, 4) == '555-'
    if not isDemoNumber and not numberExists(to) then
        return {
            ok = false,
            message = 'Ese número no existe.'
        }
    end

    local text = cleanText(data.text, MAX_MESSAGE_LENGTH)
    local image = data.image
    local mediaType = data.mediaType
    if image ~= nil then
        if mediaType ~= 'image' and mediaType ~= 'video' and mediaType ~= 'audio' then
            mediaType = 'image'
        end
        if not isAllowedSmsMediaUrl(image) then
            warnPrint(src, 'intentó enviar un SMS con una URL multimedia no permitida')
            return {
                ok = false,
                message = 'La URL del archivo multimedia no está permitida.'
            }
        end
    else
        mediaType = nil
    end
    local mediaDuration = nil
    if mediaType == 'audio' then
        local duration = tonumber(data.mediaDuration)
        if duration and duration >= 1 and duration <= 600 then
            mediaDuration = math.floor(duration)
        end
    end
    -- La ubicación la pone el cliente de Lua (no la interfaz): "x,y"
    local location = nil
    if type(data.location) == 'table' and tonumber(data.location.x) and tonumber(data.location.y) then
        location = ('%.2f,%.2f'):format(tonumber(data.location.x), tonumber(data.location.y))
    end
    if not text and not image and not location then
        return {
            ok = false
        }
    end

    local id = MySQL.insert.await([[
        INSERT INTO dp_phone_messages
            (sim_number, target_number, message, image_url, media_type, media_duration, location, is_read)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    ]], {myNumber, to, text, image, mediaType, mediaDuration, location})
    if not id then
        return {
            ok = false,
            message = 'No se pudo enviar.'
        }
    end

    local row = MySQL.single.await('SELECT * FROM dp_phone_messages WHERE id = ?', {id})

    -- Entrega en directo si el destinatario lleva el móvil encima
    local targetSrc = findOnlineByNumber(to)
    if targetSrc then
        MySQL.update.await('UPDATE dp_phone_messages SET is_delivered = 1 WHERE id = ?', {id})
        row.is_delivered = 1
        local msg = formatMessage(row, to)
        msg.from_name = contactName(to, myNumber)
        TriggerClientEvent('dp-phone:client:newMessage', targetSrc, msg)
    end

    return {
        ok = true,
        message = formatMessage(row, myNumber)
    }
end)

lib.callback.register('dp-phone:server:sendGroupMessage', function(src, data)
    local myNumber = getActiveNumber(src)
    local groupId = type(data) == 'table' and tonumber(data.groupId) or nil
    if not myNumber then
        return {
            ok = false,
            message = 'Necesitas una SIM.'
        }
    end
    if type(data) ~= 'table' or not groupId or groupId < 1 then
        return {
            ok = false,
            message = 'Grupo no válido.'
        }
    end
    if currentBlackout then
        return {
            ok = false,
            message = 'Sin cobertura.'
        }
    end
    if rateLimited(src, 'group-message', 700) then
        return {
            ok = false,
            message = 'Vas demasiado rápido.'
        }
    end

    groupId = math.floor(groupId)
    local group = getPhoneMessageGroupMember(groupId, myNumber)
    if not group then
        return {
            ok = false,
            message = 'No formas parte de este grupo.'
        }
    end

    local text = cleanText(data.text, MAX_MESSAGE_LENGTH)
    local image = data.image
    local mediaType = data.mediaType
    if image ~= nil then
        if mediaType ~= 'image' and mediaType ~= 'video' and mediaType ~= 'audio' then
            mediaType = 'image'
        end
        if not isAllowedSmsMediaUrl(image) then
            warnPrint(src, 'intentó enviar un mensaje de grupo con una URL multimedia no permitida')
            return {
                ok = false,
                message = 'La URL del archivo multimedia no está permitida.'
            }
        end
    else
        mediaType = nil
    end
    local mediaDuration = nil
    if mediaType == 'audio' then
        local duration = tonumber(data.mediaDuration)
        if duration and duration >= 1 and duration <= 600 then
            mediaDuration = math.floor(duration)
        end
    end
    local location = nil
    if type(data.location) == 'table' and tonumber(data.location.x) and tonumber(data.location.y) then
        location = ('%.2f,%.2f'):format(tonumber(data.location.x), tonumber(data.location.y))
    end
    if not text and not image and not location then
        return {
            ok = false,
            message = 'Escribe un mensaje o adjunta contenido.'
        }
    end

    local senderName = MySQL.scalar.await([[
        SELECT name FROM dp_phone_message_group_members
        WHERE group_id = ? AND BINARY member_number = BINARY ? LIMIT 1
    ]], {groupId, myNumber}) or 'Usuario'
    local id = MySQL.insert.await([[
        INSERT INTO dp_phone_message_group_messages
            (group_id, sender_number, sender_name, message, image_url, media_type, media_duration, location)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ]], {groupId, myNumber, senderName, text, image, mediaType, mediaDuration, location})
    if not id then
        return {
            ok = false,
            message = 'No se pudo enviar.'
        }
    end

    local row = MySQL.single.await('SELECT * FROM dp_phone_message_group_messages WHERE id = ?', {id})
    local message = formatPhoneMessageGroupMessage(row, myNumber, group.group_number)
    local members = MySQL.query.await([[
        SELECT member_number FROM dp_phone_message_group_members
        WHERE group_id = ? AND BINARY member_number <> BINARY ?
    ]], {groupId, myNumber}) or {}
    local deliveredToMember = false
    for _, member in ipairs(members) do
        local targetSrc = findOnlineByNumber(member.member_number)
        if targetSrc then
            deliveredToMember = true
            TriggerClientEvent('dp-phone:client:newGroupMessage', targetSrc, {
                groupId = groupId,
                groupName = group.name
            })
        end
    end

    local simulateReceipts = dbBool(group.simulate_receipts)
    if deliveredToMember and not simulateReceipts then
        MySQL.update.await([[
            UPDATE dp_phone_message_group_messages
            SET delivery_status = 'delivered'
            WHERE id = ? AND group_id = ? AND delivery_status = 'sent'
        ]], {id, groupId})
        row.delivery_status = 'delivered'
        message.status = 'delivered'
    end
    if simulateReceipts then
        SetTimeout(1200, function()
            local changed = MySQL.update.await([[
                UPDATE dp_phone_message_group_messages
                SET delivery_status = 'delivered'
                WHERE id = ? AND group_id = ? AND delivery_status = 'sent'
            ]], {id, groupId})
            if (changed or 0) > 0 and getActiveNumber(src) == myNumber then
                TriggerClientEvent('dp-phone:client:messageStatus', src, {
                    groupId = groupId,
                    messageId = id,
                    status = 'delivered'
                })
            end
        end)
        SetTimeout(3400, function()
            local changed = MySQL.update.await([[
                UPDATE dp_phone_message_group_messages
                SET delivery_status = 'read'
                WHERE id = ? AND group_id = ? AND delivery_status IN ('sent', 'delivered')
            ]], {id, groupId})
            if (changed or 0) > 0 and getActiveNumber(src) == myNumber then
                TriggerClientEvent('dp-phone:client:messageStatus', src, {
                    groupId = groupId,
                    messageId = id,
                    status = 'read'
                })
            end
        end)
    end

    return {
        ok = true,
        message = message
    }
end)

-- ----------------------------------------------------------
-- LLAMADAS
-- Estados: 'ringing' (sonando) -> 'active' (hablando) -> fin
-- ----------------------------------------------------------
local Calls = {} -- [callId] = { id, caller, callerNumber, callerImei, target, targetNumber, targetImei, state, startedAt, answeredAt }
local PlayerCall = {} -- [src] = callId
local nextCallId = 1000

local voiceSystem = (Config.voice or 'pma-voice'):lower()

-- SaltyChat se gestiona desde el servidor; pma-voice desde el cliente (ver cl_main.lua)
local function voiceJoin(src, call)
    if voiceSystem == 'saltychat' and GetResourceState('saltychat') == 'started' then
        exports.saltychat:AddPlayerToCall(tostring(call.id), src)
    end
end

local function voiceLeave(src, call)
    if voiceSystem == 'saltychat' and GetResourceState('saltychat') == 'started' then
        exports.saltychat:RemovePlayerFromCall(tostring(call.id), src)
    end
end

local function logCall(call, status)
    local duration = 0
    if call.answeredAt then
        duration = os.time() - call.answeredAt
    end
    MySQL.insert('INSERT INTO dp_phone_calls (caller, receiver, status, duration) VALUES (?, ?, ?, ?)',
        {call.callerNumber, call.targetNumber, status, duration})
end

-- Termina la llamada y avisa a los dos. reason: 'ended' | 'rejected' | 'noanswer' | 'offline' | 'cancelled'
local function finishCall(callId, reason, endedBy)
    local call = Calls[callId]
    if not call then
        return
    end
    Calls[callId] = nil

    local status
    if call.state == 'active' then
        status = 'answered'
    elseif reason == 'rejected' then
        status = 'rejected'
    else
        status = 'missed'
    end
    logCall(call, status)

    for _, who in ipairs({call.caller, call.target}) do
        if who then
            if PlayerCall[who] == callId then
                PlayerCall[who] = nil
            end
            if call.state == 'active' then
                voiceLeave(who, call)
            end
            TriggerClientEvent('dp-phone:client:callUpdate', who, {
                id = callId,
                state = 'ended',
                reason = reason,
                endedByMe = endedBy == who
            })
        end
    end
end

endCallsForNumber = function(number, reason)
    for id, call in pairs(Calls) do
        if call.callerNumber == number or call.targetNumber == number then
            finishCall(id, reason or 'ended')
        end
    end
end

lib.callback.register('dp-phone:server:startCall', function(src, data)
    local myNumber, myImei = getActiveNumber(src)
    if not myNumber then
        return {
            ok = false,
            reason = 'nosim'
        }
    end
    if PlayerCall[src] then
        return {
            ok = false,
            reason = 'incall'
        }
    end
    if rateLimited(src, 'call', 1500) then
        return {
            ok = false,
            reason = 'spam'
        }
    end
    if currentBlackout then
        return {
            ok = false,
            reason = 'blackout'
        }
    end

    local number = type(data) == 'table' and normalizeNumber(data.number) or nil
    if not number then
        return {
            ok = false,
            reason = 'invalid'
        }
    end
    if number == myNumber then
        return {
            ok = false,
            reason = 'self'
        }
    end
    if not numberExists(number) then
        return {
            ok = false,
            reason = 'notexist'
        }
    end

    local targetSrc, targetImei = findOnlineByNumber(number)
    if not targetSrc then
        -- Apagado o fuera de cobertura: queda como llamada perdida en su historial
        logCall({
            callerNumber = myNumber,
            targetNumber = number
        }, 'missed')
        return {
            ok = false,
            reason = 'offline'
        }
    end
    if PlayerCall[targetSrc] then
        logCall({
            callerNumber = myNumber,
            targetNumber = number
        }, 'missed')
        return {
            ok = false,
            reason = 'busy'
        }
    end

    nextCallId = nextCallId + 1
    local call = {
        id = nextCallId,
        caller = src,
        callerNumber = myNumber,
        callerImei = myImei,
        target = targetSrc,
        targetNumber = number,
        targetImei = targetImei,
        state = 'ringing',
        startedAt = os.time()
    }
    Calls[call.id] = call
    PlayerCall[src] = call.id
    PlayerCall[targetSrc] = call.id

    TriggerClientEvent('dp-phone:client:incomingCall', targetSrc, {
        id = call.id,
        number = myNumber,
        name = contactName(number, myNumber),
        video = type(data) == 'table' and data.video == true
    })

    -- Si nadie contesta en X segundos: "no contesta"
    SetTimeout(RING_SECONDS * 1000, function()
        local c = Calls[call.id]
        if c and c.state == 'ringing' then
            finishCall(call.id, 'noanswer')
        end
    end)

    return {
        ok = true,
        id = call.id,
        number = number,
        name = contactName(myNumber, number)
    }
end)

lib.callback.register('dp-phone:server:answerCall', function(src, data)
    local callId = type(data) == 'table' and tonumber(data.id) or nil
    local call = callId and Calls[callId]
    if not call or call.target ~= src or call.state ~= 'ringing' then
        return false
    end
    -- Hay que llevar el móvil encima para contestar (no hace falta desbloquearlo, como en la vida real)
    if not findPhoneItem(src, call.targetImei) then
        return false
    end

    call.state = 'active'
    call.answeredAt = os.time()

    for _, who in ipairs({call.caller, call.target}) do
        voiceJoin(who, call)
        TriggerClientEvent('dp-phone:client:callUpdate', who, {
            id = call.id,
            state = 'active',
            channel = call.id,
            since = call.answeredAt
        })
    end
    return true
end)

lib.callback.register('dp-phone:server:endCall', function(src, data)
    local callId = PlayerCall[src]
    if type(data) == 'table' and tonumber(data.id) and tonumber(data.id) ~= callId then
        return false
    end
    local call = callId and Calls[callId]
    if not call then
        PlayerCall[src] = nil
        return false
    end

    local reason = 'ended'
    if call.state == 'ringing' then
        reason = src == call.target and 'rejected' or 'cancelled'
    end
    finishCall(callId, reason, src)
    return true
end)

lib.callback.register('dp-phone:server:getRecentCalls', function(src)
    local myNumber = getActiveNumber(src)
    if not myNumber then
        return {}
    end
    local rows = MySQL.query.await([[
        SELECT * FROM dp_phone_calls WHERE caller = ? OR receiver = ? ORDER BY id DESC LIMIT 60
    ]], {myNumber, myNumber}) or {}

    local names = {}
    for _, row in ipairs(MySQL.query
                             .await('SELECT name, number FROM dp_phone_contacts WHERE sim_number = ?', {myNumber}) or {}) do
        names[row.number] = row.name
    end

    local list = {}
    for i, row in ipairs(rows) do
        local outgoing = row.caller == myNumber
        local other = outgoing and row.receiver or row.caller
        list[i] = {
            id = row.id,
            number = other,
            name = names[other],
            outgoing = outgoing,
            status = row.status,
            duration = row.duration,
            time = row.time
        }
    end
    return list
end)

-- ----------------------------------------------------------
-- BUZÓN DE VOZ (SQL + TIEMPO REAL)
-- ----------------------------------------------------------
lib.callback.register('dp-phone:server:getVoicemails', function(src)
    local myNumber = getActiveNumber(src)
    if not myNumber then return {} end
    local rows = MySQL.query.await(
        'SELECT * FROM dp_phone_voicemails WHERE to_number = ? ORDER BY id DESC LIMIT 40',
        { myNumber }
    ) or {}
    local names = {}
    for _, r in ipairs(MySQL.query.await('SELECT name, number FROM dp_phone_contacts WHERE sim_number = ?', { myNumber }) or {}) do
        names[r.number] = r.name
    end
    for _, row in ipairs(rows) do
        row.display_name = names[row.from_number] or row.sender_name or row.from_number
        row.is_listened = dbBool(row.is_listened)
    end
    return rows
end)

lib.callback.register('dp-phone:server:saveVoicemail', function(src, data)
    local myNumber = getActiveNumber(src)
    if not myNumber or type(data) ~= 'table' then
        return { ok = false, message = 'Necesitas una SIM activa.' }
    end
    if rateLimited(src, 'voicemail', 1500) then
        return { ok = false, message = 'Espera un momento.' }
    end
    local toNum = normalizeNumber(data.toNumber or data.number)
    if not toNum or toNum == myNumber then
        return { ok = false, message = 'Número de destino no válido.' }
    end
    local msgText = cleanText(data.text, 400)
    local audioUrl = type(data.audioUrl) == 'string' and isAllowedSmsMediaUrl(data.audioUrl) and data.audioUrl or nil
    if not msgText and not audioUrl then
        return { ok = false, message = 'Escribe un mensaje o graba un audio para el buzón.' }
    end
    local dur = math.max(0, math.min(180, math.floor(tonumber(data.duration) or 0)))
    local senderName = contactName(toNum, myNumber) or myNumber

    local insertId = MySQL.insert.await([[
        INSERT INTO dp_phone_voicemails (from_number, to_number, sender_name, message_text, audio_url, duration, is_listened)
        VALUES (?, ?, ?, ?, ?, ?, 0)
    ]], { myNumber, toNum, senderName, msgText, audioUrl, dur })
    if not insertId then
        return { ok = false, message = 'No se pudo guardar el mensaje en el buzón.' }
    end

    local targetSrc = findOnlineByNumber(toNum)
    if targetSrc then
        TriggerClientEvent('dp-phone:client:newVoicemail', targetSrc, {
            id = insertId,
            from_number = myNumber,
            to_number = toNum,
            display_name = senderName,
            message_text = msgText or '',
            audio_url = audioUrl or '',
            duration = dur,
            is_listened = false,
            created_at = os.date('%Y-%m-%d %H:%M:%S')
        })
    end
    return { ok = true, id = insertId }
end)

lib.callback.register('dp-phone:server:markVoicemailListened', function(src, data)
    local myNumber = getActiveNumber(src)
    local id = type(data) == 'table' and tonumber(data.id) or nil
    if not myNumber or not id then return false end
    MySQL.update.await('UPDATE dp_phone_voicemails SET is_listened = 1 WHERE id = ? AND to_number = ?', { id, myNumber })
    return true
end)

lib.callback.register('dp-phone:server:deleteVoicemail', function(src, data)
    local myNumber = getActiveNumber(src)
    local id = type(data) == 'table' and tonumber(data.id) or nil
    if not myNumber or not id then return false end
    MySQL.update.await('DELETE FROM dp_phone_voicemails WHERE id = ? AND to_number = ?', { id, myNumber })
    return true
end)

-- Si alguien se desconecta o deja de llevar el móvil, se corta la llamada
AddEventHandler('playerDropped', function()
    local src = source
    local callId = PlayerCall[src]
    if callId then
        finishCall(callId, 'offline', src)
    end
end)

CreateThread(function()
    while true do
        Wait(5000)
        for id, call in pairs(Calls) do
            local callerOk = findPhoneItem(call.caller, call.callerImei) ~= nil
            local targetOk = findPhoneItem(call.target, call.targetImei) ~= nil
            if not callerOk or not targetOk then
                finishCall(id, 'offline', not callerOk and call.caller or call.target)
            elseif currentBlackout then
                finishCall(id, 'blackout')
            end
        end
    end
end)

-- Para otros scripts: ¿está este jugador en una llamada?
exports('IsInCall', function(src)
    return PlayerCall[src] ~= nil
end)

-- ==========================================================
-- FAVORITOS Y ÁLBUMES DE GALERÍA (SQL + COLABORACIÓN)
-- ==========================================================
local PendingAlbumInvites = {}
local nextAlbumInviteId = 1

local function getPlayerSrcByImei(targetImei)
    return findOnlineSrcByImeiFast(targetImei)
end

local function fetchAlbumsForImei(imei)
    local rows = MySQL.query.await('SELECT * FROM dp_phone_albums WHERE imei = ? ORDER BY id ASC', {imei}) or {}
    local itemRows = MySQL.query.await([[
        SELECT ai.album_id, ai.media_id
        FROM dp_phone_album_items ai
        JOIN dp_phone_albums a ON a.id = ai.album_id
        WHERE a.imei = ?
    ]], {imei}) or {}

    local mapIds = {}
    for _, ir in ipairs(itemRows) do
        local aid = tonumber(ir.album_id)
        mapIds[aid] = mapIds[aid] or {}
        mapIds[aid][#mapIds[aid] + 1] = tonumber(ir.media_id)
    end

    local result = {}
    for _, r in ipairs(rows) do
        local aid = tonumber(r.id)
        result[#result + 1] = {
            id = aid,
            title = r.title,
            description = r.description or '',
            color = r.color or '#e5a93c',
            is_collaborative = dbBool(r.is_collaborative),
            shared_from = r.shared_from,
            is_default = false,
            media_ids = mapIds[aid] or {}
        }
    end
    return result
end

lib.callback.register('dp-phone:server:toggleGalleryFavorite', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return false
    end
    local mediaId = tonumber(data.mediaId)
    if not mediaId then
        return false
    end
    local favVal = data.favorite == true and 1 or 0
    local affected = MySQL.update.await('UPDATE dp_phone_gallery SET is_favorite = ? WHERE id = ? AND imei = ?',
        {favVal, mediaId, imei})
    return (affected or 0) > 0
end)

lib.callback.register('dp-phone:server:deleteGalleryPhoto', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return { ok = false, message = 'Dispositivo no disponible.' }
    end
    local mediaId = tonumber(data.mediaId)
    if not mediaId then
        return { ok = false, message = 'Archivo no válido.' }
    end
    MySQL.query.await('DELETE FROM dp_phone_album_items WHERE media_id = ?', { mediaId })
    local affected = MySQL.update.await('DELETE FROM dp_phone_gallery WHERE id = ? AND imei = ?', { mediaId, imei })
    return { ok = (affected or 0) > 0 }
end)

lib.callback.register('dp-phone:server:saveEditedGalleryPhoto', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return { ok = false, message = 'Dispositivo no disponible.' }
    end
    local img = type(data.imageUrl) == 'string' and data.imageUrl or ''
    if img == '' or #img > 8 * 1024 * 1024 then
        return { ok = false, message = 'Imagen editada demasiado grande o inválida.' }
    end
    local metaStr = type(data.metadata) == 'table' and json.encode(data.metadata) or nil
    local newId = MySQL.insert.await(
        'INSERT INTO dp_phone_gallery (imei, image_url, is_favorite, metadata) VALUES (?, ?, 0, ?)',
        { imei, img, metaStr }
    )
    if not newId then
        return { ok = false, message = 'No se pudo guardar la copia editada.' }
    end
    return {
        ok = true,
        photo = {
            id = tonumber(newId),
            imei = imei,
            image_url = img,
            is_favorite = 0,
            metadata = metaStr,
            date = os.date('%Y-%m-%d %H:%M:%S')
        }
    }
end)

lib.callback.register('dp-phone:server:getPendingAlbumInvites', function(source)
    local imei = getUsableActiveImei(source)
    if not imei then
        return {}
    end
    local rows = MySQL.query.await([[
        SELECT i.id AS inviteId, i.from_name AS fromName, i.title, i.description, i.color, i.mode,
               (SELECT COUNT(*) FROM dp_phone_album_items ai WHERE ai.album_id = i.source_album_id) AS count
        FROM dp_phone_album_invites i
        WHERE i.target_imei = ? AND i.status = 'pending'
        ORDER BY i.id DESC
        LIMIT 20
    ]], { imei }) or {}
    return rows
end)

lib.callback.register('dp-phone:server:getGalleryAlbums', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei and type(data) == 'table' and isValidString(data.imei, 1, 50) and canUsePhone(source, data.imei) then
        imei = data.imei
    end
    if not imei then
        return {}
    end
    return fetchAlbumsForImei(imei)
end)

lib.callback.register('dp-phone:server:createGalleryAlbum', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return false
    end
    local title = cleanText(data.title, 60)
    if not title then
        return false
    end
    local desc = type(data.description) == 'string' and data.description:sub(1, 220) or ''
    local color = type(data.color) == 'string' and data.color:match('^#%x%x%x%x?%x?%x?$') and data.color or '#e5a93c'

    local newId = MySQL.insert.await([[
        INSERT INTO dp_phone_albums (imei, title, description, color, is_collaborative)
        VALUES (?, ?, ?, ?, 0)
    ]], {imei, title, desc, color})
    if not newId then
        return false
    end
    return {
        id = tonumber(newId),
        title = title,
        description = desc,
        color = color,
        is_collaborative = false,
        is_default = false,
        media_ids = {}
    }
end)

lib.callback.register('dp-phone:server:updateGalleryAlbum', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return false
    end
    local albumId = tonumber(data.albumId)
    local title = cleanText(data.title, 60)
    if not albumId or not title then
        return false
    end
    local desc = type(data.description) == 'string' and data.description:sub(1, 220) or ''
    local color = type(data.color) == 'string' and data.color:match('^#%x%x%x%x?%x?%x?$') and data.color or '#e5a93c'

    local affected = MySQL.update.await([[
        UPDATE dp_phone_albums SET title = ?, description = ?, color = ?
        WHERE id = ? AND imei = ?
    ]], {title, desc, color, albumId, imei})
    return (affected or 0) > 0
end)

lib.callback.register('dp-phone:server:deleteGalleryAlbum', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return false
    end
    local albumId = tonumber(data.albumId)
    if not albumId then
        return false
    end
    MySQL.query.await('DELETE FROM dp_phone_album_items WHERE album_id = ?', {albumId})
    MySQL.query.await('DELETE FROM dp_phone_album_collab_links WHERE source_album_id = ? OR target_album_id = ?',
        {albumId, albumId})
    local affected = MySQL.update.await('DELETE FROM dp_phone_albums WHERE id = ? AND imei = ?', {albumId, imei})
    return (affected or 0) > 0
end)

lib.callback.register('dp-phone:server:setAlbumCollaborative', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return false
    end
    local albumId = tonumber(data.albumId)
    if not albumId then
        return false
    end
    local val = data.collaborative == true and 1 or 0
    local affected = MySQL.update.await('UPDATE dp_phone_albums SET is_collaborative = ? WHERE id = ? AND imei = ?',
        {val, albumId, imei})
    return (affected or 0) > 0
end)

local function syncCollaboratorAddedMedia(adderImei, addedAlbumId, mediaRow)
    if not mediaRow or not mediaRow.image_url then
        return
    end
    local links = MySQL.query.await([[
        SELECT * FROM dp_phone_album_collab_links
        WHERE (source_imei = ? AND source_album_id = ?) OR (target_imei = ? AND target_album_id = ?)
    ]], {adderImei, addedAlbumId, adderImei, addedAlbumId}) or {}

    for _, lnk in ipairs(links) do
        local peerImei = (lnk.source_imei == adderImei and tonumber(lnk.source_album_id) == tonumber(addedAlbumId)) and
                             lnk.target_imei or lnk.source_imei
        local peerAlbumId =
            (lnk.source_imei == adderImei and tonumber(lnk.source_album_id) == tonumber(addedAlbumId)) and
                tonumber(lnk.target_album_id) or tonumber(lnk.source_album_id)

        local peerAlbum = MySQL.single.await('SELECT * FROM dp_phone_albums WHERE id = ? AND imei = ? LIMIT 1',
            {peerAlbumId, peerImei})
        if peerAlbum and dbBool(peerAlbum.is_collaborative) then
            local newMediaId = MySQL.insert.await('INSERT INTO dp_phone_gallery (imei, image_url) VALUES (?, ?)',
                {peerImei, mediaRow.image_url})
            if newMediaId then
                MySQL.query.await('INSERT IGNORE INTO dp_phone_album_items (album_id, media_id) VALUES (?, ?)',
                    {peerAlbumId, newMediaId})
                local peerSrc = getPlayerSrcByImei(peerImei)
                if peerSrc then
                    TriggerClientEvent('dp-phone:client:galleryAlbumCollabItem', peerSrc, {
                        albumId = peerAlbumId,
                        photo = {
                            id = tonumber(newMediaId),
                            imei = peerImei,
                            image_url = mediaRow.image_url,
                            is_favorite = 0,
                            date = os.date('%Y-%m-%d %H:%M:%S')
                        },
                        albums = fetchAlbumsForImei(peerImei)
                    })
                end
            end
        end
    end
end

lib.callback.register('dp-phone:server:setMediaInAlbum', function(source, data)
    local imei = getUsableActiveImei(source)
    if not imei or type(data) ~= 'table' then
        return false
    end
    local albumId = tonumber(data.albumId)
    local mediaId = tonumber(data.mediaId)
    if not albumId or not mediaId then
        return false
    end

    local albumRow = MySQL.single.await('SELECT * FROM dp_phone_albums WHERE id = ? AND imei = ? LIMIT 1',
        {albumId, imei})
    if not albumRow then
        return false
    end

    if data.add == true then
        local mediaRow = MySQL.single.await('SELECT * FROM dp_phone_gallery WHERE id = ? AND imei = ? LIMIT 1',
            {mediaId, imei})
        if not mediaRow then
            return false
        end
        MySQL.query.await('INSERT IGNORE INTO dp_phone_album_items (album_id, media_id) VALUES (?, ?)',
            {albumId, mediaId})
        if dbBool(albumRow.is_collaborative) then
            syncCollaboratorAddedMedia(imei, albumId, mediaRow)
        end
    else
        MySQL.query.await('DELETE FROM dp_phone_album_items WHERE album_id = ? AND media_id = ?', {albumId, mediaId})
    end
    return true
end)

lib.callback.register('dp-phone:server:shareGalleryAlbum', function(source, data)
    local myImei = getUsableActiveImei(source)
    if not myImei or type(data) ~= 'table' then
        return {
            ok = false,
            message = 'Desbloquea el móvil primero.'
        }
    end
    local albumId = tonumber(data.albumId)
    local targetNumber = normalizeNumber(data.targetNumber)
    local mode = data.mode == 'collab' and 'collab' or 'copy'
    if not albumId or not targetNumber then
        return {
            ok = false,
            message = 'Número de SIM no válido.'
        }
    end

    local albumRow = MySQL.single.await('SELECT * FROM dp_phone_albums WHERE id = ? AND imei = ? LIMIT 1',
        {albumId, myImei})
    if not albumRow then
        return {
            ok = false,
            message = 'Álbum no encontrado.'
        }
    end

    local targetSrc, targetImei = findOnlineByNumber(targetNumber)
    if not targetImei then
        local simOwner = MySQL.single.await([[
            SELECT imei FROM dp_phone_devices WHERE sim_number = ? LIMIT 1
        ]], { targetNumber })
        if simOwner and simOwner.imei then
            targetImei = simOwner.imei
        end
    end
    if not targetImei then
        return {
            ok = false,
            message = 'No se encontró ningún dispositivo asociado a ese número de SIM.'
        }
    end
    if targetImei == myImei then
        return {
            ok = false,
            message = 'No puedes compartir un álbum contigo mismo.'
        }
    end

    local mediaCount = MySQL.scalar.await(
        'SELECT COUNT(*) FROM dp_phone_album_items WHERE album_id = ?',
        { albumId }
    ) or 0

    local Player = QBCore.Functions.GetPlayer(source)
    local charinfo = Player and Player.PlayerData and Player.PlayerData.charinfo or {}
    local senderName = (tostring(charinfo.firstname or '') .. ' ' .. tostring(charinfo.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
    if senderName == '' then senderName = 'Contacto' end

    local inviteId = MySQL.insert.await([[
        INSERT INTO dp_phone_album_invites
            (from_imei, from_name, target_imei, target_number, source_album_id, title, description, color, mode, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    ]], { myImei, senderName, targetImei, targetNumber, albumId, albumRow.title, albumRow.description or '', albumRow.color or '#ffffff', mode })

    if not inviteId then
        return { ok = false, message = 'No se pudo enviar la invitación.' }
    end

    if targetSrc then
        TriggerClientEvent('dp-phone:client:galleryAlbumInvite', targetSrc, {
            inviteId = tonumber(inviteId),
            fromName = senderName,
            title = albumRow.title,
            description = albumRow.description or '',
            color = albumRow.color or '#ffffff',
            mode = mode,
            count = tonumber(mediaCount) or 0
        })
    end

    return {
        ok = true,
        offline = targetSrc == nil
    }
end)

lib.callback.register('dp-phone:server:respondGalleryAlbumInvite', function(source, data)
    local myImei = getUsableActiveImei(source)
    if not myImei or type(data) ~= 'table' then
        return { ok = false }
    end
    local inviteId = tonumber(data.inviteId)
    if not inviteId then
        return { ok = false }
    end

    local inv = MySQL.single.await([[
        SELECT * FROM dp_phone_album_invites
        WHERE id = ? AND target_imei = ? AND status = 'pending'
        LIMIT 1
    ]], { inviteId, myImei })

    if not inv then
        return { ok = false }
    end

    if data.accept ~= true then
        MySQL.update.await('UPDATE dp_phone_album_invites SET status = "declined" WHERE id = ?', { inviteId })
        return { ok = true, accepted = false }
    end

    MySQL.update.await('UPDATE dp_phone_album_invites SET status = "accepted" WHERE id = ?', { inviteId })

    local isCollab = inv.mode == 'collab' and 1 or 0
    local newAlbumId = MySQL.insert.await([[
        INSERT INTO dp_phone_albums (imei, title, description, color, is_collaborative, shared_from)
        VALUES (?, ?, ?, ?, ?, ?)
    ]], { myImei, inv.title, inv.description or '', inv.color or '#ffffff', isCollab, inv.from_imei })

    if not newAlbumId then
        return { ok = false }
    end
    newAlbumId = tonumber(newAlbumId)

    local mediaRows = MySQL.query.await([[
        SELECT g.* FROM dp_phone_gallery g
        JOIN dp_phone_album_items ai ON ai.media_id = g.id
        WHERE ai.album_id = ? AND g.imei = ?
    ]], { tonumber(inv.source_album_id), inv.from_imei }) or {}

    for _, mr in ipairs(mediaRows) do
        local copiedMediaId = MySQL.insert.await(
            'INSERT INTO dp_phone_gallery (imei, image_url, is_favorite, metadata) VALUES (?, ?, 0, ?)',
            { myImei, mr.image_url, mr.metadata }
        )
        if copiedMediaId then
            MySQL.query.await('INSERT IGNORE INTO dp_phone_album_items (album_id, media_id) VALUES (?, ?)',
                { newAlbumId, tonumber(copiedMediaId) })
        end
    end

    if isCollab == 1 then
        MySQL.update.await('UPDATE dp_phone_albums SET is_collaborative = 1 WHERE id = ? AND imei = ?',
            { tonumber(inv.source_album_id), inv.from_imei })
        MySQL.query.await([[
            INSERT INTO dp_phone_album_collab_links (source_imei, source_album_id, target_imei, target_album_id)
            VALUES (?, ?, ?, ?)
        ]], { inv.from_imei, tonumber(inv.source_album_id), myImei, newAlbumId })
    end

    return {
        ok = true,
        accepted = true,
        albumId = newAlbumId
    }
end)

-- ==========================================================
-- DARKCHAT (red anónima) — TODO vive en la base de datos
-- Perfiles, chats, integrantes, roles/permisos y mensajes se guardan aquí.
-- La interfaz (darkchat.js) ya no guarda nada: solo pide y pinta lo que manda el servidor.
--
-- Identidad: el perfil queda unido al CitizenID del personaje SOLO en el servidor.
-- A los demás jugadores únicamente se les muestra el alias (nunca CitizenID, IMEI ni SIM).
-- ==========================================================
local DC_ROLES = {
    owner = {
        label = 'Dueño',
        canInvite = 1,
        canAdd = 1,
        canKick = 1,
        canModify = 1,
        canPost = 1
    },
    warden = {
        label = 'Capo / Mod',
        canInvite = 1,
        canAdd = 1,
        canKick = 1,
        canModify = 1,
        canPost = 1
    },
    courier = {
        label = 'Enlace',
        canInvite = 1,
        canAdd = 1,
        canKick = 0,
        canModify = 0,
        canPost = 1
    },
    member = {
        label = 'Miembro',
        canInvite = 0,
        canAdd = 0,
        canKick = 0,
        canModify = 0,
        canPost = 1
    },
    observer = {
        label = 'Espectador',
        canInvite = 0,
        canAdd = 0,
        canKick = 0,
        canModify = 0,
        canPost = 0
    }
}
local DC_PERM_COLUMN = {
    canInvite = 'can_invite',
    canAdd = 'can_add',
    canKick = 'can_kick',
    canModify = 'can_modify',
    canPost = 'can_post'
}
local DC_PERM_KEYS = {'canInvite', 'canAdd', 'canKick', 'canModify', 'canPost'}
local DC_BADGES = {
    ['MODO FANTASMA ACTIVO'] = true,
    ['CERO RASTRO · NO SIM'] = true,
    ['ENLACE ENCUBIERTO'] = true
}
local DC_ALIAS_PREFIXES = {'WRAITH', 'PHANTOM', 'CIPHER', 'VEIL', 'SHADOW', 'VORTEX', 'ZERO', 'NYX', 'SPECTRE', 'PULSE',
                           'ECHO', 'KRONOS'}
local DC_ACCESS = {
    open = true,
    pin = true,
    invite = true
}
local DC_MAX_OWNED_CHATS = 20 -- grupos/difusiones que puede crear un mismo perfil
local DC_MAX_MEMBERS = 100 -- tope de integrantes en un grupo
local DC_MESSAGE_LIMIT = 200 -- mensajes que se cargan al abrir un chat
local DC_MAX_TEXT = 500
local DC_RATE = {
    dcSendMessage = 600,
    dcCreateChat = 1500,
    dcCreateDirect = 1500,
    dcJoinByCode = 800,
    dcJoinBroadcast = 800
}

CreateThread(function()
    Wait(800)

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_darkchat_profiles` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `citizenid` varchar(60) NOT NULL,
            `alias` varchar(20) NOT NULL,
            `password_hash` varchar(128) DEFAULT NULL,
            `active_imei` varchar(50) DEFAULT NULL,
            `bio` varchar(140) NOT NULL DEFAULT '',
            `badge` varchar(40) NOT NULL DEFAULT 'MODO FANTASMA ACTIVO',
            `ephemeral_hours` int(11) NOT NULL DEFAULT 24,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_dc_profile_citizen` (`citizenid`),
            UNIQUE KEY `uq_dc_profile_alias` (`alias`),
            KEY `idx_dc_profile_imei` (`active_imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    if not columnExists('dp_phone_darkchat_profiles', 'password_hash') then
        MySQL.query.await(
            'ALTER TABLE `dp_phone_darkchat_profiles` ADD COLUMN `password_hash` varchar(128) DEFAULT NULL')
    end
    if not columnExists('dp_phone_darkchat_profiles', 'active_imei') then
        MySQL.query.await('ALTER TABLE `dp_phone_darkchat_profiles` ADD COLUMN `active_imei` varchar(50) DEFAULT NULL')
    end
    if (MySQL.scalar.await([[
        SELECT COUNT(*) FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_darkchat_profiles' AND INDEX_NAME = 'uq_dc_profile_citizen'
    ]]) or 0) > 0 then
        MySQL.query.await('ALTER TABLE `dp_phone_darkchat_profiles` DROP INDEX `uq_dc_profile_citizen`')
    end

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_darkchat_chats` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `type` varchar(10) NOT NULL DEFAULT 'group',
            `name` varchar(42) NOT NULL DEFAULT '',
            `description` varchar(160) NOT NULL DEFAULT '',
            `photo_url` varchar(512) NOT NULL DEFAULT '',
            `color` varchar(9) NOT NULL DEFAULT '#e4e4e7',
            `access` varchar(8) NOT NULL DEFAULT 'invite',
            `pin` varchar(12) NOT NULL DEFAULT '',
            `invite_code` varchar(32) NOT NULL,
            `owner_id` int(11) NOT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_dc_chat_code` (`invite_code`),
            KEY `idx_dc_chat_type` (`type`, `access`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_darkchat_members` (
            `chat_id` int(11) NOT NULL,
            `profile_id` int(11) NOT NULL,
            `role` varchar(10) NOT NULL DEFAULT 'member',
            `tag` varchar(40) NOT NULL DEFAULT '',
            `can_invite` tinyint(1) NOT NULL DEFAULT 0,
            `can_add` tinyint(1) NOT NULL DEFAULT 0,
            `can_kick` tinyint(1) NOT NULL DEFAULT 0,
            `can_modify` tinyint(1) NOT NULL DEFAULT 0,
            `can_post` tinyint(1) NOT NULL DEFAULT 1,
            `last_read_id` bigint(20) NOT NULL DEFAULT 0,
            `cleared_before_id` bigint(20) NOT NULL DEFAULT 0,
            `joined_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`chat_id`, `profile_id`),
            KEY `idx_dc_member_profile` (`profile_id`),
            CONSTRAINT `fk_dc_member_chat` FOREIGN KEY (`chat_id`) REFERENCES `dp_phone_darkchat_chats` (`id`) ON DELETE CASCADE,
            CONSTRAINT `fk_dc_member_profile` FOREIGN KEY (`profile_id`) REFERENCES `dp_phone_darkchat_profiles` (`id`) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_darkchat_messages` (
            `id` bigint(20) NOT NULL AUTO_INCREMENT,
            `chat_id` int(11) NOT NULL,
            `profile_id` int(11) DEFAULT NULL,
            `text` varchar(500) NOT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_dc_msg_chat` (`chat_id`, `id`),
            CONSTRAINT `fk_dc_msg_chat` FOREIGN KEY (`chat_id`) REFERENCES `dp_phone_darkchat_chats` (`id`) ON DELETE CASCADE,
            CONSTRAINT `fk_dc_msg_profile` FOREIGN KEY (`profile_id`) REFERENCES `dp_phone_darkchat_profiles` (`id`) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])
end)

-- ----------------------------------------------------------
-- Utilidades
-- ----------------------------------------------------------
local function dcInt(value)
    local n = tonumber(value)
    if not n or n ~= math.floor(n) or n < 1 then
        return nil
    end
    return math.floor(n)
end

-- "wraith 12" -> "WRAITH_12" (nil si no es válido)
local function dcCleanAlias(value)
    if type(value) ~= 'string' then
        return nil
    end
    value = value:upper():gsub('%s+', '_')
    if #value < 3 or #value > 20 or not value:match('^[A-Z0-9_%-]+$') then
        return nil
    end
    return value
end

local function dcCleanUrl(value)
    if value == nil or value == '' then
        return ''
    end
    if type(value) ~= 'string' or #value > 512 or value:find('%s') then
        return nil
    end
    if not (value:match('^https://') or value:match('^http://')) then
        return nil
    end
    return value
end

local function dcCleanColor(value)
    if type(value) == 'string' and value:match('^#%x%x%x%x%x%x$') then
        return value
    end
    return '#e4e4e7'
end

-- Texto de una sola línea para nombres/descripciones (vacío permitido)
local function dcCleanLine(value, maxLen)
    if type(value) ~= 'string' then
        return ''
    end
    value = value:gsub('%c', ' ')
    value = value:match('^%s*(.-)%s*$') or ''
    return value:sub(1, maxLen)
end

local function dcRandomCode()
    local chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    local function pick(n)
        local out = ''
        for _ = 1, n do
            local i = math.random(1, #chars)
            out = out .. chars:sub(i, i)
        end
        return out
    end
    return ('GNX-%s-%04d-%s'):format(pick(4), math.random(0, 9999), pick(3))
end

local function dcUniqueCode()
    for _ = 1, 30 do
        local code = dcRandomCode()
        if not MySQL.scalar.await('SELECT 1 FROM dp_phone_darkchat_chats WHERE invite_code = ? LIMIT 1', {code}) then
            return code
        end
    end
    return nil
end

local function dcGenerateAlias()
    for _ = 1, 50 do
        local alias = ('%s_%d'):format(DC_ALIAS_PREFIXES[math.random(#DC_ALIAS_PREFIXES)], math.random(1000, 9999))
        if not MySQL.scalar.await('SELECT 1 FROM dp_phone_darkchat_profiles WHERE alias = ? LIMIT 1', {alias}) then
            return alias
        end
    end
    return ('NODE_%d'):format(math.random(100000, 999999))
end

-- Perfil del jugador (se crea solo la primera vez). Exige tener el móvil abierto y desbloqueado.
local function dcGetSessionProfile(src)
    local imei = getUsableActiveImei(src)
    if not imei then
        return nil, imei, 'Desbloquea el móvil para usar DarkChat.'
    end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return nil, imei, 'Jugador no válido.'
    end

    local profile = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE active_imei = ? LIMIT 1', {imei})
    if not profile then
        return nil, imei, nil
    end
    return profile, imei, nil
end

local function dcSimpleHash(text)
    local h = 2166136261
    for i = 1, #text do
        h = ((h ~ string.byte(text, i)) * 16777619) % 4294967296
    end
    return tostring(h)
end

local function dcProfileToClient(profile)
    return {
        id = profile.id,
        alias = profile.alias,
        bio = profile.bio or '',
        stealthBadge = profile.badge,
        ephemeralHours = tonumber(profile.ephemeral_hours) or 24
    }
end

-- ¿Tiene este integrante (fila de dp_phone_darkchat_members) el permiso?
local function dcCan(member, key)
    if not member then
        return false
    end
    if member.role == 'owner' then
        return true
    end
    return dbBool(member[DC_PERM_COLUMN[key]])
end

local function dcRoleLabel(role)
    return (DC_ROLES[role] or DC_ROLES.member).label
end

local function dcSrcByCitizen(citizenid)
    local player = citizenid and QBCore.Functions.GetPlayerByCitizenId(citizenid)
    return player and player.PlayerData and player.PlayerData.source or nil
end

-- Avisa en tiempo real (sin tocar la base de datos) a los integrantes conectados
local function dcPushToChat(chatId, payload, exceptProfileId)
    local rows = MySQL.query.await([[
        SELECT p.id, p.citizenid FROM dp_phone_darkchat_members m
        JOIN dp_phone_darkchat_profiles p ON p.id = m.profile_id WHERE m.chat_id = ?
    ]], {chatId}) or {}
    for _, row in ipairs(rows) do
        if row.id ~= exceptProfileId then
            local target = dcSrcByCitizen(row.citizenid)
            if target then
                TriggerClientEvent('dp-phone:client:darkchatEvent', target, payload)
            end
        end
    end
end

local function dcPushToProfile(profileId, payload)
    local citizenid = MySQL.scalar.await('SELECT citizenid FROM dp_phone_darkchat_profiles WHERE id = ? LIMIT 1',
        {profileId})
    local target = dcSrcByCitizen(citizenid)
    if target then
        TriggerClientEvent('dp-phone:client:darkchatEvent', target, payload)
    end
end

-- ----------------------------------------------------------
-- Lecturas
-- ----------------------------------------------------------
local DC_CHAT_SELECT = [[
    SELECT c.id, c.type, c.name, c.description, c.photo_url, c.color, c.access, c.pin, c.invite_code, c.owner_id,
           m.profile_id, m.role, m.can_invite, m.can_add, m.can_kick, m.can_modify, m.can_post,
           m.last_read_id, m.cleared_before_id,
           (SELECT COUNT(*) FROM dp_phone_darkchat_members x WHERE x.chat_id = c.id) AS member_count,
           (SELECT COUNT(*) FROM dp_phone_darkchat_messages z
             WHERE z.chat_id = c.id AND z.id > m.cleared_before_id) AS message_count,
           (SELECT COUNT(*) FROM dp_phone_darkchat_messages u
             WHERE u.chat_id = c.id AND u.id > GREATEST(m.last_read_id, m.cleared_before_id)
               AND (u.profile_id IS NULL OR u.profile_id <> m.profile_id)) AS unread,
           (SELECT l.text FROM dp_phone_darkchat_messages l
             WHERE l.chat_id = c.id AND l.id > m.cleared_before_id ORDER BY l.id DESC LIMIT 1) AS last_text,
           (SELECT UNIX_TIMESTAMP(l.created_at) FROM dp_phone_darkchat_messages l
             WHERE l.chat_id = c.id AND l.id > m.cleared_before_id ORDER BY l.id DESC LIMIT 1) AS last_ts,
           (SELECT p.alias FROM dp_phone_darkchat_members x JOIN dp_phone_darkchat_profiles p ON p.id = x.profile_id
             WHERE x.chat_id = c.id AND x.profile_id <> m.profile_id LIMIT 1) AS other_alias,
           UNIX_TIMESTAMP(c.created_at) AS created_ts
    FROM dp_phone_darkchat_members m
    JOIN dp_phone_darkchat_chats c ON c.id = m.chat_id
]]

local function dcChatToClient(row, profile)
    local isDirect = row.type == 'direct'
    local isOwner = (not isDirect) and row.owner_id == profile.id
    local manage = isOwner or dcCan(row, 'canModify')
    local perms = {}
    for _, key in ipairs(DC_PERM_KEYS) do
        perms[key] = dcCan(row, key)
    end
    local chat = {
        id = row.id,
        type = row.type,
        name = isDirect and (row.other_alias or 'USUARIO') or row.name,
        description = row.description or '',
        photoUrl = row.photo_url or '',
        color = row.color or '#e4e4e7',
        access = row.access,
        pin = manage and tostring(row.pin or '') or '', -- el PIN solo lo ven quienes pueden modificar la sala
        inviteCode = isDirect and '' or row.invite_code,
        isOwner = isOwner,
        joined = true,
        myRole = row.role,
        myPerms = perms,
        unread = tonumber(row.unread) or 0,
        memberCount = tonumber(row.member_count) or 0,
        messageCount = tonumber(row.message_count) or 0
    }
    if row.last_text then
        chat.lastMessage = {
            text = row.last_text,
            ts = tonumber(row.last_ts)
        }
    end
    return chat
end

local function dcGetMembers(chatId)
    local rows = MySQL.query.await([[
        SELECT m.profile_id, m.role, m.tag, m.can_invite, m.can_add, m.can_kick, m.can_modify, m.can_post,
               p.alias, p.citizenid
        FROM dp_phone_darkchat_members m
        JOIN dp_phone_darkchat_profiles p ON p.id = m.profile_id
        WHERE m.chat_id = ?
        ORDER BY FIELD(m.role, 'owner', 'warden', 'courier', 'member', 'observer'), p.alias
    ]], {chatId}) or {}
    local members = {}
    for _, row in ipairs(rows) do
        local perms = {}
        for _, key in ipairs(DC_PERM_KEYS) do
            perms[key] = dcCan(row, key)
        end
        members[#members + 1] = {
            id = row.profile_id,
            alias = row.alias,
            tag = row.tag ~= '' and row.tag or 'Perfil cifrado',
            role = row.role,
            permissions = perms,
            online = dcSrcByCitizen(row.citizenid) ~= nil
        }
    end
    return members
end

local function dcGetMessages(chatId, clearedBefore)
    local rows = MySQL.query.await(([[
        SELECT g.id, g.profile_id, g.text, UNIX_TIMESTAMP(g.created_at) AS ts, p.alias, mm.role
        FROM dp_phone_darkchat_messages g
        LEFT JOIN dp_phone_darkchat_profiles p ON p.id = g.profile_id
        LEFT JOIN dp_phone_darkchat_members mm ON mm.chat_id = g.chat_id AND mm.profile_id = g.profile_id
        WHERE g.chat_id = ? AND g.id > ?
        ORDER BY g.id DESC LIMIT %d
    ]]):format(DC_MESSAGE_LIMIT), {chatId, clearedBefore or 0}) or {}
    local messages = {}
    for i = #rows, 1, -1 do
        local row = rows[i]
        messages[#messages + 1] = {
            id = row.id,
            senderId = row.profile_id or 0,
            senderAlias = row.alias or 'DarkChat',
            senderRole = row.role and dcRoleLabel(row.role) or 'Ex-miembro',
            text = row.text,
            ts = tonumber(row.ts)
        }
    end
    return messages
end

-- Un chat completo (datos + integrantes + mensajes) visto por este perfil
local function dcLoadChat(profile, chatId, markRead)
    local row = MySQL.single.await(DC_CHAT_SELECT .. ' WHERE m.profile_id = ? AND c.id = ? LIMIT 1',
        {profile.id, chatId})
    if not row then
        return nil
    end
    local chat = dcChatToClient(row, profile)
    chat.members = dcGetMembers(chatId)
    chat.messages = dcGetMessages(chatId, tonumber(row.cleared_before_id) or 0)
    if markRead ~= false then
        MySQL.update.await(
            'UPDATE dp_phone_darkchat_members SET last_read_id = (SELECT COALESCE(MAX(id), 0) FROM dp_phone_darkchat_messages WHERE chat_id = ?) WHERE chat_id = ? AND profile_id = ?',
            {chatId, chatId, profile.id})
        chat.unread = 0
    end
    return chat
end

local function dcGetBroadcasts(profile)
    local rows = MySQL.query.await([[
        SELECT c.id, c.name, c.description, c.photo_url, c.color, c.access,
               (SELECT COUNT(*) FROM dp_phone_darkchat_members x WHERE x.chat_id = c.id) AS member_count,
               (SELECT COUNT(*) FROM dp_phone_darkchat_messages z WHERE z.chat_id = c.id) AS message_count,
               (SELECT l.text FROM dp_phone_darkchat_messages l WHERE l.chat_id = c.id ORDER BY l.id DESC LIMIT 1) AS last_text,
               (SELECT UNIX_TIMESTAMP(l.created_at) FROM dp_phone_darkchat_messages l
                 WHERE l.chat_id = c.id ORDER BY l.id DESC LIMIT 1) AS last_ts,
               (SELECT 1 FROM dp_phone_darkchat_members j WHERE j.chat_id = c.id AND j.profile_id = ? LIMIT 1) AS joined
        FROM dp_phone_darkchat_chats c
        WHERE c.type = 'broadcast' AND c.access IN ('open', 'pin')
        ORDER BY c.id DESC LIMIT 100
    ]], {profile.id}) or {}
    local list = {}
    for _, row in ipairs(rows) do
        local item = {
            id = row.id,
            type = 'broadcast',
            name = row.name,
            description = row.description or '',
            photoUrl = row.photo_url or '',
            color = row.color or '#e4e4e7',
            access = row.access,
            joined = row.joined ~= nil,
            memberCount = tonumber(row.member_count) or 0,
            messageCount = tonumber(row.message_count) or 0
        }
        if row.last_text then
            item.lastMessage = {
                text = row.last_text,
                ts = tonumber(row.last_ts)
            }
        end
        list[#list + 1] = item
    end
    return list
end

-- ----------------------------------------------------------
-- Escrituras auxiliares
-- ----------------------------------------------------------
local function dcMemberRow(chatId, profileId)
    return MySQL.single.await('SELECT * FROM dp_phone_darkchat_members WHERE chat_id = ? AND profile_id = ? LIMIT 1',
        {chatId, profileId})
end

local function dcAddMemberRow(chatId, profileId, role, tag)
    local preset = DC_ROLES[role] or DC_ROLES.member
    MySQL.insert.await([[
        INSERT IGNORE INTO dp_phone_darkchat_members
            (chat_id, profile_id, role, tag, can_invite, can_add, can_kick, can_modify, can_post, last_read_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(id), 0) FROM dp_phone_darkchat_messages WHERE chat_id = ?))
    ]],
        {chatId, profileId, role, tag or '', preset.canInvite, preset.canAdd, preset.canKick, preset.canModify,
         preset.canPost, chatId})
end

-- Sale de una sala. Si era el dueño, el cargo pasa al siguiente por rango; si no queda nadie, se borra.
-- Un chat directo se borra para los dos.
local function dcLeave(profile, chatId)
    local chat = MySQL.single.await('SELECT * FROM dp_phone_darkchat_chats WHERE id = ? LIMIT 1', {chatId})
    if not chat or not dcMemberRow(chatId, profile.id) then
        return false
    end
    if chat.type == 'direct' then
        dcPushToChat(chatId, {
            type = 'removed',
            chatId = chatId
        }, profile.id)
        MySQL.update.await('DELETE FROM dp_phone_darkchat_chats WHERE id = ?', {chatId})
        return true
    end
    MySQL.update.await('DELETE FROM dp_phone_darkchat_members WHERE chat_id = ? AND profile_id = ?',
        {chatId, profile.id})
    local remaining =
        MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_darkchat_members WHERE chat_id = ?', {chatId}) or 0
    if remaining == 0 then
        MySQL.update.await('DELETE FROM dp_phone_darkchat_chats WHERE id = ?', {chatId})
        return true
    end
    if chat.owner_id == profile.id then
        local nextOwner = MySQL.scalar.await([[
            SELECT profile_id FROM dp_phone_darkchat_members WHERE chat_id = ?
            ORDER BY FIELD(role, 'owner', 'warden', 'courier', 'member', 'observer'), joined_at, profile_id LIMIT 1
        ]], {chatId})
        if nextOwner then
            MySQL.update.await('UPDATE dp_phone_darkchat_chats SET owner_id = ? WHERE id = ?', {nextOwner, chatId})
            MySQL.update.await(
                "UPDATE dp_phone_darkchat_members SET role = 'owner', can_invite = 1, can_add = 1, can_kick = 1, can_modify = 1, can_post = 1 WHERE chat_id = ? AND profile_id = ?",
                {chatId, nextOwner})
        end
    end
    dcPushToChat(chatId, {
        type = 'refresh',
        chatId = chatId
    }, profile.id)
    return true
end

-- Un integrante con permiso de modificar no puede tocar a un Capo/Mod si él no es el dueño
local function dcCanTouch(me, target)
    if target.role == 'owner' then
        return false
    end
    if target.role == 'warden' and me.role ~= 'owner' then
        return false
    end
    return true
end

local function dcRegister(name, handler)
    lib.callback.register('dp-phone:server:' .. name, function(src, data)
        data = type(data) == 'table' and data or {}
        local profile, _, err = dcGetSessionProfile(src)
        if not profile and name ~= 'dcBootstrap' then
            return {
                ok = false,
                message = err or 'Inicia sesión con tu alias primero.'
            }
        end
        if rateLimited(src, 'dc_' .. name, DC_RATE[name] or 250) then
            return {
                ok = false,
                message = 'Vas demasiado rápido.'
            }
        end
        local success, result = pcall(handler, src, profile, data)
        if not success then
            print(('^1[DP-Phone][DarkChat] %s: %s^0'):format(name, tostring(result)))
            return {
                ok = false,
                message = 'Error interno de DarkChat.'
            }
        end
        return result
    end)
end

-- ----------------------------------------------------------
-- Callbacks (los llama la interfaz a través de cl_main.lua)
-- ----------------------------------------------------------
dcRegister('dcBootstrap', function(src, _)
    local imei = getUsableActiveImei(src)
    if not imei then
        return {
            ok = false,
            message = 'Desbloquea el móvil para usar DarkChat.'
        }
    end
    local profile = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE active_imei = ? LIMIT 1', {imei})
    if not profile then
        return {
            ok = true,
            needsAlias = true,
            profile = {
                id = 0,
                alias = '',
                bio = '',
                stealthBadge = 'MODO FANTASMA ACTIVO',
                ephemeralHours = 24
            },
            chats = {},
            broadcasts = {}
        }
    end

    local chats = {}
    local rows = MySQL.query.await(DC_CHAT_SELECT ..
                                       ' WHERE m.profile_id = ? ORDER BY COALESCE(last_ts, created_ts) DESC, c.id DESC',
        {profile.id}) or {}
    for _, row in ipairs(rows) do
        chats[#chats + 1] = dcChatToClient(row, profile)
    end
    return {
        ok = true,
        needsAlias = false,
        profile = dcProfileToClient(profile),
        chats = chats,
        broadcasts = dcGetBroadcasts(profile)
    }
end)

lib.callback.register('dp-phone:server:dcRegisterAlias', function(src, data)
    local imei = getUsableActiveImei(src)
    local Player = QBCore.Functions.GetPlayer(src)
    if not imei or not Player or type(data) ~= 'table' then
        return {
            ok = false,
            message = 'Desbloquea el móvil primero.'
        }
    end

    local alias = dcCleanAlias(data.alias)
    local pass = type(data.password) == 'string' and data.password:match('^%s*(.-)%s*$') or ''
    if not alias then
        return {
            ok = false,
            message = 'Alias no válido (3-20 caracteres: A-Z, 0-9, _ o -).'
        }
    end
    if #pass < 4 or #pass > 32 then
        return {
            ok = false,
            message = 'La contraseña debe tener entre 4 y 32 caracteres.'
        }
    end

    local confirmPass = type(data.confirmPassword) == 'string' and data.confirmPassword:match('^%s*(.-)%s*$') or pass
    if pass ~= confirmPass then
        return {
            ok = false,
            message = 'Las contraseñas no coinciden.'
        }
    end

    if MySQL.scalar.await('SELECT 1 FROM dp_phone_darkchat_profiles WHERE alias = ? LIMIT 1', {alias}) then
        return {
            ok = false,
            message = 'Ese alias ya está registrado.'
        }
    end

    local citizenid = Player.PlayerData.citizenid
    local hash = dcSimpleHash(alias .. ':' .. pass)

    MySQL.update.await('UPDATE dp_phone_darkchat_profiles SET active_imei = NULL WHERE active_imei = ?', {imei})

    local insertedId = MySQL.insert.await([[
        INSERT INTO dp_phone_darkchat_profiles (citizenid, alias, password_hash, active_imei)
        VALUES (?, ?, ?, ?)
    ]], {citizenid, alias, hash, imei})

    if not insertedId then
        return {
            ok = false,
            message = 'No se pudo guardar el alias en la base de datos.'
        }
    end

    local profile = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE id = ? LIMIT 1', {insertedId})
    return {
        ok = profile ~= nil,
        profile = profile and dcProfileToClient(profile) or nil
    }
end)

lib.callback.register('dp-phone:server:dcLoginAlias', function(src, data)
    local imei = getUsableActiveImei(src)
    if not imei or type(data) ~= 'table' then
        return {
            ok = false,
            message = 'Desbloquea el móvil primero.'
        }
    end

    local alias = dcCleanAlias(data.alias)
    local pass = type(data.password) == 'string' and data.password:match('^%s*(.-)%s*$') or ''
    if not alias or pass == '' then
        return {
            ok = false,
            message = 'Introduce tu alias y contraseña.'
        }
    end

    local row = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE alias = ? LIMIT 1', {alias})
    if not row or not row.password_hash or row.password_hash ~= dcSimpleHash(alias .. ':' .. pass) then
        return {
            ok = false,
            message = 'Alias o contraseña incorrectos.'
        }
    end

    MySQL.update.await('UPDATE dp_phone_darkchat_profiles SET active_imei = ? WHERE id = ?', {imei, row.id})

    local updated = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE id = ? LIMIT 1', {row.id})
    return {
        ok = true,
        profile = dcProfileToClient(updated)
    }
end)

lib.callback.register('dp-phone:server:dcLogoutAlias', function(src, _)
    local imei = getUsableActiveImei(src)
    if imei then
        MySQL.update.await('UPDATE dp_phone_darkchat_profiles SET active_imei = NULL WHERE active_imei = ?', {imei})
    end
    return {
        ok = true
    }
end)

dcRegister('dcGetBroadcasts', function(_, profile)
    return {
        ok = true,
        broadcasts = dcGetBroadcasts(profile)
    }
end)

dcRegister('dcGetChat', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    local chat = chatId and dcLoadChat(profile, chatId)
    if not chat then
        return {
            ok = false,
            gone = true,
            message = 'Ya no formas parte de esta sala.'
        }
    end
    return {
        ok = true,
        chat = chat
    }
end)

dcRegister('dcMarkRead', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    if not chatId then
        return {
            ok = false
        }
    end
    MySQL.update.await(
        'UPDATE dp_phone_darkchat_members SET last_read_id = (SELECT COALESCE(MAX(id), 0) FROM dp_phone_darkchat_messages WHERE chat_id = ?) WHERE chat_id = ? AND profile_id = ?',
        {chatId, chatId, profile.id})
    return {
        ok = true
    }
end)

dcRegister('dcUpdateProfile', function(_, profile, data)
    local alias = profile.alias
    if data.alias ~= nil then
        local clean = dcCleanAlias(data.alias)
        if not clean then
            return {
                ok = false,
                message = 'Alias no válido (3-20 caracteres: letras, números, _ o -).'
            }
        end
        if clean ~= profile.alias then
            local taken = MySQL.scalar.await(
                'SELECT 1 FROM dp_phone_darkchat_profiles WHERE alias = ? AND id <> ? LIMIT 1', {clean, profile.id})
            if taken then
                return {
                    ok = false,
                    message = 'Ese alias ya está en uso.'
                }
            end
            alias = clean
        end
    end
    local bio = dcCleanLine(data.bio, 140)
    local badge = DC_BADGES[data.stealthBadge] and data.stealthBadge or profile.badge
    local hours = tonumber(data.ephemeralHours)
    if hours ~= 1 and hours ~= 6 and hours ~= 24 then
        hours = tonumber(profile.ephemeral_hours) or 24
    end
    MySQL.update.await(
        'UPDATE dp_phone_darkchat_profiles SET alias = ?, bio = ?, badge = ?, ephemeral_hours = ? WHERE id = ?',
        {alias, bio, badge, hours, profile.id})
    local updated = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE id = ? LIMIT 1', {profile.id})
    if alias ~= profile.alias then
        -- los demás verán el alias nuevo
        local chatIds = MySQL.query.await('SELECT chat_id FROM dp_phone_darkchat_members WHERE profile_id = ?',
            {profile.id}) or {}
        for _, row in ipairs(chatIds) do
            dcPushToChat(row.chat_id, {
                type = 'refresh',
                chatId = row.chat_id
            }, profile.id)
        end
    end
    return {
        ok = true,
        profile = dcProfileToClient(updated)
    }
end)

dcRegister('dcCreateChat', function(_, profile, data)
    local chatType = data.type == 'broadcast' and 'broadcast' or 'group'
    local name = dcCleanLine(data.name, 42)
    if name == '' then
        return {
            ok = false,
            message = 'Pon un nombre.'
        }
    end
    local owned = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_darkchat_chats WHERE owner_id = ? AND type <> 'direct'", {profile.id}) or 0
    if owned >= DC_MAX_OWNED_CHATS then
        return {
            ok = false,
            message = ('Has alcanzado el máximo de %d salas creadas.'):format(DC_MAX_OWNED_CHATS)
        }
    end
    local access = DC_ACCESS[data.access] and data.access or (chatType == 'broadcast' and 'open' or 'invite')
    local pin = dcCleanLine(data.pin, 12)
    if access == 'pin' and pin == '' then
        return {
            ok = false,
            message = 'Define un PIN para la sala.'
        }
    end
    if access ~= 'pin' then
        pin = ''
    end
    local photo = dcCleanUrl(data.photoUrl)
    if not photo then
        return {
            ok = false,
            message = 'La URL de la foto no es válida.'
        }
    end
    local code = dcUniqueCode()
    if not code then
        return {
            ok = false,
            message = 'No se pudo generar el código. Inténtalo de nuevo.'
        }
    end
    local chatId = MySQL.insert.await([[
        INSERT INTO dp_phone_darkchat_chats (type, name, description, photo_url, color, access, pin, invite_code, owner_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ]], {chatType, name, dcCleanLine(data.description, 160), photo, dcCleanColor(data.color), access, pin, code,
         profile.id})
    if not chatId then
        return {
            ok = false,
            message = 'No se pudo crear la sala.'
        }
    end
    dcAddMemberRow(chatId, profile.id, 'owner', 'Creador')
    return {
        ok = true,
        chat = dcLoadChat(profile, chatId)
    }
end)

dcRegister('dcCreateDirect', function(_, profile, data)
    local alias = dcCleanAlias(data.alias)
    if not alias then
        return {
            ok = false,
            message = 'Alias no válido.'
        }
    end
    if alias == profile.alias then
        return {
            ok = false,
            message = 'No puedes escribirte a ti mismo.'
        }
    end
    local target = MySQL.single.await('SELECT id FROM dp_phone_darkchat_profiles WHERE alias = ? LIMIT 1', {alias})
    if not target then
        return {
            ok = false,
            message = 'No existe ningún usuario con ese alias.'
        }
    end
    -- si ya hay un directo entre los dos, se reutiliza
    local existing = MySQL.scalar.await([[
        SELECT c.id FROM dp_phone_darkchat_chats c
        JOIN dp_phone_darkchat_members a ON a.chat_id = c.id AND a.profile_id = ?
        JOIN dp_phone_darkchat_members b ON b.chat_id = c.id AND b.profile_id = ?
        WHERE c.type = 'direct' LIMIT 1
    ]], {profile.id, target.id})
    if existing then
        return {
            ok = true,
            chat = dcLoadChat(profile, existing)
        }
    end
    local code = dcUniqueCode()
    if not code then
        return {
            ok = false,
            message = 'No se pudo generar el código. Inténtalo de nuevo.'
        }
    end
    local description = dcCleanLine(data.description, 120)
    if description == '' then
        description = 'Conversación directa 1 a 1 con clave efímera.'
    end
    local chatId = MySQL.insert.await([[
        INSERT INTO dp_phone_darkchat_chats (type, name, description, color, access, invite_code, owner_id)
        VALUES ('direct', '', ?, '#d4d4d8', 'invite', ?, ?)
    ]], {description, code, profile.id})
    if not chatId then
        return {
            ok = false,
            message = 'No se pudo crear el chat.'
        }
    end
    dcAddMemberRow(chatId, profile.id, 'member', 'Nodo local')
    dcAddMemberRow(chatId, target.id, 'member', 'Par directo')
    dcPushToProfile(target.id, {
        type = 'refresh',
        chatId = chatId
    })
    return {
        ok = true,
        chat = dcLoadChat(profile, chatId)
    }
end)

-- Une al perfil a una sala (grupo/difusión). Devuelve ok, mensaje
local function dcJoin(profile, chat, pin)
    if chat.type == 'direct' then
        return false, 'Código no válido.'
    end
    if dcMemberRow(chat.id, profile.id) then
        return true
    end
    if chat.access == 'pin' and tostring(chat.pin or '') ~= '' and tostring(pin or '') ~= tostring(chat.pin) then
        return false, 'El PIN de acceso no coincide.'
    end
    if chat.type == 'group' then
        local members = MySQL.scalar
                            .await('SELECT COUNT(*) FROM dp_phone_darkchat_members WHERE chat_id = ?', {chat.id}) or 0
        if members >= DC_MAX_MEMBERS then
            return false, 'La sala está llena.'
        end
    end
    local isBroadcast = chat.type == 'broadcast'
    dcAddMemberRow(chat.id, profile.id, isBroadcast and 'observer' or 'member',
        isBroadcast and 'Oyente cifrado' or 'Conectado por código')
    dcPushToChat(chat.id, {
        type = 'refresh',
        chatId = chat.id
    }, profile.id)
    return true
end

dcRegister('dcJoinByCode', function(_, profile, data)
    local code = type(data.code) == 'string' and data.code:upper():match('^%s*(.-)%s*$') or ''
    if code == '' or #code > 32 then
        return {
            ok = false,
            message = 'Introduce un código.'
        }
    end
    local chat = MySQL.single.await('SELECT * FROM dp_phone_darkchat_chats WHERE invite_code = ? LIMIT 1', {code})
    if not chat then
        return {
            ok = false,
            message = 'Ese código no existe.'
        }
    end
    local ok, message = dcJoin(profile, chat, data.pin)
    if not ok then
        return {
            ok = false,
            message = message
        }
    end
    return {
        ok = true,
        chat = dcLoadChat(profile, chat.id)
    }
end)

dcRegister('dcJoinBroadcast', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    local chat = chatId and
                     MySQL.single
                         .await("SELECT * FROM dp_phone_darkchat_chats WHERE id = ? AND type = 'broadcast' LIMIT 1",
            {chatId})
    if not chat or chat.access == 'invite' then
        return {
            ok = false,
            message = 'Canal no disponible.'
        }
    end
    local ok, message = dcJoin(profile, chat, data.pin)
    if not ok then
        return {
            ok = false,
            message = message
        }
    end
    return {
        ok = true,
        chat = dcLoadChat(profile, chat.id)
    }
end)

dcRegister('dcLeaveChat', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    if not chatId or not dcLeave(profile, chatId) then
        return {
            ok = false,
            message = 'No formas parte de esta sala.'
        }
    end
    return {
        ok = true
    }
end)

dcRegister('dcLeaveAll', function(_, profile)
    local rows =
        MySQL.query.await('SELECT chat_id FROM dp_phone_darkchat_members WHERE profile_id = ?', {profile.id}) or {}
    for _, row in ipairs(rows) do
        dcLeave(profile, row.chat_id)
    end
    return {
        ok = true
    }
end)

dcRegister('dcSendMessage', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    local me = chatId and dcMemberRow(chatId, profile.id)
    if not me then
        return {
            ok = false,
            message = 'Ya no formas parte de esta sala.'
        }
    end
    if not dcCan(me, 'canPost') then
        return {
            ok = false,
            message = 'Tu rol no permite enviar mensajes.'
        }
    end
    local text = cleanText(data.text, DC_MAX_TEXT)
    if not text then
        return {
            ok = false,
            message = 'Mensaje vacío.'
        }
    end
    local messageId = MySQL.insert.await(
        'INSERT INTO dp_phone_darkchat_messages (chat_id, profile_id, text) VALUES (?, ?, ?)',
        {chatId, profile.id, text})
    if not messageId then
        return {
            ok = false,
            message = 'No se pudo enviar.'
        }
    end
    MySQL.update.await('UPDATE dp_phone_darkchat_members SET last_read_id = ? WHERE chat_id = ? AND profile_id = ?',
        {messageId, chatId, profile.id})
    local message = {
        id = messageId,
        senderId = profile.id,
        senderAlias = profile.alias,
        senderRole = dcRoleLabel(me.role),
        text = text,
        ts = MySQL.scalar.await('SELECT UNIX_TIMESTAMP(created_at) FROM dp_phone_darkchat_messages WHERE id = ?',
            {messageId}) or os.time()
    }
    dcPushToChat(chatId, {
        type = 'message',
        chatId = chatId,
        message = message
    }, profile.id)
    return {
        ok = true,
        message = message
    }
end)

-- "Limpiar chat": oculta el historial SOLO para ti (los demás siguen viéndolo)
dcRegister('dcClearChat', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    if not chatId or not dcMemberRow(chatId, profile.id) then
        return {
            ok = false,
            message = 'Ya no formas parte de esta sala.'
        }
    end
    MySQL.update.await(
        'UPDATE dp_phone_darkchat_members SET cleared_before_id = (SELECT COALESCE(MAX(id), 0) FROM dp_phone_darkchat_messages WHERE chat_id = ?), last_read_id = (SELECT COALESCE(MAX(id), 0) FROM dp_phone_darkchat_messages WHERE chat_id = ?) WHERE chat_id = ? AND profile_id = ?',
        {chatId, chatId, chatId, profile.id})
    return {
        ok = true
    }
end)

dcRegister('dcClearAll', function(_, profile)
    MySQL.update.await([[
        UPDATE dp_phone_darkchat_members m
        SET m.cleared_before_id = (SELECT COALESCE(MAX(x.id), 0) FROM dp_phone_darkchat_messages x WHERE x.chat_id = m.chat_id),
            m.last_read_id = (SELECT COALESCE(MAX(x.id), 0) FROM dp_phone_darkchat_messages x WHERE x.chat_id = m.chat_id)
        WHERE m.profile_id = ?
    ]], {profile.id})
    return {
        ok = true
    }
end)

dcRegister('dcUpdateChat', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    local me = chatId and dcMemberRow(chatId, profile.id)
    local chat = chatId and MySQL.single.await('SELECT * FROM dp_phone_darkchat_chats WHERE id = ? LIMIT 1', {chatId})
    if not me or not chat or chat.type == 'direct' then
        return {
            ok = false,
            message = 'Sala no disponible.'
        }
    end
    if not dcCan(me, 'canModify') then
        return {
            ok = false,
            message = 'No tienes permiso para modificar esta sala.'
        }
    end
    local name = dcCleanLine(data.name, 42)
    if name == '' then
        name = chat.name
    end
    local access = DC_ACCESS[data.access] and data.access or chat.access
    local pin = dcCleanLine(data.pin, 12)
    if access == 'pin' and pin == '' then
        return {
            ok = false,
            message = 'Define un PIN para la sala.'
        }
    end
    if access ~= 'pin' then
        pin = ''
    end
    local photo = dcCleanUrl(data.photoUrl)
    if not photo then
        return {
            ok = false,
            message = 'La URL de la foto no es válida.'
        }
    end
    MySQL.update.await(
        'UPDATE dp_phone_darkchat_chats SET name = ?, description = ?, photo_url = ?, color = ?, access = ?, pin = ? WHERE id = ?',
        {name, dcCleanLine(data.description, 160), photo, dcCleanColor(data.color), access, pin, chatId})
    dcPushToChat(chatId, {
        type = 'refresh',
        chatId = chatId
    }, profile.id)
    return {
        ok = true,
        chat = dcLoadChat(profile, chatId)
    }
end)

dcRegister('dcRegenCode', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    local me = chatId and dcMemberRow(chatId, profile.id)
    local chat = chatId and
                     MySQL.single.await('SELECT type FROM dp_phone_darkchat_chats WHERE id = ? LIMIT 1', {chatId})
    if not me or not chat or chat.type == 'direct' or not dcCan(me, 'canModify') then
        return {
            ok = false,
            message = 'No tienes permiso para renovar el código.'
        }
    end
    local code = dcUniqueCode()
    if not code then
        return {
            ok = false,
            message = 'No se pudo generar el código.'
        }
    end
    MySQL.update.await('UPDATE dp_phone_darkchat_chats SET invite_code = ? WHERE id = ?', {code, chatId})
    dcPushToChat(chatId, {
        type = 'refresh',
        chatId = chatId
    }, profile.id)
    return {
        ok = true,
        inviteCode = code
    }
end)

dcRegister('dcSetRole', function(_, profile, data)
    local chatId, targetId = dcInt(data.chatId), dcInt(data.profileId)
    local role = data.role
    local me = chatId and dcMemberRow(chatId, profile.id)
    local target = chatId and targetId and dcMemberRow(chatId, targetId)
    local chat = chatId and
                     MySQL.single.await('SELECT type FROM dp_phone_darkchat_chats WHERE id = ? LIMIT 1', {chatId})
    if not me or not target or not chat or chat.type == 'direct' then
        return {
            ok = false,
            message = 'Integrante no disponible.'
        }
    end
    if not dcCan(me, 'canModify') or not dcCanTouch(me, target) then
        return {
            ok = false,
            message = 'No tienes permiso para cambiar ese rol.'
        }
    end
    if type(role) ~= 'string' or not DC_ROLES[role] or role == 'owner' then
        return {
            ok = false,
            message = 'Rol no válido.'
        }
    end
    if role == 'warden' and me.role ~= 'owner' then
        return {
            ok = false,
            message = 'Solo el dueño puede nombrar Capos / Mod.'
        }
    end
    local p = DC_ROLES[role]
    MySQL.update.await(
        'UPDATE dp_phone_darkchat_members SET role = ?, can_invite = ?, can_add = ?, can_kick = ?, can_modify = ?, can_post = ? WHERE chat_id = ? AND profile_id = ?',
        {role, p.canInvite, p.canAdd, p.canKick, p.canModify, p.canPost, chatId, targetId})
    dcPushToChat(chatId, {
        type = 'refresh',
        chatId = chatId
    }, profile.id)
    return {
        ok = true
    }
end)

dcRegister('dcSetPerm', function(_, profile, data)
    local chatId, targetId = dcInt(data.chatId), dcInt(data.profileId)
    local column = type(data.perm) == 'string' and DC_PERM_COLUMN[data.perm]
    local me = chatId and dcMemberRow(chatId, profile.id)
    local target = chatId and targetId and dcMemberRow(chatId, targetId)
    local chat = chatId and
                     MySQL.single.await('SELECT type FROM dp_phone_darkchat_chats WHERE id = ? LIMIT 1', {chatId})
    if not me or not target or not column or not chat or chat.type == 'direct' then
        return {
            ok = false,
            message = 'Integrante no disponible.'
        }
    end
    if not dcCan(me, 'canModify') or not dcCanTouch(me, target) then
        return {
            ok = false,
            message = 'No tienes permiso para cambiar ese permiso.'
        }
    end
    if data.perm == 'canModify' and me.role ~= 'owner' then
        return {
            ok = false,
            message = 'Solo el dueño puede dar el permiso de modificar.'
        }
    end
    MySQL.update.await(('UPDATE dp_phone_darkchat_members SET %s = ? WHERE chat_id = ? AND profile_id = ?'):format(
        column), {data.value and 1 or 0, chatId, targetId})
    dcPushToChat(chatId, {
        type = 'refresh',
        chatId = chatId
    }, profile.id)
    return {
        ok = true
    }
end)

dcRegister('dcKick', function(_, profile, data)
    local chatId, targetId = dcInt(data.chatId), dcInt(data.profileId)
    local me = chatId and dcMemberRow(chatId, profile.id)
    local target = chatId and targetId and dcMemberRow(chatId, targetId)
    local chat = chatId and
                     MySQL.single.await('SELECT type FROM dp_phone_darkchat_chats WHERE id = ? LIMIT 1', {chatId})
    if not me or not target or not chat or chat.type == 'direct' or targetId == profile.id then
        return {
            ok = false,
            message = 'Integrante no disponible.'
        }
    end
    if not dcCan(me, 'canKick') or not dcCanTouch(me, target) then
        return {
            ok = false,
            message = 'No tienes permiso para expulsar a este integrante.'
        }
    end
    MySQL.update.await('DELETE FROM dp_phone_darkchat_members WHERE chat_id = ? AND profile_id = ?', {chatId, targetId})
    dcPushToProfile(targetId, {
        type = 'removed',
        chatId = chatId
    })
    dcPushToChat(chatId, {
        type = 'refresh',
        chatId = chatId
    }, profile.id)
    return {
        ok = true
    }
end)

dcRegister('dcAddMember', function(_, profile, data)
    local chatId = dcInt(data.chatId)
    local alias = dcCleanAlias(data.alias)
    local role = DC_ROLES[data.role] and data.role ~= 'owner' and data.role or 'member'
    local me = chatId and dcMemberRow(chatId, profile.id)
    local chat = chatId and MySQL.single.await('SELECT * FROM dp_phone_darkchat_chats WHERE id = ? LIMIT 1', {chatId})
    if not me or not chat or chat.type == 'direct' then
        return {
            ok = false,
            message = 'Sala no disponible.'
        }
    end
    if not (dcCan(me, 'canInvite') or dcCan(me, 'canAdd')) then
        return {
            ok = false,
            message = 'No tienes permiso para añadir usuarios.'
        }
    end
    if role == 'warden' and me.role ~= 'owner' then
        return {
            ok = false,
            message = 'Solo el dueño puede nombrar Capos / Mod.'
        }
    end
    if not alias then
        return {
            ok = false,
            message = 'Alias no válido.'
        }
    end
    local target = MySQL.single.await('SELECT id FROM dp_phone_darkchat_profiles WHERE alias = ? LIMIT 1', {alias})
    if not target then
        return {
            ok = false,
            message = 'No existe ningún usuario con ese alias.'
        }
    end
    if dcMemberRow(chatId, target.id) then
        return {
            ok = false,
            message = 'Ese usuario ya está en la sala.'
        }
    end
    if chat.type == 'group' then
        local members =
            MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_darkchat_members WHERE chat_id = ?', {chatId}) or 0
        if members >= DC_MAX_MEMBERS then
            return {
                ok = false,
                message = 'La sala está llena.'
            }
        end
    end
    dcAddMemberRow(chatId, target.id, role, 'Invitado a la sala')
    dcPushToChat(chatId, {
        type = 'refresh',
        chatId = chatId
    }, profile.id)
    return {
        ok = true,
        chat = dcLoadChat(profile, chatId, false)
    }
end)

-- ==========================================================================
-- CORREO ELECTRÓNICO (DP-MAIL · ASOCIADO AL IMEI, MULTICUENTA, PLANTILLAS)
-- ==========================================================================
local MAIL_DOMAIN = '@dpmail.com'
local MAIL_VALID_TYPES = { personal = true, company = true }

local MAIL_BANNED_TERMS = {
    -- Español
    'puta','puto','puton','putita','hijoep','hijodeputa','hdp','gilipollas','cabron','cabrona',
    'maricon','marica','subnormal','retrasado','imbecil','idiota','estupido','pendejo','pendeja',
    'chinga','chingar','verga','polla','coño','cono','joder','follar','zorra','perra','malparido',
    'gonorrea','culero','boludo','pelotudo','forro','mierda','carajo','bastardo','tarado','baboso',
    'capullo','mamaguevo','mamon','ojete','chupapollas','comepinga','pinga','pichula','weon','conchetumare',
    -- Inglés
    'fuck','fucker','fucking','shit','bitch','asshole','bastard','dick','cock','pussy','cunt',
    'whore','slut','faggot','fag','nigger','nigga','retard','motherfucker','bullshit','wanker',
    'twat','prick','bollocks','douche','crap','kys','nazi','hitler',
    -- Francés / Portugués / Italiano / Alemán
    'putain','merde','salope','connard','encule','fdp','porra','caralho','fodase','buceta','viado',
    'vaffanculo','stronzo','cazzo','puttana','coglione','scheisse','arschloch','hurensohn','fotze','wichser'
}

local function mailNormalizeLeet(str)
    local s = tostring(str or ''):lower()
    s = s:gsub('á','a'):gsub('à','a'):gsub('ä','a'):gsub('â','a')
         :gsub('é','e'):gsub('è','e'):gsub('ë','e'):gsub('ê','e')
         :gsub('í','i'):gsub('ì','i'):gsub('ï','i'):gsub('î','i')
         :gsub('ó','o'):gsub('ò','o'):gsub('ö','o'):gsub('ô','o')
         :gsub('ú','u'):gsub('ù','u'):gsub('ü','u'):gsub('û','u')
         :gsub('ñ','n')
         :gsub('0','o'):gsub('1','i'):gsub('3','e'):gsub('4','a'):gsub('5','s'):gsub('7','t')
         :gsub('[^a-z]', '')
    return s
end

local function mailContainsProfanity(str)
    local clean = mailNormalizeLeet(str)
    if clean == '' then
        return false
    end
    for _, term in ipairs(MAIL_BANNED_TERMS) do
        if clean:find(term, 1, true) then
            return true
        end
    end
    return false
end

local function mailHashPassword(email, password)
    local s = ('dpmail_v1:%s:%s:ifruit'):format(tostring(email or ''):lower(), tostring(password or ''))
    local h1, h2 = 5381, 2166136261
    for i = 1, #s do
        local b = string.byte(s, i)
        h1 = ((h1 * 33) + b) % 4294967296
        h2 = ((h2 ~ b) * 16777619) % 4294967296
    end
    return ('%08x%08x'):format(h1, h2)
end

local function mailNormalizeLocalPart(raw)
    local s = tostring(raw or ''):lower():gsub('%s+', '')
    s = s:gsub('@.*$', '')
    if #s < 2 or #s > 36 then
        return nil
    end
    if not s:match('^[a-z0-9._%-]+$') then
        return nil
    end
    if s:sub(1, 1) == '.' or s:sub(-1) == '.' or s:find('%.%.') then
        return nil
    end
    return s
end

local function mailNormalizeEmail(raw)
    local s = tostring(raw or ''):lower():gsub('%s+', '')
    if s == '' then
        return nil
    end
    if not s:find('@', 1, true) then
        local lp = mailNormalizeLocalPart(s)
        return lp and (lp .. MAIL_DOMAIN) or nil
    end
    local lp, dom = s:match('^([^@]+)@([^@]+)$')
    if not lp or not dom or dom ~= 'dpmail.com' then
        return nil
    end
    lp = mailNormalizeLocalPart(lp)
    return lp and (lp .. MAIL_DOMAIN) or nil
end

local function mailResolveImei(src, data)
    local active = getUsableActiveImei(src)
    if active and active ~= '' then
        return tostring(active)
    end
    if type(data) == 'table' and type(data.imei) == 'string' and data.imei ~= '' then
        return data.imei
    end
    return nil
end

local function mailGetSimForImei(imei)
    if not imei then
        return nil
    end
    local row = MySQL.single.await('SELECT sim_number FROM dp_phone_sim WHERE imei = ? LIMIT 1', { imei })
    return row and row.sim_number or nil
end

local function mailGetSessions(imei)
    if not imei then
        return {}
    end
    return MySQL.query.await([[
        SELECT s.id AS session_id, s.is_active, a.id AS account_id, a.email, a.display_name, a.account_type
        FROM dp_phone_mail_sessions s
        INNER JOIN dp_phone_mail_accounts a ON a.id = s.account_id
        WHERE s.imei = ?
        ORDER BY s.is_active DESC, s.added_at ASC
    ]], { imei }) or {}
end

local function mailGetActiveAccount(imei)
    local sessions = mailGetSessions(imei)
    for _, s in ipairs(sessions) do
        if dbBool(s.is_active) then
            return s, sessions
        end
    end
    if sessions[1] then
        MySQL.update.await('UPDATE dp_phone_mail_sessions SET is_active = 1 WHERE id = ?', { sessions[1].session_id })
        sessions[1].is_active = 1
        return sessions[1], sessions
    end
    return nil, sessions
end

local function mailDecodeJsonArray(raw)
    if type(raw) == 'table' then
        return raw
    end
    if type(raw) ~= 'string' or raw == '' then
        return {}
    end
    local ok, decoded = pcall(json.decode, raw)
    return (ok and type(decoded) == 'table') and decoded or {}
end

local function mailLoadPayload(src, imei)
    local active, sessions = mailGetActiveAccount(imei)
    if not active then
        return {
            ok = true,
            authenticated = false,
            imei = imei,
            sessions = {},
            activeAccount = nil,
            messages = {},
            contacts = {},
            gallery = {},
            templates = {}
        }
    end

    local rows = MySQL.query.await([[
        SELECT
            b.id AS box_id,
            b.folder,
            b.is_read,
            b.is_starred,
            m.id AS message_id,
            m.sender_email,
            COALESCE(sa.display_name, m.sender_email) AS sender_name,
            COALESCE(sa.account_type, 'personal') AS sender_type,
            m.recipients_json,
            m.subject,
            m.body,
            m.attachments_json,
            m.is_draft,
            COALESCE(m.is_ad, 0) AS is_ad,
            m.ad_category,
            m.ad_promo_code,
            DATE_FORMAT(m.created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
        FROM dp_phone_mail_boxes b
        INNER JOIN dp_phone_mail_messages m ON m.id = b.message_id
        LEFT JOIN dp_phone_mail_accounts sa ON sa.email = m.sender_email
        WHERE b.owner_email = ? AND b.deleted_at IS NULL
        ORDER BY m.created_at DESC, b.id DESC
        LIMIT 200
    ]], { active.email }) or {}

    local messages = {}
    for _, r in ipairs(rows) do
        messages[#messages + 1] = {
            boxId = r.box_id,
            messageId = r.message_id,
            folder = r.folder,
            isRead = dbBool(r.is_read),
            isStarred = dbBool(r.is_starred),
            senderEmail = r.sender_email,
            senderName = r.sender_name,
            senderType = r.sender_type,
            recipients = mailDecodeJsonArray(r.recipients_json),
            subject = r.subject or '(Sin asunto)',
            body = r.body or '',
            attachments = mailDecodeJsonArray(r.attachments_json),
            isDraft = dbBool(r.is_draft),
            isAd = dbBool(r.is_ad),
            adCategory = r.ad_category or '',
            adPromoCode = r.ad_promo_code or '',
            createdAt = r.created_at
        }
    end

    local simNumber = mailGetSimForImei(imei)
    local contacts = {}
    if simNumber then
        local cRows = MySQL.query.await([[
            SELECT id, name, number, avatar_url, email
            FROM dp_phone_contacts
            WHERE sim_number = ? AND email IS NOT NULL AND TRIM(email) != ''
            ORDER BY name ASC
        ]], { simNumber }) or {}
        for _, c in ipairs(cRows) do
            contacts[#contacts + 1] = {
                id = c.id,
                name = c.name,
                number = c.number,
                avatar = c.avatar_url or '',
                email = c.email
            }
        end
    end

    local galleryRows = MySQL.query.await([[
        SELECT id, image_url, DATE_FORMAT(date, '%Y-%m-%d %H:%i') AS date_label
        FROM dp_phone_gallery
        WHERE imei = ?
        ORDER BY id DESC
        LIMIT 60
    ]], { imei }) or {}

    local templates = MySQL.query.await([[
        SELECT id, name, subject, body
        FROM dp_phone_mail_templates
        WHERE owner_email = ?
        ORDER BY id DESC
    ]], { active.email }) or {}

    local cleanSessions = {}
    for _, s in ipairs(sessions) do
        cleanSessions[#cleanSessions + 1] = {
            sessionId = s.session_id,
            accountId = s.account_id,
            email = s.email,
            displayName = s.display_name,
            accountType = s.account_type,
            isActive = dbBool(s.is_active)
        }
    end

    -- Estadísticas y permisos del sistema de Publicidad (solo cuentas 'company' envían a cuentas 'personal')
    local MAIL_AD_COOLDOWN_SEC = 900 -- 15 minutos entre campañas por empresa
    local adStats = {
        isCompany = active.account_type == 'company',
        audienceCount = 0,
        unsubCount = 0,
        totalSent = 0,
        avgOpenRate = 0,
        cooldownRemaining = 0,
        campaigns = {},
        unsubscribedCompanies = {}
    }
    pcall(function()
        if active.account_type == 'company' then
            adStats.audienceCount = MySQL.scalar.await([[
                SELECT COUNT(*)
                FROM dp_phone_mail_accounts a
                WHERE a.account_type = 'personal'
                  AND a.email <> ?
                  AND NOT EXISTS (
                      SELECT 1 FROM dp_phone_mail_ad_unsubs u
                      WHERE u.subscriber_email = a.email AND u.company_email = ?
                  )
            ]], { active.email, active.email }) or 0

            adStats.unsubCount = MySQL.scalar.await(
                'SELECT COUNT(*) FROM dp_phone_mail_ad_unsubs WHERE company_email = ?',
                { active.email }
            ) or 0

            local lastSecAgo = MySQL.scalar.await([[
                SELECT TIMESTAMPDIFF(SECOND, created_at, NOW())
                FROM dp_phone_mail_ad_campaigns
                WHERE company_email = ?
                ORDER BY id DESC
                LIMIT 1
            ]], { active.email })
            if lastSecAgo ~= nil and tonumber(lastSecAgo) < MAIL_AD_COOLDOWN_SEC then
                adStats.cooldownRemaining = math.max(0, MAIL_AD_COOLDOWN_SEC - tonumber(lastSecAgo))
            end

            local campRows = MySQL.query.await([[
                SELECT
                    c.id,
                    c.message_id,
                    c.category,
                    c.promo_code,
                    c.subject,
                    c.recipients_count,
                    m.body AS body,
                    m.attachments_json AS attachments_json,
                    DATE_FORMAT(c.created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at,
                    (SELECT COUNT(*) FROM dp_phone_mail_boxes b WHERE b.message_id = c.message_id AND b.folder = 'ads' AND b.is_read = 1) AS reads_count
                FROM dp_phone_mail_ad_campaigns c
                LEFT JOIN dp_phone_mail_messages m ON m.id = c.message_id
                WHERE c.company_email = ?
                ORDER BY c.id DESC
                LIMIT 25
            ]], { active.email }) or {}

            local sumSent, sumReads = 0, 0
            for _, cr in ipairs(campRows) do
                sumSent = sumSent + (tonumber(cr.recipients_count) or 0)
                sumReads = sumReads + (tonumber(cr.reads_count) or 0)
            end
            adStats.totalSent = sumSent
            adStats.avgOpenRate = sumSent > 0 and math.min(100, math.floor((sumReads / sumSent) * 100 + 0.5)) or 0
            adStats.campaigns = campRows
        else
            local unsubRows = MySQL.query.await(
                'SELECT company_email FROM dp_phone_mail_ad_unsubs WHERE subscriber_email = ?',
                { active.email }
            ) or {}
            for _, ur in ipairs(unsubRows) do
                adStats.unsubscribedCompanies[#adStats.unsubscribedCompanies + 1] = ur.company_email
            end
        end
    end)

    return {
        ok = true,
        authenticated = true,
        imei = imei,
        sessions = cleanSessions,
        activeAccount = {
            accountId = active.account_id,
            email = active.email,
            displayName = active.display_name,
            accountType = active.account_type
        },
        adStats = adStats,
        messages = messages,
        contacts = contacts,
        gallery = galleryRows,
        templates = templates
    }
end

local function mailNotifyOnlineRecipient(recipientEmail, senderEmail, senderName, subject, snippet)
    local sessRows = MySQL.query.await([[
        SELECT s.imei
        FROM dp_phone_mail_sessions s
        INNER JOIN dp_phone_mail_accounts a ON a.id = s.account_id
        WHERE a.email = ?
    ]], { recipientEmail }) or {}

    local notifiedSrc = {}
    for _, row in ipairs(sessRows) do
        local targetSrc = getPlayerSrcByImei(row.imei)
        if targetSrc and not notifiedSrc[targetSrc] then
            notifiedSrc[targetSrc] = true
            TriggerClientEvent('dp-phone:client:newMail', targetSrc, {
                recipient_email = recipientEmail,
                sender_email = senderEmail,
                sender_name = senderName,
                subject = subject,
                snippet = snippet
            })
            SendPhoneNotification(
                targetSrc,
                senderName or senderEmail,
                ('%s — %s'):format(subject, snippet),
                'Correo',
                'mail',
                nil,
                5000
            )
        end
    end
end

local function mailDeliverInternal(senderEmail, recipientEmails, subject, body, attachments)
    local cleanRecipients = {}
    local validRecipients = {}
    local seen = {}
    for _, raw in ipairs(recipientEmails or {}) do
        local em = mailNormalizeEmail(raw)
        if em and not seen[em] then
            seen[em] = true
            cleanRecipients[#cleanRecipients + 1] = em
            local exists = MySQL.single.await('SELECT id, email FROM dp_phone_mail_accounts WHERE email = ? LIMIT 1', { em })
            if exists then
                validRecipients[#validRecipients + 1] = em
            end
        end
    end

    if #validRecipients == 0 then
        return false, 'Ninguno de los destinatarios existe en @dpmail.com.'
    end

    local safeSubject = tostring(subject or ''):gsub('^%s+', ''):gsub('%s+$', '')
    if safeSubject == '' then
        safeSubject = '(Sin asunto)'
    end
    if #safeSubject > 160 then
        safeSubject = safeSubject:sub(1, 160)
    end

    local safeBody = tostring(body or '')
    if #safeBody > 12000 then
        safeBody = safeBody:sub(1, 12000)
    end

    local safeAttach = {}
    if type(attachments) == 'table' then
        for i = 1, math.min(#attachments, 5) do
            local att = attachments[i]
            if type(att) == 'table' then
                safeAttach[#safeAttach + 1] = {
                    kind = tostring(att.kind or 'document'),
                    title = tostring(att.title or 'Adjunto'):sub(1, 120),
                    url = att.url and tostring(att.url):sub(1, 512) or nil,
                    code = att.code and tostring(att.code):sub(1, 40) or nil,
                    docType = att.docType and tostring(att.docType):sub(1, 30) or nil,
                    content = att.content and tostring(att.content):sub(1, 4000) or nil
                }
            end
        end
    end

    local msgId = MySQL.insert.await([[
        INSERT INTO dp_phone_mail_messages (sender_email, recipients_json, subject, body, attachments_json, is_draft)
        VALUES (?, ?, ?, ?, ?, 0)
    ]], {
        senderEmail,
        json.encode(validRecipients),
        safeSubject,
        safeBody,
        json.encode(safeAttach)
    })

    if not msgId then
        return false, 'No se pudo guardar el correo.'
    end

    MySQL.insert.await([[
        INSERT INTO dp_phone_mail_boxes (message_id, owner_email, folder, is_read, is_starred)
        VALUES (?, ?, 'sent', 1, 0)
    ]], { msgId, senderEmail })

    local senderRow = MySQL.single.await('SELECT display_name FROM dp_phone_mail_accounts WHERE email = ? LIMIT 1', { senderEmail })
    local senderName = (senderRow and senderRow.display_name) or senderEmail
    local snippet = safeBody:gsub('%s+', ' '):sub(1, 90)

    for _, rec in ipairs(validRecipients) do
        MySQL.insert.await([[
            INSERT INTO dp_phone_mail_boxes (message_id, owner_email, folder, is_read, is_starred)
            VALUES (?, ?, 'inbox', 0, 0)
        ]], { msgId, rec })
        mailNotifyOnlineRecipient(rec, senderEmail, senderName, safeSubject, snippet)
    end

    return true, msgId, validRecipients
end

MySQL.ready(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_mail_accounts` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `email` varchar(120) NOT NULL UNIQUE,
            `display_name` varchar(80) NOT NULL,
            `account_type` varchar(20) NOT NULL DEFAULT 'personal',
            `password_hash` varchar(128) NOT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_mail_sessions` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `imei` varchar(64) NOT NULL,
            `account_id` int(11) NOT NULL,
            `is_active` tinyint(1) NOT NULL DEFAULT 1,
            `added_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `uniq_mail_imei_acc` (`imei`, `account_id`),
            KEY `idx_mail_sessions_imei` (`imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_mail_messages` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `sender_email` varchar(120) NOT NULL,
            `recipients_json` LONGTEXT NOT NULL,
            `subject` varchar(180) NOT NULL,
            `body` LONGTEXT NOT NULL,
            `attachments_json` LONGTEXT DEFAULT NULL,
            `is_draft` tinyint(1) NOT NULL DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_mail_msg_sender` (`sender_email`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_mail_boxes` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `message_id` int(11) NOT NULL,
            `owner_email` varchar(120) NOT NULL,
            `folder` varchar(20) NOT NULL DEFAULT 'inbox',
            `is_read` tinyint(1) NOT NULL DEFAULT 0,
            `is_starred` tinyint(1) NOT NULL DEFAULT 0,
            `deleted_at` timestamp NULL DEFAULT NULL,
            PRIMARY KEY (`id`),
            KEY `idx_mail_box_owner` (`owner_email`, `folder`),
            KEY `idx_mail_box_msg` (`message_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_mail_templates` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `owner_email` varchar(120) NOT NULL,
            `name` varchar(80) NOT NULL,
            `subject` varchar(180) DEFAULT '',
            `body` LONGTEXT NOT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_mail_tpl_owner` (`owner_email`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    -- Columnas y tablas del Sistema de Publicidad en Correo
    if not columnExists('dp_phone_mail_messages', 'is_ad') then
        MySQL.query.await('ALTER TABLE `dp_phone_mail_messages` ADD COLUMN `is_ad` tinyint(1) NOT NULL DEFAULT 0')
    end
    if not columnExists('dp_phone_mail_messages', 'ad_category') then
        MySQL.query.await('ALTER TABLE `dp_phone_mail_messages` ADD COLUMN `ad_category` varchar(40) DEFAULT NULL')
    end
    if not columnExists('dp_phone_mail_messages', 'ad_promo_code') then
        MySQL.query.await('ALTER TABLE `dp_phone_mail_messages` ADD COLUMN `ad_promo_code` varchar(60) DEFAULT NULL')
    end

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_mail_ad_campaigns` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `company_email` varchar(120) NOT NULL,
            `message_id` int(11) NOT NULL,
            `category` varchar(40) NOT NULL DEFAULT 'Oferta',
            `promo_code` varchar(60) DEFAULT NULL,
            `subject` varchar(180) NOT NULL,
            `recipients_count` int(11) NOT NULL DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_ad_camp_company` (`company_email`, `id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_mail_ad_unsubs` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `subscriber_email` varchar(120) NOT NULL,
            `company_email` varchar(120) NOT NULL,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_ad_unsub` (`subscriber_email`, `company_email`),
            KEY `idx_ad_unsub_company` (`company_email`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    -- Cuentas ficticias de prueba (idempotente)
    local demoAccounts = {
        { 'ayuntamiento@dpmail.com', 'Ayuntamiento de Los Santos', 'company', 'ayto1234' },
        { 'soporte@dpmail.com', 'Soporte iFruit Cloud', 'company', 'soporte1234' },
        { 'elena.morales@dpmail.com', 'Elena Morales', 'personal', 'elena1234' }
    }
    for _, acc in ipairs(demoAccounts) do
        MySQL.insert.await([[
            INSERT IGNORE INTO dp_phone_mail_accounts (email, display_name, account_type, password_hash)
            VALUES (?, ?, ?, ?)
        ]], { acc[1], acc[2], acc[3], mailHashPassword(acc[1], acc[4]) })
    end
end)

lib.callback.register('dp-phone:server:mailBootstrap', function(src, data)
    local imei = mailResolveImei(src, data)
    if not imei then
        return { ok = false, message = 'No se detectó el IMEI del teléfono.' }
    end
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailRegister', function(src, data)
    local imei = mailResolveImei(src, data)
    if not imei then
        return { ok = false, message = 'No se detectó el IMEI del teléfono.' }
    end
    local rawUser = tostring((data and data.username) or '')
    if rawUser:find('%s') or rawUser:find('[^a-zA-Z0-9._%-]') then
        return {
            ok = false,
            field = 'user',
            message = 'Solo letras, números, puntos (.), guiones (-) y barras bajas (_). Sin espacios.'
        }
    end
    if rawUser:match('^[0-9]') then
        return {
            ok = false,
            field = 'user',
            message = 'El correo no puede empezar por un número.'
        }
    end
    local localPart = rawUser:lower()
    if #localPart < 10 or #localPart > 36 then
        return {
            ok = false,
            field = 'user',
            message = 'El correo debe tener entre 10 y 36 caracteres.'
        }
    end
    if mailContainsProfanity(localPart) then
        return {
            ok = false,
            field = 'user',
            message = 'No se permiten insultos ni lenguaje ofensivo en el correo.'
        }
    end
    if mailContainsProfanity(data and data.displayName) then
        return {
            ok = false,
            field = 'display',
            message = 'No se permiten insultos ni lenguaje ofensivo en el nombre visible.'
        }
    end
    local password = tostring((data and data.password) or '')
    local confirm = tostring((data and data.confirmPassword) or '')
    if #password < 4 then
        return { ok = false, field = 'pass', message = 'La contraseña debe tener al menos 4 caracteres.' }
    end
    if password ~= confirm then
        return { ok = false, field = 'confirm', message = 'Las contraseñas no coinciden.' }
    end

    local accType = tostring((data and data.accountType) or 'personal'):lower()
    if not MAIL_VALID_TYPES[accType] then
        accType = 'personal'
    end

    local email = localPart .. MAIL_DOMAIN
    local exists = MySQL.single.await('SELECT id FROM dp_phone_mail_accounts WHERE email = ? LIMIT 1', { email })
    if exists then
        return { ok = false, field = 'user', message = 'Ya existe una cuenta con ese correo. Inicia sesión o elige otro nombre.' }
    end

    local displayName = tostring((data and data.displayName) or ''):gsub('^%s+', ''):gsub('%s+$', '')
    if displayName == '' then
        displayName = localPart:gsub('[._%-]+', ' '):gsub('(%a)([%w]*)', function(a, b)
            return a:upper() .. b
        end)
    end
    if #displayName > 60 then
        displayName = displayName:sub(1, 60)
    end

    local accId = MySQL.insert.await([[
        INSERT INTO dp_phone_mail_accounts (email, display_name, account_type, password_hash)
        VALUES (?, ?, ?, ?)
    ]], { email, displayName, accType, mailHashPassword(email, password) })

    if not accId then
        return { ok = false, message = 'Error creando la cuenta de correo.' }
    end

    MySQL.update.await('UPDATE dp_phone_mail_sessions SET is_active = 0 WHERE imei = ?', { imei })
    MySQL.insert.await([[
        INSERT INTO dp_phone_mail_sessions (imei, account_id, is_active)
        VALUES (?, ?, 1)
        ON DUPLICATE KEY UPDATE is_active = 1
    ]], { imei, accId })

    -- Correo de bienvenida automático desde soporte@dpmail.com
    mailDeliverInternal(
        'soporte@dpmail.com',
        { email },
        'Bienvenido a DP-Mail · Tu buzón está listo',
        ('Hola %s,\n\nTu cuenta %s ha quedado vinculada a este dispositivo (IMEI).\n\nPuedes enviar y recibir correos, adjuntar documentos de Archivos o fotos de Galería, crear plantillas propias y usar varias cuentas simultáneas.\n\nCuentas de prueba disponibles en el servidor:\n- ayuntamiento@dpmail.com\n- soporte@dpmail.com\n- elena.morales@dpmail.com\n\n— Equipo iFruit Cloud'):format(displayName, email),
        {}
    )

    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailLogin', function(src, data)
    local imei = mailResolveImei(src, data)
    if not imei then
        return { ok = false, message = 'No se detectó el IMEI del teléfono.' }
    end
    local rawEmail = tostring((data and data.email) or '')
    local email = mailNormalizeEmail(rawEmail)
    local password = tostring((data and data.password) or '')
    if not email then
        return { ok = false, field = 'email', message = 'No existe ninguna cuenta con ese correo.' }
    end
    if password == '' then
        return { ok = false, field = 'password', message = 'Introduce tu contraseña.' }
    end

    local acc = MySQL.single.await('SELECT id, email, password_hash FROM dp_phone_mail_accounts WHERE email = ? LIMIT 1', { email })
    if not acc then
        return { ok = false, field = 'email', message = 'No existe ninguna cuenta con ese correo.' }
    end
    if acc.password_hash ~= mailHashPassword(email, password) then
        return { ok = false, field = 'password', message = 'Contraseña incorrecta.' }
    end

    MySQL.update.await('UPDATE dp_phone_mail_sessions SET is_active = 0 WHERE imei = ?', { imei })
    MySQL.insert.await([[
        INSERT INTO dp_phone_mail_sessions (imei, account_id, is_active)
        VALUES (?, ?, 1)
        ON DUPLICATE KEY UPDATE is_active = 1
    ]], { imei, acc.id })

    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailSwitchAccount', function(src, data)
    local imei = mailResolveImei(src, data)
    local accountId = tonumber(data and data.accountId)
    if not imei or not accountId then
        return { ok = false, message = 'Cuenta no válida.' }
    end
    local sess = MySQL.single.await('SELECT id FROM dp_phone_mail_sessions WHERE imei = ? AND account_id = ? LIMIT 1', { imei, accountId })
    if not sess then
        return { ok = false, message = 'Esa sesión no está vinculada a este dispositivo.' }
    end
    MySQL.update.await('UPDATE dp_phone_mail_sessions SET is_active = 0 WHERE imei = ?', { imei })
    MySQL.update.await('UPDATE dp_phone_mail_sessions SET is_active = 1 WHERE id = ?', { sess.id })
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailLogout', function(src, data)
    local imei = mailResolveImei(src, data)
    if not imei then
        return { ok = false, message = 'No se detectó el IMEI.' }
    end
    if data and data.logoutAll then
        MySQL.query.await('DELETE FROM dp_phone_mail_sessions WHERE imei = ?', { imei })
    else
        local targetAccountId = tonumber(data and data.accountId)
        if not targetAccountId then
            local active = mailGetActiveAccount(imei)
            targetAccountId = active and active.account_id or nil
        end
        if targetAccountId then
            MySQL.query.await('DELETE FROM dp_phone_mail_sessions WHERE imei = ? AND account_id = ?', { imei, targetAccountId })
        end
    end
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailSend', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    if not active then
        return { ok = false, message = 'Debes iniciar sesión primero.' }
    end

    local recipients = type(data and data.recipients) == 'table' and data.recipients or {}
    local ok, resOrErr = mailDeliverInternal(active.email, recipients, data.subject, data.body, data.attachments)
    if not ok then
        return { ok = false, message = resOrErr }
    end

    if data and data.draftBoxId then
        MySQL.update.await('UPDATE dp_phone_mail_boxes SET deleted_at = NOW() WHERE id = ? AND owner_email = ? AND folder = "drafts"', {
            tonumber(data.draftBoxId), active.email
        })
    end

    local payload = mailLoadPayload(src, imei)
    payload.sentOk = true
    return payload
end)

lib.callback.register('dp-phone:server:mailSaveDraft', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    if not active then
        return { ok = false, message = 'Debes iniciar sesión primero.' }
    end

    local recipients = type(data and data.recipients) == 'table' and data.recipients or {}
    local subject = tostring((data and data.subject) or '(Sin asunto)'):sub(1, 160)
    local body = tostring((data and data.body) or ''):sub(1, 12000)
    local attachments = type(data and data.attachments) == 'table' and data.attachments or {}
    local draftBoxId = tonumber(data and data.draftBoxId)

    if draftBoxId then
        local box = MySQL.single.await('SELECT message_id FROM dp_phone_mail_boxes WHERE id = ? AND owner_email = ? AND folder = "drafts" LIMIT 1', {
            draftBoxId, active.email
        })
        if box then
            MySQL.update.await([[
                UPDATE dp_phone_mail_messages
                SET recipients_json = ?, subject = ?, body = ?, attachments_json = ?, created_at = NOW()
                WHERE id = ?
            ]], { json.encode(recipients), subject, body, json.encode(attachments), box.message_id })
            return mailLoadPayload(src, imei)
        end
    end

    local msgId = MySQL.insert.await([[
        INSERT INTO dp_phone_mail_messages (sender_email, recipients_json, subject, body, attachments_json, is_draft)
        VALUES (?, ?, ?, ?, ?, 1)
    ]], { active.email, json.encode(recipients), subject, body, json.encode(attachments) })

    if msgId then
        MySQL.insert.await([[
            INSERT INTO dp_phone_mail_boxes (message_id, owner_email, folder, is_read, is_starred)
            VALUES (?, ?, 'drafts', 1, 0)
        ]], { msgId, active.email })
    end
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailMarkRead', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    local boxId = tonumber(data and data.boxId)
    if not active or not boxId then
        return { ok = false }
    end
    local val = (data.isRead == false) and 0 or 1
    MySQL.update.await('UPDATE dp_phone_mail_boxes SET is_read = ? WHERE id = ? AND owner_email = ?', { val, boxId, active.email })
    return { ok = true }
end)

lib.callback.register('dp-phone:server:mailToggleStar', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    local boxId = tonumber(data and data.boxId)
    if not active or not boxId then
        return { ok = false }
    end
    MySQL.update.await('UPDATE dp_phone_mail_boxes SET is_starred = IF(is_starred = 1, 0, 1) WHERE id = ? AND owner_email = ?', { boxId, active.email })
    return { ok = true }
end)

lib.callback.register('dp-phone:server:mailMoveToTrash', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    local boxId = tonumber(data and data.boxId)
    if not active or not boxId then
        return { ok = false }
    end
    MySQL.update.await('UPDATE dp_phone_mail_boxes SET folder = "trash" WHERE id = ? AND owner_email = ?', { boxId, active.email })
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailRestore', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    local boxId = tonumber(data and data.boxId)
    if not active or not boxId then
        return { ok = false }
    end
    MySQL.update.await('UPDATE dp_phone_mail_boxes SET folder = "inbox" WHERE id = ? AND owner_email = ?', { boxId, active.email })
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailDeletePermanent', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    local boxId = tonumber(data and data.boxId)
    if not active or not boxId then
        return { ok = false }
    end
    MySQL.update.await('UPDATE dp_phone_mail_boxes SET deleted_at = NOW() WHERE id = ? AND owner_email = ?', { boxId, active.email })
    return mailLoadPayload(src, imei)
end)

-- ==========================================================
-- SISTEMA DE PUBLICIDAD MASIVA (SOLO EMPRESAS -> CORREOS PERSONALES)
-- ==========================================================
lib.callback.register('dp-phone:server:mailSendAdCampaign', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    if not active then
        return { ok = false, message = 'No tienes sesión activa.' }
    end
    if active.account_type ~= 'company' then
        return { ok = false, message = 'Solo las cuentas de tipo EMPRESA pueden enviar campañas de publicidad.' }
    end
    if type(data) ~= 'table' then
        return { ok = false, message = 'Datos de campaña inválidos.' }
    end

    local isTestSelf = data.isTestSelf == true
    local MAIL_AD_COOLDOWN_SEC = 900 -- 15 minutos
    if not isTestSelf then
        local lastSecAgo = MySQL.scalar.await([[
            SELECT TIMESTAMPDIFF(SECOND, created_at, NOW())
            FROM dp_phone_mail_ad_campaigns
            WHERE company_email = ?
            ORDER BY id DESC
            LIMIT 1
        ]], { active.email })
        if lastSecAgo ~= nil and tonumber(lastSecAgo) < MAIL_AD_COOLDOWN_SEC then
            local rem = math.max(1, MAIL_AD_COOLDOWN_SEC - tonumber(lastSecAgo))
            local mins = math.ceil(rem / 60)
            return { ok = false, message = ('Espera %d min antes de lanzar otra campaña publicitaria.'):format(mins) }
        end
    end

    local subject = tostring(data.subject or ''):gsub('%s+', ' '):match('^%s*(.-)%s*$')
    local body = tostring(data.body or ''):match('^%s*(.-)%s*$')
    local category = tostring(data.category or 'Oferta'):sub(1, 40)
    local promoCode = tostring(data.promoCode or ''):gsub('%s+', ' '):match('^%s*(.-)%s*$'):sub(1, 60)
    if #subject < 4 or #subject > 180 then
        return { ok = false, message = 'El titular del anuncio debe tener entre 4 y 180 caracteres.' }
    end
    if #body < 10 then
        return { ok = false, message = 'Escribe una descripción de al menos 10 caracteres.' }
    end

    local attachments = type(data.attachments) == 'table' and data.attachments or {}
    if type(data.adMeta) == 'table' then
        attachments[#attachments + 1] = {
            kind = 'ad_meta',
            subtitle = tostring(data.adMeta.subtitle or ''):sub(1, 140),
            urgency = tostring(data.adMeta.urgency or 'Normal'):sub(1, 32),
            expiresLabel = tostring(data.adMeta.expiresLabel or ''):sub(1, 40),
            bannerUrl = tostring(data.adMeta.bannerUrl or ''):sub(1, 400),
            ctaType = tostring(data.adMeta.ctaType or 'none'):sub(1, 20),
            ctaLabel = tostring(data.adMeta.ctaLabel or ''):sub(1, 60),
            ctaValue = tostring(data.adMeta.ctaValue or ''):sub(1, 120)
        }
    end
    local attJson = #attachments > 0 and json.encode(attachments) or nil

    if isTestSelf then
        local testSubject = ('[PRUEBA] %s'):format(subject):sub(1, 180)
        local msgId = MySQL.insert.await([[
            INSERT INTO dp_phone_mail_messages
                (sender_email, recipients_json, subject, body, attachments_json, is_draft, is_ad, ad_category, ad_promo_code)
            VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?)
        ]], { active.email, json.encode({ active.email }), testSubject, body, attJson, category, promoCode ~= '' and promoCode or nil })
        if not msgId then
            return { ok = false, message = 'No se pudo generar la prueba.' }
        end
        MySQL.insert.await([[
            INSERT INTO dp_phone_mail_boxes (message_id, owner_email, folder, is_read, is_starred)
            VALUES (?, ?, 'inbox', 0, 0)
        ]], { msgId, active.email })
        local payload = mailLoadPayload(src, imei)
        payload.sentCount = 1
        payload.isTestSelf = true
        return payload
    end

    local targetRows = MySQL.query.await([[
        SELECT a.email
        FROM dp_phone_mail_accounts a
        WHERE a.account_type = 'personal'
          AND a.email <> ?
          AND NOT EXISTS (
              SELECT 1 FROM dp_phone_mail_ad_unsubs u
              WHERE u.subscriber_email = a.email AND u.company_email = ?
          )
    ]], { active.email, active.email }) or {}

    if #targetRows == 0 then
        return { ok = false, message = 'No hay correos personales suscritos disponibles para recibir esta campaña.' }
    end

    local recipientsSummary = json.encode({ ('Todos los correos personales (%d)'):format(#targetRows) })

    local msgId = MySQL.insert.await([[
        INSERT INTO dp_phone_mail_messages
            (sender_email, recipients_json, subject, body, attachments_json, is_draft, is_ad, ad_category, ad_promo_code)
        VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?)
    ]], { active.email, recipientsSummary, subject, body, attJson, category, promoCode ~= '' and promoCode or nil })
    if not msgId then
        return { ok = false, message = 'No se pudo guardar la campaña.' }
    end

    -- Copia en Enviados de la empresa
    MySQL.insert.await([[
        INSERT INTO dp_phone_mail_boxes (message_id, owner_email, folder, is_read, is_starred)
        VALUES (?, ?, 'sent', 1, 0)
    ]], { msgId, active.email })

    -- Entrega masiva en 1 sola consulta SQL (O(1) para cientos/miles de correos personales)
    MySQL.query.await([[
        INSERT INTO dp_phone_mail_boxes (message_id, owner_email, folder, is_read, is_starred)
        SELECT ?, a.email, 'ads', 0, 0
        FROM dp_phone_mail_accounts a
        WHERE a.account_type = 'personal'
          AND a.email <> ?
          AND NOT EXISTS (
              SELECT 1 FROM dp_phone_mail_ad_unsubs u
              WHERE u.subscriber_email = a.email AND u.company_email = ?
          )
    ]], { msgId, active.email, active.email })

    MySQL.insert.await([[
        INSERT INTO dp_phone_mail_ad_campaigns (company_email, message_id, category, promo_code, subject, recipients_count)
        VALUES (?, ?, ?, ?, ?, ?)
    ]], { active.email, msgId, category, promoCode ~= '' and promoCode or nil, subject, #targetRows })

    -- Notificación en tiempo real SOLO a los destinatarios conectados (1 consulta de sesiones + lookup O(1))
    local onlineSessions = MySQL.query.await([[
        SELECT s.imei, a.email
        FROM dp_phone_mail_sessions s
        INNER JOIN dp_phone_mail_accounts a ON a.id = s.account_id
        WHERE a.account_type = 'personal'
          AND a.email <> ?
          AND NOT EXISTS (
              SELECT 1 FROM dp_phone_mail_ad_unsubs u
              WHERE u.subscriber_email = a.email AND u.company_email = ?
          )
    ]], { active.email, active.email }) or {}

    local notifiedSrc = {}
    local snippet = body:sub(1, 90)
    for _, sRow in ipairs(onlineSessions) do
        local tSrc = getPlayerSrcByImei(sRow.imei)
        if tSrc and tSrc ~= src and not notifiedSrc[tSrc] then
            notifiedSrc[tSrc] = true
            TriggerClientEvent('dp-phone:client:newMail', tSrc, {
                from = active.email,
                fromName = ('%s · %s'):format(active.display_name or active.email, category),
                subject = subject,
                snippet = snippet,
                isAd = true
            })
        end
    end

    local payload = mailLoadPayload(src, imei)
    payload.sentCount = #targetRows
    return payload
end)

lib.callback.register('dp-phone:server:mailToggleAdUnsub', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    if not active then return { ok = false, message = 'Sin sesión activa.' } end
    local companyEmail = tostring((data and data.companyEmail) or ''):lower():match('^%s*(.-)%s*$')
    if companyEmail == '' then return { ok = false, message = 'Empresa no válida.' } end

    local exists = MySQL.scalar.await(
        'SELECT id FROM dp_phone_mail_ad_unsubs WHERE subscriber_email = ? AND company_email = ? LIMIT 1',
        { active.email, companyEmail }
    )
    if exists then
        MySQL.update.await('DELETE FROM dp_phone_mail_ad_unsubs WHERE id = ?', { exists })
    else
        MySQL.insert.await(
            'INSERT IGNORE INTO dp_phone_mail_ad_unsubs (subscriber_email, company_email) VALUES (?, ?)',
            { active.email, companyEmail }
        )
    end
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailSaveTemplate', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    if not active then
        return { ok = false, message = 'Debes iniciar sesión primero.' }
    end
    local name = tostring((data and data.name) or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 70)
    local subject = tostring((data and data.subject) or ''):sub(1, 160)
    local body = tostring((data and data.body) or ''):sub(1, 12000)
    if name == '' or body == '' then
        return { ok = false, message = 'Indica un nombre y contenido para la plantilla.' }
    end
    local tplId = tonumber(data and data.id)
    if tplId then
        MySQL.update.await('UPDATE dp_phone_mail_templates SET name = ?, subject = ?, body = ? WHERE id = ? AND owner_email = ?', {
            name, subject, body, tplId, active.email
        })
    else
        MySQL.insert.await('INSERT INTO dp_phone_mail_templates (owner_email, name, subject, body) VALUES (?, ?, ?, ?)', {
            active.email, name, subject, body
        })
    end
    return mailLoadPayload(src, imei)
end)

lib.callback.register('dp-phone:server:mailDeleteTemplate', function(src, data)
    local imei = mailResolveImei(src, data)
    local active = mailGetActiveAccount(imei)
    local tplId = tonumber(data and data.id)
    if not active or not tplId then
        return { ok = false }
    end
    MySQL.query.await('DELETE FROM dp_phone_mail_templates WHERE id = ? AND owner_email = ?', { tplId, active.email })
    return mailLoadPayload(src, imei)
end)

-- Comando de prueba en F8 / consola: /testmail [remitente@dpmail.com] [Asunto | Mensaje]
RegisterCommand('testmail', function(src, args)
    if src == 0 then
        print('[DP-Phone] Usa /testmail desde el cliente (F8) con tu móvil abierto/equipado.')
        return
    end
    local imei = getUsableActiveImei(src)
    if not imei then
        TriggerClientEvent('QBCore:Notify', src, 'Abre tu móvil primero para detectar el IMEI.', 'error')
        return
    end
    local active = mailGetActiveAccount(imei)
    if not active then
        TriggerClientEvent('QBCore:Notify', src, 'Inicia sesión o crea una cuenta en la app Correo primero.', 'error')
        return
    end

    local senders = { 'ayuntamiento@dpmail.com', 'soporte@dpmail.com', 'elena.morales@dpmail.com' }
    local sender = senders[math.random(1, #senders)]
    local raw = table.concat(args or {}, ' ')
    local subject = 'Aviso oficial de prueba · Los Santos'
    local body = ('Hola %s,\n\nEste es un correo de prueba enviado mediante /testmail desde %s hacia tu buzón %s.\n\nFecha del servidor: %s'):format(
        active.display_name, sender, active.email, os.date('%d/%m/%Y %H:%M')
    )

    if args and args[1] and args[1]:find('@dpmail%.com') then
        local maybe = mailNormalizeEmail(args[1])
        if maybe then
            sender = maybe
            raw = table.concat(args, ' ', 2)
        end
    end
    if raw and raw ~= '' then
        local sPart, bPart = raw:match('^([^|]+)|(.+)$')
        if sPart and bPart then
            subject = sPart:gsub('^%s+', ''):gsub('%s+$', '')
            body = bPart:gsub('^%s+', ''):gsub('%s+$', '')
        else
            subject = raw:sub(1, 120)
        end
    end

    local ok, err = mailDeliverInternal(sender, { active.email }, subject, body, {})
    if ok then
        TriggerClientEvent('QBCore:Notify', src, ('Correo de prueba recibido de %s'):format(sender), 'success')
    else
        TriggerClientEvent('QBCore:Notify', src, tostring(err or 'Error enviando correo de prueba'), 'error')
    end
end, false)

-- ==========================================================================
-- BANCO MÓVIL (INTEGRADO CON DP-BANKING, PRÉSTAMOS, FACTURAS Y PAGOS EN CHAT)
-- ==========================================================================
local BANK_MOBILE_TRANSFER_LIMIT = 25000
local BANK_CHAT_TRANSFER_LIMIT = 10000

local function bankFormatAccountNumber(raw)
    local s = tostring(raw or ''):gsub('%s+', '')
    if s == '' then
        return 'LS42 0000 0000 0000'
    end
    return s
end

local function bankGetPlayerDisplayName(Player)
    if not Player or not Player.PlayerData then
        return 'Ciudadano'
    end
    local ci = Player.PlayerData.charinfo or {}
    local full = (tostring(ci.firstname or '') .. ' ' .. tostring(ci.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
    return full ~= '' and full or (Player.PlayerData.name or 'Ciudadano')
end

local function bankGetOfflineName(citizenid)
    local online = QBCore.Functions.GetPlayerByCitizenId(citizenid)
    if online then
        return bankGetPlayerDisplayName(online)
    end
    local row = MySQL.single.await('SELECT charinfo FROM players WHERE citizenid = ? LIMIT 1', { citizenid })
    if row and row.charinfo then
        local ok, ci = pcall(json.decode, row.charinfo)
        if ok and type(ci) == 'table' then
            return ((ci.firstname or '') .. ' ' .. (ci.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
        end
    end
    return citizenid
end

local function bankNotifyCitizen(citizenid, title, message)
    local target = QBCore.Functions.GetPlayerByCitizenId(citizenid)
    if target and target.PlayerData and target.PlayerData.source then
        local tSrc = target.PlayerData.source
        SendPhoneNotification(tSrc, title, message, 'Banco', 'building-bank', nil, 5500)
        TriggerClientEvent('dp-phone:client:bankRefresh', tSrc, {})
    end
end

local function bankAddPersonalMoney(citizenid, amount, reason)
    local amt = math.floor(tonumber(amount) or 0)
    if amt <= 0 then return false end
    local target = QBCore.Functions.GetPlayerByCitizenId(citizenid)
    local logged = false
    if target then
        target.Functions.AddMoney('bank', amt, reason or 'bank-transfer')
        if GetResourceState('DP-Banking') == 'started' and target.PlayerData and target.PlayerData.source then
            local ok, res = pcall(function()
                return exports['DP-Banking']:CreateBankStatement(target.PlayerData.source, 'Personal', amt, reason or 'Transferencia recibida', 'deposit', 'player')
            end)
            logged = ok and res == true
        end
    else
        local row = MySQL.single.await('SELECT money FROM players WHERE citizenid = ? LIMIT 1', { citizenid })
        if not row or not row.money then return false end
        local ok, m = pcall(json.decode, row.money)
        if not ok or type(m) ~= 'table' then return false end
        m.bank = (tonumber(m.bank) or 0) + amt
        MySQL.update.await('UPDATE players SET money = ? WHERE citizenid = ?', { json.encode(m), citizenid })
    end
    if not logged then
        MySQL.insert.await('INSERT INTO bank_statements (citizenid, account_name, amount, reason, statement_type) VALUES (?, ?, ?, ?, ?)', {
            citizenid, 'Personal', amt, reason or 'Transferencia recibida', 'deposit'
        })
    end
    return true
end

local function bankRemovePersonalMoney(Player, amount, reason)
    local amt = math.floor(tonumber(amount) or 0)
    if amt <= 0 then return false, 'Importe inválido.' end
    local bal = tonumber(Player.PlayerData.money and Player.PlayerData.money.bank) or 0
    if bal < amt then
        return false, 'Saldo insuficiente en tu cuenta personal.'
    end
    Player.Functions.RemoveMoney('bank', amt, reason or 'bank-transfer')
    local cid = Player.PlayerData.citizenid
    local logged = false
    if GetResourceState('DP-Banking') == 'started' and Player.PlayerData and Player.PlayerData.source then
        local ok, res = pcall(function()
            return exports['DP-Banking']:CreateBankStatement(Player.PlayerData.source, 'Personal', amt, reason or 'Transferencia enviada', 'withdraw', 'player')
        end)
        logged = ok and res == true
    end
    if not logged then
        MySQL.insert.await('INSERT INTO bank_statements (citizenid, account_name, amount, reason, statement_type) VALUES (?, ?, ?, ?, ?)', {
            cid, 'Personal', amt, reason or 'Transferencia enviada', 'withdraw'
        })
    end
    return true
end

local function bankGetPlayerAccounts(Player)
    local cid = Player.PlayerData.citizenid
    local job = Player.PlayerData.job or {}
    local gang = Player.PlayerData.gang or {}
    local personalIban = bankFormatAccountNumber(Player.PlayerData.charinfo and Player.PlayerData.charinfo.account or ('LS42-' .. cid))
    local list = {
        {
            id = 'Personal',
            accountName = 'Personal',
            label = 'Cuenta Personal',
            accountType = 'personal',
            iban = personalIban,
            balance = tonumber(Player.PlayerData.money and Player.PlayerData.money.bank) or 0,
            ownerName = bankGetPlayerDisplayName(Player)
        }
    }

    local isJobMaxRank = false
    if job and job.name and QBCore.Shared.Jobs and QBCore.Shared.Jobs[job.name] and type(QBCore.Shared.Jobs[job.name].grades) == 'table' then
        local maxG = -1
        for gk in pairs(QBCore.Shared.Jobs[job.name].grades) do
            local n = tonumber(gk)
            if n and n > maxG then maxG = n end
        end
        local curG = tonumber(job.grade and job.grade.level) or 0
        isJobMaxRank = (maxG >= 0 and curG >= maxG) or (maxG < 0 and job.isboss == true)
    else
        isJobMaxRank = job and job.isboss == true
    end

    local isGangMaxRank = false
    if gang and gang.name and QBCore.Shared.Gangs and QBCore.Shared.Gangs[gang.name] and type(QBCore.Shared.Gangs[gang.name].grades) == 'table' then
        local maxG = -1
        for gk in pairs(QBCore.Shared.Gangs[gang.name].grades) do
            local n = tonumber(gk)
            if n and n > maxG then maxG = n end
        end
        local curG = tonumber(gang.grade and gang.grade.level) or 0
        isGangMaxRank = (maxG >= 0 and curG >= maxG) or (maxG < 0 and gang.isboss == true)
    else
        isGangMaxRank = gang and gang.isboss == true
    end

    local rows = MySQL.query.await('SELECT id, citizenid, account_name, account_balance, account_type, users FROM bank_accounts') or {}
    local seen = { Personal = true }
    for _, r in ipairs(rows) do
        local name = r.account_name
        if name and not seen[name] then
            local canAccess = false
            local aType = tostring(r.account_type or 'shared'):lower()
            if r.citizenid == cid then
                canAccess = true
            elseif r.users and tostring(r.users):find(cid, 1, true) then
                canAccess = true
            elseif aType == 'job' and name == job.name and isJobMaxRank then
                canAccess = true
            elseif aType == 'gang' and name == gang.name and isGangMaxRank then
                canAccess = true
            end
            if canAccess then
                seen[name] = true
                local label = name
                if aType == 'job' then
                    label = ('Empresa · %s'):format(job.label or name)
                elseif aType == 'gang' then
                    label = ('Banda · %s'):format(gang.label or name)
                elseif aType == 'shared' then
                    label = ('Compartida · %s'):format(name)
                end
                list[#list + 1] = {
                    id = name,
                    accountName = name,
                    label = label,
                    accountType = aType,
                    iban = ('DP-%04d-%s'):format(tonumber(r.id) or 0, tostring(name):upper():sub(1, 8)),
                    balance = tonumber(r.account_balance) or 0,
                    ownerName = label
                }
            end
        end
    end
    return list
end

local function bankResolveCitizenBySim(simNumber)
    local sim = tostring(simNumber or ''):gsub('%s+', '')
    if sim == '' then return nil end
    local simRow = MySQL.single.await('SELECT imei FROM dp_phone_sim WHERE sim_number = ? LIMIT 1', { sim })
    if not simRow or not simRow.imei then return nil end
    -- Buscar dueño conectado por IMEI primero
    local onlineSrc = getPlayerSrcByImei(simRow.imei)
    if onlineSrc then
        local P = QBCore.Functions.GetPlayer(onlineSrc)
        if P and P.PlayerData then
            return P.PlayerData.citizenid
        end
    end
    -- Fallback: buscar en players por charinfo.phone
    local pRow = MySQL.single.await('SELECT citizenid FROM players WHERE charinfo LIKE ? LIMIT 1', { '%"' .. sim .. '"%' })
    return pRow and pRow.citizenid or nil
end

local function bankLoadBootstrap(src, imei)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return { ok = false, message = 'Jugador no cargado.' }
    end
    local cid = Player.PlayerData.citizenid
    local accounts = bankGetPlayerAccounts(Player)

    -- Movimientos por cuenta desde bank_statements
    local statementsByAcc = {}
    for _, acc in ipairs(accounts) do
        local stRows
        if acc.accountName == 'Personal' then
            stRows = MySQL.query.await([[
                SELECT id, account_name, amount, reason, statement_type,
                       DATE_FORMAT(date, '%d/%m/%Y') AS date_short,
                       DATE_FORMAT(date, '%d/%m/%Y %H:%i') AS date_full
                FROM bank_statements
                WHERE citizenid = ? AND (account_name = 'Personal' OR account_name = 'checking')
                ORDER BY id DESC LIMIT 60
            ]], { cid }) or {}
        else
            stRows = MySQL.query.await([[
                SELECT id, account_name, amount, reason, statement_type,
                       DATE_FORMAT(date, '%d/%m/%Y') AS date_short,
                       DATE_FORMAT(date, '%d/%m/%Y %H:%i') AS date_full
                FROM bank_statements
                WHERE account_name = ?
                ORDER BY id DESC LIMIT 60
            ]], { acc.accountName }) or {}
        end
        statementsByAcc[acc.accountName] = stRows
    end

    -- Contactos del móvil para transferencias / solicitudes
    local simNumber = mailGetSimForImei(imei)
    local contacts = {}
    if simNumber then
        contacts = MySQL.query.await([[
            SELECT id, name, number, avatar_url
            FROM dp_phone_contacts
            WHERE sim_number = ?
            ORDER BY name ASC
        ]], { simNumber }) or {}
    end

    -- Solicitudes de dinero pendientes
    local requests = MySQL.query.await([[
        SELECT id, requester_cid, requester_name, target_cid, target_name, amount, reason, status,
               DATE_FORMAT(created_at, '%d/%m %H:%i') AS created_label
        FROM dp_phone_bank_requests
        WHERE requester_cid = ? OR target_cid = ?
        ORDER BY id DESC LIMIT 40
    ]], { cid, cid }) or {}

    -- Facturas
    local invoices = MySQL.query.await([[
        SELECT id, issuer, title, amount, status, postpone_count,
               DATE_FORMAT(due_date, '%d/%m/%Y') AS due_label,
               DATE_FORMAT(created_at, '%d/%m/%Y') AS created_label
        FROM dp_phone_bank_invoices
        WHERE citizenid = ?
        ORDER BY FIELD(status, 'pending', 'postponed', 'paid'), id DESC
        LIMIT 50
    ]], { cid }) or {}

    -- Préstamos / Pagos a plazos
    local loans = MySQL.query.await([[
        SELECT id, title, principal, total_amount, installment_amount, total_installments,
               paid_installments, interest_rate, status,
               DATE_FORMAT(next_due_date, '%d/%m/%Y') AS next_due_label
        FROM dp_phone_bank_loans
        WHERE citizenid = ?
        ORDER BY FIELD(status, 'active', 'paid'), id DESC
        LIMIT 25
    ]], { cid }) or {}

    return {
        ok = true,
        citizenid = cid,
        playerName = bankGetPlayerDisplayName(Player),
        mobileTransferLimit = BANK_MOBILE_TRANSFER_LIMIT,
        cardless = bankGetCardlessStatus(cid),
        accounts = accounts,
        statements = statementsByAcc,
        contacts = contacts,
        requests = requests,
        invoices = invoices,
        loans = loans
    }
end

MySQL.ready(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_bank_requests` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `requester_cid` varchar(64) NOT NULL,
            `requester_name` varchar(80) NOT NULL,
            `target_cid` varchar(64) NOT NULL,
            `target_name` varchar(80) NOT NULL,
            `target_sim` varchar(24) DEFAULT NULL,
            `amount` int(11) NOT NULL,
            `reason` varchar(140) DEFAULT '',
            `status` varchar(16) NOT NULL DEFAULT 'pending',
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_bank_req_target` (`target_cid`, `status`),
            KEY `idx_bank_req_requester` (`requester_cid`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_bank_invoices` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `citizenid` varchar(64) NOT NULL,
            `issuer` varchar(80) NOT NULL,
            `title` varchar(140) NOT NULL,
            `amount` int(11) NOT NULL,
            `due_date` datetime NOT NULL,
            `status` varchar(16) NOT NULL DEFAULT 'pending',
            `postpone_count` int(11) NOT NULL DEFAULT 0,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_bank_inv_cid` (`citizenid`, `status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_bank_loans` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `citizenid` varchar(64) NOT NULL,
            `title` varchar(120) NOT NULL,
            `principal` int(11) NOT NULL,
            `total_amount` int(11) NOT NULL,
            `installment_amount` int(11) NOT NULL,
            `total_installments` int(11) NOT NULL,
            `paid_installments` int(11) NOT NULL DEFAULT 0,
            `interest_rate` int(11) NOT NULL DEFAULT 8,
            `next_due_date` datetime NOT NULL,
            `status` varchar(16) NOT NULL DEFAULT 'active',
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_bank_loan_cid` (`citizenid`, `status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_bank_chat_payments` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `payment_uid` varchar(64) NOT NULL UNIQUE,
            `is_group` tinyint(1) NOT NULL DEFAULT 0,
            `chat_key` varchar(64) NOT NULL,
            `creator_cid` varchar(64) NOT NULL,
            `creator_name` varchar(80) NOT NULL,
            `creator_sim` varchar(24) DEFAULT NULL,
            `target_sim` varchar(24) DEFAULT NULL,
            `mode` varchar(16) NOT NULL DEFAULT 'request',
            `amount` int(11) NOT NULL,
            `reason` varchar(140) DEFAULT '',
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_chat_pay_uid` (`payment_uid`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_bank_chat_payers` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `payment_uid` varchar(64) NOT NULL,
            `payer_cid` varchar(64) NOT NULL,
            `payer_name` varchar(80) NOT NULL,
            `decision` varchar(16) NOT NULL DEFAULT 'accepted',
            `paid_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `uniq_chat_payer` (`payment_uid`, `payer_cid`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    if not columnExists('dp_phone_bank_chat_payers', 'decision') then
        MySQL.query.await("ALTER TABLE `dp_phone_bank_chat_payers` ADD COLUMN `decision` varchar(16) NOT NULL DEFAULT 'accepted'")
    end

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_bank_cardless_logs` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `citizenid` varchar(64) NOT NULL,
            `account_name` varchar(64) NOT NULL DEFAULT 'Personal',
            `amount` int(11) NOT NULL,
            `atm_label` varchar(100) NOT NULL DEFAULT 'Cajero Automático',
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_cardless_cid_time` (`citizenid`, `created_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])
end)

local BANK_CARDLESS_WINDOW_SECONDS = 3600 -- 60 minutos
local BANK_CARDLESS_WINDOW_LIMIT = 5000   -- $5.000 por hora sin tarjeta física
local BANK_CARDLESS_MAX_SINGLE = 2500     -- $2.500 máximo por retiro

function bankGetCardlessStatus(cid)
    local row = MySQL.single.await([[
        SELECT COALESCE(SUM(amount), 0) AS used_amt,
               MIN(UNIX_TIMESTAMP(created_at)) AS oldest_ts
        FROM dp_phone_bank_cardless_logs
        WHERE citizenid = ? AND created_at >= (NOW() - INTERVAL ? SECOND)
    ]], { cid, BANK_CARDLESS_WINDOW_SECONDS }) or {}

    local used = tonumber(row.used_amt) or 0
    local remaining = math.max(0, BANK_CARDLESS_WINDOW_LIMIT - used)
    local nextResetSeconds = 0
    if row.oldest_ts then
        local elapsed = os.time() - (tonumber(row.oldest_ts) or os.time())
        nextResetSeconds = math.max(0, BANK_CARDLESS_WINDOW_SECONDS - elapsed)
    end

    local recent = MySQL.query.await([[
        SELECT id, account_name, amount, atm_label,
               DATE_FORMAT(created_at, '%d/%m %H:%i') AS time_label
        FROM dp_phone_bank_cardless_logs
        WHERE citizenid = ?
        ORDER BY id DESC
        LIMIT 8
    ]], { cid }) or {}

    return {
        windowLimit = BANK_CARDLESS_WINDOW_LIMIT,
        maxSingle = BANK_CARDLESS_MAX_SINGLE,
        windowMinutes = math.floor(BANK_CARDLESS_WINDOW_SECONDS / 60),
        usedInWindow = used,
        remainingInWindow = remaining,
        nextResetSeconds = nextResetSeconds,
        recent = recent
    }
end

lib.callback.register('dp-phone:server:bankCardlessWithdraw', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return { ok = false, message = 'Jugador no cargado.' }
    end
    local cid = Player.PlayerData.citizenid
    local imei = mailResolveImei(src, data)
    local amount = math.floor(tonumber(data and data.amount) or 0)
    local fromAccount = tostring((data and data.fromAccount) or 'Personal')
    local atmLabel = tostring((data and data.atmLabel) or 'Cajero Automático'):sub(1, 100)

    if amount <= 0 then
        return { ok = false, message = 'Introduce un importe válido.' }
    end
    if amount > BANK_CARDLESS_MAX_SINGLE then
        return {
            ok = false,
            message = ('El máximo por retiro sin tarjeta es de $%d.'):format(BANK_CARDLESS_MAX_SINGLE)
        }
    end

    local status = bankGetCardlessStatus(cid)
    if amount > status.remainingInWindow then
        local mins = math.max(1, math.ceil((status.nextResetSeconds or 60) / 60))
        return {
            ok = false,
            message = ('Límite horario alcanzado. Te quedan $%d disponibles (se libera cupo en ~%d min).'):format(status.remainingInWindow, mins)
        }
    end

    local accounts = bankGetPlayerAccounts(Player)
    local sourceAcc = nil
    for _, a in ipairs(accounts) do
        if a.accountName == fromAccount then
            sourceAcc = a
            break
        end
    end
    if not sourceAcc then
        return { ok = false, message = 'No tienes acceso a la cuenta seleccionada.' }
    end
    if sourceAcc.balance < amount then
        return { ok = false, message = 'Saldo insuficiente en la cuenta seleccionada.' }
    end

    local reason = ('Retiro sin tarjeta · %s'):format(atmLabel)
    if fromAccount == 'Personal' then
        local ok, err = bankRemovePersonalMoney(Player, amount, reason)
        if not ok then
            return { ok = false, message = err or 'No se pudo retirar el saldo.' }
        end
    else
        local ok = exports['DP-Banking']:RemoveMoney(fromAccount, amount, reason)
        if not ok then
            return { ok = false, message = 'No se pudo retirar de la cuenta seleccionada.' }
        end
    end

    Player.Functions.AddMoney('cash', amount, 'Retiro móvil sin tarjeta en cajero')

    MySQL.insert.await([[
        INSERT INTO dp_phone_bank_cardless_logs (citizenid, account_name, amount, atm_label)
        VALUES (?, ?, ?, ?)
    ]], { cid, fromAccount, amount, atmLabel })

    local payload = bankLoadBootstrap(src, imei)
    payload.toast = ('Has retirado $%d en efectivo sin tarjeta.'):format(amount)
    return payload
end)

lib.callback.register('dp-phone:server:bankBootstrap', function(src, data)
    local imei = mailResolveImei(src, data)
    return bankLoadBootstrap(src, imei)
end)

lib.callback.register('dp-phone:server:bankGetMyAccountsForChat', function(src)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return { ok = false, accounts = {} }
    end
    return { ok = true, accounts = bankGetPlayerAccounts(Player) }
end)

lib.callback.register('dp-phone:server:bankTransfer', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local imei = mailResolveImei(src, data)
    local amount = math.floor(tonumber(data and data.amount) or 0)
    if amount <= 0 then
        return { ok = false, message = 'Introduce un importe válido.' }
    end
    if amount > BANK_MOBILE_TRANSFER_LIMIT then
        return {
            ok = false,
            message = ('El límite por transferencia móvil es de $%d. Para importes mayores acude al banco físico.'):format(BANK_MOBILE_TRANSFER_LIMIT)
        }
    end

    local fromAccount = tostring((data and data.fromAccount) or 'Personal')
    local accounts = bankGetPlayerAccounts(Player)
    local sourceAcc = nil
    for _, a in ipairs(accounts) do
        if a.accountName == fromAccount then
            sourceAcc = a
            break
        end
    end
    if not sourceAcc then
        return { ok = false, message = 'No tienes acceso a la cuenta seleccionada.' }
    end
    if sourceAcc.balance < amount then
        return { ok = false, message = 'Saldo insuficiente en la cuenta seleccionada.' }
    end

    local targetRaw = tostring((data and data.target) or ''):gsub('^%s+', ''):gsub('%s+$', '')
    local reason = tostring((data and data.reason) or 'Transferencia móvil'):sub(1, 120)
    if targetRaw == '' then
        return { ok = false, message = 'Indica un número de cuenta, contacto o CitizenID.' }
    end

    -- Resolver destino: 1) cuenta compartida/job/gang en bank_accounts, 2) contacto SIM, 3) citizenid/iban
    local targetAccRow = MySQL.single.await('SELECT account_name FROM bank_accounts WHERE account_name = ? LIMIT 1', { targetRaw })
    local targetCid = nil
    if not targetAccRow then
        targetCid = bankResolveCitizenBySim(targetRaw)
        if not targetCid then
            local pRow = MySQL.single.await('SELECT citizenid FROM players WHERE citizenid = ? OR charinfo LIKE ? LIMIT 1', {
                targetRaw, '%"account":"' .. targetRaw .. '"%'
            })
            targetCid = pRow and pRow.citizenid or nil
        end
    end

    if not targetAccRow and not targetCid then
        return { ok = false, message = 'No se encontró ninguna cuenta o contacto con ese destino.' }
    end
    if targetCid == Player.PlayerData.citizenid and fromAccount == 'Personal' then
        return { ok = false, message = 'No puedes transferirte dinero a tu misma cuenta.' }
    end

    -- Debitar origen
    if fromAccount == 'Personal' then
        local ok, err = bankRemovePersonalMoney(Player, amount, reason)
        if not ok then return { ok = false, message = err } end
    else
        local ok = exports['DP-Banking']:RemoveMoney(fromAccount, amount, reason)
        if not ok then return { ok = false, message = 'No se pudo retirar de la cuenta seleccionada.' } end
    end

    -- Acreditar destino
    if targetAccRow then
        exports['DP-Banking']:AddMoney(targetAccRow.account_name, amount, ('Transferencia de %s: %s'):format(bankGetPlayerDisplayName(Player), reason))
    else
        bankAddPersonalMoney(targetCid, amount, ('Transferencia de %s: %s'):format(bankGetPlayerDisplayName(Player), reason))
        bankNotifyCitizen(targetCid, 'Ingreso Recibido', ('Has recibido $%d de %s (%s)'):format(amount, bankGetPlayerDisplayName(Player), reason))
    end

    local payload = bankLoadBootstrap(src, imei)
    payload.toast = ('Transferencia de $%d enviada correctamente.'):format(amount)
    return payload
end)

lib.callback.register('dp-phone:server:bankRequestMoney', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local imei = mailResolveImei(src, data)
    local amount = math.floor(tonumber(data and data.amount) or 0)
    if amount <= 0 or amount > BANK_MOBILE_TRANSFER_LIMIT then
        return { ok = false, message = ('El importe debe estar entre $1 y $%d.'):format(BANK_MOBILE_TRANSFER_LIMIT) }
    end
    local targetSim = tostring((data and data.targetSim) or ''):gsub('%s+', '')
    local targetCid = bankResolveCitizenBySim(targetSim)
    if not targetCid then
        return { ok = false, message = 'No se encontró el titular bancario de ese contacto.' }
    end
    if targetCid == Player.PlayerData.citizenid then
        return { ok = false, message = 'No puedes solicitarte dinero a ti mismo.' }
    end
    local reason = tostring((data and data.reason) or 'Solicitud de pago'):sub(1, 120)
    local reqName = bankGetPlayerDisplayName(Player)
    local targetName = bankGetOfflineName(targetCid)

    MySQL.insert.await([[
        INSERT INTO dp_phone_bank_requests (requester_cid, requester_name, target_cid, target_name, target_sim, amount, reason, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
    ]], { Player.PlayerData.citizenid, reqName, targetCid, targetName, targetSim, amount, reason })

    bankNotifyCitizen(targetCid, 'Solicitud de dinero', ('%s te solicita $%d (%s)'):format(reqName, amount, reason))
    local payload = bankLoadBootstrap(src, imei)
    payload.toast = ('Solicitud de $%d enviada a %s.'):format(amount, targetName)
    return payload
end)

lib.callback.register('dp-phone:server:bankRespondRequest', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local imei = mailResolveImei(src, data)
    local reqId = tonumber(data and data.requestId)
    local accept = data and data.accept == true
    local req = MySQL.single.await('SELECT * FROM dp_phone_bank_requests WHERE id = ? AND target_cid = ? AND status = "pending" LIMIT 1', {
        reqId, Player.PlayerData.citizenid
    })
    if not req then
        return { ok = false, message = 'Solicitud no encontrada o ya gestionada.' }
    end

    if accept then
        local ok, err = bankRemovePersonalMoney(Player, req.amount, ('Pago solicitado por %s: %s'):format(req.requester_name, req.reason))
        if not ok then return { ok = false, message = err } end
        bankAddPersonalMoney(req.requester_cid, req.amount, ('Cobro de %s: %s'):format(bankGetPlayerDisplayName(Player), req.reason))
        MySQL.update.await('UPDATE dp_phone_bank_requests SET status = "paid" WHERE id = ?', { req.id })
        bankNotifyCitizen(req.requester_cid, 'Ingreso Recibido', ('%s ha pagado tu solicitud de $%d'):format(bankGetPlayerDisplayName(Player), req.amount))
    else
        MySQL.update.await('UPDATE dp_phone_bank_requests SET status = "declined" WHERE id = ?', { req.id })
    end

    local payload = bankLoadBootstrap(src, imei)
    payload.toast = accept and ('Has pagado $%d a %s.'):format(req.amount, req.requester_name) or 'Solicitud rechazada.'
    return payload
end)

lib.callback.register('dp-phone:server:bankPayInvoice', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local imei = mailResolveImei(src, data)
    local invId = tonumber(data and data.invoiceId)
    local inv = MySQL.single.await('SELECT * FROM dp_phone_bank_invoices WHERE id = ? AND citizenid = ? AND status != "paid" LIMIT 1', {
        invId, Player.PlayerData.citizenid
    })
    if not inv then
        return { ok = false, message = 'Factura no encontrada o ya pagada.' }
    end
    local ok, err = bankRemovePersonalMoney(Player, inv.amount, ('Factura: %s (%s)'):format(inv.title, inv.issuer))
    if not ok then return { ok = false, message = err } end
    MySQL.update.await('UPDATE dp_phone_bank_invoices SET status = "paid" WHERE id = ?', { inv.id })

    local payload = bankLoadBootstrap(src, imei)
    payload.toast = ('Factura "%s" ($%d) pagada.'):format(inv.title, inv.amount)
    return payload
end)

lib.callback.register('dp-phone:server:bankPostponeInvoice', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local imei = mailResolveImei(src, data)
    local invId = tonumber(data and data.invoiceId)
    local inv = MySQL.single.await('SELECT * FROM dp_phone_bank_invoices WHERE id = ? AND citizenid = ? AND status != "paid" LIMIT 1', {
        invId, Player.PlayerData.citizenid
    })
    if not inv then
        return { ok = false, message = 'Factura no encontrada.' }
    end
    if (tonumber(inv.postpone_count) or 0) >= 2 then
        return { ok = false, message = 'Esta factura ya alcanzó el máximo de 2 aplazamientos.' }
    end
    MySQL.update.await([[
        UPDATE dp_phone_bank_invoices
        SET status = 'postponed', postpone_count = postpone_count + 1, due_date = DATE_ADD(due_date, INTERVAL 3 DAY)
        WHERE id = ?
    ]], { inv.id })

    local payload = bankLoadBootstrap(src, imei)
    payload.toast = 'Factura pospuesta +3 días.'
    return payload
end)

lib.callback.register('dp-phone:server:bankCreateLoan', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local imei = mailResolveImei(src, data)
    local cid = Player.PlayerData.citizenid
    local activeCount = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_bank_loans WHERE citizenid = ? AND status = "active"', { cid }) or 0
    if activeCount >= 2 then
        return { ok = false, message = 'Ya tienes el máximo de 2 préstamos activos simultáneos.' }
    end
    local principal = math.floor(tonumber(data and data.amount) or 0)
    local installments = math.floor(tonumber(data and data.installments) or 4)
    if principal < 1000 or principal > 50000 then
        return { ok = false, message = 'El préstamo debe ser entre $1.000 y $50.000.' }
    end
    if installments < 2 or installments > 12 then
        installments = 4
    end
    local interestRate = 8
    local totalAmount = math.ceil(principal * (1 + interestRate / 100))
    local installmentAmount = math.ceil(totalAmount / installments)
    local title = tostring((data and data.title) or ('Préstamo Fleeca $' .. principal)):sub(1, 100)

    MySQL.insert.await([[
        INSERT INTO dp_phone_bank_loans (citizenid, title, principal, total_amount, installment_amount, total_installments, paid_installments, interest_rate, next_due_date, status)
        VALUES (?, ?, ?, ?, ?, ?, 0, ?, DATE_ADD(NOW(), INTERVAL 3 DAY), 'active')
    ]], { cid, title, principal, totalAmount, installmentAmount, installments, interestRate })

    bankAddPersonalMoney(cid, principal, ('Desembolso préstamo: %s'):format(title))
    bankNotifyCitizen(cid, 'Préstamo Aprobado', ('Has recibido $%d en tu cuenta personal (%d cuotas de $%d)'):format(principal, installments, installmentAmount))

    local payload = bankLoadBootstrap(src, imei)
    payload.toast = ('Préstamo de $%d aprobado y depositado.'):format(principal)
    return payload
end)

lib.callback.register('dp-phone:server:bankPayLoanInstallment', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local imei = mailResolveImei(src, data)
    local loanId = tonumber(data and data.loanId)
    local payAll = data and data.payAll == true
    local loan = MySQL.single.await('SELECT * FROM dp_phone_bank_loans WHERE id = ? AND citizenid = ? AND status = "active" LIMIT 1', {
        loanId, Player.PlayerData.citizenid
    })
    if not loan then
        return { ok = false, message = 'Préstamo no encontrado o ya liquidado.' }
    end
    local remainingCuotas = math.max(0, (tonumber(loan.total_installments) or 1) - (tonumber(loan.paid_installments) or 0))
    if remainingCuotas <= 0 then
        MySQL.update.await('UPDATE dp_phone_bank_loans SET status = "paid" WHERE id = ?', { loan.id })
        return bankLoadBootstrap(src, imei)
    end
    local cuotasToPay = payAll and remainingCuotas or 1
    local charge = cuotasToPay * (tonumber(loan.installment_amount) or 0)
    local ok, err = bankRemovePersonalMoney(Player, charge, ('Cuota préstamo: %s (%d/%d)'):format(loan.title, loan.paid_installments + cuotasToPay, loan.total_installments))
    if not ok then return { ok = false, message = err } end

    local newPaid = (tonumber(loan.paid_installments) or 0) + cuotasToPay
    local newStatus = newPaid >= (tonumber(loan.total_installments) or 1) and 'paid' or 'active'
    MySQL.update.await([[
        UPDATE dp_phone_bank_loans
        SET paid_installments = ?, status = ?, next_due_date = DATE_ADD(NOW(), INTERVAL 3 DAY)
        WHERE id = ?
    ]], { newPaid, newStatus, loan.id })

    local payload = bankLoadBootstrap(src, imei)
    payload.toast = newStatus == 'paid' and '¡Préstamo liquidado por completo!' or ('Cuota de $%d pagada.'):format(charge)
    return payload
end)

-- Helper para descontar dinero a un jugador por citizenid (online u offline) cuando aceptan un envío pendiente
local function bankRemovePersonalMoneyByCid(citizenid, amount, reason)
    local amt = math.floor(tonumber(amount) or 0)
    if amt <= 0 then return false, 'Importe inválido.' end
    local target = QBCore.Functions.GetPlayerByCitizenId(citizenid)
    if target then
        return bankRemovePersonalMoney(target, amt, reason)
    end
    local row = MySQL.single.await('SELECT money FROM players WHERE citizenid = ? LIMIT 1', { citizenid })
    if not row or not row.money then return false, 'La cuenta del remitente no existe.' end
    local ok, m = pcall(json.decode, row.money)
    if not ok or type(m) ~= 'table' then return false, 'Error leyendo saldo del remitente.' end
    local bal = tonumber(m.bank) or 0
    if bal < amt then return false, 'El remitente ya no tiene saldo suficiente.' end
    m.bank = bal - amt
    MySQL.update.await('UPDATE players SET money = ? WHERE citizenid = ?', { json.encode(m), citizenid })
    MySQL.insert.await('INSERT INTO bank_statements (citizenid, account_name, amount, reason, statement_type) VALUES (?, ?, ?, ?, ?)', {
        citizenid, 'Personal', amt, reason or 'Envío chat aceptado', 'withdraw'
    })
    return true
end

-- Pagos / Solicitudes de dinero dentro de Mensajes (1-a-1 y Grupos)
-- Tanto ENVIAR como SOLICITAR quedan pendientes hasta que el destinatario pulse Aceptar o Rechazar
lib.callback.register('dp-phone:server:bankChatMoneyAction', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local isGroup = data and data.isGroup == true
    local mode = tostring((data and data.mode) or 'request'):lower()
    local amount = math.floor(tonumber(data and data.amount) or 0)
    if amount <= 0 or amount > BANK_CHAT_TRANSFER_LIMIT then
        return { ok = false, message = ('El importe debe estar entre $1 y $%d.'):format(BANK_CHAT_TRANSFER_LIMIT) }
    end
    if isGroup and mode == 'send' then
        return { ok = false, message = 'En grupos no está permitido enviar dinero directamente; solo solicitar.' }
    end

    local cid = Player.PlayerData.citizenid
    local creatorName = bankGetPlayerDisplayName(Player)
    local imei = mailResolveImei(src, data)
    local creatorSim = mailGetSimForImei(imei) or ''
    local targetSim = tostring((data and data.targetSim) or '')
    local chatKey = tostring((data and data.chatKey) or targetSim)
    local reason = tostring((data and data.reason) or (mode == 'send' and 'Envío por chat' or 'Solicitud por chat')):sub(1, 120)
    local paymentUid = ('pay_%d_%d'):format(os.time(), math.random(10000, 99999))

    if mode == 'send' then
        -- Comprobar saldo disponible, pero NO cobrar todavía hasta que el destinatario pulse Aceptar
        local bal = tonumber(Player.PlayerData.money and Player.PlayerData.money.bank) or 0
        if bal < amount then
            return { ok = false, message = 'Saldo insuficiente en tu cuenta personal.' }
        end
        local targetCid = bankResolveCitizenBySim(targetSim)
        if targetCid and targetCid == cid then
            return { ok = false, message = 'No puedes enviarte dinero a ti mismo.' }
        end
        -- Modo pruebas: si targetCid es nil (contacto ficticio/NPC), permitimos crear el envío igualmente
        if targetCid then
            bankNotifyCitizen(targetCid, 'Envío Pendiente', ('%s quiere enviarte $%d en Mensajes. Acepta o rechaza.'):format(creatorName, amount))
        end
    end

    MySQL.insert.await([[
        INSERT INTO dp_phone_bank_chat_payments (payment_uid, is_group, chat_key, creator_cid, creator_name, creator_sim, target_sim, mode, amount, reason)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ]], { paymentUid, isGroup and 1 or 0, chatKey, cid, creatorName, creatorSim, targetSim, mode, amount, reason })

    return {
        ok = true,
        paymentUid = paymentUid,
        mode = mode,
        amount = amount,
        isGroup = isGroup
    }
end)

lib.callback.register('dp-phone:server:bankChatPayRequest', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no cargado.' } end
    local cid = Player.PlayerData.citizenid
    local uid = tostring((data and data.paymentUid) or '')
    local decision = tostring((data and data.decision) or 'accept'):lower()
    if decision ~= 'reject' then decision = 'accept' end
    if uid == '' then return { ok = false, message = 'Operación inválida.' } end

    local pay = MySQL.single.await('SELECT * FROM dp_phone_bank_chat_payments WHERE payment_uid = ? LIMIT 1', { uid })
    if not pay then
        return { ok = false, message = 'Esta operación de pago no existe.' }
    end
    if pay.creator_cid == cid then
        return { ok = false, message = 'No puedes aceptar ni rechazar tu propia operación.' }
    end

    -- 1 única respuesta por persona (en 1-a-1 y en grupos)
    local already = MySQL.single.await('SELECT id, decision FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND payer_cid = ? LIMIT 1', { uid, cid })
    if already then
        return {
            ok = false,
            alreadyPaid = already.decision ~= 'rejected',
            alreadyRejected = already.decision == 'rejected',
            message = already.decision == 'rejected' and 'Ya rechazaste esta operación.' or 'Ya aceptaste esta operación.'
        }
    end

    -- En 1-a-1 solo puede responderse una vez
    if not dbBool(pay.is_group) then
        local existing = MySQL.single.await('SELECT decision FROM dp_phone_bank_chat_payers WHERE payment_uid = ? LIMIT 1', { uid })
        if existing then
            return {
                ok = false,
                alreadyPaid = existing.decision ~= 'rejected',
                alreadyRejected = existing.decision == 'rejected',
                message = existing.decision == 'rejected' and 'Esta operación ya fue rechazada.' or 'Esta operación ya fue aceptada.'
            }
        end
    end

    local actorName = bankGetPlayerDisplayName(Player)

    if decision == 'reject' then
        MySQL.insert.await('INSERT INTO dp_phone_bank_chat_payers (payment_uid, payer_cid, payer_name, decision) VALUES (?, ?, ?, ?)', {
            uid, cid, actorName, 'rejected'
        })
        local label = pay.mode == 'send' and 'envío' or 'solicitud'
        bankNotifyCitizen(pay.creator_cid, 'Operación Rechazada', ('%s ha rechazado tu %s de $%d en Mensajes'):format(actorName, label, pay.amount))
        local paidCount = MySQL.scalar.await("SELECT COUNT(*) FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND decision = 'accepted'", { uid }) or 0
        local rejectedCount = MySQL.scalar.await("SELECT COUNT(*) FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND decision = 'rejected'", { uid }) or 1
        local creatorP = QBCore.Functions.GetPlayerByCitizenId(pay.creator_cid)
        if creatorP and creatorP.PlayerData and creatorP.PlayerData.source then
            TriggerClientEvent('dp-phone:client:bankChatPayUpdate', creatorP.PlayerData.source, {
                paymentUid = uid,
                paidCount = paidCount,
                rejectedCount = rejectedCount
            })
        end
        return {
            ok = true,
            paymentUid = uid,
            decision = 'rejected',
            paidByMe = false,
            rejectedByMe = true,
            paidCount = paidCount,
            rejectedCount = rejectedCount
        }
    end

    -- ACEPTAR: ahora sí se mueve el dinero
    if pay.mode == 'send' then
        -- Descontar al remitente (creator_cid) y abonar al receptor (Player)
        local ok, err = bankRemovePersonalMoneyByCid(pay.creator_cid, pay.amount, ('Envío chat aceptado por %s'):format(actorName))
        if not ok then return { ok = false, message = err } end
        bankAddPersonalMoney(cid, pay.amount, ('Envío chat recibido de %s'):format(pay.creator_name))
        bankNotifyCitizen(pay.creator_cid, 'Envío Aceptado', ('%s ha aceptado tu envío de $%d en Mensajes'):format(actorName, pay.amount))
    else
        -- Solicitud: descontar al que acepta (Player) y abonar al solicitante (creator_cid)
        local ok, err = bankRemovePersonalMoney(Player, pay.amount, ('Pago chat a %s'):format(pay.creator_name))
        if not ok then return { ok = false, message = err } end
        bankAddPersonalMoney(pay.creator_cid, pay.amount, ('Cobro chat de %s'):format(actorName))
        bankNotifyCitizen(pay.creator_cid, 'Ingreso Recibido', ('%s ha aceptado y pagado tu solicitud de $%d en Mensajes'):format(actorName, pay.amount))
    end

    MySQL.insert.await('INSERT INTO dp_phone_bank_chat_payers (payment_uid, payer_cid, payer_name, decision) VALUES (?, ?, ?, ?)', {
        uid, cid, actorName, 'accepted'
    })

    local paidCount = MySQL.scalar.await("SELECT COUNT(*) FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND decision = 'accepted'", { uid }) or 1
    local rejectedCount = MySQL.scalar.await("SELECT COUNT(*) FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND decision = 'rejected'", { uid }) or 0
    local creatorP = QBCore.Functions.GetPlayerByCitizenId(pay.creator_cid)
    if creatorP and creatorP.PlayerData and creatorP.PlayerData.source then
        TriggerClientEvent('dp-phone:client:bankChatPayUpdate', creatorP.PlayerData.source, {
            paymentUid = uid,
            paidCount = paidCount,
            rejectedCount = rejectedCount
        })
    end
    return {
        ok = true,
        paymentUid = uid,
        decision = 'accepted',
        paidByMe = true,
        rejectedByMe = false,
        paidCount = paidCount,
        rejectedCount = rejectedCount
    }
end)

lib.callback.register('dp-phone:server:bankChatPaymentsStatus', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, statuses = {} } end
    local cid = Player.PlayerData.citizenid
    local uids = type(data and data.uids) == 'table' and data.uids or {}
    local statuses = {}
    for _, uid in ipairs(uids) do
        local u = tostring(uid or '')
        if u ~= '' then
            local paidCount = MySQL.scalar.await("SELECT COUNT(*) FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND decision = 'accepted'", { u }) or 0
            local rejectedCount = MySQL.scalar.await("SELECT COUNT(*) FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND decision = 'rejected'", { u }) or 0
            local myRow = MySQL.single.await('SELECT decision FROM dp_phone_bank_chat_payers WHERE payment_uid = ? AND payer_cid = ? LIMIT 1', { u, cid })
            statuses[u] = {
                paidCount = paidCount,
                rejectedCount = rejectedCount,
                paidByMe = myRow ~= nil and myRow.decision == 'accepted',
                rejectedByMe = myRow ~= nil and myRow.decision == 'rejected',
            }
        end
    end
    return { ok = true, statuses = statuses }
end)

-- Comando de prueba para generar una factura y probar Pagar/Posponer en la app Banco
RegisterCommand('testinvoice', function(src, args)
    if src == 0 then return end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return end
    local amount = math.floor(tonumber(args and args[1]) or 450)
    local title = (args and #args >= 2) and table.concat(args, ' ', 2) or 'Factura de Taller Mecánico'
    MySQL.insert.await([[
        INSERT INTO dp_phone_bank_invoices (citizenid, issuer, title, amount, due_date, status, postpone_count)
        VALUES (?, 'Benny\'s Original Motorworks', ?, ?, DATE_ADD(NOW(), INTERVAL 3 DAY), 'pending', 0)
    ]], { Player.PlayerData.citizenid, title:sub(1, 120), amount })
    bankNotifyCitizen(Player.PlayerData.citizenid, 'Nueva Factura', ('Tienes una factura pendiente de $%d (%s)'):format(amount, title))
end, false)

-- Comando de ADMIN para cobrar al instante la nómina del trabajo actual y probar notificación móvil + historial
RegisterCommand('testpaycheck', function(src)
    if src == 0 then return end
    if not (QBCore.Functions.HasPermission(src, 'admin') or QBCore.Functions.HasPermission(src, 'god') or IsPlayerAceAllowed(src, 'command')) then
        TriggerClientEvent('QBCore:Notify', src, 'Solo administradores pueden usar /testpaycheck.', 'error')
        return
    end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return end

    local job = Player.PlayerData.job or {}
    local jobName = job.name or 'unemployed'
    local jobData = QBCore.Shared.Jobs and QBCore.Shared.Jobs[jobName]
    local gradeLevel = job.grade and tostring(job.grade.level) or '0'
    local gradeData = jobData and jobData.grades and jobData.grades[gradeLevel]
    local payment = (gradeData and tonumber(gradeData.payment)) or tonumber(job.payment) or 500
    local jobLabel = (jobData and jobData.label) or job.label or jobName

    bankAddPersonalMoney(Player.PlayerData.citizenid, payment, ('Nómina (%s)'):format(jobLabel))
    bankNotifyCitizen(
        Player.PlayerData.citizenid,
        'Ingreso Recibido',
        ('Has recibido $%d de Nómina (%s)'):format(payment, jobLabel)
    )
end, false)

-- Comando de demostración / pruebas integrales para poblar datos reales en un IMEI y SIM concretos
RegisterCommand('dp_seed_demo', function(src, args)
    if src ~= 0 and not (QBCore.Functions.HasPermission(src, 'admin') or QBCore.Functions.HasPermission(src, 'god') or IsPlayerAceAllowed(src, 'command')) then
        return
    end
    local targetImei = tostring((args and args[1]) or 'IMEI-17333YX')
    local targetSim = tostring((args and args[2]) or '108-8626-831')

    -- Resolver citizenid del jugador conectado (si hay alguno con ese IMEI o el primer jugador online)
    local targetCid = nil
    local targetPlayerSrc = findOnlineSrcByImeiFast(targetImei)
    if targetPlayerSrc then
        local P = QBCore.Functions.GetPlayer(targetPlayerSrc)
        targetCid = P and P.PlayerData and P.PlayerData.citizenid or nil
    end
    if not targetCid then
        for _, pSrc in pairs(QBCore.Functions.GetPlayers()) do
            local P = QBCore.Functions.GetPlayer(pSrc)
            if P and P.PlayerData and P.PlayerData.citizenid then
                targetCid = P.PlayerData.citizenid
                targetPlayerSrc = pSrc
                break
            end
        end
    end

    -- 1. Contactos completos con foto, email y dirección
    local demoContacts = {
        { name = 'Elena Morales', number = '555-0190-210', email = 'elena.morales@dpmail.com', address = 'Vinewood Hills 42, Los Santos' },
        { name = 'Marco Rossi', number = '555-0191-320', email = 'marco.rossi@dpmail.com', address = 'Alta Street 14, Apt 8' },
        { name = 'Sofía Delgado', number = '555-0192-430', email = 'sofia.delgado@dpmail.com', address = 'Del Perro Pier 9' },
    }
    for _, c in ipairs(demoContacts) do
        local exists = MySQL.scalar.await('SELECT id FROM dp_phone_contacts WHERE sim_number = ? AND number = ? LIMIT 1', { targetSim, c.number })
        if not exists then
            MySQL.insert.await(
                'INSERT INTO dp_phone_contacts (sim_number, name, number, email, address_text) VALUES (?, ?, ?, ?, ?)',
                { targetSim, c.name, c.number, c.email, c.address }
            )
        end
    end

    -- 2. Mensajes (recibidos de madrugada no leídos, enviados con 1 y 2 checks, tarjeta de contacto, solicitud/envío dinero, IBAN, ubicación)
    local payUidReq = ('pay_demo_req_%d'):format(os.time())
    local payUidSend = ('pay_demo_snd_%d'):format(os.time())
    pcall(function()
        MySQL.insert.await([[
            INSERT INTO dp_phone_bank_chat_payments (payment_uid, is_group, chat_key, creator_cid, creator_name, creator_sim, target_sim, mode, amount, reason)
            VALUES (?, 0, ?, 'DEMO_MARCO', 'Marco Rossi', '555-0191-320', ?, 'request', 450, 'Reparto de cena')
        ]], { payUidReq, '555-0191-320', targetSim })
        MySQL.insert.await([[
            INSERT INTO dp_phone_bank_chat_payments (payment_uid, is_group, chat_key, creator_cid, creator_name, creator_sim, target_sim, mode, amount, reason)
            VALUES (?, 0, ?, 'DEMO_MARCO', 'Marco Rossi', '555-0191-320', ?, 'send', 1200, 'Pago taller pendiente')
        ]], { payUidSend, '555-0191-320', targetSim })
    end)

    local contactToken = ('[[DP_CONTACT|ct_demo_%d|Sof%%C3%%ADa%%20Delgado|555-0192-430||sofia.delgado%%40dpmail.com|Del%%20Perro%%20Pier%%209]]'):format(os.time())
    local demoMsgs = {
        { from = '555-0190-210', to = targetSim, text = 'Oye, te escribo de madrugada: mañana tenemos reunión en el Ayuntamiento a las 10:00.', loc = nil, read = 0, delivered = 1 },
        { from = '555-0190-210', to = targetSim, text = contactToken, loc = nil, read = 0, delivered = 1 },
        { from = targetSim, to = '555-0190-210', text = 'Perfecto Elena, mañana lo revisamos todo.', loc = nil, read = 1, delivered = 1 },
        { from = '555-0191-320', to = targetSim, text = 'Te paso mi cuenta bancaria y los dos pagos para que los aceptes o rechaces 1 por 1:', loc = nil, read = 0, delivered = 1 },
        { from = '555-0191-320', to = targetSim, text = '[[DP_IBAN|Cuenta Personal Marco|US03QBCore1122334455]]', loc = nil, read = 0, delivered = 1 },
        { from = '555-0191-320', to = targetSim, text = ('[[DP_PAY|%s|request|450|0]]'):format(payUidReq), loc = nil, read = 0, delivered = 1 },
        { from = '555-0191-320', to = targetSim, text = ('[[DP_PAY|%s|send|1200|0]]'):format(payUidSend), loc = nil, read = 0, delivered = 1 },
        { from = '555-0192-430', to = targetSim, text = 'Te dejo mi ubicación exacta en Plaza Cubo para quedar luego.', loc = '195.50,-933.70', read = 0, delivered = 1 },
        { from = targetSim, to = '555-0192-430', text = 'Recibido Sofía, salgo en 5 minutos (mensaje pendiente de entrega 1 check).', loc = nil, read = 0, delivered = 0 },
    }
    for _, m in ipairs(demoMsgs) do
        MySQL.insert.await(
            'INSERT INTO dp_phone_messages (sim_number, target_number, message, location, is_read, is_delivered) VALUES (?, ?, ?, ?, ?, ?)',
            { m.from, m.to, m.text, m.loc, m.read, m.delivered }
        )
    end

    -- 3. Historial de llamadas (entrante, saliente, perdida)
    local demoCalls = {
        { caller = '555-0190-210', receiver = targetSim, status = 'missed', duration = 0 },
        { caller = targetSim, receiver = '555-0191-320', status = 'answered', duration = 142 },
        { caller = '555-0192-430', receiver = targetSim, status = 'answered', duration = 68 },
        { caller = targetSim, receiver = '555-0190-210', status = 'answered', duration = 315 },
    }
    for _, cl in ipairs(demoCalls) do
        MySQL.insert.await(
            'INSERT INTO dp_phone_calls (caller, receiver, status, duration) VALUES (?, ?, ?, ?)',
            { cl.caller, cl.receiver, cl.status, cl.duration }
        )
    end

    -- 3b. Buzón de voz de prueba
    MySQL.insert.await([[
        INSERT INTO dp_phone_voicemails (from_number, to_number, sender_name, message_text, duration, is_listened)
        VALUES (?, ?, 'Elena Morales', 'Hola, te llamé para confirmar la reunión de mañana en el Ayuntamiento. Devuélveme la llamada cuando puedas.', 18, 0)
    ]], { '555-0190-210', targetSim })
    MySQL.insert.await([[
        INSERT INTO dp_phone_voicemails (from_number, to_number, sender_name, message_text, duration, is_listened)
        VALUES (?, ?, 'Marco Rossi', 'El coche ya está listo en el taller, pásate cuando quieras a recogerlo.', 11, 1)
    ]], { '555-0191-320', targetSim })

    -- 4. Notas del IMEI
    MySQL.insert.await(
        'INSERT INTO dp_phone_notes (imei, title, content, color, is_pinned) VALUES (?, ?, ?, ?, ?)',
        { targetImei, 'Checklist pruebas DP-Phone', '1. Probar mensajes offline y doble check\n2. Probar tarjetas de contacto y pagos\n3. Revisar Captura en Galería y metadatos', '#ffffff', 1 }
    )
    MySQL.insert.await(
        'INSERT INTO dp_phone_notes (imei, title, content, color, is_pinned) VALUES (?, ?, ?, ?, ?)',
        { targetImei, 'Códigos de acceso taller', 'Puerta trasera: 4829 · Garaje norte operativo.', '#ffffff', 0 }
    )

    -- 5. Clasificaciones de juegos (Víbora)
    local demoRank = {
        { imei = targetImei, user = 'AlessandroV', score = 2480, secs = 1420 },
        { imei = 'IMEI-DEMO-RANK1', user = 'ElenaM_LS', score = 2890, secs = 1980 },
        { imei = 'IMEI-DEMO-RANK2', user = 'MarcoRossi', score = 1920, secs = 1105 },
        { imei = 'IMEI-DEMO-RANK3', user = 'SofiaDelgado', score = 1410, secs = 840 },
    }
    for _, rk in ipairs(demoRank) do
        MySQL.query.await([[
            INSERT INTO dp_phone_game_users (imei, username, max_score, total_time_played)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE max_score = GREATEST(max_score, VALUES(max_score))
        ]], { rk.imei, rk.user, rk.score, rk.secs })
    end

    -- 6. Banco (facturas pendientes + préstamo activo + movimientos) si conocemos el citizenid
    if targetCid then
        MySQL.insert.await([[
            INSERT INTO dp_phone_bank_invoices (citizenid, issuer, title, amount, due_date, status, postpone_count)
            VALUES (?, 'Benny\'s Original Motorworks', 'Revisión completa y frenos', 650, DATE_ADD(NOW(), INTERVAL 3 DAY), 'pending', 0)
        ]], { targetCid })
        MySQL.insert.await([[
            INSERT INTO dp_phone_bank_invoices (citizenid, issuer, title, amount, due_date, status, postpone_count)
            VALUES (?, 'Aseguradora Los Santos', 'Póliza mensual vehículo', 320, DATE_ADD(NOW(), INTERVAL 5 DAY), 'pending', 0)
        ]], { targetCid })
        MySQL.insert.await([[
            INSERT INTO dp_phone_bank_loans (citizenid, title, principal, total_amount, installment_amount, total_installments, paid_installments, interest_rate, next_due_date, status)
            VALUES (?, 'Financiación Vehículo Deportivo', 12000, 12960, 2160, 6, 2, 8, DATE_ADD(NOW(), INTERVAL 4 DAY), 'active')
        ]], { targetCid })
        MySQL.insert.await(
            'INSERT INTO bank_statements (citizenid, account_name, amount, reason, statement_type) VALUES (?, ?, ?, ?, ?)',
            { targetCid, 'Personal', 1655, 'Nómina (LSPD)', 'deposit' }
        )
        MySQL.insert.await(
            'INSERT INTO bank_statements (citizenid, account_name, amount, reason, statement_type) VALUES (?, ?, ?, ?, ?)',
            { targetCid, 'Personal', 450, 'Transferencia recibida · Elena Morales', 'deposit' }
        )
        MySQL.insert.await(
            'INSERT INTO bank_statements (citizenid, account_name, amount, reason, statement_type) VALUES (?, ?, ?, ?, ?)',
            { targetCid, 'Personal', 280, 'Pago gasolina · LTD Grove', 'withdraw' }
        )
        bankNotifyCitizen(targetCid, 'Datos de prueba cargados', 'Se han cargado movimientos, facturas, préstamos y chats de prueba.')
    end

    print(('^2[DP-Phone] ^7Demo seed completado para IMEI=%s SIM=%s CID=%s^0'):format(targetImei, targetSim, tostring(targetCid)))
end, false)

-- ==========================================================
-- APP EVENTOS (EMPRESAS Y USUARIOS · ZONAS + MINI-MAPA + GPS)
-- ==========================================================
local EVENT_CATEGORIES = {
    Paintball = true,
    Carreras = true,
    Fiesta = true,
    Torneo = true,
    Quedada = true,
    Corporativo = true,
    Subasta = true,
    Otro = true
}

local function initEventsTables()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_events` (
            `id` INT AUTO_INCREMENT PRIMARY KEY,
            `creator_cid` VARCHAR(64) NOT NULL,
            `creator_name` VARCHAR(120) NOT NULL,
            `organizer_type` VARCHAR(20) NOT NULL DEFAULT 'user',
            `organizer_label` VARCHAR(120) NOT NULL,
            `job_name` VARCHAR(64) DEFAULT NULL,
            `title` VARCHAR(160) NOT NULL,
            `category` VARCHAR(40) NOT NULL DEFAULT 'Quedada',
            `description` TEXT NOT NULL,
            `zone_name` VARCHAR(120) NOT NULL DEFAULT 'Los Santos',
            `address` VARCHAR(160) NOT NULL DEFAULT '',
            `coord_x` DOUBLE NOT NULL DEFAULT 0,
            `coord_y` DOUBLE NOT NULL DEFAULT 0,
            `coord_z` DOUBLE NOT NULL DEFAULT 30,
            `event_date` VARCHAR(60) NOT NULL DEFAULT 'Hoy · 21:00',
            `entry_fee` INT NOT NULL DEFAULT 0,
            `max_capacity` INT NOT NULL DEFAULT 0,
            `status` VARCHAR(20) NOT NULL DEFAULT 'active',
            `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX `idx_events_status_created` (`status`, `created_at`),
            INDEX `idx_events_creator` (`creator_cid`, `status`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_event_rsvps` (
            `event_id` INT NOT NULL,
            `citizenid` VARCHAR(64) NOT NULL,
            `attendee_name` VARCHAR(120) NOT NULL,
            `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`event_id`, `citizenid`),
            INDEX `idx_rsvp_event` (`event_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    local count = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_events') or 0
    if count == 0 then
        local e1 = MySQL.insert.await([[
            INSERT INTO dp_phone_events
                (creator_cid, creator_name, organizer_type, organizer_label, job_name, title, category, description, zone_name, address, coord_x, coord_y, coord_z, event_date, entry_fee, max_capacity, status)
            VALUES
                ('SEED_EVT_1', 'LS Tactical Arena', 'company', 'LS Tactical Arena', 'paintball',
                 'Torneo Paintball 5v5 Nocturno', 'Paintball',
                 'Competición abierta por equipos de 5 jugadores en el recinto industrial de La Mesa. Incluye marcadora táctica, chaleco protector y recargas ilimitadas.\n\nPremio al equipo ganador: $25.000 + trofeo oficial.\nSe ruega llegar 15 minutos antes para el registro de escuadras.',
                 'La Mesa · Arena Industrial', 'Popular St / Supply St', 812.4, -2157.8, 29.6, 'Hoy · 21:30', 250, 30, 'active')
        ]])
        local e2 = MySQL.insert.await([[
            INSERT INTO dp_phone_events
                (creator_cid, creator_name, organizer_type, organizer_label, job_name, title, category, description, zone_name, address, coord_x, coord_y, coord_z, event_date, entry_fee, max_capacity, status)
            VALUES
                ('SEED_EVT_2', 'LS Customs Central', 'company', 'LS Customs Central', 'mechanic',
                 'Concentración Tuning & Drift LSIA', 'Carreras',
                 'Exhibición de deportivos modificados, pruebas de aceleración 1/4 de milla y concurso de drift controlado en la pista sur del aeropuerto.\n\nAsistencia mecánica gratuita en boxes y servicio de bebidas.',
                 'Aeropuerto Internacional LSIA', 'Pista Sur · Hangar 4', -1336.2, -3044.5, 13.9, 'Mañana · 22:00', 0, 50, 'active')
        ]])
        local e3 = MySQL.insert.await([[
            INSERT INTO dp_phone_events
                (creator_cid, creator_name, organizer_type, organizer_label, job_name, title, category, description, zone_name, address, coord_x, coord_y, coord_z, event_date, entry_fee, max_capacity, status)
            VALUES
                ('SEED_EVT_3', 'Elena Morales', 'user', 'Elena Morales', NULL,
                 'Quedada Fotográfica al Atardecer', 'Quedada',
                 'Reunión abierta para fotógrafos, conductores de clásicos y vecinos en el mirador del Observatorio Galileo. Trae tu coche o cámara del móvil para la sesión grupal.',
                 'Observatorio Galileo', 'Galileo Rd · Mirador Sur', -425.6, 1123.4, 325.8, 'Sábado · 19:45', 0, 0, 'active')
        ]])
        if e1 then
            MySQL.query.await('INSERT IGNORE INTO dp_phone_event_rsvps (event_id, citizenid, attendee_name) VALUES (?, ?, ?), (?, ?, ?), (?, ?, ?)',
                { e1, 'SEED_R1', 'Marco Rossi', e1, 'SEED_R2', 'Elena Morales', e1, 'SEED_R3', 'Sofía Delgado' })
        end
        if e2 then
            MySQL.query.await('INSERT IGNORE INTO dp_phone_event_rsvps (event_id, citizenid, attendee_name) VALUES (?, ?, ?), (?, ?, ?)',
                { e2, 'SEED_R1', 'Marco Rossi', e2, 'SEED_R4', 'Carlos Vega' })
        end
        if e3 then
            MySQL.query.await('INSERT IGNORE INTO dp_phone_event_rsvps (event_id, citizenid, attendee_name) VALUES (?, ?, ?)',
                { e3, 'SEED_R2', 'Elena Morales' })
        end
    end
end

CreateThread(function()
    Wait(500)
    pcall(initEventsTables)
end)

local function buildEventsList(viewerCid)
    local rows = MySQL.query.await([[
        SELECT id, creator_cid, creator_name, organizer_type, organizer_label, job_name,
               title, category, description, zone_name, address,
               coord_x, coord_y, coord_z, event_date, entry_fee, max_capacity, status,
               DATE_FORMAT(created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at
        FROM dp_phone_events
        WHERE status = 'active'
        ORDER BY id DESC
        LIMIT 80
    ]]) or {}

    local rsvps = MySQL.query.await([[
        SELECT r.event_id, r.citizenid, r.attendee_name
        FROM dp_phone_event_rsvps r
        JOIN dp_phone_events e ON e.id = r.event_id
        WHERE e.status = 'active'
        ORDER BY r.created_at DESC
    ]]) or {}

    local byEvent = {}
    for _, r in ipairs(rsvps) do
        local eid = tonumber(r.event_id)
        if eid then
            local bucket = byEvent[eid]
            if not bucket then
                bucket = { count = 0, attending = false, names = {} }
                byEvent[eid] = bucket
            end
            bucket.count = bucket.count + 1
            if viewerCid and r.citizenid == viewerCid then
                bucket.attending = true
            end
            if #bucket.names < 12 then
                bucket.names[#bucket.names + 1] = r.attendee_name
            end
        end
    end

    local list = {}
    for _, e in ipairs(rows) do
        local eid = tonumber(e.id)
        local b = byEvent[eid] or { count = 0, attending = false, names = {} }
        list[#list + 1] = {
            id = eid,
            creatorCid = e.creator_cid,
            creatorName = e.creator_name,
            organizerType = e.organizer_type == 'company' and 'company' or 'user',
            organizerLabel = e.organizer_label,
            jobName = e.job_name,
            title = e.title,
            category = e.category,
            description = e.description,
            zoneName = e.zone_name,
            address = e.address or '',
            coordX = tonumber(e.coord_x) or 0,
            coordY = tonumber(e.coord_y) or 0,
            coordZ = tonumber(e.coord_z) or 30,
            eventDate = e.event_date,
            entryFee = tonumber(e.entry_fee) or 0,
            maxCapacity = tonumber(e.max_capacity) or 0,
            attendeesCount = b.count,
            attendeesPreview = b.names,
            isAttending = b.attending,
            isOwner = viewerCid ~= nil and e.creator_cid == viewerCid,
            createdAt = e.created_at
        }
    end
    return list
end

lib.callback.register('dp-phone:server:eventsGetAll', function(source)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player then
        return { ok = false, message = 'Jugador no disponible.' }
    end
    local cid = Player.PlayerData.citizenid
    local charinfo = Player.PlayerData.charinfo or {}
    local fullName = (tostring(charinfo.firstname or '') .. ' ' .. tostring(charinfo.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
    if fullName == '' then fullName = GetPlayerName(source) or 'Ciudadano' end

    local job = Player.PlayerData.job or {}
    local jobName = tostring(job.name or 'unemployed')
    local jobLabel = tostring(job.label or jobName)
    local canCompany = jobName ~= '' and jobName ~= 'unemployed'

    return {
        ok = true,
        events = buildEventsList(cid),
        me = {
            cid = cid,
            name = fullName,
            jobName = jobName,
            jobLabel = jobLabel,
            canCreateCompany = canCompany
        }
    }
end)

lib.callback.register('dp-phone:server:eventsCreate', function(source, data)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local charinfo = Player.PlayerData.charinfo or {}
    local fullName = (tostring(charinfo.firstname or '') .. ' ' .. tostring(charinfo.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
    if fullName == '' then fullName = GetPlayerName(source) or 'Ciudadano' end

    local activeMine = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_events WHERE creator_cid = ? AND status = "active"', { cid }) or 0
    if activeMine >= 5 then
        return { ok = false, message = 'Ya tienes 5 eventos activos. Cancela uno antes de crear otro.' }
    end

    local title = tostring(data.title or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 160)
    local description = tostring(data.description or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 2000)
    local zoneName = tostring(data.zoneName or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 120)
    local address = tostring(data.address or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 160)
    local eventDate = tostring(data.eventDate or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 60)
    local category = tostring(data.category or 'Quedada')
    if not EVENT_CATEGORIES[category] then category = 'Otro' end

    if #title < 4 then
        return { ok = false, message = 'El título debe tener al menos 4 caracteres.' }
    end
    if #description < 10 then
        return { ok = false, message = 'Añade una descripción más detallada (mín. 10 caracteres).' }
    end
    if zoneName == '' then zoneName = 'Los Santos' end
    if eventDate == '' then eventDate = 'Hoy · 21:00' end

    local coordX = tonumber(data.coordX) or 0.0
    local coordY = tonumber(data.coordY) or 0.0
    local coordZ = tonumber(data.coordZ) or 30.0
    local entryFee = math.max(0, math.min(1000000, math.floor(tonumber(data.entryFee) or 0)))
    local maxCapacity = math.max(0, math.min(500, math.floor(tonumber(data.maxCapacity) or 0)))

    local job = Player.PlayerData.job or {}
    local jobName = tostring(job.name or 'unemployed')
    local jobLabel = tostring(job.label or jobName)

    local orgType = data.organizerType == 'company' and 'company' or 'user'
    local orgLabel = fullName
    local storedJob = nil
    if orgType == 'company' then
        local customCompany = tostring(data.organizerLabel or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 120)
        if customCompany ~= '' then
            orgLabel = customCompany
        elseif jobName ~= '' and jobName ~= 'unemployed' then
            orgLabel = jobLabel
        else
            orgType = 'user'
        end
        if orgType == 'company' and jobName ~= '' and jobName ~= 'unemployed' then
            storedJob = jobName
        end
    end

    local newId = MySQL.insert.await([[
        INSERT INTO dp_phone_events
            (creator_cid, creator_name, organizer_type, organizer_label, job_name, title, category, description, zone_name, address, coord_x, coord_y, coord_z, event_date, entry_fee, max_capacity, status)
        VALUES
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    ]], { cid, fullName, orgType, orgLabel, storedJob, title, category, description, zoneName, address, coordX, coordY, coordZ, eventDate, entryFee, maxCapacity })

    if not newId then
        return { ok = false, message = 'No se pudo guardar el evento.' }
    end

    MySQL.query.await('INSERT IGNORE INTO dp_phone_event_rsvps (event_id, citizenid, attendee_name) VALUES (?, ?, ?)', { newId, cid, fullName })

    TriggerClientEvent('dp-phone:client:eventsUpdated', -1, { kind = 'created', eventId = newId, title = title, organizer = orgLabel })
    return { ok = true, eventId = newId, events = buildEventsList(cid) }
end)

lib.callback.register('dp-phone:server:eventsToggleRsvp', function(source, data)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local eventId = tonumber(data.eventId)
    if not eventId then
        return { ok = false, message = 'Evento no válido.' }
    end

    local evt = MySQL.single.await('SELECT id, max_capacity, status FROM dp_phone_events WHERE id = ? LIMIT 1', { eventId })
    if not evt or evt.status ~= 'active' then
        return { ok = false, message = 'Este evento ya no está activo.' }
    end

    local exists = MySQL.scalar.await('SELECT 1 FROM dp_phone_event_rsvps WHERE event_id = ? AND citizenid = ? LIMIT 1', { eventId, cid })
    local attending = false
    if exists then
        MySQL.query.await('DELETE FROM dp_phone_event_rsvps WHERE event_id = ? AND citizenid = ?', { eventId, cid })
        attending = false
    else
        local maxCap = tonumber(evt.max_capacity) or 0
        if maxCap > 0 then
            local current = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_event_rsvps WHERE event_id = ?', { eventId }) or 0
            if current >= maxCap then
                return { ok = false, message = 'Aforo completo para este evento.' }
            end
        end
        local charinfo = Player.PlayerData.charinfo or {}
        local fullName = (tostring(charinfo.firstname or '') .. ' ' .. tostring(charinfo.lastname or '')):gsub('^%s+', ''):gsub('%s+$', '')
        if fullName == '' then fullName = GetPlayerName(source) or 'Ciudadano' end
        MySQL.query.await('INSERT IGNORE INTO dp_phone_event_rsvps (event_id, citizenid, attendee_name) VALUES (?, ?, ?)', { eventId, cid, fullName })
        attending = true
    end

    TriggerClientEvent('dp-phone:client:eventsUpdated', -1, { kind = 'rsvp', eventId = eventId })
    return { ok = true, attending = attending, events = buildEventsList(cid) }
end)

lib.callback.register('dp-phone:server:eventsDelete', function(source, data)
    local Player = QBCore.Functions.GetPlayer(source)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local eventId = tonumber(data.eventId)
    if not eventId then
        return { ok = false, message = 'Evento no válido.' }
    end

    local evt = MySQL.single.await('SELECT id, creator_cid FROM dp_phone_events WHERE id = ? LIMIT 1', { eventId })
    if not evt then
        return { ok = false, message = 'Evento no encontrado.' }
    end
    local isAdmin = QBCore.Functions.HasPermission(source, 'admin') or QBCore.Functions.HasPermission(source, 'god')
    if evt.creator_cid ~= cid and not isAdmin then
        return { ok = false, message = 'Solo el organizador puede cancelar este evento.' }
    end

    MySQL.update.await('UPDATE dp_phone_events SET status = "cancelled" WHERE id = ?', { eventId })
    TriggerClientEvent('dp-phone:client:eventsUpdated', -1, { kind = 'deleted', eventId = eventId })
    return { ok = true, events = buildEventsList(cid) }
end)

-- ==========================================================
-- APP ROCKOLA (VINCULADA CON DP-BOOMBOX_V2 Y XSOUND)
-- ==========================================================
local function rockolaGenShareCode()
    local chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    local code = ''
    for _ = 1, 8 do
        local idx = math.random(1, #chars)
        code = code .. chars:sub(idx, idx)
    end
    return code
end

local function rockolaLoadPlaylists(cid)
    local playlists = MySQL.query.await([[
        SELECT p.id, p.name, p.owner, p.share_code,
               IF(p.owner = ?, 1, 0) AS is_owner,
               IFNULL(MAX(j.perm_add), 0) AS perm_add,
               IFNULL(MAX(j.perm_delete), 0) AS perm_delete
        FROM dp_listas_repro p
        LEFT JOIN dp_listas_jugadores j ON p.id = j.playlist AND j.license = ?
        WHERE p.owner = ? OR j.license = ?
        GROUP BY p.id
        ORDER BY p.id DESC
    ]], { cid, cid, cid, cid }) or {}

    if #playlists == 0 then
        return {}
    end

    local ids = {}
    for _, pl in ipairs(playlists) do
        ids[#ids + 1] = tonumber(pl.id)
    end

    local songsRows = MySQL.query.await(([[
        SELECT lc.id AS link_id, lc.playlist, c.id AS song_id, c.url, c.name, c.author, c.maxDuration
        FROM dp_listas_canciones lc
        JOIN dp_canciones c ON c.id = lc.song
        WHERE lc.playlist IN (%s)
        ORDER BY lc.id ASC
    ]]):format(table.concat(ids, ','))) or {}

    local byPlaylist = {}
    for _, s in ipairs(songsRows) do
        local pid = tonumber(s.playlist)
        if pid then
            byPlaylist[pid] = byPlaylist[pid] or {}
            byPlaylist[pid][#byPlaylist[pid] + 1] = {
                linkId = tonumber(s.link_id),
                id = tonumber(s.song_id),
                url = s.url,
                name = s.name,
                author = s.author or 'Desconocido',
                duration = tonumber(s.maxDuration) or 0
            }
        end
    end

    local out = {}
    for _, pl in ipairs(playlists) do
        local pid = tonumber(pl.id)
        local isOwner = tonumber(pl.is_owner) == 1
        out[#out + 1] = {
            id = pid,
            name = pl.name,
            shareCode = pl.share_code or '',
            isOwner = isOwner,
            canAdd = isOwner or tonumber(pl.perm_add) == 1,
            canDelete = isOwner or tonumber(pl.perm_delete) == 1,
            songs = byPlaylist[pid] or {}
        }
    end
    return out
end

lib.callback.register('dp-phone:server:rockolaBootstrap', function(src)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return { ok = false, message = 'Jugador no disponible.' }
    end
    local cid = Player.PlayerData.citizenid
    local okLoad, playlists = pcall(rockolaLoadPlaylists, cid)
    local speakerItem = Player.Functions.GetItemByName('speaker')
    return {
        ok = true,
        playlists = okLoad and playlists or {},
        hasSpeakerItem = speakerItem ~= nil and (tonumber(speakerItem.amount) or 0) > 0,
        boomboxStarted = GetResourceState('DP-Boombox_v2') == 'started'
    }
end)

lib.callback.register('dp-phone:server:rockolaCreatePlaylist', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local name = tostring(data.name or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 50)
    if #name < 2 then
        return { ok = false, message = 'El nombre de la playlist debe tener al menos 2 caracteres.' }
    end
    local code = rockolaGenShareCode()
    local newId = MySQL.insert.await(
        'INSERT INTO dp_listas_repro (name, owner, share_code) VALUES (?, ?, ?)',
        { name, cid, code }
    )
    if not newId then
        return { ok = false, message = 'No se pudo crear la playlist.' }
    end
    return { ok = true, playlistId = newId, playlists = rockolaLoadPlaylists(cid) }
end)

lib.callback.register('dp-phone:server:rockolaImportPlaylist', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local code = tostring(data.shareCode or ''):gsub('%s+', ''):upper():sub(1, 15)
    if #code < 4 then
        return { ok = false, message = 'Introduce un código de playlist válido.' }
    end
    local pl = MySQL.single.await('SELECT id, owner FROM dp_listas_repro WHERE share_code = ? LIMIT 1', { code })
    if not pl then
        return { ok = false, message = 'No se encontró ninguna playlist con ese código.' }
    end
    if pl.owner == cid then
        return { ok = false, message = 'Ya eres el propietario de esta playlist.' }
    end
    local exists = MySQL.scalar.await(
        'SELECT 1 FROM dp_listas_jugadores WHERE playlist = ? AND license = ? LIMIT 1',
        { pl.id, cid }
    )
    if not exists then
        MySQL.insert.await(
            'INSERT INTO dp_listas_jugadores (license, playlist, perm_rename, perm_add, perm_delete, perm_manage) VALUES (?, ?, 0, 1, 0, 0)',
            { cid, pl.id }
        )
    end
    return { ok = true, playlistId = tonumber(pl.id), playlists = rockolaLoadPlaylists(cid) }
end)

lib.callback.register('dp-phone:server:rockolaAddSong', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local pid = tonumber(data.playlistId)
    local rawUrl = tostring(data.url or ''):gsub('^%s+', ''):gsub('%s+$', '')
    local title = tostring(data.title or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 145)
    local author = tostring(data.author or 'YouTube / Audio'):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 48)
    if not pid or rawUrl == '' then
        return { ok = false, message = 'Indica una URL o enlace de YouTube válido.' }
    end

    -- Compatibilidad total con DP-Boombox_v2 (dp_canciones.url guarda hasta 50 chars: YouTube ID o URL corta)
    local ytId = rawUrl:match('v=([%w%-_]+)') or rawUrl:match('youtu%.be/([%w%-_]+)') or rawUrl:match('shorts/([%w%-_]+)')
    local storedUrl = ytId and ('https://youtu.be/' .. ytId) or rawUrl:sub(1, 50)
    if title == '' then
        title = ytId and ('Pista YouTube · ' .. ytId) or 'Pista de audio'
    end

    local perm = MySQL.single.await([[
        SELECT p.owner, IFNULL(j.perm_add, 0) AS perm_add
        FROM dp_listas_repro p
        LEFT JOIN dp_listas_jugadores j ON p.id = j.playlist AND j.license = ?
        WHERE p.id = ? LIMIT 1
    ]], { cid, pid })
    if not perm or (perm.owner ~= cid and tonumber(perm.perm_add) ~= 1) then
        return { ok = false, message = 'No tienes permiso para añadir canciones a esta playlist.' }
    end

    local songId = MySQL.scalar.await('SELECT id FROM dp_canciones WHERE url = ? LIMIT 1', { storedUrl })
    if not songId then
        songId = MySQL.insert.await(
            'INSERT INTO dp_canciones (url, name, author, maxDuration) VALUES (?, ?, ?, 0)',
            { storedUrl, title, author }
        )
    end
    if not songId then
        return { ok = false, message = 'No se pudo guardar la canción.' }
    end
    MySQL.insert.await('INSERT INTO dp_listas_canciones (playlist, song) VALUES (?, ?)', { pid, songId })
    return { ok = true, playlists = rockolaLoadPlaylists(cid) }
end)

lib.callback.register('dp-phone:server:rockolaRemoveSong', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local pid = tonumber(data.playlistId)
    local linkId = tonumber(data.linkId)
    if not pid or not linkId then
        return { ok = false, message = 'Canción inválida.' }
    end
    local perm = MySQL.single.await([[
        SELECT p.owner, IFNULL(j.perm_delete, 0) AS perm_delete
        FROM dp_listas_repro p
        LEFT JOIN dp_listas_jugadores j ON p.id = j.playlist AND j.license = ?
        WHERE p.id = ? LIMIT 1
    ]], { cid, pid })
    if not perm or (perm.owner ~= cid and tonumber(perm.perm_delete) ~= 1) then
        return { ok = false, message = 'Sin permiso para eliminar canciones.' }
    end
    MySQL.query.await('DELETE FROM dp_listas_canciones WHERE id = ? AND playlist = ?', { linkId, pid })
    return { ok = true, playlists = rockolaLoadPlaylists(cid) }
end)

lib.callback.register('dp-phone:server:rockolaDeletePlaylist', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then
        return { ok = false, message = 'Datos inválidos.' }
    end
    local cid = Player.PlayerData.citizenid
    local pid = tonumber(data.playlistId)
    if not pid then
        return { ok = false, message = 'Playlist inválida.' }
    end
    local pl = MySQL.single.await('SELECT id, owner FROM dp_listas_repro WHERE id = ? LIMIT 1', { pid })
    if not pl then
        return { ok = false, message = 'Playlist no encontrada.' }
    end
    if pl.owner == cid then
        MySQL.query.await('DELETE FROM dp_listas_repro WHERE id = ?', { pid })
    else
        MySQL.query.await('DELETE FROM dp_listas_jugadores WHERE playlist = ? AND license = ?', { pid, cid })
    end
    return { ok = true, playlists = rockolaLoadPlaylists(cid) }
end)

-- ==========================================================
-- APP GARAJE (ASOCIADA A DP-GARAGES · ENTREGA, GPS, TELEMETRÍA)
-- ==========================================================
local GARAGE_DELIVERY_FEE = 750
local GARAGE_TRANSFER_FEE = 500

local DP_GARAGE_COORDS = {
    ['PinkCage Motel']       = { label = 'PinkCage Motel',       x = 275.44,   y = -345.57,  z = 45.17 },
    ['Casino']               = { label = 'Casino',               x = 967.34,   y = 7.45,     z = 81.16 },
    ['North Rockford Drive'] = { label = 'North Rockford Drive', x = -1159.57, y = -739.40,  z = 19.89 },
    ['Spanish Ave']          = { label = 'Spanish Ave',          x = 67.83,    y = 12.26,    z = 69.21 },
    ['Clinton Ave']          = { label = 'Clinton Ave',          x = 361.87,   y = 297.84,   z = 103.88 },
    ['Airport']              = { label = 'Aeropuerto LSIA',      x = -787.60,  y = -2038.23, z = 9.04 },
    ['Legion Square']        = { label = 'Plaza Legión',         x = 215.12,   y = -810.05,  z = 30.73 },
    ['Pillbox Garage']       = { label = 'Garaje Pillbox',       x = 213.68,   y = -809.12,  z = 31.01 },
    ['Paleto Bay']           = { label = 'Paleto Bay',           x = 105.35,   y = 6613.59,  z = 32.39 },
    ['Sandy Shores']         = { label = 'Sandy Shores',         x = 1737.40,  y = 3710.12,  z = 34.13 },
    ['impound']              = { label = 'Depósito Municipal',   x = 409.18,   y = -1623.02, z = 29.29 },
}

local function garageEnsurePhotoCol()
    if not columnExists('player_vehicles', 'phone_photo') then
        pcall(function()
            MySQL.query.await('ALTER TABLE `player_vehicles` ADD COLUMN `phone_photo` VARCHAR(350) DEFAULT NULL')
        end)
    end
end

CreateThread(function()
    Wait(900)
    pcall(garageEnsurePhotoCol)
end)

local function garageBuildPayload(Player)
    local cid = Player.PlayerData.citizenid
    local rows = MySQL.query.await([[
        SELECT id, vehicle, plate, garage, state, fuel, engine, body, depotprice,
               drivingdistance, mods,
               COALESCE(is_favorite, 0) AS is_favorite,
               custom_name,
               phone_photo
        FROM player_vehicles
        WHERE citizenid = ?
        ORDER BY COALESCE(is_favorite, 0) DESC, id DESC
    ]], { cid }) or {}

    local sharedVehs = QBCore.Shared and QBCore.Shared.Vehicles or {}
    local list = {}

    for _, r in ipairs(rows) do
        local model = tostring(r.vehicle or 'adder'):lower()
        local meta = sharedVehs[model] or sharedVehs[r.vehicle] or {}
        local displayName = (r.custom_name and r.custom_name ~= '') and r.custom_name or (meta.name or model:upper())
        local gKey = tostring(r.garage or 'PinkCage Motel')
        local gInfo = DP_GARAGE_COORDS[gKey] or DP_GARAGE_COORDS['PinkCage Motel']

        local modsTbl = {}
        if type(r.mods) == 'string' and r.mods ~= '' then
            local okM, dec = pcall(json.decode, r.mods)
            if okM and type(dec) == 'table' then modsTbl = dec end
        end

        local fuelPct = math.max(0, math.min(100, math.floor(tonumber(r.fuel) or 100)))
        local engRaw = tonumber(r.engine) or 1000
        local bodyRaw = tonumber(r.body) or 1000
        local enginePct = math.max(0, math.min(100, math.floor((engRaw > 100 and (engRaw / 10) or engRaw) + 0.5)))
        local bodyPct = math.max(0, math.min(100, math.floor((bodyRaw > 100 and (bodyRaw / 10) or bodyRaw) + 0.5)))
        local stateNum = tonumber(r.state) or 1

        list[#list + 1] = {
            id = tonumber(r.id),
            model = model,
            plate = tostring(r.plate or ''),
            name = displayName,
            modelName = meta.name or model:upper(),
            brand = meta.brand or 'Los Santos',
            category = meta.category or 'vehículo',
            price = tonumber(meta.price) or 0,
            garage = gKey,
            garageLabel = stateNum == 2 and 'Depósito Municipal' or (gInfo and gInfo.label or gKey),
            coordX = stateNum == 2 and DP_GARAGE_COORDS['impound'].x or (gInfo and gInfo.x or 215.12),
            coordY = stateNum == 2 and DP_GARAGE_COORDS['impound'].y or (gInfo and gInfo.y or -810.05),
            state = stateNum, -- 0 = fuera, 1 = en garaje, 2 = depósito
            fuel = fuelPct,
            engine = enginePct,
            body = bodyPct,
            depotPrice = tonumber(r.depotprice) or 500,
            km = math.floor((tonumber(r.drivingdistance) or 0) / 1000),
            isFavorite = tonumber(r.is_favorite) == 1,
            customPhoto = r.phone_photo or '',
            mods = r.mods or '{}',
            tuning = {
                engine = (tonumber(modsTbl.modEngine) or -1) + 1,
                brakes = (tonumber(modsTbl.modBrakes) or -1) + 1,
                transmission = (tonumber(modsTbl.modTransmission) or -1) + 1,
                suspension = (tonumber(modsTbl.modSuspension) or -1) + 1,
                armor = (tonumber(modsTbl.modArmor) or -1) + 1,
                turbo = modsTbl.modTurbo == 1 or modsTbl.modTurbo == true
            }
        }
    end

    local garageOptions = {}
    for k, v in pairs(DP_GARAGE_COORDS) do
        if k ~= 'impound' then
            garageOptions[#garageOptions + 1] = { id = k, label = v.label }
        end
    end
    table.sort(garageOptions, function(a, b) return a.label < b.label end)

    return {
        ok = true,
        deliveryFee = GARAGE_DELIVERY_FEE,
        transferFee = GARAGE_TRANSFER_FEE,
        garages = garageOptions,
        vehicles = list
    }
end

lib.callback.register('dp-phone:server:garageBootstrap', function(src)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then return { ok = false, message = 'Jugador no disponible.' } end
    return garageBuildPayload(Player)
end)

lib.callback.register('dp-phone:server:garageToggleFavorite', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then return { ok = false } end
    local plate = tostring(data.plate or '')
    local fav = data.favorite == true and 1 or 0
    MySQL.update.await('UPDATE player_vehicles SET is_favorite = ? WHERE plate = ? AND citizenid = ?', { fav, plate, Player.PlayerData.citizenid })
    return garageBuildPayload(Player)
end)

lib.callback.register('dp-phone:server:garageRename', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local plate = tostring(data.plate or '')
    local newName = tostring(data.name or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 50)
    if #newName < 2 then return { ok = false, message = 'El nombre debe tener al menos 2 caracteres.' } end
    MySQL.update.await('UPDATE player_vehicles SET custom_name = ? WHERE plate = ? AND citizenid = ?', { newName, plate, Player.PlayerData.citizenid })
    return garageBuildPayload(Player)
end)

lib.callback.register('dp-phone:server:garageSetPhoto', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then return { ok = false } end
    local plate = tostring(data.plate or '')
    local url = tostring(data.photoUrl or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 350)
    MySQL.update.await('UPDATE player_vehicles SET phone_photo = ? WHERE plate = ? AND citizenid = ?', { url ~= '' and url or nil, plate, Player.PlayerData.citizenid })
    return garageBuildPayload(Player)
end)

lib.callback.register('dp-phone:server:garageTransfer', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local plate = tostring(data.plate or '')
    local targetGarage = tostring(data.targetGarage or '')
    if not DP_GARAGE_COORDS[targetGarage] or targetGarage == 'impound' then
        return { ok = false, message = 'Garaje de destino no válido.' }
    end
    local veh = MySQL.single.await('SELECT state, garage FROM player_vehicles WHERE plate = ? AND citizenid = ? LIMIT 1', { plate, Player.PlayerData.citizenid })
    if not veh then return { ok = false, message = 'Vehículo no encontrado.' } end
    if tonumber(veh.state) ~= 1 then return { ok = false, message = 'Solo puedes transferir vehículos que estén guardados en garaje.' } end
    if veh.garage == targetGarage then return { ok = false, message = 'El vehículo ya se encuentra en ese garaje.' } end

    local paid = Player.Functions.RemoveMoney('bank', GARAGE_TRANSFER_FEE, 'Transferencia de garaje móvil')
        or Player.Functions.RemoveMoney('cash', GARAGE_TRANSFER_FEE, 'Transferencia de garaje móvil')
    if not paid then
        return { ok = false, message = ('Necesitas $%d para transferir el vehículo.'):format(GARAGE_TRANSFER_FEE) }
    end

    MySQL.update.await('UPDATE player_vehicles SET garage = ? WHERE plate = ? AND citizenid = ?', { targetGarage, plate, Player.PlayerData.citizenid })
    local payload = garageBuildPayload(Player)
    payload.toast = ('Vehículo transferido a %s por $%d.'):format(DP_GARAGE_COORDS[targetGarage].label, GARAGE_TRANSFER_FEE)
    return payload
end)

lib.callback.register('dp-phone:server:garageRequestDelivery', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local plate = tostring(data.plate or '')
    local veh = MySQL.single.await([[
        SELECT id, vehicle, plate, state, fuel, engine, body, mods
        FROM player_vehicles
        WHERE plate = ? AND citizenid = ?
        LIMIT 1
    ]], { plate, Player.PlayerData.citizenid })
    if not veh then
        return { ok = false, message = 'Vehículo no encontrado.' }
    end
    if tonumber(veh.state) ~= 1 then
        return { ok = false, message = 'El vehículo debe estar guardado en un garaje para solicitar entrega a domicilio.' }
    end

    local paid = Player.Functions.RemoveMoney('bank', GARAGE_DELIVERY_FEE, 'Entrega de vehículo a domicilio (DP-Phone)')
        or Player.Functions.RemoveMoney('cash', GARAGE_DELIVERY_FEE, 'Entrega de vehículo a domicilio (DP-Phone)')
    if not paid then
        return { ok = false, message = ('Saldo insuficiente. La entrega cuesta $%d.'):format(GARAGE_DELIVERY_FEE) }
    end

    MySQL.update.await('UPDATE player_vehicles SET state = 0 WHERE id = ?', { veh.id })

    local payload = garageBuildPayload(Player)
    payload.spawnVehicle = {
        model = veh.vehicle,
        plate = veh.plate,
        fuel = tonumber(veh.fuel) or 100,
        engine = tonumber(veh.engine) or 1000,
        body = tonumber(veh.body) or 1000,
        mods = veh.mods or '{}'
    }
    payload.toast = ('Entrega solicitada por $%d. Tu vehículo está llegando.'):format(GARAGE_DELIVERY_FEE)
    return payload
end)

-- =========================================================================
-- MENSAJES · VER UNA SOLA VEZ (VIEW ONCE · PERSISTENTE EN SQL + TIEMPO REAL)
-- =========================================================================
CreateThread(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_viewonce_opened` (
            `message_uid` VARCHAR(80) NOT NULL,
            `viewer_sim` VARCHAR(32) NOT NULL,
            `opened_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`message_uid`, `viewer_sim`),
            KEY `idx_vo_viewer` (`viewer_sim`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])
end)

lib.callback.register('dp-phone:server:getViewOnceOpened', function(src)
    local mySim = getActiveSimForSource and getActiveSimForSource(src) or nil
    if not mySim or mySim == '' then
        local Player = QBCore.Functions.GetPlayer(src)
        mySim = Player and Player.PlayerData and Player.PlayerData.charinfo and Player.PlayerData.charinfo.phone or ''
    end
    if not mySim or mySim == '' then return { ok = true, uids = {} } end
    local rows = MySQL.query.await('SELECT message_uid FROM dp_phone_viewonce_opened WHERE viewer_sim = ? ORDER BY opened_at DESC LIMIT 500', { mySim }) or {}
    local uids = {}
    for _, r in ipairs(rows) do
        if r.message_uid then uids[#uids + 1] = r.message_uid end
    end
    return { ok = true, uids = uids }
end)

lib.callback.register('dp-phone:server:markViewOnceOpened', function(src, data)
    if type(data) ~= 'table' or not data.uid then return { ok = false } end
    local uid = tostring(data.uid):sub(1, 80)
    local mySim = getActiveSimForSource and getActiveSimForSource(src) or nil
    if not mySim or mySim == '' then
        local Player = QBCore.Functions.GetPlayer(src)
        mySim = Player and Player.PlayerData and Player.PlayerData.charinfo and Player.PlayerData.charinfo.phone or ''
    end
    if not mySim or mySim == '' then return { ok = false } end

    local existing = MySQL.scalar.await('SELECT 1 FROM dp_phone_viewonce_opened WHERE message_uid = ? AND viewer_sim = ? LIMIT 1', { uid, mySim })
    if existing then
        return { ok = true, alreadyOpened = true }
    end

    MySQL.insert.await('INSERT IGNORE INTO dp_phone_viewonce_opened (message_uid, viewer_sim) VALUES (?, ?)', { uid, mySim })

    local peerSim = tostring(data.peerSim or '')
    if peerSim ~= '' and peerSim ~= mySim and findOnlineSourceBySim then
        local targetSrc = findOnlineSourceBySim(peerSim)
        if targetSrc then
            TriggerClientEvent('dp-phone:client:viewOnceOpened', targetSrc, { uid = uid, viewerSim = mySim })
        end
    end

    return { ok = true, alreadyOpened = false }
end)

-- =========================================================================
-- APP SOCIAL (RED SOCIAL COMPLETA: LOCAL IMEI + CORREO, FEED, STORIES, SCROLL UP, PERFIL, VERIFICADOS Y LOGROS)
-- =========================================================================
local SOCIAL_OFFICIAL_JOBS = {
    police = 'Organismo público · LSPD',
    bcso = 'Organismo público · BCSO',
    sasp = 'Organismo público · SASP',
    ambulance = 'Organismo público · EMS',
    government = 'Organismo público · Gobierno',
    judge = 'Organismo público · Tribunal',
    lawyer = 'Organismo público · Justicia',
    mayor = 'Organismo público · Alcaldía',
}

local function socialGetJobBadge(Player)
    if not Player or not Player.PlayerData or not Player.PlayerData.job then return '' end
    local jobName = tostring(Player.PlayerData.job.name or ''):lower()
    return SOCIAL_OFFICIAL_JOBS[jobName] or ''
end

local function socialSanitizeHandle(raw)
    local h = tostring(raw or ''):lower():gsub('^@+', ''):gsub('[^a-z0-9_%.]', '')
    return h:sub(1, 24)
end

local function socialGetAchievementsForAccount(accId, followersCount, postsCount, mediaCount, likesReceived, storiesCount, commentsCount)
    local unlocked = {}
    if postsCount >= 1 then unlocked[#unlocked + 1] = 'first_post' end
    if mediaCount >= 3 then unlocked[#unlocked + 1] = 'photographer' end
    if followersCount >= 5 then unlocked[#unlocked + 1] = 'influencer' end
    if likesReceived >= 10 then unlocked[#unlocked + 1] = 'viral' end
    if storiesCount >= 1 then unlocked[#unlocked + 1] = 'storyteller' end
    if commentsCount >= 3 then unlocked[#unlocked + 1] = 'conversationalist' end
    return unlocked
end

CreateThread(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_accounts` (
            `id` INT NOT NULL AUTO_INCREMENT,
            `handle` VARCHAR(32) NOT NULL UNIQUE,
            `display_name` VARCHAR(64) NOT NULL,
            `bio` VARCHAR(240) NOT NULL DEFAULT '',
            `avatar_url` TEXT DEFAULT NULL,
            `account_mode` VARCHAR(16) NOT NULL DEFAULT 'local',
            `imei` VARCHAR(64) DEFAULT NULL,
            `email` VARCHAR(120) DEFAULT NULL,
            `password` VARCHAR(120) DEFAULT NULL,
            `job_badge` VARCHAR(64) NOT NULL DEFAULT '',
            `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
            `is_private` TINYINT(1) NOT NULL DEFAULT 0,
            `pinned_achievements` TEXT DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_social_imei` (`imei`),
            KEY `idx_social_email` (`email`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_sessions` (
            `imei` VARCHAR(64) NOT NULL,
            `account_id` INT NOT NULL,
            `is_active` TINYINT(1) NOT NULL DEFAULT 0,
            `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`imei`, `account_id`),
            KEY `idx_soc_sess_imei` (`imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_follows` (
            `follower_id` INT NOT NULL,
            `following_id` INT NOT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`follower_id`, `following_id`),
            KEY `idx_soc_following` (`following_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_posts` (
            `id` INT NOT NULL AUTO_INCREMENT,
            `account_id` INT NOT NULL,
            `title` VARCHAR(140) NOT NULL DEFAULT '',
            `content` TEXT NOT NULL,
            `mentions` VARCHAR(255) NOT NULL DEFAULT '',
            `media_url` TEXT DEFAULT NULL,
            `media_type` VARCHAR(16) DEFAULT NULL,
            `quote_post_id` INT DEFAULT NULL,
            `repost_of_id` INT DEFAULT NULL,
            `is_draft` TINYINT(1) NOT NULL DEFAULT 0,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_soc_posts_acc` (`account_id`, `created_at`),
            KEY `idx_soc_posts_draft` (`is_draft`, `created_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_likes` (
            `post_id` INT NOT NULL,
            `account_id` INT NOT NULL,
            `reaction` VARCHAR(16) NOT NULL DEFAULT 'like',
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`post_id`, `account_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_comments` (
            `id` INT NOT NULL AUTO_INCREMENT,
            `post_id` INT NOT NULL,
            `account_id` INT NOT NULL,
            `content` TEXT NOT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_soc_comm_post` (`post_id`, `created_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_stories` (
            `id` INT NOT NULL AUTO_INCREMENT,
            `account_id` INT NOT NULL,
            `media_url` TEXT NOT NULL,
            `media_type` VARCHAR(16) NOT NULL DEFAULT 'image',
            `caption` VARCHAR(160) NOT NULL DEFAULT '',
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            KEY `idx_soc_stories_acc` (`account_id`, `created_at`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_story_views` (
            `story_id` INT NOT NULL,
            `account_id` INT NOT NULL,
            `viewed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`story_id`, `account_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_reports` (
            `id` INT NOT NULL AUTO_INCREMENT,
            `post_id` INT NOT NULL,
            `reporter_account_id` INT NOT NULL,
            `reason` VARCHAR(160) NOT NULL DEFAULT 'Contenido inapropiado',
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS `dp_phone_social_bookmarks` (
            `account_id` INT NOT NULL,
            `post_id` INT NOT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`account_id`, `post_id`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    -- Migraciones suaves de campos RP (portada, afiliación, estado RP, ubicación)
    local socialCols = {
        { tbl = 'dp_phone_social_accounts', col = 'banner_url', def = 'TEXT DEFAULT NULL' },
        { tbl = 'dp_phone_social_accounts', col = 'affiliation', def = "VARCHAR(80) NOT NULL DEFAULT ''" },
        { tbl = 'dp_phone_social_accounts', col = 'rp_status', def = "VARCHAR(80) NOT NULL DEFAULT ''" },
        { tbl = 'dp_phone_social_accounts', col = 'rp_location', def = "VARCHAR(80) NOT NULL DEFAULT ''" },
        { tbl = 'dp_phone_social_posts', col = 'rp_location', def = "VARCHAR(80) NOT NULL DEFAULT ''" },
    }
    for _, sc in ipairs(socialCols) do
        local hasCol = MySQL.scalar.await([[
            SELECT COUNT(*) FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
        ]], { sc.tbl, sc.col }) or 0
        if hasCol == 0 then
            MySQL.query.await(('ALTER TABLE `%s` ADD COLUMN `%s` %s'):format(sc.tbl, sc.col, sc.def))
        end
    end

    -- Cuentas oficiales verificadas de Los Santos (idempotente: crea las que falten)
    local officialSeeds = {
        {
            handle = 'lspd_oficial',
            displayName = 'LSPD Oficial',
            bio = 'Departamento de Policía de Los Santos · Avisos ciudadanos, seguridad vial y emergencias 911.',
            avatar = 'https://docs.fivem.net/vehicles/police3.webp',
            banner = 'https://docs.fivem.net/vehicles/police2.webp',
            affiliation = 'Los Santos Police Dept.',
            rpStatus = 'En servicio · 24/7',
            rpLocation = 'Mission Row',
            jobBadge = 'Organismo público · LSPD',
            pinned = '["first_post","influencer","viral"]',
            postContent = 'Reforzamos la vigilancia nocturna en el centro de Los Santos. Respeta los límites de velocidad y reporta cualquier incidencia al 911. #LSPD #LosSantos #Seguridad',
            postMentions = '@weazel_news @ems_ls',
            postLoc = 'Legion Square',
            postMedia = 'https://docs.fivem.net/vehicles/police3.webp',
            storyMedia = 'https://docs.fivem.net/vehicles/police2.webp',
            storyCaption = 'Patrulla nocturna activa en Vinewood y Legion Square'
        },
        {
            handle = 'ems_ls',
            displayName = 'EMS · Pillbox Hill',
            bio = 'Servicio Médico de Emergencias de San Andreas. Guardias 24h en Hospital Pillbox Hill.',
            avatar = 'https://docs.fivem.net/vehicles/ambulance.webp',
            banner = 'https://docs.fivem.net/vehicles/ambulance.webp',
            affiliation = 'Pillbox Hill Medical Center',
            rpStatus = 'Guardia activa',
            rpLocation = 'Pillbox Hill',
            jobBadge = 'Organismo público · EMS',
            pinned = '["first_post","influencer"]',
            postContent = 'Recordatorio ciudadano: cede siempre el paso a ambulancias con sirenas activas. Campaña de donación de sangre abierta esta semana en Pillbox Hill. #EMS #SaludLS #LosSantos',
            postMentions = '@lspd_oficial @gobierno_ls',
            postLoc = 'Pillbox Hill',
            postMedia = 'https://docs.fivem.net/vehicles/ambulance.webp',
            storyMedia = 'https://docs.fivem.net/vehicles/ambulance.webp',
            storyCaption = 'Equipo médico listo para el turno de noche en Pillbox'
        },
        {
            handle = 'lscustoms_ls',
            displayName = 'Los Santos Customs',
            bio = 'Taller oficial de mecánica, pintura, chapa y mejoras de rendimiento en Burton y La Mesa.',
            avatar = 'https://docs.fivem.net/vehicles/jester4.webp',
            banner = 'https://docs.fivem.net/vehicles/jester4.webp',
            affiliation = 'Los Santos Customs',
            rpStatus = 'Taller abierto',
            rpLocation = 'Burton',
            jobBadge = 'Empresa oficial · Motor',
            pinned = '["first_post","photographer"]',
            postContent = '¡Nuevos kits de turbo y llantas deportivas recién llegados a Burton! Pasa hoy por revisión gratuita de frenos y suspensión. #LSCustoms #TuningLS #LosSantos',
            postMentions = '@bennys_ls',
            postLoc = 'Burton',
            postMedia = 'https://docs.fivem.net/vehicles/jester4.webp',
            storyMedia = 'https://docs.fivem.net/vehicles/comet6.webp',
            storyCaption = 'Acabado satinado recién salido de cabina en LSC Burton'
        },
        {
            handle = 'bennys_ls',
            displayName = "Benny's Motorworks",
            bio = 'Preparaciones a medida, suspensión hidráulica, lowriders y concentraciones nocturnas en Strawberry.',
            avatar = 'https://docs.fivem.net/vehicles/elegy.webp',
            banner = 'https://docs.fivem.net/vehicles/sultanrs.webp',
            affiliation = "Benny's Original Motorworks",
            rpStatus = 'En el taller',
            rpLocation = 'Strawberry',
            jobBadge = 'Empresa oficial · Motor',
            pinned = '["first_post","photographer"]',
            postContent = "Encuentro Benny's x Mirror Park este viernes a las 22:00. Trae tu mejor preparación para la sesión de fotos oficial. #TuningLS #Bennys #LosSantos",
            postMentions = '@lspd_oficial @lscustoms_ls',
            postLoc = 'Mirror Park',
            postMedia = 'https://docs.fivem.net/vehicles/elegy.webp',
            storyMedia = 'https://docs.fivem.net/vehicles/sultanrs.webp',
            storyCaption = 'Recién salido del banco de potencia en Strawberry'
        },
        {
            handle = 'weazel_news',
            displayName = 'Weazel News LS',
            bio = 'Última hora en San Andreas. Directos, reportajes, cultura urbana y eventos de la ciudad.',
            avatar = 'https://docs.fivem.net/vehicles/rumpo.webp',
            banner = 'https://docs.fivem.net/vehicles/rumpo.webp',
            affiliation = 'Weazel News Network',
            rpStatus = 'En directo',
            rpLocation = 'Little Seoul',
            jobBadge = 'Prensa oficial · Weazel',
            pinned = '["first_post","storyteller"]',
            postContent = 'Se espera una gran noche en el muelle de Del Perro con conciertos y competición de drifting. ¿Qué plan tienes hoy en la ciudad? #WeazelNews #LosSantos #Eventos',
            postMentions = '@bennys_ls',
            postLoc = 'Del Perro Pier',
            postMedia = 'https://docs.fivem.net/vehicles/rumpo.webp',
            storyMedia = 'https://docs.fivem.net/vehicles/rumpo.webp',
            storyCaption = 'Unidad móvil de Weazel News rumbo a Del Perro Pier'
        },
        {
            handle = 'gobierno_ls',
            displayName = 'Ayuntamiento de LS',
            bio = 'Comunicados oficiales del Gobierno de Los Santos, licencias comerciales y agenda ciudadana.',
            avatar = 'https://docs.fivem.net/vehicles/washington.webp',
            banner = 'https://docs.fivem.net/vehicles/washington.webp',
            affiliation = 'Gobierno de Los Santos',
            rpStatus = 'Atención ciudadana',
            rpLocation = 'Rockford Hills',
            jobBadge = 'Organismo público · Gobierno',
            pinned = '["first_post","influencer"]',
            postContent = 'Abierto el plazo de registro para nuevos negocios y eventos culturales en Legion Square y Vinewood. Consulta requisitos en el Ayuntamiento. #GobiernoLS #LosSantos #Eventos',
            postMentions = '@weazel_news',
            postLoc = 'Rockford Hills',
            postMedia = nil,
            storyMedia = 'https://docs.fivem.net/vehicles/washington.webp',
            storyCaption = 'Agenda oficial de la semana en el Ayuntamiento de LS'
        },
        {
            handle = 'dynasty8_ls',
            displayName = 'Dynasty 8 Real Estate',
            bio = 'Propiedades exclusivas, apartamentos en Vinewood Hills, garajes privados y locales comerciales.',
            avatar = 'https://docs.fivem.net/vehicles/superd.webp',
            banner = 'https://docs.fivem.net/vehicles/superd.webp',
            affiliation = 'Dynasty 8',
            rpStatus = 'Visitas disponibles',
            rpLocation = 'Vinewood Hills',
            jobBadge = 'Empresa oficial · Inmobiliaria',
            pinned = '["first_post"]',
            postContent = 'Nuevas viviendas con vistas a toda la ciudad disponibles en Vinewood Hills y Eclipse Towers. Escribe para concertar visita privada. #Dynasty8 #Vinewood #LosSantos',
            postMentions = '',
            postLoc = 'Vinewood Hills',
            postMedia = 'https://docs.fivem.net/vehicles/superd.webp',
            storyMedia = 'https://docs.fivem.net/vehicles/superd.webp',
            storyCaption = 'Nueva cartera de apartamentos disponibles en Vinewood'
        }
    }

    local officialIds = {}
    for _, o in ipairs(officialSeeds) do
        local existing = MySQL.single.await('SELECT id FROM dp_phone_social_accounts WHERE handle = ? LIMIT 1', { o.handle })
        local aid = existing and tonumber(existing.id) or nil
        if not aid then
            aid = MySQL.insert.await([[
                INSERT INTO dp_phone_social_accounts (handle, display_name, bio, avatar_url, banner_url, affiliation, rp_status, rp_location, account_mode, job_badge, is_verified, is_private, pinned_achievements)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'email', ?, 1, 0, ?)
            ]], { o.handle, o.displayName, o.bio, o.avatar, o.banner, o.affiliation, o.rpStatus, o.rpLocation, o.jobBadge, o.pinned })
        else
            MySQL.update.await([[
                UPDATE dp_phone_social_accounts
                SET banner_url = IF(banner_url IS NULL OR banner_url = '', ?, banner_url),
                    affiliation = IF(affiliation = '', ?, affiliation),
                    rp_status = IF(rp_status = '', ?, rp_status),
                    rp_location = IF(rp_location = '', ?, rp_location),
                    job_badge = IF(job_badge = '', ?, job_badge),
                    is_verified = 1
                WHERE id = ?
            ]], { o.banner, o.affiliation, o.rpStatus, o.rpLocation, o.jobBadge, aid })
        end
        if aid then
            officialIds[o.handle] = aid
            local hasPost = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_posts WHERE account_id = ? AND is_draft = 0', { aid }) or 0
            if hasPost == 0 then
                MySQL.insert.await([[
                    INSERT INTO dp_phone_social_posts (account_id, title, content, mentions, rp_location, media_url, media_type)
                    VALUES (?, '', ?, ?, ?, ?, ?)
                ]], { aid, o.postContent, o.postMentions, o.postLoc, o.postMedia, o.postMedia and 'image' or nil })
            end
            local hasActiveStory = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_stories WHERE account_id = ? AND created_at >= (NOW() - INTERVAL 24 HOUR)', { aid }) or 0
            if hasActiveStory == 0 and o.storyMedia then
                MySQL.insert.await([[
                    INSERT INTO dp_phone_social_stories (account_id, media_url, media_type, caption)
                    VALUES (?, ?, 'image', '')
                ]], { aid, o.storyMedia })
            end
            if (o.handle == 'lspd_oficial' or o.handle == 'bennys_ls') and hasActiveStory < 2 then
                local secondImg = o.handle == 'lspd_oficial'
                    and 'https://docs.fivem.net/vehicles/police3.webp'
                    or 'https://docs.fivem.net/vehicles/elegy.webp'
                MySQL.insert.await([[
                    INSERT INTO dp_phone_social_stories (account_id, media_url, media_type, caption)
                    VALUES (?, ?, 'image', '')
                ]], { aid, secondImg })
            end
        end
    end

    -- Semilla de pruebas para la cuenta del usuario (@pruebas): seguir a LSPD + oficiales y crear posts con imágenes si no tiene
    local userAcc = MySQL.single.await('SELECT id FROM dp_phone_social_accounts WHERE handle = ? LIMIT 1', { 'pruebas' })
    if userAcc and userAcc.id then
        local uid = tonumber(userAcc.id)
        for _, h in ipairs({ 'lspd_oficial', 'ems_ls', 'weazel_news', 'bennys_ls', 'lscustoms_ls' }) do
            local tid = officialIds[h]
            if tid and tid ~= uid then
                MySQL.insert.await('INSERT IGNORE INTO dp_phone_social_follows (follower_id, following_id) VALUES (?, ?)', { uid, tid })
            end
        end
        local uPosts = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_posts WHERE account_id = ? AND is_draft = 0', { uid }) or 0
        if uPosts == 0 then
            MySQL.insert.await([[
                INSERT INTO dp_phone_social_posts (account_id, title, content, mentions, rp_location, media_url, media_type)
                VALUES (?, '', ?, ?, ?, ?, 'image')
            ]], { uid, 'Probando mi nuevo deportivo por las colinas de Vinewood antes de bajar al centro. #LosSantos #TuningLS #Vinewood', '@bennys_ls @lscustoms_ls', 'Vinewood Hills', 'https://docs.fivem.net/vehicles/krieger.webp' })
            MySQL.insert.await([[
                INSERT INTO dp_phone_social_posts (account_id, title, content, mentions, rp_location, media_url, media_type)
                VALUES (?, '', ?, ?, ?, ?, 'image')
            ]], { uid, 'Tarde tranquila por Mirror Park preparando nuevos proyectos para la ciudad. #MirrorPark #LosSantos #VidaLS', '@weazel_news', 'Mirror Park', 'https://docs.fivem.net/vehicles/italigtb.webp' })
            MySQL.insert.await([[
                INSERT INTO dp_phone_social_posts (account_id, title, content, mentions, rp_location, media_url, media_type)
                VALUES (?, '', ?, ?, ?, ?, 'image')
            ]], { uid, '¡Nos vemos esta noche en el muelle de Del Perro! A ver quién trae el mejor coche. #Eventos #DelPerro #LosSantos', '@bennys_ls', 'Del Perro Pier', 'https://docs.fivem.net/vehicles/sultanrs.webp' })
        end
    end
end)

local function socialFetchAccountSummary(accId)
    local row = MySQL.single.await('SELECT id, handle, display_name, bio, avatar_url, banner_url, affiliation, rp_status, rp_location, account_mode, imei, email, job_badge, is_verified, is_private, pinned_achievements, created_at FROM dp_phone_social_accounts WHERE id = ? LIMIT 1', { accId })
    if not row then return nil end
    local followers = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_follows WHERE following_id = ?', { accId }) or 0
    local following = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_follows WHERE follower_id = ?', { accId }) or 0
    local postsCount = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_posts WHERE account_id = ? AND is_draft = 0', { accId }) or 0
    local mediaCount = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_posts WHERE account_id = ? AND is_draft = 0 AND media_url IS NOT NULL AND media_url <> ""', { accId }) or 0
    local likesReceived = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_likes l INNER JOIN dp_phone_social_posts p ON p.id = l.post_id WHERE p.account_id = ?', { accId }) or 0
    local storiesCount = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_stories WHERE account_id = ?', { accId }) or 0
    local commentsCount = MySQL.scalar.await('SELECT COUNT(*) FROM dp_phone_social_comments WHERE account_id = ?', { accId }) or 0

    -- Auto-verificación por requisitos mínimos (>= 10 seguidores y >= 5 posts)
    local verified = (tonumber(row.is_verified) == 1) or (followers >= 10 and postsCount >= 5)
    local pinned = {}
    if type(row.pinned_achievements) == 'string' and row.pinned_achievements ~= '' then
        local okP, dec = pcall(json.decode, row.pinned_achievements)
        if okP and type(dec) == 'table' then pinned = dec end
    end

    return {
        id = tonumber(row.id),
        handle = row.handle,
        displayName = row.display_name,
        bio = row.bio or '',
        avatarUrl = row.avatar_url or '',
        bannerUrl = row.banner_url or '',
        affiliation = row.affiliation or '',
        rpStatus = row.rp_status or '',
        rpLocation = row.rp_location or '',
        accountMode = row.account_mode or 'local',
        hasEmail = (row.email ~= nil and row.email ~= ''),
        email = row.email or '',
        jobBadge = row.job_badge or '',
        isVerified = verified,
        isPrivate = tonumber(row.is_private) == 1,
        followersCount = tonumber(followers) or 0,
        followingCount = tonumber(following) or 0,
        postsCount = tonumber(postsCount) or 0,
        likesReceived = tonumber(likesReceived) or 0,
        unlockedAchievements = socialGetAchievementsForAccount(accId, followers, postsCount, mediaCount, likesReceived, storiesCount, commentsCount),
        pinnedAchievements = pinned,
        createdAt = tostring(row.created_at or '')
    }
end

local function socialBuildBootstrap(src, imei)
    local cleanImei = tostring(imei or '')
    local sessions = {}
    local activeAccount = nil

    if cleanImei ~= '' then
        local sessRows = MySQL.query.await([[
            SELECT s.account_id, s.is_active
            FROM dp_phone_social_sessions s
            INNER JOIN dp_phone_social_accounts a ON a.id = s.account_id
            WHERE s.imei = ?
            ORDER BY s.is_active DESC, s.updated_at DESC
        ]], { cleanImei }) or {}

        for _, sr in ipairs(sessRows) do
            local summary = socialFetchAccountSummary(sr.account_id)
            if summary then
                summary.isActiveSession = tonumber(sr.is_active) == 1
                sessions[#sessions + 1] = summary
                if not activeAccount and summary.isActiveSession then
                    activeAccount = summary
                end
            end
        end
        if not activeAccount and #sessions > 0 then
            activeAccount = sessions[1]
            MySQL.update.await('UPDATE dp_phone_social_sessions SET is_active = 1 WHERE imei = ? AND account_id = ?', { cleanImei, activeAccount.id })
        end
    end

    local activeId = activeAccount and activeAccount.id or 0
    local followingMap = {}
    local bookmarkMap = {}
    if activeId > 0 then
        local fRows = MySQL.query.await('SELECT following_id FROM dp_phone_social_follows WHERE follower_id = ?', { activeId }) or {}
        for _, fr in ipairs(fRows) do
            followingMap[tonumber(fr.following_id)] = true
        end
        local bRows = MySQL.query.await('SELECT post_id FROM dp_phone_social_bookmarks WHERE account_id = ?', { activeId }) or {}
        for _, br in ipairs(bRows) do
            bookmarkMap[tonumber(br.post_id)] = true
        end
    end

    -- Posts públicos (o propios) + metadatos de autor, likes, comentarios y cita
    local rawPosts = MySQL.query.await([[
        SELECT p.*, a.handle, a.display_name, a.avatar_url, a.is_verified, a.is_private, a.job_badge,
               (SELECT COUNT(*) FROM dp_phone_social_likes l WHERE l.post_id = p.id) AS likes_count,
               (SELECT COUNT(*) FROM dp_phone_social_comments c WHERE c.post_id = p.id) AS comments_count,
               (SELECT COUNT(*) FROM dp_phone_social_posts r WHERE r.repost_of_id = p.id AND r.is_draft = 0) AS reposts_count,
               (SELECT reaction FROM dp_phone_social_likes l2 WHERE l2.post_id = p.id AND l2.account_id = ? LIMIT 1) AS my_reaction
        FROM dp_phone_social_posts p
        INNER JOIN dp_phone_social_accounts a ON a.id = p.account_id
        WHERE p.is_draft = 0
          AND (a.is_private = 0 OR p.account_id = ?)
        ORDER BY p.created_at DESC, p.id DESC
        LIMIT 80
    ]], { activeId, activeId }) or {}

    local posts = {}
    local postIds = {}
    for _, r in ipairs(rawPosts) do
        local pid = tonumber(r.id)
        postIds[#postIds + 1] = pid
        posts[#posts + 1] = {
            id = pid,
            accountId = tonumber(r.account_id),
            authorHandle = r.handle,
            authorName = r.display_name,
            authorAvatar = r.avatar_url or '',
            authorVerified = tonumber(r.is_verified) == 1,
            authorJobBadge = r.job_badge or '',
            isFollowingAuthor = followingMap[tonumber(r.account_id)] == true,
            title = r.title or '',
            content = r.content or '',
            mentions = r.mentions or '',
            rpLocation = r.rp_location or '',
            mediaUrl = r.media_url or '',
            mediaType = r.media_type or '',
            isBookmarked = bookmarkMap[pid] == true,
            quotePostId = r.quote_post_id and tonumber(r.quote_post_id) or nil,
            repostOfId = r.repost_of_id and tonumber(r.repost_of_id) or nil,
            likesCount = tonumber(r.likes_count) or 0,
            commentsCount = tonumber(r.comments_count) or 0,
            repostsCount = tonumber(r.reposts_count) or 0,
            myReaction = r.my_reaction or nil,
            createdAt = tostring(r.created_at or ''),
            comments = {}
        }
    end

    -- Cargar comentarios recientes de los posts listados en 1 sola consulta (sin N+1)
    if #postIds > 0 then
        local placeholders = {}
        for i = 1, #postIds do placeholders[i] = '?' end
        local cRows = MySQL.query.await(([[
            SELECT c.id, c.post_id, c.account_id, c.content, c.created_at,
                   a.handle, a.display_name, a.avatar_url, a.is_verified
            FROM dp_phone_social_comments c
            INNER JOIN dp_phone_social_accounts a ON a.id = c.account_id
            WHERE c.post_id IN (%s)
            ORDER BY c.created_at ASC
            LIMIT 300
        ]]):format(table.concat(placeholders, ',')), postIds) or {}

        local byPost = {}
        for _, cr in ipairs(cRows) do
            local pid = tonumber(cr.post_id)
            byPost[pid] = byPost[pid] or {}
            byPost[pid][#byPost[pid] + 1] = {
                id = tonumber(cr.id),
                postId = pid,
                accountId = tonumber(cr.account_id),
                authorHandle = cr.handle,
                authorName = cr.display_name,
                authorAvatar = cr.avatar_url or '',
                authorVerified = tonumber(cr.is_verified) == 1,
                content = cr.content or '',
                createdAt = tostring(cr.created_at or '')
            }
        end
        for _, p in ipairs(posts) do
            p.comments = byPost[p.id] or {}
        end
    end

    -- Historias activas (últimas 24h) + estado visto/no visto individual por historia
    local viewedStoryMap = {}
    if activeId > 0 then
        local vRows = MySQL.query.await('SELECT story_id FROM dp_phone_social_story_views WHERE account_id = ?', { activeId }) or {}
        for _, vr in ipairs(vRows) do
            viewedStoryMap[tonumber(vr.story_id)] = true
        end
    end

    local rawStories = MySQL.query.await([[
        SELECT s.*, a.handle, a.display_name, a.avatar_url, a.is_verified
        FROM dp_phone_social_stories s
        INNER JOIN dp_phone_social_accounts a ON a.id = s.account_id
        WHERE s.created_at >= (NOW() - INTERVAL 24 HOUR)
          AND (a.is_private = 0 OR s.account_id = ?)
        ORDER BY s.created_at ASC, s.id ASC
        LIMIT 80
    ]], { activeId }) or {}

    local stories = {}
    for _, sr in ipairs(rawStories) do
        local sid = tonumber(sr.account_id)
        local stId = tonumber(sr.id)
        stories[#stories + 1] = {
            id = stId,
            accountId = sid,
            authorHandle = sr.handle,
            authorName = sr.display_name,
            authorAvatar = sr.avatar_url or '',
            authorVerified = tonumber(sr.is_verified) == 1,
            isFollowing = followingMap[sid] == true or sid == activeId,
            isViewed = viewedStoryMap[stId] == true,
            mediaUrl = sr.media_url or '',
            mediaType = sr.media_type or 'image',
            createdAt = tostring(sr.created_at or '')
        }
    end

    -- Borradores de la cuenta activa
    local drafts = {}
    if activeId > 0 then
        local dRows = MySQL.query.await('SELECT id, title, content, mentions, media_url, media_type, created_at FROM dp_phone_social_posts WHERE account_id = ? AND is_draft = 1 ORDER BY id DESC LIMIT 20', { activeId }) or {}
        for _, dr in ipairs(dRows) do
            drafts[#drafts + 1] = {
                id = tonumber(dr.id),
                title = dr.title or '',
                content = dr.content or '',
                mentions = dr.mentions or '',
                mediaUrl = dr.media_url or '',
                mediaType = dr.media_type or '',
                createdAt = tostring(dr.created_at or '')
            }
        end
    end

    -- Directorio ligero de cuentas para búsqueda, menciones y sugerencias
    local rawUsers = MySQL.query.await([[
        SELECT a.id, a.handle, a.display_name, a.bio, a.avatar_url, a.banner_url, a.affiliation, a.rp_status, a.rp_location, a.job_badge, a.is_verified, a.is_private, a.pinned_achievements, a.created_at,
               (SELECT COUNT(*) FROM dp_phone_social_follows f WHERE f.following_id = a.id) AS followers_count,
               (SELECT COUNT(*) FROM dp_phone_social_follows f2 WHERE f2.follower_id = a.id) AS following_count,
               (SELECT COUNT(*) FROM dp_phone_social_posts p WHERE p.account_id = a.id AND p.is_draft = 0) AS posts_count
        FROM dp_phone_social_accounts a
        ORDER BY a.is_verified DESC, followers_count DESC, a.id DESC
        LIMIT 80
    ]]) or {}

    local users = {}
    for _, u in ipairs(rawUsers) do
        local uid = tonumber(u.id)
        local uPinned = {}
        if type(u.pinned_achievements) == 'string' and u.pinned_achievements ~= '' then
            local okP, dec = pcall(json.decode, u.pinned_achievements)
            if okP and type(dec) == 'table' then uPinned = dec end
        end
        users[#users + 1] = {
            id = uid,
            handle = u.handle,
            displayName = u.display_name,
            bio = u.bio or '',
            avatarUrl = u.avatar_url or '',
            bannerUrl = u.banner_url or '',
            affiliation = u.affiliation or '',
            rpStatus = u.rp_status or '',
            rpLocation = u.rp_location or '',
            jobBadge = u.job_badge or '',
            isVerified = tonumber(u.is_verified) == 1,
            isPrivate = tonumber(u.is_private) == 1,
            isFollowing = followingMap[uid] == true,
            followersCount = tonumber(u.followers_count) or 0,
            followingCount = tonumber(u.following_count) or 0,
            postsCount = tonumber(u.posts_count) or 0,
            pinnedAchievements = uPinned,
            createdAt = tostring(u.created_at or '')
        }
    end

    -- Correos disponibles en este IMEI para vincular rápido (columna real: a.email)
    local linkedEmails = {}
    if cleanImei ~= '' then
        local okMail, mRows = pcall(function()
            return MySQL.query.await([[
                SELECT a.email
                FROM dp_phone_mail_sessions s
                INNER JOIN dp_phone_mail_accounts a ON a.id = s.account_id
                WHERE s.imei = ?
            ]], { cleanImei }) or {}
        end)
        if okMail and type(mRows) == 'table' then
            for _, mr in ipairs(mRows) do
                if mr.email then linkedEmails[#linkedEmails + 1] = mr.email end
            end
        end
    end

    return {
        ok = true,
        activeAccount = activeAccount,
        sessions = sessions,
        posts = posts,
        stories = stories,
        drafts = drafts,
        users = users,
        availableEmails = linkedEmails
    }
end

lib.callback.register('dp-phone:server:socialBootstrap', function(src, data)
    local imei = type(data) == 'table' and data.imei or ''
    return socialBuildBootstrap(src, imei)
end)

lib.callback.register('dp-phone:server:socialRegister', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    local imei = tostring(data.imei or '')
    local mode = data.mode == 'email' and 'email' or 'local'
    local handle = socialSanitizeHandle(data.handle)
    local displayName = tostring(data.displayName or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 60)
    local bio = tostring(data.bio or ''):sub(1, 220)
    local email = mode == 'email' and tostring(data.email or ''):lower():gsub('%s+', ''):sub(1, 120) or nil
    local password = mode == 'email' and tostring(data.password or ''):sub(1, 120) or nil

    if #handle < 3 then
        return { ok = false, message = 'El usuario (@handle) debe tener al menos 3 caracteres válidos (letras, números o _).' }
    end
    if #displayName < 2 then displayName = handle end
    if mode == 'email' then
        if not email or not email:find('@', 1, true) then
            return { ok = false, message = 'Introduce un correo electrónico válido.' }
        end
        if not password or #password < 4 then
            return { ok = false, message = 'La contraseña debe tener al menos 4 caracteres.' }
        end
        local emailExists = MySQL.scalar.await('SELECT id FROM dp_phone_social_accounts WHERE email = ? LIMIT 1', { email })
        if emailExists then
            return { ok = false, message = 'Ese correo ya está vinculado a otra cuenta de Social.' }
        end
    end

    local exists = MySQL.scalar.await('SELECT id FROM dp_phone_social_accounts WHERE handle = ? LIMIT 1', { handle })
    if exists then
        return { ok = false, message = 'Ese nombre de usuario (@' .. handle .. ') ya está en uso.' }
    end

    local jobBadge = socialGetJobBadge(Player)
    local accId = MySQL.insert.await([[
        INSERT INTO dp_phone_social_accounts (handle, display_name, bio, account_mode, imei, email, password, job_badge)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ]], { handle, displayName, bio, mode, mode == 'local' and imei or nil, email, password, jobBadge })

    if not accId then return { ok = false, message = 'No se pudo crear la cuenta.' } end

    if imei ~= '' then
        MySQL.update.await('UPDATE dp_phone_social_sessions SET is_active = 0 WHERE imei = ?', { imei })
        MySQL.insert.await('INSERT INTO dp_phone_social_sessions (imei, account_id, is_active) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE is_active = 1', { imei, accId })
    end

    local payload = socialBuildBootstrap(src, imei)
    payload.toast = 'Cuenta @' .. handle .. ' creada correctamente.'
    return payload
end)

lib.callback.register('dp-phone:server:socialLogin', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local imei = tostring(data.imei or '')
    local identifier = tostring(data.email or ''):lower():gsub('%s+', '')
    local password = tostring(data.password or '')
    if identifier == '' or password == '' then
        return { ok = false, message = 'Introduce correo y contraseña.' }
    end

    local row = MySQL.single.await('SELECT id, handle, password FROM dp_phone_social_accounts WHERE (email = ? OR handle = ?) AND account_mode = "email" LIMIT 1', { identifier, socialSanitizeHandle(identifier) })
    if not row then
        return { ok = false, message = 'No existe ninguna cuenta con correo asociada a esos datos.' }
    end
    if tostring(row.password or '') ~= password then
        return { ok = false, message = 'Contraseña incorrecta.' }
    end

    if imei ~= '' then
        MySQL.update.await('UPDATE dp_phone_social_sessions SET is_active = 0 WHERE imei = ?', { imei })
        MySQL.insert.await('INSERT INTO dp_phone_social_sessions (imei, account_id, is_active) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE is_active = 1', { imei, row.id })
    end

    local payload = socialBuildBootstrap(src, imei)
    payload.toast = 'Sesión iniciada como @' .. row.handle
    return payload
end)

lib.callback.register('dp-phone:server:socialSwitchAccount', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local imei = tostring(data.imei or '')
    local accountId = tonumber(data.accountId) or 0
    if imei == '' or accountId <= 0 then return { ok = false } end
    MySQL.update.await('UPDATE dp_phone_social_sessions SET is_active = 0 WHERE imei = ?', { imei })
    MySQL.update.await('UPDATE dp_phone_social_sessions SET is_active = 1 WHERE imei = ? AND account_id = ?', { imei, accountId })
    return socialBuildBootstrap(src, imei)
end)

lib.callback.register('dp-phone:server:socialLogout', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local imei = tostring(data.imei or '')
    local accountId = tonumber(data.accountId) or 0
    if imei == '' or accountId <= 0 then return { ok = false } end
    MySQL.query.await('DELETE FROM dp_phone_social_sessions WHERE imei = ? AND account_id = ?', { imei, accountId })
    return socialBuildBootstrap(src, imei)
end)

lib.callback.register('dp-phone:server:socialCreatePost', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local imei = tostring(data.imei or '')
    local accountId = tonumber(data.accountId) or 0
    local title = tostring(data.title or ''):sub(1, 140)
    local content = tostring(data.content or ''):sub(1, 1200)
    local mentions = tostring(data.mentions or ''):sub(1, 250)
    local rpLocation = tostring(data.rpLocation or ''):sub(1, 80)
    local mediaUrl = tostring(data.mediaUrl or '')
    local mediaType = mediaUrl ~= '' and (data.mediaType == 'video' and 'video' or 'image') or nil
    local isDraft = data.isDraft and 1 or 0
    local draftId = tonumber(data.draftId) or 0
    local quotePostId = tonumber(data.quotePostId) or nil

    if accountId <= 0 then return { ok = false, message = 'Inicia sesión primero.' } end
    if content == '' and mediaUrl == '' and title == '' then
        return { ok = false, message = 'Añade texto, título o multimedia.' }
    end

    if draftId > 0 then
        MySQL.update.await([[
            UPDATE dp_phone_social_posts
            SET title = ?, content = ?, mentions = ?, rp_location = ?, media_url = ?, media_type = ?, is_draft = ?
            WHERE id = ? AND account_id = ?
        ]], { title, content, mentions, rpLocation, mediaUrl ~= '' and mediaUrl or nil, mediaType, isDraft, draftId, accountId })
    else
        MySQL.insert.await([[
            INSERT INTO dp_phone_social_posts (account_id, title, content, mentions, rp_location, media_url, media_type, quote_post_id, is_draft)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ]], { accountId, title, content, mentions, rpLocation, mediaUrl ~= '' and mediaUrl or nil, mediaType, quotePostId, isDraft })
    end

    if isDraft == 0 then
        TriggerClientEvent('dp-phone:client:socialNewPost', -1, { accountId = accountId })
    end

    local payload = socialBuildBootstrap(src, imei)
    payload.toast = isDraft == 1 and 'Guardado en borradores.' or 'Publicación compartida en el muro.'
    return payload
end)

lib.callback.register('dp-phone:server:socialDeleteDraft', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    MySQL.query.await('DELETE FROM dp_phone_social_posts WHERE id = ? AND account_id = ? AND is_draft = 1', { tonumber(data.draftId) or 0, tonumber(data.accountId) or 0 })
    return socialBuildBootstrap(src, data.imei)
end)

lib.callback.register('dp-phone:server:socialToggleLike', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local postId = tonumber(data.postId) or 0
    local accountId = tonumber(data.accountId) or 0
    local reaction = tostring(data.reaction or 'like'):sub(1, 16)
    if postId <= 0 or accountId <= 0 then return { ok = false } end

    local existing = MySQL.single.await('SELECT reaction FROM dp_phone_social_likes WHERE post_id = ? AND account_id = ? LIMIT 1', { postId, accountId })
    if existing and existing.reaction == reaction then
        MySQL.query.await('DELETE FROM dp_phone_social_likes WHERE post_id = ? AND account_id = ?', { postId, accountId })
    else
        MySQL.insert.await('INSERT INTO dp_phone_social_likes (post_id, account_id, reaction) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE reaction = VALUES(reaction)', { postId, accountId, reaction })
    end
    return socialBuildBootstrap(src, data.imei)
end)

lib.callback.register('dp-phone:server:socialAddComment', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local postId = tonumber(data.postId) or 0
    local accountId = tonumber(data.accountId) or 0
    local content = tostring(data.content or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 500)
    if postId <= 0 or accountId <= 0 or content == '' then return { ok = false, message = 'Escribe un comentario.' } end
    MySQL.insert.await('INSERT INTO dp_phone_social_comments (post_id, account_id, content) VALUES (?, ?, ?)', { postId, accountId, content })
    return socialBuildBootstrap(src, data.imei)
end)

lib.callback.register('dp-phone:server:socialRepost', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local postId = tonumber(data.postId) or 0
    local accountId = tonumber(data.accountId) or 0
    if postId <= 0 or accountId <= 0 then return { ok = false } end
    local orig = MySQL.single.await('SELECT title, content, mentions, media_url, media_type FROM dp_phone_social_posts WHERE id = ? AND is_draft = 0 LIMIT 1', { postId })
    if not orig then return { ok = false } end
    MySQL.insert.await([[
        INSERT INTO dp_phone_social_posts (account_id, title, content, mentions, media_url, media_type, repost_of_id, is_draft)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0)
    ]], { accountId, orig.title or '', orig.content or '', orig.mentions or '', orig.media_url, orig.media_type, postId })
    TriggerClientEvent('dp-phone:client:socialNewPost', -1, { accountId = accountId })
    local payload = socialBuildBootstrap(src, data.imei)
    payload.toast = 'Publicación reposteada en tu perfil.'
    return payload
end)

lib.callback.register('dp-phone:server:socialToggleFollow', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local followerId = tonumber(data.accountId) or 0
    local targetId = tonumber(data.targetAccountId) or 0
    if followerId <= 0 or targetId <= 0 or followerId == targetId then return { ok = false } end
    local exists = MySQL.scalar.await('SELECT 1 FROM dp_phone_social_follows WHERE follower_id = ? AND following_id = ? LIMIT 1', { followerId, targetId })
    if exists then
        MySQL.query.await('DELETE FROM dp_phone_social_follows WHERE follower_id = ? AND following_id = ?', { followerId, targetId })
    else
        MySQL.insert.await('INSERT IGNORE INTO dp_phone_social_follows (follower_id, following_id) VALUES (?, ?)', { followerId, targetId })
    end
    return socialBuildBootstrap(src, data.imei)
end)

lib.callback.register('dp-phone:server:socialAddStory', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local accountId = tonumber(data.accountId) or 0
    local mediaUrl = tostring(data.mediaUrl or '')
    local mediaType = data.mediaType == 'video' and 'video' or 'image'
    if accountId <= 0 or mediaUrl == '' then return { ok = false, message = 'Selecciona una foto o vídeo.' } end
    MySQL.insert.await('INSERT INTO dp_phone_social_stories (account_id, media_url, media_type, caption) VALUES (?, ?, ?, "")', { accountId, mediaUrl, mediaType })
    TriggerClientEvent('dp-phone:client:socialNewPost', -1, { accountId = accountId, isStory = true })
    local payload = socialBuildBootstrap(src, data.imei)
    payload.toast = 'Historia publicada por 24 horas.'
    return payload
end)

lib.callback.register('dp-phone:server:socialMarkStoryViewed', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local storyId = tonumber(data.storyId) or 0
    local accountId = tonumber(data.accountId) or 0
    if storyId <= 0 or accountId <= 0 then return { ok = false } end
    MySQL.insert.await('INSERT IGNORE INTO dp_phone_social_story_views (story_id, account_id) VALUES (?, ?)', { storyId, accountId })
    return { ok = true }
end)

lib.callback.register('dp-phone:server:socialUpdateProfile', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    local accountId = tonumber(data.accountId) or 0
    if accountId <= 0 then return { ok = false } end

    local displayName = tostring(data.displayName or ''):gsub('^%s+', ''):gsub('%s+$', ''):sub(1, 60)
    local bio = tostring(data.bio or ''):sub(1, 220)
    local avatarUrl = tostring(data.avatarUrl or '')
    local bannerUrl = tostring(data.bannerUrl or '')
    local affiliation = tostring(data.affiliation or ''):sub(1, 80)
    local rpStatus = tostring(data.rpStatus or ''):sub(1, 80)
    local rpLocation = tostring(data.rpLocation or ''):sub(1, 80)
    local isPrivate = data.isPrivate and 1 or 0
    local jobBadge = socialGetJobBadge(Player)
    local pinnedJson = nil
    if type(data.pinnedAchievements) == 'table' then
        pinnedJson = json.encode(data.pinnedAchievements)
    end

    if data.linkEmailAction == 'link' then
        local email = tostring(data.email or ''):lower():gsub('%s+', ''):sub(1, 120)
        local pass = tostring(data.password or ''):sub(1, 120)
        if not email:find('@', 1, true) or #pass < 4 then
            return { ok = false, message = 'Introduce un correo válido y contraseña de mínimo 4 caracteres.' }
        end
        local taken = MySQL.scalar.await('SELECT id FROM dp_phone_social_accounts WHERE email = ? AND id <> ? LIMIT 1', { email, accountId })
        if taken then return { ok = false, message = 'Ese correo ya está vinculado a otra cuenta.' } end
        MySQL.update.await('UPDATE dp_phone_social_accounts SET account_mode = "email", email = ?, password = ? WHERE id = ?', { email, pass, accountId })
    elseif data.linkEmailAction == 'unlink' then
        MySQL.update.await('UPDATE dp_phone_social_accounts SET account_mode = "local", email = NULL, password = NULL, imei = ? WHERE id = ?', { tostring(data.imei or ''), accountId })
    elseif data.pinnedOnly then
        MySQL.update.await('UPDATE dp_phone_social_accounts SET pinned_achievements = ? WHERE id = ?', { pinnedJson, accountId })
    else
        MySQL.update.await([[
            UPDATE dp_phone_social_accounts
            SET display_name = COALESCE(NULLIF(?, ''), display_name),
                bio = ?,
                avatar_url = ?,
                banner_url = ?,
                affiliation = ?,
                rp_status = ?,
                rp_location = ?,
                is_private = ?,
                job_badge = IF(? <> '', ?, job_badge),
                pinned_achievements = COALESCE(?, pinned_achievements)
            WHERE id = ?
        ]], { displayName, bio, avatarUrl ~= '' and avatarUrl or nil, bannerUrl ~= '' and bannerUrl or nil, affiliation, rpStatus, rpLocation, isPrivate, jobBadge, jobBadge, pinnedJson, accountId })
    end

    local payload = socialBuildBootstrap(src, data.imei)
    payload.toast = 'Perfil actualizado.'
    return payload
end)

lib.callback.register('dp-phone:server:socialToggleBookmark', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local accountId = tonumber(data.accountId) or 0
    local postId = tonumber(data.postId) or 0
    if accountId <= 0 or postId <= 0 then return { ok = false } end
    local exists = MySQL.scalar.await('SELECT 1 FROM dp_phone_social_bookmarks WHERE account_id = ? AND post_id = ? LIMIT 1', { accountId, postId })
    if exists then
        MySQL.query.await('DELETE FROM dp_phone_social_bookmarks WHERE account_id = ? AND post_id = ?', { accountId, postId })
    else
        MySQL.insert.await('INSERT IGNORE INTO dp_phone_social_bookmarks (account_id, post_id) VALUES (?, ?)', { accountId, postId })
    end
    return socialBuildBootstrap(src, data.imei)
end)

lib.callback.register('dp-phone:server:socialReportPost', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    MySQL.insert.await('INSERT INTO dp_phone_social_reports (post_id, reporter_account_id, reason) VALUES (?, ?, ?)', {
        tonumber(data.postId) or 0,
        tonumber(data.accountId) or 0,
        tostring(data.reason or 'Contenido inapropiado'):sub(1, 160)
    })
    return { ok = true, toast = 'Publicación denunciada para revisión.' }
end)

lib.callback.register('dp-phone:server:socialSaveToGallery', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local imei = tostring(data.imei or '')
    local url = tostring(data.mediaUrl or '')
    if imei == '' or url == '' then return { ok = false } end
    MySQL.insert.await('INSERT INTO dp_phone_gallery (imei, image_url) VALUES (?, ?)', { imei, url })
    return { ok = true, toast = 'Guardado en tu Galería.' }
end)

-- Comando de administración para verificar / quitar verificado a cualquier cuenta de Social
QBCore.Commands.Add('dp_social_verify', 'Verificar o quitar verificado a una cuenta de Social (Admin)', {
    { name = 'handle', help = 'Usuario sin @ (ej. lspd_oficial)' },
    { name = 'estado', help = '1 = verificar, 0 = quitar' }
}, true, function(source, args)
    local handle = socialSanitizeHandle(args[1])
    local state = tonumber(args[2] or 1) == 0 and 0 or 1
    if handle == '' then return end
    local updated = MySQL.update.await('UPDATE dp_phone_social_accounts SET is_verified = ? WHERE handle = ?', { state, handle })
    if source > 0 then
        TriggerClientEvent('QBCore:Notify', source, updated > 0 and ('Cuenta @' .. handle .. (state == 1 and ' verificada.' or ' sin verificación.')) or 'Usuario no encontrado.', updated > 0 and 'success' or 'error')
    end
end, 'admin')
