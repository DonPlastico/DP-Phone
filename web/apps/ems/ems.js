// ============================================================================
// SAED · SAN ANDREAS EMERGENCY DEPARTMENT (EMS / Pillbox Hill Medical Center)
// ============================================================================
(window.DESKTOP_APPS ||= []).push({
  id: "ems",
  cat: "Trabajo",
  name: "Pillbox EMS",
  icon: "medical-cross",
  c: ["#ff7774", "#ce3545"],
  desc: "Terminal médico SAED: emergencias, pacientes, historial clínico y guardias",
  size: 720,
});

window.DPJobPortal?.register({
  portal: "ems",
  appId: "ems",
  sectionId: "ems-app",
  icon: "medical-cross",
  portalLabel: "Terminal Médico SAED",
  defaultTitle: "SAED · Pillbox Hill Medical",
  defaultBadge: "SAED · EMS",
  quickLinks: [
    { id: "citizens", label: "Buscar paciente", icon: "users" },
    { id: "alerts", label: "Alertas 911", icon: "alert-triangle" },
    { id: "reports", label: "Informe clínico", icon: "file-text" },
    { id: "fines", label: "Factura médica", icon: "receipt" },
    { id: "appointments", label: "Citas médicas", icon: "clock" },
    { id: "captures", label: "Evidencias / Rayos X", icon: "camera" },
  ],
  groups: [
    {
      id: "command",
      title: "Centro de Mando",
      items: [
        { id: "announcement", category: "announcement", label: "Anuncios", icon: "bell", createLabel: "Nuevo anuncio", desc: "Avisos de Dirección Médica y cambios de protocolo.", statuses: ["importante", "activo", "archivado"] },
        { id: "calendar", category: "calendar", label: "Calendario y guardias", icon: "calendar", createLabel: "Nueva guardia", desc: "Turnos hospitalarios, simulacros y cobertura de eventos.", statuses: ["programado", "en curso", "finalizado"] },
        { id: "divisions", category: "division", label: "Unidades médicas", icon: "layers", createLabel: "Nueva unidad", desc: "ALS, Rescate Aéreo MEDEVAC, Cirugía de Trauma y Psicología.", statuses: ["activo", "inactivo"] },
        { id: "internal_licenses", category: "internal_license", label: "Certificaciones", icon: "award", createLabel: "Nueva certificación", desc: "Habilitaciones médicas internas (Piloto MEDEVAC, Cirugía, etc.).", statuses: ["activa", "suspendida"] },
        { id: "staff_manage", kind: "staff_manage", label: "Gestión de plantilla", icon: "settings" },
        { id: "staff", kind: "staff", label: "Personal médico", icon: "users" },
      ],
    },
    {
      id: "ops",
      title: "Atención y Emergencias",
      items: [
        { id: "citizens", kind: "citizens", label: "Pacientes", icon: "user" },
        { id: "alerts", category: "alert", label: "Alertas médicas 911", icon: "alert-triangle", createLabel: "Nueva alerta", hasTarget: true, desc: "Emergencias activas, heridos y rescates en curso.", statuses: ["pendiente", "en curso", "resuelto"] },
        { id: "vehicles", kind: "vehicles", label: "Flota / Ambulancias", icon: "car" },
        { id: "captures", kind: "captures", label: "Mis capturas", icon: "camera" },
        { id: "appointments", category: "appointment", label: "Citas médicas", icon: "clock", createLabel: "Nueva cita", hasTarget: true, desc: "Consultas, reconocimientos psicotécnicos y revisiones.", statuses: ["pendiente", "confirmada", "completada"] },
        { id: "armory", category: "armory", label: "Farmacia y Botiquín", icon: "shield", createLabel: "Registrar insumo", desc: "Control de stock de kits IFAK, desfibriladores y medicación.", statuses: ["disponible", "restringido", "agotado"] },
        { id: "dispatch", category: "dispatch", label: "Dispatch EMS", icon: "radar-2", createLabel: "Nuevo despacho", desc: "Coordinación de ambulancias y helicóptero sanitario.", statuses: ["activo", "en camino", "cerrado"] },
      ],
    },
    {
      id: "files",
      title: "Historial Clínico",
      items: [
        { id: "reports", category: "report", label: "Informes médicos", icon: "file-text", createLabel: "Nuevo informe", hasTarget: true, desc: "Partes de lesiones, diagnósticos, intervenciones y altas.", statuses: ["abierto", "en seguimiento", "alta"] },
        { id: "fines", category: "fine", label: "Facturas hospitalarias", icon: "receipt", createLabel: "Nueva factura", hasTarget: true, hasAmount: true, desc: "Cobros por intervenciones, traslados y certificados oficiales.", statuses: ["pendiente", "pagada", "anulada"] },
        { id: "penal_codes", category: "penal_code", label: "Protocolos y Tarifas", icon: "book", createLabel: "Añadir protocolo", hasAmount: true, desc: "Guía de triaje (Rojo/Amarillo/Verde) y tarifas sanitarias.", statuses: ["vigente", "revisión"] },
        { id: "citations", category: "citation", label: "Certificados / Altas", icon: "mail", createLabel: "Emitir certificado", hasTarget: true, desc: "Psicotécnicos, certificados de aptitud y bajas médicas.", statuses: ["emitido", "entregado", "caducado"] },
      ],
    },
    {
      id: "system",
      title: "Sistema",
      items: [
        { id: "references", category: "reference", label: "Referencias", icon: "info", createLabel: "Nueva referencia", desc: "Códigos de radio sanitaria y protocolos de emergencia.", statuses: ["activo"] },
      ],
    },
  ],
});
