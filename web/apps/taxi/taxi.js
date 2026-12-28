// ============================================================================
// TAXI · DOWNTOWN CAB CO.
// Incluye modo ciudadano ("Pedir un Taxi") + Terminal profesional de conductores
// ============================================================================
(window.DESKTOP_APPS ||= []).push({
  id: "taxi",
  cat: "Transporte",
  name: "Downtown Cab",
  icon: "car",
  c: ["#ffe45c", "#e8ab0c"],
  desc: "Pide un taxi o accede al terminal de conductores de Downtown Cab Co.",
  size: 280,
});

window.DPJobPortal?.register({
  portal: "taxi",
  appId: "taxi",
  sectionId: "taxi-app",
  icon: "car",
  portalLabel: "Central Downtown Cab Co.",
  defaultTitle: "Downtown Cab Co.",
  defaultBadge: "TAXI",
  allowCitizenTaxi: true,
  quickLinks: [
    { id: "alerts", label: "Solicitudes activas", icon: "alert-triangle" },
    { id: "appointments", label: "Reservas VIP", icon: "clock" },
    { id: "reports", label: "Registrar carrera", icon: "file-text" },
    { id: "fines", label: "Emitir recibo", icon: "receipt" },
    { id: "penal_codes", label: "Tarifario", icon: "book" },
    { id: "captures", label: "Mis capturas", icon: "camera" },
  ],
  groups: [
    {
      id: "command",
      title: "Central de Taxi",
      items: [
        { id: "announcement", category: "announcement", label: "Anuncios", icon: "bell", createLabel: "Nuevo anuncio", desc: "Avisos de central, zonas de alta demanda y eventos.", statuses: ["importante", "activo", "archivado"] },
        { id: "calendar", category: "calendar", label: "Turnos y calendario", icon: "calendar", createLabel: "Nuevo turno", desc: "Cobertura nocturna, aeropuerto LSIA y eventos privados.", statuses: ["programado", "en curso", "finalizado"] },
        { id: "divisions", category: "division", label: "Flotas y servicios", icon: "layers", createLabel: "Nueva flota", desc: "Flota Urbana, Servicio VIP Ejecutivo y Aeropuerto.", statuses: ["activo", "inactivo"] },
        { id: "internal_licenses", category: "internal_license", label: "Licencias Taxi", icon: "award", createLabel: "Nueva licencia", desc: "Licencia municipal VTC y habilitación de traslados VIP.", statuses: ["activa", "suspendida"] },
        { id: "staff_manage", kind: "staff_manage", label: "Gestión de plantilla", icon: "settings" },
        { id: "staff", kind: "staff", label: "Conductores", icon: "users" },
      ],
    },
    {
      id: "ops",
      title: "Servicios en Vivo",
      items: [
        { id: "citizens", kind: "citizens", label: "Pasajeros frecuentes", icon: "user" },
        { id: "alerts", category: "alert", label: "Carreras solicitadas", icon: "alert-triangle", createLabel: "Nueva carrera", hasTarget: true, desc: "Solicitudes de clientes en tiempo real con botón de GPS.", statuses: ["pendiente", "en curso", "resuelto"] },
        { id: "vehicles", kind: "vehicles", label: "Vehículos registrados", icon: "car" },
        { id: "captures", kind: "captures", label: "Mis capturas", icon: "camera" },
        { id: "appointments", category: "appointment", label: "Reservas programadas", icon: "clock", createLabel: "Nueva reserva", hasTarget: true, desc: "Traslados concertados para hoteles, eventos y aeropuerto.", statuses: ["pendiente", "confirmada", "completada"] },
        { id: "armory", category: "armory", label: "Cocheras y Flota", icon: "shield", createLabel: "Registrar vehículo", desc: "Estado de taxis operativos y vehículos ejecutivos.", statuses: ["disponible", "taller", "ocupado"] },
        { id: "dispatch", category: "dispatch", label: "Despacho central", icon: "radar-2", createLabel: "Nuevo despacho", desc: "Coordinación de paradas y recogidas prioritarias.", statuses: ["activo", "asignado", "cerrado"] },
      ],
    },
    {
      id: "files",
      title: "Registro y Tarifas",
      items: [
        { id: "reports", category: "report", label: "Historial de carreras", icon: "file-text", createLabel: "Registrar carrera", hasTarget: true, desc: "Resumen de trayectos completados, incidencias y valoraciones.", statuses: ["completada", "incidencia"] },
        { id: "fines", category: "fine", label: "Recibos y cobros", icon: "receipt", createLabel: "Nuevo recibo", hasTarget: true, hasAmount: true, desc: "Registro de importes cobrados y servicios facturados a empresas.", statuses: ["pagada", "pendiente"] },
        { id: "penal_codes", category: "penal_code", label: "Tarifario oficial", icon: "book", createLabel: "Añadir tarifa", hasAmount: true, desc: "Tarifas diurnas, nocturnas, aeropuerto e interurbanas.", statuses: ["vigente"] },
        { id: "citations", category: "citation", label: "Bonos y abonos", icon: "mail", createLabel: "Emitir bono", hasTarget: true, desc: "Bonos corporativos y tarjetas de cliente frecuente.", statuses: ["activo", "consumido"] },
      ],
    },
    {
      id: "system",
      title: "Sistema",
      items: [
        { id: "references", category: "reference", label: "Códigos de central", icon: "info", createLabel: "Nueva referencia", desc: "Códigos de radio T-1 a T-99 y protocolo de seguridad.", statuses: ["activo"] },
      ],
    },
  ],
});
