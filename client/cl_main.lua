if not lib then
    return
end

local QBCore = exports['qb-core']:GetCoreObject()
local PlayerData = {}

-- ==========================================
-- VARIABLE GLOBAL PARA ALTERNAR MODO
-- true = forzar Tablet | false = forzar Móvil
-- ==========================================
local ForceTabletMode = true

isPhoneOpen = false
scheduledRestartAt = 0
local hasLoadedUi = false
local currentAnimDict = nil -- Se guardará la animación actual (móvil o tablet)
local phone = nil

local PhoneData = {
    settings = {},
    installed_apps = {},
    phone_number = "",
    is_booted = false
}

-- Tabla para guardar los IMEI que ya han arrancado
local bootedPhones = {}

-- ==========================================
-- CÁMARA DEL MÓVIL (cámara scripteada con zoom y giro arrastrando)
-- Mientras la app de cámara está abierta se ve el mundo desde la cabeza del personaje.
--  · Arrastrar con clic izquierdo dentro del visor  -> gira la cámara (cameraDrag)
--  · Rueda del ratón / botones 0.5x..20x            -> zoom suave (cameraZoom)
--  · WASD sigue funcionando y avanza hacia donde mira la cámara
-- ==========================================
local isTypingInPhone = false -- true mientras hay un campo de texto con el foco (se bloquea el movimiento)

local phoneCam = nil
local phoneCamActive = false
local phoneCamDragging = false
local phoneCamYaw, phoneCamPitch = 0.0, 0.0
local phoneCamZoom, phoneCamZoomTarget = 1.0, 1.0
local phoneCamDragCursor = nil -- posición del cursor al empezar a arrastrar (para devolverlo ahí al soltar)

local function camCfg(key, default)
    local value = Config.camera and Config.camera[key]
    if value == nil then
        return default
    end
    return value
end

local function clamp(v, lo, hi)
    return math.max(lo, math.min(hi, v))
end

local function normalizeAngle(a)
    a = a % 360.0
    if a > 180.0 then
        a = a - 360.0
    end
    return a
end

local phoneCamFacing = 'back' -- 'back' | 'front'

local function getMinCamZoom()
    if phoneCamFacing == 'front' then
        return 1.0
    end
    return camCfg('zoomMin', 0.5)
end

local function getMaxCamZoom()
    if phoneCamFacing == 'front' then
        return 2.0
    end
    return camCfg('zoomMax', 20.0)
end

-- Zoom 1x = baseFov. Zoom real de lente: el campo de visión se reduce de forma proporcional.
local function zoomToFov(zoom)
    local half = math.rad(camCfg('baseFov', 50.0)) * 0.5
    return math.deg(2.0 * math.atan(math.tan(half) / zoom))
end

local function rotToDir(pitch, yaw)
    local p, y = math.rad(pitch), math.rad(yaw)
    return vec3(-math.sin(y) * math.cos(p), math.cos(y) * math.cos(p), math.sin(p))
end

local function getPhoneCamPos(ped)
    if phoneCamFacing == 'front' then
        -- Un poco más cerca de la cara para verla con claridad y lo que hay junto al personaje
        return GetOffsetFromEntityInWorldCoords(ped, 0.14, 0.56, 0.62)
    end

    local isTablet = ForceTabletMode
    local cfg = isTablet and Config.tablet or Config.phone
    local basePos = isTablet and (cfg.pos or vec3(0.010, -0.005, -0.040)) or (cfg.pos or vec3(0.006, 0.000, 0.000))
    local lensAdvance = camCfg('lensAdvance', isTablet and 0.06 or 0.04)

    if phone and DoesEntityExist(phone) then
        -- Desplazamos ligeramente hacia delante en la dirección de la cámara para no cortar el cristal del prop
        local worldPos = GetEntityCoords(phone)
        return worldPos + rotToDir(phoneCamPitch, phoneCamYaw) * lensAdvance
    end

    local handPos = GetPedBoneCoords(ped, GetPedBoneIndex(ped, 28422), basePos.x, basePos.y, basePos.z)
    return handPos + rotToDir(phoneCamPitch, phoneCamYaw) * lensAdvance
end

local function setPhonePropVisible(visible)
    if phone and DoesEntityExist(phone) then
        SetEntityVisible(phone, visible, false)
    end
end

-- Coloca la cámara (coordenadas sueltas: no dependemos de que el native acepte vectores)
local function applyPhoneCamTransform(ped)
    local pos = getPhoneCamPos(ped)
    SetCamCoord(phoneCam, pos.x, pos.y, pos.z)

    if phoneCamFacing == 'front' then
        local headPos = GetPedBoneCoords(ped, 31086, 0.0, 0.0, 0.04)
        TaskLookAtCoord(ped, pos.x, pos.y, pos.z, 500, 2048, 3)
        local dir = headPos - pos
        local dist = math.sqrt(dir.x * dir.x + dir.y * dir.y)
        local yaw = math.deg(math.atan(-dir.x, dir.y)) % 360.0
        local pitch = clamp(math.deg(math.atan(dir.z, dist)), -80.0, 80.0)
        SetCamRot(phoneCam, pitch, 0.0, yaw, 2)
    else
        SetCamRot(phoneCam, phoneCamPitch, 0.0, phoneCamYaw, 2)
    end
end

-- PLAN B: si otro recurso no deja usar cámaras propias, pasamos a primera persona normal
-- (así al menos no te ves a ti mismo; el zoom y el giro arrastrando no funcionarán).
local fallbackViewMode = nil -- { vehicle = bool, mode = number }

local function startFirstPersonFallback()
    if fallbackViewMode then
        return
    end
    local inVehicle = IsPedInAnyVehicle(cache.ped, false)
    fallbackViewMode = {
        vehicle = inVehicle,
        mode = inVehicle and GetFollowVehicleCamViewMode() or GetFollowPedCamViewMode()
    }
    if inVehicle then
        SetFollowVehicleCamViewMode(4)
    else
        SetFollowPedCamViewMode(4)
    end
end

local function stopFirstPersonFallback()
    if not fallbackViewMode then
        return
    end
    if IsPedInAnyVehicle(cache.ped, false) then
        SetFollowVehicleCamViewMode(fallbackViewMode.vehicle and fallbackViewMode.mode or 1)
    else
        SetFollowPedCamViewMode(fallbackViewMode.vehicle and 1 or fallbackViewMode.mode)
    end
    fallbackViewMode = nil
end

local function stopPhoneCam()
    stopFirstPersonFallback()
    if not phoneCamActive then
        return
    end
    phoneCamActive = false
    phoneCamDragging = false
    phoneCamDragCursor = nil
    phoneCamFacing = 'back'

    if phoneCam then
        RenderScriptCams(false, false, 0, true, false)
        if DoesCamExist(phoneCam) then
            DestroyCam(phoneCam, false)
        end
        phoneCam = nil
    end

    -- Dejamos la cámara normal detrás del personaje, mirando hacia donde apuntaba el móvil
    if not IsPedInAnyVehicle(cache.ped, false) then
        SetGameplayCamRelativeHeading(0.0)
    end

    setPhonePropVisible(true)
end

local function startPhoneCam()
    if phoneCamActive then
        return
    end
    if Config.camera and Config.camera.firstPerson == false then
        return
    end

    local ped = cache.ped
    local rot = GetGameplayCamRot(2)
    phoneCamPitch = clamp(rot.x, -80.0, 80.0)
    phoneCamYaw = rot.z % 360.0
    phoneCamZoom, phoneCamZoomTarget = 1.0, 1.0
    phoneCamDragging = false
    phoneCamFacing = 'back'

    if not IsPedInAnyVehicle(ped, false) then
        SetEntityHeading(ped, phoneCamYaw)
    end

    phoneCam = CreateCam('DEFAULT_SCRIPTED_CAMERA', true)
    SetCamFov(phoneCam, zoomToFov(1.0))
    applyPhoneCamTransform(ped)
    SetCamActive(phoneCam, true)
    RenderScriptCams(true, false, 0, true, false)
    phoneCamActive = true

    -- Mantenemos el prop visible para que la cámara salga desde su posición real
    setPhonePropVisible(true)

    if Config.debug then
        local p = GetCamCoord(phoneCam)
        print(('^3[DP-Phone] ^7Cámara del móvil activada (cam %s) en %.2f, %.2f, %.2f mirando a %.0fº^0'):format(
            tostring(phoneCam), p.x, p.y, p.z, phoneCamYaw))
    end

    CreateThread(function()
        local fov1x = zoomToFov(1.0)
        local zoomSmoothness = camCfg('zoomSmoothness', 12.0)
        local dragBaseSens = camCfg('dragSensitivity', 8.0)
        local lastAppliedFov = -1.0
        local frameTick = 0
        local inVehicle = false
        local takeovers = 0
        while phoneCamActive and phoneCam do
            local ped = cache.ped
            frameTick = frameTick + 1

            -- Comprobaciones menos críticas cada 10 frames (~150ms) para bajar el consumo de resmon
            if frameTick % 10 == 1 then
                inVehicle = IsPedInAnyVehicle(ped, false)
                if IsEntityDead(ped) then
                    stopPhoneCam()
                    break
                end
                if not fallbackViewMode and GetRenderingCam() ~= phoneCam then
                    takeovers = takeovers + 1
                    if takeovers == 1 then
                        print('^3[DP-Phone] ^7Otro recurso ha desactivado la cámara del móvil. Intentando recuperarla...^0')
                    end
                    if takeovers > 30 then
                        print('^1[DP-Phone] Otro recurso no deja usar cámaras propias (RenderScriptCams). ' ..
                                  'Uso primera persona normal: el zoom y el giro arrastrando no funcionarán.^0')
                        if DoesCamExist(phoneCam) then
                            SetCamActive(phoneCam, false)
                        end
                        startFirstPersonFallback()
                    else
                        if not DoesCamExist(phoneCam) then
                            phoneCam = CreateCam('DEFAULT_SCRIPTED_CAMERA', true)
                        end
                        SetCamActive(phoneCam, true)
                        RenderScriptCams(true, false, 0, true, false)
                    end
                end
            end

            if not fallbackViewMode then
                -- Solo recalcular zoom logarítmico y SetCamFov cuando el zoom está cambiando
                local fov = lastAppliedFov > 0 and lastAppliedFov or fov1x
                if math.abs(phoneCamZoom - phoneCamZoomTarget) > 0.001 or lastAppliedFov < 0 then
                    local smooth = math.min(1.0, GetFrameTime() * zoomSmoothness)
                    local lz, lt = math.log(phoneCamZoom), math.log(phoneCamZoomTarget)
                    phoneCamZoom = math.exp(lz + (lt - lz) * smooth)
                    fov = zoomToFov(phoneCamZoom)
                    SetCamFov(phoneCam, fov)
                    lastAppliedFov = fov
                end

                DisableControlAction(0, 1, true)
                DisableControlAction(0, 2, true)
                DisableControlAction(0, 33, true)
                DisableControlAction(0, 34, true)
                DisableControlAction(0, 35, true)

                if phoneCamDragging then
                    local sens = dragBaseSens * (fov / fov1x)
                    phoneCamYaw = (phoneCamYaw - GetDisabledControlNormal(0, 1) * sens) % 360.0
                    phoneCamPitch = clamp(phoneCamPitch - GetDisabledControlNormal(0, 2) * sens, -80.0, 80.0)
                    if not inVehicle then
                        SetEntityHeading(ped, phoneCamYaw)
                    end
                end

                if not inVehicle then
                    SetGameplayCamRelativeHeading(normalizeAngle(phoneCamYaw - GetEntityHeading(ped)))
                    SetGameplayCamRelativePitch(phoneCamPitch, 1.0)
                end

                applyPhoneCamTransform(ped)
            end

            Wait(0)
        end
    end)
end

-- Diagnóstico: escribe /phonecam en el chat (F8 muestra el resultado) con la cámara del móvil abierta
RegisterCommand('phonecam', function()
    local ped = cache.ped
    local head = GetPedBoneCoords(ped, 31086, 0.0, 0.0, 0.0)
    print(('^3[DP-Phone] ^7activa=%s cam=%s existe=%s renderizando=%s camActual=%s planB=%s'):format(tostring(
        phoneCamActive), tostring(phoneCam), tostring(phoneCam and DoesCamExist(phoneCam)), tostring(
        phoneCam and IsCamRendering(phoneCam)), tostring(GetRenderingCam()), tostring(fallbackViewMode ~= nil)))
    if phoneCam and DoesCamExist(phoneCam) then
        local c = GetCamCoord(phoneCam)
        print(
            ('^3[DP-Phone] ^7cámara en %.2f %.2f %.2f | cabeza en %.2f %.2f %.2f | yaw %.0f | rumbo ped %.0f^0'):format(
                c.x, c.y, c.z, head.x, head.y, head.z, phoneCamYaw, GetEntityHeading(ped)))
    end
end, false)

local function setPhoneCamera(active)
    if active then
        startPhoneCam()
    else
        stopPhoneCam()
    end
end

-- 🔥 CORRECCIÓN: AÑADIDO 'setup' y 'licenses' A LA LISTA BLANCA DE PANTALLAS
local validPhoneScreens = {
    desktop = true,
    weather = true,
    settings = true,
    store = true,
    setup = true,
    licenses = true
}

local function getDeviceModel(caseId, isTablet)
    local cfg = isTablet and Config.tablet or Config.phone

    if caseId and cfg.models and cfg.models[caseId] then
        local modelName = cfg.models[caseId]
        if IsModelInCdimage(joaat(modelName)) then
            return modelName
        else
            print("^3[DP-Phone] ^0El modelo 3D '" .. modelName .. "' no existe. Usando el modelo por defecto.")
        end
    end
    return cfg.model
end

-- Función auxiliar para colocar el prop (aplica offset fijo para tablet y 0.0 para móvil)
local function attachDeviceProp(modelName, isTablet, cfg)
    local model = lib.requestModel(modelName)
    if model then
        local coords = GetEntityCoords(cache.ped)
        local pos = isTablet and (cfg.pos or vec3(0.010, -0.005, -0.040)) or (cfg.pos or vec3(0.006, 0.000, 0.000))
        local rot = isTablet and (cfg.rot or vec3(0.0, 0.0, 0.0)) or (cfg.rot or vec3(0.0, 0.0, 0.0))

        phone = CreateObject(model, coords.x, coords.y, coords.z, true, true, true)
        AttachEntityToEntity(phone, cache.ped, GetPedBoneIndex(cache.ped, 28422), pos.x, pos.y, pos.z, rot.x, rot.y,
            rot.z, true, true, false, true, 0, true)
    end
end

-- Borra la última pantalla guardada de TODOS los móviles (las claves llevan el IMEI al final)
local function clearSavedScreens()
    local keys = {}
    local handle = StartFindKvp('dp-phone:last-screen')
    if handle ~= -1 then
        local key
        repeat
            key = FindKvp(handle)
            if key then
                keys[#keys + 1] = key
            end
        until not key
        EndFindKvp(handle)
    end
    for _, key in ipairs(keys) do
        DeleteResourceKvp(key)
    end
end

-- Historial de apps abiertas en segundo plano por IMEI (persistido en KVP)
local function getRecentAppsKey(imei)
    return 'dp-phone:recents:' .. tostring(imei or 'none')
end

local function clearSavedRecents()
    local keys = {}
    local handle = StartFindKvp('dp-phone:recents:')
    if handle ~= -1 then
        local key
        repeat
            key = FindKvp(handle)
            if key then
                keys[#keys + 1] = key
            end
        until not key
        EndFindKvp(handle)
    end
    for _, key in ipairs(keys) do
        DeleteResourceKvp(key)
    end
end

-- ==========================================
-- ABRIR / CERRAR DEVICE
-- ==========================================
local function isAnotherDpUiOpen()
    local selfId = GetCurrentResourceName()
    local active = LocalPlayer.state.dpActiveUi
    if active and active ~= '' and active ~= selfId then
        if GetResourceState(active) == 'started' then
            return true
        end
        LocalPlayer.state:set('dpActiveUi', nil, false)
    end
    return false
end

local function setDpUiActive(isOpen)
    local selfId = GetCurrentResourceName()
    if isOpen then
        LocalPlayer.state:set('dpActiveUi', selfId, false)
    elseif LocalPlayer.state.dpActiveUi == selfId then
        LocalPlayer.state:set('dpActiveUi', nil, false)
    end
end

local function isAdminMenuCurrentlyOpen()
    return isAnotherDpUiOpen() or (GetResourceState('DP-AdminMenu') == 'started' and LocalPlayer.state.dpAdminMenuOpen == true)
end

exports('IsPhoneOpen', function()
    return isPhoneOpen == true
end)

local function closePhone(hideUi)
    if not isPhoneOpen then
        LocalPlayer.state:set('dpPhoneOpen', false, false)
        setDpUiActive(false)
        return
    end
    isPhoneOpen = false
    LocalPlayer.state:set('dpPhoneOpen', false, false)
    setDpUiActive(false)

    -- Limpiamos el estado de escritura y devolvemos el teclado al juego de forma normal
    isTypingInPhone = false
    SetNuiFocusKeepInput(false)

    if hideUi then
        SendNUIMessage({
            action = 'setVisible',
            data = {
                visible = false
            }
        })

        -- Añadimos un pequeño retraso antes de quitar el foco
        -- Esto "absorbe" la tecla ESC y evita que abra el menú de pausa original
        SetTimeout(150, function()
            SetNuiFocus(false, false)
        end)
        if GetResourceState('DP-PauseMenu') == 'started' then
            pcall(function()
                exports['DP-PauseMenu']:NotifyNuiClosed()
            end)
        end
    end

    -- Si se cierra con la cámara abierta, quitamos la cámara del móvil
    stopPhoneCam()

    if currentAnimDict and IsEntityPlayingAnim(cache.ped, currentAnimDict.dict, currentAnimDict.anim, 3) then
        ClearPedTasks(cache.ped)
    end

    if phone then
        if DoesEntityExist(phone) then
            DeleteEntity(phone)
        end
        phone = nil
    end

    -- Bloqueo de seguridad post-cierre para evitar que el ESC abra el menú de GTA
    -- Esto se ejecuta justo después de que el foco se libere
    CreateThread(function()
        local timeout = GetGameTimer() + 300
        while GetGameTimer() < timeout do
            DisableControlAction(0, 199, true)
            DisableControlAction(0, 200, true)
            DisableControlAction(0, 202, true)
            Wait(0)
        end
    end)
end

-- ==========================================
-- CONTROLES MIENTRAS EL MÓVIL/TABLET ESTÁ ABIERTO
-- Siempre puedes andar/conducir con WASD. El ratón es para el cursor (no gira la cámara del juego)
-- y no puedes disparar ni pegar. Mientras escribes en un campo de texto, el teclado va solo al
-- móvil (SetNuiFocusKeepInput(false)) para que puedas escribir sin que el personaje se mueva.
-- (Debe estar DEFINIDO antes de openDevice para poder llamarlo)
-- ==========================================
local controlThreadActive = false

local BLOCKED_CONTROLS = {1, 2, -- mirar con el ratón (cursor NUI)
24, 25, 257, 263, 264, 140, 141, 142, 143, -- disparar, apuntar y cuerpo a cuerpo
14, 15, 16, 17, 37, 99, 100, 115, 116, 261, 262, -- rueda / scroll de armas
68, 69, 70, 91, 92, 114, 330, 331, -- disparar / acciones desde vehículos
157, 158, 159, 160, 161, 162, 163, 164, 165, -- teclas 1-9 (armas)
36, -- agacharse (Duck)
44, 45, -- cobertura / recargar
73, -- X (cancelar animaciones / agacharse en muchos scripts)
199, 200, 202 -- menú de pausa (ESC lo gestiona la interfaz y cierra el móvil)
}

-- Controles que SÍ dejamos libres cuando el dispositivo está visible:
--   · Moverse (WASD): 30, 31, 32, 33, 34, 35
--   · Correr (Sprint / Shift): 21
--   · Saltar (Espacio): 22

-- Aplica el modo de entrada: si no se está escribiendo, el juego recibe teclado y ratón a la vez que el móvil
local function applyInputMode()
    if not isPhoneOpen then
        return
    end
    -- Mientras arrastras la cámara el juego TIENE que recibir el ratón
    SetNuiFocusKeepInput(phoneCamDragging or not isTypingInPhone)
end

local function startControlThread()
    if controlThreadActive then
        return
    end
    controlThreadActive = true

    CreateThread(function()
        while isPhoneOpen do
            local ped = cache.ped
            for i = 1, #BLOCKED_CONTROLS do
                DisableControlAction(0, BLOCKED_CONTROLS[i], true)
            end
            DisablePlayerFiring(ped, true)
            if IsPedDucking(ped) then
                SetPedDucking(ped, false)
            end
            Wait(0)
        end
        controlThreadActive = false
    end)
end

local function openDevice(isTablet)
    if isAdminMenuCurrentlyOpen() then
        return
    end
    isPhoneOpen = true
    LocalPlayer.state:set('dpPhoneOpen', true, false)
    setDpUiActive(true)
    isTypingInPhone = false -- la interfaz nos avisa enseguida si hay un campo de texto con el foco
    startControlThread()
    local cfg = isTablet and Config.tablet or Config.phone
    currentAnimDict = cfg.anim

    if not hasLoadedUi then
        SendNUIMessage({
            action = 'setConfig',
            data = {
                config = {
                    bootDurationSeconds = Config.bootDurationSeconds,
                    desktopLongPressTime = Config.desktopLongPressTime,
                    dimPhoneWhenMouseOut = Config.dimPhoneWhenMouseOut,
                    EnableInitialSetup = Config.EnableInitialSetup
                }
            }
        })
        hasLoadedUi = true
    end

    -- Cursor para usar el móvil + teclado compartido con el juego (apertura instantánea sin bloquear por streaming de anim/prop)
    SetNuiFocus(true, true)
    applyInputMode()
    SetCursorLocation(0.5, 0.5)

    CreateThread(function()
        if not isPhoneOpen then return end
        if not IsEntityPlayingAnim(cache.ped, cfg.anim.dict, cfg.anim.anim, 3) then
            pcall(function()
                lib.requestAnimDict(cfg.anim.dict)
                if isPhoneOpen then
                    TaskPlayAnim(cache.ped, cfg.anim.dict, cfg.anim.anim, 3.0, 3.0, cfg.anim.duration, cfg.anim.flag, 0, false, false, false)
                end
            end)
        end
        if isPhoneOpen and not phone then
            local caseId = "none"
            if PhoneData and PhoneData.hardware and PhoneData.hardware.settings then
                caseId = PhoneData.hardware.settings.phoneCase or "none"
            end
            local modelName = getDeviceModel(caseId, isTablet)
            pcall(attachDeviceProp, modelName, isTablet, cfg)
        end
    end)

    SendNUIMessage({
        action = 'setTxAdminRestart',
        data = {
            restartAt = tonumber(scheduledRestartAt) or 0
        }
    })

    -- LOGICA DE ARRANQUE Y SETUP
    local imei = PhoneData.imei
    local skipBoot = false

    if imei then
        if bootedPhones[imei] then
            skipBoot = true -- Ya se abrió en esta sesión, saltar arranque
        else
            bootedPhones[imei] = true -- Primera vez, registrar como arrancado
        end
    end

    local lastScreenKey = 'dp-phone:last-screen:' .. (PhoneData.imei or "none")
    local lastScreen = GetResourceKvpString(lastScreenKey) or 'desktop'

    local recentsRaw = GetResourceKvpString(getRecentAppsKey(PhoneData.imei))
    local recentApps = {}
    if recentsRaw and recentsRaw ~= '' then
        local okRec, decodedRec = pcall(json.decode, recentsRaw)
        if okRec and type(decodedRec) == 'table' then
            recentApps = decodedRec
        end
    end

    SendNUIMessage({
        action = 'openPhone',
        data = {
            lastScreen = lastScreen,
            recentApps = recentApps,
            phoneData = PhoneData,
            skipBoot = skipBoot,
            imei = PhoneData.imei
        }
    })
end

-- ==========================================
-- RECIBIR DATOS DE LA BASE DE DATOS
-- ==========================================
local openWhenSettingsLoaded = false

RegisterNetEvent('dp-phone:client:prepareOpenFromItem', function()
    openWhenSettingsLoaded = true
end)

RegisterNetEvent('dp-phone:client:loadSettings', function(data)
    if data then
        local imeiChanged = PhoneData and PhoneData.imei ~= data.imei
        PhoneData = data
        if openWhenSettingsLoaded or (imeiChanged and isPhoneOpen) then
            openWhenSettingsLoaded = false
            CreateThread(function()
                local tries = 0
                while IsNuiFocused() and tries < 15 do
                    Wait(20)
                    tries = tries + 1
                end
                if not isPhoneOpen then
                    openDevice(ForceTabletMode)
                end
            end)
        end
    end
end)

-- ==========================================
-- EVENTOS DE QB-CORE (Carga de personaje)
-- ==========================================
RegisterNetEvent('QBCore:Client:OnPlayerLoaded', function()
    PlayerData = QBCore.Functions.GetPlayerData()
    openWhenSettingsLoaded = false
    if GetResourceState('DP-Inventory') == 'started' then
        pcall(function()
            local equipped = exports['DP-Inventory']:GetEquippedPhoneItem()
            if equipped and equipped.info and equipped.info.imei then
                TriggerServerEvent('dp-phone:server:preloadPhone', equipped.info.imei)
            end
        end)
    end
end)

RegisterNetEvent('QBCore:Client:OnPlayerUnload', function()
    PlayerData = {}
    hasLoadedUi = false
    bootedPhones = {}
    clearSavedScreens()
    clearSavedRecents()
    SendNUIMessage({
        action = 'resetBoot'
    })

    if isPhoneOpen then
        closePhone(true)
    end
end)

-- ==========================================
-- EVENTOS DEL PHONE
-- ==========================================
RegisterNetEvent('dp-phone:client:OpenPhone', function(isTablet)
    if isAdminMenuCurrentlyOpen() then
        return
    end
    openWhenSettingsLoaded = true
    openDevice(type(isTablet) == 'boolean' and isTablet or ForceTabletMode)
end)

RegisterNetEvent('dp-phone:client:ClosePhone', function()
    closePhone(true)
end)

RegisterNetEvent('dp-phone:client:notify', function(text, type)
    QBCore.Functions.Notify(text, type)
end)

local function CanOpenPhoneFromKeybind()
    if isPhoneOpen or isAdminMenuCurrentlyOpen() then
        return false
    end
    if not PlayerData or not next(PlayerData) then
        PlayerData = QBCore.Functions.GetPlayerData()
    end
    if not PlayerData or not PlayerData.citizenid then
        return false
    end
    if IsPauseMenuActive() or GetCurrentFrontendMenuVersion() ~= -1 then
        return false
    end
    if IsNuiFocused() then
        return false
    end
    if IsEntityDead(cache.ped) or LocalPlayer.state.inv_busy then
        return false
    end
    return true
end

local function OpenEquippedPhoneFromSlot()
    if not CanOpenPhoneFromKeybind() then
        return
    end

    if GetResourceState('DP-Inventory') ~= 'started' then
        QBCore.Functions.Notify('El sistema de inventario (DP-Inventory) no está disponible en este momento.', 'error')
        return
    end

    local ok, phoneItem = pcall(function()
        return exports['DP-Inventory']:GetEquippedPhoneItem()
    end)

    if not ok or type(phoneItem) ~= 'table' or phoneItem.name ~= 'phone' then
        return
    end

    local imei = phoneItem.info and phoneItem.info.imei
    if not imei or tostring(imei) == '' then
        QBCore.Functions.Notify('Este móvil no tiene un IMEI válido.', 'error')
        return
    end

    -- Si ya tenemos cargado en memoria exactamente este IMEI, abrimos directo;
    -- si cambiamos de móvil (otro IMEI), pedimos sus datos al servidor para que dispare 'dp-phone:client:loadSettings'
    if PhoneData and tostring(PhoneData.imei or '') == tostring(imei) and next(PhoneData.settings or {}) ~= nil then
        openDevice(ForceTabletMode)
    else
        openWhenSettingsLoaded = true
        TriggerServerEvent('dp-phone:server:openPhoneByItem', phoneItem)
    end
end

RegisterCommand('dp_phone_open_slot', function()
    OpenEquippedPhoneFromSlot()
end, false)

RegisterKeyMapping('dp_phone_open_slot', 'Abrir móvil equipado (F1)', 'keyboard', 'F1')

-- ==========================================
-- CALLBACKS DE LA UI (NUI)
-- ==========================================
RegisterNUICallback('saveUiState', function(data, cb)
    local screen = type(data) == 'table' and data.screen or nil
    local imei = type(data) == 'table' and data.imei or nil

    -- Comprobamos que el screen sea válido antes de guardarlo
    if type(screen) ~= 'string' or not validPhoneScreens[screen] or not imei then
        cb(false)
        return
    end

    SetResourceKvp('dp-phone:last-screen:' .. imei, screen)
    cb(true)
end)

RegisterNuiCallback('setWaypoint', function(data, cb)
    SetNewWaypoint(data[2], data[1])
    cb(1)
end)

-- La interfaz avisa al abrir/cerrar la app de cámara
RegisterNUICallback('cameraMode', function(data, cb)
    -- Si algo falla, lo vemos en F8 en vez de quedarse la cámara a medias
    local ok, err = pcall(setPhoneCamera, type(data) == 'table' and data.active == true)
    if not ok then
        print('^1[DP-Phone] Error al cambiar la cámara del móvil: ' .. tostring(err) .. '^0')
    end
    cb({
        success = true
    })
end)

RegisterNUICallback('exit', function(_, cb)
    cb(1)
    SetNuiFocus(false, false)
    closePhone(true)
end)

-- ==========================================
-- CONTROL DE RECURSOS (Start/Stop)
-- ==========================================
AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        LocalPlayer.state:set('dpPhoneOpen', false, false)
        setDpUiActive(false)
        SetNuiFocus(false, false)
        SetNuiFocusKeepInput(false)
        stopPhoneCam()
        closePhone()
    end
end)

AddEventHandler("onResourceStart", function(resource)
    if resource == GetCurrentResourceName() then
        LocalPlayer.state:set('dpPhoneOpen', false, false)
        setDpUiActive(false)
        SetNuiFocus(false, false)
        SetNuiFocusKeepInput(false)
        bootedPhones = {}
        clearSavedScreens()
        clearSavedRecents()
        SendNUIMessage({
            action = 'resetBoot'
        })
    end
end)

-- ==========================================
-- UTILIDADES (Hora y Blackout · optimizado resmon)
-- ==========================================
CreateThread(function()
    local lastH, lastM = -1, -1
    while true do
        if isPhoneOpen then
            local h, m = GetClockHours(), GetClockMinutes()
            if h ~= lastH or m ~= lastM then
                lastH, lastM = h, m
                SendNUIMessage({
                    action = "setGameTime",
                    data = {
                        hours = h,
                        minutes = m
                    }
                })
            end
            Wait(1500)
        else
            lastH, lastM = -1, -1
            Wait(2500)
        end
    end
end)

RegisterNetEvent('dp-phone:client:setBlackout', function(isBlackout)
    SendNUIMessage({
        action = 'setBlackout',
        data = {
            isBlackout = isBlackout
        }
    })
end)

RegisterNetEvent('dp-phone:client:setScheduledRestart', function(restartAt)
    scheduledRestartAt = tonumber(restartAt) or 0
    SendNUIMessage({
        action = 'setTxAdminRestart',
        data = {
            restartAt = scheduledRestartAt
        }
    })
end)

-- ==========================================
-- SISTEMA DE NOTIFICACIONES (TEST Y RECEPCIÓN)
-- ==========================================
if Config.devCommands and Config.devCommands.testNotification then
    RegisterCommand(Config.devCommands.testNotification, function(source, args)
        local kind = string.lower(tostring(args[1] or "info"))

        if kind == "message" or kind == "msg" then
            local subMode = string.lower(tostring(args[2] or ""))
            CreateThread(function()
                local res = lib.callback.await('dp-phone:server:buildTestMessage', false, subMode)
                if type(res) == 'table' and res.ok and type(res.message) == 'table' then
                    local msg = res.message
                    if res.isGroup then
                        SendNUIMessage({
                            action = 'newGroupMessage',
                            data = {
                                groupId = res.groupId,
                                groupName = res.groupName,
                                text = msg.text,
                                from = msg.from,
                                from_name = msg.from_name
                            }
                        })
                        if not isPhoneOpen then
                            if not isPhoneSilent() then
                                PlaySoundFrontend(-1, 'Text_Arrive_Tone', 'Phone_SoundSet_Default', true)
                            end
                            QBCore.Functions.Notify(('Nuevo mensaje en %s'):format(res.groupName or 'un grupo'),
                                'primary', 5000)
                        end
                    else
                        SendNUIMessage({
                            action = 'newMessage',
                            data = msg
                        })
                        if not isPhoneOpen then
                            if not isPhoneSilent() then
                                PlaySoundFrontend(-1, 'Text_Arrive_Tone', 'Phone_SoundSet_Default', true)
                            end
                            QBCore.Functions.Notify(('Nuevo mensaje de %s'):format(msg.from_name or msg.from or
                                                                                       'desconocido'), 'primary', 5000)
                        end
                    end
                end
            end)
            return
        end

        SendNUIMessage({
            action = "testNotification",
            data = {
                type = kind,
                count = tonumber(args[2]) or nil
            }
        })
    end, false)
end

RegisterNetEvent('dp-phone:client:showNotification', function(notificationData)
    SendNUIMessage({
        action = "showNotification",
        data = notificationData
    })
end)

-- ==========================================
-- GUARDAR DATOS DEL HARDWARE EN DB
-- ==========================================
RegisterNUICallback('saveHardwareData', function(data, cb)
    TriggerServerEvent('dp-phone:server:saveHardware', data.imei, data.settings, data.installed_apps)
    cb(true)
end)

-- ==========================================
-- CAMBIOS DE SIM EN CALIENTE
-- ==========================================
RegisterNetEvent('dp-phone:client:simChanged', function(data)
    if not data then
        return
    end
    PhoneData.sim_number = data.sim_number
    PhoneData.sim_data = data.sim_data or {}
    SendNUIMessage({
        action = 'simChanged',
        data = {
            sim_number = data.sim_number,
            sim_data = data.sim_data or {}
        }
    })
end)

-- ==========================================
-- ACTUALIZAR PROP DEL MÓVIL EN TIEMPO REAL
-- ==========================================
RegisterNUICallback('updatePhoneProp', function(data, cb)
    local caseId = data.caseId

    local isTablet = ForceTabletMode
    local cfg = isTablet and Config.tablet or Config.phone

    local modelName = getDeviceModel(caseId, isTablet)

    currentAnimDict = cfg.anim
    ClearPedTasks(cache.ped)
    lib.requestAnimDict(cfg.anim.dict)
    TaskPlayAnim(cache.ped, cfg.anim.dict, cfg.anim.anim, 3.0, 3.0, cfg.anim.duration, cfg.anim.flag, 0, false, false,
        false)

    if phone and DoesEntityExist(phone) then
        DeleteEntity(phone)
        phone = nil
    end

    attachDeviceProp(modelName, isTablet, cfg)
    cb(true)
end)

-- ==========================================
-- GUARDAR SETUP
-- ==========================================
RegisterNUICallback('saveSetupData', function(data, cb)
    local imei = data.imei
    local pin = data.pin
    local cloudUser = data.cloudUser

    if not imei then
        cb(false)
        return
    end

    TriggerServerEvent('dp-phone:server:saveSetup', imei, pin, cloudUser)
    cb(true)
end)

-- ==========================================
-- ENTRADA: ESCRIBIR / CURSOR / CÁMARA (llamadas desde la interfaz)
-- ==========================================

-- La interfaz avisa cuando un campo de texto gana o pierde el foco (o empieza/termina la Víbora).
-- Mientras escribes no te mueves; el resto del tiempo puedes andar libremente con WASD.
RegisterNUICallback('inputFocus', function(data, cb)
    cb(1)
    isTypingInPhone = type(data) == 'table' and data.focused == true
    applyInputMode()
end)

-- Antes el ratón fuera/dentro de la tablet cambiaba si podías moverte. Ya no: solo se usa para
-- atenuar la tablet en la interfaz. Lo dejamos respondiendo para que la UI no se quede esperando.
RegisterNUICallback('cursorState', function(_, cb)
    cb(1)
end)

-- Mantener clic izquierdo dentro del visor de la cámara y arrastrar = girar la cámara.
-- Al soltar, el cursor vuelve exactamente a donde hiciste clic.
RegisterNUICallback('cameraDrag', function(data, cb)
    cb(1)
    local active = type(data) == 'table' and data.active == true

    if active then
        if not phoneCamActive then
            return
        end
        local x, y = tonumber(data.x), tonumber(data.y)
        phoneCamDragCursor = (x and y) and {
            x = x,
            y = y
        } or nil
        phoneCamDragging = true
        SetNuiFocus(true, false)
        applyInputMode()
    elseif phoneCamDragging then
        phoneCamDragging = false
        SetNuiFocus(true, true)
        applyInputMode()
        if phoneCamDragCursor then
            SetCursorLocation(phoneCamDragCursor.x, phoneCamDragCursor.y)
            phoneCamDragCursor = nil
        end
    end
end)

-- Zoom de la cámara (0.5x - 20x). La interfaz manda el valor objetivo y aquí se interpola suave.
RegisterNUICallback('cameraZoom', function(data, cb)
    cb(1)
    local zoom = tonumber(type(data) == 'table' and data.zoom or nil)
    if zoom then
        phoneCamZoomTarget = clamp(zoom, getMinCamZoom(), getMaxCamZoom())
    end
end)

-- ==========================================
-- EXPORTS PARA OTROS RECURSOS
-- ==========================================
exports('IsPhoneOpen', function()
    return isPhoneOpen
end)

local GALLERY_COMMS_CALLBACKS = {'toggleGalleryFavorite', 'deleteGalleryPhoto', 'saveEditedGalleryPhoto',
                                 'getGalleryAlbums', 'createGalleryAlbum', 'updateGalleryAlbum', 'deleteGalleryAlbum',
                                 'setMediaInAlbum', 'setAlbumCollaborative', 'shareGalleryAlbum',
                                 'getPendingAlbumInvites', 'respondGalleryAlbumInvite'}

for _, cbName in ipairs(GALLERY_COMMS_CALLBACKS) do
    RegisterNUICallback(cbName, function(data, cb)
        cb(lib.callback.await('dp-phone:server:' .. cbName, false, type(data) == 'table' and data or {}) or false)
    end)
end

RegisterNetEvent('dp-phone:client:galleryAlbumInvite', function(inviteData)
    if type(inviteData) == 'table' then
        SendNUIMessage({
            action = 'galleryAlbumInvite',
            data = inviteData
        })
    end
end)

RegisterNetEvent('dp-phone:client:galleryAlbumCollabItem', function(payload)
    if type(payload) == 'table' then
        SendNUIMessage({
            action = 'galleryAlbumCollabItem',
            data = payload
        })
    end
end)

-- ==========================================
-- CALLBACKS DE RANKING (VÍBORA)
-- ==========================================
RegisterNUICallback('getSnakeRanking', function(data, cb)
    local imei = PhoneData.imei
    if not imei then
        cb({
            ranking = {},
            user = nil
        })
        return
    end

    -- Llamamos al servidor para obtener los datos
    lib.callback('dp-phone:server:getSnakeRanking', false, function(response)
        cb(response)
    end, imei)
end)

RegisterNUICallback('registerSnakeUser', function(data, cb)
    local imei = PhoneData.imei
    local username = data.username

    if not imei or not username then
        cb(false)
        return
    end

    -- Validación extra en Lua
    username = string.gsub(username, "%s+", "") -- Eliminar espacios
    if #username < 3 or #username > 15 then
        cb(false)
        return
    end

    -- Llamamos al servidor para registrar
    lib.callback('dp-phone:server:registerSnakeUser', false, function(success)
        cb(success)
    end, imei, username)
end)

RegisterNUICallback('saveSnakeScore', function(data, cb)
    local imei = PhoneData.imei
    local score = data.score
    if not imei or not score then
        cb(false)
        return
    end

    -- Llamamos al servidor para guardar la puntuación
    lib.callback('dp-phone:server:saveSnakeScore', false, function(success)
        cb(success)
    end, imei, score)
end)

-- Al empezar cada partida: el servidor cronometra la partida para validar la puntuación
RegisterNUICallback('snakeStart', function(_, cb)
    cb(lib.callback.await('dp-phone:server:snakeStart', false) == true)
end)

RegisterNUICallback('saveSnakeCosmetics', function(data, cb)
    cb(lib.callback.await('dp-phone:server:saveSnakeCosmetics', false, type(data) == 'table' and data or {}) or { ok = false })
end)

RegisterNUICallback('claimSnakeRewards', function(_, cb)
    cb(lib.callback.await('dp-phone:server:claimSnakeRewards', false) or { ok = false })
end)

-- ==========================================================
-- PUENTE NUI PARA EL BLOQUEO (PIN / HUELLA / FACE ID)
-- Todo se comprueba en el servidor: la interfaz ya no conoce el PIN.
-- ==========================================================
RegisterNUICallback('verifyPin', function(data, cb)
    local imei = PhoneData.imei
    if not imei or type(data) ~= 'table' then
        return cb({
            ok = false
        })
    end
    local result = lib.callback.await('dp-phone:server:verifyPin', false, imei, tostring(data.pin or ''))
    if result and result.ok and PhoneData.hardware then
        PhoneData.hardware.unlocked = true
    end
    cb(result or {
        ok = false
    })
end)

RegisterNUICallback('biometricUnlock', function(data, cb)
    local imei = PhoneData.imei
    local method = type(data) == 'table' and data.method or nil
    if not imei then
        return cb(false)
    end
    local ok = lib.callback.await('dp-phone:server:biometricUnlock', false, imei, method) == true
    if ok and PhoneData.hardware then
        PhoneData.hardware.unlocked = true
    end
    cb(ok)
end)

RegisterNUICallback('getPin', function(_, cb)
    local imei = PhoneData.imei
    if not imei then
        return cb(false)
    end
    cb(lib.callback.await('dp-phone:server:getPin', false, imei) or false)
end)

RegisterNUICallback('saveBiometrics', function(data, cb)
    cb(1)
    if PhoneData.imei and type(data) == 'table' then
        TriggerServerEvent('dp-phone:server:saveBiometrics', PhoneData.imei, data.fingerprint == true,
            data.faceid == true)
    end
end)

-- ==========================================================
-- PUENTE NUI PARA LA APP DE NOTAS
-- ==========================================================

RegisterNUICallback('getNotes', function(data, cb)
    local notes = lib.callback.await('dp-phone:server:getNotes', false)
    cb(notes or {})
end)

RegisterNUICallback('saveNote', function(data, cb)
    -- data es el objeto noteData que enviamos desde JS
    local result = lib.callback.await('dp-phone:server:saveNote', false, data)
    cb(result)
end)

RegisterNUICallback('deleteNote', function(data, cb)
    -- data es el ID de la nota
    local result = lib.callback.await('dp-phone:server:deleteNote', false, data)
    cb(result)
end)

-- ==========================================================
-- PUENTE NUI PARA LA CÁMARA
-- 1) El servidor pide a Fivemanage una URL de subida de un solo uso (la API key nunca llega al cliente)
-- 2) screenshot-basic sube la captura a esa URL
-- 3) El servidor comprueba el enlace y lo guarda en la galería del móvil abierto
-- ==========================================================
local uploadingPhoto = false

RegisterNUICallback('takePhoto', function(_, cb)
    if uploadingPhoto then
        return cb({
            success = false
        })
    end
    uploadingPhoto = true
    SetTimeout(25000, function()
        uploadingPhoto = false
    end)

    local ok, res = pcall(function()
        return lib.callback.await('dp-phone:server:captureAndUploadPhoto', false)
    end)
    uploadingPhoto = false

    if not ok or type(res) ~= 'table' then
        return cb({
            success = false
        })
    end
    cb(res)
end)

RegisterNUICallback('saveScreenCapture', function(data, cb)
    local ok, res = pcall(function()
        return lib.callback.await('dp-phone:server:saveScreenshot', false, data)
    end)
    if not ok or type(res) ~= 'table' then
        return cb({ success = false })
    end
    cb(res)
end)

RegisterNUICallback('copyToClipboard', function(data, cb)
    local text = type(data) == 'table' and tostring(data.text or '') or ''
    if text ~= '' and lib and type(lib.setClipboard) == 'function' then
        pcall(lib.setClipboard, text)
        return cb({ ok = true })
    end
    cb({ ok = false })
end)

local loadingGallery = false

RegisterNUICallback('getGalleryPhotos', function(data, cb)
    if loadingGallery then
        return cb({})
    end
    loadingGallery = true
    SetTimeout(1500, function()
        loadingGallery = false
    end)

    local clientImei = type(data) == 'table' and data.imei or (PhoneData and PhoneData.imei) or nil
    local ok, photos = pcall(function()
        return lib.callback.await('dp-phone:server:getGalleryPhotos', false, clientImei)
    end)
    loadingGallery = false

    if not ok then
        cb({})
        return
    end
    cb(photos or {})
end)

-- ==========================================================
-- GRABACIÓN DE VÍDEO (delegada a screencapture en servidor)
-- ==========================================================
RegisterNUICallback('cameraVideoStart', function(_, cb)
    if GetResourceState('screencapture') ~= 'started' then
        print('^1[DP-Phone] El recurso screencapture no está iniciado.^0')
        return cb({
            ok = false,
            reason = 'not_started'
        })
    end

    local ok, res = pcall(function()
        return lib.callback.await('dp-phone:server:startVideoCapture', false)
    end)
    if not ok or type(res) ~= 'table' then
        return cb({
            ok = false
        })
    end
    cb(res)
end)

RegisterNUICallback('cameraVideoStop', function(_, cb)
    local ok, res = pcall(function()
        return lib.callback.await('dp-phone:server:stopVideoCapture', false)
    end)
    if not ok or type(res) ~= 'table' then
        return cb({
            ok = false
        })
    end
    cb(res)
end)

RegisterNUICallback('getVoiceUploadUrl', function(_, cb)
    local ok, res = pcall(function()
        return lib.callback.await('dp-phone:server:getVoiceUploadUrl', false)
    end)

    if not ok then
        print(('^1[DP-Phone] Error solicitando URL de subida de audio: %s^0'):format(tostring(res)))
        return cb({
            success = false,
            error = 'No se pudo solicitar la URL de subida al servidor.'
        })
    end
    if type(res) ~= 'table' then
        return cb({
            success = false,
            error = 'El servidor devolvió una respuesta no válida al solicitar la subida.'
        })
    end
    cb(res)
end)

RegisterNUICallback('validateVoiceUploadUrl', function(data, cb)
    local url = type(data) == 'table' and data.url or nil
    local ok, res = pcall(function()
        return lib.callback.await('dp-phone:server:validateVoiceUploadUrl', false, url)
    end)

    if not ok then
        print(('^1[DP-Phone] Error validando URL de audio: %s^0'):format(tostring(res)))
        return cb({
            success = false,
            error = 'No se pudo validar la URL del audio.'
        })
    end
    if type(res) ~= 'table' then
        return cb({
            success = false,
            error = 'El servidor devolvió una respuesta no válida al validar el audio.'
        })
    end
    cb(res)
end)

-- ==========================================================
-- COMUNICACIÓN: CONTACTOS, MENSAJES Y LLAMADAS
-- ==========================================================

-- Callbacks que solo pasan la petición de la interfaz al servidor
local COMMS_CALLBACKS = {'getCommsData', 'getPhoneProfile', 'savePhoneProfile', 'saveContact', 'acceptSharedContact', 'deleteContact',
                         'getConversations', 'getMessages', 'getGroupMessages', 'getRecentCalls', 'startCall',
                         'answerCall', 'endCall', 'getVoicemails', 'saveVoicemail', 'markVoicemailListened', 'deleteVoicemail',
                         'insertSimActive', 'extractSimActive'}

for _, name in ipairs(COMMS_CALLBACKS) do
    RegisterNUICallback(name, function(data, cb)
        cb(lib.callback.await('dp-phone:server:' .. name, false, type(data) == 'table' and data or {}) or false)
    end)
end

-- DarkChat: la interfaz pide todo al servidor (base de datos); aquí solo se hace de puente
local DARKCHAT_CALLBACKS = {'dcBootstrap', 'dcGetBroadcasts', 'dcGetChat', 'dcMarkRead', 'dcUpdateProfile',
                            'dcCreateChat', 'dcCreateDirect', 'dcJoinByCode', 'dcJoinBroadcast', 'dcLeaveChat',
                            'dcLeaveAll', 'dcSendMessage', 'dcClearChat', 'dcClearAll', 'dcUpdateChat', 'dcRegenCode',
                            'dcSetRole', 'dcSetPerm', 'dcKick', 'dcAddMember', 'dcRegisterAlias', 'dcLoginAlias',
                            'dcLogoutAlias'}

for _, name in ipairs(DARKCHAT_CALLBACKS) do
    RegisterNUICallback(name, function(data, cb)
        cb(lib.callback.await('dp-phone:server:' .. name, false, type(data) == 'table' and data or {}) or {
            ok = false,
            message = 'Sin respuesta del servidor.'
        })
    end)
end

-- Mensajes y cambios en directo de otros jugadores (los manda el servidor)
RegisterNetEvent('dp-phone:client:darkchatEvent', function(payload)
    if type(payload) == 'table' then
        SendNUIMessage({
            action = 'darkchatEvent',
            data = payload
        })
    end
end)

-- Enviar mensaje (si se comparte la ubicación, las coordenadas las pone Lua, no la interfaz)
RegisterNUICallback('sendMessage', function(data, cb)
    if type(data) ~= 'table' then
        return cb({
            ok = false
        })
    end
    local payload = {
        number = data.number,
        text = data.text,
        image = data.image,
        mediaType = data.mediaType,
        mediaDuration = data.mediaDuration
    }
    if data.shareLocation then
        local coords = GetEntityCoords(cache.ped)
        payload.location = {
            x = coords.x,
            y = coords.y
        }
    end
    cb(lib.callback.await('dp-phone:server:sendMessage', false, payload) or {
        ok = false
    })
end)

RegisterNUICallback('sendGroupMessage', function(data, cb)
    if type(data) ~= 'table' then
        return cb({
            ok = false
        })
    end
    local payload = {
        groupId = data.groupId,
        text = data.text,
        image = data.image,
        mediaType = data.mediaType,
        mediaDuration = data.mediaDuration
    }
    if data.shareLocation then
        local coords = GetEntityCoords(cache.ped)
        payload.location = {
            x = coords.x,
            y = coords.y
        }
    end
    cb(lib.callback.await('dp-phone:server:sendGroupMessage', false, payload) or {
        ok = false
    })
end)

-- "Marcar en el GPS" desde un mensaje con ubicación
RegisterNUICallback('setGps', function(data, cb)
    cb(1)
    local x, y = tonumber(type(data) == 'table' and data.x), tonumber(type(data) == 'table' and data.y)
    if x and y then
        SetNewWaypoint(x + 0.0, y + 0.0)
        QBCore.Functions.Notify('Ubicación marcada en el GPS.', 'success')
    end
end)

RegisterNuiCallback('getCurrentLocation', function(_, cb)
    local ped = cache.ped
    local coords = GetEntityCoords(ped)
    local streetHash, crossingHash = GetStreetNameAtCoord(coords.x, coords.y, coords.z)
    local streetName = GetStreetNameFromHashKey(streetHash)
    local crossingName = crossingHash ~= 0 and GetStreetNameFromHashKey(crossingHash) or ''
    local zoneCode = GetNameOfZone(coords.x, coords.y, coords.z)
    local zoneLabel = GetLabelText(zoneCode)
    if not zoneLabel or zoneLabel == 'NULL' then
        zoneLabel = zoneCode
    end

    local placeText = streetName
    if crossingName ~= '' and crossingName ~= streetName then
        placeText = ('%s / %s'):format(streetName, crossingName)
    end
    if not placeText or placeText == '' then
        placeText = zoneLabel
    end

    cb({
        ok = true,
        x = coords.x + 0.0,
        y = coords.y + 0.0,
        z = coords.z + 0.0,
        place = placeText,
        zone = zoneLabel
    })
end)

RegisterNUICallback('cameraFacing', function(data, cb)
    cb(1)
    if type(data) == 'table' and (data.facing == 'front' or data.facing == 'back') then
        phoneCamFacing = data.facing
        local zoom = tonumber(data.zoom) or phoneCamZoomTarget
        phoneCamZoomTarget = clamp(zoom, getMinCamZoom(), getMaxCamZoom())
    end
end)

RegisterNUICallback('saveRecentApps', function(data, cb)
    local imei = type(data) == 'table' and data.imei or nil
    local list = type(data) == 'table' and type(data.apps) == 'table' and data.apps or nil
    if not imei or not list then
        cb(false)
        return
    end
    SetResourceKvp(getRecentAppsKey(imei), json.encode(list))
    cb(true)
end)

-- ---------- Voz (pma-voice va en el cliente; SaltyChat lo gestiona el servidor) ----------
local inVoiceCall = false
local activeVoiceChannel = nil

local function voiceJoin(channel)
    if (Config.voice or 'pma-voice') ~= 'pma-voice' or GetResourceState('pma-voice') ~= 'started' then
        return
    end
    activeVoiceChannel = tonumber(channel)
    if activeVoiceChannel then
        exports['pma-voice']:addPlayerToCall(activeVoiceChannel)
        inVoiceCall = true
    end
end

local function voiceLeave()
    activeVoiceChannel = nil
    if not inVoiceCall then
        return
    end
    inVoiceCall = false
    if GetResourceState('pma-voice') == 'started' then
        exports['pma-voice']:removePlayerFromCall()
    end
end

RegisterNUICallback('callSetMute', function(data, cb)
    local muted = type(data) == 'table' and data.muted == true
    if (Config.voice or 'pma-voice') == 'pma-voice' and GetResourceState('pma-voice') == 'started' and activeVoiceChannel then
        if muted then
            exports['pma-voice']:removePlayerFromCall()
        else
            exports['pma-voice']:addPlayerToCall(activeVoiceChannel)
        end
    end
    cb({ ok = true, muted = muted })
end)

-- ---------- Tono de llamada (lo oyen también los de alrededor) ----------
local ringing = false

local function isPhoneSilent()
    local settings = PhoneData and PhoneData.hardware and PhoneData.hardware.settings
    return type(settings) == 'table' and settings.silentMode == true
end

local function stopRinging()
    ringing = false
end

local function startRinging()
    if ringing then
        return
    end
    ringing = true
    CreateThread(function()
        while ringing do
            if isPhoneSilent() then
                Wait(500)
            else
                local soundId = GetSoundId()
                PlaySoundFromEntity(soundId, 'Remote_Ring', cache.ped, 'Phone_SoundSet_Michael', true, 0)
                local untilTime = GetGameTimer() + 3500
                while ringing and GetGameTimer() < untilTime do
                    Wait(100)
                end
                StopSound(soundId)
                ReleaseSoundId(soundId)
                if ringing then
                    Wait(600)
                end
            end
        end
    end)
end

-- ---------- Eventos del servidor ----------
RegisterNetEvent('dp-phone:client:incomingCall', function(call)
    if type(call) ~= 'table' then
        return
    end
    SendNUIMessage({
        action = 'incomingCall',
        data = call
    })
    startRinging()
    if not isPhoneOpen then
        QBCore.Functions.Notify(('Llamada entrante de %s. Abre el móvil para contestar.'):format(call.name or
                                                                                                      call.number or
                                                                                                      'desconocido'),
            'primary', 8000)
    end
end)

RegisterNetEvent('dp-phone:client:callUpdate', function(data)
    if type(data) ~= 'table' then
        return
    end
    if data.state ~= 'ringing' then
        stopRinging()
    end
    if data.state == 'active' then
        voiceJoin(data.channel)
    elseif data.state == 'ended' then
        voiceLeave()
        stopPhoneCam()
        if not isPhoneOpen and not data.endedByMe then
            QBCore.Functions.Notify('Llamada finalizada.', 'primary')
        end
    end
    SendNUIMessage({
        action = 'callUpdate',
        data = data
    })
end)

RegisterNetEvent('dp-phone:client:newVoicemail', function(vm)
    if type(vm) ~= 'table' then return end
    SendNUIMessage({
        action = 'newVoicemail',
        data = vm
    })
    if not isPhoneOpen then
        QBCore.Functions.Notify(('Nuevo buzón de voz de %s'):format(vm.display_name or vm.from_number or 'desconocido'), 'primary', 5000)
    end
end)

RegisterNetEvent('dp-phone:client:newMessage', function(msg)
    if type(msg) ~= 'table' then
        return
    end
    SendNUIMessage({
        action = 'newMessage',
        data = msg
    })
    if not isPhoneOpen then
        if not isPhoneSilent() then
            PlaySoundFrontend(-1, 'Text_Arrive_Tone', 'Phone_SoundSet_Default', true)
        end
        QBCore.Functions.Notify(('Nuevo mensaje de %s'):format(msg.from_name or msg.from or 'desconocido'), 'primary',
            5000)
    end
end)

RegisterNetEvent('dp-phone:client:newGroupMessage', function(data)
    if type(data) ~= 'table' then
        return
    end
    SendNUIMessage({
        action = 'newGroupMessage',
        data = data
    })
    if not isPhoneOpen then
        if not isPhoneSilent() then
            PlaySoundFrontend(-1, 'Text_Arrive_Tone', 'Phone_SoundSet_Default', true)
        end
        QBCore.Functions.Notify(('Nuevo mensaje en %s'):format(data.groupName or 'un grupo'), 'primary', 5000)
    end
end)

RegisterNetEvent('dp-phone:client:messageStatus', function(data)
    if type(data) ~= 'table' then
        return
    end
    SendNUIMessage({
        action = 'messageStatus',
        data = data
    })
end)

-- ---------- Correo (DP-Mail · asociado al IMEI) ----------
local MAIL_CALLBACKS = {
    'mailBootstrap',
    'mailRegister',
    'mailLogin',
    'mailSwitchAccount',
    'mailLogout',
    'mailSend',
    'mailSaveDraft',
    'mailMarkRead',
    'mailToggleStar',
    'mailMoveToTrash',
    'mailRestore',
    'mailDeletePermanent',
    'mailSaveTemplate',
    'mailDeleteTemplate',
    'mailSendAdCampaign',
    'mailToggleAdUnsub'
}

for _, cbName in ipairs(MAIL_CALLBACKS) do
    RegisterNUICallback(cbName, function(data, cb)
        local payload = type(data) == 'table' and data or {}
        if not payload.imei and PhoneData and PhoneData.imei then
            payload.imei = PhoneData.imei
        end
        cb(lib.callback.await('dp-phone:server:' .. cbName, false, payload) or { ok = false, message = 'Error de conexión.' })
    end)
end

RegisterNetEvent('dp-phone:client:newMail', function(mailData)
    if type(mailData) ~= 'table' then
        return
    end
    SendNUIMessage({
        action = 'newMail',
        data = mailData
    })
    if not isPhoneOpen then
        if not isPhoneSilent() then
            PlaySoundFrontend(-1, 'Text_Arrive_Tone', 'Phone_SoundSet_Default', true)
        end
        QBCore.Functions.Notify(('Nuevo correo de %s: %s'):format(
            mailData.sender_email or 'desconocido',
            mailData.subject or '(Sin asunto)'
        ), 'primary', 6000)
    end
end)

-- ---------- Banco (integrado con DP-Banking + pagos en Mensajes + cajero sin tarjeta) ----------
local ATM_MODELS = {
    { hash = GetHashKey('prop_atm_01'), label = 'Cajero Automático' },
    { hash = GetHashKey('prop_atm_02'), label = 'Cajero Automático' },
    { hash = GetHashKey('prop_atm_03'), label = 'Cajero Automático' },
    { hash = GetHashKey('prop_fleeca_atm'), label = 'Cajero Fleeca' },
}

local function getNearestAtmInfo()
    local ped = cache.ped
    if not ped or ped == 0 then
        return { nearAtm = false, distance = nil, atmLabel = nil, street = '' }
    end
    local pCoords = GetEntityCoords(ped)
    local bestDist = 999.0
    local bestLabel = nil
    for i = 1, #ATM_MODELS do
        local m = ATM_MODELS[i]
        local obj = GetClosestObjectOfType(pCoords.x, pCoords.y, pCoords.z, 3.2, m.hash, false, false, false)
        if obj and obj ~= 0 then
            local oCoords = GetEntityCoords(obj)
            local dist = #(pCoords - oCoords)
            if dist < bestDist then
                bestDist = dist
                bestLabel = m.label
            end
        end
    end
    if bestLabel and bestDist <= 3.2 then
        local streetHash = GetStreetNameAtCoord(pCoords.x, pCoords.y, pCoords.z)
        local streetName = GetStreetNameFromHashKey(streetHash) or ''
        return {
            nearAtm = true,
            distance = math.floor(bestDist * 10 + 0.5) / 10,
            atmLabel = bestLabel,
            street = streetName
        }
    end
    return { nearAtm = false, distance = nil, atmLabel = nil, street = '' }
end

RegisterNUICallback('bankCheckNearAtm', function(_, cb)
    cb(getNearestAtmInfo())
end)

RegisterNUICallback('bankCardlessWithdraw', function(data, cb)
    local atm = getNearestAtmInfo()
    if not atm.nearAtm then
        cb({ ok = false, message = 'Debes estar junto a un cajero automático (a menos de 3 metros) para retirar efectivo sin tarjeta.' })
        return
    end
    local payload = type(data) == 'table' and data or {}
    if not payload.imei and PhoneData and PhoneData.imei then
        payload.imei = PhoneData.imei
    end
    payload.atmLabel = atm.street ~= '' and (atm.atmLabel .. ' · ' .. atm.street) or atm.atmLabel
    local res = lib.callback.await('dp-phone:server:bankCardlessWithdraw', false, payload) or { ok = false, message = 'Error de conexión con el banco.' }
    if res and res.ok then
        PlaySoundFrontend(-1, 'ATM_WINDOW', 'HUD_FRONTEND_DEFAULT_SOUNDSET', true)
    end
    cb(res)
end)

local BANK_CALLBACKS = {
    'bankBootstrap',
    'bankTransfer',
    'bankRequestMoney',
    'bankRespondRequest',
    'bankPayInvoice',
    'bankPostponeInvoice',
    'bankCreateLoan',
    'bankPayLoanInstallment',
    'bankGetMyAccountsForChat',
    'bankChatMoneyAction',
    'bankChatPayRequest',
    'bankChatPaymentsStatus'
}

for _, cbName in ipairs(BANK_CALLBACKS) do
    RegisterNUICallback(cbName, function(data, cb)
        local payload = type(data) == 'table' and data or {}
        if not payload.imei and PhoneData and PhoneData.imei then
            payload.imei = PhoneData.imei
        end
        cb(lib.callback.await('dp-phone:server:' .. cbName, false, payload) or { ok = false, message = 'Error de conexión con el banco.' })
    end)
end

RegisterNetEvent('dp-phone:client:bankRefresh', function(data)
    SendNUIMessage({
        action = 'bankRefresh',
        data = type(data) == 'table' and data or {}
    })
end)

RegisterNetEvent('dp-phone:client:bankChatPayUpdate', function(payload)
    SendNUIMessage({
        action = 'bankChatPayUpdate',
        data = type(payload) == 'table' and payload or {}
    })
end)

-- ---------- Eventos (empresas y ciudadanos · zonas + GPS) ----------
local EVENTS_CALLBACKS = {
    'eventsGetAll',
    'eventsCreate',
    'eventsToggleRsvp',
    'eventsDelete'
}

for _, cbName in ipairs(EVENTS_CALLBACKS) do
    RegisterNUICallback(cbName, function(data, cb)
        local payload = type(data) == 'table' and data or {}
        cb(lib.callback.await('dp-phone:server:' .. cbName, false, payload) or { ok = false, message = 'Error de conexión con Eventos.' })
    end)
end

RegisterNetEvent('dp-phone:client:eventsUpdated', function(payload)
    SendNUIMessage({
        action = 'eventsUpdated',
        data = type(payload) == 'table' and payload or {}
    })
end)

-- ---------- Rockola (vinculada con DP-Boombox_v2 + xsound) ----------
local ROCKOLA_LOCAL_ID = 'dp_phone_rockola_local'
local ROCKOLA_BOOMBOX_MODEL = GetHashKey('prop_boombox_01')
local rockolaActiveDevice = 'phone'
local rockolaActiveSoundId = nil

local function rockolaDetectDevices()
    local ped = cache.ped
    local info = {
        hasBoombox = false,
        boomboxEntity = 0,
        boomboxDistance = nil,
        inVehicle = false,
        vehiclePlate = '',
        vehicleName = '',
        xsoundReady = GetResourceState('xsound') == 'started'
    }
    if not ped or ped == 0 then return info end

    local pCoords = GetEntityCoords(ped)
    local obj = GetClosestObjectOfType(pCoords.x, pCoords.y, pCoords.z, 18.0, ROCKOLA_BOOMBOX_MODEL, false, false, false)
    if obj and obj ~= 0 and DoesEntityExist(obj) then
        local oCoords = GetEntityCoords(obj)
        info.hasBoombox = true
        info.boomboxEntity = obj
        info.boomboxDistance = math.floor(#(pCoords - oCoords) * 10 + 0.5) / 10
    end

    local veh = GetVehiclePedIsIn(ped, false)
    if veh and veh ~= 0 then
        info.inVehicle = true
        info.vehiclePlate = (GetVehicleNumberPlateText(veh) or ''):gsub('%s+', '')
        local modelHash = GetEntityModel(veh)
        local disp = GetDisplayNameFromVehicleModel(modelHash)
        local label = GetLabelText(disp)
        info.vehicleName = (label and label ~= 'NULL') and label or disp
    end
    return info
end

local ROCKOLA_SERVER_CALLBACKS = {
    'rockolaBootstrap',
    'rockolaCreatePlaylist',
    'rockolaImportPlaylist',
    'rockolaAddSong',
    'rockolaRemoveSong',
    'rockolaDeletePlaylist'
}

for _, cbName in ipairs(ROCKOLA_SERVER_CALLBACKS) do
    RegisterNUICallback(cbName, function(data, cb)
        cb(lib.callback.await('dp-phone:server:' .. cbName, false, type(data) == 'table' and data or {}) or { ok = false, message = 'Error de conexión con Rockola.' })
    end)
end

RegisterNUICallback('rockolaGetDevices', function(_, cb)
    cb(rockolaDetectDevices())
end)

RegisterNUICallback('rockolaControl', function(data, cb)
    if type(data) ~= 'table' then
        cb({ ok = false, message = 'Acción inválida.' })
        return
    end
    if GetResourceState('xsound') ~= 'started' then
        cb({ ok = false, message = 'El motor de audio (xsound) no está iniciado.' })
        return
    end

    local action = tostring(data.action or '')
    local device = tostring(data.device or rockolaActiveDevice or 'phone')
    local vol = math.max(0.0, math.min(1.0, (tonumber(data.volume) or 50) / 100.0))
    local url = tostring(data.url or '')

    if device == 'boombox' then
        local dev = rockolaDetectDevices()
        if not dev.hasBoombox then
            cb({ ok = false, message = 'No hay ningún DP-Boombox colocado a menos de 18 metros.' })
            return
        end
        local idMusica = 'id_' .. dev.boomboxEntity
        local pos = GetEntityCoords(dev.boomboxEntity)
        rockolaActiveDevice = 'boombox'
        rockolaActiveSoundId = idMusica
        if action == 'play' and url ~= '' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'play', idMusica, {
                position = pos,
                link = url,
                volume = vol,
                distance = 25.0
            })
        elseif action == 'pause' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'pause', idMusica, {})
        elseif action == 'resume' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'resume', idMusica, {})
        elseif action == 'stop' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'stop', idMusica, {})
        elseif action == 'volume' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'volume', idMusica, { volumen = vol })
        end
        cb({ ok = true, device = 'boombox', soundId = idMusica })
        return
    end

    if device == 'car' then
        local dev = rockolaDetectDevices()
        if not dev.inVehicle then
            cb({ ok = false, message = 'Debes estar dentro de un vehículo para usar la radio del coche.' })
            return
        end
        local veh = GetVehiclePedIsIn(cache.ped, false)
        local idMusica = 'dp_phone_car_' .. (dev.vehiclePlate ~= '' and dev.vehiclePlate or tostring(veh))
        local pos = GetEntityCoords(veh)
        rockolaActiveDevice = 'car'
        rockolaActiveSoundId = idMusica
        if action == 'play' and url ~= '' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'play', idMusica, {
                position = pos,
                link = url,
                volume = vol,
                distance = 22.0
            })
        elseif action == 'pause' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'pause', idMusica, {})
        elseif action == 'resume' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'resume', idMusica, {})
        elseif action == 'stop' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'stop', idMusica, {})
        elseif action == 'volume' then
            TriggerServerEvent('DP-Boombox_v2:soundStatus', 'volume', idMusica, { volumen = vol })
        end
        cb({ ok = true, device = 'car', soundId = idMusica })
        return
    end

    -- Modo Auriculares / Móvil (local solo para este jugador)
    rockolaActiveDevice = 'phone'
    rockolaActiveSoundId = ROCKOLA_LOCAL_ID
    local xSound = exports.xsound
    if action == 'play' and url ~= '' then
        if xSound:soundExists(ROCKOLA_LOCAL_ID) then
            xSound:Destroy(ROCKOLA_LOCAL_ID)
        end
        xSound:PlayUrl(ROCKOLA_LOCAL_ID, url, vol, data.loop == true)
    elseif action == 'pause' then
        if xSound:soundExists(ROCKOLA_LOCAL_ID) then xSound:Pause(ROCKOLA_LOCAL_ID) end
    elseif action == 'resume' then
        if xSound:soundExists(ROCKOLA_LOCAL_ID) then xSound:Resume(ROCKOLA_LOCAL_ID) end
    elseif action == 'stop' then
        if xSound:soundExists(ROCKOLA_LOCAL_ID) then xSound:Destroy(ROCKOLA_LOCAL_ID) end
    elseif action == 'volume' then
        if xSound:soundExists(ROCKOLA_LOCAL_ID) then xSound:setVolume(ROCKOLA_LOCAL_ID, vol) end
    end
    cb({ ok = true, device = 'phone', soundId = ROCKOLA_LOCAL_ID })
end)

RegisterNUICallback('rockolaPlaceBoombox', function(_, cb)
    cb({ ok = true })
    if isPhoneOpen then
        SetPhoneOpen(false)
    end
    TriggerEvent('DP-Boombox_v2:useBoombox', 'speaker')
end)

-- ---------- Garaje (vinculado a DP-Garages · entrega, GPS live y mando remoto) ----------
local GARAGE_SERVER_CALLBACKS = {
    'garageBootstrap',
    'garageToggleFavorite',
    'garageRename',
    'garageSetPhoto',
    'garageTransfer'
}

for _, cbName in ipairs(GARAGE_SERVER_CALLBACKS) do
    RegisterNUICallback(cbName, function(data, cb)
        cb(lib.callback.await('dp-phone:server:' .. cbName, false, type(data) == 'table' and data or {}) or { ok = false, message = 'Error de conexión con Garaje.' })
    end)
end

local function garageFindWorldVehicleByPlate(plate)
    local target = (tostring(plate or '')):gsub('%s+', ''):upper()
    if target == '' then return 0 end
    local vehs = GetGamePool('CVehicle')
    for i = 1, #vehs do
        local v = vehs[i]
        if DoesEntityExist(v) then
            local p = (GetVehicleNumberPlateText(v) or ''):gsub('%s+', ''):upper()
            if p == target then
                return v
            end
        end
    end
    return 0
end

RegisterNUICallback('garageTrackGps', function(data, cb)
    local plate = type(data) == 'table' and data.plate or ''
    local liveVeh = garageFindWorldVehicleByPlate(plate)
    if liveVeh ~= 0 then
        local c = GetEntityCoords(liveVeh)
        SetNewWaypoint(c.x + 0.0, c.y + 0.0)
        QBCore.Functions.Notify('Vehículo localizado en tiempo real en tu GPS.', 'success')
        cb({ ok = true, live = true, x = c.x, y = c.y })
        return
    end
    local x, y = tonumber(type(data) == 'table' and data.x), tonumber(type(data) == 'table' and data.y)
    if x and y then
        SetNewWaypoint(x + 0.0, y + 0.0)
        QBCore.Functions.Notify('Ubicación del garaje marcada en tu GPS.', 'success')
        cb({ ok = true, live = false, x = x, y = y })
        return
    end
    cb({ ok = false, message = 'No se pudo localizar el vehículo.' })
end)

RegisterNUICallback('garageRemoteAction', function(data, cb)
    if type(data) ~= 'table' then cb({ ok = false, message = 'Acción inválida.' }) return end
    local veh = garageFindWorldVehicleByPlate(data.plate)
    if veh == 0 then
        cb({ ok = false, message = 'El vehículo no está cerca o no se encuentra en la calle.' })
        return
    end
    local pCoords = GetEntityCoords(cache.ped)
    local vCoords = GetEntityCoords(veh)
    if #(pCoords - vCoords) > 45.0 then
        cb({ ok = false, message = 'El vehículo está demasiado lejos (máx. 45 metros) para el mando remoto.' })
        return
    end

    local act = tostring(data.action or '')
    if act == 'lock' then
        local locked = GetVehicleDoorLockStatus(veh)
        local nextLock = (locked == 2) and 1 or 2
        SetVehicleDoorsLocked(veh, nextLock)
        SetVehicleLights(veh, 2)
        Wait(180)
        SetVehicleLights(veh, 0)
        cb({ ok = true, message = nextLock == 2 and 'Vehículo bloqueado.' or 'Vehículo desbloqueado.' })
    elseif act == 'engine' then
        local running = GetIsVehicleEngineRunning(veh)
        SetVehicleEngineOn(veh, not running, true, true)
        cb({ ok = true, message = running and 'Motor apagado remotamente.' or 'Motor encendido remotamente.' })
    elseif act == 'horn' then
        StartVehicleHorn(veh, 700, GetHashKey('HELDDOWN'), false)
        SetVehicleLights(veh, 2)
        Wait(250)
        SetVehicleLights(veh, 0)
        cb({ ok = true, message = 'Claxon y luces activados.' })
    elseif act == 'trunk' then
        local ratio = GetVehicleDoorAngleRatio(veh, 5)
        if ratio > 0.1 then
            SetVehicleDoorShut(veh, 5, false)
            cb({ ok = true, message = 'Maletero cerrado.' })
        else
            SetVehicleDoorOpen(veh, 5, false, false)
            cb({ ok = true, message = 'Maletero abierto.' })
        end
    else
        cb({ ok = false, message = 'Acción remota desconocida.' })
    end
end)

RegisterNUICallback('garageRequestDelivery', function(data, cb)
    local ped = cache.ped
    if IsPedInAnyVehicle(ped, false) then
        cb({ ok = false, message = 'Baja de tu vehículo actual antes de solicitar una entrega.' })
        return
    end
    local res = lib.callback.await('dp-phone:server:garageRequestDelivery', false, type(data) == 'table' and data or {})
    if not res or not res.ok or not res.spawnVehicle then
        cb(res or { ok = false, message = 'No se pudo solicitar la entrega.' })
        return
    end

    local sv = res.spawnVehicle
    local modelHash = GetHashKey(sv.model)
    RequestModel(modelHash)
    local timeout = 0
    while not HasModelLoaded(modelHash) and timeout < 60 do
        Wait(50)
        timeout = timeout + 1
    end
    if not HasModelLoaded(modelHash) then
        cb({ ok = false, message = 'No se pudo cargar el modelo del vehículo.' })
        return
    end

    local pCoords = GetEntityCoords(ped)
    local pHead = GetEntityHeading(ped)
    local foundRoad, roadPos, roadHead = GetClosestVehicleNodeWithHeading(pCoords.x + 6.0, pCoords.y + 6.0, pCoords.z, 1, 3.0, 0)
    local spawnPos = foundRoad and roadPos or GetOffsetFromEntityInWorldCoords(ped, 0.0, 7.0, 0.5)
    local spawnHead = foundRoad and roadHead or pHead

    local veh = CreateVehicle(modelHash, spawnPos.x, spawnPos.y, spawnPos.z + 0.5, spawnHead, true, false)
    SetVehicleOnGroundProperly(veh)
    SetVehicleNumberPlateText(veh, sv.plate)
    SetEntityAsMissionEntity(veh, true, true)
    SetVehicleEngineHealth(veh, (tonumber(sv.engine) or 1000) + 0.0)
    SetVehicleBodyHealth(veh, (tonumber(sv.body) or 1000) + 0.0)
    if GetResourceState('DP-Fuel') == 'started' then
        pcall(function() exports['DP-Fuel']:SetFuel(veh, tonumber(sv.fuel) or 100) end)
    else
        SetVehicleFuelLevel(veh, (tonumber(sv.fuel) or 100) + 0.0)
    end
    if type(sv.mods) == 'string' and sv.mods ~= '' then
        local okM, props = pcall(json.decode, sv.mods)
        if okM and type(props) == 'table' then
            QBCore.Functions.SetVehicleProperties(veh, props)
        end
    end
    TriggerEvent('vehiclekeys:client:SetOwner', QBCore.Functions.GetPlate(veh))
    SetModelAsNoLongerNeeded(modelHash)
    SetNewWaypoint(spawnPos.x + 0.0, spawnPos.y + 0.0)
    QBCore.Functions.Notify('Tu vehículo ha sido entregado cerca de tu ubicación.', 'success')

    res.spawnVehicle = nil
    cb(res)
end)

RegisterNUICallback('getViewOnceOpened', function(_, cb)
    cb(lib.callback.await('dp-phone:server:getViewOnceOpened', false) or { ok = true, uids = {} })
end)

RegisterNUICallback('markViewOnceOpened', function(data, cb)
    cb(lib.callback.await('dp-phone:server:markViewOnceOpened', false, data) or { ok = false })
end)

RegisterNetEvent('dp-phone:client:viewOnceOpened', function(payload)
    if type(payload) ~= 'table' then return end
    SendNUIMessage({
        action = 'viewOnceOpened',
        uid = payload.uid,
        viewerSim = payload.viewerSim
    })
end)

-- =========================================================================
-- APP SOCIAL · PUENTE NUI <-> SERVIDOR
-- =========================================================================
local SOCIAL_NUI_CALLBACKS = {
    socialBootstrap = 'dp-phone:server:socialBootstrap',
    socialRegister = 'dp-phone:server:socialRegister',
    socialLogin = 'dp-phone:server:socialLogin',
    socialSwitchAccount = 'dp-phone:server:socialSwitchAccount',
    socialLogout = 'dp-phone:server:socialLogout',
    socialCreatePost = 'dp-phone:server:socialCreatePost',
    socialDeleteDraft = 'dp-phone:server:socialDeleteDraft',
    socialToggleLike = 'dp-phone:server:socialToggleLike',
    socialAddComment = 'dp-phone:server:socialAddComment',
    socialRepost = 'dp-phone:server:socialRepost',
    socialToggleFollow = 'dp-phone:server:socialToggleFollow',
    socialAddStory = 'dp-phone:server:socialAddStory',
    socialMarkStoryViewed = 'dp-phone:server:socialMarkStoryViewed',
    socialUpdateProfile = 'dp-phone:server:socialUpdateProfile',
    socialReportPost = 'dp-phone:server:socialReportPost',
    socialSaveToGallery = 'dp-phone:server:socialSaveToGallery',
    socialToggleBookmark = 'dp-phone:server:socialToggleBookmark',
}

for nuiName, serverCb in pairs(SOCIAL_NUI_CALLBACKS) do
    RegisterNUICallback(nuiName, function(data, cb)
        cb(lib.callback.await(serverCb, false, data) or { ok = false })
    end)
end

RegisterNetEvent('dp-phone:client:socialNewPost', function(payload)
    SendNUIMessage({
        action = 'socialNewPost',
        data = payload or {}
    })
end)

-- ================= PORTALES DE TRABAJO (MDT / SAED / TALLER / TAXI) =================
local JOB_PORTAL_NUI_CALLBACKS = {
    jobPortalBootstrap = 'dp-phone:server:jobPortalBootstrap',
    jobPortalLogin = 'dp-phone:server:jobPortalLogin',
    jobPortalCompleteSetup = 'dp-phone:server:jobPortalCompleteSetup',
    jobPortalLogout = 'dp-phone:server:jobPortalLogout',
    jobPortalChangePassword = 'dp-phone:server:jobPortalChangePassword',
    jobPortalUpdateMyProfile = 'dp-phone:server:jobPortalUpdateMyProfile',
    jobPortalToggleDuty = 'dp-phone:server:jobPortalToggleDuty',
    jobPortalCreateRecord = 'dp-phone:server:jobPortalCreateRecord',
    jobPortalUpdateRecord = 'dp-phone:server:jobPortalUpdateRecord',
    jobPortalDeleteRecord = 'dp-phone:server:jobPortalDeleteRecord',
    jobPortalUpdateStaffMeta = 'dp-phone:server:jobPortalUpdateStaffMeta',
    jobPortalUpdateStaffInfo = 'dp-phone:server:jobPortalUpdateStaffInfo',
    jobPortalUpdateStaffBadge = 'dp-phone:server:jobPortalUpdateStaffBadge',
    jobPortalSearchCitizens = 'dp-phone:server:jobPortalSearchCitizens',
    jobPortalSearchVehicles = 'dp-phone:server:jobPortalSearchVehicles',
    jobPortalRequestTaxi = 'dp-phone:server:jobPortalRequestTaxi',
    jobPortalCalendarUpsert = 'dp-phone:server:jobPortalCalendarUpsert',
    jobPortalCalendarDelete = 'dp-phone:server:jobPortalCalendarDelete',
    jobPortalSetBlip = 'dp-phone:server:jobPortalSetBlip',
    jobPortalGetCitizenLicenses = 'dp-phone:server:jobPortalGetCitizenLicenses',
    jobPortalSetCitizenLicense = 'dp-phone:server:jobPortalSetCitizenLicense',
    jobPortalToggleInternalLicense = 'dp-phone:server:jobPortalToggleInternalLicense',
    jobPortalGetLicenseCatalog = 'dp-phone:server:jobPortalGetLicenseCatalog',
    jobPortalCreateLicenseDef = 'dp-phone:server:jobPortalCreateLicenseDef',
    jobPortalGetLicenseHolders = 'dp-phone:server:jobPortalGetLicenseHolders',
    jobPortalSearchServerCitizens = 'dp-phone:server:jobPortalSearchServerCitizens',
    jobPortalSaveAnnouncement = 'dp-phone:server:jobPortalSaveAnnouncement',
    jobPortalTogglePinAnnouncement = 'dp-phone:server:jobPortalTogglePinAnnouncement',
    jobPortalToggleAnnouncementRead = 'dp-phone:server:jobPortalToggleAnnouncementRead',
    jobPortalSaveBriefing = 'dp-phone:server:jobPortalSaveBriefing',
    jobPortalDeleteBriefing = 'dp-phone:server:jobPortalDeleteBriefing',
    jobPortalSaveAppointment = 'dp-phone:server:jobPortalSaveAppointment',
    jobPortalUpdateAppointmentStatus = 'dp-phone:server:jobPortalUpdateAppointmentStatus',
    jobPortalSaveReport = 'dp-phone:server:jobPortalSaveReport',
    jobPortalSaveDivision = 'dp-phone:server:jobPortalSaveDivision',
    jobPortalDeleteDivision = 'dp-phone:server:jobPortalDeleteDivision',
    jobPortalSetDivisionMember = 'dp-phone:server:jobPortalSetDivisionMember',
    jobPortalGrantDecoration = 'dp-phone:server:jobPortalGrantDecoration',
    radioTempCreate = 'dp-phone:server:radioTempCreate',
    radioTempDelete = 'dp-phone:server:radioTempDelete',
    radioLogAction = 'dp-phone:server:radioLogAction',
    radioGetLogs = 'dp-phone:server:radioGetLogs',
    mdtGetCitizens = 'dp-phone:server:mdtGetCitizens',
    mdtSaveCitizenProfile = 'dp-phone:server:mdtSaveCitizenProfile',
    mdtRegisterCitizen = 'dp-phone:server:mdtRegisterCitizen',
    mdtGetVehicles = 'dp-phone:server:mdtGetVehicles',
    mdtSaveVehicleProfile = 'dp-phone:server:mdtSaveVehicleProfile',
    mdtGetArmory = 'dp-phone:server:mdtGetArmory',
    mdtSaveArmory = 'dp-phone:server:mdtSaveArmory',
    mdtBossBootstrap = 'dp-phone:server:mdtBossBootstrap',
    mdtBossAction = 'dp-phone:server:mdtBossAction',
    getMyLicenses = 'dp-phone:server:getMyLicenses',
}

RegisterNetEvent('dp-phone:client:licensesUpdated', function()
    SendNUIMessage({ action = 'licensesUpdated' })
end)

for nuiName, serverCb in pairs(JOB_PORTAL_NUI_CALLBACKS) do
    RegisterNUICallback(nuiName, function(data, cb)
        if nuiName == 'jobPortalRequestTaxi' and type(data) == 'table' then
            local ped = PlayerPedId()
            local c = GetEntityCoords(ped)
            data.coords = { x = c.x, y = c.y, z = c.z }
        end
        cb(lib.callback.await(serverCb, false, data) or { ok = false })
    end)
end

RegisterNUICallback('jobPortalCalendarTyping', function(data, cb)
    if type(data) == 'table' then
        TriggerServerEvent('dp-phone:server:jobCalendarTyping', data)
    end
    cb({ ok = true })
end)

RegisterNetEvent('dp-phone:client:jobCalendarSync', function(payload)
    SendNUIMessage({
        action = 'jobCalendarSync',
        data = payload or {}
    })
end)

RegisterNetEvent('dp-phone:client:jobCalendarTyping', function(payload)
    SendNUIMessage({
        action = 'jobCalendarTyping',
        data = payload or {}
    })
end)

RegisterNetEvent('dp-phone:client:jobDivisionsSync', function(payload)
    SendNUIMessage({
        action = 'jobDivisionsSync',
        data = payload or {}
    })
end)

RegisterNetEvent('dp-phone:client:jobAnnouncementNotify', function(payload)
    SendNUIMessage({
        action = 'jobAnnouncementNotify',
        data = payload or {}
    })
end)

RegisterNetEvent('dp-phone:client:radioTempSync', function(payload)
    SendNUIMessage({
        action = 'radioTempSync',
        data = payload or {}
    })
end)

RegisterNUICallback('jobPortalSetGps', function(data, cb)
    if type(data) == 'table' and data.x and data.y then
        SetNewWaypoint(tonumber(data.x) + 0.0, tonumber(data.y) + 0.0)
        cb({ ok = true })
    else
        cb({ ok = false })
    end
end)

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        stopRinging()
        voiceLeave()
        if GetResourceState('xsound') == 'started' and exports.xsound:soundExists(ROCKOLA_LOCAL_ID) then
            exports.xsound:Destroy(ROCKOLA_LOCAL_ID)
        end
    end
end)
