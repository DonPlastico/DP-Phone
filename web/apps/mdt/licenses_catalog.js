// ============================================================================
// CATÁLOGO OFICIAL COMPARTIDO DE LICENCIAS DE SAN ANDREAS (MDT <-> APP LICENCIAS)
// Compatible con QBCore PlayerData.metadata.licences[key], puntos individuales,
// licencias personalizadas desde la MDT y exports de DP-Phone (DP-Housing, etc.)
// ============================================================================
(function () {
  const LICENSE_CATEGORIES = [
    { id: "vehiculos", num: 1, label: "Vehículos y Transporte", short: "Vehículos", group: "driving", icon: "car" },
    { id: "personas", num: 2, label: "Personas e Identidad", short: "Personas", group: "special", icon: "id-badge" },
    { id: "armas", num: 3, label: "Armas y Seguridad", short: "Armas", group: "special", icon: "shield" },
    { id: "propiedades", num: 4, label: "Propiedades y Construcción", short: "Propiedades", group: "property", icon: "home" },
    { id: "locales", num: 5, label: "Locales, Comercio y Hostelería", short: "Locales", group: "business", icon: "shopping-bag" },
    { id: "juego", num: 6, label: "Casino, Ocio y Apuestas", short: "Casino / Ocio", group: "business", icon: "coins" },
    { id: "eventos", num: 7, label: "Eventos y Espectáculos", short: "Eventos", group: "business", icon: "calendar" },
    { id: "naturaleza", num: 8, label: "Pesca, Caza y Recursos", short: "Naturaleza", group: "special", icon: "compass" },
    { id: "servicios", num: 9, label: "Servicios y Profesionales", short: "Servicios", group: "special", icon: "file-text" },
  ];

  // Alias de compatibilidad entre claves clásicas de Licencias app y QBCore
  const KEY_ALIASES = {
    car: "driver",
    moto: "motorcycle",
    weapons: "weapon",
    aviation: "pilot_plane",
    fishing: "fishing_sport",
    dni: "id_card",
  };

  const CITIZEN_LICENSES = [
    // --- 1. VEHÍCULOS Y TRANSPORTE (SISTEMA DE PUNTOS 0-12) ---
    {
      key: "driver",
      code: "LIC-VIAL-B",
      name: "Permiso de Conducción (Clase B)",
      shortTag: "PERMISO B",
      category: "vehiculos",
      group: "driving",
      icon: "car",
      hasPoints: true,
      maxPoints: 12,
      fee: 450,
      defaultDays: 0,
      obtainLocation: "Autoescuela / Centro de Examen Vial (Mission Row)",
      obtainNpc: "Examinador Vial",
      obtainSteps: ["Examen teórico vial", "Prueba práctica de circulación"],
      desc: "Autoriza la conducción de turismos, furgonetas ligeras y vehículos particulares hasta 3.500 kg.",
      permissions: [
        "Conducir turismos, compactos, SUV y furgonetas ligeras",
        "Circular por autopistas y vías urbanas de San Andreas",
        "Saldo individual de 12 puntos rebajables por infracciones de tráfico",
      ],
      fineRef: "Art. 1.24 · Conducir sin licencia",
    },
    {
      key: "motorcycle",
      code: "LIC-VIAL-A",
      name: "Permiso de Motocicletas (Clase A)",
      shortTag: "PERMISO A",
      category: "vehiculos",
      group: "driving",
      icon: "bike",
      hasPoints: true,
      maxPoints: 12,
      fee: 500,
      defaultDays: 0,
      obtainLocation: "Autoescuela / Centro de Examen Vial (Mission Row)",
      obtainNpc: "Examinador Vial",
      obtainSteps: ["Examen teórico vial", "Circuito práctico en motocicleta"],
      desc: "Habilita para conducir motocicletas de cualquier cilindrada, deportivas y ciclomotores.",
      permissions: [
        "Conducir motocicletas de baja, media y alta cilindrada",
        "Uso legal en carretera y zonas urbanas con casco obligatorio",
        "Saldo individual de 12 puntos sujeto a controles de tráfico",
      ],
      fineRef: "Art. 1.24 · Conducir sin licencia",
    },
    {
      key: "truck",
      code: "LIC-VIAL-C",
      name: "Permiso de Camión y Carga Pesada (Clase C)",
      shortTag: "PERMISO C",
      category: "vehiculos",
      group: "driving",
      icon: "bus",
      hasPoints: true,
      maxPoints: 12,
      fee: 1500,
      defaultDays: 180,
      obtainLocation: "Centro de Transporte y Logística (La Mesa)",
      obtainNpc: "Examinador de Transporte",
      obtainSteps: ["Teórico de carga pesada", "Prueba práctica con camión"],
      desc: "Requerido para camiones rígidos, cabezas tractoras, tráileres y transporte logístico pesado.",
      permissions: [
        "Conducir camiones de gran tonelaje y remolques comerciales",
        "Acceder a rutas logísticas portuarias y polígonos industriales",
        "Sistema de 12 puntos individuales por seguridad vial",
      ],
      fineRef: "Art. 1.25 · Transporte pesado sin permiso",
    },
    {
      key: "adr",
      code: "LIC-VIAL-ADR",
      name: "Mercancías Peligrosas (ADR)",
      shortTag: "PERMISO ADR",
      category: "vehiculos",
      group: "driving",
      icon: "alert-triangle",
      hasPoints: true,
      maxPoints: 12,
      fee: 2200,
      defaultDays: 90,
      obtainLocation: "Terminal Portuaria / Seguridad Industrial",
      obtainNpc: "Inspector ADR",
      obtainSteps: ["Certificación de seguridad química", "Prueba en cisterna"],
      desc: "Autoriza el traslado de combustibles, químicos inflamables, explosivos civiles y residuos tóxicos.",
      permissions: [
        "Transportar cisternas de combustible y gases industriales",
        "Trasladar materiales inflamables con señalización homologada",
        "Control por puntos de seguridad vial",
      ],
      fineRef: "Art. 1.26 · Carga peligrosa no autorizada",
    },
    {
      key: "passenger",
      code: "LIC-VIAL-D",
      name: "Transporte de Pasajeros (Taxi / Bus / VTC)",
      shortTag: "PERMISO D",
      category: "vehiculos",
      group: "driving",
      icon: "car",
      hasPoints: true,
      maxPoints: 12,
      fee: 950,
      defaultDays: 180,
      obtainLocation: "Central de Transportes (Downtown Cab / Ayuntamiento)",
      obtainNpc: "Inspector de Movilidad",
      obtainSteps: ["Certificado de antecedentes", "Prueba de transporte público"],
      desc: "Habilita para transporte remunerado de viajeros en taxis, limusinas, autobuses y lanzaderas.",
      permissions: [
        "Operar taxis oficiales, VTC, limusinas y autobuses urbanos",
        "Cobrar tarifas reguladas por traslado de ciudadanos",
        "Saldo de 12 puntos exigido para mantener la actividad",
      ],
      fineRef: "Art. 1.27 · Intrusismo en transporte público",
    },
    {
      key: "boat",
      code: "LIC-NAUT-01",
      name: "Patrón de Embarcaciones y Náutica",
      shortTag: "PERMISO NÁUTICO",
      category: "vehiculos",
      group: "driving",
      icon: "lifebuoy",
      hasPoints: true,
      maxPoints: 12,
      fee: 5000,
      defaultDays: 180,
      obtainLocation: "Puerto Deportivo / Embarcadero de Puerto Del Perro",
      obtainNpc: "Examinador Náutico",
      obtainSteps: ["Examen teórico náutico", "Prueba práctica en costa"],
      desc: "Permite gobernar lanchas, yates, motos de agua y embarcaciones de recreo en aguas de San Andreas.",
      permissions: [
        "Navegar embarcaciones recreativas, lanchas y motos de agua",
        "Amarrar y zarpar desde puertos deportivos de Los Santos",
        "Sujeta a 12 puntos de seguridad marítima",
      ],
      fineRef: "Art. 1.28 · Navegación sin titulación",
    },
    {
      key: "pilot_plane",
      code: "LIC-AERO-01",
      name: "Piloto Civil de Aeronaves (Ala Fija)",
      shortTag: "PERMISO AÉREO",
      category: "vehiculos",
      group: "driving",
      icon: "compass",
      hasPoints: true,
      maxPoints: 12,
      fee: 10000,
      defaultDays: 180,
      obtainLocation: "Aeródromo LSIA / Hangar de Instrucción",
      obtainNpc: "Instructor de Vuelo FAA",
      obtainSteps: ["Examen aeronáutico", "Prueba de vuelo y aterrizaje"],
      desc: "Licencia federal de vuelo para avionetas, jets privados y aeronaves comerciales de ala fija.",
      permissions: [
        "Pilotar avionetas y jets privados en espacio aéreo autorizado",
        "Solicitar permisos de despegue y aterrizaje en LSIA / Sandy",
        "Control de 12 puntos aeronáuticos",
      ],
      fineRef: "Art. 1.29 · Vuelo sin licencia FAA",
    },
    {
      key: "pilot_heli",
      code: "LIC-AERO-02",
      name: "Piloto Civil de Helicópteros",
      shortTag: "PERMISO HELI",
      category: "vehiculos",
      group: "driving",
      icon: "compass",
      hasPoints: true,
      maxPoints: 12,
      fee: 11500,
      defaultDays: 180,
      obtainLocation: "Helipuerto Vespucci / Hangar Aéreo",
      obtainNpc: "Instructor de Ala Rotatoria",
      obtainSteps: ["Teórico de vuelo estacionario", "Prueba práctica en helicóptero"],
      desc: "Autoriza el pilotaje civil de helicópteros privados y uso de helipuertos habilitados.",
      permissions: [
        "Pilotar helicópteros civiles y ejecutivos",
        "Aterrizar en helipuertos públicos y privados autorizados",
        "Control de 12 puntos aeronáuticos",
      ],
      fineRef: "Art. 1.29 · Vuelo sin licencia FAA",
    },

    // --- 2. PERSONAS E IDENTIDAD ---
    {
      key: "id_card",
      code: "CIT-ID-01",
      name: "ID / Citizen Oficial",
      shortTag: "IDENTIFICACIÓN CIVIL",
      category: "personas",
      group: "special",
      icon: "id-badge",
      hasPoints: false,
      fee: 0,
      defaultDays: 0,
      obtainLocation: "Comisaría — Mostrador de Recepción / Ayuntamiento",
      obtainNpc: "Recepcionista Civil",
      obtainSteps: ["Verificación de identidad", "Expedición de documento oficial"],
      desc: "Documento nacional de identidad civil que acredita tu CitizenID ante agentes, bancos y notarías.",
      permissions: [
        "Acreditar identidad oficial en controles policiales",
        "Firmar contratos bancarios, préstamos y compras registradas",
        "Solicitar licencias comerciales, de armas o propiedad",
      ],
      fineRef: "Art. 6.2 · Negativa a identificarse",
    },
    {
      key: "residency_permit",
      code: "CIT-RES-02",
      name: "Permiso de Residencia y Empadronamiento",
      shortTag: "RESIDENCIA",
      category: "personas",
      group: "special",
      icon: "user",
      hasPoints: false,
      fee: 250,
      defaultDays: 0,
      obtainLocation: "Ayuntamiento de Los Santos",
      obtainNpc: "Funcionario de Padrón",
      obtainSteps: ["Solicitud de empadronamiento", "Registro de domicilio"],
      desc: "Acredita residencia fiscal en el Estado de San Andreas para trámites estatales y subvenciones.",
      permissions: [
        "Acceder a ayudas públicas y trámites municipales",
        "Registrar empresas y domicilio fiscal en Los Santos",
      ],
      fineRef: "Trámite administrativo",
    },
    {
      key: "press_card",
      code: "CIT-PRE-03",
      name: "Acreditación Oficial de Prensa (Weazel)",
      shortTag: "PRENSA",
      category: "personas",
      group: "special",
      icon: "camera",
      hasPoints: false,
      fee: 1500,
      defaultDays: 180,
      obtainLocation: "Sede de Weazel News / Ayuntamiento",
      obtainNpc: "Director de Comunicación",
      obtainSteps: ["Registro de periodista", "Validación policial de prensa"],
      desc: "Identifica a periodistas y fotógrafos acreditados para coberturas informativas y rodajes.",
      permissions: [
        "Grabar y fotografiar en perímetros de prensa habilitados",
        "Acceder a ruedas de prensa oficiales del Gobierno y LSPD",
      ],
      fineRef: "Art. 6.4 · Interferencia en perímetro",
    },

    // --- 3. ARMAS Y SEGURIDAD (REVOCACIÓN DIRECTA) ---
    {
      key: "weapon",
      code: "LIC-ARM-01",
      name: "Porte de Arma Corta (Clase 1)",
      shortTag: "ARMAS CLASE 1",
      category: "armas",
      group: "special",
      icon: "shield-check",
      hasPoints: false,
      fee: 3500,
      defaultDays: 90,
      obtainLocation: "Comisaría LSPD / Campo de Tiro Ammu-Nation",
      obtainNpc: "Oficial de Licencias",
      obtainSteps: ["Certificado psicotécnico SAED", "Revisión de antecedentes", "Prueba de tiro"],
      desc: "Autoriza la compra y porte defensivo de pistolas registradas de bajo calibre.",
      permissions: [
        "Adquirir pistolas legales con número de serie en Ammu-Nation",
        "Portar arma corta registrada para defensa personal",
        "Revocación inmediata en caso de delito violento o mal uso",
      ],
      fineRef: "Art. 4.1 · Posesión ilegal de arma",
    },
    {
      key: "weapon_long",
      code: "LIC-ARM-02",
      name: "Tenencia de Arma Larga / Escopeta (Clase 2)",
      shortTag: "ARMAS CLASE 2",
      category: "armas",
      group: "special",
      icon: "shield",
      hasPoints: false,
      fee: 7500,
      defaultDays: 90,
      obtainLocation: "Comandancia LSPD / Jefatura de Armas",
      obtainNpc: "Comisario de Armamento",
      obtainSteps: ["Tener Clase 1 vigente", "Sin antecedentes penales", "Aprobación de Mando"],
      desc: "Permiso restringido para escopetas y rifles semiautomáticos registrados bajo custodia domiciliaria.",
      permissions: [
        "Poseer escopetas o rifles legales registrados a tu CitizenID",
        "Trasladar el arma descargada únicamente a galería o domicilio",
      ],
      fineRef: "Art. 4.2 · Posesión de arma larga ilegal",
    },
    {
      key: "hunting",
      code: "LIC-ARM-03",
      name: "Licencia de Caza Deportiva",
      shortTag: "CAZA DEPORTIVA",
      category: "armas",
      group: "special",
      icon: "crosshair",
      hasPoints: false,
      fee: 1400,
      defaultDays: 90,
      obtainLocation: "Puesto de Caza / Guarda Forestal (Paleto)",
      obtainNpc: "Guarda Forestal",
      obtainSteps: ["Registro de cazador", "Pago de tasa forestal"],
      desc: "Habilita el uso de rifle de caza y cuchillo de despiece exclusivamente en cotos autorizados.",
      permissions: [
        "Cazar fauna autorizada en reservas de Blaine County",
        "Portar rifle de caza legal únicamente dentro de zona de caza",
        "Vender piezas y pieles en mercados legales",
      ],
      fineRef: "Art. 7.3 · Caza furtiva sin licencia",
    },
    {
      key: "weapon_collector",
      code: "LIC-ARM-04",
      name: "Coleccionista de Armas Históricas",
      shortTag: "COLECCIONISTA",
      category: "armas",
      group: "special",
      icon: "award",
      hasPoints: false,
      fee: 4200,
      defaultDays: 180,
      obtainLocation: "Comisaría — Registro de Armas",
      obtainNpc: "Inspector de Armamento",
      obtainSteps: ["Inventario de piezas", "Inspección de caja fuerte"],
      desc: "Permite tenencia de piezas históricas o de exhibición descargadas en domicilio registrado.",
      permissions: [
        "Conservar armas históricas declaradas en vitrina o caja fuerte",
        "Exhibir piezas en ferias culturales autorizadas",
      ],
      fineRef: "Art. 4.1 · Posesión ilegal de arma",
    },
    {
      key: "private_security",
      code: "LIC-SEG-01",
      name: "Seguridad Privada y Escolta",
      shortTag: "SEGURIDAD PRIV.",
      category: "armas",
      group: "special",
      icon: "shield",
      hasPoints: false,
      fee: 4800,
      defaultDays: 90,
      obtainLocation: "Comisaría LSPD / Ministerio de Interior",
      obtainNpc: "Oficial de Seguridad Privada",
      obtainSteps: ["Antecedentes limpios", "Acreditación de empresa de seguridad"],
      desc: "Acredita para ejercer vigilancia privada en locales, eventos y protección personal de clientes.",
      permissions: [
        "Controlar accesos en discotecas, casinos y eventos privados",
        "Ejercer escolta personal con equipamiento autorizado",
      ],
      fineRef: "Art. 6.8 · Ejercicio ilegal de seguridad",
    },
    {
      key: "armored_transport",
      code: "LIC-SEG-02",
      name: "Transporte Blindado de Fondos",
      shortTag: "BLINDADOS",
      category: "armas",
      group: "special",
      icon: "lock",
      hasPoints: false,
      fee: 6500,
      defaultDays: 90,
      obtainLocation: "Banco Central / Jefatura LSPD",
      obtainNpc: "Coordinador de Seguridad Bancaria",
      obtainSteps: ["Licencia de Seguridad Privada", "Registro de vehículo blindado"],
      desc: "Habilita a empresas y escoltas para operar furgones blindados y traslados de caudales.",
      permissions: [
        "Operar furgones blindados de recogida de efectivo",
        "Escoltar traslados de joyería y activos de alto valor",
      ],
      fineRef: "Art. 6.8 · Ejercicio ilegal de seguridad",
    },

    // --- 4. PROPIEDADES Y CONSTRUCCIÓN (DP-HOUSING) ---
    {
      key: "housing_construction",
      code: "LIC-OBR-01",
      name: "Licencia de Construcción y Obra Mayor",
      shortTag: "OBRA MAYOR",
      category: "propiedades",
      group: "property",
      icon: "home",
      hasPoints: false,
      fee: 5500,
      defaultDays: 90,
      obtainLocation: "Ayuntamiento — Urbanismo y Obras (DP-Housing)",
      obtainNpc: "Arquitecto Municipal",
      obtainSteps: ["Presentación de parcela/proyecto", "Pago de licencia de obra"],
      desc: "Obligatoria para construir viviendas, levantar estructuras nuevas o ampliar propiedades con DP-Housing.",
      permissions: [
        "Construir nuevas estructuras y viviendas con DP-Housing",
        "Instalar muros, suelos, garajes y ampliaciones exteriores",
        "Evitar precintos y multas policiales por obra clandestina",
      ],
      fineRef: "Art. 8.1 · Construcción ilegal sin permiso",
    },
    {
      key: "housing_renovation",
      code: "LIC-OBR-02",
      name: "Permiso de Reforma e Interiorismo",
      shortTag: "REFORMA",
      category: "propiedades",
      group: "property",
      icon: "home",
      hasPoints: false,
      fee: 1800,
      defaultDays: 60,
      obtainLocation: "Ayuntamiento — Urbanismo (DP-Housing)",
      obtainNpc: "Técnico de Licencias",
      obtainSteps: ["Declaración de reforma interior", "Tasa de obra menor"],
      desc: "Autoriza reformas interiores, distribución de estancias y decoración estructural en DP-Housing.",
      permissions: [
        "Reformar interiores de viviendas y locales con DP-Housing",
        "Colocar mobiliario fijo, tabiques y acabados interiores",
      ],
      fineRef: "Art. 8.2 · Reforma sin licencia municipal",
    },
    {
      key: "real_estate",
      code: "LIC-INM-01",
      name: "Agente Inmobiliario (Dynasty 8)",
      shortTag: "INMOBILIARIA",
      category: "propiedades",
      group: "property",
      icon: "home",
      hasPoints: false,
      fee: 6000,
      defaultDays: 180,
      obtainLocation: "Oficina Dynasty 8 / Registro de la Propiedad",
      obtainNpc: "Registrador Inmobiliario",
      obtainSteps: ["Alta profesional", "Aprobación de Registro Civil"],
      desc: "Acredita para intermediar en compraventa de propiedades, tasaciones y firma de escrituras.",
      permissions: [
        "Vender y escriturar propiedades a otros ciudadanos",
        "Realizar tasaciones y gestionar hipotecas o traspasos",
      ],
      fineRef: "Art. 8.3 · Intrusismo inmobiliario",
    },
    {
      key: "landlord",
      code: "LIC-INM-02",
      name: "Explotación de Alquileres y Arrendamiento",
      shortTag: "ALQUILERES",
      category: "propiedades",
      group: "property",
      icon: "file-text",
      hasPoints: false,
      fee: 2400,
      defaultDays: 180,
      obtainLocation: "Ayuntamiento — Vivienda",
      obtainNpc: "Gestor de Arrendamientos",
      obtainSteps: ["Acreditar titularidad de vivienda", "Alta fiscal de alquiler"],
      desc: "Permite alquilar viviendas, apartamentos o garajes a terceros de forma legal y fiscalizada.",
      permissions: [
        "Arrendar viviendas o plazas de garaje a otros ciudadanos",
        "Emitir contratos de alquiler legales y reclamar impagos",
      ],
      fineRef: "Art. 8.4 · Arrendamiento clandestino",
    },
    {
      key: "demolition",
      code: "LIC-OBR-03",
      name: "Demolición y Movimiento de Tierras",
      shortTag: "DEMOLICIÓN",
      category: "propiedades",
      group: "property",
      icon: "alert-triangle",
      hasPoints: false,
      fee: 4000,
      defaultDays: 60,
      obtainLocation: "Ayuntamiento — Urbanismo",
      obtainNpc: "Ingeniero de Obras",
      obtainSteps: ["Plan de seguridad de derribo", "Permiso de maquinaria pesada"],
      desc: "Autoriza derribos controlados, excavaciones y desescombro en terrenos urbanos o rurales.",
      permissions: [
        "Ejecutar demoliciones y desmontajes estructurales",
        "Operar maquinaria de excavación en solares privados",
      ],
      fineRef: "Art. 8.1 · Obra ilegal sin permiso",
    },

    // --- 5. LOCALES, COMERCIO Y HOSTELERÍA ---
    {
      key: "business",
      code: "LIC-COM-01",
      name: "Licencia de Apertura y Actividad Comercial",
      shortTag: "COMERCIO",
      category: "locales",
      group: "business",
      icon: "shopping-bag",
      hasPoints: false,
      fee: 4500,
      defaultDays: 180,
      obtainLocation: "Ayuntamiento — Cámara de Comercio",
      obtainNpc: "Inspector Comercial",
      obtainSteps: ["Alta de negocio", "Inspección básica del local"],
      desc: "Permiso municipal indispensable para abrir y explotar cualquier local o empresa en San Andreas.",
      permissions: [
        "Abrir establecimiento comercial legal al público",
        "Contratar empleados y emitir facturas oficiales",
        "Evitar clausuras policiales por negocio clandestino",
      ],
      fineRef: "Art. 8.5 · Actividad comercial sin licencia",
    },
    {
      key: "alcohol_sale",
      code: "LIC-HOS-01",
      name: "Venta y Distribución de Alcohol",
      shortTag: "ALCOHOL",
      category: "locales",
      group: "business",
      icon: "shopping-bag",
      hasPoints: false,
      fee: 3800,
      defaultDays: 90,
      obtainLocation: "Ayuntamiento — Control de Hostelería",
      obtainNpc: "Inspector de Licencias",
      obtainSteps: ["Licencia de Apertura", "Aprobación de venta de bebidas alcohólicas"],
      desc: "Autoriza servir, vender al público o distribuir bebidas alcohólicas en bares, licorerías y clubes.",
      permissions: [
        "Servir cócteles, cervezas y licores en barra o mesas",
        "Distribuir bebidas alcohólicas a locales autorizados",
      ],
      fineRef: "Art. 8.6 · Venta ilegal de alcohol",
    },
    {
      key: "food_sale",
      code: "LIC-HOS-02",
      name: "Venta de Comida y Manipulación Alimentaria",
      shortTag: "HOSTELERÍA",
      category: "locales",
      group: "business",
      icon: "shopping-bag",
      hasPoints: false,
      fee: 1600,
      defaultDays: 180,
      obtainLocation: "Sanidad / Ayuntamiento",
      obtainNpc: "Inspector Sanitario",
      obtainSteps: ["Control higiénico-sanitario", "Certificado de manipulador"],
      desc: "Certificado sanitario y comercial para restaurantes, cafeterías, tiendas de alimentación y catering.",
      permissions: [
        "Elaborar y vender alimentos preparados al público",
        "Ofrecer servicio de catering para eventos privados",
      ],
      fineRef: "Art. 8.7 · Venta alimentaria sin sanidad",
    },
    {
      key: "food_truck",
      code: "LIC-HOS-03",
      name: "Venta Ambulante y Food Truck",
      shortTag: "FOOD TRUCK",
      category: "locales",
      group: "business",
      icon: "car",
      hasPoints: false,
      fee: 1400,
      defaultDays: 90,
      obtainLocation: "Ayuntamiento — Vía Pública",
      obtainNpc: "Gestor de Mercados",
      obtainSteps: ["Permiso sanitario", "Registro de vehículo comercial"],
      desc: "Permite estacionar y despachar comida o mercancía en puestos móviles y plazas habilitadas.",
      permissions: [
        "Despachar comida desde food trucks en zonas públicas",
        "Instalar puestos ambulantes en ferias y playas",
      ],
      fineRef: "Art. 8.7 · Venta ambulante no autorizada",
    },
    {
      key: "tobacco_vape",
      code: "LIC-COM-02",
      name: "Expendeduría de Tabaco y Derivados",
      shortTag: "TABACO",
      category: "locales",
      group: "business",
      icon: "shopping-bag",
      hasPoints: false,
      fee: 2200,
      defaultDays: 180,
      obtainLocation: "Ayuntamiento — Comercio",
      obtainNpc: "Inspector Fiscal",
      obtainSteps: ["Licencia comercial activa", "Tasa de estanco"],
      desc: "Autoriza la venta regulada de cigarrillos, puros y vaporizadores a mayores de edad.",
      permissions: [
        "Vender tabaco y productos de vapeo en local autorizado",
        "Importar stock legal con precinto fiscal",
      ],
      fineRef: "Art. 8.5 · Comercio sin licencia",
    },
    {
      key: "import_export",
      code: "LIC-COM-03",
      name: "Importación, Exportación y Aduanas",
      shortTag: "ADUANAS",
      category: "locales",
      group: "business",
      icon: "compass",
      hasPoints: false,
      fee: 7200,
      defaultDays: 180,
      obtainLocation: "Autoridad Portuaria de Los Santos",
      obtainNpc: "Agente de Aduanas",
      obtainSteps: ["Alta de empresa", "Inspección de almacén aduanero"],
      desc: "Habilita para operar mercancía portuaria, contenedores comerciales y comercio exterior.",
      permissions: [
        "Despachar contenedores y mercancía en el puerto",
        "Realizar importaciones mayoristas sin sanción aduanera",
      ],
      fineRef: "Art. 5.11 · Contrabando aduanero",
    },
    {
      key: "auto_dealer",
      code: "LIC-COM-04",
      name: "Concesionario y Compraventa de Vehículos",
      shortTag: "CONCESIONARIO",
      category: "locales",
      group: "business",
      icon: "car",
      hasPoints: false,
      fee: 8000,
      defaultDays: 180,
      obtainLocation: "Ayuntamiento — Tráfico y Comercio",
      obtainNpc: "Inspector de Automoción",
      obtainSteps: ["Local comercial habilitado", "Registro de compraventa"],
      desc: "Permite exhibir, matricular y comercializar vehículos nuevos o de segunda mano.",
      permissions: [
        "Gestionar concesionarios y exposición de vehículos",
        "Tramitar compraventas y cambios de titularidad",
      ],
      fineRef: "Art. 8.5 · Actividad comercial sin licencia",
    },

    // --- 6. CASINO, OCIO Y APUESTAS ---
    {
      key: "casino_ops",
      code: "LIC-JUE-01",
      name: "Explotación de Casino y Juegos de Azar",
      shortTag: "CASINO",
      category: "juego",
      group: "business",
      icon: "coins",
      hasPoints: false,
      fee: 25000,
      defaultDays: 90,
      obtainLocation: "Comisión del Juego de San Andreas",
      obtainNpc: "Comisionado de Juego",
      obtainSteps: ["Auditoría financiera", "Certificado de antecedentes", "Concesión estatal"],
      desc: "Concesión estatal para operar mesas de blackjack, ruleta, dados y cambio de fichas.",
      permissions: [
        "Operar mesas de ruleta, blackjack y juegos de casino",
        "Emitir y canjear fichas de juego de forma legal",
        "Evitar redadas y decomisos por casino clandestino",
      ],
      fineRef: "Art. 8.9 · Casino o juego clandestino",
    },
    {
      key: "sports_betting",
      code: "LIC-JUE-02",
      name: "Casa de Apuestas Deportivas",
      shortTag: "APUESTAS",
      category: "juego",
      group: "business",
      icon: "coins",
      hasPoints: false,
      fee: 12000,
      defaultDays: 90,
      obtainLocation: "Comisión del Juego de San Andreas",
      obtainNpc: "Regulador de Apuestas",
      obtainSteps: ["Registro de cuotas y pagos", "Aval económico estatal"],
      desc: "Autoriza gestionar apuestas reguladas sobre combates, carreras legales y ligas deportivas.",
      permissions: [
        "Aceptar apuestas legales en veladas, torneos y deportes",
        "Pagar premios regulados bajo supervisión fiscal",
      ],
      fineRef: "Art. 8.9 · Apuestas ilegales",
    },
    {
      key: "arcade_machines",
      code: "LIC-JUE-03",
      name: "Máquinas Recreativas y Tragaperras",
      shortTag: "RECREATIVAS",
      category: "juego",
      group: "business",
      icon: "coins",
      hasPoints: false,
      fee: 4500,
      defaultDays: 90,
      obtainLocation: "Ayuntamiento — Comisión del Juego",
      obtainNpc: "Inspector de Máquinas",
      obtainSteps: ["Licencia de local", "Homologación de terminales"],
      desc: "Permite instalar y explotar máquinas recreativas, arcade con premio o slots en locales.",
      permissions: [
        "Instalar máquinas recreativas y tragaperras en bares o salones",
        "Recaudar premios y partidas de forma regulada",
      ],
      fineRef: "Art. 8.9 · Máquinas sin permiso",
    },
    {
      key: "poker_club",
      code: "LIC-JUE-04",
      name: "Club Privado de Póker y Torneos",
      shortTag: "PÓKER",
      category: "juego",
      group: "business",
      icon: "coins",
      hasPoints: false,
      fee: 6800,
      defaultDays: 90,
      obtainLocation: "Comisión del Juego de San Andreas",
      obtainNpc: "Inspector de Salas",
      obtainSteps: ["Registro de reglamento", "Aforo y control de acceso"],
      desc: "Habilita la organización de mesas y torneos legales de póker con inscripción fiscalizada.",
      permissions: [
        "Organizar torneos y mesas privadas de póker",
        "Cobrar buy-in y repartir botes legalmente",
      ],
      fineRef: "Art. 8.9 · Juego clandestino",
    },
    {
      key: "nightclub",
      code: "LIC-OCI-01",
      name: "Discoteca y Ocio Nocturno",
      shortTag: "OCIO NOCTURNO",
      category: "juego",
      group: "business",
      icon: "sparkles",
      hasPoints: false,
      fee: 6500,
      defaultDays: 180,
      obtainLocation: "Ayuntamiento — Ocio y Seguridad",
      obtainNpc: "Inspector de Aforo",
      obtainSteps: ["Plan de evacuación", "Insonorización acústica"],
      desc: "Permiso de aforo nocturno, música amplificada y horario extendido hasta la madrugada.",
      permissions: [
        "Operar salas de fiestas, discotecas y clubs nocturnos",
        "Contratar DJs, seguridad y abrir en horario nocturno",
      ],
      fineRef: "Art. 8.5 · Local sin licencia de ocio",
    },
    {
      key: "private_club",
      code: "LIC-OCI-02",
      name: "Club Social y Asociación Privada",
      shortTag: "CLUB PRIVADO",
      category: "juego",
      group: "business",
      icon: "users",
      hasPoints: false,
      fee: 3200,
      defaultDays: 180,
      obtainLocation: "Ayuntamiento — Asociaciones",
      obtainNpc: "Secretario Civil",
      obtainSteps: ["Estatutos del club", "Registro de junta directiva"],
      desc: "Registro legal de clubes privados, sedes de socios, peñas moteras y asociaciones civiles.",
      permissions: [
        "Mantener sede privada reservada a socios",
        "Organizar reuniones internas y actividades culturales",
      ],
      fineRef: "Art. 8.5 · Actividad sin registro",
    },

    // --- 7. EVENTOS Y ESPECTÁCULOS ---
    {
      key: "sports_events",
      code: "LIC-EVE-01",
      name: "Organización de Eventos Deportivos",
      shortTag: "EVENTOS DEP.",
      category: "eventos",
      group: "business",
      icon: "calendar",
      hasPoints: false,
      fee: 3500,
      defaultDays: 60,
      obtainLocation: "Ayuntamiento — Deportes y Eventos",
      obtainNpc: "Coordinador de Eventos",
      obtainSteps: ["Plan de seguridad y asistencia SAED", "Aprobación de recorrido o recinto"],
      desc: "Autoriza celebrar torneos, veladas de boxeo/MMA, maratones y exhibiciones motorizadas legales.",
      permissions: [
        "Organizar competiciones deportivas y veladas con público",
        "Solicitar apoyo de tráfico y ambulancias SAED",
      ],
      fineRef: "Art. 8.10 · Evento masivo sin permiso",
    },
    {
      key: "concerts_festivals",
      code: "LIC-EVE-02",
      name: "Conciertos, Festivales y Espectáculos",
      shortTag: "CONCIERTOS",
      category: "eventos",
      group: "business",
      icon: "calendar",
      hasPoints: false,
      fee: 5000,
      defaultDays: 60,
      obtainLocation: "Ayuntamiento — Cultura y Eventos",
      obtainNpc: "Director de Espectáculos",
      obtainSteps: ["Permiso acústico", "Dispositivo de seguridad"],
      desc: "Permiso municipal de seguridad y sonido para conciertos, festivales y actuaciones en directo.",
      permissions: [
        "Instalar escenarios y equipos de sonido en recintos o plazas",
        "Vender entradas para conciertos y festivales",
      ],
      fineRef: "Art. 8.10 · Espectáculo no autorizado",
    },
    {
      key: "street_market",
      code: "LIC-EVE-03",
      name: "Ferias, Mercadillos y Ocupación de Vía",
      shortTag: "VÍA PÚBLICA",
      category: "eventos",
      group: "business",
      icon: "map-pin",
      hasPoints: false,
      fee: 1500,
      defaultDays: 30,
      obtainLocation: "Ayuntamiento — Vía Pública",
      obtainNpc: "Inspector Municipal",
      obtainSteps: ["Plano de ocupación", "Horario autorizado"],
      desc: "Autoriza carpas, mercadillos vecinales, exposiciones de coches y ocupación controlada de plazas.",
      permissions: [
        "Montar carpas y stands en plazas o paseos autorizados",
        "Realizar exhibiciones abiertas al público",
      ],
      fineRef: "Art. 2.5 · Ocupación ilegal de vía pública",
    },
    {
      key: "pyrotechnics",
      code: "LIC-EVE-04",
      name: "Uso de Pirotecnia y Fuegos Artificiales",
      shortTag: "PIROTECNIA",
      category: "eventos",
      group: "business",
      icon: "sparkles",
      hasPoints: false,
      fee: 2800,
      defaultDays: 30,
      obtainLocation: "Bomberos / Comisaría LSPD",
      obtainNpc: "Oficial de Pirotecnia",
      obtainSteps: ["Perímetro de seguridad", "Aprobación de zona de disparo"],
      desc: "Habilita el disparo controlado de material pirotécnico recreativo en celebraciones autorizadas.",
      permissions: [
        "Lanzar fuegos artificiales en inauguraciones y fiestas",
        "Adquirir lotes de pirotecnia recreativa legal",
      ],
      fineRef: "Art. 4.6 · Uso ilegal de pirotecnia",
    },

    // --- 8. PESCA, CAZA Y RECURSOS NATURALES ---
    {
      key: "fishing_sport",
      code: "LIC-NAT-01",
      name: "Licencia de Pesca Deportiva",
      shortTag: "PESCA DEP.",
      category: "naturaleza",
      group: "special",
      icon: "fish",
      hasPoints: false,
      fee: 650,
      defaultDays: 90,
      obtainLocation: "Muelle de Pesca / Puesto Costero",
      obtainNpc: "Encargado del Muelle",
      obtainSteps: ["Registro de pescador", "Pago de tasa recreativa"],
      desc: "Autoriza la pesca recreativa con caña en muelles, lagos, ríos y costa de San Andreas.",
      permissions: [
        "Pescar legalmente en costa, muelles y lago Alamo Sea",
        "Vender capturas recreativas en lonja autorizada",
      ],
      fineRef: "Art. 7.4 · Pesca ilegal sin licencia",
    },
    {
      key: "fishing_commercial",
      code: "LIC-NAT-02",
      name: "Pesca Comercial y Marisqueo de Altura",
      shortTag: "PESCA COM.",
      category: "naturaleza",
      group: "special",
      icon: "fish",
      hasPoints: false,
      fee: 3200,
      defaultDays: 90,
      obtainLocation: "Cofradía de Pescadores / Puerto",
      obtainNpc: "Inspector Marítimo",
      obtainSteps: ["Patrón de embarcación", "Alta pesquera comercial"],
      desc: "Permite captura comercial con barco pesquero, venta mayorista en lonja y marisqueo regulado.",
      permissions: [
        "Capturar y comercializar lotes grandes de pescado y marisco",
        "Operar embarcaciones pesqueras en alta mar",
      ],
      fineRef: "Art. 7.4 · Pesca furtiva comercial",
    },
    {
      key: "mining",
      code: "LIC-NAT-03",
      name: "Extracción Minera y Canteras",
      shortTag: "MINERÍA",
      category: "naturaleza",
      group: "special",
      icon: "compass",
      hasPoints: false,
      fee: 2900,
      defaultDays: 90,
      obtainLocation: "Cantera Davis Quartz / Industria",
      obtainNpc: "Inspector Minero",
      obtainSteps: ["Registro de actividad", "Normativa de seguridad en cantera"],
      desc: "Autoriza extracción de minerales, lavado de oro y trabajo en canteras de Blaine County.",
      permissions: [
        "Extraer piedra, metales y minerales en canteras legales",
        "Fundir y vender lingotes en comercios autorizados",
      ],
      fineRef: "Art. 7.5 · Extracción ilegal de recursos",
    },
    {
      key: "logging",
      code: "LIC-NAT-04",
      name: "Tala Forestal y Aprovechamiento Maderero",
      shortTag: "FORESTAL",
      category: "naturaleza",
      group: "special",
      icon: "compass",
      hasPoints: false,
      fee: 2100,
      defaultDays: 90,
      obtainLocation: "Aserradero de Paleto Bay",
      obtainNpc: "Guarda Forestal",
      obtainSteps: ["Permiso de tala controlada", "Zona forestal asignada"],
      desc: "Permite tala regulada en bosques de Paleto y transporte de troncos a aserraderos.",
      permissions: [
        "Talar y procesar madera en zonas forestales permitidas",
        "Transportar y vender tablones a empresas de construcción",
      ],
      fineRef: "Art. 7.5 · Tala ilegal",
    },
    {
      key: "agriculture",
      code: "LIC-NAT-05",
      name: "Explotación Agrícola y Ganadera",
      shortTag: "AGRICULTURA",
      category: "naturaleza",
      group: "special",
      icon: "compass",
      hasPoints: false,
      fee: 1800,
      defaultDays: 180,
      obtainLocation: "Ayuntamiento de Blaine County (Grapeseed)",
      obtainNpc: "Inspector Agrario",
      obtainSteps: ["Registro de parcela agrícola", "Control fitosanitario"],
      desc: "Acredita fincas, cultivos legales, venta de cosecha y cría de ganado en Grapeseed.",
      permissions: [
        "Cultivar y comercializar productos agrícolas legales",
        "Gestionar explotaciones ganaderas y granjas",
      ],
      fineRef: "Art. 7.5 · Explotación sin registro",
    },

    // --- 9. SERVICIOS Y PROFESIONALES ---
    {
      key: "medical_cannabis",
      code: "LIC-PRO-01",
      name: "Dispensario / Cannabis Medicinal",
      shortTag: "MEDICINAL",
      category: "servicios",
      group: "business",
      icon: "sparkles",
      hasPoints: false,
      fee: 8500,
      defaultDays: 90,
      obtainLocation: "Sanidad (Pillbox) y Ayuntamiento",
      obtainNpc: "Inspector Sanitario",
      obtainSteps: ["Aprobación médica SAED", "Control policial y fiscal"],
      desc: "Licencia estricta para dispensación terapéutica regulada bajo control sanitario.",
      permissions: [
        "Dispensar productos medicinales autorizados bajo receta",
        "Mantener stock controlado y auditado por Sanidad",
      ],
      fineRef: "Art. 5.1 · Cultivo o venta ilegal de narcóticos",
    },
    {
      key: "towing_recovery",
      code: "LIC-PRO-02",
      name: "Servicio de Grúa y Rescate Vial",
      shortTag: "GRÚA VIAL",
      category: "servicios",
      group: "special",
      icon: "car",
      hasPoints: false,
      fee: 2600,
      defaultDays: 180,
      obtainLocation: "Departamento de Tráfico / Talleres",
      obtainNpc: "Inspector de Tráfico",
      obtainSteps: ["Permiso de conducción vigente", "Registro de grúa homologada"],
      desc: "Habilita para remolque comercial de vehículos averiados y asistencia en carretera.",
      permissions: [
        "Remolcar vehículos averiados o siniestrados en vía pública",
        "Colaborar en retiradas al depósito municipal",
      ],
      fineRef: "Art. 1.27 · Servicio vial sin autorización",
    },
    {
      key: "drone_commercial",
      code: "LIC-PRO-03",
      name: "Operador de Drones Comerciales",
      shortTag: "DRONES",
      category: "servicios",
      group: "special",
      icon: "camera",
      hasPoints: false,
      fee: 1900,
      defaultDays: 180,
      obtainLocation: "Autoridad Aérea / Ayuntamiento",
      obtainNpc: "Inspector de Espacio Aéreo",
      obtainSteps: ["Registro de dron", "Normativa de privacidad y vuelo"],
      desc: "Autoriza el vuelo de drones para topografía, inspecciones de obra, eventos y fotografía aérea.",
      permissions: [
        "Volar drones comerciales en zonas urbanas autorizadas",
        "Realizar grabaciones aéreas para prensa o inmobiliarias",
      ],
      fineRef: "Art. 1.29 · Invasión de espacio aéreo",
    },
    {
      key: "legal_practice",
      code: "LIC-PRO-04",
      name: "Colegiación de Abogacía y Defensa Legal",
      shortTag: "ABOGACÍA",
      category: "servicios",
      group: "special",
      icon: "book",
      hasPoints: false,
      fee: 5000,
      defaultDays: 180,
      obtainLocation: "Tribunal de Justicia de San Andreas",
      obtainNpc: "Decano del Colegio de Abogados",
      obtainSteps: ["Examen jurídico", "Juramento ante el Tribunal"],
      desc: "Acredita al letrado para asistir a detenidos en comisaría, negociar fianzas y actuar en juicios.",
      permissions: [
        "Asistir legalmente a detenidos en interrogatorios LSPD",
        "Presentar recursos, fianzas y defensa ante el Tribunal",
      ],
      fineRef: "Art. 6.9 · Intrusismo judicial",
    },
    {
      key: "private_investigator",
      code: "LIC-PRO-05",
      name: "Detective Privado Autorizado",
      shortTag: "INVESTIGADOR",
      category: "servicios",
      group: "special",
      icon: "search",
      hasPoints: false,
      fee: 4500,
      defaultDays: 90,
      obtainLocation: "Comisaría LSPD — Registro de Investigadores",
      obtainNpc: "Inspector Jefe",
      obtainSteps: ["Antecedentes limpios", "Acreditación profesional"],
      desc: "Permite realizar investigaciones privadas civiles y recopilar pruebas legales sin suplantar a la policía.",
      permissions: [
        "Aceptar encargos de investigación civil y mercantil",
        "Emitir informes periciales válidos para procesos judiciales",
      ],
      fineRef: "Art. 6.7 · Usurpación de funciones",
    },
  ];

  // Habilitaciones internas policiales (sincronizadas con dp_phone_job_accounts.internal_licenses_json y Referencias)
  const INTERNAL_POLICE_LICENSES = [
    {
      key: "Licencia Aérea (AIR-1)",
      code: "INT-AIR-1",
      division: "ASD",
      desc: "Autoriza el pilotaje de helicóptero policial, cámara térmica FLIR y blips aéreos en Referencias.",
    },
    {
      key: "Habilitación Interceptor (Clase S)",
      code: "INT-HSIU",
      division: "RTD",
      desc: "Conducción táctica de vehículos interceptores de alta velocidad en persecuciones Código 3.",
    },
    {
      key: "Portación Armamento Largo",
      code: "INT-ARM-L",
      division: "METRO",
      desc: "Permite retirar carabina táctica, escopeta o rifle de precisión de la armería en códigos rojos.",
    },
    {
      key: "Operador Táctico METRO / SWAT",
      code: "INT-METRO",
      division: "METRO",
      desc: "Despliegue de blindados, asaltos de alto riesgo, escudos balísticos y blips tácticos.",
    },
    {
      key: "Unidad Motociclista (Mary)",
      code: "INT-MARY",
      division: "RTD",
      desc: "Habilitación para patrullaje urbano y seguimiento en motocicletas policiales.",
    },
    {
      key: "Unidad Canina (K9)",
      code: "INT-K9",
      division: "METRO",
      desc: "Guía canino certificado para detección de narcóticos, explosivos y rastreo de sospechosos.",
    },
    {
      key: "Guardacostas y Buceo Táctico",
      code: "INT-NAUT",
      division: "ASD",
      desc: "Patrullaje marítimo con embarcaciones policiales y operaciones de buceo/rescate acuático.",
    },
    {
      key: "Unidad Encubierta / Detectives (DB)",
      code: "INT-DB",
      division: "DB",
      desc: "Seguimientos discretos, vehículos sin distintivos y acceso a blips de investigación encubierta.",
    },
    {
      key: "Negociador de Crisis y Rehenes",
      code: "INT-NEG",
      division: "IAA",
      desc: "Certificación oficial para liderar negociaciones en atracos, secuestros y situaciones con rehenes.",
    },
    {
      key: "Instructor de Academia (RTD)",
      code: "INT-INST",
      division: "RTD",
      desc: "Autoriza evaluar cadetes, impartir prácticas y certificar nuevas habilitaciones internas.",
    },
  ];

  // Licencias personalizadas creadas dinámicamente desde la MDT (se inyectan desde SQL)
  let customDefinitions = [];

  function normalizeKey(k) {
    const raw = String(k || "").trim();
    return KEY_ALIASES[raw] || raw;
  }

  function getAllCitizenLicenses() {
    const baseKeys = new Set(CITIZEN_LICENSES.map((l) => l.key));
    const extras = customDefinitions.filter((c) => c && c.key && !baseKeys.has(c.key));
    return [...CITIZEN_LICENSES, ...extras];
  }

  window.DPMdtLicensesCatalog = {
    categories: LICENSE_CATEGORIES,
    citizenLicenses: CITIZEN_LICENSES,
    internalLicenses: INTERNAL_POLICE_LICENSES,
    normalizeKey,
    setCustomDefinitions(list) {
      customDefinitions = Array.isArray(list) ? list : [];
    },
    getCustomDefinitions() {
      return customDefinitions.slice();
    },
    getAllCitizenLicenses,
    getByKey(key) {
      const nk = normalizeKey(key);
      return getAllCitizenLicenses().find((l) => l.key === nk) || null;
    },
    getCategoryMeta(catId) {
      return LICENSE_CATEGORIES.find((c) => c.id === catId) || LICENSE_CATEGORIES[LICENSE_CATEGORIES.length - 1];
    },
  };

  // ============================================================================
  // RENDERIZADOR UI DE LICENCIAS EN LA MDT (DISEÑO ESTILO CÓDIGO PENAL 40% / 60%)
  // ============================================================================
  window.DPMdtRenderLicensesHub = function (ctx) {
    const { state, esc, ico, initialsOf, renderCustomSelect } = ctx;
    const catApi = window.DPMdtLicensesCatalog;
    const categories = catApi.categories || [];
    const allCitizenLics = catApi.getAllCitizenLicenses();
    const allInternalLics = catApi.internalLicenses || [];
    const canManageInternal =
      state.account?.isBoss || Number(state.account?.gradeLevel || 0) >= 8;
    const mode = state.licMode === "internal" ? "internal" : "citizen";

    // ---- MODAL 1: CREAR NUEVA LICENCIA ----
    let createModalHtml = "";
    if (state.licCreateModal) {
      const cm = state.licCreateModal;
      const catNames = categories.map((c) => `${c.num} · ${c.label}`);
      const curCatMeta = categories.find((c) => c.id === cm.category) || categories[categories.length - 1];
      const curCatLabel = `${curCatMeta.num} · ${curCatMeta.label}`;
      createModalHtml = `
        <div class="jp-cal-modal-backdrop" id="jp-lic-create-backdrop">
          <div class="jp-cal-submodal-card jp-lic-modal-wide">
            <div class="jp-cal-modal-head">
              <div>
                <div class="jp-eyebrow">REGISTRO OFICIAL DE LICENCIAS</div>
                <h3>Crear nueva licencia</h3>
              </div>
              <button type="button" class="jp-btn is-sm" id="jp-lic-create-close">Cerrar</button>
            </div>

            <div class="jp-form-grid-2">
              <div class="jp-field">
                <label>Nombre de la licencia *</label>
                <input type="text" class="jp-input" id="jp-lic-new-name" value="${esc(cm.name || "")}" placeholder="Ej: Licencia de Venta de Explosivos" />
              </div>
              <div class="jp-field">
                <label>Código oficial</label>
                <input type="text" class="jp-input" id="jp-lic-new-code" value="${esc(cm.code || "")}" placeholder="Ej: LIC-EXP-01" />
              </div>
            </div>

            <div class="jp-form-grid-2">
              <div class="jp-field">
                <label>Categoría</label>
                ${renderCustomSelect({ key: "licNewCat", value: curCatLabel, options: catNames, small: true })}
              </div>
              <div class="jp-field">
                <label>Sistema de control</label>
                ${renderCustomSelect({
                  key: "licNewMode",
                  value: cm.hasPoints ? "Sistema de puntos (0-12)" : "Revocación directa",
                  options: ["Revocación directa", "Sistema de puntos (0-12)"],
                  small: true,
                })}
              </div>
            </div>

            <div class="jp-form-grid-2">
              <div class="jp-field">
                <label>Tasa oficial ($)</label>
                <input type="number" class="jp-input" id="jp-lic-new-fee" min="0" value="${esc(cm.fee ?? 1500)}" />
              </div>
              <div class="jp-field">
                <label>Duración por defecto (días · 0 = Permanente)</label>
                <input type="number" class="jp-input" id="jp-lic-new-days" min="0" value="${esc(cm.defaultDays ?? 90)}" />
              </div>
            </div>

            <div class="jp-form-grid-2">
              <div class="jp-field">
                <label>Ubicación de trámite</label>
                <input type="text" class="jp-input" id="jp-lic-new-loc" value="${esc(cm.obtainLocation || "")}" placeholder="Ej: Ayuntamiento / Comisaría LSPD" />
              </div>
              <div class="jp-field">
                <label>Infracción si se carece de ella</label>
                <input type="text" class="jp-input" id="jp-lic-new-fine" value="${esc(cm.fineRef || "")}" placeholder="Ej: Art. 8.5 · Actividad sin licencia" />
              </div>
            </div>

            <div class="jp-field">
              <label>Descripción normativa</label>
              <textarea class="jp-textarea" id="jp-lic-new-desc" rows="2" placeholder="Explica para qué sirve esta licencia y en qué casos es obligatoria...">${esc(cm.desc || "")}</textarea>
            </div>

            <div class="jp-field">
              <label>Qué permite hacer (una ventaja/permiso por línea)</label>
              <textarea class="jp-textarea" id="jp-lic-new-perms" rows="3" placeholder="Ej:\nOperar el local de forma legal\nEvitar sanciones en inspecciones policiales">${esc(cm.permsText || "")}</textarea>
            </div>

            <div class="jp-row" style="justify-content:flex-end;gap:8px;">
              <button type="button" class="jp-btn is-sm" id="jp-lic-create-close-2">Cancelar</button>
              <button type="button" class="jp-btn is-primary is-sm" id="jp-lic-create-save">Crear licencia oficial</button>
            </div>
          </div>
        </div>
      `;
    }

    // ---- MODAL 2: OTORGAR LICENCIA A CIUDADANO (CONECTADO O DESCONECTADO) ----
    let grantModalHtml = "";
    if (state.licGrantModal) {
      const gm = state.licGrantModal;
      const licObj = catApi.getByKey(gm.licenseKey);
      const list = Array.isArray(state.licGrantCitizens) ? state.licGrantCitizens : [];
      grantModalHtml = `
        <div class="jp-cal-modal-backdrop" id="jp-lic-grant-backdrop">
          <div class="jp-cal-submodal-card jp-lic-modal-wide">
            <div class="jp-cal-modal-head">
              <div>
                <div class="jp-eyebrow">OTORGAR / RENOVAR LICENCIA</div>
                <h3>${esc(licObj?.name || gm.licenseKey)}</h3>
              </div>
              <button type="button" class="jp-btn is-sm" id="jp-lic-grant-close">Cerrar</button>
            </div>

            ${
              gm.selectedCid
                ? `
              <div class="jp-lic-modal-target">
                <div>
                  <strong>${esc(gm.selectedName || gm.selectedCid)}</strong>
                  <span style="margin-left:8px;font-size:10.5px;color:rgba(255,255,255,0.55);">${esc(gm.selectedCid)}</span>
                </div>
                <button type="button" class="jp-btn is-sm" id="jp-lic-grant-change-person">Cambiar persona</button>
              </div>
            `
                : `
              <div class="jp-field">
                <label>Buscar ciudadano del servidor (conectados y desconectados)</label>
                <div class="jp-lic-search-row">
                  <div class="jp-sm-search-wrap" style="flex:1;">
                    ${ico("search")}
                    <input type="text" class="jp-input" id="jp-lic-grant-search" value="${esc(state.licGrantQuery || "")}" placeholder="Escribe nombre o CitizenID..." autocomplete="off" />
                  </div>
                  <button type="button" class="jp-btn is-sm is-primary" id="jp-lic-grant-search-go">Buscar</button>
                </div>
              </div>
              <div class="jp-lic-grant-results">
                ${
                  state.licGrantSearching
                    ? `<div class="jp-empty" style="padding:16px;">Buscando en el registro del servidor...</div>`
                    : list.length
                      ? list
                          .map(
                            (c) => `
                          <button type="button" class="jp-lic-person" data-jp-lic-grant-pick="${esc(c.citizenid)}" data-jp-lic-grant-name="${esc(c.name)}">
                            <div class="jp-lic-avatar">${esc(initialsOf(c.name))}</div>
                            <div class="jp-lic-person-copy">
                              <strong>${esc(c.name)}</strong>
                              <span>${esc(c.citizenid)} · ${esc(c.jobLabel || "Ciudadano")}</span>
                            </div>
                            <span class="jp-lic-online-pill ${c.isOnline ? "is-on" : ""}">${c.isOnline ? "● Conectado" : "○ Desconectado"}</span>
                          </button>
                        `,
                          )
                          .join("")
                      : `<div class="jp-empty" style="padding:16px;">No se encontraron ciudadanos.</div>`
                }
              </div>
            `
            }

            ${
              gm.selectedCid
                ? `
              <div class="jp-field">
                <label>Duración rápida</label>
                <div class="jp-lic-presets">
                  <button type="button" class="jp-btn is-sm ${!gm.expiresAt ? "is-primary" : ""}" data-jp-lic-preset="0">Permanente</button>
                  <button type="button" class="jp-btn is-sm" data-jp-lic-preset="30">30 días</button>
                  <button type="button" class="jp-btn is-sm" data-jp-lic-preset="60">60 días</button>
                  <button type="button" class="jp-btn is-sm" data-jp-lic-preset="90">90 días</button>
                  <button type="button" class="jp-btn is-sm" data-jp-lic-preset="180">180 días</button>
                  <button type="button" class="jp-btn is-sm" data-jp-lic-preset="365">1 año</button>
                </div>
              </div>
              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>Fecha de caducidad (vacío = Permanente)</label>
                  <input type="text" id="jp-lic-grant-exp" class="jp-input" readonly data-dp-datepicker data-dp-title="Caducidad de licencia" placeholder="Sin caducidad (Permanente)" value="${esc(gm.expiresAt || "")}" />
                </div>
                ${
                  licObj?.hasPoints
                    ? `
                  <div class="jp-field">
                    <label>Puntos iniciales (0 - 12)</label>
                    <input type="number" id="jp-lic-grant-pts" class="jp-input" min="0" max="12" value="${esc(gm.points ?? 12)}" />
                  </div>
                `
                    : `
                  <div class="jp-field">
                    <label>Tipo de control</label>
                    <input type="text" class="jp-input" readonly value="Revocación directa (sin puntos)" />
                  </div>
                `
                }
              </div>
              <div class="jp-field">
                <label>Observaciones / Expediente (opcional)</label>
                <textarea id="jp-lic-grant-notes" class="jp-textarea" rows="2" maxlength="240" placeholder="Ej: Aprobado examen oficial / documentación verificada...">${esc(gm.notes || "")}</textarea>
              </div>
              <div class="jp-row" style="justify-content:flex-end;gap:8px;">
                <button type="button" class="jp-btn is-sm" id="jp-lic-grant-close-2">Cancelar</button>
                <button type="button" class="jp-btn is-primary is-sm" id="jp-lic-grant-confirm">Confirmar concesión</button>
              </div>
            `
                : ""
            }
          </div>
        </div>
      `;
    }

    // ---- MODO 1: CATÁLOGO DE LICENCIAS ESTILO CÓDIGO PENAL (40% / 60%) ----
    let bodyHtml = "";
    if (mode === "citizen") {
      const catOptions = ["Todas", ...categories.map((c) => `${c.num} · ${c.short}`)];
      const qLic = (state.licFilterQuery || "").trim().toLowerCase();
      const selCatNum =
        state.licCategory && state.licCategory !== "Todas"
          ? Number(String(state.licCategory).split("·")[0].trim())
          : 0;
      const selCatObj = selCatNum ? categories.find((c) => c.num === selCatNum) : null;

      const filtered = allCitizenLics.filter((l) => {
        if (selCatObj && l.category !== selCatObj.id) return false;
        if (!qLic) return true;
        return (
          l.name.toLowerCase().includes(qLic) ||
          l.code.toLowerCase().includes(qLic) ||
          l.key.toLowerCase().includes(qLic) ||
          (l.desc || "").toLowerCase().includes(qLic)
        );
      });

      const selected = state.licSelectedKey
        ? allCitizenLics.find((l) => l.key === state.licSelectedKey) || null
        : null;

      const groupedHtml = categories
        .map((ch) => {
          const list = filtered.filter((l) => l.category === ch.id);
          if (!list.length) return "";
          return `
            <div class="jp-pc-chapter">
              <div class="jp-pc-chapter-head">
                <span class="jp-pc-chapter-num">${ch.num}</span>
                <span>${esc(ch.label)}</span>
              </div>
              ${list
                .map((l) => {
                  const isSel = selected && selected.key === l.key;
                  return `
                    <button type="button" class="jp-pc-item ${isSel ? "is-selected" : ""}" data-jp-lic-select-def="${esc(l.key)}">
                      <div class="jp-pc-item-left">
                        <strong>${esc(l.name)}</strong>
                        <span>${esc(l.code)}</span>
                      </div>
                      <div class="jp-pc-item-right">
                        <span class="jp-pc-fine">${l.fee ? `$${Number(l.fee).toLocaleString("es-ES")}` : "Gratis"}</span>
                        <span class="jp-pc-months ${l.hasPoints ? "is-jail" : ""}">${l.hasPoints ? "12 PTS" : "DIRECTA"}</span>
                      </div>
                    </button>
                  `;
                })
                .join("")}
            </div>
          `;
        })
        .join("");

      const holders = Array.isArray(state.licHolders) ? state.licHolders : [];
      const hq = (state.licHolderSearch || "").trim().toLowerCase();
      const filteredHolders = holders.filter((h) => {
        if (!hq) return true;
        return (
          String(h.name || "").toLowerCase().includes(hq) ||
          String(h.citizenid || "").toLowerCase().includes(hq)
        );
      });

      bodyHtml = `
        <div class="jp-pc-layout">
          <div class="jp-pc-left">
            <div class="jp-sm-left-eyebrow">
              <span>${allCitizenLics.length} LICENCIAS CATALOGADAS</span>
            </div>

            <div class="jp-pc-filter-row">
              <div class="jp-sm-search-wrap">
                ${ico("search")}
                <input type="text" class="jp-input" id="jp-lic-filter-input" value="${esc(state.licFilterQuery || "")}" placeholder="Buscar licencia o código..." autocomplete="off" />
              </div>
              ${renderCustomSelect({
                key: "licCat",
                value: state.licCategory || "Todas",
                options: catOptions,
                small: true,
              })}
            </div>

            <div class="jp-pc-list">
              ${groupedHtml || `<div class="jp-empty">No se encontraron licencias.</div>`}
            </div>

            <div class="jp-pc-foot">Mostrando ${filtered.length} de ${allCitizenLics.length} licencias</div>
          </div>

          <div class="jp-pc-right">
            ${
              selected
                ? (() => {
                    const cMeta = catApi.getCategoryMeta(selected.category);
                    const perms = Array.isArray(selected.permissions) && selected.permissions.length
                      ? selected.permissions
                      : [selected.desc || "Actividad autorizada bajo normativa de San Andreas."];
                    return `
                      <div class="jp-lic-detail-top">
                        <div>
                          <div class="jp-pc-art-eyebrow">${esc(selected.code)} · ${esc(cMeta.label)}</div>
                          <h3 class="jp-pc-art-title">${esc(selected.name)}</h3>
                        </div>
                        <button type="button" class="jp-btn is-primary is-sm" id="jp-lic-open-grant" data-jp-lic-key="${esc(selected.key)}">
                          ${ico("plus")}<span>Otorgar a ciudadano</span>
                        </button>
                      </div>

                      <div>
                        <div class="jp-pc-sec-label">${ico("info")}<span>Descripción y qué te permite hacer</span></div>
                        <div class="jp-card-body">${esc(selected.desc)}</div>
                        <ul class="jp-lic-perm-list">
                          ${perms.map((p) => `<li>${ico("check")}<span>${esc(p)}</span></li>`).join("")}
                        </ul>
                      </div>

                      <div>
                        <div class="jp-pc-sec-label">${ico("shield")}<span>Resumen y sistema de control</span></div>
                        <div class="jp-pc-summary-grid">
                          <div class="jp-pc-summary-box">
                            <span>TASA OFICIAL</span>
                            <strong>${selected.fee ? `$${Number(selected.fee).toLocaleString("es-ES")}` : "Sin tasa"}</strong>
                          </div>
                          <div class="jp-pc-summary-box">
                            <span>SISTEMA DE RETIRADA</span>
                            <strong>${selected.hasPoints ? "PUNTOS (0 - 12)" : "REVOCACIÓN DIRECTA"}</strong>
                          </div>
                        </div>
                      </div>

                      <div class="jp-pc-meta-grid-4">
                        <div class="jp-pc-meta-cell">
                          <span>Código</span>
                          <strong>${esc(selected.code)}</strong>
                        </div>
                        <div class="jp-pc-meta-cell">
                          <span>Duración ref.</span>
                          <strong>${selected.defaultDays > 0 ? `${selected.defaultDays} días` : "Permanente"}</strong>
                        </div>
                        <div class="jp-pc-meta-cell">
                          <span>Trámite</span>
                          <strong>${esc(selected.obtainLocation || "Ayuntamiento")}</strong>
                        </div>
                        <div class="jp-pc-meta-cell">
                          <span>Sin licencia</span>
                          <strong>${esc(selected.fineRef || "Sanción")}</strong>
                        </div>
                      </div>

                      <div class="jp-lic-holders-section">
                        <div class="jp-lic-holders-head">
                          <div class="jp-pc-sec-label" style="margin:0;">${ico("users")}<span>Titulares registrados (${holders.length})</span></div>
                          <div class="jp-sm-search-wrap" style="width:200px;">
                            ${ico("search")}
                            <input type="text" class="jp-input" id="jp-lic-holder-search" value="${esc(state.licHolderSearch || "")}" placeholder="Filtrar titular..." autocomplete="off" />
                          </div>
                        </div>
                        ${
                          state.licHoldersLoading
                            ? `<div class="jp-empty" style="padding:14px;">Cargando titulares...</div>`
                            : filteredHolders.length
                              ? `<div class="jp-lic-holders-list">
                                  ${filteredHolders
                                    .map((h) => {
                                      const st = h.status || "active";
                                      const pts = selected.hasPoints ? (h.points != null ? Number(h.points) : 12) : null;
                                      const stLabel =
                                        st === "active"
                                          ? "EN VIGOR"
                                          : st === "suspended"
                                            ? "SUSPENDIDA (0 PTS)"
                                            : st === "expired"
                                              ? "CADUCADA"
                                              : "REVOCADA";
                                      const remTxt = h.expiresAt
                                        ? h.daysLeft != null
                                          ? h.daysLeft >= 0
                                            ? `Quedan ${h.daysLeft} días (${h.expiresAt})`
                                            : `Caducó hace ${Math.abs(h.daysLeft)} días`
                                          : `Cad: ${h.expiresAt}`
                                        : "Permanente";
                                      return `
                                        <div class="jp-lic-holder-card ${st === "active" ? "is-active" : "is-revoked"}">
                                          <div class="jp-lic-holder-top">
                                            <div class="jp-lic-holder-who">
                                              <strong>${esc(h.name)}</strong>
                                              <span>${esc(h.citizenid)} · ${esc(h.jobLabel || "Ciudadano")}</span>
                                            </div>
                                            <div class="jp-lic-holder-badges">
                                              <span class="jp-lic-online-pill ${h.isOnline ? "is-on" : ""}">${h.isOnline ? "● Online" : "○ Offline"}</span>
                                              <span class="jp-lic-status-pill ${st === "active" ? "is-active" : "is-revoked"}">${stLabel}</span>
                                            </div>
                                          </div>
                                          <div class="jp-lic-holder-meta">
                                            <span>Vigencia: <strong>${esc(remTxt)}</strong></span>
                                            ${h.issuedBy ? `<span>Expedida por: ${esc(h.issuedBy)}</span>` : ""}
                                          </div>
                                          ${
                                            selected.hasPoints && st !== "revoked"
                                              ? `
                                            <div class="jp-lic-pts-control">
                                              <div class="jp-lic-pts-bar-wrap">
                                                <span>Saldo: <strong>${pts}/12 pts</strong></span>
                                                <div class="jp-lic-pts-segs">
                                                  ${Array.from({ length: 12 }, (_, idx) => `<i class="${idx < pts ? "on" : ""}"></i>`).join("")}
                                                </div>
                                              </div>
                                              <div class="jp-lic-pts-btns">
                                                <button type="button" class="jp-btn is-sm" data-jp-lic-pts-delta="-1" data-jp-lic-cid="${esc(h.citizenid)}" data-jp-lic-cur="${pts}">-1</button>
                                                <button type="button" class="jp-btn is-sm" data-jp-lic-pts-delta="-2" data-jp-lic-cid="${esc(h.citizenid)}" data-jp-lic-cur="${pts}">-2</button>
                                                <button type="button" class="jp-btn is-sm" data-jp-lic-pts-delta="-3" data-jp-lic-cid="${esc(h.citizenid)}" data-jp-lic-cur="${pts}">-3</button>
                                                <button type="button" class="jp-btn is-sm" data-jp-lic-pts-delta="2" data-jp-lic-cid="${esc(h.citizenid)}" data-jp-lic-cur="${pts}">+2</button>
                                                <button type="button" class="jp-btn is-sm" data-jp-lic-pts-set="12" data-jp-lic-cid="${esc(h.citizenid)}">12/12</button>
                                                <button type="button" class="jp-btn is-sm is-danger" data-jp-lic-revoke-cid="${esc(h.citizenid)}" data-jp-lic-name="${esc(h.name)}">Retirar</button>
                                              </div>
                                            </div>
                                          `
                                              : `
                                            <div class="jp-lic-card-actions">
                                              <button type="button" class="jp-btn is-sm" data-jp-lic-renew-cid="${esc(h.citizenid)}" data-jp-lic-name="${esc(h.name)}">${st === "active" ? "Renovar" : "Reactivar"}</button>
                                              ${
                                                st === "active"
                                                  ? `<button type="button" class="jp-btn is-sm is-danger" data-jp-lic-revoke-cid="${esc(h.citizenid)}" data-jp-lic-name="${esc(h.name)}">Quitar licencia</button>`
                                                  : ""
                                              }
                                            </div>
                                          `
                                          }
                                        </div>
                                      `;
                                    })
                                    .join("")}
                                </div>`
                              : `<div class="jp-empty" style="padding:14px;">Ningún ciudadano tiene esta licencia registrada todavía. Pulsa <strong>Otorgar a ciudadano</strong> para expedirla.</div>`
                        }
                      </div>
                    `;
                  })()
                : `
                  <div class="jp-pc-empty-state">
                    <div class="jp-pc-empty-icon">${ico("id-badge")}</div>
                    <strong>Selecciona una licencia del catálogo</strong>
                    <span>Haz clic en cualquiera de las ${allCitizenLics.length} licencias de la izquierda para consultar qué permite hacer, su normativa, otorgársela a un ciudadano (online u offline) o gestionar puntos y revocaciones.</span>
                  </div>
                `
            }
          </div>
        </div>
      `;
    } else {
      // ---- MODO 2: HABILITACIONES INTERNAS DEL CUERPO ----
      const qAg = (state.licInternalQuery || "").trim().toLowerCase();
      const sortedStaff = [...state.staff]
        .sort((a, b) => Number(b.gradeLevel || 0) - Number(a.gradeLevel || 0))
        .filter((s) => {
          if (!qAg) return true;
          return (
            String(s.name || "").toLowerCase().includes(qAg) ||
            String(s.citizenid || "").toLowerCase().includes(qAg) ||
            String(s.badgeId || "").toLowerCase().includes(qAg) ||
            String(s.gradeName || "").toLowerCase().includes(qAg)
          );
        });

      const selAgent =
        sortedStaff.find((s) => s.citizenid === state.licSelectedAgentCid) ||
        state.staff.find((s) => s.citizenid === state.licSelectedAgentCid) ||
        sortedStaff[0] ||
        null;
      const activeSet = new Set(Array.isArray(selAgent?.internalLicenses) ? selAgent.internalLicenses : []);

      bodyHtml = `
        <div class="jp-lic-layout">
          <div class="jp-lic-left">
            <div class="jp-lic-left-head">
              <span class="jp-lic-section-label">AGENTES DEL CUERPO (${sortedStaff.length})</span>
              <div class="jp-sm-search-wrap">
                ${ico("search")}
                <input type="text" class="jp-input" id="jp-lic-int-search" placeholder="Buscar agente por placa, ID o nombre..." value="${esc(state.licInternalQuery || "")}" autocomplete="off" />
              </div>
            </div>
            <div class="jp-lic-list">
              ${sortedStaff
                .map((ag) => {
                  const isSel = selAgent && ag.citizenid === selAgent.citizenid;
                  const cnt = Array.isArray(ag.internalLicenses) ? ag.internalLicenses.length : 0;
                  return `
                    <button type="button" class="jp-lic-person ${isSel ? "is-selected" : ""}" data-jp-lic-select-agent="${esc(ag.citizenid)}">
                      <div class="jp-lic-avatar">${esc(initialsOf(ag.name))}</div>
                      <div class="jp-lic-person-copy">
                        <strong>${esc(ag.name)}</strong>
                        <span>#${esc(ag.badgeId || ag.citizenid)} · ${esc(ag.gradeName || "Agente")}</span>
                      </div>
                      <span class="jp-lic-count-pill ${cnt > 0 ? "has-active" : ""}">${cnt}/${allInternalLics.length}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>

          <div class="jp-lic-right">
            ${
              !selAgent
                ? `<div class="jp-pc-empty-state"><div class="jp-pc-empty-icon">${ico("award")}</div><strong>Sin agentes disponibles</strong></div>`
                : `
              <div class="jp-lic-holder-bar">
                <div class="jp-lic-holder-id">
                  <div class="jp-lic-avatar is-lg">${esc(initialsOf(selAgent.name))}</div>
                  <div>
                    <h3>${esc(selAgent.name)}</h3>
                    <span>Placa #${esc(selAgent.badgeId || selAgent.citizenid)} · ${esc(selAgent.gradeName || "Agente")} · División: ${esc(selAgent.division || "General")}</span>
                  </div>
                </div>
                <div class="jp-lic-holder-stats">
                  <div class="jp-lic-mini-stat"><strong>${activeSet.size}</strong><span>Activas</span></div>
                  <div class="jp-lic-mini-stat"><strong>${allInternalLics.length}</strong><span>Totales</span></div>
                </div>
              </div>
              <div class="jp-lic-catalog-scroll">
                <div class="jp-lic-cards-grid">
                  ${allInternalLics
                    .map((il) => {
                      const on = activeSet.has(il.key);
                      return `
                        <div class="jp-lic-card ${on ? "is-active" : ""}">
                          <div class="jp-lic-card-top">
                            <span class="jp-lic-code">${esc(il.code)} · ${esc(il.division)}</span>
                            <span class="jp-lic-status-pill ${on ? "is-active" : ""}">${on ? "HABILITADO" : "NO ASIGNADA"}</span>
                          </div>
                          <strong class="jp-lic-card-name">${esc(il.key)}</strong>
                          <p class="jp-lic-card-desc">${esc(il.desc)}</p>
                          <div class="jp-lic-card-actions">
                            ${
                              canManageInternal
                                ? `<button type="button" class="jp-btn is-sm ${on ? "is-danger" : "is-primary"}" data-jp-lic-toggle-int="${esc(il.key)}" data-jp-lic-int-cid="${esc(selAgent.citizenid)}" data-jp-lic-int-next="${on ? "0" : "1"}">${on ? "Retirar habilitación" : "Conceder habilitación"}</button>`
                                : `<span style="font-size:10.5px;color:rgba(255,255,255,0.45);">Solo mandos autorizados</span>`
                            }
                          </div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              </div>
            `
            }
          </div>
        </div>
      `;
    }

    return `
      <div class="jp-section-head">
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="jp-head-icon">${ico("id-badge")}</div>
          <div>
            <h2>Licencias y Habilitaciones</h2>
            <p>Catálogo oficial de licencias de San Andreas, creación, concesión online/offline y control de puntos.</p>
          </div>
        </div>
        <div class="jp-lic-mode-tabs">
          <button type="button" class="jp-btn is-sm ${mode === "citizen" ? "is-primary" : ""}" data-jp-lic-mode="citizen">
            Ciudadanas (${allCitizenLics.length})
          </button>
          <button type="button" class="jp-btn is-sm ${mode === "internal" ? "is-primary" : ""}" data-jp-lic-mode="internal">
            Internas (${allInternalLics.length})
          </button>
          ${
            mode === "citizen"
              ? `<button type="button" class="jp-btn is-sm" id="jp-lic-open-create">${ico("plus")}<span>Crear licencia</span></button>`
              : ""
          }
        </div>
      </div>
      ${bodyHtml}
      ${createModalHtml}
      ${grantModalHtml}
    `;
  };
})();
