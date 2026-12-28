// ============================================================================
// TALLER MULTI-JOB (Benny's, East Customs, Hayes, 6 STR Performance, Atomic Towing)
// Misma app para todos los talleres; los datos se aíslan automáticamente por job
// ============================================================================
(window.DESKTOP_APPS ||= []).push({
  id: "mechanic",
  cat: "Trabajo",
  name: "LS Customs",
  icon: "tool",
  c: ["#ffa24d", "#c45a12"],
  desc: "Gestión de taller mecánico: órdenes, presupuestos, clientes, grúa y stock",
  size: 600,
});

window.DPJobPortal?.register({
  portal: "taller",
  appId: "mechanic",
  sectionId: "taller-app",
  icon: "tool",
  portalLabel: "Red de Talleres Mecánicos",
  defaultTitle: "Taller · Gestión Mecánica",
  defaultBadge: "TALLER",
  quickLinks: [
    { id: "vehicles", label: "Buscar matrícula", icon: "car" },
    { id: "citizens", label: "Buscar cliente", icon: "users" },
    { id: "alerts", label: "Avisos de grúa", icon: "alert-triangle" },
    { id: "reports", label: "Orden de trabajo", icon: "file-text" },
    { id: "fines", label: "Factura / Presup.", icon: "receipt" },
    { id: "captures", label: "Fotos antes/después", icon: "camera" },
  ],
  groups: [
    {
      id: "command",
      title: "Gestión del Taller",
      items: [
        { id: "announcement", category: "announcement", label: "Anuncios", icon: "bell", createLabel: "Nuevo anuncio", desc: "Avisos de gerencia, ofertas del día y normas de taller.", statuses: ["importante", "activo", "archivado"] },
        { id: "calendar", category: "calendar", label: "Calendario y citas", icon: "calendar", createLabel: "Nueva cita", desc: "Agenda de elevadores, revisiones y proyectos de tuning.", statuses: ["programado", "en curso", "finalizado"] },
        { id: "divisions", category: "division", label: "Especialidades", icon: "layers", createLabel: "Nueva especialidad", desc: "Mecánica general, Chapa/Pintura, Performance y Grúa.", statuses: ["activo", "inactivo"] },
        { id: "internal_licenses", category: "internal_license", label: "Permisos internos", icon: "award", createLabel: "Nuevo permiso", desc: "Habilitaciones de ECU/Turbo, cabina de pintura y grúa pesada.", statuses: ["activa", "suspendida"] },
        { id: "staff_manage", kind: "staff_manage", label: "Gestión de plantilla", icon: "settings" },
        { id: "staff", kind: "staff", label: "Personal del taller", icon: "users" },
      ],
    },
    {
      id: "ops",
      title: "Operaciones",
      items: [
        { id: "citizens", kind: "citizens", label: "Clientes", icon: "user" },
        { id: "alerts", category: "alert", label: "Avisos de grúa", icon: "alert-triangle", createLabel: "Nuevo aviso grúa", hasTarget: true, desc: "Vehículos averiados en carretera y rescates urgentes.", statuses: ["pendiente", "en camino", "resuelto"] },
        { id: "vehicles", kind: "vehicles", label: "Vehículos", icon: "car" },
        { id: "captures", kind: "captures", label: "Mis capturas", icon: "camera" },
        { id: "appointments", category: "appointment", label: "Reservas de cita", icon: "clock", createLabel: "Nueva reserva", hasTarget: true, desc: "Citas de clientes para tuning, pintura o ITV.", statuses: ["pendiente", "confirmada", "completada"] },
        { id: "armory", category: "armory", label: "Almacén y piezas", icon: "shield", createLabel: "Registrar pieza", desc: "Inventario de kits de reparación, neumáticos, turbos y vinilos.", statuses: ["disponible", "restringido", "agotado"] },
        { id: "dispatch", category: "dispatch", label: "Despacho de grúas", icon: "radar-2", createLabel: "Asignar grúa", desc: "Coordinación de asistencia en carretera.", statuses: ["activo", "en ruta", "cerrado"] },
      ],
    },
    {
      id: "files",
      title: "Trabajos y Facturación",
      items: [
        { id: "reports", category: "report", label: "Órdenes de reparación", icon: "file-text", createLabel: "Nueva orden", hasTarget: true, desc: "Hojas de trabajo por matrícula, diagnosis y piezas montadas.", statuses: ["abierto", "en elevador", "entregado"] },
        { id: "fines", category: "fine", label: "Facturas y presupuestos", icon: "receipt", createLabel: "Nueva factura", hasTarget: true, hasAmount: true, desc: "Facturación de trabajos realizados y presupuestos aceptados.", statuses: ["pendiente", "pagada", "anulada"] },
        { id: "penal_codes", category: "penal_code", label: "Tarifas y catálogo", icon: "book", createLabel: "Añadir tarifa", hasAmount: true, desc: "Lista oficial de precios de reparaciones, pintura y tuning.", statuses: ["vigente", "oferta"] },
        { id: "citations", category: "citation", label: "Garantías e ITV", icon: "mail", createLabel: "Emitir garantía", hasTarget: true, desc: "Certificados de garantía de reparación e inspecciones ITV.", statuses: ["vigente", "caducada"] },
      ],
    },
    {
      id: "system",
      title: "Sistema",
      items: [
        { id: "references", category: "reference", label: "Referencias técnicas", icon: "info", createLabel: "Nueva referencia", desc: "Manuales de recepción, márgenes y protocolos del taller.", statuses: ["activo"] },
      ],
    },
  ],
});
