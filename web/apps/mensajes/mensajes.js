// ==========================================
// MENSAJES (messages) — REDISEÑO COMPLETO (MAQUETA VISUAL)
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "messages",
  cat: "Comunicación",
  name: "Mensajes",
  icon: "message-circle",
  c: ["#6be585", "#1f9e49"],
  desc: "Chats, números sin guardar, dinero, ubicación en vivo, cuentas y documentos",
  size: 350,
});

(() => {
  const APP_ID = "messages";
  const RECENT_EMOJIS_STORAGE_KEY = "dp-phone:mensajes:recent-emojis";
  const MAX_RECENT_EMOJIS = 8;

  // Asegura que el icono de carita de emoji exista en DPPhoneIconify desde este JS
  if (window.DPPhoneIconify && !window.DPPhoneIconify["mood-smile"]) {
    window.DPPhoneIconify["mood-smile"] = {
      body: '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/></g>',
      width: 24,
      height: 24,
    };
  }

  const EMOTICON_GROUPS = [
    {
      label: "Alegres",
      items: ["(＾▽＾)", "(｡◕‿◕｡)", "(≧▽≦)", "ヽ(・∀・)ﾉ", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧"],
    },
    {
      label: "Reacciones",
      items: ["(¬‿¬)", "(￣ヘ￣)", "(╯°□°）╯︵ ┻━┻", "¯\\_(ツ)_/¯", "(ง'̀-'́)ง"],
    },
    {
      label: "Cariño",
      items: ["(づ｡◕‿‿◕｡)づ", "(♡˙︶˙♡)", "( ˘ ³˘)♥", "(っ˘з(˘⌣˘ )"],
    },
    { label: "Animales", items: ["／(=･ x ･=)＼", "ฅ^•ﻌ•^ฅ", "(=^･ω･^=)", "ʕ•ᴥ•ʔ"] },
    {
      label: "ASCII",
      items: [":-)", ":-(", ";-)", ":-D", ":-P", "<3", "</3", "¯\\_(ツ)_/¯", "(ง'̀-'́)ง"],
    },
  ];

  const SYMBOL_GROUPS = [
    {
      label: "Comunes",
      items: ["✓", "✔", "✕", "✖", "•", "…", "∞", "№", "©", "®", "™", "§", "¶"],
    },
    {
      label: "Flechas",
      items: ["←", "↑", "→", "↓", "↔", "↕", "↖", "↗", "↘", "↙", "⇐", "⇒", "⇧", "⇩"],
    },
    {
      label: "Estrellas y formas",
      items: ["★", "☆", "✦", "✧", "◆", "◇", "■", "□", "●", "○", "▲", "△", "♥", "♡"],
    },
    {
      label: "Matemáticas",
      items: ["+", "−", "×", "÷", "=", "≠", "≈", "≤", "≥", "√", "∑", "π", "％", "±"],
    },
    { label: "Monedas", items: ["$", "€", "£", "¥", "₽", "₩", "¢", "₹"] },
  ];

  const PLUS_MENU_ITEMS = [
    { id: "take-photo", label: "Sacar foto", sub: "Abrir cámara", icon: "camera" },
    { id: "photo", label: "Galería", sub: "Fotos y vídeos", icon: "photo" },
    { id: "location", label: "Ubicación", sub: "Punto actual en mapa", icon: "map-pin" },
    {
      id: "live-location",
      label: "Ubicación en vivo",
      sub: "Actualiza el punto al moverte",
      icon: "radar-2",
    },
    {
      id: "contact",
      label: "Contacto",
      sub: "Compartir ficha de contacto",
      icon: "address-book",
    },
    { id: "bank", label: "Banco", sub: "Pagar o pedir dinero", icon: "coins" },
    {
      id: "account",
      label: "Número de cuenta",
      sub: "Cuentas bancarias del usuario",
      icon: "building-bank",
    },
    {
      id: "docs",
      label: "Mis Documentos",
      sub: "DNI, licencias, docs, contratos",
      icon: "file-text",
    },
  ];

  const BANK_ACCOUNTS_DEMO = [
    { alias: "Cuenta Corriente", iban: "LS40-0019-8842-10" },
    { alias: "Ahorros / Negocio", iban: "LS40-0019-8842-99" },
  ];

  const MY_DOCS_DEMO = [
    { type: "DNI", title: "Documento Nacional de Identidad · LS-90412" },
    { type: "Licencia", title: "Permiso de Conducir Clase B · Vigente" },
    { type: "Documento", title: "Certificado de Residencia Municipal" },
    { type: "Contrato", title: "Contrato de Arrendamiento · Vespucci 14" },
  ];

  const RAW_CHATS = [
    // --- 6 GRUPOS CON MUCHOS INTEGRANTES ---
    {
      id: "g1",
      name: "Turno Noche · Comisaría",
      number: "GRUPO-LSPD-01",
      saved: true,
      isGroup: true,
      avatarUrl: "images/backgrounds/bg_4.webp",
      lastTs: 1800,
      time: "18:10",
      preview: "Vance: Unidad 402 en persecución por Vinewood",
      members: [
        {
          name: "Katherine Vance",
          number: "555-0192-401",
          role: "Sargento",
          avatarUrl: "https://i.pravatar.cc/80?img=1",
        },
        {
          name: "Marcus Reid",
          number: "555-0118-204",
          role: "Detective",
          avatarUrl: "https://i.pravatar.cc/80?img=3",
        },
        {
          name: "Elena Brooks",
          number: "555-0118-309",
          role: "Oficial II",
          avatarUrl: "https://i.pravatar.cc/80?img=5",
        },
        {
          name: "Devon Kane",
          number: "555-0118-412",
          role: "Oficial II",
          avatarUrl: "https://i.pravatar.cc/80?img=7",
        },
        { name: "Clara Ortiz", number: "555-0118-518", role: "Oficial I" },
        { name: "Tomás Herrero", number: "555-0118-622", role: "Oficial I" },
        { name: "Nadia Soler", number: "555-0118-731", role: "Cadete" },
        { name: "Hugo Beltrán", number: "555-0118-845", role: "Cadete" },
        { name: "Irene Gil", number: "555-0118-901", role: "Oficial II" },
        { name: "Raúl Sanz", number: "555-0118-944", role: "Oficial I" },
      ],
      seedMessages: [
        // Ráfaga 1: Katherine Vance (3 mensajes seguidos -> solo el 1º lleva avatar y cabecera)
        {
          id: "g1-1",
          mine: false,
          sender: "Katherine Vance",
          text: "Abriendo turno de noche. Revisad chalecos y radio.",
          time: "17:55",
        },
        {
          id: "g1-1b",
          mine: false,
          sender: "Katherine Vance",
          text: "Anotad el indicativo antes de sacar patrulla.",
          time: "17:55",
        },
        {
          id: "g1-1c",
          mine: false,
          sender: "Katherine Vance",
          text: "Canal 2 libre para tráfico rutinario.",
          time: "17:56",
        },
        {
          id: "g1-2",
          mine: true,
          sender: "Tú",
          text: "Copiado, saliendo del garaje central.",
          time: "17:56",
        },
        // Ráfaga 2: Marcus Reid (3 mensajes seguidos)
        {
          id: "g1-3",
          mine: false,
          sender: "Marcus Reid",
          text: "Tengo informe abierto del caso del puerto.",
          time: "18:01",
        },
        {
          id: "g1-3b",
          mine: false,
          sender: "Marcus Reid",
          text: "Han dejado un furgón sospechoso en el muelle 4.",
          time: "18:02",
        },
        {
          id: "g1-3c",
          mine: false,
          sender: "Marcus Reid",
          text: "Voy a revisar las cámaras de seguridad ahora.",
          time: "18:02",
        },
        // Ráfaga 3: Elena Brooks (3 mensajes seguidos)
        {
          id: "g1-4",
          mine: false,
          sender: "Elena Brooks",
          text: "Patrulla 208 cubriendo Del Perro.",
          time: "18:04",
        },
        {
          id: "g1-4b",
          mine: false,
          sender: "Elena Brooks",
          text: "Todo tranquilo por el paseo marítimo.",
          time: "18:05",
        },
        {
          id: "g1-4c",
          mine: false,
          sender: "Elena Brooks",
          text: "Si necesitáis corte de calle, avisadme.",
          time: "18:05",
        },
        {
          id: "g1-5",
          mine: true,
          sender: "Tú",
          text: "¿Necesitáis apoyo en Rockford Hills?",
          time: "18:07",
        },
        // Ráfaga 4: Katherine Vance (3 mensajes seguidos al final)
        {
          id: "g1-6",
          mine: false,
          sender: "Katherine Vance",
          text: "Unidad 402 en persecución por Vinewood",
          time: "18:10",
        },
        {
          id: "g1-6b",
          mine: false,
          sender: "Katherine Vance",
          text: "Se dirigen hacia Burton a toda velocidad.",
          time: "18:10",
        },
        {
          id: "g1-6c",
          mine: false,
          sender: "Katherine Vance",
          text: "Que se acerque la unidad más cercana.",
          time: "18:11",
        },
      ],
    },
    {
      id: "g2",
      name: "LS Customs · Mecánicos",
      number: "GRUPO-LSC-02",
      saved: true,
      isGroup: true,
      avatarUrl: "images/backgrounds/bg_8.webp",
      lastTs: 1750,
      time: "17:42",
      preview: "Conti: Traed piezas de motor y turbo",
      members: [
        {
          name: "Alessandro Conti",
          number: "555-0148-902",
          role: "Jefe de taller",
          avatarUrl: "https://i.pravatar.cc/80?img=11",
        },
        {
          name: "Bruno Silva",
          number: "555-0149-110",
          role: "Chapa y pintura",
          avatarUrl: "https://i.pravatar.cc/80?img=12",
        },
        {
          name: "Carla Peña",
          number: "555-0149-225",
          role: "Electrónica",
          avatarUrl: "https://i.pravatar.cc/80?img=13",
        },
        {
          name: "Darío Luna",
          number: "555-0149-338",
          role: "Grúa 01",
          avatarUrl: "https://i.pravatar.cc/80?img=14",
        },
        { name: "Enzo Rossi", number: "555-0149-449", role: "Grúa 02" },
        { name: "Fabián Mora", number: "555-0149-560", role: "Aprendiz" },
        { name: "Gala Rivas", number: "555-0149-671", role: "Preparación" },
        { name: "Iván Cruz", number: "555-0149-782", role: "Mecánico" },
      ],
      seedMessages: [
        {
          id: "g2-1",
          mine: false,
          sender: "Darío Luna",
          text: "He recogido un deportivo averiado en Paleto.",
          time: "17:15",
        },
        {
          id: "g2-2",
          mine: false,
          sender: "Carla Peña",
          text: "El banco de potencia ya está calibrado.",
          time: "17:22",
        },
        {
          id: "g2-3",
          mine: true,
          sender: "Tú",
          text: "¿Cuánto tarda la reprogramación de centralita?",
          time: "17:30",
        },
        {
          id: "g2-4",
          mine: false,
          sender: "Bruno Silva",
          text: "Unos veinte minutos si no hay sorpresas.",
          time: "17:36",
        },
        {
          id: "g2-5",
          mine: false,
          sender: "Alessandro Conti",
          text: "Traed piezas de motor y turbo",
          time: "17:42",
        },
      ],
    },
    {
      id: "g3",
      name: "EMS · Guardias Pillbox",
      number: "GRUPO-EMS-03",
      saved: true,
      isGroup: true,
      avatarUrl: "images/backgrounds/bg_12.webp",
      lastTs: 1700,
      time: "16:58",
      preview: "Lucía: Ambulancia 12 de camino a Sandy",
      members: [
        {
          name: "Lucía Navarro",
          number: "555-0177-310",
          role: "Médico jefe",
          avatarUrl: "https://i.pravatar.cc/80?img=16",
        },
        {
          name: "Óscar Ríos",
          number: "555-0178-101",
          role: "Paramédico",
          avatarUrl: "https://i.pravatar.cc/80?img=17",
        },
        {
          name: "Paula Vega",
          number: "555-0178-202",
          role: "Trauma",
          avatarUrl: "https://i.pravatar.cc/80?img=19",
        },
        {
          name: "Rubén Marín",
          number: "555-0178-303",
          role: "Piloto heli",
          avatarUrl: "https://i.pravatar.cc/80?img=20",
        },
        { name: "Sara León", number: "555-0178-404", role: "Enfermera" },
        { name: "Teo Campos", number: "555-0178-505", role: "Paramédico" },
        { name: "Vera Soto", number: "555-0178-606", role: "Urgencias" },
        { name: "Xavi Pardo", number: "555-0178-707", role: "Rescate" },
        { name: "Yolanda Rey", number: "555-0178-808", role: "Cirugía" },
      ],
      seedMessages: [
        {
          id: "g3-1",
          mine: false,
          sender: "Óscar Ríos",
          text: "Reposición de botiquines en bahía 2.",
          time: "16:40",
        },
        {
          id: "g3-2",
          mine: true,
          sender: "Tú",
          text: "Nos acercamos en cinco minutos.",
          time: "16:45",
        },
        {
          id: "g3-3",
          mine: false,
          sender: "Paula Vega",
          text: "Aviso de accidente múltiple en autopista.",
          time: "16:51",
        },
        {
          id: "g3-4",
          mine: false,
          sender: "Lucía Navarro",
          text: "Ambulancia 12 de camino a Sandy",
          time: "16:58",
        },
      ],
    },
    {
      id: "g4",
      name: "Ruta Nocturna · Vespucci",
      number: "GRUPO-RUTA-04",
      saved: true,
      isGroup: true,
      lastTs: 1650,
      time: "15:20",
      preview: "Marco: Punto de encuentro en el muelle",
      members: [
        { name: "Marco Galán", number: "555-0131-111", role: "Organizador" },
        { name: "Nora Méndez", number: "555-0131-222", role: "Fotógrafa" },
        { name: "Pablo Arias", number: "555-0131-333", role: "Piloto" },
        { name: "Rocío Lara", number: "555-0131-444", role: "Piloto" },
        { name: "Sergio Gil", number: "555-0131-555", role: "Apoyo" },
        { name: "Tania Sol", number: "555-0131-666", role: "Copiloto" },
        { name: "Víctor Paz", number: "555-0131-777", role: "Piloto" },
        { name: "Wendy Cruz", number: "555-0131-888", role: "Piloto" },
      ],
      seedMessages: [
        {
          id: "g4-1",
          mine: false,
          sender: "Nora Méndez",
          text: "¿Llevamos cámara para las fotos nocturnas?",
          time: "15:02",
        },
        {
          id: "g4-2",
          mine: true,
          sender: "Tú",
          text: "Sí, la ruta pasa por la costa y mirador.",
          time: "15:09",
        },
        {
          id: "g4-3",
          mine: false,
          sender: "Pablo Arias",
          text: "Depósito lleno por aquí.",
          time: "15:15",
        },
        {
          id: "g4-4",
          mine: false,
          sender: "Marco Galán",
          text: "Punto de encuentro en el muelle",
          time: "15:20",
        },
      ],
    },
    {
      id: "g5",
      name: "Ayuntamiento · Eventos",
      number: "GRUPO-AYTO-05",
      saved: true,
      isGroup: true,
      lastTs: 1600,
      time: "Ayer",
      preview: "Secretaría: Permisos aprobados para el domingo",
      members: [
        { name: "Carmen Díaz", number: "555-0161-100", role: "Coordinadora" },
        { name: "Luis Castro", number: "555-0161-200", role: "Notaría" },
        { name: "Marta Vidal", number: "555-0161-300", role: "Prensa" },
        { name: "Néstor Gil", number: "555-0161-400", role: "Logística" },
        { name: "Olga Bosch", number: "555-0161-500", role: "Registro" },
        { name: "Pedro Cano", number: "555-0161-600", role: "Protocolo" },
        { name: "Quique Sanz", number: "555-0161-700", role: "Seguridad" },
        { name: "Rosa Nieto", number: "555-0161-800", role: "Archivo" },
      ],
      seedMessages: [
        {
          id: "g5-1",
          mine: false,
          sender: "Luis Castro",
          text: "Documentación revisada y sellada.",
          time: "Ayer",
        },
        {
          id: "g5-2",
          mine: true,
          sender: "Tú",
          text: "Gracias Luis, avisa si falta alguna firma.",
          time: "Ayer",
        },
        {
          id: "g5-3",
          mine: false,
          sender: "Carmen Díaz",
          text: "Permisos aprobados para el domingo",
          time: "Ayer",
        },
      ],
    },
    {
      id: "g6",
      name: "Vecinos · Mirror Park",
      number: "GRUPO-MP-06",
      saved: true,
      isGroup: true,
      lastTs: 1550,
      time: "Ayer",
      preview: "Sofía: Han podado los árboles de la plaza",
      members: [
        { name: "Sofía Ruiz", number: "555-0182-101", role: "Vecina" },
        { name: "Mateo Sáez", number: "555-0182-202", role: "Vecino" },
        { name: "Valentina Ibáñez", number: "555-0182-303", role: "Vecina" },
        { name: "Álvaro Díez", number: "555-0182-404", role: "Vecino" },
        { name: "Belén Pastor", number: "555-0182-505", role: "Vecina" },
        { name: "César Molina", number: "555-0182-606", role: "Vecino" },
        { name: "Diana Ferrer", number: "555-0182-707", role: "Vecina" },
        { name: "Emilio Roldán", number: "555-0182-808", role: "Vecino" },
      ],
      seedMessages: [
        {
          id: "g6-1",
          mine: false,
          sender: "Mateo Sáez",
          text: "Por la tarde habrá barbacoa comunitaria.",
          time: "Ayer",
        },
        {
          id: "g6-2",
          mine: true,
          sender: "Tú",
          text: "Me paso un rato al terminar.",
          time: "Ayer",
        },
        {
          id: "g6-3",
          mine: false,
          sender: "Sofía Ruiz",
          text: "Han podado los árboles de la plaza",
          time: "Ayer",
        },
      ],
    },

    // --- 8 CHATS DE CONTACTOS GUARDADOS ---
    {
      id: "ct1",
      name: "Alma",
      number: "555-0192-401",
      saved: true,
      avatarUrl: "https://i.pravatar.cc/80?img=5",
      lastTs: 1500,
      time: "02:37",
      preview: "Pago enviado · $2.500",
      seedMessages: [
        { id: "ct1-1", mine: false, sender: "Alma", text: "¿Dónde estás?", time: "00:43" },
        {
          id: "ct1-2",
          mine: false,
          sender: "Alma",
          text: "Donde tuvimos el accidente nosotros del puente",
          time: "00:44",
        },
        {
          id: "ct1-3",
          mine: true,
          sender: "Tú",
          text: "Mi amor, estoy en el hospital again",
          time: "00:45",
        },
        {
          id: "ct1-6",
          mine: true,
          sender: "Tú",
          type: "location",
          place: "Vespucci Blvd / Prosperity St",
          time: "02:30",
        },
        {
          id: "ct1-7",
          mine: true,
          sender: "Tú",
          type: "payment",
          amount: "$2.500",
          label: "PAGO ENVIADO (DEMO)",
          time: "02:37",
        },
      ],
    },
    {
      id: "ct2",
      name: "Katherine Vance",
      number: "555-0192-402",
      saved: true,
      avatarUrl: "https://i.pravatar.cc/80?img=1",
      lastTs: 1450,
      time: "17:18",
      preview: "¿Pasamos por Legion Square?",
      seedMessages: [],
    },
    {
      id: "ct3",
      name: "Alessandro Conti",
      number: "555-0148-902",
      saved: true,
      avatarUrl: "https://i.pravatar.cc/80?img=11",
      lastTs: 1400,
      time: "16:20",
      preview: "El coche ya está listo en el taller",
      seedMessages: [],
    },
    {
      id: "ct4",
      name: "Lucía Navarro",
      number: "555-0177-310",
      saved: true,
      avatarUrl: "https://i.pravatar.cc/80?img=16",
      lastTs: 1350,
      time: "15:05",
      preview: "Recuerda beber agua y descansar",
      seedMessages: [],
    },
    {
      id: "ct5",
      name: "Marco Galán",
      number: "555-0131-111",
      saved: true,
      lastTs: 1300,
      time: "13:45",
      preview: "Te paso la foto del tramo",
      seedMessages: [],
    },
    {
      id: "ct6",
      name: "Carmen Díaz",
      number: "555-0161-100",
      saved: true,
      avatarUrl: "https://i.pravatar.cc/80?img=23",
      lastTs: 1250,
      time: "12:11",
      preview: "Cita confirmada a las 18:00",
      seedMessages: [],
    },
    {
      id: "ct7",
      name: "Sofía Ruiz",
      number: "555-0182-101",
      saved: true,
      lastTs: 1200,
      time: "11:02",
      preview: "Nos vemos esta tarde en el parque",
      seedMessages: [],
    },
    {
      id: "ct8",
      name: "Bruno Silva",
      number: "555-0149-110",
      saved: true,
      lastTs: 1150,
      time: "Ayer",
      preview: "El mate negro quedó impecable",
      seedMessages: [],
    },

    // --- 4 CHATS DE NÚMEROS SIN GUARDAR ---
    {
      id: "u1",
      name: "555-0144-820",
      number: "555-0144-820",
      saved: false,
      lastTs: 1100,
      time: "16:30",
      preview: "¿Me pasas el número o enviamos por aquí?",
      seedMessages: [],
    },
    {
      id: "u2",
      name: "555-0133-209",
      number: "555-0133-209",
      saved: false,
      lastTs: 1050,
      time: "14:15",
      preview: "¿Tienes la grúa libre por Vespucci?",
      seedMessages: [],
    },
    {
      id: "u3",
      name: "555-0188-512",
      number: "555-0188-512",
      saved: false,
      lastTs: 1000,
      time: "Ayer",
      preview: "Dejé el paquete en recepción",
      seedMessages: [],
    },
    {
      id: "u4",
      name: "555-0195-670",
      number: "555-0195-670",
      saved: false,
      lastTs: 950,
      time: "Ayer",
      preview: "¿Cuánto pides por el vehículo?",
      seedMessages: [],
    },
  ];

  const SAMPLE_LINES = [
    "¿Sigues por la zona ahora mismo?",
    "Vale, dame un segundo que estoy aparcando.",
    "Acabo de pasar por delante y había bastante movimiento.",
    "¿Te viene bien quedarnos ahí o vamos a otro lado?",
    "He dejado el vehículo cerca de la esquina.",
    "Confírmame cuando llegues para no esperarnos.",
    "Menuda tarde llevamos hoy por la ciudad.",
    "Revisa el teléfono luego que te paso un detalle.",
    "Todo en orden por aquí, sin novedad.",
    "Nos vemos en un rato, cuídate.",
    "¿Has probado a pasar por la avenida principal?",
    "Me acaba de saltar un aviso al pasar por allí.",
  ];

  let dpPhoneGalleryRows = [];
  let dpPhoneGalleryLoading = false;

  function isMediaVideoItem(item) {
    const url = String(item?.image_url || item?.url || "")
      .trim()
      .toLowerCase();
    if (typeof item?.isVideo === "boolean") return item.isVideo;
    if (typeof window.isVideoUrl === "function") return window.isVideoUrl(url);
    return /\.(mp4|webm|ogg|mov)(\?|$)/i.test(url);
  }

  async function refreshGalleryFromDb() {
    if (dpPhoneGalleryLoading) return;
    const imei = window.PhoneData?.imei;
    if (!imei || typeof window.nui !== "function") return;
    dpPhoneGalleryLoading = true;
    try {
      const rows = await window.nui("getGalleryPhotos", { imei });
      if (Array.isArray(rows)) {
        dpPhoneGalleryRows = rows;
        window.DPPhoneGalleryDbCache = rows;
        if (msgState.mediaPickerOpen) {
          renderMessagesApp();
        }
      }
    } catch (err) {
      console.error("[Mensajes] Error leyendo dp_phone_gallery:", err);
    } finally {
      dpPhoneGalleryLoading = false;
    }
  }

  function getGalleryMediaForMessages() {
    const source =
      Array.isArray(window.DPPhoneGalleryDbCache) && window.DPPhoneGalleryDbCache.length
        ? window.DPPhoneGalleryDbCache
        : dpPhoneGalleryRows;

    return (Array.isArray(source) ? source : [])
      .map((it, idx) => ({
        id: it?.id ?? `gal-${idx}`,
        url: String(it?.image_url || "").trim(),
        date: it?.date || "",
        video: isMediaVideoItem(it),
      }))
      .filter((it) => Boolean(it.url));
  }

  const MAX_ATTACH_MEDIA = 5;

  function renderMediaPicker() {
    if (!msgState.mediaPickerOpen) return "";
    const items = getGalleryMediaForMessages();
    const selList = Array.isArray(msgState.selectedMedia) ? msgState.selectedMedia : [];

    return `
      <div class="m2-media-sheet" role="dialog" aria-label="Fotos y vídeos de galería">
        <div class="m2-media-sheet-head">
          <span>ADJUNTAR MULTIMEDIA · ${selList.length}/${MAX_ATTACH_MEDIA} SELECCIONADOS</span>
          <div class="m2-media-head-actions">
            ${
              selList.length
                ? `<button type="button" class="m2-media-clear-sel" id="m2-clear-selected-media">Limpiar</button>`
                : ""
            }
            <button type="button" class="m2-icon-sq" id="m2-close-media-picker" title="Cerrar">
              ${icon("x", "ui-icon")}
            </button>
          </div>
        </div>

        <div class="m2-media-grid">
          ${
            items.length
              ? items
                  .map((m) => {
                    const idx = selList.findIndex((s) => s.url === m.url);
                    const isPicked = idx !== -1;
                    return `
                <button
                  type="button"
                  class="m2-media-thumb ${m.video ? "is-video" : ""} ${isPicked ? "is-selected" : ""}"
                  data-m2-toggle-media-url="${esc(m.url)}"
                  data-m2-toggle-media-video="${m.video ? "1" : "0"}"
                  title="${isPicked ? "Quitar selección" : "Seleccionar"} (${esc(m.date)})"
                >
                  ${
                    m.video
                      ? `<video src="${esc(m.url)}" preload="metadata" muted playsinline></video>
                         <span class="m2-media-vid-badge">${icon("player-play", "ui-icon")}<span>VÍDEO</span></span>`
                      : `<img src="${esc(m.url)}" alt="Galería" loading="lazy" referrerpolicy="no-referrer" />`
                  }
                  ${isPicked ? `<span class="m2-media-pick-num">${idx + 1}</span>` : ""}
                </button>
              `;
                  })
                  .join("")
              : `<div class="m2-media-empty">No hay fotos ni vídeos en Galería.</div>`
          }
        </div>
      </div>
    `;
  }

  const DAY_MS = 24 * 60 * 60 * 1000;

  function formatDayKey(dateObj) {
    const d = String(dateObj.getDate()).padStart(2, "0");
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const y = dateObj.getFullYear();
    return `${d}/${m}/${y}`;
  }

  function formatMessageDayLabel(msg) {
    const now = new Date();
    const todayKey = formatDayKey(now);
    const yesterday = new Date(now.getTime() - DAY_MS);
    const yesterdayKey = formatDayKey(yesterday);

    let msgDate = null;
    if (typeof msg.timestamp === "number") {
      msgDate = new Date(msg.timestamp);
    } else if (msg.date) {
      msgDate = new Date(msg.date);
    }

    if (!msgDate || Number.isNaN(msgDate.getTime())) {
      return todayKey;
    }

    const msgKey = formatDayKey(msgDate);
    if (msgKey === todayKey) return "Hoy";
    if (msgKey === yesterdayKey) return "Ayer";
    return msgKey;
  }

  function buildRandomHistory(chat) {
    const totalCount = 50 + Math.floor(Math.random() * 11); // Entre 50 y 60 mensajes
    const pool =
      Array.isArray(chat.members) && chat.members.length
        ? chat.members.map((m) => m.name)
        : [chat.name];
    const generated = [];
    const nowMs = Date.now();
    // Reparte los mensajes a lo largo de varios días hacia atrás (hasta ~10 días)
    const spanMs = 10 * DAY_MS;

    for (let i = 0; i < totalCount; i++) {
      const ratio = totalCount > 1 ? i / (totalCount - 1) : 1;
      const ts = nowMs - spanMs + Math.floor(ratio * spanMs);
      const dt = new Date(ts);
      const mine = Math.random() < 0.45;
      const sender = mine ? "Tú" : pool[i % pool.length];
      const text = SAMPLE_LINES[(i * 7 + chat.name.length) % SAMPLE_LINES.length];
      const hour = String(dt.getHours()).padStart(2, "0");
      const min = String(dt.getMinutes()).padStart(2, "0");

      const statuses = ["sending", "failed", "sent", "delivered", "read"];
      const status = mine ? statuses[i % statuses.length] : undefined;

      generated.push({
        id: `${chat.id}-gen-${i}`,
        mine,
        sender,
        text,
        status,
        timestamp: ts,
        time: `${hour}:${min}`,
      });
    }

    const seeded = (chat.seedMessages || []).map((m, idx) => ({
      timestamp: m.timestamp || nowMs - (chat.seedMessages.length - idx) * 60000,
      ...m,
    }));

    return [...generated, ...seeded];
  }

  const CHATS = RAW_CHATS.map((c) => ({
    ...c,
    messages: buildRandomHistory(c),
  }));

  const myProfile = {
    name: "Mi Perfil",
    number: "555-0100-777",
    avatarUrl: "",
  };

  const msgState = {
    activeChatId: "c1",
    search: "",
    draft: "",
    replyTo: null,
    plusMenuOpen: false,
    mediaPickerOpen: false,
    selectedMedia: [], // Máximo 5 elementos: { url, video }
    subPicker: null, // null | "bank" | "account" | "docs" | "emoji"
    emojiTab: "emoji",
    recentEmojis: null,
    msgContext: null, // { msgId, x, y } para mensajes propios (mine)
    editingMsgId: null,
    editingProfile: false,
    liveTracking: false,
    liveTick: 1,
    resetListScroll: false,
    keepDraftFocus: false,
    notice: "",
  };

  let nextTs = 5000;

  function touchChat(chat, previewText, timeStr = "Ahora") {
    nextTs += 1;
    chat.lastTs = nextTs;
    chat.time = timeStr;
    if (previewText) chat.preview = previewText;
  }

  let liveSimTimer = null;

  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  const icon = (name, cls = "ui-icon") =>
    typeof window.iconifySvg === "function" ? window.iconifySvg(name, cls) : "";

  function loadRecentEmojis() {
    if (Array.isArray(msgState.recentEmojis)) return msgState.recentEmojis;

    try {
      const stored = window.localStorage.getItem(RECENT_EMOJIS_STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(parsed)) {
        throw new TypeError("El historial de emojis recientes no es una lista.");
      }
      msgState.recentEmojis = [
        ...new Set(parsed.filter((emoji) => typeof emoji === "string" && emoji.length > 0)),
      ].slice(0, MAX_RECENT_EMOJIS);
    } catch (error) {
      console.warn("[DP-Phone] No se pudieron cargar los emojis recientes.", error);
      msgState.recentEmojis = [];
    }

    return msgState.recentEmojis;
  }

  function rememberRecentEmoji(emoji) {
    const recentEmojis = [
      emoji,
      ...loadRecentEmojis().filter((recentEmoji) => recentEmoji !== emoji),
    ].slice(0, MAX_RECENT_EMOJIS);
    msgState.recentEmojis = recentEmojis;

    try {
      window.localStorage.setItem(RECENT_EMOJIS_STORAGE_KEY, JSON.stringify(recentEmojis));
    } catch (error) {
      console.warn("[DP-Phone] No se pudieron guardar los emojis recientes.", error);
    }

    return recentEmojis;
  }

  function renderRecentEmojiButtons(recentEmojis) {
    return recentEmojis
      .map(
        (emoji, index) => `
          <button
            type="button"
            class="m2-picker-item m2-emoji-recent"
            data-m2-recent-emoji="${esc(emoji)}"
            title="Insertar emoji reciente"
            aria-label="Emoji reciente ${index + 1}">${esc(emoji)}</button>
        `,
      )
      .join("");
  }

  function updateRecentEmojiButtons(container, recentEmojis) {
    if (!container) return;
    const recentList = container.querySelector("[data-m2-recent-list]");
    if (!recentList) return;

    recentList.innerHTML = renderRecentEmojiButtons(recentEmojis);
    recentList.hidden = recentEmojis.length === 0;
  }

  function insertDraftText(text) {
    const input = document.getElementById("m2-draft-inp");
    const draft = msgState.draft || "";
    const start = input ? input.selectionStart : draft.length;
    const end = input ? input.selectionEnd : start;
    const nextDraft = `${draft.slice(0, start)}${text}${draft.slice(end)}`;

    msgState.draft = nextDraft;
    if (!input) return;

    input.value = nextDraft;
    input.focus();
    input.setSelectionRange(start + text.length, start + text.length);
  }

  function showSection() {
    if (typeof window.hideOverlayApps === "function") window.hideOverlayApps();
    const dScreen = document.getElementById("desktop-screen");
    const dStatus = document.getElementById("desktop-statusbar");
    const hBtn = document.getElementById("home-button");
    const appHost = document.querySelector(".application");
    if (dScreen) dScreen.hidden = true;
    if (dStatus) dStatus.hidden = false;
    if (hBtn) hBtn.hidden = false;
    if (appHost) appHost.hidden = false;

    const sec = document.getElementById("messages-app");
    if (sec) sec.hidden = false;
    if (typeof state !== "undefined") {
      state.appOpen = true;
      state.screen = APP_ID;
    }
    if (typeof saveUiState === "function") saveUiState();
    scrollMessagesToBottom();
  }

  function touchChat(chat, previewText, timeStr = "Ahora") {
    chat.lastTs = ++nextTs;
    chat.time = timeStr;
    if (previewText) chat.preview = previewText;
  }

  function startLiveLocationSim(chat) {
    msgState.liveTracking = true;
    msgState.liveTick += 1;
    const spots = [
      "Legion Square · Punto A (en movimiento)",
      "Alta St / Power St · Punto B (actualizado)",
      "Pillbox Hill · Punto C (en vivo)",
    ];
    const place = spots[msgState.liveTick % spots.length];
    chat.messages.push({
      id: `m-${Date.now()}`,
      mine: true,
      sender: "Tú",
      type: "live-location",
      place,
      time: "Ahora",
    });
    touchChat(chat, "Ubicación en vivo activa");
    msgState.notice = `Ubicación en vivo: ${place} (el punto se actualiza al moverte)`;

    if (!liveSimTimer) {
      liveSimTimer = setInterval(() => {
        if (!msgState.liveTracking) {
          clearInterval(liveSimTimer);
          liveSimTimer = null;
        } else {
          msgState.liveTick += 1;
        }
      }, 6000);
    }
  }

  const GROUP_MEMBER_COLORS = [
    "#6be585",
    "#60a5fa",
    "#f59e0b",
    "#f472b6",
    "#a78bfa",
    "#34d399",
    "#fb7185",
    "#38bdf8",
    "#facc15",
    "#c084fc",
    "#4ade80",
    "#fb923c",
    "#2dd4bf",
    "#e879f9",
  ];

  // Mapa por grupo: groupId -> { [memberKey]: { color, secondaryColor } }
  const groupMemberColorRegistry = new Map();

  function getGroupMemberPalette(chat, memberName, memberNumber = "") {
    const groupKey = chat?.id || "default-group";
    if (!groupMemberColorRegistry.has(groupKey)) {
      groupMemberColorRegistry.set(groupKey, new Map());
    }
    const mapForGroup = groupMemberColorRegistry.get(groupKey);
    const lookupKey = `${memberName || ""}||${memberNumber || ""}`;

    if (mapForGroup.has(lookupKey)) {
      return mapForGroup.get(lookupKey);
    }

    const usedColors = new Set(Array.from(mapForGroup.values()).map((entry) => entry.color));
    const availableColor =
      GROUP_MEMBER_COLORS.find((c) => !usedColors.has(c)) ||
      GROUP_MEMBER_COLORS[mapForGroup.size % GROUP_MEMBER_COLORS.length];

    // Segundo color distinto para el número cuando no está guardado en contactos
    const idx = GROUP_MEMBER_COLORS.indexOf(availableColor);
    const secondaryColor =
      GROUP_MEMBER_COLORS[(idx + 5) % GROUP_MEMBER_COLORS.length] || "#9ca3af";

    const assigned = { color: availableColor, secondaryColor };
    mapForGroup.set(lookupKey, assigned);
    return assigned;
  }

  function getInitials(fullName) {
    const parts = String(fullName || "U")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (parts[0] || "U").slice(0, 2).toUpperCase();
  }

  function renderChatListAvatar(chat) {
    const initials = esc(getInitials(chat?.name || "#"));
    const hasPhoto = Boolean(chat?.avatarUrl);
    if (hasPhoto) {
      return `
        <div class="m2-avatar m2-avatar-lg">
          <img src="${esc(chat.avatarUrl)}" alt="${esc(chat.name)}" onerror="this.parentElement.textContent='${initials}'" />
        </div>
      `;
    }
    return `
      <div class="m2-avatar m2-avatar-lg is-initials">${initials}</div>
    `;
  }

  function resolveGroupMemberInfo(chat, senderName) {
    const members = Array.isArray(chat?.members) ? chat.members : [];
    const foundMember = members.find((m) => m.name === senderName);
    const profileName = foundMember?.name || senderName || "Usuario";
    const contactNumber = foundMember?.number || "555-0100-000";
    const isSavedContact =
      typeof foundMember?.savedInContacts === "boolean"
        ? foundMember.savedInContacts
        : members.findIndex((m) => m.name === senderName) >= 0 &&
          members.findIndex((m) => m.name === senderName) < 4;

    const palette = getGroupMemberPalette(chat, profileName, contactNumber);
    // Foto de perfil de ejemplo si está agregado (o la que venga de DB en foundMember.avatarUrl)
    const avatarUrl = isSavedContact
      ? foundMember?.avatarUrl ||
        `https://i.pravatar.cc/80?u=${encodeURIComponent(contactNumber)}`
      : "";

    return {
      profileName,
      contactNumber,
      isSavedContact,
      avatarUrl,
      initials: getInitials(profileName),
      color: palette.color,
    };
  }

  function renderDeliveryStatusIcon(msg) {
    if (!msg?.mine) return "";
    const status = msg.status || "read";

    if (status === "sending") {
      return `<span class="m2-msg-status is-sending" title="Enviando">${icon("clock", "ui-icon")}</span>`;
    }
    if (status === "failed") {
      return `<span class="m2-msg-status is-failed" title="No se pudo enviar">${icon("x", "ui-icon")}</span>`;
    }
    if (status === "sent") {
      return `<span class="m2-msg-status is-sent" title="Enviado">${icon("check", "ui-icon")}</span>`;
    }
    if (status === "delivered") {
      return `<span class="m2-msg-status is-delivered" title="Recibido (no leído)">${icon("checks", "ui-icon")}</span>`;
    }
    return `<span class="m2-msg-status is-read" title="Leído">${icon("checks", "ui-icon")}</span>`;
  }

  const GROUP_BURST_MAX_MINUTES = 5;

  function parseMsgMinutes(msg) {
    if (typeof msg?.timestamp === "number" && !Number.isNaN(msg.timestamp)) {
      return Math.floor(msg.timestamp / 60000);
    }
    if (typeof msg?.time === "string") {
      const m = msg.time.match(/^(\d{1,2}):(\d{2})$/);
      if (m) return Number(m[1]) * 60 + Number(m[2]);
    }
    return null;
  }

  function isWithinBurstWindow(prevMsg, currMsg, currDayLabel) {
    if (!prevMsg || !currMsg) return false;
    const prevDay = formatMessageDayLabel(prevMsg);
    if (prevDay !== currDayLabel) return false;

    if (prevMsg.time === "Ahora" && currMsg.time === "Ahora") return true;

    const prevMin = parseMsgMinutes(prevMsg);
    const currMin = parseMsgMinutes(currMsg);
    if (prevMin !== null && currMin !== null) {
      return Math.abs(currMin - prevMin) <= GROUP_BURST_MAX_MINUTES;
    }
    return prevMsg.time === currMsg.time;
  }

  function isGroupBurstContinuation(prevMsg, currMsg, currDayLabel) {
    if (!prevMsg || !currMsg) return false;
    if (prevMsg.mine || currMsg.mine) return false;
    if (!prevMsg.sender || prevMsg.sender !== currMsg.sender) return false;
    return isWithinBurstWindow(prevMsg, currMsg, currDayLabel);
  }

  function isDirectBurstContinuation(prevMsg, currMsg, currDayLabel) {
    if (!prevMsg || !currMsg) return false;
    if (Boolean(prevMsg.mine) !== Boolean(currMsg.mine)) return false;
    return isWithinBurstWindow(prevMsg, currMsg, currDayLabel);
  }

  function renderBubble(m, chat, isContinued = false, isDirectContinued = false) {
    let inner = "";
    if (m.type === "live-location") {
      inner = `
        <div class="m2-loc-box is-live">
          <div class="m2-loc-map-mock">
            ${icon("radar-2", "ui-icon")}
            <span>UBICACIÓN EN VIVO · PUNTO ACTUALIZADO</span>
          </div>
          <div class="m2-loc-meta">
            <strong>LOCALIZACIÓN EN TIEMPO REAL</strong>
            <span>${esc(m.place || "En movimiento")}</span>
          </div>
        </div>
      `;
    } else if (m.type === "location") {
      const placeLabel = m.place || "Vespucci Blvd / Prosperity St";
      const zoneLabel = m.zone || "Vespucci · Los Santos";
      inner = `
        <div class="m2-loc-box">
          <div class="m2-loc-inner-card">
            <div class="m2-loc-top-strip">
              <span class="m2-loc-pin-circle">${icon("map-pin", "ui-icon")}</span>
              <div class="m2-loc-top-titles">
                <span class="m2-loc-kicker">UBICACIÓN COMPARTIDA</span>
                <small class="m2-loc-zone">${esc(zoneLabel)}</small>
              </div>
            </div>

            <div class="m2-loc-place-panel">
              <strong>${esc(placeLabel)}</strong>
              <span>Marcador listo para ruta en el mapa</span>
            </div>

            <button
              type="button"
              class="m2-loc-route-btn"
              data-m2-set-gps="1"
              data-m2-gps-place="${esc(placeLabel)}"
              data-m2-gps-x="${esc(m.x ?? 195.5)}"
              data-m2-gps-y="${esc(m.y ?? -933.7)}"
            >
              ${icon("map-2", "ui-icon")}<span>Poner rumbo</span>
            </button>
          </div>
        </div>
      `;
    } else if (m.type === "payment") {
      inner = `
        <div class="m2-pay-card">
          <span class="m2-kicker">${esc(m.label || "PAGO ENVIADO")}</span>
          <strong>${esc(m.amount || "$0")}</strong>
        </div>
      `;
    } else if (m.type === "payment-request") {
      inner = `
        <div class="m2-pay-card">
          <span class="m2-kicker">${esc(m.label || "SOLICITADO")}</span>
          <strong>${esc(m.amount || "$0")}</strong>
          <button type="button" class="m2-pay-cta" data-m2-demo="Pagar solicitud de ${esc(m.amount)} (demo)">Pagar</button>
        </div>
      `;
    } else if (Array.isArray(m.mediaItems) && m.mediaItems.length) {
      const countCls = `count-${Math.min(5, Math.max(1, m.mediaItems.length))}`;
      const mediaCells = m.mediaItems
        .slice(0, MAX_ATTACH_MEDIA)
        .map((item) =>
          item.video
            ? `<div class="m2-media-bundle-cell is-video">
                 <video src="${esc(item.url || "")}" controls preload="metadata" playsinline></video>
               </div>`
            : `<div class="m2-media-bundle-cell">
                 <img src="${esc(item.url || "")}" alt="Foto enviada" loading="lazy" referrerpolicy="no-referrer" />
               </div>`,
        )
        .join("");

      const hasCaption = Boolean(m.text && String(m.text).trim().length > 0);
      inner = `
        <div class="m2-media-bundle-grid ${countCls}">
          ${mediaCells}
        </div>
        ${m.quote ? `<div class="m2-quote-line"><small>${esc(m.quote)}</small></div>` : ""}
        ${
          hasCaption
            ? `<p class="m2-msg-flow m2-bundle-caption">
                 <span>${esc(m.text)}</span>
                 <span class="m2-msg-meta-inline">
                   <time class="m2-inline-time">${esc(m.time)}</time>
                   ${renderDeliveryStatusIcon(m)}
                 </span>
               </p>`
            : ""
        }
      `;
    } else if (m.type === "video") {
      inner = `
        <div class="m2-media-msg-box">
          <video src="${esc(m.mediaUrl || "")}" controls preload="metadata" playsinline></video>
        </div>
      `;
    } else if (m.type === "image") {
      inner = `
        <div class="m2-media-msg-box">
          <img src="${esc(m.mediaUrl || "")}" alt="Foto enviada" loading="lazy" referrerpolicy="no-referrer" />
        </div>
      `;
    } else {
      inner = `
        ${m.quote ? `<div class="m2-quote-line"><small>${esc(m.quote)}</small></div>` : ""}
        <p class="m2-msg-flow">
          <span>${esc(m.text)}</span>
          <span class="m2-msg-meta-inline">
            <time class="m2-inline-time">${esc(m.time)}</time>
            ${renderDeliveryStatusIcon(m)}
          </span>
        </p>
      `;
    }

    const flags = [
      m.pinned ? "Fijado" : "",
      m.starred ? "Destacado" : "",
      m.edited ? "Editado" : "",
      m.reaction ? m.reaction : "",
    ]
      .filter(Boolean)
      .join(" · ");

    const hasBundleCaption =
      Array.isArray(m.mediaItems) &&
      m.mediaItems.length > 0 &&
      Boolean(m.text && String(m.text).trim().length > 0);
    const isTextBubble = !m.type || m.type === "text" || hasBundleCaption;

    let senderHeaderHtml = "";
    let groupAvatarHtml = "";
    const isGroupOther = Boolean(chat?.isGroup && !m.mine && m.sender);

    if (isGroupOther && !isContinued) {
      const info = resolveGroupMemberInfo(chat, m.sender);
      groupAvatarHtml =
        info.isSavedContact && info.avatarUrl
          ? `<div class="m2-msg-member-avatar"><img src="${esc(info.avatarUrl)}" alt="${esc(info.profileName)}" onerror="this.parentElement.textContent='${esc(info.initials)}'" /></div>`
          : `<div class="m2-msg-member-avatar is-initials" style="--member-color:${esc(info.color)}">${esc(info.initials)}</div>`;

      if (info.isSavedContact) {
        senderHeaderHtml = `
          <div class="m2-group-sender-row">
            <span class="m2-sender" style="--sender-color:${esc(info.color)}">${esc(info.profileName)}</span>
          </div>
        `;
      } else {
        senderHeaderHtml = `
          <div class="m2-group-sender-row">
            <span class="m2-sender" style="--sender-color:${esc(info.color)}">~ ${esc(info.profileName)}</span>
            <span class="m2-sender-num">${esc(info.contactNumber)}</span>
          </div>
        `;
      }
    } else if (isGroupOther && isContinued) {
      // Espaciador invisible del mismo ancho del avatar (28px + 8px gap) para alinear el bocadillo
      groupAvatarHtml = `<div class="m2-msg-member-spacer" aria-hidden="true"></div>`;
    }

    const isSameAuthorBurst = isContinued || isDirectContinued;
    const burstCls = isSameAuthorBurst ? " is-burst-next" : "";

    const bubbleHtml = `
      <div class="m2-bubble ${m.mine ? "mine" : "theirs"}${!isGroupOther ? burstCls : ""}" data-msg-id="${esc(m.id)}" data-msg-mine="${m.mine ? "1" : "0"}">
        ${senderHeaderHtml}
        ${inner}
        ${flags ? `<span class="m2-msg-flags">${esc(flags)}</span>` : ""}
        ${
          isTextBubble
            ? ""
            : `<div class="m2-bubble-foot"><time>${esc(m.time)}</time>${renderDeliveryStatusIcon(m)}</div>`
        }
      </div>
    `;

    if (isGroupOther) {
      return `
        <div class="m2-group-msg-row${burstCls}">
          ${groupAvatarHtml}
          ${bubbleHtml}
        </div>
      `;
    }

    return bubbleHtml;
  }

  function renderPlusContextMenu() {
    if (!msgState.plusMenuOpen) return "";
    return `
      <div class="m2-context-menu" role="menu" aria-label="Opciones">
        <div class="m2-ctx-list">
          ${PLUS_MENU_ITEMS.map(
            (it) => `
            <button type="button" class="m2-ctx-item" role="menuitem" data-m2-ctx="${esc(it.id)}">
              <span class="m2-ctx-icon">${icon(it.icon, "ui-icon")}</span>
              <span class="m2-ctx-copy">
                <strong>${esc(it.label)}</strong>
                <small>${esc(it.sub)}</small>
              </span>
            </button>
          `,
          ).join("")}
        </div>
      </div>
    `;
  }

  function renderSubPicker() {
    if (!msgState.subPicker) return "";

    if (msgState.subPicker === "emoji") {
      const recentEmojis = loadRecentEmojis();
      const renderItemGroup = (groups, attribute) =>
        groups
          .map(
            (group) => `
              <section class="m2-picker-group">
                <h3>${esc(group.label)}</h3>
                <div class="m2-picker-grid">
                  ${group.items
                    .map(
                      (item) => `
                        <button type="button" class="m2-picker-item" ${attribute}="${esc(item)}" title="${esc(item)}">
                          ${esc(item)}
                        </button>
                      `,
                    )
                    .join("")}
                </div>
              </section>
            `,
          )
          .join("");

      return `
        <div class="m2-sub-sheet m2-emoji-sheet" data-m2-emoji-picker>
          <div class="m2-picker-tabs" role="tablist" aria-label="Tipo de contenido">
            <button
              type="button"
              class="m2-picker-tab ${msgState.emojiTab === "emoji" ? "active" : ""}"
              role="tab"
              aria-selected="${msgState.emojiTab === "emoji"}"
              data-m2-picker-tab="emoji">${icon("mood-smile", "ui-icon")}<span>Emojis</span></button>
            <button
              type="button"
              class="m2-picker-tab ${msgState.emojiTab === "ascii" ? "active" : ""}"
              role="tab"
              aria-selected="${msgState.emojiTab === "ascii"}"
              data-m2-picker-tab="ascii">${icon("hash", "ui-icon")}<span>ASCII</span></button>
            <button
              type="button"
              class="m2-picker-tab ${msgState.emojiTab === "symbols" ? "active" : ""}"
              role="tab"
              aria-selected="${msgState.emojiTab === "symbols"}"
              data-m2-picker-tab="symbols">${icon("sparkles", "ui-icon")}<span>Símbolos</span></button>
          </div>
          <div class="m2-picker-panel m2-emoji-panel" role="tabpanel" data-m2-picker-panel="emoji" ${msgState.emojiTab === "emoji" ? "" : "hidden"}>
            <emoji-picker
              class="dark m2-native-emoji-picker"
              data-source="apps/mensajes/vendor/emoji-picker-element/emoji-data-es.json"
              locale="es"
              aria-label="Selector de emojis"></emoji-picker>
            <div
              class="m2-emoji-recents"
              data-m2-recent-list
              role="group"
              aria-label="Emojis recientes"
              ${recentEmojis.length ? "" : "hidden"}>${renderRecentEmojiButtons(recentEmojis)}</div>
          </div>
          <div class="m2-picker-panel m2-picker-content" role="tabpanel" data-m2-picker-panel="ascii" ${msgState.emojiTab === "ascii" ? "" : "hidden"}>
            ${renderItemGroup(EMOTICON_GROUPS, "data-m2-picker-insert")}
          </div>
          <div class="m2-picker-panel m2-picker-content" role="tabpanel" data-m2-picker-panel="symbols" ${msgState.emojiTab === "symbols" ? "" : "hidden"}>
            ${renderItemGroup(SYMBOL_GROUPS, "data-m2-picker-insert")}
          </div>
        </div>
      `;
    }

    if (msgState.subPicker === "bank") {
      return `
        <div class="m2-sub-sheet">
          <div class="m2-sub-actions">
            <button type="button" class="m2-btn-chip light" data-m2-send-pay="$500" data-m2-pay-kind="PAGO ENVIADO (DEMO)">
              ${icon("send", "ui-icon")}<span>Pagar $500</span>
            </button>
            <button type="button" class="m2-btn-chip light" data-m2-send-pay="$1.200" data-m2-pay-kind="PAGO ENVIADO (DEMO)">
              ${icon("send", "ui-icon")}<span>Pagar $1.200</span>
            </button>
            <button type="button" class="m2-btn-chip" data-m2-send-pay="$350" data-m2-pay-kind="SOLICITADO (DEMO)">
              ${icon("coins", "ui-icon")}<span>Pedir $350</span>
            </button>
          </div>
        </div>
      `;
    }

    if (msgState.subPicker === "account") {
      return `
        <div class="m2-sub-sheet">
          <div class="m2-sub-stack">
            ${BANK_ACCOUNTS_DEMO.map(
              (acc) => `
              <button type="button" class="m2-sub-row-btn" data-m2-insert-text="Cuenta (${acc.alias}): ${acc.iban}">
                <strong>${esc(acc.alias)}</strong>
                <span>${esc(acc.iban)}</span>
              </button>
            `,
            ).join("")}
          </div>
        </div>
      `;
    }

    if (msgState.subPicker === "docs") {
      return `
        <div class="m2-sub-sheet">
          <div class="m2-sub-stack">
            ${MY_DOCS_DEMO.map(
              (d) => `
              <button type="button" class="m2-sub-row-btn" data-m2-insert-text="[${d.type}] ${d.title}">
                <strong>${esc(d.type)}</strong>
                <span>${esc(d.title)}</span>
              </button>
            `,
            ).join("")}
          </div>
        </div>
      `;
    }

    return "";
  }

  function renderOwnMessageContextMenu(chat) {
    if (!msgState.msgContext) return "";
    const targetMsg = chat.messages.find((x) => x.id === msgState.msgContext.msgId && x.mine);
    if (!targetMsg) return "";

    const actions = [
      { id: "info", label: "Info. del mensaje", icon: "info-circle" },
      { id: "reply", label: "Responder", icon: "corner-down-right" },
      { id: "copy", label: "Copiar", icon: "copy" },
      { id: "react", label: "Reaccionar", icon: "mood-smile" },
      { id: "forward", label: "Reenviar", icon: "share-forward" },
      { id: "pin", label: targetMsg.pinned ? "Desfijar" : "Fijar", icon: "pin" },
      {
        id: "star",
        label: targetMsg.starred ? "Quitar destacado" : "Destacar",
        icon: "sparkles",
      },
      { id: "edit", label: "Editar", icon: "edit" },
      { id: "delete", label: "Eliminar", icon: "trash", danger: true },
    ];

    return `
      <div class="m2-wa-menu" style="--menu-left:${Math.max(10, msgState.msgContext.x)}px;--menu-top:${Math.max(54, msgState.msgContext.y)}px" role="menu">
        ${actions
          .map(
            (a) => `
          <button type="button" class="m2-wa-item ${a.danger ? "is-danger" : ""}" data-wa-act="${esc(a.id)}" data-wa-msg="${esc(targetMsg.id)}">
            ${icon(a.icon, "ui-icon")}
            <span>${esc(a.label)}</span>
          </button>
        `,
          )
          .join("")}
      </div>
    `;
  }

  function renderLeftProfileDock() {
    const initial = esc((myProfile.name[0] || "M").toUpperCase());
    return `
      <div class="m2-my-profile-dock">
        <div class="m2-my-profile-summary">
          <div class="m2-avatar">
            ${
              myProfile.avatarUrl
                ? `<img src="${esc(myProfile.avatarUrl)}" alt="Avatar" />`
                : initial
            }
          </div>
          <div class="m2-my-profile-meta">
            <strong>${esc(myProfile.name)}</strong>
            <small>${esc(myProfile.number)}</small>
          </div>
          <button type="button" class="m2-btn-chip m2-profile-edit-btn" id="m2-toggle-my-profile">
            ${icon("edit", "ui-icon")}<span>Editar</span>
          </button>
        </div>
      </div>
    `;
  }

  function scrollMessagesToBottom() {
    requestAnimationFrame(() => {
      const box = document.getElementById("m2-messages-scroll");
      if (box) {
        box.scrollTop = box.scrollHeight;
      }
    });
  }

  function renderMessagesApp() {
    const sec = document.getElementById("messages-app");
    if (!sec) return;

    const shouldResetList = Boolean(msgState.resetListScroll);
    const prevListScrollTop = shouldResetList
      ? 0
      : (sec.querySelector(".m2-conv-stack")?.scrollTop ?? 0);
    msgState.resetListScroll = false;
    const q = msgState.search.trim().toLowerCase();
    const sortedChats = CHATS.slice()
      .sort((a, b) => Number(b.lastTs ?? 0) - Number(a.lastTs ?? 0))
      .filter(
        (c) => !q || c.name.toLowerCase().includes(q) || c.number.toLowerCase().includes(q),
      );

    const activeChat =
      CHATS.find((c) => c.id === msgState.activeChatId) || sortedChats[0] || CHATS[0];

    sec.innerHTML = `
      <header class="m2-header">
        <div class="m2-brand">
          <div class="m2-brand-icon">${icon("message-circle", "ui-icon")}</div>
          <div>
            <span class="m2-kicker">IFRUIT OS · MENSAJERÍA</span>
            <div class="m2-title-line">
              <h2>Mensajes</h2>
              <span class="m2-badge">MAQUETA</span>
            </div>
          </div>
        </div>
      </header>

      ${
        msgState.notice
          ? `
        <div class="m2-notice">
          <span>${esc(msgState.notice)}</span>
          <button type="button" id="m2-clear-notice">Ocultar</button>
        </div>
      `
          : ""
      }

      <div class="m2-workspace">
        <aside class="m2-list-col">
          <div class="m2-left-top-row">
            <div class="m2-search">
              ${icon("search", "ui-icon")}
              <input type="text" id="m2-search-inp" value="${esc(msgState.search)}" placeholder="Buscar chat o número..." autocomplete="off" />
            </div>
            <button type="button" class="m2-btn-chip light" data-m2-demo="Nuevo mensaje a contacto nuevo o número desconocido (demo)" title="Nuevo mensaje">
              ${icon("plus", "ui-icon")}<span>Nuevo</span>
            </button>
          </div>

          <div class="m2-conv-stack">
            ${sortedChats
              .map(
                (c) => `
              <div class="m2-conv-card ${c.id === activeChat.id ? "is-active" : ""}" data-m2-pick="${esc(c.id)}">
                ${renderChatListAvatar(c)}
                <div class="m2-conv-text">
                  <strong>${esc(c.name)}</strong>
                  <div class="m2-conv-subline">
                    <span class="m2-conv-last">${esc(c.preview)}</span>
                    <span class="m2-conv-sep">|</span>
                    <time class="m2-conv-when">${esc(c.time)}</time>
                  </div>
                </div>
                <div class="m2-conv-row-actions">
                  <button type="button" class="m2-icon-sq" data-link-call-num="${esc(c.number)}" data-link-call-name="${esc(c.name)}" title="Llamar a ${esc(c.name)}">
                    ${icon("phone", "ui-icon")}
                  </button>
                  <button type="button" class="m2-icon-sq" data-link-call-num="${esc(c.number)}" data-link-call-name="${esc(c.name)}" data-link-video="1" title="Videollamada a ${esc(c.name)}">
                    ${icon("camera", "ui-icon")}
                  </button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>

          ${renderLeftProfileDock()}
        </aside>

        <section class="m2-thread-col">
          <div class="m2-peer-bar">
            <div class="m2-peer-left-group">
              <div class="m2-avatar">${esc((activeChat.name[0] || "#").toUpperCase())}</div>
              <div class="m2-peer-names">
                <strong>${esc(activeChat.name)}</strong>
                <small>${esc(activeChat.number)}</small>
              </div>
            </div>
            <button type="button" class="m2-btn-chip m2-peer-edit-right" data-link-contact-num="${esc(activeChat.number)}" data-link-contact-name="${esc(activeChat.name)}" title="Editar perfil">
              ${icon("edit", "ui-icon")}<span>Editar</span>
            </button>
          </div>

          <div class="m2-messages-scroll" id="m2-messages-scroll">
            ${(() => {
              let lastDayLabel = "";
              let prevMsg = null;
              return activeChat.messages
                .map((msg) => {
                  const dayLabel = formatMessageDayLabel(msg);
                  const sepHtml =
                    dayLabel !== lastDayLabel
                      ? `<div class="m2-date-chip"><span>${esc(dayLabel)}</span></div>`
                      : "";
                  const isContinued = activeChat.isGroup
                    ? isGroupBurstContinuation(prevMsg, msg, dayLabel)
                    : false;
                  const isDirectContinued =
                    !activeChat.isGroup || msg.mine
                      ? isDirectBurstContinuation(prevMsg, msg, dayLabel)
                      : false;
                  lastDayLabel = dayLabel;
                  prevMsg = msg;
                  return (
                    sepHtml + renderBubble(msg, activeChat, isContinued, isDirectContinued)
                  );
                })
                .join("");
            })()}
          </div>

          ${renderOwnMessageContextMenu(activeChat)}
          ${renderPlusContextMenu()}
          ${renderMediaPicker()}
          ${renderSubPicker()}

          ${
            msgState.replyTo
              ? `
            <div class="m2-reply-card">
              <div class="m2-reply-accent"></div>
              <div class="m2-reply-content">
                <span class="m2-reply-label">Respondiendo a ${esc(msgState.replyTo.sender)}</span>
                <p class="m2-reply-snippet">${esc(msgState.replyTo.text)}</p>
              </div>
              <button type="button" class="m2-reply-close" id="m2-cancel-reply" title="Cancelar respuesta">
                ${icon("x", "ui-icon")}
              </button>
            </div>
          `
              : ""
          }

          ${
            msgState.editingMsgId
              ? `<div class="m2-reply-bar"><small>Editando mensaje propio · Pulsa Enviar para guardar</small></div>`
              : ""
          }

          <!-- FILA ÚNICA DE IZQUIERDA A DERECHA A LA MISMA ALTURA: [+] [EMOJI] [INPUT] [MICRO] [ENVIAR] -->
          <div class="m2-single-bar">
            <button type="button" class="m2-sq-btn ${msgState.plusMenuOpen ? "active" : ""}" id="m2-plus-btn" title="Más opciones">
              ${icon("plus", "ui-icon")}
            </button>
            <button type="button" class="m2-sq-btn ${msgState.subPicker === "emoji" ? "active" : ""}" id="m2-emoji-btn" title="Emojis">
              ${icon("mood-smile", "ui-icon")}
            </button>
            <input type="text" id="m2-draft-inp" class="m2-msg-input" value="${esc(msgState.draft)}" placeholder="Mensaje de texto..." autocomplete="off" />
            <button type="button" class="m2-sq-btn" data-m2-demo="Grabar audio / nota de voz (demo)" title="Audio / Micro">
              ${icon("microphone", "ui-icon")}
            </button>
            <button type="button" class="m2-send-sq-btn" id="m2-send-btn">
              ${icon("send", "ui-icon")}<span>Enviar</span>
            </button>
          </div>
        </section>
      </div>
    `;

    const emojiPicker = sec.querySelector("emoji-picker");
    if (emojiPicker) {
      if (window.DPPhoneEmojiPickerI18n) {
        emojiPicker.i18n = window.DPPhoneEmojiPickerI18n;
      }
      emojiPicker.addEventListener("emoji-click", (e) => {
        const emoji = e.detail?.unicode;
        if (typeof emoji === "string" && emoji) {
          updateRecentEmojiButtons(sec, rememberRecentEmoji(emoji));
          insertDraftText(emoji);
        }
      });
    }

    const shouldKeepFocus = Boolean(msgState.keepDraftFocus);
    msgState.keepDraftFocus = false;

    requestAnimationFrame(() => {
      const nextList = sec.querySelector(".m2-conv-stack");
      if (nextList) {
        nextList.scrollTop = prevListScrollTop;
      }
      if (shouldKeepFocus) {
        const draftEl = sec.querySelector("#m2-draft-inp");
        if (draftEl) {
          draftEl.focus();
          const end = draftEl.value.length;
          try {
            draftEl.setSelectionRange(end, end);
          } catch {}
        }
      }
    });

    scrollMessagesToBottom();
  }

  function bindMessages() {
    const sec = document.getElementById("messages-app");
    if (!sec || sec.dataset.bound) return;
    sec.dataset.bound = "1";

    // Clic derecho en mensajes enviados por mí (mine)
    sec.addEventListener("contextmenu", (e) => {
      const bubble = e.target.closest('.m2-bubble[data-msg-mine="1"]');
      if (!bubble) return;
      e.preventDefault();
      const col = sec.querySelector(".m2-thread-col");
      const rect = col
        ? col.getBoundingClientRect()
        : { left: 0, top: 0, width: 400, height: 400 };
      const relX = Math.min(e.clientX - rect.left, Math.max(10, rect.width - 190));
      const relY = Math.min(e.clientY - rect.top, Math.max(54, rect.height - 290));
      msgState.msgContext = {
        msgId: bubble.dataset.msgId,
        x: relX,
        y: relY,
      };
      msgState.plusMenuOpen = false;
      msgState.subPicker = null;
      renderMessagesApp();
    });

    // Arrastrar a izquierda o derecha en cualquier mensaje para responder
    let dragBubble = null;
    let startX = 0;
    let deltaX = 0;

    sec.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button")) return;
      const b = e.target.closest(".m2-bubble");
      if (!b) return;
      dragBubble = b;
      startX = e.clientX;
      deltaX = 0;
      b.classList.add("is-swiping");
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
    });

    sec.addEventListener("pointermove", (e) => {
      if (!dragBubble) return;
      deltaX = e.clientX - startX;
      const clamped = Math.max(-75, Math.min(75, deltaX));
      dragBubble.style.transform = `translateX(${clamped}px)`;
    });

    const finishSwipe = (e) => {
      if (!dragBubble) return;
      const b = dragBubble;
      const dist = deltaX;
      dragBubble = null;
      deltaX = 0;
      b.classList.remove("is-swiping");
      b.style.transform = "";
      try {
        b.releasePointerCapture(e.pointerId);
      } catch {}

      if (Math.abs(dist) >= 18) {
        const activeChat = CHATS.find((c) => c.id === msgState.activeChatId) || CHATS[0];
        const msgObj = activeChat.messages.find((x) => x.id === b.dataset.msgId);
        if (msgObj) {
          msgState.replyTo = {
            sender: msgObj.sender || (msgObj.mine ? "Tú" : activeChat.name),
            text: msgObj.text || msgObj.place || msgObj.amount || "Adjunto",
          };
          renderMessagesApp();
        }
      }
    };

    sec.addEventListener("pointerup", finishSwipe);
    sec.addEventListener("pointercancel", finishSwipe);

    sec.addEventListener("input", (e) => {
      if (e.target.id === "m2-search-inp") msgState.search = e.target.value;
      if (e.target.id === "m2-draft-inp") msgState.draft = e.target.value;
    });

    // Enviar al pulsar Enter en el input del chat manteniendo el foco
    sec.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && e.target.id === "m2-draft-inp") {
        e.preventDefault();
        msgState.draft = e.target.value;
        msgState.keepDraftFocus = true;
        sec.querySelector("#m2-send-btn")?.click();
      }
    });

    sec.addEventListener("click", (e) => {
      if (msgState.msgContext && !e.target.closest(".m2-wa-menu")) {
        msgState.msgContext = null;
        renderMessagesApp();
      }

      const activeChat = CHATS.find((c) => c.id === msgState.activeChatId) || CHATS[0];

      const waBtn = e.target.closest("[data-wa-act]");
      if (waBtn) {
        const act = waBtn.dataset.waAct;
        const mId = waBtn.dataset.waMsg;
        const mIdx = activeChat.messages.findIndex((x) => x.id === mId);
        const mObj = mIdx !== -1 ? activeChat.messages[mIdx] : null;
        msgState.msgContext = null;

        if (mObj) {
          if (act === "reply") {
            msgState.replyTo = {
              sender: mObj.sender || "Tú",
              text: mObj.text || mObj.place || mObj.amount || "Adjunto",
            };
          } else if (act === "edit" && mObj.text) {
            msgState.editingMsgId = mObj.id;
            msgState.draft = mObj.text;
          } else if (act === "delete") {
            activeChat.messages.splice(mIdx, 1);
            msgState.notice = "Mensaje eliminado (demo)";
          } else if (act === "pin") {
            mObj.pinned = !mObj.pinned;
            msgState.notice = mObj.pinned
              ? "Mensaje fijado (demo)"
              : "Mensaje desfijado (demo)";
          } else if (act === "star") {
            mObj.starred = !mObj.starred;
            msgState.notice = mObj.starred
              ? "Mensaje destacado (demo)"
              : "Destacado quitado (demo)";
          } else if (act === "react") {
            mObj.reaction = mObj.reaction === "❤️" ? "👍" : "❤️";
            msgState.notice = `Reacción ${mObj.reaction} añadida (demo)`;
          } else if (act === "copy") {
            msgState.notice = `Copiado: "${mObj.text || mObj.place || mObj.amount || "Mensaje"}" (demo)`;
          } else if (act === "forward") {
            msgState.notice = "Mensaje listo para reenviar (demo)";
          } else if (act === "info") {
            msgState.notice = `Enviado a las ${mObj.time} · Entregado (demo)`;
          }
        }
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-toggle-my-profile")) {
        msgState.notice = "Edición de perfil deshabilitada por ahora (maqueta)";
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-save-my-profile")) {
        const nVal = sec.querySelector("#m2-my-name-inp")?.value.trim();
        const numVal = sec.querySelector("#m2-my-num-inp")?.value.trim();
        const avVal = sec.querySelector("#m2-my-av-inp")?.value.trim();
        if (nVal) myProfile.name = nVal;
        if (numVal) myProfile.number = numVal;
        myProfile.avatarUrl = avVal || "";
        msgState.editingProfile = false;
        msgState.notice = "Perfil actualizado en la maqueta";
        renderMessagesApp();
        return;
      }

      const jumpCall = e.target.closest("[data-link-call-num]");
      if (jumpCall) {
        window.DP_HUB_BRIDGE?.openCallWith?.({
          number: jumpCall.dataset.linkCallNum || "",
          name: jumpCall.dataset.linkCallName || "",
          video: jumpCall.dataset.linkVideo === "1",
        });
        return;
      }

      const jumpCt = e.target.closest("[data-link-contact-num]");
      if (jumpCt) {
        window.DP_HUB_BRIDGE?.openContactEditor?.({
          number: jumpCt.dataset.linkContactNum || "",
          name: jumpCt.dataset.linkContactName || "",
        });
        return;
      }

      if (e.target.closest("#m2-clear-notice")) {
        msgState.notice = "";
        renderMessagesApp();
        return;
      }

      const pick = e.target.closest("[data-m2-pick]");
      if (pick) {
        msgState.activeChatId = pick.dataset.m2Pick;
        msgState.plusMenuOpen = false;
        msgState.subPicker = null;
        renderMessagesApp();
        scrollMessagesToBottom();
        return;
      }

      if (e.target.closest("#m2-plus-btn")) {
        msgState.plusMenuOpen = !msgState.plusMenuOpen;
        if (msgState.plusMenuOpen) msgState.subPicker = null;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-emoji-btn")) {
        msgState.subPicker = msgState.subPicker === "emoji" ? null : "emoji";
        msgState.plusMenuOpen = false;
        renderMessagesApp();
        return;
      }

      const pickerTab = e.target.closest("[data-m2-picker-tab]");
      if (pickerTab) {
        msgState.emojiTab = pickerTab.dataset.m2PickerTab;
        const picker = sec.querySelector("[data-m2-emoji-picker]");
        picker?.querySelectorAll("[data-m2-picker-tab]").forEach((tab) => {
          const isActive = tab === pickerTab;
          tab.classList.toggle("active", isActive);
          tab.setAttribute("aria-selected", String(isActive));
        });
        picker?.querySelectorAll("[data-m2-picker-panel]").forEach((panel) => {
          panel.hidden = panel.dataset.m2PickerPanel !== msgState.emojiTab;
        });
        return;
      }

      const recentEmojiButton = e.target.closest("[data-m2-recent-emoji]");
      if (recentEmojiButton) {
        const emoji = recentEmojiButton.dataset.m2RecentEmoji || "";
        if (emoji) {
          updateRecentEmojiButtons(sec, rememberRecentEmoji(emoji));
          insertDraftText(emoji);
        }
        return;
      }

      const pickerItem = e.target.closest("[data-m2-picker-insert]");
      if (pickerItem) {
        insertDraftText(pickerItem.dataset.m2PickerInsert || "");
        return;
      }

      if (e.target.closest("#m2-cancel-reply")) {
        msgState.replyTo = null;
        renderMessagesApp();
        return;
      }

      const ctxBtn = e.target.closest("[data-m2-ctx]");
      if (ctxBtn) {
        const kind = ctxBtn.dataset.m2Ctx;
        msgState.plusMenuOpen = false;
        if (kind === "bank" || kind === "account" || kind === "docs") {
          msgState.subPicker = kind;
          renderMessagesApp();
          return;
        }
        if (kind === "location") {
          const fallbackPlace = "Vespucci Blvd / Prosperity St";
          const fallbackZone = "Vespucci · Los Santos";
          const fallbackX = 195.5;
          const fallbackY = -933.7;

          const pushLocationMsg = (loc) => {
            const placeName = (loc && loc.place) || fallbackPlace;
            const zoneName = (loc && loc.zone) || fallbackZone;
            const posX = typeof loc?.x === "number" ? loc.x : fallbackX;
            const posY = typeof loc?.y === "number" ? loc.y : fallbackY;

            activeChat.messages.push({
              id: `m-${Date.now()}`,
              mine: true,
              sender: "Tú",
              type: "location",
              place: placeName,
              zone: zoneName,
              x: posX,
              y: posY,
              time: "Ahora",
            });
            touchChat(activeChat, "Ubicación compartida");
            msgState.notice = `Ubicación compartida: ${placeName}`;
            renderMessagesApp();
            scrollMessagesToBottom();
          };

          if (typeof window.nui === "function") {
            window
              .nui("getCurrentLocation", {})
              .then((res) => {
                if (res && typeof res.x === "number" && typeof res.y === "number") {
                  pushLocationMsg(res);
                } else {
                  pushLocationMsg(null);
                }
              })
              .catch(() => pushLocationMsg(null));
          } else {
            pushLocationMsg(null);
          }
          return;
        }
        if (kind === "live-location") {
          startLiveLocationSim(activeChat);
          renderMessagesApp();
          return;
        }
        if (kind === "take-photo") {
          msgState.plusMenuOpen = false;
          renderMessagesApp();
          return;
        }
        if (kind === "photo") {
          msgState.mediaPickerOpen = true;
          msgState.subPicker = null;
          msgState.msgContext = null;
          renderMessagesApp();
          refreshGalleryFromDb();
          return;
        }
        if (kind === "contact") {
          msgState.draft = `${msgState.draft || ""} [Contacto · ${activeChat.number}]`.trim();
          msgState.notice = "Contacto preparado para enviar (demo)";
          renderMessagesApp();
          return;
        }
      }

      const payBtn = e.target.closest("[data-m2-send-pay]");
      if (payBtn) {
        const amt = payBtn.dataset.m2SendPay || "$500";
        const lbl = payBtn.dataset.m2PayKind || "PAGO ENVIADO (DEMO)";
        activeChat.messages.push({
          id: `m-${Date.now()}`,
          mine: true,
          sender: "Tú",
          type: "payment",
          amount: amt,
          label: lbl,
          time: "Ahora",
        });
        touchChat(activeChat, `${amt}`);
        msgState.subPicker = null;
        msgState.notice = `Tarjeta de banco (${amt}) enviada al chat (demo)`;
        renderMessagesApp();
        return;
      }

      const insBtn = e.target.closest("[data-m2-insert-text]");
      if (insBtn) {
        const val = insBtn.dataset.m2InsertText || "";
        msgState.draft = msgState.draft ? `${msgState.draft} · ${val}` : val;
        msgState.subPicker = null;
        msgState.notice = `Insertado: ${val}`;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-send-btn")) {
        const rawDraft = (msgState.draft || "").trim();
        const pickedMedia = Array.isArray(msgState.selectedMedia)
          ? msgState.selectedMedia.slice(0, MAX_ATTACH_MEDIA)
          : [];
        const hasMedia = pickedMedia.length > 0;
        const text = hasMedia ? rawDraft : rawDraft || "Mensaje de prueba";

        if (msgState.editingMsgId) {
          const edObj = activeChat.messages.find((x) => x.id === msgState.editingMsgId);
          if (edObj) {
            edObj.text = rawDraft || "Mensaje de prueba";
            edObj.edited = true;
          }
          msgState.editingMsgId = null;
          touchChat(activeChat, `Tú: ${edObj?.text || text}`);
        } else {
          activeChat.messages.push({
            id: `m-${Date.now()}`,
            mine: true,
            sender: "Tú",
            type: hasMedia ? "media-bundle" : "text",
            mediaItems: hasMedia ? pickedMedia : undefined,
            text,
            status: "sent",
            timestamp: Date.now(),
            quote: msgState.replyTo
              ? `${msgState.replyTo.sender}: ${msgState.replyTo.text}`
              : "",
            time: "Ahora",
          });
          const previewLabel = hasMedia
            ? rawDraft
              ? `Tú: ${rawDraft}`
              : `Tú: ${pickedMedia.length} ${pickedMedia.length === 1 ? "archivo" : "archivos"}`
            : `Tú: ${text}`;
          touchChat(activeChat, previewLabel);
        }

        msgState.draft = "";
        msgState.selectedMedia = [];
        msgState.mediaPickerOpen = false;
        msgState.replyTo = null;
        msgState.subPicker = null;
        msgState.resetListScroll = true;
        renderMessagesApp();
        scrollMessagesToBottom();
        return;
      }

      const demo = e.target.closest("[data-m2-demo]");
      if (demo) {
        msgState.notice = demo.dataset.m2Demo;
        renderMessagesApp();
      }

      if (e.target.closest("#m2-close-media-picker")) {
        msgState.mediaPickerOpen = false;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-media-take-photo-btn")) {
        msgState.notice = "Botón Sacar foto deshabilitado por ahora (maqueta)";
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-clear-selected-media")) {
        msgState.selectedMedia = [];
        renderMessagesApp();
        return;
      }

      const mediaThumb = e.target.closest("[data-m2-toggle-media-url]");
      if (mediaThumb) {
        const mediaUrl =
          mediaThumb.dataset.m2toggleMediaUrl || mediaThumb.dataset.m2ToggleMediaUrl || "";
        const isVid =
          mediaThumb.dataset.m2toggleMediaVideo === "1" ||
          mediaThumb.dataset.m2ToggleMediaVideo === "1";
        if (mediaUrl) {
          const list = Array.isArray(msgState.selectedMedia)
            ? msgState.selectedMedia.slice()
            : [];
          const existingIdx = list.findIndex((x) => x.url === mediaUrl);
          if (existingIdx !== -1) {
            list.splice(existingIdx, 1);
            msgState.selectedMedia = list;
          } else if (list.length >= MAX_ATTACH_MEDIA) {
            msgState.notice = `Máximo ${MAX_ATTACH_MEDIA} fotos o vídeos por mensaje.`;
          } else {
            list.push({ url: mediaUrl, video: isVid });
            msgState.selectedMedia = list;
          }
          renderMessagesApp();
        }
        return;
      }

      const gpsBtn = e.target.closest("[data-m2-set-gps]");
      if (gpsBtn) {
        const place = gpsBtn.dataset.m2GpsPlace || "Ubicación";
        const x = Number(gpsBtn.dataset.m2GpsX);
        const y = Number(gpsBtn.dataset.m2GpsY);
        if (typeof window.nui === "function" && Number.isFinite(x) && Number.isFinite(y)) {
          window.nui("setGps", { x, y, place }).catch(() => {});
        }
        msgState.notice = `Rumbo marcado en el GPS: ${place}`;
        renderMessagesApp();
        return;
      }
    });
  }

  window.DP_HUB_BRIDGE = Object.assign(window.DP_HUB_BRIDGE || {}, {
    openMessageWith({ number, name }) {
      if (number) {
        let found = CHATS.find((c) => c.number === number);
        if (!found) {
          found = {
            id: `c-${Date.now()}`,
            name: name || number,
            number,
            saved: Boolean(name),
            lastTs: ++nextTs,
            time: "Ahora",
            preview: "Chat iniciado desde otra app (demo)",
            messages: [
              { id: `m-${Date.now()}`, mine: true, sender: "Tú", text: "Hola", time: "Ahora" },
            ],
          };
          CHATS.unshift(found);
        }
        msgState.activeChatId = found.id;
      }
      showSection();
      bindMessages();
      renderMessagesApp();
    },
  });

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = () => {
    showSection();
    bindMessages();
    renderMessagesApp();
  };
})();
