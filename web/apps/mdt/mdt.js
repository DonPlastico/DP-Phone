// ============================================================================
// MDT POLICIAL · LSPD (Distrito Sur) & BSDP / BCSO (Distrito Norte)
// Permisos dinámicos por rango (minGrade) y división (divisions)
// ============================================================================
(window.DESKTOP_APPS ||= []).push({
  id: "mdt",
  cat: "Trabajo",
  name: "MDT",
  icon: "shield-star",
  c: ["#4ba0ef", "#2053a8"],
  desc: "Terminal policial MDT: mando, avisos, fichas, informes y expedientes",
  size: 850,
});

window.DPJobPortal?.register({
  portal: "mdt",
  appId: "mdt",
  sectionId: "mdt-app",
  icon: "shield-star",
  portalLabel: "Terminal MDT",
  defaultTitle: "MDT Policial · San Andreas",
  defaultBadge: "MDT",
  quickLinks: [
    { id: "citizens", label: "Buscar ciudadano", icon: "users" },
    { id: "vehicles", label: "Buscar matrícula", icon: "car" },
    { id: "alerts", label: "Búsqueda y captura", icon: "alert-triangle" },
    { id: "captures", label: "Registrar captura", icon: "camera" },
    { id: "tactical_map", label: "Esquema táctico", icon: "compass" },
    { id: "fines", label: "Emitir multa", icon: "receipt" },
  ],
  groups: [
    {
      id: "command",
      title: "Centro de Mando",
      items: [
        { id: "announcement", kind: "announcements_board", category: "announcement", label: "Anuncios", icon: "bell" },
        { id: "briefings", kind: "briefings_board", category: "briefing", label: "Briefings", icon: "file-text" },
        { id: "calendar", kind: "calendar_board", category: "calendar_day", label: "Calendario", icon: "calendar" },
        { id: "staff_manage", kind: "staff_manage", label: "Oficiales", icon: "users" },
        { id: "divisions", category: "division", label: "Gestión divisiones", icon: "layers", createLabel: "Nueva división", desc: "Unidades operativas (Patrulla, Tráfico, Detectives, SWAT, FIB).", statuses: ["activo", "inactivo"], minGrade: 11 },
        { id: "decorations", category: "decoration", label: "Condecoraciones", icon: "star", createLabel: "Otorgar medalla", hasTarget: true, desc: "Medallas al valor, menciones honoríficas y ascensos destacados.", statuses: ["otorgada", "propuesta"], minGrade: 9 },
      ],
    },
    {
      id: "ops",
      title: "Operaciones y Campo",
      items: [
        { id: "central", category: "dispatch", label: "Centro de Mando", icon: "radar-2", createLabel: "Nuevo despacho", desc: "Central de avisos, asignación de patrullas y coordinación operativa del cuerpo.", statuses: ["activo", "en camino", "cerrado"] },
        { id: "radios", category: "radio", label: "Radios", icon: "radio", createLabel: "Añadir canal", desc: "Frecuencias oficiales de patrulla y divisiones (pma-voice / mm_radio).", statuses: ["activa", "encriptada"] },
        { id: "alerts", kind: "alerts_bolo", category: "alert", label: "Alertas activas", icon: "alert-triangle" },
        { id: "tactical_map", kind: "tactical_map", label: "Esquema táctico", icon: "compass" },
        { id: "citizens", kind: "citizens", label: "Ciudadanos", icon: "user" },
        { id: "vehicles", kind: "vehicles", label: "Vehículos", icon: "car" },
        { id: "citizen_licenses", kind: "licenses_hub", category: "citizen_license", label: "Licencias", icon: "id-badge" },
        { id: "appointments", kind: "appointments_board", category: "appointment", label: "Citas", icon: "clock" },
      ],
    },
    {
      id: "files",
      title: "Detenciones y Expedientes",
      items: [
        { id: "captures", kind: "captures", label: "Mis capturas", icon: "camera" },
        { id: "cells", category: "cell", label: "Celdas", icon: "lock", createLabel: "Registrar en celda", hasTarget: true, desc: "Control de calabozos, detenidos actuales, celda asignada y condena.", statuses: ["ocupada", "traslado", "libre"] },
        { id: "reports", kind: "reports_board", category: "report", label: "Informes", icon: "file-text" },
        { id: "fines", category: "fine", label: "Multas", icon: "receipt", createLabel: "Emitir multa", hasTarget: true, hasAmount: true, desc: "Sanciones económicas emitidas con referencia al Código Penal.", statuses: ["pendiente", "pagada", "anulada"] },
        { id: "debtors", kind: "debtors", label: "Deudores", icon: "coins" },
        { id: "penal_codes", kind: "penal_code", category: "penal_code", label: "Código Penal", icon: "book" },
      ],
    },
    {
      id: "logistics",
      title: "Logística y Vigilancia",
      items: [
        { id: "armory", category: "armory", label: "Armería", icon: "shield", createLabel: "Registrar equipo", desc: "Control de dotación, armamento largo y retiradas de armería.", statuses: ["disponible", "restringido", "agotado"] },
        { id: "warehouse", category: "warehouse", label: "Almacén y Evidencias", icon: "folder", createLabel: "Registrar evidencia", hasTarget: true, desc: "Custodia de objetos requisados, drogas, armas y cadena de custodia.", statuses: ["custodia", "judicial", "destruido"] },
        { id: "shop", category: "shop", label: "Tienda interna", icon: "shopping-bag", createLabel: "Registrar artículo", hasAmount: true, desc: "Equipamiento reglamentario, chalecos, linternas y peticiones internas.", statuses: ["disponible", "agotado"] },
        { id: "impound", category: "impound", label: "Depósito", icon: "car-garage", createLabel: "Registrar embargo", hasTarget: true, hasAmount: true, desc: "Vehículos incautados o embargados, motivo y tasa de retirada.", statuses: ["retenido", "liberado", "subasta"] },
        { id: "radars", category: "radar", label: "Radares", icon: "gauge", createLabel: "Registrar salto", hasTarget: true, hasAmount: true, desc: "Saltos de radar de velocidad, matrículas infractoras y zonas de control.", statuses: ["pendiente", "sancionado"] },
        { id: "cameras", kind: "cameras_board", label: "Cámaras seguridad", icon: "video" },
        { id: "lab", category: "lab", label: "Laboratorio", icon: "sparkles", createLabel: "Nuevo análisis", hasTarget: true, desc: "Pruebas de ADN, balística, huellas dactilares y análisis químico.", statuses: ["en análisis", "completado"], minGrade: 7 },
      ],
    },
    {
      id: "divisions_special",
      title: "Divisiones Especiales",
      items: [
        { id: "special_ops", category: "special_ops", label: "Operaciones Especiales", icon: "shield-star", createLabel: "Nuevo operativo", desc: "Planificación táctica METRO, asaltos y despliegues de alto riesgo.", statuses: ["planificado", "en curso", "completado"], minGrade: 8 },
        { id: "inspectors", category: "inspectors", label: "Detectives / Inspectores", icon: "search", createLabel: "Nuevo caso", hasTarget: true, desc: "Investigaciones abiertas, seguimientos y expedientes confidenciales.", statuses: ["activo", "secreto", "cerrado"], minGrade: 7 },
        { id: "fib", category: "fib", label: "Inteligencia / FIB", icon: "lock", createLabel: "Nuevo dosier FIB", hasTarget: true, desc: "Dosieres federales, bandas criminales e inteligencia reservada.", statuses: ["clasificado", "activo", "cerrado"], minGrade: 12 },
      ],
    },
  ],
});
