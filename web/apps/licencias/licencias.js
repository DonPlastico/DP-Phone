

/* HTML templates moved from index.html. */
(()=>{
  const licenses_app_root = document.getElementById("licenses-app");
  if (!licenses_app_root) throw new Error("Missing HTML root #licenses-app");
  licenses_app_root.innerHTML = [
    "          <header class=\"lic-v5-topbar\">",
    "            <div class=\"lic-v5-brand\">",
    "              <div class=\"lic-v5-badge\" data-iconify=\"id-badge\" aria-hidden=\"true\"></div>",
    "              <div class=\"lic-v5-brand-copy\">",
    "                <span class=\"lic-v5-eyebrow\">IFRUIT OS · REGISTRO CIVIL Y TRÁFICO</span>",
    "                <div class=\"lic-v5-title-row\">",
    "                  <h2>Licencias</h2>",
    "                  <span class=\"lic-v5-holder\" id=\"lic-holder-chip\"",
    "                    >ALESSANDRO VITTORIO · HPO28805</span",
    "                  >",
    "                </div>",
    "              </div>",
    "            </div>",
    "",
    "            <nav class=\"lic-v5-tabs\" role=\"tablist\" aria-label=\"Secciones de Licencias\">",
    "              <button",
    "                type=\"button\"",
    "                class=\"lic-v5-tab active\"",
    "                role=\"tab\"",
    "                aria-selected=\"true\"",
    "                data-lic-page=\"wallet\">",
    "                <span class=\"ui-icon\" data-iconify=\"id-badge\"></span>",
    "                <span>Cartera y Expediente</span>",
    "                <span class=\"lic-v5-tab-badge\" id=\"lic-wallet-tab-badge\">2</span>",
    "              </button>",
    "              <button",
    "                type=\"button\"",
    "                class=\"lic-v5-tab\"",
    "                role=\"tab\"",
    "                aria-selected=\"false\"",
    "                data-lic-page=\"pending\">",
    "                <span class=\"ui-icon\" data-iconify=\"map-pin\"></span>",
    "                <span>Por sacar</span>",
    "                <span class=\"lic-v5-tab-badge\" id=\"lic-pending-tab-badge\">7</span>",
    "              </button>",
    "            </nav>",
    "          </header>",
    "",
    "          <div class=\"lic-v5-body\">",
    "            <!-- PÁGINA 1: SOLO LICENCIAS Y DOCUMENTOS QUE SÍ POSEES + EXPEDIENTE -->",
    "            <div class=\"lic-v5-page\" id=\"lic-page-wallet\">",
    "              <div class=\"lic-v5-section-bar\">",
    "                <div class=\"lic-v5-section-title\">",
    "                  <span class=\"lic-v5-sec-icon\" data-iconify=\"id-badge\"></span>",
    "                  <div>",
    "                    <span class=\"lic-v5-eyebrow\">DOCUMENTACIÓN ACTIVA DEL CIUDADANO</span>",
    "                    <h3>Cartera y Expediente</h3>",
    "                  </div>",
    "                </div>",
    "",
    "                <div",
    "                  class=\"lic-v5-filter-group\"",
    "                  role=\"group\"",
    "                  aria-label=\"Filtrar documentación en cartera\">",
    "                  <button",
    "                    type=\"button\"",
    "                    class=\"lic-v5-filter-btn active\"",
    "                    data-lic-wallet-filter=\"all\">",
    "                    <span class=\"ui-icon\" data-iconify=\"layout-dashboard\"></span>",
    "                    <span>Todo</span>",
    "                  </button>",
    "                  <button",
    "                    type=\"button\"",
    "                    class=\"lic-v5-filter-btn\"",
    "                    data-lic-wallet-filter=\"driving\">",
    "                    <span class=\"ui-icon\" data-iconify=\"car\"></span>",
    "                    <span>Vehículos</span>",
    "                  </button>",
    "                  <button",
    "                    type=\"button\"",
    "                    class=\"lic-v5-filter-btn\"",
    "                    data-lic-wallet-filter=\"business\">",
    "                    <span class=\"ui-icon\" data-iconify=\"shopping-bag\"></span>",
    "                    <span>Locales y Ocio</span>",
    "                  </button>",
    "                  <button",
    "                    type=\"button\"",
    "                    class=\"lic-v5-filter-btn\"",
    "                    data-lic-wallet-filter=\"property\">",
    "                    <span class=\"ui-icon\" data-iconify=\"home\"></span>",
    "                    <span>Propiedades</span>",
    "                  </button>",
    "                  <button",
    "                    type=\"button\"",
    "                    class=\"lic-v5-filter-btn\"",
    "                    data-lic-wallet-filter=\"special\">",
    "                    <span class=\"ui-icon\" data-iconify=\"shield-check\"></span>",
    "                    <span>Personas y Especiales</span>",
    "                  </button>",
    "                </div>",
    "              </div>",
    "",
    "              <div class=\"lic-v5-owned-grid\" id=\"lic-owned-grid\"></div>",
    "",
    "              <div class=\"lic-v5-info-banner\">",
    "                <div class=\"lic-v5-info-banner-left\">",
    "                  <span class=\"ui-icon\" data-iconify=\"info-circle\"></span>",
    "                  <div>",
    "                    <strong>Verificación policial y puntos individuales</strong>",
    "                    <p>",
    "                      Haz clic en cualquier licencia o documento de tu cartera para ver su ID",
    "                      oficial, estado en vigor, puntos restantes por carnet y ubicación de",
    "                      trámite.",
    "                    </p>",
    "                  </div>",
    "                </div>",
    "                <button type=\"button\" class=\"lic-v5-link-btn\" id=\"lic-go-pending-btn\">",
    "                  <span class=\"ui-icon\" data-iconify=\"map-pin\"></span>",
    "                  <span>Ver dónde sacar el resto</span>",
    "                  <span class=\"ui-icon\" data-iconify=\"chevron-right\"></span>",
    "                </button>",
    "              </div>",
    "            </div>",
    "",
    "            <!-- PÁGINA 2: TODAS LAS LICENCIAS Y DOCUMENTOS PENDIENTES CON SU UBICACIÓN / NPC -->",
    "            <div class=\"lic-v5-page\" id=\"lic-page-pending\" hidden>",
    "              <div class=\"lic-v5-section-bar\">",
    "                <div class=\"lic-v5-section-title\">",
    "                  <span class=\"lic-v5-sec-icon\" data-iconify=\"map-pin\"></span>",
    "                  <div>",
    "                    <span class=\"lic-v5-eyebrow\">TRÁMITES Y EXÁMENES POR UBICACIÓN</span>",
    "                    <h3>Licencias y documentos por sacar</h3>",
    "                  </div>",
    "                </div>",
    "                <span class=\"lic-v5-pill\" id=\"lic-pending-count-pill\">7 pendientes</span>",
    "              </div>",
    "",
    "              <div class=\"lic-v5-pending-grid\" id=\"lic-pending-grid\"></div>",
    "            </div>",
    "          </div>",
    "",
    "          <!-- MODAL DE INSPECCIÓN DE LICENCIA / DOCUMENTO EN CARTERA -->",
    "          <div class=\"lic-v5-modal-backdrop\" id=\"lic-detail-modal\" hidden>",
    "            <div",
    "              class=\"lic-v5-modal-card\"",
    "              role=\"dialog\"",
    "              aria-modal=\"true\"",
    "              aria-labelledby=\"lic-modal-title\">",
    "              <header class=\"lic-v5-modal-header\">",
    "                <div class=\"lic-v5-modal-head-left\">",
    "                  <span class=\"lic-v5-modal-icon\" id=\"lic-modal-icon\"></span>",
    "                  <div>",
    "                    <span class=\"lic-v5-eyebrow\" id=\"lic-modal-eyebrow\"",
    "                      >EXPEDIENTE OFICIAL</span",
    "                    >",
    "                    <h3 id=\"lic-modal-title\">Licencia</h3>",
    "                  </div>",
    "                </div>",
    "                <button",
    "                  type=\"button\"",
    "                  class=\"lic-v5-modal-close\"",
    "                  id=\"lic-modal-close\"",
    "                  aria-label=\"Cerrar\">",
    "                  <span class=\"ui-icon\" data-iconify=\"x\"></span>",
    "                </button>",
    "              </header>",
    "",
    "              <div class=\"lic-v5-modal-body\" id=\"lic-modal-body\"></div>",
    "",
    "              <footer class=\"lic-v5-modal-footer\">",
    "                <button type=\"button\" class=\"lic-v5-btn-secondary\" id=\"lic-modal-share\">",
    "                  <span class=\"ui-icon\" data-iconify=\"share-forward\"></span>",
    "                  <span>Compartir</span>",
    "                </button>",
    "                <button type=\"button\" class=\"lic-v5-btn-secondary\" id=\"lic-modal-copy-id\">",
    "                  <span class=\"ui-icon\" data-iconify=\"copy\"></span>",
    "                  <span>Copiar ID</span>",
    "                </button>",
    "                <button type=\"button\" class=\"lic-v5-btn-primary\" id=\"lic-modal-done\">",
    "                  <span class=\"ui-icon\" data-iconify=\"check\"></span>",
    "                  <span>Listo</span>",
    "                </button>",
    "              </footer>",
    "            </div>",
    "          </div>",
    "",
    "          <!-- MODAL DE GUÍA / UBICACIÓN PARA LICENCIAS POR SACAR -->",
    "          <div class=\"lic-v5-modal-backdrop\" id=\"lic-guide-modal\" hidden>",
    "            <div",
    "              class=\"lic-v5-modal-card\"",
    "              role=\"dialog\"",
    "              aria-modal=\"true\"",
    "              aria-labelledby=\"lic-guide-title\">",
    "              <header class=\"lic-v5-modal-header\">",
    "                <div class=\"lic-v5-modal-head-left\">",
    "                  <span class=\"lic-v5-modal-icon\" id=\"lic-guide-icon\"></span>",
    "                  <div>",
    "                    <span class=\"lic-v5-eyebrow\" id=\"lic-guide-eyebrow\"",
    "                      >GUÍA DE OBTENCIÓN</span",
    "                    >",
    "                    <h3 id=\"lic-guide-title\">Trámite</h3>",
    "                  </div>",
    "                </div>",
    "                <button",
    "                  type=\"button\"",
    "                  class=\"lic-v5-modal-close\"",
    "                  id=\"lic-guide-close\"",
    "                  aria-label=\"Cerrar\">",
    "                  <span class=\"ui-icon\" data-iconify=\"x\"></span>",
    "                </button>",
    "              </header>",
    "",
    "              <div class=\"lic-v5-modal-body\" id=\"lic-guide-body\"></div>",
    "",
    "              <footer class=\"lic-v5-modal-footer\">",
    "                <button type=\"button\" class=\"lic-v5-btn-secondary\" id=\"lic-guide-share\">",
    "                  <span class=\"ui-icon\" data-iconify=\"share-forward\"></span>",
    "                  <span>Compartir</span>",
    "                </button>",
    "                <button type=\"button\" class=\"lic-v5-btn-secondary\" id=\"lic-guide-gps-btn\">",
    "                  <span class=\"ui-icon\" data-iconify=\"map-pin\"></span>",
    "                  <span>Marcar ubicación</span>",
    "                </button>",
    "                <button type=\"button\" class=\"lic-v5-btn-primary\" id=\"lic-guide-close-btn\">",
    "                  <span class=\"ui-icon\" data-iconify=\"check\"></span>",
    "                  <span>Entendido</span>",
    "                </button>",
    "              </footer>",
    "            </div>",
    "          </div>",
    "        ",
  ].join("\n");
})();

// ==========================================
// LICENCIAS (licenses)
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "licenses",
  cat: "Utilidades",
  name: "Licencias",
  icon: "id-badge",
  c: ["#5a9eff", "#204d99"],
  desc: "Tus carnets de conducir, puntos restantes y DNI",
  size: 150, // ~150 MB
});

// ================= APP LICENCIAS v7 (ID/CITIZEN + RECEPCIONISTA/CENTROS DE ROL + MODALES) =================
const LICENSES_CATALOG = [
  {
    id: "car",
    name: "Licencia de coche",
    shortTag: "PERMISO B",
    category: "Conducción",
    group: "driving",
    simple: false,
    icon: "car",
    pointsKey: "car",
    obtainLocation: "Autoescuela / Centro de Examen Vial (Mission Row)",
    obtainNpc: "Recepcionista / Examinador Vial",
    obtainSteps: ["Examen teórico vial", "Prueba práctica de conducción"],
    costLabel: "Incluida al llegar",
    issuedDate: "Al llegar a la ciudad",
    expiryLabel: "Sin caducidad (sujeto a puntos)",
    restrictions: "Turismos y vehículos ligeros hasta 3.500 kg.",
    notes:
      "Si pierdes todos los puntos de este carnet, queda suspendido hasta regularizarlo en comisaría.",
  },
  {
    id: "moto",
    name: "Licencia de moto",
    shortTag: "PERMISO A",
    category: "Conducción",
    group: "driving",
    simple: false,
    icon: "bike",
    pointsKey: "moto",
    obtainLocation: "Autoescuela / Centro de Examen Vial (Mission Row)",
    obtainNpc: "Recepcionista / Examinador Vial",
    obtainSteps: ["Examen teórico vial", "Prueba práctica en moto"],
    costLabel: "Incluida al llegar",
    issuedDate: "Al llegar a la ciudad",
    expiryLabel: "Sin caducidad (sujeto a puntos)",
    restrictions: "Motocicletas y ciclomotores de dos ruedas.",
    notes: "Cuenta con su propio saldo de puntos individual para comprobaciones de tráfico.",
  },
  {
    id: "truck",
    name: "Licencia de camión",
    shortTag: "PERMISO C",
    category: "Conducción",
    group: "driving",
    simple: false,
    icon: "bus",
    pointsKey: "truck",
    obtainLocation: "Centro de Examen Vial / Logística (La Mesa)",
    obtainNpc: "Recepcionista / Examinador de Transporte",
    obtainSteps: ["Examen teórico de transporte", "Prueba práctica de camión"],
    costLabel: "$1.500",
    issuedDate: "Pendiente de examen",
    expiryLabel: "Sin caducidad (sujeto a puntos)",
    restrictions: "Camiones rígidos y vehículos de carga pesada.",
    notes:
      "Acude a hablar con el recepcionista del centro de examen para realizar teórico y práctico.",
  },
  {
    id: "id_card",
    name: "ID / Citizen",
    shortTag: "IDENTIFICACIÓN CIVIL",
    category: "Identidad",
    group: "special",
    simple: false,
    icon: "id-badge",
    pointsKey: null,
    obtainLocation: "Comisaría — Mostrador de Recepción",
    obtainNpc: "Recepcionista de Comisaría",
    obtainSteps: ["Hablar con el recepcionista en comisaría", "Expedición de ID / Citizen"],
    costLabel: "Trámite en comisaría",
    issuedDate: "Emitido en comisaría",
    expiryLabel: "Vigencia civil activa",
    restrictions: "Acredita tu ID / Citizen ante agentes, bancos y trámites.",
    notes:
      "Al llegar a la ciudad no dispones de ID / Citizen; habla con el recepcionista de comisaría para solicitarlo.",
  },
  {
    id: "weapons",
    name: "Licencia de armas",
    shortTag: "TENENCIA Y PORTE",
    category: "Defensa",
    group: "special",
    simple: false,
    icon: "shield-check",
    pointsKey: null,
    obtainLocation: "Comisaría / Campo de Tiro",
    obtainNpc: "Recepcionista / Oficial de Tramitación",
    obtainSteps: ["Evaluación teórica y normativa", "Prueba práctica de manejo"],
    costLabel: "Sujeta a trámite",
    issuedDate: "Pendiente de trámite",
    expiryLabel: "Sujeta a comprobación policial",
    restrictions: "Tenencia y porte según categoría autorizada y historial.",
    notes: "Permite a los agentes comprobar el ID de licencia y su vigencia en controles.",
  },
  {
    id: "boat",
    name: "Licencia de barco",
    shortTag: "PERMISO NÁUTICO",
    category: "Náutica",
    group: "special",
    simple: false,
    icon: "lifebuoy",
    pointsKey: null,
    obtainLocation: "Puerto / Embarcadero",
    obtainNpc: "Recepcionista / Examinador Náutico",
    obtainSteps: ["Examen teórico náutico", "Prueba práctica en agua"],
    costLabel: "$5.000",
    issuedDate: "Pendiente de examen",
    expiryLabel: "En vigor tras aprobar",
    restrictions: "Embarcaciones recreativas y navegación costera.",
    notes:
      "Habla con el responsable en el puerto/embarcadero para superar teórico y práctico.",
  },
  {
    id: "aviation",
    name: "Licencia de aviación",
    shortTag: "PERMISO AÉREO",
    category: "Aviación",
    group: "special",
    simple: false,
    icon: "compass",
    pointsKey: null,
    obtainLocation: "Aeródromo / Hangar de Instrucción",
    obtainNpc: "Recepcionista / Instructor de Vuelo",
    obtainSteps: ["Examen teórico aeronáutico", "Prueba práctica de vuelo"],
    costLabel: "$10.000",
    issuedDate: "Pendiente de examen",
    expiryLabel: "En vigor tras aprobar",
    restrictions: "Aeronaves ligeras y espacio aéreo autorizado.",
    notes: "Requiere superar el teórico y la prueba práctica en el aeródromo.",
  },
  {
    id: "hunting",
    name: "Licencia de caza",
    shortTag: "CAZA EN ZONA HABILITADA",
    category: "Campo y Monte",
    group: "special",
    simple: true,
    icon: "crosshair",
    pointsKey: null,
    obtainLocation: "Puesto de Caza / Guarda Forestal",
    obtainNpc: "Recepcionista / Encargado del Puesto",
    obtainSteps: ["Solicitar en el puesto de caza"],
    costLabel: "$500",
    issuedDate: "Simple",
    expiryLabel: "En vigor",
    restrictions: "Zonas de caza habilitadas.",
    notes: "Licencia simple de caza.",
  },
  {
    id: "fishing",
    name: "Licencia de pesca",
    shortTag: "PESCA RECREATIVA",
    category: "Pesca",
    group: "special",
    simple: true,
    icon: "fish",
    pointsKey: null,
    obtainLocation: "Puesto / Muelle de Pesca",
    obtainNpc: "Recepcionista / Encargado del Muelle",
    obtainSteps: ["Solicitar en el puesto de pesca"],
    costLabel: "Trámite en muelle",
    issuedDate: "Simple",
    expiryLabel: "En vigor",
    restrictions: "Zonas de pesca habilitadas.",
    notes: "Licencia simple de pesca.",
  },
];

let licActivePage = "wallet";
let licWalletFilter = "all";
let licInspectedOwnedId = null;
let licInspectedPendingId = null;
let licServerRecords = null; // { [key]: { status, points, expiresAt, daysLeft, issuedBy, notes } }

function getUnifiedLicensesCatalog() {
  const api = window.DPMdtLicensesCatalog;
  if (!api || typeof api.getAllCitizenLicenses !== "function") {
    return LICENSES_CATALOG;
  }
  return api.getAllCitizenLicenses().map((l) => {
    const catMeta = api.getCategoryMeta(l.category);
    return {
      id: l.key,
      code: l.code || "LIC",
      name: l.name,
      shortTag: l.shortTag || l.code || "LICENCIA",
      category: catMeta?.label || "General",
      group: l.group || catMeta?.group || "special",
      simple: false,
      icon: l.icon || catMeta?.icon || "id-badge",
      pointsKey: l.hasPoints ? l.key : null,
      obtainLocation: l.obtainLocation || "Ayuntamiento / Comisaría",
      obtainNpc: l.obtainNpc || "Oficial de Licencias",
      obtainSteps: Array.isArray(l.obtainSteps) && l.obtainSteps.length ? l.obtainSteps : ["Solicitud y verificación oficial"],
      costLabel: l.fee > 0 ? `$${Number(l.fee).toLocaleString("es-ES")}` : "Trámite oficial",
      issuedDate: "Registro Estatal",
      expiryLabel: l.defaultDays > 0 ? `${l.defaultDays} días (renovable)` : (l.hasPoints ? "Sin caducidad (sujeto a puntos)" : "Vigencia permanente"),
      restrictions: Array.isArray(l.permissions) && l.permissions.length ? l.permissions.join(" · ") : (l.desc || ""),
      notes: l.desc || "",
      fineRef: l.fineRef || "",
    };
  });
}

function getLicensesState() {
  const catalog = getUnifiedLicensesCatalog();
  const norm = (k) => (window.DPMdtLicensesCatalog?.normalizeKey ? window.DPMdtLicensesCatalog.normalizeKey(k) : String(k || ""));
  const data = state.personalData || {};
  const validIds = new Set(catalog.map((item) => item.id));
  const ownedSet = new Set();
  const recordsByKey = {};

  if (licServerRecords && typeof licServerRecords === "object") {
    Object.entries(licServerRecords).forEach(([rawK, rec]) => {
      const k = norm(rawK);
      if (!validIds.has(k)) return;
      recordsByKey[k] = rec;
      if (rec && (rec.status === "active" || rec.status === "suspended")) {
        ownedSet.add(k);
      }
    });
  } else {
    const defaultOwned = ["driver", "motorcycle"];
    const rawOwned = Array.isArray(data.ownedLicenses)
      ? data.ownedLicenses
      : Array.isArray(data.licenses)
        ? data.licenses
        : defaultOwned;
    rawOwned.forEach((x) => {
      const k = norm(x);
      if (validIds.has(k)) ownedSet.add(k);
    });
  }

  const baseShared =
    typeof data.points === "number" && Number.isFinite(data.points)
      ? Math.max(0, Math.min(12, Math.round(data.points)))
      : 12;

  const indiv = data.licensePoints || {};
  const pointsByCarnet = {};
  catalog.forEach((item) => {
    if (!item.pointsKey) return;
    const rec = recordsByKey[item.id];
    if (rec && typeof rec.points === "number" && Number.isFinite(rec.points)) {
      pointsByCarnet[item.id] = Math.max(0, Math.min(12, Math.round(rec.points)));
    } else if (typeof indiv[item.id] === "number" && Number.isFinite(indiv[item.id])) {
      pointsByCarnet[item.id] = Math.max(0, Math.min(12, Math.round(indiv[item.id])));
    } else {
      pointsByCarnet[item.id] = baseShared;
    }
  });

  const citizenId = data.citizenid || data.citizenId || "HPO28805";
  const fullName = `${data.firstname || "Alessandro"} ${data.lastname || "Vittorio"}`.trim();

  const makeLicId = (licId) => {
    const item = catalog.find((x) => x.id === licId);
    const prefix = item?.code || "LIC";
    return `${prefix}-${String(citizenId).slice(-5)}`;
  };

  return {
    catalog,
    fullName,
    citizenId,
    ownedSet,
    recordsByKey,
    pointsByCarnet,
    makeLicId,
  };
}

async function syncMyLicensesFromServer() {
  try {
    const res = await nui("getMyLicenses", {});
    if (res && res.ok) {
      if (Array.isArray(res.customDefinitions)) {
        window.DPMdtLicensesCatalog?.setCustomDefinitions(res.customDefinitions);
      }
      licServerRecords = res.licenses && typeof res.licenses === "object" ? res.licenses : {};
      const licState = getLicensesState();
      const ownedBadge = document.getElementById("lic-wallet-tab-badge");
      if (ownedBadge) ownedBadge.textContent = String(licState.ownedSet.size);
      if (licActivePage === "wallet") renderOwnedLicensesGrid(licState);
      renderPendingLicensesGrid(licState);
    }
  } catch {
    // fallback silencioso a datos locales
  }
}

function renderPointsSegmentsHtml(pts, total = 12) {
  const safePts = Math.max(0, Math.min(total, pts));
  const cells = [];
  for (let i = 0; i < total; i++) {
    let cls = "lic-v5-pts-bar-cell";
    if (i < safePts) {
      cls += " is-on";
      if (safePts <= 3) cls += " is-crit";
      else if (safePts <= 6) cls += " is-warn";
    }
    cells.push(`<span class="${cls}"></span>`);
  }
  return `<div class="lic-v5-pts-bars">${cells.join("")}</div>`;
}

function renderOwnedLicensesGrid(licState) {
  const grid = document.getElementById("lic-owned-grid");
  if (!grid) return;

  const ownedItems = (licState.catalog || LICENSES_CATALOG).filter((item) => {
    if (!licState.ownedSet.has(item.id)) return false;
    if (licWalletFilter === "driving") return item.group === "driving";
    if (licWalletFilter === "business") return item.group === "business";
    if (licWalletFilter === "property") return item.group === "property";
    if (licWalletFilter === "special") return item.group === "special";
    return true;
  });

  if (!ownedItems.length) {
    grid.innerHTML = `
        <div class="gallery-empty" data-dp-style="dp-licencias-grid-column-1-1">
          <span class="ui-icon" data-iconify="id-badge"></span>
          <p>No tienes licencias de este filtro en tu cartera todavía.</p>
        </div>`;
    renderCameraIcons();
    return;
  }

  grid.innerHTML = ownedItems
    .map((item) => {
      const licId = licState.makeLicId(item.id);
      const pts = item.pointsKey ? licState.pointsByCarnet[item.pointsKey] : null;
      const isSuspended = item.pointsKey && pts <= 0;
      const statusText = isSuspended ? "SUSPENDIDA" : "EN VIGOR";

      if (item.simple) {
        return `
            <article class="lic-v5-card" data-lic-owned-id="${esc(item.id)}">
              <span class="lic-v5-card-watermark" aria-hidden="true">${iconifySvg(item.icon)}</span>
              <div class="lic-v5-card-head">
                <div class="lic-v5-card-identity">
                  <span class="lic-v5-card-icon">${iconifySvg(item.icon)}</span>
                  <div class="lic-v5-card-title-wrap">
                    <span class="lic-v5-eyebrow">${esc(item.shortTag)}</span>
                    <h4>${esc(item.name)}</h4>
                  </div>
                </div>
                <span class="lic-v5-status-chip">${esc(statusText)}</span>
              </div>
              <div class="lic-v5-card-meta-box">
                <div class="lic-v5-meta-line">
                  <span><span class="ui-icon" data-iconify="hash"></span>ID Licencia</span>
                  <strong>${esc(licId)}</strong>
                </div>
                <div class="lic-v5-meta-line">
                  <span><span class="ui-icon" data-iconify="map-pin"></span>Ámbito</span>
                  <strong>${esc(item.category)}</strong>
                </div>
              </div>
              <div class="lic-v5-card-foot">
                <span class="lic-v5-card-id-code">${esc(licState.fullName)}</span>
                <span class="lic-v5-card-cta">Ver ficha <span class="ui-icon" data-iconify="chevron-right"></span></span>
              </div>
            </article>`;
      }

      const ptsBlock = item.pointsKey
        ? `
            <div class="lic-v5-pts-mini">
              <div class="lic-v5-pts-mini-head">
                <span>PUNTOS DE ESTE CARNET</span>
                <strong>${pts}/12 pts</strong>
              </div>
              ${renderPointsSegmentsHtml(pts, 12)}
            </div>`
        : `
            <div class="lic-v5-card-meta-box">
              <div class="lic-v5-meta-line">
                <span><span class="ui-icon" data-iconify="shield-check"></span>Titular</span>
                <strong>${esc(licState.fullName)}</strong>
              </div>
              <div class="lic-v5-meta-line">
                <span><span class="ui-icon" data-iconify="hash"></span>Citizen</span>
                <strong>${esc(licState.citizenId)}</strong>
              </div>
            </div>`;

      return `
          <article class="lic-v5-card" data-lic-owned-id="${esc(item.id)}">
            <span class="lic-v5-card-watermark" aria-hidden="true">${iconifySvg(item.icon)}</span>
            <div class="lic-v5-card-head">
              <div class="lic-v5-card-identity">
                <span class="lic-v5-card-icon">${iconifySvg(item.icon)}</span>
                <div class="lic-v5-card-title-wrap">
                  <span class="lic-v5-eyebrow">${esc(item.shortTag)}</span>
                  <h4>${esc(item.name)}</h4>
                </div>
              </div>
              <span class="lic-v5-status-chip${isSuspended ? " is-alert" : ""}">${esc(statusText)}</span>
            </div>

            <div class="lic-v5-card-meta-box">
              <div class="lic-v5-meta-line">
                <span><span class="ui-icon" data-iconify="hash"></span>ID Comprobación</span>
                <strong>${esc(licId)}</strong>
              </div>
              <div class="lic-v5-meta-line">
                <span><span class="ui-icon" data-iconify="check"></span>Vigencia</span>
                <strong>${esc(statusText)}</strong>
              </div>
            </div>

            ${ptsBlock}

            <div class="lic-v5-card-foot">
              <span class="lic-v5-card-id-code">CITIZEN · ${esc(licState.citizenId)}</span>
              <span class="lic-v5-card-cta">Detalles <span class="ui-icon" data-iconify="chevron-right"></span></span>
            </div>
          </article>`;
    })
    .join("");

  renderCameraIcons();
}

function renderPendingLicensesGrid(licState) {
  const grid = document.getElementById("lic-pending-grid");
  const pillEl = document.getElementById("lic-pending-count-pill");
  const tabBadge = document.getElementById("lic-pending-tab-badge");
  const topPending = document.getElementById("lic-topbar-pending");

  const pendingItems = (licState.catalog || LICENSES_CATALOG).filter((item) => !licState.ownedSet.has(item.id));
  if (pillEl) pillEl.textContent = `${pendingItems.length} pendientes`;
  if (tabBadge) tabBadge.textContent = String(pendingItems.length);
  if (topPending) topPending.textContent = String(pendingItems.length);

  if (!grid) return;

  if (!pendingItems.length) {
    grid.innerHTML = `
        <div class="gallery-empty" data-dp-style="dp-licencias-grid-column-1-1">
          <span class="ui-icon" data-iconify="check"></span>
          <p>Ya dispones de todas las licencias y documentos en tu cartera.</p>
        </div>`;
    renderCameraIcons();
    return;
  }

  grid.innerHTML = pendingItems
    .map((item) => {
      const stepsHtml = item.simple
        ? `
            <div class="lic-v5-step">
              <span class="ui-icon" data-iconify="info-circle"></span>
              <span>Trámite directo en punto autorizado</span>
            </div>`
        : item.obtainSteps
            .map(
              (st) => `
                  <div class="lic-v5-step">
                    <span class="ui-icon" data-iconify="check"></span>
                    <span>${esc(st)} · Pendiente</span>
                  </div>`,
            )
            .join("");

      return `
          <article class="lic-v5-pending-card" data-lic-pending-id="${esc(item.id)}">
            <div class="lic-v5-pending-top">
              <span class="lic-v5-cat">${esc(item.category)}</span>
              <span class="lic-v5-price">${esc(item.costLabel)}</span>
            </div>

            <div class="lic-v5-pending-title-row">
              <span class="lic-v5-pending-icon">${iconifySvg(item.icon)}</span>
              <h4>${esc(item.name)}</h4>
            </div>

            <div class="lic-v5-location-box">
              <span class="ui-icon" data-iconify="map-pin"></span>
              <div>
                <span>DÓNDE CONSEGUIRLA</span>
                <strong>${esc(item.obtainLocation)}</strong>
              </div>
            </div>

            <div class="lic-v5-exam-steps">${stepsHtml}</div>

            <p class="lic-v5-pending-desc">${esc(item.notes)}</p>

            <div class="lic-v5-pending-foot">
              <span>${esc(item.obtainNpc)}</span>
              <span class="lic-v5-card-cta">Ver detalles <span class="ui-icon" data-iconify="chevron-right"></span></span>
            </div>
          </article>`;
    })
    .join("");

  renderCameraIcons();
}

function openOwnedLicenseModal(itemId) {
  const licState = getLicensesState();
  const item = (licState.catalog || LICENSES_CATALOG).find((x) => x.id === itemId);
  const modal = document.getElementById("lic-detail-modal");
  const bodyEl = document.getElementById("lic-modal-body");
  if (!item || !modal || !bodyEl) return;

  licInspectedOwnedId = item.id;
  const licId = licState.makeLicId(item.id);
  const pts = item.pointsKey ? licState.pointsByCarnet[item.pointsKey] : null;
  const isSuspended = item.pointsKey && pts <= 0;
  const statusLabel = isSuspended ? "SUSPENDIDA · SIN PUNTOS" : "EN VIGOR · VERIFICADA";

  const iconWrap = document.getElementById("lic-modal-icon");
  const eyebrowEl = document.getElementById("lic-modal-eyebrow");
  const titleEl = document.getElementById("lic-modal-title");
  if (iconWrap) iconWrap.innerHTML = iconifySvg(item.icon);
  if (eyebrowEl) eyebrowEl.textContent = `${item.category} · ${item.shortTag}`;
  if (titleEl) titleEl.textContent = item.name;

  if (item.simple) {
    bodyEl.innerHTML = `
        <div class="lic-v5-police-check-box">
          <div class="lic-v5-police-id-block">
            <span>ID DE LICENCIA (COMPROBACIÓN POLICIAL)</span>
            <strong>${esc(licId)}</strong>
          </div>
          <span class="lic-v5-status-chip">${esc(statusLabel)}</span>
        </div>

        <div class="lic-v5-detail-table">
          <div class="lic-v5-detail-row"><span>Titular</span><strong>${esc(licState.fullName)}</strong></div>
          <div class="lic-v5-detail-row"><span>ID / Citizen</span><strong>${esc(licState.citizenId)}</strong></div>
          <div class="lic-v5-detail-row"><span>Estado</span><strong>${esc(statusLabel)}</strong></div>
          <div class="lic-v5-detail-row"><span>Ámbito</span><strong>${esc(item.restrictions)}</strong></div>
        </div>

        <p class="lic-v5-modal-note">${esc(item.notes)}</p>`;
  } else {
    const pointsHtml = item.pointsKey
      ? (() => {
          const segs = [];
          for (let i = 0; i < 12; i++) {
            let c = "lic-v5-points-seg";
            if (i < pts) {
              c += " filled";
              if (pts <= 3) c += " crit";
              else if (pts <= 6) c += " warn";
            }
            segs.push(`<span class="${c}"></span>`);
          }
          return `
              <div class="lic-v5-points-panel">
                <div class="lic-v5-points-top">
                  <strong>Puntos restantes de este carnet (${esc(item.name)})</strong>
                  <span>${pts} / 12 pts</span>
                </div>
                <div class="lic-v5-points-segments">${segs.join("")}</div>
                <p class="lic-v5-modal-note">${
                  pts <= 0
                    ? "Este carnet ha agotado sus puntos. Acude a comisaría o al centro correspondiente para regularizarlo."
                    : pts <= 6
                      ? "Atención: saldo de puntos reducido en este carnet."
                      : "Saldo de puntos en regla para circular."
                }</p>
              </div>`;
        })()
      : "";

    bodyEl.innerHTML = `
        <div class="lic-v5-police-check-box">
          <div class="lic-v5-police-id-block">
            <span>ID DE LICENCIA (COMPROBACIÓN POLICIAL)</span>
            <strong>${esc(licId)}</strong>
          </div>
          <span class="lic-v5-status-chip${isSuspended ? " is-alert" : ""}">${esc(statusLabel)}</span>
        </div>

        ${pointsHtml}

        <div class="lic-v5-detail-table">
          <div class="lic-v5-detail-row"><span>Titular</span><strong>${esc(licState.fullName)}</strong></div>
          <div class="lic-v5-detail-row"><span>ID / Citizen</span><strong>${esc(licState.citizenId)}</strong></div>
          <div class="lic-v5-detail-row"><span>Vigencia</span><strong>${esc(statusLabel)}</strong></div>
          <div class="lic-v5-detail-row"><span>Caducidad / Revisión</span><strong>${esc(item.expiryLabel)}</strong></div>
          <div class="lic-v5-detail-row"><span>Alcance / Categoría</span><strong>${esc(item.restrictions)}</strong></div>
          <div class="lic-v5-detail-row"><span>Ubicación de trámite</span><strong>${esc(item.obtainLocation)}</strong></div>
        </div>

        <p class="lic-v5-modal-note">${esc(item.notes)}</p>`;
  }

  modal.hidden = false;
  renderCameraIcons();
}

function openPendingLicenseModal(itemId) {
  const licState = getLicensesState();
  const item = (licState.catalog || LICENSES_CATALOG).find((x) => x.id === itemId);
  const modal = document.getElementById("lic-guide-modal");
  const bodyEl = document.getElementById("lic-guide-body");
  if (!item || !modal || !bodyEl) return;

  licInspectedPendingId = item.id;
  const iconWrap = document.getElementById("lic-guide-icon");
  const eyebrowEl = document.getElementById("lic-guide-eyebrow");
  const titleEl = document.getElementById("lic-guide-title");
  if (iconWrap) iconWrap.innerHTML = iconifySvg(item.icon);
  if (eyebrowEl) eyebrowEl.textContent = `POR SACAR · ${item.category}`;
  if (titleEl) titleEl.textContent = item.name;

  bodyEl.innerHTML = `
      <div class="lic-v5-police-check-box">
        <div class="lic-v5-police-id-block">
          <span>UBICACIÓN DONDE SE CONSIGUE</span>
          <strong>${esc(item.obtainLocation)}</strong>
        </div>
        <span class="lic-v5-status-chip">${esc(item.costLabel)}</span>
      </div>

      <div class="lic-v5-detail-table">
        <div class="lic-v5-detail-row"><span>Cómo se obtiene</span><strong>${esc(item.obtainSteps.join(" + "))}</strong></div>
        <div class="lic-v5-detail-row"><span>Atención en puesto</span><strong>${esc(item.obtainNpc)}</strong></div>
        <div class="lic-v5-detail-row"><span>Coste / Trámite</span><strong>${esc(item.costLabel)}</strong></div>
        <div class="lic-v5-detail-row"><span>Cobertura</span><strong>${esc(item.restrictions)}</strong></div>
      </div>

      <p class="lic-v5-modal-note">${esc(item.notes)}</p>`;

  modal.hidden = false;
  renderCameraIcons();
}

function closeLicenseModals() {
  licInspectedOwnedId = null;
  licInspectedPendingId = null;
  document.getElementById("lic-detail-modal")?.setAttribute("hidden", "");
  document.getElementById("lic-guide-modal")?.setAttribute("hidden", "");
}

function setLicensesPage(pageName) {
  licActivePage = pageName === "pending" ? "pending" : "wallet";
  const licensesScreen = document.getElementById("licenses-app");
  if (!licensesScreen) return;

  licensesScreen.querySelectorAll("[data-lic-page]").forEach((tab) => {
    const active = tab.dataset.licPage === licActivePage;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  const pWallet = document.getElementById("lic-page-wallet");
  const pPending = document.getElementById("lic-page-pending");
  if (pWallet) pWallet.hidden = licActivePage !== "wallet";
  if (pPending) pPending.hidden = licActivePage !== "pending";

  const licState = getLicensesState();
  if (licActivePage === "wallet") {
    renderOwnedLicensesGrid(licState);
  } else {
    renderPendingLicensesGrid(licState);
  }
}

function openLicensesApp() {
  if (!state.hasBooted || state.booting || phone.hidden) return;
  hideOverlayApps();
  state.screen = "licenses";
  saveUiState();

  desktopScreen.hidden = true;

  const licensesScreen = document.getElementById("licenses-app");
  licensesScreen.hidden = false;
  homeButton.hidden = false;

  const licState = getLicensesState();
  const holderChip = document.getElementById("lic-holder-chip");
  if (holderChip) {
    holderChip.textContent = `${licState.fullName.toUpperCase()} · ${licState.citizenId}`;
  }

  const ownedCount = licState.ownedSet.size;
  const pendingCount = (licState.catalog || LICENSES_CATALOG).length - ownedCount;
  const ownedBadge = document.getElementById("lic-wallet-tab-badge");
  const topOwned = document.getElementById("lic-topbar-owned");
  const topPending = document.getElementById("lic-topbar-pending");
  if (ownedBadge) ownedBadge.textContent = String(ownedCount);
  if (topOwned) topOwned.textContent = String(ownedCount);
  if (topPending) topPending.textContent = String(pendingCount);

  if (!licensesScreen.dataset.licV5Bound) {
    licensesScreen.dataset.licV5Bound = "1";

    licensesScreen.querySelectorAll("[data-lic-page]").forEach((tab) => {
      tab.addEventListener("click", () => setLicensesPage(tab.dataset.licPage));
    });

    licensesScreen.querySelectorAll("[data-lic-wallet-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        licWalletFilter = btn.dataset.licWalletFilter || "all";
        licensesScreen.querySelectorAll("[data-lic-wallet-filter]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        renderOwnedLicensesGrid(getLicensesState());
      });
    });

    document.getElementById("lic-go-pending-btn")?.addEventListener("click", () => {
      setLicensesPage("pending");
    });

    document.getElementById("lic-owned-grid")?.addEventListener("click", (e) => {
      const card = e.target.closest("[data-lic-owned-id]");
      if (card) openOwnedLicenseModal(card.dataset.licOwnedId);
    });

    document.getElementById("lic-pending-grid")?.addEventListener("click", (e) => {
      const card = e.target.closest("[data-lic-pending-id]");
      if (card) openPendingLicenseModal(card.dataset.licPendingId);
    });

    document.getElementById("lic-modal-close")?.addEventListener("click", closeLicenseModals);
    document.getElementById("lic-modal-done")?.addEventListener("click", closeLicenseModals);
    document.getElementById("lic-guide-close")?.addEventListener("click", closeLicenseModals);
    document
      .getElementById("lic-guide-close-btn")
      ?.addEventListener("click", closeLicenseModals);

    document.getElementById("lic-detail-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "lic-detail-modal") closeLicenseModals();
    });
    document.getElementById("lic-guide-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "lic-guide-modal") closeLicenseModals();
    });

    document.getElementById("lic-modal-share")?.addEventListener("click", () => {});
    document.getElementById("lic-guide-share")?.addEventListener("click", () => {});

    document.getElementById("lic-modal-copy-id")?.addEventListener("click", () => {
      if (!licInspectedOwnedId) return;
      const st = getLicensesState();
      const code = st.makeLicId(licInspectedOwnedId);
      navigator.clipboard?.writeText(code).catch(() => {});
      showNotification({
        appName: "Licencias",
        icon: "copy",
        title: "ID copiado",
        message: `Código ${code} copiado para comprobación policial.`,
        duration: 2500,
      });
    });

    document.getElementById("lic-guide-gps-btn")?.addEventListener("click", () => {
      if (!licInspectedPendingId) return;
      const item = (getLicensesState().catalog || LICENSES_CATALOG).find((x) => x.id === licInspectedPendingId);
      if (!item) return;
      nui("setLicenseWaypoint", { id: item.id, location: item.obtainLocation }).catch(
        () => {},
      );
      showNotification({
        appName: "Licencias",
        icon: "map-pin",
        title: "Ubicación marcada",
        message: `${item.obtainLocation} (${item.obtainNpc}).`,
        duration: 3000,
      });
    });
  }

  renderCameraIcons();
  setLicensesPage("wallet");
  renderPendingLicensesGrid(licState);
  syncMyLicensesFromServer();
}

window.addEventListener("message", ({ data }) => {
  if (data && data.action === "licensesUpdated") {
    syncMyLicensesFromServer();
  }
});

// Registro de la app en el escritorio (lo lee launchApp en script.js)
(window.DP_APP_HANDLERS ||= {}).licenses = openLicensesApp;

(window.DP_APP_STATE_HANDLERS ||= {}).licenses = {
  persist() {
    const licEl = document.getElementById("licenses-app");
    const bodyEl = licEl?.querySelector(".lic-v3-body");
    writeDeepAppState("licenses", {
      page: licActivePage,
      walletFilter: licWalletFilter,
      detailModalId: licInspectedOwnedId,
      guideModalId: licInspectedPendingId,
      scrollTop: bodyEl ? bodyEl.scrollTop : 0,
      scrolls: collectScrollsForContainer(licEl),
    });
  },
  restore(saved) {
    setTimeout(() => {
      if (saved.walletFilter) {
        licWalletFilter = saved.walletFilter;
        document
          .getElementById("licenses-app")
          ?.querySelectorAll("[data-lic-wallet-filter]")
          .forEach((button) =>
            button.classList.toggle("active", button.dataset.licWalletFilter === licWalletFilter),
          );
      }
      setLicensesPage(saved.page === "pending" ? "pending" : "wallet");
      if (saved.detailModalId) openOwnedLicenseModal(saved.detailModalId);
      else if (saved.guideModalId) openPendingLicenseModal(saved.guideModalId);

      const bodyEl = document.querySelector("#licenses-app .lic-v3-body");
      if (bodyEl && typeof saved.scrollTop === "number") {
        requestAnimationFrame(() => {
          bodyEl.scrollTop = saved.scrollTop;
        });
      }
      applyScrollsToContainer(document.getElementById("licenses-app"), saved.scrolls);
    }, 35);
  },
  captureRecent() {
    const page = licActivePage || "wallet";
    const filterLabel =
      page === "wallet"
        ? licWalletFilter === "driving"
          ? "Conducción"
          : licWalletFilter === "special"
            ? "Especiales / ID"
            : "Todo"
        : "Por sacar";
    return {
      page,
      walletFilter: licWalletFilter || "all",
      label: page === "wallet" ? `Cartera · ${filterLabel}` : "Por sacar",
    };
  },
  restoreRecent(substate) {
    setTimeout(() => {
      if (substate.walletFilter) {
        licWalletFilter = substate.walletFilter;
        document
          .getElementById("licenses-app")
          ?.querySelectorAll("[data-lic-wallet-filter]")
          .forEach((button) =>
            button.classList.toggle("active", button.dataset.licWalletFilter === licWalletFilter),
          );
      }
      setLicensesPage(substate.page === "pending" ? "pending" : "wallet");
    }, 15);
  },
};

(window.DP_APP_LIFECYCLE_HANDLERS ||= {}).licenses = {
  isOverlayOpen: () => state.screen === "licenses",
};

document.addEventListener("click", (e) => {
  if (!state.hasBooted || !e.target.closest("[data-lic-page], [data-lic-wallet-filter]"))
    return;
  setTimeout(() => persistAppSnapshot("licenses"), 30);
});
