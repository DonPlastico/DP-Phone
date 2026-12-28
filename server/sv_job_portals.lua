local QBCore = exports['qb-core']:GetCoreObject()

-- ============================================================================
-- DP-PHONE · PORTALES DE TRABAJO (MDT LSPD/BSDP, SAED, TALLER MULTI-JOB, TAXI)
-- ============================================================================

local PORTAL_JOBS = {
    mdt = {
        police = {
            code = 'LSPD',
            shortName = 'LSPD',
            fullName = 'Los Santos Police Department',
            jurisdiction = 'Distrito Sur · Los Santos',
            passPrefix = 'LSPD-04',
        },
        sheriff = {
            code = 'BSDP',
            shortName = 'BSDP · BCSO',
            fullName = "Blaine County Sheriff's Office",
            jurisdiction = 'Distrito Norte · Blaine County',
            passPrefix = 'BSDP-04',
        },
    },
    ems = {
        ambulance = {
            code = 'SAED',
            shortName = 'SAED · EMS',
            fullName = 'San Andreas Emergency Department',
            jurisdiction = 'Pillbox Hill Medical Center',
            passPrefix = 'SAED-04',
        },
    },
    taller = {
        mechanic = {
            code = 'BENNYS',
            shortName = "Benny's",
            fullName = "Benny's Original Motorworks",
            jurisdiction = 'Strawberry · Los Santos',
            passPrefix = 'BENN-04',
        },
        eastcustoms = {
            code = 'EAST',
            shortName = 'East Customs',
            fullName = 'East Customs Workshop',
            jurisdiction = 'La Mesa · Los Santos',
            passPrefix = 'EAST-04',
        },
        hayes = {
            code = 'HAYES',
            shortName = 'Hayes Autos',
            fullName = 'Hayes Autos Repair & Tuning',
            jurisdiction = 'Little Seoul · Los Santos',
            passPrefix = 'HAYS-04',
        },
        tunershop = {
            code = '6STR',
            shortName = '6 STR',
            fullName = '6 STR Performance Tuner',
            jurisdiction = 'Cypress Flats · Los Santos',
            passPrefix = '6STR-04',
        },
        tow = {
            code = 'TOW',
            shortName = 'Atomic Towing',
            fullName = 'Atomic Towing & Roadside',
            jurisdiction = 'Asistencia en Carretera · SA',
            passPrefix = 'ATOW-04',
        },
    },
    taxi = {
        taxi = {
            code = 'TAXI',
            shortName = 'Downtown Cab',
            fullName = 'Downtown Cab Co.',
            jurisdiction = 'Central de Transporte · Los Santos',
            passPrefix = 'TAXI-04',
        },
    },
}

local function dbBool(v)
    return v == true or v == 1 or v == '1' or tonumber(v) == 1
end

local function safeJsonDecode(str, fallback)
    if type(str) ~= 'string' or str == '' then return fallback end
    local ok, parsed = pcall(json.decode, str)
    if ok and type(parsed) == 'table' then return parsed end
    return fallback
end

local function trim(s)
    return tostring(s or ''):gsub('^%s+', ''):gsub('%s+$', '')
end

local function getPortalJobMeta(portal, jobName)
    local pMap = PORTAL_JOBS[portal]
    if not pMap then return nil end
    return pMap[jobName]
end

local function getPlayerFullName(Player)
    if not Player or not Player.PlayerData then return 'Empleado' end
    local ci = Player.PlayerData.charinfo or {}
    local fn = trim(ci.firstname)
    local ln = trim(ci.lastname)
    local full = trim(fn .. ' ' .. ln)
    return full ~= '' and full or tostring(Player.PlayerData.name or 'Empleado')
end

local function generateProvisionalPassword(prefix)
    local n = math.random(10, 99)
    return tostring(prefix or 'DP-04') .. tostring(n)
end

-- ============================================================================
-- CREACIÓN DE TABLAS SQL
-- ============================================================================
CreateThread(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS dp_phone_job_accounts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            portal VARCHAR(32) NOT NULL,
            job_name VARCHAR(48) NOT NULL,
            citizenid VARCHAR(64) NOT NULL,
            badge_id VARCHAR(64) NOT NULL,
            display_name VARCHAR(96) NOT NULL DEFAULT '',
            password VARCHAR(128) NOT NULL,
            default_password VARCHAR(64) NOT NULL,
            must_change_password TINYINT(1) NOT NULL DEFAULT 1,
            division VARCHAR(64) NOT NULL DEFAULT 'General',
            internal_licenses_json TEXT NULL,
            notes TEXT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uq_dp_job_portal_cid (portal, citizenid),
            INDEX idx_dp_job_portal_badge (portal, badge_id),
            INDEX idx_dp_job_portal_job (portal, job_name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS dp_phone_job_sessions (
            imei VARCHAR(64) NOT NULL,
            portal VARCHAR(32) NOT NULL,
            account_id INT NOT NULL,
            owner_citizenid VARCHAR(64) NOT NULL,
            logged_in TINYINT(1) NOT NULL DEFAULT 1,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (imei, portal),
            INDEX idx_dp_job_sess_acc (account_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS dp_phone_job_records (
            id INT AUTO_INCREMENT PRIMARY KEY,
            portal VARCHAR(32) NOT NULL,
            job_name VARCHAR(48) NOT NULL,
            category VARCHAR(48) NOT NULL,
            title VARCHAR(180) NOT NULL DEFAULT '',
            subtitle VARCHAR(200) NOT NULL DEFAULT '',
            body TEXT NULL,
            status VARCHAR(48) NOT NULL DEFAULT 'activo',
            meta_json TEXT NULL,
            author_cid VARCHAR(64) NOT NULL DEFAULT '',
            author_name VARCHAR(96) NOT NULL DEFAULT '',
            target_cid VARCHAR(64) NOT NULL DEFAULT '',
            target_name VARCHAR(96) NOT NULL DEFAULT '',
            amount INT NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_dp_job_rec_main (portal, job_name, category),
            INDEX idx_dp_job_rec_target (portal, target_cid)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS dp_phone_job_duty_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            portal VARCHAR(32) NOT NULL,
            job_name VARCHAR(48) NOT NULL,
            citizenid VARCHAR(64) NOT NULL,
            agent_name VARCHAR(96) NOT NULL DEFAULT '',
            started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            ended_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            duration_seconds INT NOT NULL DEFAULT 0,
            shift_date DATE NOT NULL,
            INDEX idx_dp_duty_job_cid (portal, job_name, citizenid),
            INDEX idx_dp_duty_date (portal, job_name, shift_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS dp_phone_citizen_licenses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            citizenid VARCHAR(64) NOT NULL,
            license_key VARCHAR(64) NOT NULL,
            license_label VARCHAR(128) NOT NULL DEFAULT '',
            category VARCHAR(48) NOT NULL DEFAULT 'general',
            status VARCHAR(24) NOT NULL DEFAULT 'active',
            points TINYINT NULL DEFAULT NULL,
            issued_by VARCHAR(96) NOT NULL DEFAULT '',
            issued_by_rank VARCHAR(64) NOT NULL DEFAULT '',
            issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            expires_at DATE NULL,
            revoked_by VARCHAR(96) NOT NULL DEFAULT '',
            revoked_at TIMESTAMP NULL,
            notes VARCHAR(255) NOT NULL DEFAULT '',
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uk_dp_cit_lic (citizenid, license_key),
            INDEX idx_dp_cit_lic_cid (citizenid),
            INDEX idx_dp_cit_lic_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    -- Asegurar columna points si la tabla ya existía sin ella
    local hasPtsCol = MySQL.scalar.await([[
        SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dp_phone_citizen_licenses' AND COLUMN_NAME = 'points'
    ]]) or 0
    if tonumber(hasPtsCol) == 0 then
        MySQL.query.await('ALTER TABLE dp_phone_citizen_licenses ADD COLUMN points TINYINT NULL DEFAULT NULL AFTER status')
    end

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS dp_phone_license_definitions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            license_key VARCHAR(64) NOT NULL,
            code VARCHAR(32) NOT NULL DEFAULT '',
            name VARCHAR(128) NOT NULL,
            short_tag VARCHAR(48) NOT NULL DEFAULT '',
            category VARCHAR(48) NOT NULL DEFAULT 'servicios',
            has_points TINYINT(1) NOT NULL DEFAULT 0,
            max_points TINYINT NOT NULL DEFAULT 12,
            fee INT NOT NULL DEFAULT 0,
            default_days INT NOT NULL DEFAULT 90,
            obtain_location VARCHAR(160) NOT NULL DEFAULT '',
            obtain_npc VARCHAR(96) NOT NULL DEFAULT '',
            description TEXT NULL,
            permissions_json TEXT NULL,
            fine_ref VARCHAR(128) NOT NULL DEFAULT '',
            icon VARCHAR(48) NOT NULL DEFAULT 'id-badge',
            created_by VARCHAR(96) NOT NULL DEFAULT '',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uk_dp_lic_def_key (license_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])

    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS dp_phone_citizen_license_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            citizenid VARCHAR(64) NOT NULL,
            license_key VARCHAR(64) NOT NULL,
            license_label VARCHAR(128) NOT NULL DEFAULT '',
            action VARCHAR(24) NOT NULL DEFAULT 'grant',
            actor_name VARCHAR(96) NOT NULL DEFAULT '',
            actor_rank VARCHAR(64) NOT NULL DEFAULT '',
            expires_at VARCHAR(32) NOT NULL DEFAULT '',
            notes VARCHAR(255) NOT NULL DEFAULT '',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_dp_cit_lic_log_cid (citizenid)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ]])
end)

-- ============================================================================
-- SEGUIMIENTO DE TURNOS / HORAS DE SERVICIO EN TIEMPO REAL
-- ============================================================================
local activeDutyShifts = {}

local function getPortalForJobName(jobName)
    for pKey, jobs in pairs(PORTAL_JOBS) do
        if jobs[jobName] then return pKey end
    end
    return nil
end

local function closeAndSaveDutyShift(src)
    local shift = activeDutyShifts[src]
    if not shift then return nil end
    activeDutyShifts[src] = nil

    local endedAt = os.time()
    local duration = math.max(1, endedAt - (tonumber(shift.startedAt) or endedAt))
    MySQL.insert.await([[
        INSERT INTO dp_phone_job_duty_logs
            (portal, job_name, citizenid, agent_name, started_at, ended_at, duration_seconds, shift_date)
        VALUES (?, ?, ?, ?, FROM_UNIXTIME(?), FROM_UNIXTIME(?), ?, DATE(FROM_UNIXTIME(?)))
    ]], {
        shift.portal,
        shift.jobName,
        shift.citizenid,
        tostring(shift.agentName or 'Agente'):sub(1, 96),
        shift.startedAt,
        endedAt,
        duration,
        shift.startedAt,
    })
    return duration
end

local function ensureActiveDutyShift(src, portal, Player)
    if not Player or not Player.PlayerData or not Player.PlayerData.job then return 0 end
    if Player.PlayerData.job.onduty ~= true then
        if activeDutyShifts[src] then closeAndSaveDutyShift(src) end
        return 0
    end
    local jobName = Player.PlayerData.job.name
    local cid = tostring(Player.PlayerData.citizenid or '')
    local existing = activeDutyShifts[src]
    if existing and existing.jobName == jobName and existing.citizenid == cid then
        return existing.startedAt
    end
    if existing then closeAndSaveDutyShift(src) end
    local now = os.time()
    activeDutyShifts[src] = {
        portal = portal or getPortalForJobName(jobName) or 'mdt',
        jobName = jobName,
        citizenid = cid,
        agentName = getPlayerFullName(Player),
        startedAt = now,
    }
    return now
end

AddEventHandler('playerDropped', function()
    local src = source
    if activeDutyShifts[src] then
        closeAndSaveDutyShift(src)
    end
end)

-- ============================================================================
-- SEMILLAS INICIALES POR PORTAL Y SUB-JOB (SOLO SI ESTÁ VACÍO)
-- ============================================================================
local seededKeys = {}

local function ensureStarterRecords(portal, jobName)
    local key = portal .. ':' .. jobName
    if seededKeys[key] then return end
    seededKeys[key] = true

    local existing = MySQL.scalar.await(
        'SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = ? AND job_name = ?',
        { portal, jobName }
    )
    if (tonumber(existing) or 0) > 0 then return end

    local meta = getPortalJobMeta(portal, jobName)
    local deptName = meta and meta.shortName or string.upper(jobName)
    local seeds = {}

    if portal == 'mdt' then
        seeds = {
            { 'announcement', 'Circular de servicio · ' .. deptName, 'Jefatura Operativa', 'Recordatorio obligatorio: todas las patrullas deben reportar cambio de código 10-8 al iniciar turno y registrar cada detención con informe adjunto en Expedientes.', 'importante', 'Jefatura ' .. deptName, 0 },
            { 'calendar', 'Briefing general de turno', 'Hoy · 21:00h · Sala de Mando', 'Revisión de zonas calientes, asignación de binomios y control de velocidad en autopistas.', 'programado', 'Comandancia', 0 },
            { 'division', 'Air Support Division', 'ASD', 'Soporte aéreo con helicóptero, búsqueda térmica y coordinación desde aire.', 'activo', 'Jefatura', 0 },
            { 'division', 'Asuntos Internos', 'IAA', 'Supervisión disciplinaria, auditorías de conducta y expedientes internos.', 'activo', 'Jefatura', 0 },
            { 'division', 'Detective Bureau', 'DB', 'Investigación criminal, seguimiento de bandas, órdenes de registro y dosieres.', 'activo', 'Jefatura', 0 },
            { 'division', 'Metropolitan Division', 'METRO', 'Intervención táctica especial, atracos de alto riesgo y rescates.', 'activo', 'Jefatura', 0 },
            { 'division', 'Recruit Training Division', 'RTD', 'Formación de cadetes, academias prácticas y evaluaciones de ascenso.', 'activo', 'Jefatura', 0 },
            { 'division', 'Relaciones Públicas', 'RR.PP', 'Comunicados oficiales, prensa, eventos comunitarios y prensa ciudadana.', 'activo', 'Jefatura', 0 },
            { 'internal_license', 'Habilitación Interceptor (Clase S)', 'Conducción Táctica', 'Autoriza el uso de vehículos interceptores en persecuciones código 3.', 'activa', 'Academia', 0 },
            { 'internal_license', 'Licencia Aérea (AIR-1)', 'Piloto / Copiloto', 'Habilitación para despliegue de helicóptero policial y cámara térmica.', 'activa', 'Academia', 0 },
            { 'internal_license', 'Portación Armamento Largo', 'Carabina / Escopeta', 'Permite retirar fusil táctico o escopeta de la armería en códigos rojos.', 'activa', 'Armería', 0 },
            { 'armory', 'Pistola de servicio 9mm', 'Dotación estándar · Stock: 42 uds', 'Arma reglamentaria para todos los rangos en servicio activo.', 'disponible', 'Armería', 0 },
            { 'armory', 'Táser X26 + Cartuchos', 'No letal · Stock: 35 uds', 'Uso prioritario en reducciones sin arma de fuego.', 'disponible', 'Armería', 0 },
            { 'armory', 'Carabina Táctica 5.56mm', 'Requiere habilitación · Stock: 14 uds', 'Solo autorizada bajo código rojo o mando táctico.', 'restringido', 'Armería', 0 },
            { 'armory', 'Chaleco Balístico Nivel IV', 'Protección · Stock: 60 uds', 'Uso obligatorio en patrullaje nocturno y avisos armados.', 'disponible', 'Armería', 0 },
            { 'penal_code', 'Art. 101 · Exceso de velocidad grave', 'Tráfico · Leve', 'Superar en más de 40 km/h el límite urbano establecido. Retirada de 2 puntos.', 'vigente', 'Código Penal SA', 450 },
            { 'penal_code', 'Art. 204 · Conducción temeraria / Huida', 'Tráfico · Grave', 'Poner en peligro a peatones o desobedecer señal de alto policial. 15 meses.', 'vigente', 'Código Penal SA', 1800 },
            { 'penal_code', 'Art. 312 · Robo con fuerza en establecimiento', 'Delito · Grave', 'Sustracción en tienda o local comercial con intimidación o forzamiento. 25 meses.', 'vigente', 'Código Penal SA', 3500 },
            { 'penal_code', 'Art. 405 · Posesión ilegal de arma de fuego', 'Armas · Muy Grave', 'Portar arma sin licencia vigente o con número de serie borrado. 30 meses.', 'vigente', 'Código Penal SA', 5000 },
            { 'reference', 'Códigos de Radio 10-XX', 'Protocolo de Comunicaciones', '10-4 Recibido · 10-7 Fuera de servicio · 10-8 En servicio · 10-20 Ubicación · 10-32 Refuerzos · 10-99 Emergencia agente caído.', 'activo', 'Central', 0 },
        }
    elseif portal == 'ems' then
        seeds = {
            { 'announcement', 'Protocolo de Guardia · SAED', 'Dirección Médica', 'Mantener al menos una ambulancia en Pillbox Hill y registrar cada traslado con diagnóstico y medicación aplicada.', 'importante', 'Dirección SAED', 0 },
            { 'calendar', 'Simulacro de trauma múltiple', 'Mañana · 19:30h · Helipuerto Pillbox', 'Práctica de triaje rojo/amarillo y evacuación aérea conjunta.', 'programado', 'Jefatura Médica', 0 },
            { 'division', 'Unidad de Emergencias (ALS)', 'Soporte Vital Avanzado', 'Respuesta primaria en ambulancias y estabilización in situ.', 'activo', 'Dirección', 0 },
            { 'division', 'Rescate Aéreo (MEDEVAC)', 'Evacuación Helicóptero', 'Traslados urgentes desde zonas remotas y montaña.', 'activo', 'Dirección', 0 },
            { 'division', 'Cirugía y Trauma Hospitalario', 'Quirófano Pillbox', 'Intervenciones quirúrgicas, heridas de bala y cuidados intensivos.', 'activo', 'Dirección', 0 },
            { 'internal_license', 'Certificación Piloto MEDEVAC', 'Rescate Aéreo', 'Autoriza el pilotaje de helicóptero sanitario.', 'activa', 'Academia SAED', 0 },
            { 'internal_license', 'Especialista en Cirugía de Trauma', 'Quirófano', 'Habilita para intervenciones mayores y certificados psicológicos.', 'activa', 'Colegio Médico', 0 },
            { 'armory', 'Kit de Trauma Completo (IFAK)', 'Botiquín · Stock: 55 uds', 'Vendajes compresivos, torniquetes y gasas hemostáticas.', 'disponible', 'Farmacia', 0 },
            { 'armory', 'Desfibrilador Portátil (DEA)', 'Reanimación · Stock: 18 uds', 'Uso en parada cardiorrespiratoria.', 'disponible', 'Farmacia', 0 },
            { 'armory', 'Analgésicos y Morfina IV', 'Controlado · Stock: 30 dosis', 'Registrar siempre en el informe clínico del paciente.', 'restringido', 'Farmacia', 0 },
            { 'penal_code', 'Protocolo Triaje Rojo · Crítico', 'Prioridad 1 · Inmediata', 'Hemorragia severa, parada o trauma craneal. Estabilizar y evacuar código 3.', 'vigente', 'Protocolos SAED', 500 },
            { 'penal_code', 'Protocolo Triaje Amarillo · Urgente', 'Prioridad 2 · < 15 min', 'Fracturas cerradas, contusiones moderadas o deshidratación.', 'vigente', 'Protocolos SAED', 250 },
            { 'penal_code', 'Certificado Psicotécnico / Médico', 'Trámite oficial', 'Reconocimiento médico completo para licencias de armas o conducción.', 'vigente', 'Protocolos SAED', 600 },
            { 'reference', 'Códigos Sanitarios SAED', 'Radio Médica', 'Código 1 Rutina · Código 2 Urgente sin sirena · Código 3 Emergencia vital · 10-52 Ambulancia requerida · 10-53 Paciente crítico.', 'activo', 'Central EMS', 0 },
        }
    elseif portal == 'taller' then
        seeds = {
            { 'announcement', 'Normativa interna · ' .. deptName, 'Dirección del Taller', 'Todos los trabajos de chapa, motor y tuning deben llevar orden de trabajo abierta y foto de recepción del vehículo.', 'importante', 'Gerencia', 0 },
            { 'calendar', 'Revisión de stock de neumáticos y turbos', 'Viernes · 18:00h · Almacén', 'Reposición semanal de kits de reparación y piezas de alto rendimiento.', 'programado', 'Encargado', 0 },
            { 'division', 'Mecánica General y Diagnosis', 'Elevadores 1-3', 'Reparaciones de motor, frenos, transmisión y revisiones periódicas.', 'activo', 'Gerencia', 0 },
            { 'division', 'Chapa, Pintura y Tuning Estético', 'Cabina de Pintura', 'Vinilos, carrocería, alerones, llantas y acabados personalizados.', 'activo', 'Gerencia', 0 },
            { 'division', 'Asistencia en Carretera y Grúa', 'Servicio 24h', 'Rescate de vehículos averiados y traslado seguro al taller.', 'activo', 'Gerencia', 0 },
            { 'internal_license', 'Certificación Reprogramación ECU', 'Performance', 'Autoriza instalaciones de turbo, nitro y mapas de potencia.', 'activa', 'Jefe Taller', 0 },
            { 'internal_license', 'Operador de Grúa Pesada', 'Carretera', 'Permite operar grúas plataforma en autopistas.', 'activa', 'Jefe Taller', 0 },
            { 'armory', 'Kit de Reparación Avanzado', 'Almacén · Stock: 48 uds', 'Herramienta completa para reparación de motor en taller o ruta.', 'disponible', 'Almacén', 0 },
            { 'armory', 'Juego de Neumáticos Sport', 'Almacén · Stock: 22 sets', 'Neumáticos de alto agarre para deportivos y berlinas.', 'disponible', 'Almacén', 0 },
            { 'armory', 'Kit Turbo Stage 2', 'Performance · Stock: 6 uds', 'Instalación solo bajo orden firmada y presupuesto aprobado.', 'restringido', 'Almacén', 0 },
            { 'penal_code', 'Reparación completa de motor y chapa', 'Tarifa Estándar', 'Diagnóstico, reparación integral y limpieza exterior.', 'vigente', 'Tarifario ' .. deptName, 450 },
            { 'penal_code', 'Revisión ITV + Puesta a punto', 'Mantenimiento', 'Control de frenos, luces, gases y suspensión con certificado.', 'vigente', 'Tarifario ' .. deptName, 300 },
            { 'penal_code', 'Pintura completa + Detailing', 'Estética', 'Pintura bicapa o mate con sellado cerámico.', 'vigente', 'Tarifario ' .. deptName, 850 },
            { 'penal_code', 'Servicio de Grúa y Rescate Urbano', 'Asistencia', 'Desplazamiento y remolque hasta las instalaciones.', 'vigente', 'Tarifario ' .. deptName, 250 },
            { 'reference', 'Guía de Recepción y Garantías', 'Manual del Taller', '1) Verificar matrícula y propietario · 2) Sacar foto de entrada · 3) Confirmar presupuesto · 4) Emitir factura y garantía 7 días.', 'activo', 'Gerencia', 0 },
        }
    elseif portal == 'taxi' then
        seeds = {
            { 'announcement', 'Aviso de Central · Downtown Cab Co.', 'Despacho Central', 'Alta demanda nocturna en Vinewood, Casino Diamond y Aeropuerto LSIA. Mantened el taxímetro activo en cada carrera.', 'importante', 'Central Taxi', 0 },
            { 'calendar', 'Turno especial evento nocturno Casino', 'Hoy · 22:00h · Mirror Park / Casino', 'Refuerzo de flota en la entrada principal del Diamond Casino.', 'programado', 'Coordinación', 0 },
            { 'division', 'Flota Urbana Estándar', 'Los Santos', 'Cobertura rápida en centro, Vespucci, Del Perro y Rockford Hills.', 'activo', 'Central', 0 },
            { 'division', 'Servicio VIP y Aeropuerto', 'Ejecutivo', 'Traslados privados desde LSIA, hoteles y clubes nocturnos.', 'activo', 'Central', 0 },
            { 'internal_license', 'Licencia Taxi Urbano (VTC)', 'Conductor Oficial', 'Habilitación municipal para transporte de pasajeros.', 'activa', 'Ayuntamiento', 0 },
            { 'internal_license', 'Habilitación Traslado VIP', 'Ejecutivo', 'Permite aceptar reservas prioritarias de tarifa ejecutiva.', 'activa', 'Central', 0 },
            { 'armory', 'Downtown Cab Stanier #01-#12', 'Flota Urbana · Operativos: 10', 'Vehículos con taxímetro calibrado y radio directa.', 'disponible', 'Cocheras', 0 },
            { 'armory', 'Sedán Ejecutivo VIP', 'Flota VIP · Operativos: 3', 'Reservado para traslados de larga distancia y clientes VIP.', 'disponible', 'Cocheras', 0 },
            { 'penal_code', 'Tarifa 1 · Bajada de bandera urbana', 'Diurna (06:00 - 22:00)', 'Tarifa base de recogida dentro de Los Santos.', 'vigente', 'Tarifario Oficial', 50 },
            { 'penal_code', 'Tarifa 2 · Servicio nocturno / festivo', 'Nocturna (22:00 - 06:00)', 'Suplemento nocturno aplicable en toda la isla.', 'vigente', 'Tarifario Oficial', 85 },
            { 'penal_code', 'Tarifa 3 · Traslado LSIA / Paleto Bay', 'Larga distancia', 'Tarifa cerrada para viajes interurbanos a Blaine County.', 'vigente', 'Tarifario Oficial', 220 },
            { 'reference', 'Códigos de Central Taxi', 'Radio Conductores', 'T-1 Libre en parada · T-2 En camino a recogida · T-3 Pasajero a bordo · T-4 Carrera finalizada · T-99 Alerta seguridad conductor.', 'activo', 'Central', 0 },
        }
    end

    for _, s in ipairs(seeds) do
        MySQL.insert.await([[
            INSERT INTO dp_phone_job_records
                (portal, job_name, category, title, subtitle, body, status, author_name, amount)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ]], { portal, jobName, s[1], s[2], s[3], s[4], s[5], s[6], s[7] })
    end
end

local seededRosterDone = false
local function ensureDemoPoliceRoster()
    if seededRosterDone then return end
    seededRosterDone = true

    -- Limpiar divisiones antiguas no deseadas si estaban en semilla
    MySQL.query.await([[
        DELETE FROM dp_phone_job_records
        WHERE portal = 'mdt' AND category = 'division'
          AND (title LIKE '%ADAM%' OR title LIKE '%SPEED%' OR title LIKE '%SWAT%' OR title LIKE '%SAHP%' OR title = 'División de Investigación (DETECTIVES)')
    ]])

    -- Deduplicar entradas repetidas de staff_audit (mismo agente, título y cuerpo en una ventana de 60s)
    MySQL.query.await([[
        DELETE r1 FROM dp_phone_job_records r1
        INNER JOIN dp_phone_job_records r2
            ON r1.category = 'staff_audit'
           AND r2.category = 'staff_audit'
           AND r1.target_cid = r2.target_cid
           AND r1.title = r2.title
           AND r1.body = r2.body
           AND ABS(TIMESTAMPDIFF(SECOND, r1.created_at, r2.created_at)) <= 60
           AND r1.id > r2.id
    ]])

    -- Normalizar cualquier anuncio antiguo de BCSD que estuviera en LSPD (job_name = 'police')
    MySQL.query.await([[
        UPDATE dp_phone_job_records
        SET title = 'CONVENIOS LSPD',
            subtitle = 'LSPD · CONVENIO',
            meta_json = REPLACE(meta_json, 'BCSD', 'LSPD')
        WHERE portal = 'mdt' AND job_name = 'police' AND category = 'announcement' AND (subtitle LIKE '%BCSD%' OR title LIKE '%BCSD%')
    ]])

    -- Sembrar 27 anuncios / comunicados departamentales realistas si hay pocos
    local annCount = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = 'mdt' AND job_name = 'police' AND category = 'announcement'"
    ) or 0
    if tonumber(annCount) < 20 then
        local annSeeds = {
            { 'Método temporal: Tráfico de Droga', 'LSPD · COMUNICADO', '<p><strong>ATENCIÓN</strong></p><p>Cuando se encuentren con un caso de Tráfico de Drogas, hasta nuevo aviso deberán aplicar el siguiente procedimiento operativo:</p><ul><li>Imputar el <strong>Artículo 5.7</strong> del Código Penal y adjuntar el pesaje exacto en el informe.</li><li>Registrar todas las sustancias incautadas en el almacén de evidencias antes de finalizar el turno.</li><li>Notificar a la <strong>Detective Bureau (DB)</strong> si supera las 25 unidades.</li></ul>', true, 'wide', { 'NORMATIVA', 'CÓDIGO PENAL', 'NARCÓTICOS' }, 'Mateo Silva' },
            { 'CONVENIOS LSPD', 'LSPD · CONVENIO', '<p>Se actualizan los descuentos vigentes para todo el personal policial de Los Santos debidamente identificado con placa en vigor:</p><ul><li><strong>LS Customs Central:</strong> 25% de descuento en reparaciones y chapa.</li><li><strong>Benny\'s Original Motor Works:</strong> 20% de descuento en mantenimiento de vehículos personales.</li><li><strong>Bean Machine / Cluckin\' Bell:</strong> 15% de descuento en servicio de turno.</li><li><strong>Ammu-Nation Black Eagle:</strong> Suministrador oficial de munición reglamentaria.</li></ul>', false, 'grid', { 'CONVENIOS', 'DESCUENTOS' }, 'David Marshall' },
            { 'INFORMACIÓN DE ÚLTIMA HORA · MISSION ROW', 'LSPD · COMUNICADO', '<p>Debido al reacondicionamiento de los calabozos y la zona de garaje en comisaría #69 de Mission Row, se solicita a todas las patrullas utilizar el acceso lateral oeste para el traslado de detenidos.</p><p>Los vehículos de alto rendimiento permanecerán estacionados en la planta subterránea hasta que Jefatura confirme la reapertura total de las obras.</p>', false, 'grid', { 'COMISARÍA', 'AVISO' }, 'Sofía Delgado' },
            { 'ETIQUETAS EN INFORMES OFICIALES', 'LSPD · NORMATIVA', '<p>Se recuerda a todos los oficiales que <strong>no deben etiquetar</strong> sus informes ordinarios como <em>"Detective Bureau"</em> ni como <em>"Restringido"</em>.</p><p>Dichas etiquetas quedan reservadas exclusivamente al personal acreditado de DB, IAA y Alto Mando.</p>', false, 'grid', { 'INFORMES', 'PROTOCOLO' }, 'Elena Morales' },
            { 'PLAZAS ABIERTAS | DETECTIVE BUREAU (DB)', 'LSPD · CONVOCATORIA', '<p><strong>CONVOCATORIA OFICIAL DB</strong></p><p>Desde hoy hasta el próximo domingo se aceptarán instancias para iniciar el proceso de acceso a la <strong>Detective Bureau</strong>.</p><p>Requisitos mínimos: rango <strong>Oficial II</strong>, historial limpio en Asuntos Internos y dominio demostrable de redacción de atestados.</p>', false, 'grid', { 'DETECTIVE BUREAU', 'INSTANCIAS' }, 'Elena Morales' },
            { 'SELECCIÓN 5 PLAZAS · RECRUITMENT TRAINING DIVISION (RTD)', 'RTD · CONVOCATORIA', '<p>Desde Los Santos Police Department se comunica la apertura oficial del proceso de selección para cubrir <strong>5 plazas de PO II</strong> en la Recruitment Training Division (RTD).</p><p>Se valorará el compromiso, liderazgo, disciplina y vocación por la enseñanza de nuevos cadetes. Contactar con coordinación RTD para entrevista.</p>', false, 'grid', { 'RTD', 'FORMACIÓN', 'PLAZAS' }, 'Mateo Silva' },
            { 'PROTOCOLO DE PERSECUCIONES CÓDIGO 3', 'LSPD · OPERATIVO', '<p>Toda persecución que supere los <strong>3 minutos</strong> en núcleo urbano deberá solicitar apoyo de unidad Interceptor (HSIU) y autorización de <strong>AIR-1</strong> en caso de fuga hacia autopista.</p><p>Las maniobras PIT solo están autorizadas por debajo de 110 km/h y con confirmación del mando de turno en radio.</p>', false, 'grid', { 'TRÁFICO', 'PERSECUCIONES' }, 'Marcus Vance' },
            { 'ALERTA DE SEGURIDAD · ROBOS A JOYERÍA VANGELICO', 'METRO · ALERTA', '<p>Inteligencia reporta movimientos sospechosos de grupos armados con vehículos deportivos sin matrícula en la zona de Rockford Hills.</p><p>Mantener al menos <strong>2 unidades Adam</strong> patrullando el cuadrante norte y extremar precauciones ante posibles rehenes.</p>', false, 'grid', { 'ALERTA', 'METRO', 'ATRACOS' }, 'Javier Ríos' },
            { 'USO OBLIGATORIO DE RADIOS ENCRIPTADAS', 'COMANDO · COMUNICADO', '<p>A partir del turno de noche es obligatorio verificar que el canal táctico asignado en el header de la MDT coincide con la frecuencia activa en radio.</p><p>Queda prohibido transmitir datos sensibles de operativos METRO o ubicaciones de testigos por canales abiertos.</p>', false, 'grid', { 'RADIO', 'SEGURIDAD' }, 'Sofía Delgado' },
            { 'REVISIÓN SEMESTRAL DE LICENCIAS DE ARMAS', 'LSPD · LICENCIAS', '<p>Se recuerda a los agentes que cualquier ciudadano que porte arma corta con licencia caducada o revocada en el Registro Unificado de Licencias deberá ser sancionado conforme al Artículo 4.1 y se procederá al decomiso preventivo del arma.</p>', false, 'grid', { 'LICENCIAS', 'ARMAS' }, 'Carlos Navarro' },
            { 'HABILITACIÓN AÉREA AIR-1 · PRUEBAS PRÁCTICAS', 'ASD · FORMACIÓN', '<p>Este jueves a las 21:00h en el helipuerto de Vespucci se celebrarán las pruebas prácticas de vuelo nocturno y uso de cámara térmica FLIR para aspirantes a la Air Support Division.</p>', false, 'grid', { 'ASD', 'AIR-1', 'PRÁCTICAS' }, 'Marcus Vance' },
            { 'INSPECCIÓN DE LOCALES COMERCIALES Y CASINOS', 'LSPD · INSPECCIÓN', '<p>En coordinación con el Ayuntamiento, esta semana se realizarán controles aleatorios de <strong>Licencia de Apertura</strong>, <strong>Venta de Alcohol</strong> y <strong>Explotación de Casino / Apuestas</strong> en Mirror Park y Vinewood.</p>', false, 'grid', { 'LOCALES', 'LICENCIAS', 'COMERCIO' }, 'Mateo Silva' },
            { 'CONTROL DE OBRAS CLANDESTINAS (DP-HOUSING)', 'AYUNTAMIENTO · AVISO', '<p>Todo ciudadano que realice obras o ampliaciones estructurales sin disponer de la <strong>Licencia de Construcción y Obra Mayor (LIC-OBR-01)</strong> activa en su expediente podrá ser multado y la obra paralizada de inmediato.</p>', false, 'grid', { 'PROPIEDADES', 'OBRAS', 'LICENCIAS' }, 'Sofía Delgado' },
            { 'MANTENIMIENTO DE FLOTA INTERCEPTOR (CLASE S)', 'LOGÍSTICA · AVISO', '<p>Los vehículos Interceptor con más de 40% de desgaste de motor deberán ser llevados al taller oficial antes de iniciar patrulla. Queda prohibido dejar patrullas averiadas sin reportar en el garaje.</p>', false, 'grid', { 'FLOTA', 'INTERCEPTOR' }, 'Carlos Navarro' },
            { 'NUEVO PROTOCOLO DE REGISTRO DE HORAS DE SERVICIO', 'JEFATURA · COMUNICADO', '<p>El sistema de fichaje de la MDT registra automáticamente la duración de cada turno al entrar y salir de servicio. Se exige un mínimo de <strong>8 horas semanales</strong> para mantener divisiones activas.</p>', false, 'grid', { 'HORAS', 'PLANTILLA' }, 'Mateo Silva' },
            { 'CAMPAÑA DE RADARES EN AUTOPISTA DEL SUR', 'TRÁFICO · OPERATIVO', '<p>Durante el fin de semana se intensificarán los controles de velocidad en Great Ocean Highway y Senora Freeway. Recordar descontar puntos en el carnet de conducción desde la sección de Licencias en infracciones graves.</p>', false, 'grid', { 'RADARES', 'PUNTOS', 'TRÁFICO' }, 'Emily Hunter' },
            { 'COORDINACIÓN CON PILLBOX EMS (SAED)', 'LSPD · PROTOCOLO', '<p>En cualquier tiroteo activo, ninguna ambulancia SAED entrará al perímetro hasta que el mando policial declare <strong>Código 4 (Zona Segura)</strong> por radio interdepartamental.</p>', false, 'grid', { 'SAED', 'PROTOCOLO' }, 'Sofía Delgado' },
            { 'ACTUALIZACIÓN DEL CÓDIGO PENAL · 105 ARTÍCULOS', 'TRIBUNAL · NORMATIVA', '<p>Se encuentra disponible en la pestaña <strong>Código Penal</strong> la versión consolidada de los 105 artículos estatales, incluyendo atenuantes, agravantes, pruebas requeridas y política de fianzas.</p>', false, 'grid', { 'CÓDIGO PENAL', 'LEGAL' }, 'Mateo Silva' },
            { 'RECUERDO SOBRE BÚSQUEDAS Y CAPTURAS (BOLO)', 'DB · OPERATIVO', '<p>Antes de proceder a la detención de un sujeto listado en <strong>Alertas Activas</strong>, verificar su CitizenID exacto y solicitar refuerzos si figura con la etiqueta de <strong>SUJETO PELIGROSO</strong>.</p>', false, 'grid', { 'BOLO', 'ALERTAS' }, 'Elena Morales' },
            { 'CONVOCATORIA UNIDAD CANINA (K9)', 'METRO · CONVOCATORIA', '<p>Se abren 2 plazas para guías caninos K9 especializados en detección de estupefacientes y rastreo en zonas boscosas de Blaine County. Duración del curso: 3 jornadas prácticas.</p>', false, 'grid', { 'K9', 'METRO', 'PLAZAS' }, 'Javier Ríos' },
            { 'USO CORRECTO DE REFERENCIAS EN EL MAPA', 'COMANDO · NORMATIVA', '<p>Todos los agentes en servicio deben seleccionar en el botón de <strong>Referencias</strong> del header el icono y color correspondiente a su unidad (Patrulla, Interceptor, Moto, AIR-1 o METRO) para facilitar la coordinación táctica.</p>', false, 'grid', { 'REFERENCIAS', 'MAPA', 'BLIPS' }, 'Marcus Vance' },
            { 'CALENDARIO COMPARTIDO DE OPERATIVOS', 'LSPD · AVISO', '<p>Todas las reuniones de división, exámenes de academia y operativos programados deben registrarse en el <strong>Calendario</strong> oficial de la MDT para evitar solapamientos entre LSPD y BSDP.</p>', false, 'grid', { 'CALENDARIO', 'ORGANIZACIÓN' }, 'Emily Hunter' },
            { 'ASUNTOS INTERNOS · AUDITORÍA DE ARMERÍA', 'IAA · CIRCULAR', '<p>Asuntos Internos realizará auditorías semanales sobre las retiradas de armamento largo. Ningún agente sin la habilitación interna correspondiente podrá portar carabina o escopeta táctica.</p>', false, 'grid', { 'IAA', 'ARMERÍA' }, 'Sofía Delgado' },
            { 'JORNADA DE PUERTAS ABIERTAS Y RELACIONES PÚBLICAS', 'RR.PP · EVENTO', '<p>El departamento de Relaciones Públicas solicita 4 voluntarios uniformados de gala para la exhibición ciudadana en Plaza Legion Square. Se otorgará mención en el historial profesional.</p>', false, 'grid', { 'RR.PP', 'EVENTOS' }, 'Carlos Navarro' },
            { 'CONTROL PORTUARIO Y GUARDACOSTAS', 'ASD · OPERATIVO', '<p>Aumenta la actividad de lanchas sin matrícula en el puerto sur y la costa de Chumash. Se solicita a los agentes con licencia de Guardacostas realizar patrullajes marítimos preventivos al anochecer.</p>', false, 'grid', { 'MARÍTIMO', 'CONTRABANDO' }, 'Marcus Vance' },
            { 'PROCEDIMIENTO DE TRASLADO A PRISIÓN FEDERAL', 'LSPD · PROTOCOLO', '<p>Todo traslado a Bolingbroke con condenas superiores a 35 meses o detenidos de bandas organizadas deberá realizarse en furgón blindado escoltado por un mínimo de dos patrullas.</p>', false, 'grid', { 'PRISIÓN', 'TRASLADOS' }, 'Javier Ríos' },
            { 'RECONOCIMIENTO AL MÉRITO POLICIAL DEL MES', 'JEFATURA · MENCIÓN', '<p>Jefatura felicita a todo el cuerpo por la reducción del 18% en robos comerciales durante el último mes. Las propuestas de condecoraciones estarán abiertas hasta el día 30.</p>', false, 'grid', { 'JEFATURA', 'MÉRITO' }, 'Mateo Silva' },
        }
        for idx, a in ipairs(annSeeds) do
            MySQL.insert.await([[
                INSERT INTO dp_phone_job_records
                    (portal, job_name, category, title, subtitle, body, status, meta_json, author_name, created_at)
                VALUES ('mdt', 'police', 'announcement', ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? HOUR))
            ]], {
                a[1],
                a[2],
                a[3],
                a[4] and 'fijado' or 'activo',
                json.encode({
                    pinned = a[4],
                    layout = a[5],
                    tags = a[6],
                    deptTag = a[2],
                }),
                a[7],
                (idx - 1) * 7,
            })
        end
    end

    -- Sembrar 12 informes policiales completos si hay pocos
    local repCount = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = 'mdt' AND job_name = 'police' AND category = 'report'"
    ) or 0
    if tonumber(repCount) < 8 then
        local repSeeds = {
            {
                num = 'LSPD-55', corp = 'LSPD', title = 'Robo a establecimiento comercial con intento de homicidio en 2º Grado',
                author = 'Marcus Vance', status = 'registrado', location = 'Strawberry Ave · Vías del Metro',
                tags = { 'Intento de Homicidio', 'Robo / Atraco' },
                body = 'Los compañeros Vance y Hunter acuden a un aviso de robo en establecimiento comercial. Solicitan apoyo a las unidades Navarro y Torres e inician persecución en vehículo.\n\nTras varios minutos, los sospechosos abandonan el vehículo al caer por el acceso a las vías del metro junto a Vanilla Unicorn, iniciando huida a pie.\n\nDurante la interceptación, uno de los sujetos intenta agredir con arma blanca al oficial Navarro e intenta sustraer un patrulla, siendo reducido mediante táser y detenido sin heridos graves. Se solicitó asistencia SAED preventiva.',
                suspects = { { name = 'Aaliyah Savage', cid = 'AS49K12P', state = 'Detenido' }, { name = 'Riley Ellsworth', cid = 'RE88V04M', state = 'Detenido' } },
                vehicles = { { plate = 'WJA2BVS3', model = 'Sultan RS' } },
                tac = { name = 'Mateo Silva', cid = 'LSPD-001' },
                officers = { { name = 'Marcus Vance', cid = 'LSPD-004' }, { name = 'Emily Hunter', cid = 'LSPD-005' }, { name = 'Carlos Navarro', cid = 'LSPD-006' } },
                witnesses = { { name = 'Dependiente 24/7', phone = '555-8821', role = 'Víctima' } },
                charges = { { suspect = 'Aaliyah Savage', article = '3.12', title = 'Robo con violencia o intimidación', fine = 3500, months = 25 }, { suspect = 'Aaliyah Savage', article = '2.14', title = 'Intento de homicidio en 2º grado', fine = 8500, months = 45 } },
                evidences = { { code = 'EV-5501', label = 'Navaja táctica con restos biológicos', qty = 1, locker = 'Cajón B-14', url = '' }, { code = 'EV-5502', label = 'Bolsa con efectivo sustraído ($4.250)', qty = 1, locker = 'Caja Fuerte #2', url = '' } },
            },
            {
                num = 'LSPD-54', corp = 'LSPD', title = 'Intento de homicidio en segundo grado a un funcionario público',
                author = 'Sofía Delgado', status = 'registrado', location = 'Vespucci Blvd · Cruce Legion',
                tags = { 'Intento de Homicidio', 'Persecución' },
                body = 'La persecución transcurrió con normalidad hasta que el señor Parker decidió bajar de su vehículo e iniciar una huida a pie. Se logró reducir con táser, pero intentó zafarse atacando al oficial en el brazo.\n\nTras establecer perímetro y negociación controlada, el individuo depuso el arma y se entregó a las unidades presentes. Se procedió a su traslado a Mission Row y custodia de evidencias.',
                suspects = { { name = 'Colt Parker', cid = 'EB6AFZ18', state = 'Detenido' } },
                vehicles = { { plate = 'KPL9421X', model = 'Buffalo STX' } },
                tac = { name = 'Mateo Silva', cid = 'LSPD-001' },
                officers = { { name = 'Sofía Delgado', cid = 'LSPD-002' }, { name = 'Javier Ríos', cid = 'LSPD-003' }, { name = 'Diego Torres', cid = 'LSPD-008' } },
                witnesses = {},
                charges = { { suspect = 'Colt Parker', article = '6.5', title = 'Agresión grave a agente de la autoridad', fine = 5000, months = 35 } },
                evidences = { { code = 'EV-5401', label = 'Punzón metálico intervenido', qty = 1, locker = 'Cajón A-09', url = '' } },
            },
            {
                num = 'LSPD-53', corp = 'LSPD', title = '[DB] Actividades sospechosas y posible desguace ilegal de vehículos',
                author = 'Elena Morales', status = 'en_revision', location = 'La Mesa · Nave Industrial 14',
                tags = { 'Detective Bureau', 'Restringido' },
                body = 'Seguimiento discreto realizado por unidades de Detective Bureau durante 48 horas sobre nave industrial en La Mesa. Se observan entradas nocturnas de vehículos deportivos sin matrícula y furgonetas de carga.\n\nSe mantiene vigilancia abierta a la espera de orden judicial de registro.',
                suspects = { { name = 'Dante Morales', cid = 'DM91X3K2', state = 'Investigado' } },
                vehicles = { { plate = 'SIN-MATR', model = 'Elegy Retro' }, { plate = 'VAN8821K', model = 'Burrito' } },
                tac = { name = 'Elena Morales', cid = 'LSPD-007' },
                officers = { { name = 'Elena Morales', cid = 'LSPD-007' } },
                witnesses = {},
                charges = {},
                evidences = { { code = 'EV-5301', label = 'Placas de matrícula duplicadas halladas en contenedor', qty = 4, locker = 'DB-03', url = '' } },
            },
            {
                num = 'LSPD-52', corp = 'LSPD', title = '[DB] Tiroteo puerto Buccaneer Way · Embarcación sospechosa',
                author = 'Elena Morales', status = 'en_revision', location = 'Puerto Sur · Buccaneer Way',
                tags = { 'Detective Bureau', 'Armas' },
                body = 'Aviso de múltiples detonaciones en zona de contenedores. A la llegada de patrullas se localizan casquillos calibre 5.56mm y rastros de embarque apresurado hacia mar abierto.',
                suspects = { { name = 'Sujeto sin identificar #1', cid = 'DESCONOCIDO', state = 'Huido' } },
                vehicles = { { plate = 'NAUT-09', model = 'Dinghy Negra' } },
                tac = { name = 'Javier Ríos', cid = 'LSPD-003' },
                officers = { { name = 'Elena Morales', cid = 'LSPD-007' }, { name = 'Javier Ríos', cid = 'LSPD-003' } },
                witnesses = { { name = 'Vigilante Portuario', phone = '555-3109', role = 'Testigo' } },
                charges = {},
                evidences = { { code = 'EV-5201', label = 'Casquillos 5.56mm recogidos para balística', qty = 14, locker = 'Lab-11', url = '' } },
            },
            {
                num = 'LSPD-51', corp = 'LSPD', title = 'Robo a Digital Den · Mirror Park',
                author = 'Emily Hunter', status = 'cerrado', location = 'Mirror Park Blvd · Digital Den',
                tags = { 'Robo / Atraco' },
                body = 'Dos individuos fuerzan la cerradura trasera de Digital Den sustrayendo terminales móviles y componentes electrónicos. Interceptados en el túnel del aeropuerto por unidades Adam-10 y Lincoln-04.',
                suspects = { { name = 'Travis Bell', cid = 'TB22L91Q', state = 'Detenido' } },
                vehicles = { { plate = 'DIG4401M', model = 'Kuruma' } },
                tac = { name = 'Marcus Vance', cid = 'LSPD-004' },
                officers = { { name = 'Emily Hunter', cid = 'LSPD-005' }, { name = 'Carlos Navarro', cid = 'LSPD-006' } },
                witnesses = {},
                charges = { { suspect = 'Travis Bell', article = '3.5', title = 'Robo en establecimiento comercial', fine = 2200, months = 18 } },
                evidences = { { code = 'EV-5101', label = 'Terminales electrónicos recuperados', qty = 9, locker = 'Cajón C-04', url = '' } },
            },
            {
                num = 'LSPD-50', corp = 'LSPD', title = 'Asalto a furgón blindado Gruppe Sechs',
                author = 'Javier Ríos', status = 'registrado', location = 'Autopista Olímpica · Salida 4',
                tags = { 'METRO / Táctico', 'Robo / Atraco' },
                body = 'Despliegue táctico METRO y AIR-1 ante bloqueo de furgón blindado en autopista. Se recuperó el 100% de las sacas de efectivo tras neutralizar el vehículo de fuga con banda de clavos.',
                suspects = { { name = 'Viktor Kovalenko', cid = 'VK77R19S', state = 'Detenido' } },
                vehicles = { { plate = 'GRP9012B', model = 'Stockade' }, { plate = 'BLK7721Z', model = 'Jugular' } },
                tac = { name = 'Mateo Silva', cid = 'LSPD-001' },
                officers = { { name = 'Javier Ríos', cid = 'LSPD-003' }, { name = 'Marcus Vance', cid = 'LSPD-004' }, { name = 'Sofía Delgado', cid = 'LSPD-002' } },
                witnesses = { { name = 'Conductor Gruppe Sechs', phone = '555-7741', role = 'Víctima' } },
                charges = { { suspect = 'Viktor Kovalenko', article = '3.15', title = 'Asalto a transporte blindado', fine = 9500, months = 50 } },
                evidences = { { code = 'EV-5001', label = 'Sacas de efectivo precintadas', qty = 4, locker = 'Bóveda #1', url = '' } },
            },
            {
                num = 'LSPD-49', corp = 'LSPD', title = 'Incautación de sustancias estupefacientes en control vial',
                author = 'Carlos Navarro', status = 'cerrado', location = 'Great Ocean Hwy · Chumash',
                tags = { 'Narcóticos', 'Tráfico' },
                body = 'Durante parada de tráfico por exceso de velocidad (+65 km/h) se detecta fuerte olor y doble fondo en maletero con 38 paquetes de cocaína listos para distribución.',
                suspects = { { name = 'Marco Rossi', cid = 'MR55J80L', state = 'Detenido' } },
                vehicles = { { plate = 'CHM3102P', model = 'Tailgater S' } },
                tac = { name = 'Sofía Delgado', cid = 'LSPD-002' },
                officers = { { name = 'Carlos Navarro', cid = 'LSPD-006' } },
                witnesses = {},
                charges = { { suspect = 'Marco Rossi', article = '5.5', title = 'Tráfico o venta de cocaína', fine = 4000, months = 34 } },
                evidences = { { code = 'EV-4901', label = 'Paquetes de cocaína (38 uds)', qty = 38, locker = 'Narcóticos-02', url = '' } },
            },
            {
                num = 'LSPD-48', corp = 'LSPD', title = 'Carrera ilegal organizada en autopista Senora',
                author = 'Marcus Vance', status = 'cerrado', location = 'Senora Freeway · Km 12',
                tags = { 'Tráfico', 'Persecución' },
                body = 'Intervención de unidades Interceptor (HSIU) ante concentración de 8 deportivos realizando carreras nocturnas. Se interceptaron 2 vehículos y se descontaron 6 puntos de licencia a los conductores.',
                suspects = { { name = 'Kieran Fox', cid = 'KF31N88D', state = 'Sancionado' } },
                vehicles = { { plate = 'FAST881R', model = 'Comet S2' } },
                tac = { name = 'Marcus Vance', cid = 'LSPD-004' },
                officers = { { name = 'Marcus Vance', cid = 'LSPD-004' }, { name = 'Emily Hunter', cid = 'LSPD-005' } },
                witnesses = {},
                charges = { { suspect = 'Kieran Fox', article = '1.15', title = 'Carreras ilegales en vía pública', fine = 1500, months = 15 } },
                evidences = {},
            },
            {
                num = 'LSPD-47', corp = 'LSPD', title = 'Inspección comercial · Local sin licencia de alcohol y casino clandestino',
                author = 'Sofía Delgado', status = 'registrado', location = 'Vinewood Blvd · Sótano 4',
                tags = { 'Incautación', 'Licencias' },
                body = 'Inspección conjunta detecta venta de bebidas alcohólicas y dos mesas de póker sin licencia estatal (LIC-HOS-01 / LIC-JUE-01). Se levanta acta y se precinta el local.',
                suspects = { { name = 'Hector Salazar', cid = 'HS60P14W', state = 'Citado' } },
                vehicles = {},
                tac = { name = 'Sofía Delgado', cid = 'LSPD-002' },
                officers = { { name = 'Sofía Delgado', cid = 'LSPD-002' }, { name = 'Carlos Navarro', cid = 'LSPD-006' } },
                witnesses = {},
                charges = { { suspect = 'Hector Salazar', article = '8.9', title = 'Casino o juego clandestino', fine = 6000, months = 20 } },
                evidences = { { code = 'EV-4701', label = 'Maletines de fichas sin registro', qty = 2, locker = 'Cajón D-01', url = '' } },
            },
            {
                num = 'LSPD-46', corp = 'LSPD', title = 'Obra clandestina paralizada sin licencia DP-Housing',
                author = 'Carlos Navarro', status = 'cerrado', location = 'Mirror Park · Parcela 18',
                tags = { 'Licencias', 'Administrativo' },
                body = 'Ante aviso vecinal se verifica ampliación estructural en parcela privada careciendo el propietario de Licencia de Obra Mayor (LIC-OBR-01). Se emite sanción administrativa.',
                suspects = { { name = 'Owen Mercer', cid = 'OM19C44V', state = 'Sancionado' } },
                vehicles = {},
                tac = { name = 'Carlos Navarro', cid = 'LSPD-006' },
                officers = { { name = 'Carlos Navarro', cid = 'LSPD-006' } },
                witnesses = {},
                charges = { { suspect = 'Owen Mercer', article = '8.1', title = 'Construcción ilegal sin permiso', fine = 2500, months = 0 } },
                evidences = {},
            },
        }
        for idx, rp in ipairs(repSeeds) do
            MySQL.insert.await([[
                INSERT INTO dp_phone_job_records
                    (portal, job_name, category, title, subtitle, body, status, meta_json, author_name, created_at)
                VALUES ('mdt', 'police', 'report', ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? HOUR))
            ]], {
                rp.title,
                rp.num,
                rp.body,
                rp.status,
                json.encode({
                    reportNumber = rp.num,
                    corp = rp.corp,
                    location = rp.location,
                    tags = rp.tags,
                    suspects = rp.suspects,
                    vehicles = rp.vehicles,
                    tacCommander = rp.tac,
                    officers = rp.officers,
                    witnesses = rp.witnesses,
                    charges = rp.charges,
                    evidences = rp.evidences,
                    notes = {},
                }),
                rp.author,
                (idx - 1) * 9,
            })
        end
    end

    -- Sembrar 10 citas ciudadanas + 4 citaciones internas si está vacío
    local appCount = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = 'mdt' AND job_name = 'police' AND category = 'appointment'"
    ) or 0
    if tonumber(appCount) < 5 then
        local appSeeds = {
            -- Atención ciudadana (10)
            { scope = 'citizen', name = 'William Cooper', cid = 'Q8473E88', modality = 'Presencial', dept = 'Tráfico · LSPD', phone = '5209689909', status = 'pendiente', reg = '28/12/2026 14:10', cita = '', body = 'Hola buenas, pido cita presencial por el tema de 3 multas de radar que me han llegado esta semana en autopista del sur y quiero revisar la documentación antes de abonarlas.' },
            { scope = 'citizen', name = 'Kiara Anderson', cid = 'KX07G3G5', modality = 'Presencial', dept = 'Administrativo · LSPD', phone = '9070445056', status = 'atendida', reg = '27/12/2026 20:06', cita = '28/12/2026 12:00', body = 'Hola, buenas. Estoy interesada en el puesto de administrativo y recepción en comisaría de Mission Row. Aporto currículum y referencias previas.' },
            { scope = 'citizen', name = 'Marvin Rockefeller', cid = 'MZF81T5N', modality = 'Presencial', dept = 'Administrativo · LSPD', phone = '9078027571', status = 'atendida', reg = '27/12/2026 12:19', cita = '27/12/2026 18:54', body = 'Buenas, me han llamado de este departamento hace unos días respecto a la renovación de mi licencia comercial y venta de alcohol para mi local en Mirror Park.' },
            { scope = 'citizen', name = 'Jordan Brooks', cid = 'QU28L3P7', modality = 'Presencial', dept = 'Academia · LSPD', phone = '9072253378', status = 'atendida', reg = '26/12/2026 12:13', cita = '27/12/2026 20:00', body = 'Solicito cita para pedir información detallada sobre cómo funciona la Academia de la LSPD, fechas de pruebas físicas y requisitos de acceso.' },
            { scope = 'citizen', name = 'Daphne Birkeland', cid = 'ZQ4N8G8M', modality = 'Presencial', dept = 'Administrativo · LSPD', phone = '8029532593', status = 'atendida', reg = '25/12/2026 14:44', cita = '26/12/2026 18:00', body = 'Gerente de Ammu-Nation Black Eagle solicita reunión presencial con Jefatura para renovar el convenio de suministros y descuentos policiales.' },
            { scope = 'citizen', name = 'Nicole Smith', cid = 'YCR8W5X3', modality = 'Telefónica', dept = 'Academia · LSPD', phone = '8022619288', status = 'atendida', reg = '24/12/2026 22:07', cita = '25/12/2026 16:35', body = 'Buenas, sería para informarme telefónicamente sobre la próxima convocatoria de la Academia de la LSPD y documentación médica necesaria.' },
            { scope = 'citizen', name = 'Axel White', cid = 'PZ7QL84Z', modality = 'Presencial', dept = 'Licencias · LSPD', phone = '8029202559', status = 'pendiente', reg = '24/12/2026 19:24', cita = '', body = 'Solicito cita para tramitar la licencia de caza deportiva y la licencia de obra mayor (DP-Housing) para mi parcela en Vinewood Hills.' },
            { scope = 'citizen', name = 'Samuel Gallardo', cid = 'SG91M2K4', modality = 'Presencial', dept = 'Denuncias · LSPD', phone = '5203418820', status = 'pendiente', reg = '24/12/2026 17:03', cita = '', body = 'Quiero interponer una denuncia formal por robo de vehículo y daños en mi taller mecánico de La Mesa. Dispongo de grabaciones y testigos.' },
            { scope = 'citizen', name = 'Valeria Mendoza', cid = 'VM44P9T1', modality = 'Telefónica', dept = 'Licencias · LSPD', phone = '9075541190', status = 'atendida', reg = '23/12/2026 15:40', cita = '24/12/2026 11:15', body = 'Consulta sobre requisitos para obtener la licencia de explotación de casino / apuestas deportivas y permiso de ocio nocturno.' },
            { scope = 'citizen', name = 'Lucas Navarro', cid = 'LN78D3R6', modality = 'Presencial', dept = 'Tráfico · LSPD', phone = '8027783412', status = 'atendida', reg = '22/12/2026 18:50', cita = '23/12/2026 19:00', body = 'Solicito revisión para recuperar puntos del carnet de conducción Clase B y retirada de vehículo del depósito municipal.' },
            -- Citaciones Internas / Mandos (4)
            { scope = 'internal', name = 'Emily Hunter', cid = 'LSPD-005', modality = 'Presencial · Despacho Jefatura', dept = 'Ascenso · Jefatura', phone = '555-0105', status = 'pendiente', reg = '28/12/2026 15:00', cita = '28/12/2026 21:30', body = 'Citación formal por parte de Capitanía para valoración de ascenso a Oficial III tras completar las prácticas de RTD con evaluación sobresaliente.' },
            { scope = 'internal', name = 'Carlos Navarro', cid = 'LSPD-006', modality = 'Presencial · Sala Reuniones', dept = 'Asesoría · Mandos', phone = '555-0106', status = 'pendiente', reg = '28/12/2026 13:45', cita = '28/12/2026 20:00', body = 'El agente solicita asesoría con un Teniente/Capitán para resolver dudas sobre el ingreso en la división de Tráfico e Interceptor (HSIU).' },
            { scope = 'internal', name = 'Diego Torres', cid = 'LSPD-008', modality = 'Presencial · Despacho IAA', dept = 'Expediente · IAA', phone = '555-0108', status = 'pendiente', reg = '27/12/2026 22:15', cita = '29/12/2026 19:00', body = 'Comparecencia obligatoria ante Asuntos Internos para revisión de procedimiento en persecución Código 3 del día 26/12.' },
            { scope = 'internal', name = 'Marcus Vance', cid = 'LSPD-004', modality = 'Presencial · Despacho Jefatura', dept = 'Evaluación · Jefatura', phone = '555-0104', status = 'atendida', reg = '26/12/2026 18:00', cita = '27/12/2026 19:30', body = 'Reunión presencial de seguimiento de horas semanales, coordinación aérea ASD y planificación de próximos briefings.' },
        }
        for idx, ap in ipairs(appSeeds) do
            MySQL.insert.await([[
                INSERT INTO dp_phone_job_records
                    (portal, job_name, category, title, subtitle, body, status, target_cid, target_name, meta_json, author_name, created_at)
                VALUES ('mdt', 'police', 'appointment', ?, ?, ?, ?, ?, ?, ?, 'Recepción LSPD', DATE_SUB(NOW(), INTERVAL ? HOUR))
            ]], {
                ap.name,
                ap.dept,
                ap.body,
                ap.status,
                ap.cid,
                ap.name,
                json.encode({
                    scope = ap.scope,
                    modality = ap.modality,
                    dept = ap.dept,
                    phone = ap.phone,
                    registeredStr = ap.reg,
                    appointmentStr = ap.cita,
                    handledBy = ap.status == 'atendida' and 'Mateo Silva' or '',
                }),
                (idx - 1) * 5,
            })
        end
    end

    -- Sembrar 4 briefings de ejemplo (varios en el mismo día a distintas horas) si está vacío
    local brCount = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = 'mdt' AND job_name = 'police' AND category = 'briefing'"
    ) or 0
    if tonumber(brCount) == 0 then
        local todayIso = os.date('%Y-%m-%d')
        local yestIso = os.date('%Y-%m-%d', os.time() - 86400)
        local brSeeds = {
            {
                title = 'Briefing Turno Noche · Operativo Norte',
                dateIso = todayIso,
                timeStr = '21:00',
                shiftType = 'Turno Noche',
                status = 'en_curso',
                hostName = 'Mateo Silva',
                hostRank = 'Capitán',
                summaryHtml = '<p><strong>Objetivos del turno nocturno:</strong> reforzar presencia en Vinewood, Rockford Hills y autopista norte tras los avisos de carreras ilegales y robos a comercios.</p><ul><li>Prioridad a unidades Interceptor en Senora Freeway.</li><li>Coordinación directa con AIR-1 en caso de fuga Código 3.</li></ul>',
                notes = {
                    { id = 'n1', time = '21:02', tag = 'Consigna', text = 'Todas las unidades deberán confirmar su referencia de blip en el mapa antes de salir de garaje.', author = 'Mateo Silva' },
                    { id = 'n2', time = '21:06', tag = 'Zona caliente', text = 'Vigilancia intensiva en Joyería Vangelico y Pacific Standard entre 21:30 y 23:00.', author = 'Sofía Delgado' },
                    { id = 'n3', time = '21:11', tag = 'Asignación', text = 'Adam-10 (Vance / Hunter) sector centro · Lincoln-04 (Navarro) radar autopista oeste.', author = 'Mateo Silva' },
                },
                units = { 'Adam-10 · Vance / Hunter', 'Interceptor-02 · Ríos', 'AIR-1 · Delgado', 'Lincoln-04 · Navarro' },
                media = {},
            },
            {
                title = 'Briefing Turno Tarde · Control Comercial y Licencias',
                dateIso = todayIso,
                timeStr = '16:00',
                shiftType = 'Turno Tarde',
                status = 'finalizado',
                hostName = 'Sofía Delgado',
                hostRank = 'Teniente I',
                summaryHtml = '<p>Inspección rutinaria de licencias comerciales, venta de alcohol y licencias de obra (DP-Housing) en Mirror Park y Vespucci.</p>',
                notes = {
                    { id = 'n1', time = '16:05', tag = 'Consigna', text = 'Comprobar en el Registro Unificado de Licencias antes de emitir sanción administrativa.', author = 'Sofía Delgado' },
                    { id = 'n2', time = '16:18', tag = 'Decisión', text = 'Se conceden 24h de aviso previo en reformas menores sin licencia; obra mayor se paraliza al instante.', author = 'Sofía Delgado' },
                },
                units = { 'Adam-05 · Morales / Torres', 'Mary-01 · Gómez' },
                media = {},
            },
            {
                title = 'Briefing Academia RTD · Evaluación de Cadetes',
                dateIso = yestIso,
                timeStr = '19:30',
                shiftType = 'Academia / RTD',
                status = 'finalizado',
                hostName = 'Marcus Vance',
                hostRank = 'Sargento',
                summaryHtml = '<p>Repaso de códigos de radio 10-XX, paradas de tráfico de alto riesgo y protocolos de lectura de derechos Miranda.</p>',
                notes = {
                    { id = 'n1', time = '19:35', tag = 'Formación', text = 'Simulacro práctico en el aeropuerto de Sandy Shores completado con 4 cadetes aptos.', author = 'Marcus Vance' },
                },
                units = { 'RTD-01 · Vance', 'RTD-02 · Hunter' },
                media = {},
            },
            {
                title = 'Briefing Operativo METRO · Seguimiento Banda Sur',
                dateIso = yestIso,
                timeStr = '22:15',
                shiftType = 'Operativo Especial',
                status = 'finalizado',
                hostName = 'Javier Ríos',
                hostRank = 'Sargento II',
                summaryHtml = '<p>Coordinación entre Detective Bureau y METRO para vigilancia discreta en muelles y polígonos industriales.</p>',
                notes = {
                    { id = 'n1', time = '22:20', tag = 'Aviso', text = 'Prohibido utilizar sirenas en aproximación al perímetro de Cypress Flats.', author = 'Javier Ríos' },
                },
                units = { 'METRO-1 · Ríos', 'DB-02 · Morales' },
                media = {},
            },
        }
        for idx, b in ipairs(brSeeds) do
            MySQL.insert.await([[
                INSERT INTO dp_phone_job_records
                    (portal, job_name, category, title, subtitle, body, status, meta_json, author_name, created_at)
                VALUES ('mdt', 'police', 'briefing', ?, ?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? HOUR))
            ]], {
                b.title,
                b.dateIso .. ' ' .. b.timeStr,
                b.summaryHtml,
                b.status,
                json.encode({
                    dateIso = b.dateIso,
                    timeStr = b.timeStr,
                    shiftType = b.shiftType,
                    hostName = b.hostName,
                    hostRank = b.hostRank,
                    notes = b.notes,
                    units = b.units,
                    media = b.media,
                    boardBg = 'grid',
                    boardDataUrl = '',
                }),
                b.hostName,
                (idx - 1) * 6,
            })
        end
    end

    -- Sembrar eventos de calendario colaborativo del mes actual si está vacío
    local calCount = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = 'mdt' AND job_name = 'police' AND category = 'calendar_day'"
    ) or 0
    if tonumber(calCount) == 0 then
        local ym = os.date('%Y-%m')
        local nowTs = os.time()
        local calSeeds = {
            { ym .. '-14', 'RTD | Renovación de licencias', 'Revisión práctica de habilitaciones tácticas e interceptor en el aeropuerto.', 'Mateo Silva', 'Capitán' },
            { ym .. '-18', 'ASD | Reunión 21:00', 'Coordinación aérea, mantenimiento de helicópteros y protocolos nocturnos.', 'Marcus Vance', 'Sargento' },
            { ym .. '-19', 'RTD · Práctica de narración 19:00h', 'Simulacro de radio 10-XX y procedimientos de detención para cadetes.', 'Emily Hunter', 'Oficial II' },
            { ym .. '-23', 'DB | Revisión de expedientes', 'Cierre de investigaciones abiertas y seguimiento de bandas.', 'Elena Morales', 'Detective II' },
            { ym .. '-26', 'Briefing General de Turno 21:00h', 'Asignación de patrullas, control de velocidad en autopista y zonas calientes.', 'Sofía Delgado', 'Teniente I' },
            { ym .. '-27', 'RR.PP | Jornada de puertas abiertas', 'Visita guiada en Mission Row y exhibición de flota policial.', 'Carlos Navarro', 'Cabo II' },
            { ym .. '-30', 'SEMANA ENTREVISTAS ACADEMIA LSPD', 'Entrevistas personales y pruebas físicas a nuevos aspirantes.', 'Mateo Silva', 'Capitán' },
        }
        for _, c in ipairs(calSeeds) do
            MySQL.insert.await([[
                INSERT INTO dp_phone_job_records
                    (portal, job_name, category, title, subtitle, body, status, meta_json, author_name)
                VALUES ('mdt', 'police', 'calendar_day', ?, ?, ?, 'activo', ?, ?)
            ]], {
                c[2],
                c[1],
                c[3],
                json.encode({
                    dateIso = c[1],
                    createdByName = c[4],
                    createdByGrade = c[5],
                    createdAtTs = nowTs,
                    editedByName = c[4],
                    editedByGrade = c[5],
                    editedAtTs = nowTs,
                }),
                c[4],
            })
        end
    end

    -- Sembrar alertas activas / búsqueda y captura de ciudadanos y bandas (NO policías)
    local alertCount = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = 'mdt' AND job_name = 'police' AND category = 'alert'"
    ) or 0
    if tonumber(alertCount) < 10 then
        local wantedSeeds = {
            { 'Ray Savage', 'I10IN8LG', 'DETENER E IMPUTAR DELITO', 'Sospechoso principal de atraco armado en Fleeca Bank y huida en deportivo negro. Armado.', 'pendiente', true, 'https://docs.fivem.net/peds/g_m_y_ballasout_01.webp' },
            { 'Kendrick Dayvon', 'VXLX7F0C', 'CONTACTAR CON DETECTIVES', 'Vinculado a tráfico de armas en Grove Street. No actuar sin apoyo de Detective Bureau.', 'pendiente', true, 'https://docs.fivem.net/peds/s_m_y_prisoner_01.webp' },
            { 'Trey Osby', 'T8E570E5', 'DETENER E IMPUTAR DELITO', 'Fuga de control policial en Del Perro Freeway y conducción temeraria reiterada.', 'pendiente', false, '' },
            { 'Mark Tormes Correa', 'R4TLC1S8', 'DETENER E IMPUTAR DELITO', 'Robo con fuerza en 24/7 de Mirror Park e impago de citación judicial.', 'pendiente', false, '' },
            { 'Héctor "El Flaco" Ríos', 'MX92K41A', 'ORDEN DE ARRESTO FEDERAL', 'Integrante de célula en Cypress Flats buscado por tenencia ilícita de explosivos.', 'pendiente', true, 'https://docs.fivem.net/peds/g_m_y_mexgoon_01.webp' },
            { 'Tyrone "Big T" Wallace', 'BL77K92D', 'SUJETO ARMADO · EXTREMAR PRECAUCIÓN', 'Tiroteo en Davis con implicación en robo de furgón blindado.', 'pendiente', true, 'https://docs.fivem.net/peds/g_m_y_famfor_01.webp' },
            { 'Viktor Volkov', 'RS40M19E', 'CONTACTAR CON INTELIGENCIA', 'Sospechoso de contrabando portuario en Terminal de Los Santos.', 'pendiente', true, 'https://docs.fivem.net/peds/u_m_y_prisoner_01.webp' },
            { 'Caleb "Grim" Thornton', 'LS55P03F', 'DETENER E IMPUTAR DELITO', 'Asalto a taller en Sandy Shores y robo de motocicleta deportiva.', 'pendiente', true, 'https://docs.fivem.net/peds/g_m_y_lost_01.webp' },
            { 'Diego Mendoza', 'VG19Q82H', 'IDENTIFICAR Y RETENER', 'Testigo clave e implicado en carreras ilegales nocturnas en Vinewood.', 'pendiente', false, 'https://docs.fivem.net/peds/g_m_y_mexgoon_01.webp' },
            { 'Malik Carter', 'DV64Z11K', 'DETENER E IMPUTAR DELITO', 'Venta de sustancias ilícitas en Vespucci Beach y resistencia a la autoridad.', 'pendiente', false, 'https://docs.fivem.net/peds/g_m_y_ballasout_01.webp' },
            { 'Bruno Bellini', 'IT83W50M', 'ORDEN JUDICIAL DE DETENCIÓN', 'Estafa bancaria y falsificación de documentación de vehículos de lujo.', 'pendiente', false, '' },
            { 'Sasha Petrov', 'EK29N74P', 'DETENER E IMPUTAR DELITO', 'Allanamiento de morada en Rockford Hills y fuga en helicóptero.', 'pendiente', true, 'https://docs.fivem.net/peds/s_m_y_prisoner_01.webp' },
            { 'Jaxson "Rusty" Miller', 'LST4401B', 'IDENTIFICAR Y RETENER', 'Miembro de The Lost MC capturado tras altercado en Blaine County.', 'resuelto', true, 'https://docs.fivem.net/peds/g_m_y_lost_01.webp' },
            { 'Dante Brooks', 'FAM8832C', 'DETENER E IMPUTAR DELITO', 'Capturado tras persecución en Chamberlain Hills. Expediente cerrado.', 'resuelto', false, 'https://docs.fivem.net/peds/u_m_y_prisoner_01.webp' },
            { 'Owen Gallagher', 'IR91C04X', 'DETENER E IMPUTAR DELITO', 'Detenido en control rutinario en Great Ocean Highway.', 'resuelto', false, '' },
            { 'Raúl "Cobra" Vega', 'MX33L61Z', 'CONTACTAR CON DETECTIVES', 'Entregado a juzgados tras declaración con Detective Bureau.', 'resuelto', true, 'https://docs.fivem.net/peds/g_m_y_famfor_01.webp' },
        }
        for _, w in ipairs(wantedSeeds) do
            MySQL.insert.await([[
                INSERT INTO dp_phone_job_records
                    (portal, job_name, category, title, subtitle, body, status, meta_json, author_name, target_cid, target_name)
                VALUES ('mdt', 'police', 'alert', ?, ?, ?, ?, ?, 'Jefatura LSPD', ?, ?)
            ]], {
                w[1],
                w[3],
                w[4],
                w[5],
                json.encode({ dangerous = w[6], photoUrl = w[7] }),
                w[2],
                w[1],
            })
        end
    end

    local count = MySQL.scalar.await(
        "SELECT COUNT(*) FROM dp_phone_job_accounts WHERE portal = 'mdt' AND job_name = 'police'"
    ) or 0
    if tonumber(count) >= 8 then return end

    local demoAgents = {
        { 'LSPD001A', '255', 'Emily Hunter', 'Oficial II', 2, 'Recruit Training Division', 'Activo', '2026-04-12', '555-0101' },
        { 'LSPD002B', '688', 'Hunter Russell', 'Cabo I', 4, 'Metropolitan Division', 'Activo', '2026-02-18', '555-0102' },
        { 'LSPD003C', '142', 'Dwayne Patton', 'Oficial II', 2, 'General', 'Activo', '2026-05-03', '555-0103' },
        { 'LSPD004D', '310', 'Elena Morales', 'Detective II', 8, 'Detective Bureau', 'Activo', '2025-11-22', '555-0104' },
        { 'LSPD005E', '419', 'Marcus Vance', 'Sargento', 9, 'Air Support Division', 'Activo', '2025-09-10', '555-0105' },
        { 'LSPD006F', '504', 'Sofía Delgado', 'Teniente I', 10, 'Asuntos Internos', 'Activo', '2025-07-04', '555-0106' },
        { 'LSPD007G', '118', 'Carlos Navarro', 'Cabo II', 5, 'Relaciones Públicas', 'Activo', '2026-01-15', '555-0107' },
        { 'LSPD008H', '731', 'Liam OConnor', 'Oficial III', 3, 'Metropolitan Division', 'Vacaciones', '2026-03-21', '555-0108' },
        { 'LSPD009I', '822', 'Nadia Kovács', 'Detective I', 7, 'Detective Bureau', 'Activo', '2025-12-08', '555-0109' },
        { 'LSPD010J', '905', 'Mateo Silva', 'Capitán', 12, 'Recruit Training Division', 'Activo', '2025-05-19', '555-0110' },
    }

    for _, ag in ipairs(demoAgents) do
        local notesObj = {
            profStatus = ag[7],
            hireDate = ag[8],
            workPhone = ag[9],
            gradeName = ag[4],
            gradeLevel = ag[5],
            divisionsAssignments = {},
        }
        MySQL.query.await([[
            INSERT IGNORE INTO dp_phone_job_accounts
                (portal, job_name, citizenid, badge_id, display_name, password, default_password, must_change_password, division, internal_licenses_json, notes)
            VALUES ('mdt', 'police', ?, ?, ?, 'LSPD-9999', 'LSPD-9999', 0, ?, '[]', ?)
        ]], { ag[1], ag[2], ag[3], ag[6], json.encode(notesObj) })
    end
end

-- ============================================================================
-- HELPERS DE CUENTA Y SESIÓN
-- ============================================================================
local function ensureAccountForPlayer(portal, Player)
    if not Player or not Player.PlayerData then return nil end
    local jobName = Player.PlayerData.job and Player.PlayerData.job.name or ''
    local meta = getPortalJobMeta(portal, jobName)
    if not meta then return nil end

    local cid = tostring(Player.PlayerData.citizenid or '')
    if cid == '' then return nil end

    local row = MySQL.single.await(
        'SELECT * FROM dp_phone_job_accounts WHERE portal = ? AND citizenid = ? LIMIT 1',
        { portal, cid }
    )

    if not row then
        local defPass = generateProvisionalPassword(meta.passPrefix)
        local fullName = getPlayerFullName(Player)
        local insertId = MySQL.insert.await([[
            INSERT INTO dp_phone_job_accounts
                (portal, job_name, citizenid, badge_id, display_name, password, default_password, must_change_password, division, internal_licenses_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'General', '[]')
        ]], { portal, jobName, cid, cid, fullName, defPass, defPass })

        row = MySQL.single.await('SELECT * FROM dp_phone_job_accounts WHERE id = ? LIMIT 1', { insertId })
    elseif row.job_name ~= jobName then
        MySQL.update.await('UPDATE dp_phone_job_accounts SET job_name = ? WHERE id = ?', { jobName, row.id })
        row.job_name = jobName
    end

    return row
end

local function formatAccount(row, Player)
    if not row then return nil end
    local meta = getPortalJobMeta(row.portal, row.job_name) or {
        code = string.upper(row.job_name or ''),
        shortName = row.job_name or '',
        fullName = row.job_name or '',
        jurisdiction = 'San Andreas',
    }
    local isOwnerOnline = Player and Player.PlayerData and tostring(Player.PlayerData.citizenid) == tostring(row.citizenid)
    local gradeName = isOwnerOnline and Player.PlayerData.job and Player.PlayerData.job.grade and Player.PlayerData.job.grade.name or 'Agente / Operario'
    local gradeLevel = isOwnerOnline and Player.PlayerData.job and Player.PlayerData.job.grade and tonumber(Player.PlayerData.job.grade.level) or 0
    local isBoss = isOwnerOnline and Player.PlayerData.job and (Player.PlayerData.job.isboss == true or gradeLevel >= 3) or false
    local onDuty = isOwnerOnline and Player.PlayerData.job and (Player.PlayerData.job.onduty == true) or false

    return {
        id = tonumber(row.id),
        portal = row.portal,
        jobName = row.job_name,
        citizenid = row.citizenid,
        badgeId = row.badge_id,
        displayName = row.display_name,
        mustChangePassword = dbBool(row.must_change_password),
        division = row.division or 'General',
        internalLicenses = safeJsonDecode(row.internal_licenses_json, {}),
        notes = row.notes or '',
        gradeName = gradeName,
        gradeLevel = gradeLevel,
        isBoss = isBoss,
        onDuty = onDuty,
        isOwnAccount = isOwnerOnline,
        dept = meta,
    }
end

local function parseAccountNotes(raw)
    local decoded = safeJsonDecode(raw, {})
    if type(decoded) ~= 'table' then return { divisionsAssignments = {} } end
    -- Compatibilidad con formato anterior (array directo de divisiones)
    if decoded[1] ~= nil then
        return { divisionsAssignments = decoded }
    end
    if type(decoded.divisionsAssignments) ~= 'table' then
        decoded.divisionsAssignments = {}
    end
    return decoded
end

local function fetchStaffList(portal, jobName)
    if portal == 'mdt' and jobName == 'police' then
        ensureDemoPoliceRoster()
    end

    local onlineByCid = {}
    for _, pId in ipairs(QBCore.Functions.GetPlayers()) do
        local p = QBCore.Functions.GetPlayer(pId)
        if p and p.PlayerData and p.PlayerData.job and p.PlayerData.job.name == jobName then
            onlineByCid[tostring(p.PlayerData.citizenid)] = {
                src = pId,
                onDuty = p.PlayerData.job.onduty == true,
                gradeName = p.PlayerData.job.grade and p.PlayerData.job.grade.name or 'Operario',
                gradeLevel = p.PlayerData.job.grade and tonumber(p.PlayerData.job.grade.level) or 0,
                isBoss = p.PlayerData.job.isboss == true,
                fullName = getPlayerFullName(p),
                phone = p.PlayerData.charinfo and p.PlayerData.charinfo.phone or '',
            }
        end
    end

    local accByCid = {}
    local accRows = MySQL.query.await(
        'SELECT citizenid, badge_id, display_name, division, internal_licenses_json, notes FROM dp_phone_job_accounts WHERE portal = ? AND job_name = ?',
        { portal, jobName }
    ) or {}
    for _, a in ipairs(accRows) do
        accByCid[tostring(a.citizenid)] = a
    end

    local dbPlayers = MySQL.query.await(
        'SELECT citizenid, charinfo, job FROM players WHERE job LIKE ? LIMIT 120',
        { '%"name":"' .. jobName .. '"%' }
    ) or {}

    local list = {}
    local seen = {}

    for _, row in ipairs(dbPlayers) do
        local cid = tostring(row.citizenid or '')
        local jobTbl = safeJsonDecode(row.job, {})
        if cid ~= '' and jobTbl.name == jobName then
            seen[cid] = true
            local ci = safeJsonDecode(row.charinfo, {})
            local fullName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
            if fullName == '' then fullName = cid end
            local onl = onlineByCid[cid]
            local acc = accByCid[cid]
            local metaNotes = acc and parseAccountNotes(acc.notes) or { divisionsAssignments = {} }
            list[#list + 1] = {
                citizenid = cid,
                badgeId = acc and acc.badge_id or cid,
                name = (acc and trim(acc.display_name) ~= '' and acc.display_name) or (onl and onl.fullName) or fullName,
                gradeName = (onl and onl.gradeName) or (jobTbl.grade and jobTbl.grade.name) or metaNotes.gradeName or 'Empleado',
                gradeLevel = (onl and onl.gradeLevel) or (jobTbl.grade and tonumber(jobTbl.grade.level)) or tonumber(metaNotes.gradeLevel) or 0,
                isBoss = (onl and onl.isBoss) or (jobTbl.isboss == true),
                online = onl ~= nil,
                onDuty = onl and onl.onDuty or false,
                phone = (onl and onl.phone) or ci.phone or '',
                division = acc and acc.division or 'General',
                internalLicenses = acc and safeJsonDecode(acc.internal_licenses_json, {}) or {},
                divisionsAssignments = metaNotes.divisionsAssignments or {},
                profStatus = metaNotes.profStatus or 'Activo',
                hireDate = metaNotes.hireDate or '',
                workPhone = metaNotes.workPhone or (onl and onl.phone) or ci.phone or '',
            }
        end
    end

    for cid, onl in pairs(onlineByCid) do
        if not seen[cid] then
            seen[cid] = true
            local acc = accByCid[cid]
            local metaNotes = acc and parseAccountNotes(acc.notes) or { divisionsAssignments = {} }
            list[#list + 1] = {
                citizenid = cid,
                badgeId = acc and acc.badge_id or cid,
                name = (acc and trim(acc.display_name) ~= '' and acc.display_name) or onl.fullName,
                gradeName = onl.gradeName,
                gradeLevel = onl.gradeLevel,
                isBoss = onl.isBoss,
                online = true,
                onDuty = onl.onDuty,
                phone = onl.phone,
                division = acc and acc.division or 'General',
                internalLicenses = acc and safeJsonDecode(acc.internal_licenses_json, {}) or {},
                divisionsAssignments = metaNotes.divisionsAssignments or {},
                profStatus = metaNotes.profStatus or 'Activo',
                hireDate = metaNotes.hireDate or '',
                workPhone = metaNotes.workPhone or onl.phone or '',
            }
        end
    end

    -- Incluir también agentes registrados en dp_phone_job_accounts (p.ej. plantilla completa / agentes de prueba)
    for cid, acc in pairs(accByCid) do
        if not seen[cid] then
            seen[cid] = true
            local metaNotes = parseAccountNotes(acc.notes)
            list[#list + 1] = {
                citizenid = cid,
                badgeId = acc.badge_id or cid,
                name = trim(acc.display_name) ~= '' and acc.display_name or cid,
                gradeName = metaNotes.gradeName or 'Oficial',
                gradeLevel = tonumber(metaNotes.gradeLevel) or 1,
                isBoss = false,
                online = false,
                onDuty = false,
                phone = metaNotes.workPhone or '',
                division = acc.division or 'General',
                internalLicenses = safeJsonDecode(acc.internal_licenses_json, {}),
                divisionsAssignments = metaNotes.divisionsAssignments or {},
                profStatus = metaNotes.profStatus or 'Activo',
                hireDate = metaNotes.hireDate or '',
                workPhone = metaNotes.workPhone or '',
            }
        end
    end

    table.sort(list, function(a, b)
        if a.onDuty ~= b.onDuty then return a.onDuty end
        if a.online ~= b.online then return a.online end
        if a.gradeLevel ~= b.gradeLevel then return a.gradeLevel > b.gradeLevel end
        return tostring(a.name) < tostring(b.name)
    end)

    return list
end

local function fetchPortalPayload(portal, jobName, accountRow, Player)
    ensureStarterRecords(portal, jobName)
    if portal == 'mdt' and jobName == 'police' then
        ensureDemoPoliceRoster()
    end

    local recRows = MySQL.query.await([[
        SELECT id, category, title, subtitle, body, status, meta_json, author_cid, author_name, target_cid, target_name, amount,
               UNIX_TIMESTAMP(created_at) AS created_ts
        FROM dp_phone_job_records
        WHERE portal = ? AND job_name = ?
        ORDER BY id DESC
        LIMIT 250
    ]], { portal, jobName }) or {}

    local records = {}
    for _, r in ipairs(recRows) do
        records[#records + 1] = {
            id = tonumber(r.id),
            category = r.category,
            title = r.title or '',
            subtitle = r.subtitle or '',
            body = r.body or '',
            status = r.status or 'activo',
            meta = safeJsonDecode(r.meta_json, {}),
            authorCid = r.author_cid or '',
            authorName = r.author_name or '',
            targetCid = r.target_cid or '',
            targetName = r.target_name or '',
            amount = tonumber(r.amount) or 0,
            createdTs = tonumber(r.created_ts) or os.time(),
        }
    end

    local staff = fetchStaffList(portal, jobName)
    local onDutyCount = 0
    for _, st in ipairs(staff) do
        if st.onDuty then onDutyCount = onDutyCount + 1 end
    end

    -- Resumen de horas de servicio (hoy y últimos 7 días) por agente
    local dutySummaryRows = MySQL.query.await([[
        SELECT citizenid,
               SUM(CASE WHEN shift_date = CURDATE() THEN duration_seconds ELSE 0 END) AS today_sec,
               SUM(CASE WHEN shift_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN duration_seconds ELSE 0 END) AS week_sec,
               COUNT(*) AS shifts_count
        FROM dp_phone_job_duty_logs
        WHERE portal = ? AND job_name = ?
        GROUP BY citizenid
    ]], { portal, jobName }) or {}

    local dutyByCid = {}
    for _, dr in ipairs(dutySummaryRows) do
        dutyByCid[tostring(dr.citizenid)] = {
            todaySec = tonumber(dr.today_sec) or 0,
            weekSec = tonumber(dr.week_sec) or 0,
            shiftsCount = tonumber(dr.shifts_count) or 0,
        }
    end
    for _, st in ipairs(staff) do
        local d = dutyByCid[st.citizenid]
        st.todayDutySec = d and d.todaySec or 0
        st.weekDutySec = d and d.weekSec or 0
        st.shiftsCount = d and d.shiftsCount or 0
    end

    local src = Player and Player.PlayerData and Player.PlayerData.source or nil
    local dutyStartedAt = (src and Player.PlayerData.job and Player.PlayerData.job.name == jobName)
        and ensureActiveDutyShift(src, portal, Player)
        or 0

    local metaNotes = parseAccountNotes(accountRow and accountRow.notes or '')
    local savedBlip = type(metaNotes.blip) == 'table' and metaNotes.blip or nil
    if not savedBlip and Player and Player.PlayerData and type(Player.PlayerData.metadata['police_blip']) == 'table' then
        savedBlip = Player.PlayerData.metadata['police_blip']
    end

    return {
        account = formatAccount(accountRow, Player),
        records = records,
        staff = staff,
        dutyStartedAt = dutyStartedAt,
        serverNow = os.time(),
        radioChannel = 'NINGUNO',
        blip = savedBlip or { sprite = 56, color = (jobName == 'police' and 38 or 5) },
        stats = {
            totalStaff = #staff,
            onDutyStaff = onDutyCount,
            totalRecords = #records,
        },
    }
end

-- ============================================================================
-- CALLBACKS DEL SERVIDOR
-- ============================================================================

lib.callback.register('dp-phone:server:jobPortalBootstrap', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos' } end
    local portal = trim(data.portal)
    local imei = trim(data.imei)
    if not PORTAL_JOBS[portal] or imei == '' then
        return { ok = false, message = 'Portal o dispositivo no válido.' }
    end

    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then
        return { ok = false, message = 'Jugador no encontrado.' }
    end

    local cid = tostring(Player.PlayerData.citizenid or '')
    local jobName = Player.PlayerData.job and Player.PlayerData.job.name or ''
    local playerJobMeta = getPortalJobMeta(portal, jobName)
    local ownAccount = playerJobMeta and ensureAccountForPlayer(portal, Player) or nil

    local session = MySQL.single.await(
        'SELECT * FROM dp_phone_job_sessions WHERE imei = ? AND portal = ? LIMIT 1',
        { imei, portal }
    )

    -- Auto-login SOLO si la sesión es del MISMO jugador (anti-robo), sigue en el job,
    -- no cerró sesión y ya cambió su contraseña provisional.
    if session and dbBool(session.logged_in) and tostring(session.owner_citizenid) == cid then
        local acc = MySQL.single.await(
            'SELECT * FROM dp_phone_job_accounts WHERE id = ? AND portal = ? LIMIT 1',
            { tonumber(session.account_id) or 0, portal }
        )
        if acc and not dbBool(acc.must_change_password) then
            -- Si el dueño es el mismo citizenid de la cuenta, verificar que sigue teniendo un job válido del portal
            local validOwner = (tostring(acc.citizenid) ~= cid) or (playerJobMeta ~= nil)
            if validOwner then
                local payload = fetchPortalPayload(portal, acc.job_name, acc, Player)
                return {
                    ok = true,
                    authenticated = true,
                    portal = portal,
                    playerHasJob = playerJobMeta ~= nil,
                    playerJobMeta = playerJobMeta,
                    data = payload,
                }
            end
        end
    end

    -- Si otro jugador abre un teléfono con sesión de otro dueño, NUNCA mostrar pistas ni auto-login
    local stolenPhone = session ~= nil and tostring(session.owner_citizenid) ~= cid

    local firstTimeHint = nil
    if ownAccount and dbBool(ownAccount.must_change_password) and not stolenPhone then
        firstTimeHint = {
            badgeId = ownAccount.badge_id,
            defaultPassword = ownAccount.default_password,
            suggestedName = getPlayerFullName(Player),
            dept = playerJobMeta,
        }
    end

    return {
        ok = true,
        authenticated = false,
        portal = portal,
        stolenOrOtherOwner = stolenPhone,
        playerHasJob = playerJobMeta ~= nil,
        playerJobMeta = playerJobMeta,
        ownBadgeId = (ownAccount and not stolenPhone) and ownAccount.badge_id or '',
        firstTimeHint = firstTimeHint,
    }
end)

lib.callback.register('dp-phone:server:jobPortalLogin', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local portal = trim(data.portal)
    local imei = trim(data.imei)
    local badgeId = trim(data.badgeId)
    local password = trim(data.password)

    if not PORTAL_JOBS[portal] or imei == '' then
        return { ok = false, message = 'Portal no válido.' }
    end
    if badgeId == '' or password == '' then
        return { ok = false, message = 'Introduce tu ID de placa/empleado y contraseña.' }
    end

    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then
        return { ok = false, message = 'Jugador no encontrado.' }
    end
    local cid = tostring(Player.PlayerData.citizenid or '')

    -- Asegurar cuenta si el propio jugador pertenece al job
    ensureAccountForPlayer(portal, Player)

    local acc = MySQL.single.await(
        'SELECT * FROM dp_phone_job_accounts WHERE portal = ? AND UPPER(badge_id) = UPPER(?) LIMIT 1',
        { portal, badgeId }
    )
    if not acc then
        return { ok = false, message = 'ID de placa / empleado no registrado en este departamento.' }
    end
    if tostring(acc.password) ~= password then
        return { ok = false, message = 'Contraseña incorrecta.' }
    end

    -- Si es su primer acceso con contraseña provisional, obligar a poner nombre y cambiar contraseña
    if dbBool(acc.must_change_password) then
        return {
            ok = true,
            needsSetup = true,
            account = formatAccount(acc, Player),
            suggestedName = (trim(acc.display_name) ~= '' and acc.display_name) or getPlayerFullName(Player),
        }
    end

    MySQL.query.await([[
        INSERT INTO dp_phone_job_sessions (imei, portal, account_id, owner_citizenid, logged_in)
        VALUES (?, ?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE
            account_id = VALUES(account_id),
            owner_citizenid = VALUES(owner_citizenid),
            logged_in = 1
    ]], { imei, portal, acc.id, cid })

    local payload = fetchPortalPayload(portal, acc.job_name, acc, Player)
    return {
        ok = true,
        authenticated = true,
        needsSetup = false,
        data = payload,
    }
end)

lib.callback.register('dp-phone:server:jobPortalCompleteSetup', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local portal = trim(data.portal)
    local imei = trim(data.imei)
    local badgeId = trim(data.badgeId)
    local currentPassword = trim(data.currentPassword)
    local displayName = trim(data.displayName)
    local newPassword = trim(data.newPassword)
    local confirmPassword = trim(data.confirmPassword)

    if #displayName < 2 then
        return { ok = false, message = 'Introduce el nombre de tu personaje (mínimo 2 caracteres).' }
    end
    if #newPassword < 4 then
        return { ok = false, message = 'La nueva contraseña debe tener al menos 4 caracteres.' }
    end
    if newPassword ~= confirmPassword then
        return { ok = false, message = 'Las contraseñas no coinciden. Revísalas.' }
    end

    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end
    local cid = tostring(Player.PlayerData.citizenid or '')

    local acc = MySQL.single.await(
        'SELECT * FROM dp_phone_job_accounts WHERE portal = ? AND UPPER(badge_id) = UPPER(?) LIMIT 1',
        { portal, badgeId }
    )
    if not acc or tostring(acc.password) ~= currentPassword then
        return { ok = false, message = 'Sesión de activación no válida. Vuelve a iniciar sesión.' }
    end
    if newPassword == tostring(acc.default_password) then
        return { ok = false, message = 'Debes elegir una contraseña diferente a la provisional.' }
    end

    MySQL.update.await([[
        UPDATE dp_phone_job_accounts
        SET display_name = ?, password = ?, must_change_password = 0
        WHERE id = ?
    ]], { displayName:sub(1, 90), newPassword:sub(1, 120), acc.id })

    acc.display_name = displayName:sub(1, 90)
    acc.password = newPassword:sub(1, 120)
    acc.must_change_password = 0

    MySQL.query.await([[
        INSERT INTO dp_phone_job_sessions (imei, portal, account_id, owner_citizenid, logged_in)
        VALUES (?, ?, ?, ?, 1)
        ON DUPLICATE KEY UPDATE
            account_id = VALUES(account_id),
            owner_citizenid = VALUES(owner_citizenid),
            logged_in = 1
    ]], { imei, portal, acc.id, cid })

    local payload = fetchPortalPayload(portal, acc.job_name, acc, Player)
    return {
        ok = true,
        authenticated = true,
        data = payload,
    }
end)

lib.callback.register('dp-phone:server:jobPortalLogout', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local portal = trim(data.portal)
    local imei = trim(data.imei)
    if portal == '' or imei == '' then return { ok = false } end
    MySQL.update.await(
        'UPDATE dp_phone_job_sessions SET logged_in = 0 WHERE imei = ? AND portal = ?',
        { imei, portal }
    )
    return { ok = true }
end)

lib.callback.register('dp-phone:server:jobPortalChangePassword', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local accountId = tonumber(data.accountId) or 0
    local currentPassword = trim(data.currentPassword)
    local newPassword = trim(data.newPassword)
    local confirmPassword = trim(data.confirmPassword)
    local displayName = trim(data.displayName)

    if #newPassword < 4 then
        return { ok = false, message = 'La nueva contraseña debe tener al menos 4 caracteres.' }
    end
    if newPassword ~= confirmPassword then
        return { ok = false, message = 'La confirmación de contraseña no coincide.' }
    end

    local acc = MySQL.single.await('SELECT * FROM dp_phone_job_accounts WHERE id = ? LIMIT 1', { accountId })
    if not acc or tostring(acc.password) ~= currentPassword then
        return { ok = false, message = 'La contraseña actual no es correcta.' }
    end

    local nextName = #displayName >= 2 and displayName:sub(1, 90) or acc.display_name
    MySQL.update.await(
        'UPDATE dp_phone_job_accounts SET password = ?, display_name = ?, must_change_password = 0 WHERE id = ?',
        { newPassword:sub(1, 120), nextName, acc.id }
    )
    return { ok = true, displayName = nextName, toast = 'Credenciales actualizadas correctamente.' }
end)

lib.callback.register('dp-phone:server:jobPortalToggleDuty', function(src, data)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData or not Player.PlayerData.job then return { ok = false } end
    local portal = type(data) == 'table' and trim(data.portal) or ''
    local jobName = Player.PlayerData.job.name
    local nextDuty = not (Player.PlayerData.job.onduty == true)

    Player.Functions.SetJobDuty(nextDuty)
    TriggerClientEvent('QBCore:Client:SetDuty', src, nextDuty)

    -- Sincronización directa con DP-PoliceJob (blips + contador policial)
    if jobName == 'police' or jobName == 'sheriff' or Player.PlayerData.job.type == 'leo' then
        TriggerEvent('police:server:UpdateCurrentCops')
        TriggerEvent('police:server:UpdateBlips')
    end

    local dutyStartedAt = 0
    local savedSeconds = 0
    if nextDuty then
        dutyStartedAt = ensureActiveDutyShift(src, portal ~= '' and portal or getPortalForJobName(jobName), Player)
    else
        savedSeconds = closeAndSaveDutyShift(src) or 0
        dutyStartedAt = 0
    end

    return {
        ok = true,
        onDuty = nextDuty,
        dutyStartedAt = dutyStartedAt,
        serverNow = os.time(),
        savedSeconds = savedSeconds,
    }
end)

lib.callback.register('dp-phone:server:jobPortalCreateRecord', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    local category = trim(data.category)
    local title = trim(data.title)
    if not PORTAL_JOBS[portal] or not getPortalJobMeta(portal, jobName) or category == '' or title == '' then
        return { ok = false, message = 'Faltan campos obligatorios.' }
    end

    local Player = QBCore.Functions.GetPlayer(src)
    local authorCid = Player and Player.PlayerData and tostring(Player.PlayerData.citizenid or '') or ''
    local authorName = trim(data.authorName)
    if authorName == '' then authorName = getPlayerFullName(Player) end

    local metaJson = type(data.meta) == 'table' and json.encode(data.meta) or '{}'
    local insertId = MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, meta_json, author_cid, author_name, target_cid, target_name, amount)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ]], {
        portal,
        jobName,
        category:sub(1, 48),
        title:sub(1, 180),
        trim(data.subtitle):sub(1, 200),
        tostring(data.body or ''):sub(1, 3000),
        trim(data.status ~= '' and data.status or 'activo'):sub(1, 48),
        metaJson,
        authorCid,
        authorName:sub(1, 96),
        trim(data.targetCid):sub(1, 64),
        trim(data.targetName):sub(1, 96),
        math.floor(tonumber(data.amount) or 0),
    })

    return { ok = true, id = insertId }
end)

lib.callback.register('dp-phone:server:jobPortalUpdateRecord', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local id = tonumber(data.id) or 0
    if id <= 0 then return { ok = false } end
    local status = trim(data.status)
    if status ~= '' then
        MySQL.update.await('UPDATE dp_phone_job_records SET status = ? WHERE id = ?', { status:sub(1, 48), id })
    end
    return { ok = true }
end)

lib.callback.register('dp-phone:server:jobPortalDeleteRecord', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local Player = QBCore.Functions.GetPlayer(src)
    local jobName = Player and Player.PlayerData and Player.PlayerData.job and Player.PlayerData.job.name or ''
    local cid = Player and Player.PlayerData and tostring(Player.PlayerData.citizenid or '') or ''
    local isBoss = Player and Player.PlayerData and Player.PlayerData.job and Player.PlayerData.job.isboss == true or false
    local id = tonumber(data.id) or 0
    if id <= 0 or jobName == '' then return { ok = false } end

    local row = MySQL.single.await('SELECT category, author_cid FROM dp_phone_job_records WHERE id = ? AND job_name = ? LIMIT 1', { id, jobName })
    if not row then return { ok = false, message = 'Registro no encontrado en tu cuerpo.' } end
    if row.category == 'report' and not isBoss and tostring(row.author_cid or '') ~= cid then
        return { ok = false, message = 'Solo el autor del informe o el Jefe del cuerpo pueden eliminarlo.' }
    end

    MySQL.query.await('DELETE FROM dp_phone_job_records WHERE id = ? AND job_name = ?', { id, jobName })
    return { ok = true }
end)

lib.callback.register('dp-phone:server:jobPortalUpdateStaffMeta', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    local targetCid = trim(data.targetCid)
    local targetName = trim(data.targetName)
    local division = trim(data.division)
    local licenses = type(data.internalLicenses) == 'table' and data.internalLicenses or {}
    local assignments = type(data.divisionsAssignments) == 'table' and data.divisionsAssignments or {}
    local reason = trim(data.reason)
    if not PORTAL_JOBS[portal] or targetCid == '' then return { ok = false } end

    local Player = QBCore.Functions.GetPlayer(src)
    local authorCid = Player and Player.PlayerData and tostring(Player.PlayerData.citizenid or '') or ''
    local authorName = trim(data.authorName)
    if authorName == '' then authorName = getPlayerFullName(Player) end

    local existing = MySQL.single.await(
        'SELECT id, notes FROM dp_phone_job_accounts WHERE portal = ? AND citizenid = ? LIMIT 1',
        { portal, targetCid }
    )
    local metaNotes = existing and parseAccountNotes(existing.notes) or {}
    metaNotes.divisionsAssignments = assignments
    local notesJson = json.encode(metaNotes)
    if existing then
        MySQL.update.await(
            'UPDATE dp_phone_job_accounts SET division = ?, internal_licenses_json = ?, notes = ? WHERE id = ?',
            { (division ~= '' and division or 'General'):sub(1, 64), json.encode(licenses), notesJson, existing.id }
        )
    else
        local meta = getPortalJobMeta(portal, jobName)
        local defPass = generateProvisionalPassword(meta and meta.passPrefix or 'DP-04')
        MySQL.insert.await([[
            INSERT INTO dp_phone_job_accounts
                (portal, job_name, citizenid, badge_id, display_name, password, default_password, must_change_password, division, internal_licenses_json, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
        ]], {
            portal,
            jobName,
            targetCid,
            targetCid,
            targetName ~= '' and targetName or targetCid,
            defPass,
            defPass,
            (division ~= '' and division or 'General'):sub(1, 64),
            json.encode(licenses),
            notesJson,
        })
    end

    -- Registrar movimiento en el historial profesional auditado
    local summaryDivs = {}
    for _, a in ipairs(assignments) do
        if type(a) == 'table' and a.enabled then
            local lbl = tostring(a.code or a.name or '')
            if a.role and a.role ~= '' and a.role ~= 'Sin rol específico' then
                lbl = lbl .. ' (' .. tostring(a.role) .. ')'
            end
            if a.isPrimary then lbl = lbl .. ' ★' end
            summaryDivs[#summaryDivs + 1] = lbl
        end
    end
    local bodyText = reason ~= '' and ('Motivo: ' .. reason) or 'Actualización de divisiones y responsabilidades.'
    if #summaryDivs > 0 then
        bodyText = bodyText .. ' · ' .. table.concat(summaryDivs, ', ')
    end
    MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, author_cid, author_name, target_cid, target_name)
        VALUES (?, ?, 'staff_audit', 'Perfil profesional actualizado', ?, ?, 'auditado', ?, ?, ?, ?)
    ]], {
        portal,
        jobName,
        'Hecho · ' .. authorName,
        bodyText:sub(1, 1000),
        authorCid,
        authorName:sub(1, 96),
        targetCid,
        (targetName ~= '' and targetName or targetCid):sub(1, 96),
    })

    return { ok = true }
end)

lib.callback.register('dp-phone:server:jobPortalUpdateStaffInfo', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    local targetCid = trim(data.targetCid)
    local targetName = trim(data.targetName)
    local profStatus = trim(data.profStatus ~= '' and data.profStatus or 'Activo')
    local hireDate = trim(data.hireDate)
    local workPhone = trim(data.workPhone)
    local reason = trim(data.reason)
    if not PORTAL_JOBS[portal] or targetCid == '' then return { ok = false, message = 'Agente no válido.' } end
    if reason == '' then return { ok = false, message = 'El motivo del cambio es obligatorio.' } end

    local Player = QBCore.Functions.GetPlayer(src)
    local authorCid = Player and Player.PlayerData and tostring(Player.PlayerData.citizenid or '') or ''
    local authorName = trim(data.authorName)
    if authorName == '' then authorName = getPlayerFullName(Player) end

    local existing = MySQL.single.await(
        'SELECT id, notes FROM dp_phone_job_accounts WHERE portal = ? AND citizenid = ? LIMIT 1',
        { portal, targetCid }
    )
    local metaNotes = existing and parseAccountNotes(existing.notes) or { divisionsAssignments = {} }
    metaNotes.profStatus = profStatus:sub(1, 32)
    metaNotes.hireDate = hireDate:sub(1, 20)
    metaNotes.workPhone = workPhone:sub(1, 32)

    if existing then
        MySQL.update.await('UPDATE dp_phone_job_accounts SET notes = ? WHERE id = ?', { json.encode(metaNotes), existing.id })
    else
        local meta = getPortalJobMeta(portal, jobName)
        local defPass = generateProvisionalPassword(meta and meta.passPrefix or 'DP-04')
        MySQL.insert.await([[
            INSERT INTO dp_phone_job_accounts
                (portal, job_name, citizenid, badge_id, display_name, password, default_password, must_change_password, division, internal_licenses_json, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'General', '[]', ?)
        ]], { portal, jobName, targetCid, targetCid, targetName ~= '' and targetName or targetCid, defPass, defPass, json.encode(metaNotes) })
    end

    MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, author_cid, author_name, target_cid, target_name)
        VALUES (?, ?, 'staff_audit', 'Información profesional actualizada', ?, ?, 'auditado', ?, ?, ?, ?)
    ]], {
        portal,
        jobName,
        'Hecho · ' .. authorName,
        ('Estado: %s · Alta: %s · Tel: %s · Motivo: %s'):format(profStatus, hireDate ~= '' and hireDate or '—', workPhone ~= '' and workPhone or '—', reason):sub(1, 1000),
        authorCid,
        authorName:sub(1, 96),
        targetCid,
        (targetName ~= '' and targetName or targetCid):sub(1, 96),
    })

    return { ok = true }
end)

lib.callback.register('dp-phone:server:jobPortalUpdateStaffBadge', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    local targetCid = trim(data.targetCid)
    local targetName = trim(data.targetName)
    local badgeId = trim(data.badgeId)
    if not PORTAL_JOBS[portal] or targetCid == '' or badgeId == '' then
        return { ok = false, message = 'Introduce un número de placa válido.' }
    end

    local Player = QBCore.Functions.GetPlayer(src)
    local authorCid = Player and Player.PlayerData and tostring(Player.PlayerData.citizenid or '') or ''
    local authorName = trim(data.authorName)
    if authorName == '' then authorName = getPlayerFullName(Player) end

    local existing = MySQL.single.await(
        'SELECT id FROM dp_phone_job_accounts WHERE portal = ? AND citizenid = ? LIMIT 1',
        { portal, targetCid }
    )
    if existing then
        MySQL.update.await('UPDATE dp_phone_job_accounts SET badge_id = ? WHERE id = ?', { badgeId:sub(1, 32), existing.id })
    else
        local meta = getPortalJobMeta(portal, jobName)
        local defPass = generateProvisionalPassword(meta and meta.passPrefix or 'DP-04')
        MySQL.insert.await([[
            INSERT INTO dp_phone_job_accounts
                (portal, job_name, citizenid, badge_id, display_name, password, default_password, must_change_password, division, internal_licenses_json, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'General', '[]', '{}')
        ]], { portal, jobName, targetCid, badgeId:sub(1, 32), targetName ~= '' and targetName or targetCid, defPass, defPass })
    end

    MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, author_cid, author_name, target_cid, target_name)
        VALUES (?, ?, 'staff_audit', 'Placa policial actualizada', ?, ?, 'auditado', ?, ?, ?, ?)
    ]], {
        portal,
        jobName,
        'Hecho · ' .. authorName,
        'Nueva placa asignada: #' .. badgeId:sub(1, 32),
        authorCid,
        authorName:sub(1, 96),
        targetCid,
        (targetName ~= '' and targetName or targetCid):sub(1, 96),
    })

    return { ok = true }
end)

lib.callback.register('dp-phone:server:jobPortalSearchCitizens', function(src, data)
    if type(data) ~= 'table' then return { ok = true, citizens = {} } end
    local portal = trim(data.portal)
    local q = trim(data.query)
    local like = '%' .. q .. '%'

    local rows
    if q == '' then
        rows = MySQL.query.await('SELECT citizenid, charinfo, job, metadata FROM players ORDER BY last_updated DESC LIMIT 25') or {}
    else
        rows = MySQL.query.await([[
            SELECT citizenid, charinfo, job, metadata
            FROM players
            WHERE citizenid LIKE ? OR charinfo LIKE ?
            ORDER BY last_updated DESC
            LIMIT 30
        ]], { like, like }) or {}
    end

    local citizens = {}
    for _, r in ipairs(rows) do
        local ci = safeJsonDecode(r.charinfo, {})
        local jb = safeJsonDecode(r.job, {})
        local md = safeJsonDecode(r.metadata, {})
        local fullName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
        if fullName == '' then fullName = r.citizenid end
        local licSet = {}
        local licList = {}
        if type(md.licences) == 'table' then
            for k, v in pairs(md.licences) do
                if v == true and not licSet[tostring(k)] then
                    licSet[tostring(k)] = true
                    licList[#licList + 1] = tostring(k)
                end
            end
        end
        local dbLics = MySQL.query.await(
            "SELECT license_key, status, expires_at FROM dp_phone_citizen_licenses WHERE citizenid = ?",
            { r.citizenid }
        ) or {}
        for _, dl in ipairs(dbLics) do
            local k = tostring(dl.license_key or '')
            if k ~= '' then
                if dl.status == 'active' and not licSet[k] then
                    licSet[k] = true
                    licList[#licList + 1] = k
                elseif dl.status ~= 'active' and licSet[k] then
                    licSet[k] = nil
                end
            end
        end
        local activeCount = 0
        for _ in pairs(licSet) do activeCount = activeCount + 1 end
        local recCount = MySQL.scalar.await(
            'SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = ? AND target_cid = ?',
            { portal, r.citizenid }
        ) or 0
        citizens[#citizens + 1] = {
            citizenid = r.citizenid,
            name = fullName,
            phone = ci.phone or 'Sin teléfono',
            birthdate = ci.birthdate or '—',
            gender = tonumber(ci.gender) == 1 and 'Mujer' or 'Hombre',
            nationality = ci.nationality or 'San Andreas',
            jobLabel = jb.label or jb.name or 'Ciudadano',
            gradeName = jb.grade and jb.grade.name or '',
            licenses = licList,
            activeLicensesCount = activeCount,
            recordsCount = tonumber(recCount) or 0,
        }
    end

    return { ok = true, citizens = citizens }
end)

lib.callback.register('dp-phone:server:jobPortalSearchVehicles', function(src, data)
    if type(data) ~= 'table' then return { ok = true, vehicles = {} } end
    local q = trim(data.query)
    local like = '%' .. q .. '%'

    local rows
    if q == '' then
        rows = MySQL.query.await([[
            SELECT pv.plate, pv.vehicle, pv.citizenid, pv.garage, pv.state, pv.fuel, pv.engine, pv.body, p.charinfo
            FROM player_vehicles pv
            LEFT JOIN players p ON p.citizenid = pv.citizenid
            ORDER BY pv.id DESC
            LIMIT 25
        ]]) or {}
    else
        rows = MySQL.query.await([[
            SELECT pv.plate, pv.vehicle, pv.citizenid, pv.garage, pv.state, pv.fuel, pv.engine, pv.body, p.charinfo
            FROM player_vehicles pv
            LEFT JOIN players p ON p.citizenid = pv.citizenid
            WHERE pv.plate LIKE ? OR pv.vehicle LIKE ? OR pv.citizenid LIKE ? OR p.charinfo LIKE ?
            ORDER BY pv.id DESC
            LIMIT 30
        ]], { like, like, like, like }) or {}
    end

    local vehicles = {}
    for _, r in ipairs(rows) do
        local ci = safeJsonDecode(r.charinfo, {})
        local ownerName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
        if ownerName == '' then ownerName = r.citizenid or 'Desconocido' end
        local st = tonumber(r.state) or 0
        local stateLabel = st == 1 and 'En garaje' or (st == 2 and 'Depósito / Embargado' or 'En circulación')
        vehicles[#vehicles + 1] = {
            plate = r.plate or '',
            model = r.vehicle or 'Desconocido',
            citizenid = r.citizenid or '',
            ownerName = ownerName,
            garage = r.garage or '—',
            state = st,
            stateLabel = stateLabel,
            fuel = math.floor(tonumber(r.fuel) or 100),
            engine = math.floor((tonumber(r.engine) or 1000) / 10),
            body = math.floor((tonumber(r.body) or 1000) / 10),
        }
    end

    return { ok = true, vehicles = vehicles }
end)

lib.callback.register('dp-phone:server:jobPortalRequestTaxi', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end

    local cid = tostring(Player.PlayerData.citizenid or '')
    local name = getPlayerFullName(Player)
    local phone = Player.PlayerData.charinfo and Player.PlayerData.charinfo.phone or ''
    local dest = trim(data.destination)
    local note = trim(data.note)
    local coords = type(data.coords) == 'table' and data.coords or {}

    local insertId = MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, meta_json, author_cid, author_name, target_cid, target_name, amount)
        VALUES ('taxi', 'taxi', 'alert', ?, ?, ?, 'pendiente', ?, ?, ?, ?, ?, 0)
    ]], {
        'Solicitud de Taxi · ' .. name,
        dest ~= '' and ('Destino: ' .. dest) or 'Recogida en ubicación GPS',
        (note ~= '' and note or 'Cliente esperando taxi en el punto marcado.') .. (phone ~= '' and (' · Tel: ' .. phone) or ''),
        json.encode({ x = coords.x, y = coords.y, z = coords.z, phone = phone, destination = dest }),
        cid,
        name,
        cid,
        name,
    })

    return { ok = true, id = insertId, toast = 'Solicitud enviada a Downtown Cab Co.' }
end)

-- ============================================================================
-- CALENDARIO COLABORATIVO EN TIEMPO REAL POR DEPARTAMENTO
-- ============================================================================
local function broadcastJobCalendar(jobName, eventName, payload, excludeSrc)
    for _, pId in ipairs(QBCore.Functions.GetPlayers()) do
        if not excludeSrc or pId ~= excludeSrc then
            local p = QBCore.Functions.GetPlayer(pId)
            if p and p.PlayerData and p.PlayerData.job and p.PlayerData.job.name == jobName then
                TriggerClientEvent(eventName, pId, payload)
            end
        end
    end
end

lib.callback.register('dp-phone:server:jobPortalCalendarUpsert', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    local dateIso = trim(data.dateIso)
    local noteId = tonumber(data.id) or 0
    local title = trim(data.title)
    local body = tostring(data.body or ''):sub(1, 2000)
    if not PORTAL_JOBS[portal] or not getPortalJobMeta(portal, jobName) or dateIso == '' then
        return { ok = false }
    end
    local todayIso = os.date('%Y-%m-%d')
    if noteId == 0 and dateIso < todayIso then
        return { ok = false, message = 'No se pueden crear notas en fechas pasadas.' }
    end

    local Player = QBCore.Functions.GetPlayer(src)
    local cid = Player and Player.PlayerData and tostring(Player.PlayerData.citizenid or '') or ''
    local editorName = trim(data.authorName)
    if editorName == '' then editorName = getPlayerFullName(Player) end
    local editorGrade = trim(data.authorGrade)
    if editorGrade == '' and Player and Player.PlayerData and Player.PlayerData.job and Player.PlayerData.job.grade then
        editorGrade = tostring(Player.PlayerData.job.grade.name or '')
    end
    local nowTs = os.time()

    local record = nil
    if noteId > 0 then
        local existing = MySQL.single.await(
            "SELECT id, meta_json, author_cid, author_name, UNIX_TIMESTAMP(created_at) AS created_ts FROM dp_phone_job_records WHERE id = ? AND category = 'calendar_day' LIMIT 1",
            { noteId }
        )
        if existing then
            local meta = safeJsonDecode(existing.meta_json, {})
            meta.dateIso = dateIso
            meta.createdByName = meta.createdByName or existing.author_name or editorName
            meta.createdByGrade = meta.createdByGrade or editorGrade
            meta.createdAtTs = tonumber(meta.createdAtTs) or tonumber(existing.created_ts) or nowTs
            meta.editedByName = editorName
            meta.editedByGrade = editorGrade
            meta.editedAtTs = nowTs
            if type(meta.editHistory) ~= 'table' then meta.editHistory = {} end
            local lastEv = meta.editHistory[#meta.editHistory]
            if lastEv and lastEv.name == editorName and (nowTs - (tonumber(lastEv.ts) or 0)) < 60 then
                lastEv.ts = nowTs
                lastEv.grade = editorGrade
            else
                meta.editHistory[#meta.editHistory + 1] = {
                    name = editorName,
                    grade = editorGrade,
                    ts = nowTs,
                }
                if #meta.editHistory > 25 then
                    table.remove(meta.editHistory, 1)
                end
            end

            MySQL.update.await(
                'UPDATE dp_phone_job_records SET title = ?, subtitle = ?, body = ?, meta_json = ? WHERE id = ?',
                { title ~= '' and title:sub(1, 180) or 'Sin título', dateIso, body, json.encode(meta), noteId }
            )
            record = {
                id = noteId,
                category = 'calendar_day',
                title = title ~= '' and title:sub(1, 180) or 'Sin título',
                subtitle = dateIso,
                body = body,
                status = 'activo',
                meta = meta,
                authorCid = existing.author_cid or cid,
                authorName = meta.createdByName,
                createdTs = meta.createdAtTs,
            }
        end
    end

    if not record then
        local meta = {
            dateIso = dateIso,
            createdByName = editorName,
            createdByGrade = editorGrade,
            createdAtTs = nowTs,
            editedByName = editorName,
            editedByGrade = editorGrade,
            editedAtTs = nowTs,
        }
        local insertId = MySQL.insert.await([[
            INSERT INTO dp_phone_job_records
                (portal, job_name, category, title, subtitle, body, status, meta_json, author_cid, author_name)
            VALUES (?, ?, 'calendar_day', ?, ?, ?, 'activo', ?, ?, ?)
        ]], {
            portal,
            jobName,
            title ~= '' and title:sub(1, 180) or 'Nueva nota',
            dateIso,
            body,
            json.encode(meta),
            cid,
            editorName:sub(1, 96),
        })
        record = {
            id = tonumber(insertId),
            category = 'calendar_day',
            title = title ~= '' and title:sub(1, 180) or 'Nueva nota',
            subtitle = dateIso,
            body = body,
            status = 'activo',
            meta = meta,
            authorCid = cid,
            authorName = editorName,
            createdTs = nowTs,
        }
    end

    broadcastJobCalendar(jobName, 'dp-phone:client:jobCalendarSync', {
        op = 'upsert',
        portal = portal,
        jobName = jobName,
        record = record,
    }, src)

    return { ok = true, record = record }
end)

lib.callback.register('dp-phone:server:jobPortalCalendarDelete', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local id = tonumber(data.id) or 0
    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    if id <= 0 then return { ok = false } end
    MySQL.query.await("DELETE FROM dp_phone_job_records WHERE id = ? AND category = 'calendar_day'", { id })
    if jobName ~= '' then
        broadcastJobCalendar(jobName, 'dp-phone:client:jobCalendarSync', {
            op = 'delete',
            portal = portal,
            jobName = jobName,
            id = id,
        }, src)
    end
    return { ok = true }
end)

RegisterNetEvent('dp-phone:server:jobCalendarTyping', function(data)
    local src = source
    if type(data) ~= 'table' then return end
    local jobName = trim(data.jobName)
    if jobName == '' then return end
    broadcastJobCalendar(jobName, 'dp-phone:client:jobCalendarTyping', {
        portal = trim(data.portal),
        jobName = jobName,
        dateIso = trim(data.dateIso),
        noteId = tonumber(data.noteId) or 0,
        title = tostring(data.title or ''):sub(1, 180),
        body = tostring(data.body or ''):sub(1, 2000),
        editorName = trim(data.editorName),
        editorGrade = trim(data.editorGrade),
        ts = os.time(),
    }, src)
end)

lib.callback.register('dp-phone:server:jobPortalSetBlip', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false } end
    local portal = trim(data.portal)
    local sprite = tonumber(data.sprite) or 1
    local color = tonumber(data.color) or 38
    local cid = tostring(Player.PlayerData.citizenid or '')

    Player.Functions.SetMetaData('police_blip', { sprite = sprite, color = color })

    if portal ~= '' and cid ~= '' then
        local existing = MySQL.single.await(
            'SELECT id, notes FROM dp_phone_job_accounts WHERE portal = ? AND citizenid = ? LIMIT 1',
            { portal, cid }
        )
        if existing then
            local metaNotes = parseAccountNotes(existing.notes)
            metaNotes.blip = { sprite = sprite, color = color }
            MySQL.update.await('UPDATE dp_phone_job_accounts SET notes = ? WHERE id = ?', { json.encode(metaNotes), existing.id })
        end
    end

    TriggerEvent('police:server:UpdateBlips')
    return { ok = true, blip = { sprite = sprite, color = color } }
end)

-- ============================================================================
-- REGISTRO UNIFICADO DE LICENCIAS (CIUDADANAS + INTERNAS + SYNC QBCORE)
-- ============================================================================
local function notifyCitizenLicensesUpdated(citizenid)
    local target = QBCore.Functions.GetPlayerByCitizenId(tostring(citizenid or ''))
    if target and target.PlayerData and target.PlayerData.source then
        TriggerClientEvent('dp-phone:client:licensesUpdated', target.PlayerData.source)
    end
end

local function fetchCustomLicenseDefinitions()
    local rows = MySQL.query.await([[
        SELECT license_key, code, name, short_tag, category, has_points, max_points, fee,
               default_days, obtain_location, obtain_npc, description, permissions_json, fine_ref, icon
        FROM dp_phone_license_definitions
        ORDER BY id ASC
    ]]) or {}
    local list = {}
    for _, r in ipairs(rows) do
        local perms = safeJsonDecode(r.permissions_json, {})
        if type(perms) ~= 'table' then perms = {} end
        list[#list + 1] = {
            key = r.license_key,
            code = r.code ~= '' and r.code or ('LIC-' .. tostring(r.license_key):upper():sub(1, 6)),
            name = r.name,
            shortTag = r.short_tag ~= '' and r.short_tag or 'LICENCIA',
            category = r.category ~= '' and r.category or 'servicios',
            group = (r.category == 'vehiculos' and 'driving') or (r.category == 'propiedades' and 'property') or ((r.category == 'locales' or r.category == 'juego' or r.category == 'eventos') and 'business') or 'special',
            icon = r.icon ~= '' and r.icon or 'id-badge',
            hasPoints = tonumber(r.has_points) == 1,
            maxPoints = tonumber(r.max_points) or 12,
            fee = tonumber(r.fee) or 0,
            defaultDays = tonumber(r.default_days) or 90,
            obtainLocation = r.obtain_location ~= '' and r.obtain_location or 'Ayuntamiento / Comisaría',
            obtainNpc = r.obtain_npc ~= '' and r.obtain_npc or 'Oficial de Licencias',
            obtainSteps = { 'Solicitud oficial y validación de requisitos' },
            desc = r.description or '',
            permissions = perms,
            fineRef = r.fine_ref or 'Sanción administrativa',
            custom = true,
        }
    end
    return list
end

local function syncCitizenLicenseMetadata(citizenid, licenseKey, granted, pointsOpt)
    local cid = tostring(citizenid or '')
    local key = tostring(licenseKey or '')
    if cid == '' or key == '' then return end

    local target = QBCore.Functions.GetPlayerByCitizenId(cid)
    if target and target.PlayerData then
        local licences = type(target.PlayerData.metadata.licences) == 'table' and target.PlayerData.metadata.licences or {}
        licences[key] = granted == true
        target.Functions.SetMetaData('licences', licences)
        if pointsOpt ~= nil then
            local ptsMap = type(target.PlayerData.metadata.license_points) == 'table' and target.PlayerData.metadata.license_points or {}
            ptsMap[key] = tonumber(pointsOpt)
            target.Functions.SetMetaData('license_points', ptsMap)
        end
        notifyCitizenLicensesUpdated(cid)
        return
    end

    local row = MySQL.single.await('SELECT metadata FROM players WHERE citizenid = ? LIMIT 1', { cid })
    if row then
        local md = safeJsonDecode(row.metadata, {})
        if type(md.licences) ~= 'table' then md.licences = {} end
        md.licences[key] = granted == true
        if pointsOpt ~= nil then
            if type(md.license_points) ~= 'table' then md.license_points = {} end
            md.license_points[key] = tonumber(pointsOpt)
        end
        MySQL.update.await('UPDATE players SET metadata = ? WHERE citizenid = ?', { json.encode(md), cid })
    end
end

local function buildCitizenLicensesBundle(cid)
    local playerRow = MySQL.single.await('SELECT citizenid, charinfo, job, metadata FROM players WHERE citizenid = ? LIMIT 1', { cid })
    if not playerRow then return nil end

    local ci = safeJsonDecode(playerRow.charinfo, {})
    local jb = safeJsonDecode(playerRow.job, {})
    local md = safeJsonDecode(playerRow.metadata, {})
    local fullName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if fullName == '' then fullName = cid end

    local dbRows = MySQL.query.await([[
        SELECT license_key, license_label, category, status, points, issued_by, issued_by_rank,
               DATE_FORMAT(issued_at, '%Y-%m-%d %H:%i') AS issued_at_str,
               DATE_FORMAT(expires_at, '%Y-%m-%d') AS expires_at_str,
               DATEDIFF(expires_at, CURDATE()) AS days_left,
               revoked_by, DATE_FORMAT(revoked_at, '%Y-%m-%d %H:%i') AS revoked_at_str, notes
        FROM dp_phone_citizen_licenses
        WHERE citizenid = ?
    ]], { cid }) or {}

    local todayIso = os.date('%Y-%m-%d')
    local licMap = {}
    local metaPts = type(md.license_points) == 'table' and md.license_points or {}

    -- 1) Licencias ya presentes en QBCore metadata.licences
    if type(md.licences) == 'table' then
        for k, v in pairs(md.licences) do
            if v == true then
                local lk = tostring(k)
                licMap[lk] = {
                    key = lk,
                    label = lk,
                    category = 'general',
                    status = 'active',
                    points = metaPts[lk] ~= nil and tonumber(metaPts[lk]) or nil,
                    issuedBy = 'Registro Estatal (QBCore)',
                    issuedByRank = '',
                    issuedAt = '',
                    expiresAt = '',
                    daysLeft = nil,
                    revokedBy = '',
                    revokedAt = '',
                    notes = '',
                    expired = false,
                }
            end
        end
    end

    -- 2) Sobrescribir/enriquecer con tabla oficial dp_phone_citizen_licenses
    for _, r in ipairs(dbRows) do
        local lk = tostring(r.license_key or '')
        if lk ~= '' then
            local exp = r.expires_at_str or ''
            local isExpired = (r.status == 'active' and exp ~= '' and exp < todayIso)
            local pts = r.points ~= nil and tonumber(r.points) or (metaPts[lk] ~= nil and tonumber(metaPts[lk]) or nil)
            local finalStatus = isExpired and 'expired' or (r.status or 'active')
            if finalStatus == 'active' and pts ~= nil and pts <= 0 then
                finalStatus = 'suspended'
            end
            licMap[lk] = {
                key = lk,
                label = r.license_label or lk,
                category = r.category or 'general',
                status = finalStatus,
                points = pts,
                issuedBy = r.issued_by or '',
                issuedByRank = r.issued_by_rank or '',
                issuedAt = r.issued_at_str or '',
                expiresAt = exp,
                daysLeft = r.days_left ~= nil and tonumber(r.days_left) or nil,
                revokedBy = r.revoked_by or '',
                revokedAt = r.revoked_at_str or '',
                notes = r.notes or '',
                expired = isExpired,
            }
        end
    end

    local logs = MySQL.query.await([[
        SELECT id, license_key, license_label, action, actor_name, actor_rank, expires_at, notes,
               DATE_FORMAT(created_at, '%d/%m %H:%i') AS created_str
        FROM dp_phone_citizen_license_logs
        WHERE citizenid = ?
        ORDER BY id DESC
        LIMIT 35
    ]], { cid }) or {}

    return {
        citizen = {
            citizenid = cid,
            name = fullName,
            phone = ci.phone or 'Sin teléfono',
            birthdate = ci.birthdate or '—',
            jobLabel = jb.label or jb.name or 'Ciudadano',
            gradeName = jb.grade and jb.grade.name or '',
        },
        licenses = licMap,
        logs = logs,
    }
end

lib.callback.register('dp-phone:server:jobPortalGetCitizenLicenses', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local cid = trim(data.citizenid)
    if cid == '' then return { ok = false, message = 'CitizenID vacío.' } end
    local bundle = buildCitizenLicensesBundle(cid)
    if not bundle then return { ok = false, message = 'Ciudadano no encontrado.' } end
    return {
        ok = true,
        citizen = bundle.citizen,
        licenses = bundle.licenses,
        logs = bundle.logs,
    }
end)

lib.callback.register('dp-phone:server:jobPortalSetCitizenLicense', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end

    local cid = trim(data.citizenid)
    local licenseKey = trim(data.licenseKey):sub(1, 64)
    local licenseLabel = trim(data.licenseLabel):sub(1, 128)
    local category = trim(data.category):sub(1, 48)
    local action = trim(data.action)
    local expiresAt = trim(data.expiresAt)
    local notes = trim(data.notes):sub(1, 255)

    if cid == '' or licenseKey == '' then
        return { ok = false, message = 'Faltan datos de ciudadano o licencia.' }
    end
    if expiresAt ~= '' and not expiresAt:match('^%d%d%d%d%-%d%d%-%d%d$') then
        expiresAt = ''
    end

    local ci = Player.PlayerData.charinfo or {}
    local actorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if actorName == '' then actorName = Player.PlayerData.citizenid or 'Agente' end
    local actorRank = (Player.PlayerData.job and Player.PlayerData.job.grade and Player.PlayerData.job.grade.name) or ''
    local hasPoints = data.hasPoints == true
    local pointsVal = data.points ~= nil and math.max(0, math.min(12, tonumber(data.points) or 12)) or (hasPoints and 12 or nil)

    if action == 'grant' then
        local nextStatus = (pointsVal ~= nil and pointsVal <= 0) and 'suspended' or 'active'
        MySQL.query.await([[
            INSERT INTO dp_phone_citizen_licenses
                (citizenid, license_key, license_label, category, status, points, issued_by, issued_by_rank, issued_at, expires_at, revoked_by, revoked_at, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, NULLIF(?, ''), '', NULL, ?)
            ON DUPLICATE KEY UPDATE
                license_label = VALUES(license_label),
                category = VALUES(category),
                status = VALUES(status),
                points = VALUES(points),
                issued_by = VALUES(issued_by),
                issued_by_rank = VALUES(issued_by_rank),
                issued_at = CURRENT_TIMESTAMP,
                expires_at = NULLIF(?, ''),
                revoked_by = '',
                revoked_at = NULL,
                notes = VALUES(notes)
        ]], { cid, licenseKey, licenseLabel ~= '' and licenseLabel or licenseKey, category ~= '' and category or 'general', nextStatus, pointsVal, actorName, actorRank, expiresAt, notes, expiresAt })

        syncCitizenLicenseMetadata(cid, licenseKey, nextStatus == 'active', pointsVal)
    elseif action == 'points' then
        local newPts = math.max(0, math.min(12, tonumber(data.points) or 0))
        local nextStatus = newPts <= 0 and 'suspended' or 'active'
        MySQL.query.await([[
            INSERT INTO dp_phone_citizen_licenses
                (citizenid, license_key, license_label, category, status, points, issued_by, issued_by_rank, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                status = VALUES(status),
                points = VALUES(points),
                notes = IF(VALUES(notes) <> '', VALUES(notes), notes)
        ]], { cid, licenseKey, licenseLabel ~= '' and licenseLabel or licenseKey, category ~= '' and category or 'vehiculos', nextStatus, newPts, actorName, actorRank, notes })

        syncCitizenLicenseMetadata(cid, licenseKey, nextStatus == 'active', newPts)
    else
        MySQL.query.await([[
            INSERT INTO dp_phone_citizen_licenses
                (citizenid, license_key, license_label, category, status, points, issued_by, issued_by_rank, revoked_by, revoked_at, notes)
            VALUES (?, ?, ?, ?, 'revoked', NULL, '', '', ?, CURRENT_TIMESTAMP, ?)
            ON DUPLICATE KEY UPDATE
                status = 'revoked',
                points = NULL,
                revoked_by = VALUES(revoked_by),
                revoked_at = CURRENT_TIMESTAMP,
                notes = VALUES(notes)
        ]], { cid, licenseKey, licenseLabel ~= '' and licenseLabel or licenseKey, category ~= '' and category or 'general', actorName, notes })

        syncCitizenLicenseMetadata(cid, licenseKey, false, nil)
    end

    local logAction = action == 'grant' and 'grant' or (action == 'points' and 'points' or 'revoke')
    local logNotes = notes
    if action == 'points' then
        local ptTxt = ('Saldo actualizado a %d/12 puntos'):format(math.max(0, math.min(12, tonumber(data.points) or 0)))
        logNotes = logNotes ~= '' and (ptTxt .. ' · ' .. logNotes) or ptTxt
    end

    MySQL.insert.await([[
        INSERT INTO dp_phone_citizen_license_logs
            (citizenid, license_key, license_label, action, actor_name, actor_rank, expires_at, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ]], { cid, licenseKey, licenseLabel ~= '' and licenseLabel or licenseKey, logAction, actorName, actorRank, expiresAt, logNotes:sub(1, 255) })

    local bundle = buildCitizenLicensesBundle(cid)
    return {
        ok = true,
        citizen = bundle and bundle.citizen or nil,
        licenses = bundle and bundle.licenses or {},
        logs = bundle and bundle.logs or {},
    }
end)

lib.callback.register('dp-phone:server:jobPortalGetLicenseCatalog', function()
    return { ok = true, customDefinitions = fetchCustomLicenseDefinitions() }
end)

lib.callback.register('dp-phone:server:jobPortalCreateLicenseDef', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end

    local name = trim(data.name):sub(1, 120)
    if name == '' then return { ok = false, message = 'Indica el nombre de la licencia.' } end

    local rawKey = trim(data.key):lower():gsub('[^a-z0-9_]', '_')
    if rawKey == '' then
        rawKey = name:lower():gsub('[^a-z0-9]+', '_'):gsub('^_+', ''):gsub('_+$', ''):sub(1, 40)
        if rawKey == '' then rawKey = 'lic_' .. tostring(os.time()) end
    end
    local code = trim(data.code):upper():sub(1, 28)
    if code == '' then code = 'LIC-' .. rawKey:upper():sub(1, 6) end
    local category = trim(data.category):sub(1, 40)
    if category == '' then category = 'servicios' end
    local hasPoints = data.hasPoints == true and 1 or 0
    local fee = math.max(0, tonumber(data.fee) or 0)
    local defaultDays = math.max(0, tonumber(data.defaultDays) or 0)
    local obtainLocation = trim(data.obtainLocation):sub(1, 150)
    local desc = trim(data.desc):sub(1, 600)
    local fineRef = trim(data.fineRef):sub(1, 120)
    local perms = type(data.permissions) == 'table' and data.permissions or {}

    local ci = Player.PlayerData.charinfo or {}
    local actorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))

    MySQL.query.await([[
        INSERT INTO dp_phone_license_definitions
            (license_key, code, name, short_tag, category, has_points, max_points, fee, default_days, obtain_location, obtain_npc, description, permissions_json, fine_ref, icon, created_by)
        VALUES (?, ?, ?, ?, ?, ?, 12, ?, ?, ?, 'Oficial de Licencias', ?, ?, ?, 'id-badge', ?)
        ON DUPLICATE KEY UPDATE
            code = VALUES(code),
            name = VALUES(name),
            category = VALUES(category),
            has_points = VALUES(has_points),
            fee = VALUES(fee),
            default_days = VALUES(default_days),
            obtain_location = VALUES(obtain_location),
            description = VALUES(description),
            permissions_json = VALUES(permissions_json),
            fine_ref = VALUES(fine_ref)
    ]], {
        rawKey,
        code,
        name,
        code,
        category,
        hasPoints,
        fee,
        defaultDays,
        obtainLocation ~= '' and obtainLocation or 'Ayuntamiento / Comisaría',
        desc,
        json.encode(perms),
        fineRef ~= '' and fineRef or 'Sanción administrativa',
        actorName,
    })

    return { ok = true, key = rawKey, customDefinitions = fetchCustomLicenseDefinitions() }
end)

lib.callback.register('dp-phone:server:jobPortalGetLicenseHolders', function(src, data)
    if type(data) ~= 'table' then return { ok = true, holders = {} } end
    local licKey = trim(data.licenseKey)
    if licKey == '' then return { ok = true, holders = {} } end

    local rows = MySQL.query.await([[
        SELECT citizenid, status, points, issued_by, issued_by_rank,
               DATE_FORMAT(issued_at, '%d/%m/%Y') AS issued_str,
               DATE_FORMAT(expires_at, '%Y-%m-%d') AS expires_str,
               DATEDIFF(expires_at, CURDATE()) AS days_left,
               revoked_by, notes
        FROM dp_phone_citizen_licenses
        WHERE license_key = ?
        ORDER BY FIELD(status, 'active', 'suspended', 'revoked'), updated_at DESC
        LIMIT 80
    ]], { licKey }) or {}

    local todayIso = os.date('%Y-%m-%d')
    local holders = {}
    local seen = {}
    for _, r in ipairs(rows) do
        local cid = tostring(r.citizenid or '')
        if cid ~= '' then
            seen[cid] = true
            local pRow = MySQL.single.await('SELECT charinfo, job FROM players WHERE citizenid = ? LIMIT 1', { cid })
            local ci = safeJsonDecode(pRow and pRow.charinfo, {})
            local jb = safeJsonDecode(pRow and pRow.job, {})
            local fullName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
            if fullName == '' then fullName = cid end
            local exp = r.expires_str or ''
            local st = r.status or 'active'
            if st == 'active' and exp ~= '' and exp < todayIso then st = 'expired' end
            if st == 'active' and r.points ~= nil and tonumber(r.points) <= 0 then st = 'suspended' end
            local onlinePlayer = QBCore.Functions.GetPlayerByCitizenId(cid)
            holders[#holders + 1] = {
                citizenid = cid,
                name = fullName,
                jobLabel = jb.label or jb.name or 'Ciudadano',
                isOnline = onlinePlayer ~= nil,
                status = st,
                points = r.points ~= nil and tonumber(r.points) or nil,
                issuedBy = r.issued_by or '',
                issuedAt = r.issued_str or '',
                expiresAt = exp,
                daysLeft = r.days_left ~= nil and tonumber(r.days_left) or nil,
                revokedBy = r.revoked_by or '',
                notes = r.notes or '',
            }
        end
    end

    -- También incluir jugadores online que la tengan en metadata.licences aunque aún no esté en dp_phone_citizen_licenses
    for _, pid in ipairs(QBCore.Functions.GetPlayers()) do
        local p = QBCore.Functions.GetPlayer(pid)
        if p and p.PlayerData and not seen[p.PlayerData.citizenid] then
            local md = p.PlayerData.metadata or {}
            if type(md.licences) == 'table' and md.licences[licKey] == true then
                local ci = p.PlayerData.charinfo or {}
                local fullName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
                if fullName == '' then fullName = p.PlayerData.citizenid end
                local ptsMap = type(md.license_points) == 'table' and md.license_points or {}
                holders[#holders + 1] = {
                    citizenid = p.PlayerData.citizenid,
                    name = fullName,
                    jobLabel = (p.PlayerData.job and p.PlayerData.job.label) or 'Ciudadano',
                    isOnline = true,
                    status = 'active',
                    points = ptsMap[licKey] ~= nil and tonumber(ptsMap[licKey]) or nil,
                    issuedBy = 'Registro Estatal',
                    issuedAt = '—',
                    expiresAt = '',
                    daysLeft = nil,
                    revokedBy = '',
                    notes = '',
                }
            end
        end
    end

    return { ok = true, holders = holders }
end)

lib.callback.register('dp-phone:server:jobPortalSearchServerCitizens', function(src, data)
    local q = type(data) == 'table' and trim(data.query) or ''
    local like = '%' .. q .. '%'
    local onlineSet = {}
    for _, pid in ipairs(QBCore.Functions.GetPlayers()) do
        local p = QBCore.Functions.GetPlayer(pid)
        if p and p.PlayerData and p.PlayerData.citizenid then
            onlineSet[p.PlayerData.citizenid] = true
        end
    end

    local rows
    if q == '' then
        rows = MySQL.query.await('SELECT citizenid, charinfo, job FROM players ORDER BY last_updated DESC LIMIT 30') or {}
    else
        rows = MySQL.query.await([[
            SELECT citizenid, charinfo, job
            FROM players
            WHERE citizenid LIKE ? OR charinfo LIKE ?
            ORDER BY last_updated DESC
            LIMIT 35
        ]], { like, like }) or {}
    end

    local out = {}
    for _, r in ipairs(rows) do
        local ci = safeJsonDecode(r.charinfo, {})
        local jb = safeJsonDecode(r.job, {})
        local fullName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
        if fullName == '' then fullName = r.citizenid end
        out[#out + 1] = {
            citizenid = r.citizenid,
            name = fullName,
            phone = ci.phone or '—',
            jobLabel = jb.label or jb.name or 'Ciudadano',
            isOnline = onlineSet[r.citizenid] == true,
        }
    end
    table.sort(out, function(a, b)
        if a.isOnline ~= b.isOnline then return a.isOnline end
        return a.name < b.name
    end)
    return { ok = true, citizens = out }
end)

-- Callback para la app ciudadana de LICENCIAS del móvil/tablet
lib.callback.register('dp-phone:server:getMyLicenses', function(src)
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false } end
    local cid = Player.PlayerData.citizenid
    local bundle = buildCitizenLicensesBundle(cid)
    return {
        ok = true,
        citizen = bundle and bundle.citizen or nil,
        licenses = bundle and bundle.licenses or {},
        customDefinitions = fetchCustomLicenseDefinitions(),
    }
end)

-- ============================================================================
-- ANUNCIOS DEPARTAMENTALES (CREAR CON FORMATO + FIJAR + LECTURA POR AGENTE)
-- ============================================================================
local function isAnnouncementCommand(Player)
    if not Player or not Player.PlayerData or not Player.PlayerData.job then return false end
    local job = Player.PlayerData.job
    if job.isboss then return true end
    local gLevel = tonumber(job.grade and job.grade.level) or 0
    if gLevel >= 10 then return true end
    local gName = tostring(job.grade and job.grade.name or ''):lower()
    if gName:find('teniente') or gName:find('capit') or gName:find('comand') or gName:find('comis') or gName:find('jefe') or gName:find('sheriff') then
        return true
    end
    return false
end

lib.callback.register('dp-phone:server:jobPortalSaveAnnouncement', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end
    if not isAnnouncementCommand(Player) then
        return { ok = false, message = 'Solo rangos de Teniente o superior pueden publicar comunicados.' }
    end

    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    local title = trim(data.title):sub(1, 180)
    local body = tostring(data.body or ''):sub(1, 8000)
    local deptTag = trim(data.deptTag):sub(1, 48)
    local layout = data.layout == 'wide' and 'wide' or 'grid'
    local pinned = data.pinned == true
    local tags = type(data.tags) == 'table' and data.tags or {}

    if title == '' or trim(body) == '' then
        return { ok = false, message = 'Completa el título y el contenido del anuncio.' }
    end

    local ci = Player.PlayerData.charinfo or {}
    local authorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if authorName == '' then authorName = Player.PlayerData.citizenid or 'Mando' end

    local meta = {
        pinned = pinned,
        layout = pinned and 'wide' or layout,
        tags = tags,
        deptTag = deptTag ~= '' and deptTag or 'LSPD · COMUNICADO',
        readBy = {},
    }

    local id = MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, meta_json, author_cid, author_name)
        VALUES (?, ?, 'announcement', ?, ?, ?, ?, ?, ?, ?)
    ]], {
        portal ~= '' and portal or 'mdt',
        jobName ~= '' and jobName or 'police',
        title,
        meta.deptTag,
        body,
        pinned and 'fijado' or 'activo',
        json.encode(meta),
        Player.PlayerData.citizenid or '',
        authorName,
    })

    return { ok = true, id = id }
end)

lib.callback.register('dp-phone:server:jobPortalTogglePinAnnouncement', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not isAnnouncementCommand(Player) then
        return { ok = false, message = 'Solo rangos de Teniente o superior pueden fijar anuncios.' }
    end
    local id = tonumber(data.id) or 0
    if id <= 0 then return { ok = false } end

    local row = MySQL.single.await(
        "SELECT id, meta_json, status FROM dp_phone_job_records WHERE id = ? AND category = 'announcement' LIMIT 1",
        { id }
    )
    if not row then return { ok = false } end

    local meta = safeJsonDecode(row.meta_json, {})
    local nextPinned = not (meta.pinned == true or row.status == 'fijado')
    meta.pinned = nextPinned
    if nextPinned then meta.layout = 'wide' end

    MySQL.update.await(
        'UPDATE dp_phone_job_records SET status = ?, meta_json = ? WHERE id = ?',
        { nextPinned and 'fijado' or 'activo', json.encode(meta), id }
    )
    return { ok = true, pinned = nextPinned }
end)

lib.callback.register('dp-phone:server:jobPortalToggleAnnouncementRead', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false } end
    local id = tonumber(data.id) or 0
    if id <= 0 then return { ok = false } end

    local row = MySQL.single.await(
        "SELECT id, meta_json FROM dp_phone_job_records WHERE id = ? AND category = 'announcement' LIMIT 1",
        { id }
    )
    if not row then return { ok = false } end

    local cid = tostring(Player.PlayerData.citizenid or '')
    local ci = Player.PlayerData.charinfo or {}
    local fullName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if fullName == '' then fullName = cid end
    local gradeName = (Player.PlayerData.job and Player.PlayerData.job.grade and Player.PlayerData.job.grade.name) or 'Agente'

    local meta = safeJsonDecode(row.meta_json, {})
    local readBy = type(meta.readBy) == 'table' and meta.readBy or {}
    local nextList = {}
    local existed = false
    for _, entry in ipairs(readBy) do
        if type(entry) == 'table' and tostring(entry.citizenid or '') == cid then
            existed = true
        else
            nextList[#nextList + 1] = entry
        end
    end

    local isRead = false
    if not existed then
        isRead = true
        nextList[#nextList + 1] = {
            citizenid = cid,
            name = fullName,
            gradeName = gradeName,
            readAt = os.date('%d/%m %H:%M'),
        }
    end

    meta.readBy = nextList
    MySQL.update.await('UPDATE dp_phone_job_records SET meta_json = ? WHERE id = ?', { json.encode(meta), id })
    return { ok = true, isRead = isRead, readBy = nextList }
end)

-- ============================================================================
-- BRIEFINGS DEPARTAMENTALES (ACTAS, NOTAS EN VIVO, PIZARRA Y MULTIMEDIA)
-- Solo encargados autorizados (Teniente+, Jefatura, división RTD/Comando) editan
-- ============================================================================
local function isBriefingEditor(Player, portal)
    if not Player or not Player.PlayerData then return false end
    if isAnnouncementCommand(Player) then return true end
    local cid = tostring(Player.PlayerData.citizenid or '')
    if cid ~= '' then
        local acc = MySQL.single.await(
            'SELECT division, internal_licenses_json FROM dp_phone_job_accounts WHERE portal = ? AND citizenid = ? LIMIT 1',
            { portal ~= '' and portal or 'mdt', cid }
        )
        if acc then
            local div = tostring(acc.division or ''):lower()
            if div:find('rtd') or div:find('academia') or div:find('mando') or div:find('jefatura') then
                return true
            end
            local lics = safeJsonDecode(acc.internal_licenses_json, {})
            if type(lics) == 'table' then
                for _, l in ipairs(lics) do
                    if tostring(l):lower():find('instructor') or tostring(l):lower():find('rtd') then
                        return true
                    end
                end
            end
        end
    end
    return false
end

lib.callback.register('dp-phone:server:jobPortalSaveBriefing', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end

    local portal = trim(data.portal)
    if portal == '' then portal = 'mdt' end
    if not isBriefingEditor(Player, portal) then
        return { ok = false, message = 'Solo los encargados de Briefing (Teniente+ o RTD) pueden crear o editar.' }
    end

    local id = tonumber(data.id) or 0
    local jobName = trim(data.jobName)
    if jobName == '' then jobName = (Player.PlayerData.job and Player.PlayerData.job.name) or 'police' end
    local title = trim(data.title):sub(1, 180)
    if title == '' then title = 'Briefing de Turno' end
    local body = tostring(data.body or ''):sub(1, 16000)
    local status = (data.status == 'finalizado') and 'finalizado' or 'en_curso'
    local meta = type(data.meta) == 'table' and data.meta or {}

    local ci = Player.PlayerData.charinfo or {}
    local actorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if actorName == '' then actorName = Player.PlayerData.citizenid or 'Encargado' end
    local actorRank = (Player.PlayerData.job and Player.PlayerData.job.grade and Player.PlayerData.job.grade.name) or 'Agente'

    meta.dateIso = trim(meta.dateIso) ~= '' and trim(meta.dateIso) or os.date('%Y-%m-%d')
    meta.timeStr = trim(meta.timeStr) ~= '' and trim(meta.timeStr) or os.date('%H:%M')
    meta.shiftType = trim(meta.shiftType) ~= '' and trim(meta.shiftType) or 'Turno General'
    if trim(meta.hostName) == '' then meta.hostName = actorName end
    if trim(meta.hostRank) == '' then meta.hostRank = actorRank end
    meta.lastEditedBy = actorName
    meta.lastEditedAt = os.date('%d/%m %H:%M')
    if type(meta.notes) ~= 'table' then meta.notes = {} end
    if type(meta.units) ~= 'table' then meta.units = {} end
    if type(meta.media) ~= 'table' then meta.media = {} end

    local subtitle = meta.dateIso .. ' ' .. meta.timeStr
    local metaJson = json.encode(meta)

    if id > 0 then
        MySQL.update.await([[
            UPDATE dp_phone_job_records
            SET title = ?, subtitle = ?, body = ?, status = ?, meta_json = ?
            WHERE id = ? AND category = 'briefing'
        ]], { title, subtitle, body, status, metaJson, id })
        return { ok = true, id = id }
    else
        local newId = MySQL.insert.await([[
            INSERT INTO dp_phone_job_records
                (portal, job_name, category, title, subtitle, body, status, meta_json, author_cid, author_name)
            VALUES (?, ?, 'briefing', ?, ?, ?, ?, ?, ?, ?)
        ]], {
            portal,
            jobName,
            title,
            subtitle,
            body,
            status,
            metaJson,
            Player.PlayerData.citizenid or '',
            meta.hostName,
        })
        return { ok = true, id = newId }
    end
end)

lib.callback.register('dp-phone:server:jobPortalDeleteBriefing', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not isBriefingEditor(Player, trim(data.portal)) then
        return { ok = false, message = 'No tienes permiso para eliminar briefings.' }
    end
    local id = tonumber(data.id) or 0
    if id <= 0 then return { ok = false } end
    MySQL.query.await("DELETE FROM dp_phone_job_records WHERE id = ? AND category = 'briefing'", { id })
    return { ok = true }
end)

-- ============================================================================
-- CITAS LSPD / BSDP (ATENCIÓN CIUDADANA + CITACIONES INTERNAS DE MANDOS)
-- ============================================================================
lib.callback.register('dp-phone:server:jobPortalSaveAppointment', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end

    local portal = trim(data.portal) ~= '' and trim(data.portal) or 'mdt'
    local jobName = trim(data.jobName) ~= '' and trim(data.jobName) or ((Player.PlayerData.job and Player.PlayerData.job.name) or 'police')
    local scope = data.scope == 'internal' and 'internal' or 'citizen'
    local targetName = trim(data.targetName):sub(1, 96)
    local targetCid = trim(data.targetCid):sub(1, 64)
    local phone = trim(data.phone):sub(1, 32)
    local modality = trim(data.modality):sub(1, 64)
    local dept = trim(data.dept):sub(1, 64)
    local appointmentStr = trim(data.appointmentStr):sub(1, 40)
    local body = trim(data.body):sub(1, 3000)

    if targetName == '' or body == '' then
        return { ok = false, message = 'Completa el nombre y el motivo de la cita.' }
    end

    local ci = Player.PlayerData.charinfo or {}
    local actorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if actorName == '' then actorName = Player.PlayerData.citizenid or 'Agente' end

    local meta = {
        scope = scope,
        modality = modality ~= '' and modality or 'Presencial',
        dept = dept ~= '' and dept or 'Administrativo',
        phone = phone ~= '' and phone or 'Sin teléfono',
        registeredStr = os.date('%d/%m/%Y %H:%M'),
        appointmentStr = appointmentStr,
        handledBy = '',
    }

    local id = MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, target_cid, target_name, meta_json, author_cid, author_name)
        VALUES (?, ?, 'appointment', ?, ?, ?, 'pendiente', ?, ?, ?, ?, ?)
    ]], {
        portal,
        jobName,
        targetName,
        meta.dept,
        body,
        targetCid,
        targetName,
        json.encode(meta),
        Player.PlayerData.citizenid or '',
        actorName,
    })

    return { ok = true, id = id }
end)

lib.callback.register('dp-phone:server:jobPortalUpdateAppointmentStatus', function(src, data)
    if type(data) ~= 'table' then return { ok = false } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false } end
    local id = tonumber(data.id) or 0
    local nextStatus = trim(data.status)
    if id <= 0 then return { ok = false } end
    if nextStatus ~= 'pendiente' and nextStatus ~= 'atendida' and nextStatus ~= 'cancelada' then
        nextStatus = 'atendida'
    end

    local row = MySQL.single.await(
        "SELECT id, meta_json FROM dp_phone_job_records WHERE id = ? AND category = 'appointment' LIMIT 1",
        { id }
    )
    if not row then return { ok = false } end

    local ci = Player.PlayerData.charinfo or {}
    local actorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if actorName == '' then actorName = Player.PlayerData.citizenid or 'Agente' end

    local meta = safeJsonDecode(row.meta_json, {})
    if nextStatus == 'atendida' then
        meta.handledBy = actorName
        if trim(meta.appointmentStr) == '' then
            meta.appointmentStr = os.date('%d/%m/%Y %H:%M')
        end
    end
    if trim(data.appointmentStr) ~= '' then
        meta.appointmentStr = trim(data.appointmentStr):sub(1, 40)
    end

    MySQL.update.await(
        'UPDATE dp_phone_job_records SET status = ?, meta_json = ? WHERE id = ?',
        { nextStatus, json.encode(meta), id }
    )
    return { ok = true, status = nextStatus, meta = meta }
end)

-- ============================================================================
-- INFORMES POLICIALES COMPLETOS (VINCULACIONES, CARGOS, EVIDENCIAS Y ANEXOS)
-- ============================================================================
lib.callback.register('dp-phone:server:jobPortalSaveReport', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false, message = 'Jugador no encontrado.' } end

    local id = tonumber(data.id) or 0
    local portal = trim(data.portal) ~= '' and trim(data.portal) or 'mdt'
    local jobName = (Player.PlayerData.job and Player.PlayerData.job.name) or 'police'
    local title = trim(data.title):sub(1, 180)
    if title == '' then title = 'Informe policial sin título' end
    local body = tostring(data.body or ''):sub(1, 20000)
    local status = trim(data.status)
    if status == '' then status = 'registrado' end
    local meta = type(data.meta) == 'table' and data.meta or {}

    local ci = Player.PlayerData.charinfo or {}
    local actorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if actorName == '' then actorName = Player.PlayerData.citizenid or 'Agente' end

    local isSheriff = jobName:lower():find('sheriff') or jobName:lower():find('bcso')
    local corp = trim(meta.corp) ~= '' and trim(meta.corp) or (isSheriff and 'BCSD' or 'LSPD')
    meta.corp = corp
    if type(meta.tags) ~= 'table' then meta.tags = {} end
    if type(meta.suspects) ~= 'table' then meta.suspects = {} end
    if type(meta.vehicles) ~= 'table' then meta.vehicles = {} end
    if type(meta.officers) ~= 'table' then meta.officers = {} end
    if type(meta.witnesses) ~= 'table' then meta.witnesses = {} end
    if type(meta.charges) ~= 'table' then meta.charges = {} end
    if type(meta.evidences) ~= 'table' then meta.evidences = {} end
    if type(meta.notes) ~= 'table' then meta.notes = {} end
    meta.lastEditedBy = actorName
    meta.lastEditedAt = os.date('%d/%m/%Y %H:%M')

    if id > 0 then
        local existing = MySQL.single.await("SELECT subtitle, author_cid, meta_json FROM dp_phone_job_records WHERE id = ? AND category = 'report' AND job_name = ? LIMIT 1", { id, jobName })
        if not existing then return { ok = false, message = 'Informe no pertenece a tu cuerpo.' } end

        local myCid = tostring(Player.PlayerData.citizenid or '')
        local isBoss = Player.PlayerData.job and Player.PlayerData.job.isboss == true or false
        local isAuthor = tostring(existing.author_cid or '') ~= '' and tostring(existing.author_cid or '') == myCid
        local existingMeta = safeJsonDecode(existing.meta_json, {})
        local isInvolved = false
        if type(existingMeta.officers) == 'table' then
            for _, off in ipairs(existingMeta.officers) do
                if type(off) == 'table' and tostring(off.cid or '') ~= '' and tostring(off.cid or '') == myCid then
                    isInvolved = true
                    break
                end
            end
        end
        if not isInvolved and type(existingMeta.tacCommander) == 'table' and tostring(existingMeta.tacCommander.cid or '') ~= '' and tostring(existingMeta.tacCommander.cid or '') == myCid then
            isInvolved = true
        end

        if not (isBoss or isAuthor or isInvolved) then
            return { ok = false, message = 'Solo el autor, los agentes implicados o el Jefe del cuerpo pueden editar este informe.' }
        end

        local repNum = trim(meta.reportNumber) ~= '' and trim(meta.reportNumber) or existing.subtitle or (corp .. '-' .. tostring(id))
        meta.reportNumber = repNum
        MySQL.update.await([[
            UPDATE dp_phone_job_records
            SET title = ?, subtitle = ?, body = ?, status = ?, meta_json = ?
            WHERE id = ? AND category = 'report' AND job_name = ?
        ]], { title, repNum, body, status, json.encode(meta), id, jobName })
        return { ok = true, id = id, reportNumber = repNum }
    else
        local count = MySQL.scalar.await(
            "SELECT COUNT(*) FROM dp_phone_job_records WHERE portal = ? AND job_name = ? AND category = 'report'",
            { portal, jobName }
        ) or 0
        local repNum = corp .. '-' .. tostring(tonumber(count) + 56)
        meta.reportNumber = repNum
        if #meta.officers == 0 then
            meta.officers = { { name = actorName, cid = Player.PlayerData.citizenid or '' } }
        end
        local newId = MySQL.insert.await([[
            INSERT INTO dp_phone_job_records
                (portal, job_name, category, title, subtitle, body, status, meta_json, author_cid, author_name)
            VALUES (?, ?, 'report', ?, ?, ?, ?, ?, ?, ?)
        ]], {
            portal,
            jobName,
            title,
            repNum,
            body,
            status,
            json.encode(meta),
            Player.PlayerData.citizenid or '',
            actorName,
        })
        return { ok = true, id = newId, reportNumber = repNum }
    end
end)

lib.callback.register('dp-phone:server:jobPortalToggleInternalLicense', function(src, data)
    if type(data) ~= 'table' then return { ok = false, message = 'Datos inválidos.' } end
    local Player = QBCore.Functions.GetPlayer(src)
    if not Player or not Player.PlayerData then return { ok = false } end

    local portal = trim(data.portal)
    local jobName = trim(data.jobName)
    local targetCid = trim(data.citizenid)
    local licName = trim(data.licenseName):sub(1, 96)
    local enabled = data.enabled == true

    if portal == '' or targetCid == '' or licName == '' then
        return { ok = false, message = 'Datos incompletos.' }
    end

    local existing = MySQL.single.await(
        'SELECT id, internal_licenses_json FROM dp_phone_job_accounts WHERE portal = ? AND citizenid = ? LIMIT 1',
        { portal, targetCid }
    )

    local list = existing and safeJsonDecode(existing.internal_licenses_json, {}) or {}
    local nextList = {}
    local found = false
    for _, v in ipairs(list) do
        if tostring(v) == licName then
            found = true
            if enabled then nextList[#nextList + 1] = v end
        else
            nextList[#nextList + 1] = v
        end
    end
    if enabled and not found then
        nextList[#nextList + 1] = licName
    end

    if existing then
        MySQL.update.await('UPDATE dp_phone_job_accounts SET internal_licenses_json = ? WHERE id = ?', { json.encode(nextList), existing.id })
    else
        MySQL.insert.await([[
            INSERT INTO dp_phone_job_accounts
                (portal, job_name, citizenid, badge_id, display_name, password, default_password, must_change_password, division, internal_licenses_json)
            VALUES (?, ?, ?, ?, ?, 'DP-TEMP', 'DP-TEMP', 1, 'General', ?)
        ]], { portal, jobName ~= '' and jobName or 'police', targetCid, targetCid, targetCid, json.encode(nextList) })
    end

    local ci = Player.PlayerData.charinfo or {}
    local actorName = trim((ci.firstname or '') .. ' ' .. (ci.lastname or ''))
    if actorName == '' then actorName = Player.PlayerData.citizenid or 'Mando' end

    MySQL.insert.await([[
        INSERT INTO dp_phone_job_records
            (portal, job_name, category, title, subtitle, body, status, target_cid, author_cid, author_name)
        VALUES (?, ?, 'staff_history', ?, ?, ?, 'registrado', ?, ?, ?)
    ]], {
        portal,
        jobName ~= '' and jobName or 'police',
        enabled and ('Habilitación concedida: ' .. licName) or ('Habilitación retirada: ' .. licName),
        'Licencias Internas',
        (enabled and 'Se ha otorgado la habilitación interna ' or 'Se ha revocado la habilitación interna ') .. licName .. '.',
        targetCid,
        Player.PlayerData.citizenid or '',
        actorName,
    })

    return { ok = true, internalLicenses = nextList }
end)

-- Exports públicos de servidor para DP-Housing, DP-PoliceJob y otros scripts
exports('HasCitizenLicense', function(citizenid, licenseKey)
    local cid = tostring(citizenid or '')
    local key = tostring(licenseKey or '')
    if cid == '' or key == '' then return false end

    local row = MySQL.single.await(
        'SELECT status, DATE_FORMAT(expires_at, "%Y-%m-%d") AS exp FROM dp_phone_citizen_licenses WHERE citizenid = ? AND license_key = ? LIMIT 1',
        { cid, key }
    )
    if row then
        if row.status ~= 'active' then return false end
        if row.exp and row.exp ~= '' and row.exp < os.date('%Y-%m-%d') then return false end
        return true
    end

    local target = QBCore.Functions.GetPlayerByCitizenId(cid)
    if target and target.PlayerData and type(target.PlayerData.metadata.licences) == 'table' then
        return target.PlayerData.metadata.licences[key] == true
    end

    local pRow = MySQL.single.await('SELECT metadata FROM players WHERE citizenid = ? LIMIT 1', { cid })
    if pRow then
        local md = safeJsonDecode(pRow.metadata, {})
        if type(md.licences) == 'table' then
            return md.licences[key] == true
        end
    end
    return false
end)

exports('GetCitizenLicenses', function(citizenid)
    local bundle = buildCitizenLicensesBundle(tostring(citizenid or ''))
    return bundle and bundle.licenses or {}
end)
