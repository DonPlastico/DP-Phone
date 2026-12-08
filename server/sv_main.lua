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
    ActivePhone[src] = nil
    UnlockedPhones[src] = nil
    RateLimits[src] = nil
    SnakeSessions[src] = nil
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
            `image_url` TEXT NOT NULL,
            `is_favorite` tinyint(1) DEFAULT 0,
            `date` timestamp NULL DEFAULT current_timestamp(),
            PRIMARY KEY (`id`),
            KEY `idx_gallery_imei` (`imei`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

    if not columnExists('dp_phone_gallery', 'is_favorite') then
        MySQL.query.await('ALTER TABLE `dp_phone_gallery` ADD COLUMN `is_favorite` tinyint(1) DEFAULT 0')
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

    local galleryUrlType = MySQL.scalar.await([[
        SELECT DATA_TYPE FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_gallery' AND COLUMN_NAME = 'image_url'
    ]])
    if galleryUrlType and tostring(galleryUrlType):lower() ~= 'text' then
        MySQL.query.await('ALTER TABLE `dp_phone_gallery` MODIFY `image_url` TEXT NOT NULL')
        print("^2[DP-Phone] ^7Columna 'dp_phone_gallery.image_url' actualizada a TEXT.^0")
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
    -- Índice para cargar rápido una conversación entre dos números
    if (MySQL.scalar.await([[
        SELECT COUNT(*) FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_messages' AND INDEX_NAME = 'idx_messages_pair'
    ]]) or 0) == 0 then
        MySQL.query.await('ALTER TABLE `dp_phone_messages` ADD KEY `idx_messages_pair` (`sim_number`, `target_number`)')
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
-- SISTEMA DE RANKING VÍBORA (SNAKE)
-- ==========================================================
lib.callback.register('dp-phone:server:getSnakeRanking', function(source, imei)
    local userData = nil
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
        user = userData
    }
end)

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
                print(('^1[DP-Phone] Error pidiendo URL de subida de audio a Fivemanage (HTTP %s): %s^0'):format(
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
                print(('^1[DP-Phone] Respuesta inválida al solicitar URL de subida de audio: %s^0'):format(
                    resBody:sub(1, 500)))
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
local function findOnlineByNumber(number)
    local imei = MySQL.scalar.await('SELECT imei FROM dp_phone_sim WHERE sim_number = ? AND activated = 1 LIMIT 1',
        {number})
    if not imei then
        return nil
    end
    for _, playerSrc in pairs(QBCore.Functions.GetPlayers()) do
        if findPhoneItem(playerSrc, imei) then
            return playerSrc, imei
        end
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
        MySQL.insert.await(
            'INSERT IGNORE INTO dp_phone_profiles (citizenid, first_name, last_name) VALUES (?, ?, ?)',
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
    local avatarUrl = rawAvatar and
        (rawAvatar:match('^https://') or rawAvatar:match('^http://')) and rawAvatar or nil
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
    return {
        number = number,
        contacts = contacts,
        blackout = currentBlackout
    }
end)

local TEST_UNKNOWN_SENDERS = {
    { number = '555-0199-104', name = '555-0199-104' },
    { number = '555-0184-219', name = '555-0184-219' },
    { number = '555-0172-883', name = '555-0172-883' },
    { number = '555-0165-410', name = '555-0165-410' }
}

local TEST_RANDOM_MESSAGES = {
    'Oye, ¿sigues disponible por la zona ahora mismo?',
    'Acabo de pasar por el taller y me acordé de ti.',
    '¿Me confirmas a qué hora quedamos al final?',
    'Te dejé un aviso pendiente hace un rato, revísalo cuando puedas.',
    '¡Qué locura de tarde por aquí! Todo en orden por ahora.',
    '¿Tienes un momento para hablar rápido?'
}

lib.callback.register('dp-phone:server:buildTestMessage', function(src, mode)
    local myNumber = getActiveNumber(src)
    if not myNumber then
        return { ok = false, message = 'Necesitas una SIM activa.' }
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
        ]], { myNumber })

        if groupRow then
            local senderRow = MySQL.single.await([[
                SELECT member_number, name FROM dp_phone_message_group_members
                WHERE group_id = ? AND BINARY member_number <> BINARY ?
                ORDER BY RAND() LIMIT 1
            ]], { groupRow.id, myNumber }) or { member_number = '555-0182-101', name = 'Sofía Ruiz' }

            local insertId = MySQL.insert.await([[
                INSERT INTO dp_phone_message_group_messages
                    (group_id, sender_number, sender_name, message, delivery_status, created_at)
                VALUES (?, ?, ?, ?, 'sent', NOW())
            ]], { groupRow.id, senderRow.member_number, senderRow.name, text })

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
    local contacts = MySQL.query.await(
        'SELECT name, number FROM dp_phone_contacts WHERE sim_number = ? LIMIT 100',
        { myNumber }
    ) or {}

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
    ]], { senderNumber, myNumber, text })

    if not insertId then
        return { ok = false, message = 'No se pudo guardar el mensaje en la base de datos.' }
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
        local exists = MySQL.scalar.await(
            'SELECT 1 FROM dp_phone_contacts WHERE id = ? AND sim_number = ? LIMIT 1',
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
            ('SELECT group_id, member_number, name, role, avatar_url FROM dp_phone_message_group_members WHERE group_id IN (%s) AND is_owner = 0 ORDER BY id ASC')
                :format(table.concat(placeholders, ',')), groupIds) or {}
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
    MySQL.update.await('UPDATE dp_phone_messages SET is_read = 1, is_delivered = 1 WHERE sim_number = ? AND target_number = ? AND is_read = 0',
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
    if not numberExists(to) then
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
        name = contactName(number, myNumber)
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
    for _, pSrc in pairs(QBCore.Functions.GetPlayers()) do
        if findPhoneItem(pSrc, targetImei) then
            return pSrc
        end
    end
    return nil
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
    if not targetSrc or not targetImei then
        return {
            ok = false,
            message = 'El jugador no está conectado o no tiene su SIM activa.'
        }
    end

    local mediaRows = MySQL.query.await([[
        SELECT g.* FROM dp_phone_gallery g
        JOIN dp_phone_album_items ai ON ai.media_id = g.id
        WHERE ai.album_id = ? AND g.imei = ?
    ]], {albumId, myImei}) or {}

    nextAlbumInviteId = nextAlbumInviteId + 1
    local inviteId = nextAlbumInviteId
    PendingAlbumInvites[inviteId] = {
        id = inviteId,
        fromSrc = source,
        fromImei = myImei,
        targetSrc = targetSrc,
        targetImei = targetImei,
        albumRow = albumRow,
        mediaRows = mediaRows,
        mode = mode
    }

    TriggerClientEvent('dp-phone:client:galleryAlbumInvite', targetSrc, {
        inviteId = inviteId,
        title = albumRow.title,
        description = albumRow.description or '',
        color = albumRow.color or '#e5a93c',
        mode = mode,
        count = #mediaRows
    })

    return {
        ok = true
    }
end)

lib.callback.register('dp-phone:server:respondGalleryAlbumInvite', function(source, data)
    if type(data) ~= 'table' then
        return {
            ok = false
        }
    end
    local inviteId = tonumber(data.inviteId)
    local inv = inviteId and PendingAlbumInvites[inviteId]
    if not inv or inv.targetSrc ~= source then
        return {
            ok = false
        }
    end
    PendingAlbumInvites[inviteId] = nil

    if data.accept ~= true then
        return {
            ok = true,
            accepted = false
        }
    end

    local targetImei = inv.targetImei
    local isCollab = inv.mode == 'collab' and 1 or 0
    local newAlbumId = MySQL.insert.await([[
        INSERT INTO dp_phone_albums (imei, title, description, color, is_collaborative, shared_from)
        VALUES (?, ?, ?, ?, ?, ?)
    ]], {targetImei, inv.albumRow.title, inv.albumRow.description or '', inv.albumRow.color or '#e5a93c', isCollab,
         inv.fromImei})

    if not newAlbumId then
        return {
            ok = false
        }
    end
    newAlbumId = tonumber(newAlbumId)

    for _, mr in ipairs(inv.mediaRows or {}) do
        local copiedMediaId = MySQL.insert.await(
            'INSERT INTO dp_phone_gallery (imei, image_url, is_favorite) VALUES (?, ?, 0)', {targetImei, mr.image_url})
        if copiedMediaId then
            MySQL.query.await('INSERT IGNORE INTO dp_phone_album_items (album_id, media_id) VALUES (?, ?)',
                {newAlbumId, tonumber(copiedMediaId)})
        end
    end

    if isCollab == 1 then
        MySQL.update.await('UPDATE dp_phone_albums SET is_collaborative = 1 WHERE id = ? AND imei = ?',
            {tonumber(inv.albumRow.id), inv.fromImei})
        MySQL.query.await([[
            INSERT INTO dp_phone_album_collab_links (source_imei, source_album_id, target_imei, target_album_id)
            VALUES (?, ?, ?, ?)
        ]], {inv.fromImei, tonumber(inv.albumRow.id), targetImei, newAlbumId})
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
            `bio` varchar(140) NOT NULL DEFAULT '',
            `badge` varchar(40) NOT NULL DEFAULT 'MODO FANTASMA ACTIVO',
            `ephemeral_hours` int(11) NOT NULL DEFAULT 24,
            `created_at` timestamp NULL DEFAULT current_timestamp(),
            `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_dc_profile_citizen` (`citizenid`),
            UNIQUE KEY `uq_dc_profile_alias` (`alias`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    ]])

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
local function dcGetProfile(src)
    if not getUsableActiveImei(src) then
        return nil, 'Desbloquea el móvil para usar DarkChat.'
    end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player then
        return nil, 'Jugador no válido.'
    end
    local citizenid = Player.PlayerData.citizenid
    local profile = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE citizenid = ? LIMIT 1',
        {citizenid})
    if profile then
        return profile
    end
    MySQL.insert.await('INSERT IGNORE INTO dp_phone_darkchat_profiles (citizenid, alias) VALUES (?, ?)',
        {citizenid, dcGenerateAlias()})
    profile = MySQL.single.await('SELECT * FROM dp_phone_darkchat_profiles WHERE citizenid = ? LIMIT 1', {citizenid})
    if not profile then
        return nil, 'No se pudo crear tu perfil. Inténtalo de nuevo.'
    end
    return profile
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
        local profile, err = dcGetProfile(src)
        if not profile then
            return {
                ok = false,
                message = err or 'No disponible.'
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
dcRegister('dcBootstrap', function(_, profile)
    local chats = {}
    local rows = MySQL.query.await(DC_CHAT_SELECT ..
                                       ' WHERE m.profile_id = ? ORDER BY COALESCE(last_ts, created_ts) DESC, c.id DESC',
        {profile.id}) or {}
    for _, row in ipairs(rows) do
        chats[#chats + 1] = dcChatToClient(row, profile)
    end
    return {
        ok = true,
        profile = dcProfileToClient(profile),
        chats = chats,
        broadcasts = dcGetBroadcasts(profile)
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
