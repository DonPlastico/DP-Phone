

/* HTML templates moved from index.html. */
(()=>{
  const files_app_root = document.getElementById("files-app");
  if (!files_app_root) throw new Error("Missing HTML root #files-app");
  files_app_root.innerHTML = [
    "          <header class=\"files-topbar\">",
    "            <div class=\"files-brand\">",
    "              <div class=\"files-brand-badge\" data-iconify=\"folder\" aria-hidden=\"true\"></div>",
    "              <div class=\"files-brand-copy\">",
    "                <span class=\"files-eyebrow\">IFRUIT OS · GESTOR DOCUMENTAL</span>",
    "                <div class=\"files-title-line\">",
    "                  <h2>Archivos</h2>",
    "                  <span class=\"files-chip\" id=\"files-total-chip\">0 archivos</span>",
    "                </div>",
    "              </div>",
    "            </div>",
    "",
    "            <nav class=\"files-tabs\" role=\"tablist\" aria-label=\"Secciones de Archivos\">",
    "              <button",
    "                type=\"button\"",
    "                class=\"files-tab active\"",
    "                role=\"tab\"",
    "                aria-selected=\"true\"",
    "                data-files-page=\"explorer\">",
    "                <span class=\"ui-icon\" data-iconify=\"folder\"></span>",
    "                <span>Explorador</span>",
    "              </button>",
    "              <button",
    "                type=\"button\"",
    "                class=\"files-tab\"",
    "                role=\"tab\"",
    "                aria-selected=\"false\"",
    "                data-files-page=\"drafts\">",
    "                <span class=\"ui-icon\" data-iconify=\"edit\"></span>",
    "                <span>Borradores</span>",
    "                <span class=\"files-tab-badge\" id=\"files-drafts-badge\">0</span>",
    "              </button>",
    "              <button",
    "                type=\"button\"",
    "                class=\"files-tab\"",
    "                role=\"tab\"",
    "                aria-selected=\"false\"",
    "                data-files-page=\"printer\">",
    "                <span class=\"ui-icon\" data-iconify=\"printer\"></span>",
    "                <span>Impresora</span>",
    "                <span class=\"files-tab-badge\" id=\"files-queue-badge\">0</span>",
    "              </button>",
    "            </nav>",
    "",
    "            <div class=\"files-topbar-right\">",
    "              <div class=\"expandable-search files-search-box\" id=\"files-search-container\">",
    "                <span class=\"ui-icon search-icon\" data-iconify=\"search\"></span>",
    "                <input",
    "                  id=\"files-search-input\"",
    "                  type=\"text\"",
    "                  placeholder=\"Buscar por título, código o texto…\"",
    "                  autocomplete=\"off\" />",
    "                <button",
    "                  type=\"button\"",
    "                  class=\"clear-search-btn\"",
    "                  tabindex=\"-1\"",
    "                  title=\"Borrar\"",
    "                  aria-label=\"Borrar búsqueda\">",
    "                  <span class=\"ui-icon\" data-iconify=\"x\"></span>",
    "                </button>",
    "              </div>",
    "",
    "              <button type=\"button\" class=\"files-new-btn\" id=\"files-btn-new-doc\">",
    "                <span class=\"ui-icon\" data-iconify=\"file-plus\"></span>",
    "                <span>Nuevo</span>",
    "              </button>",
    "            </div>",
    "          </header>",
    "",
    "          <div class=\"files-body\">",
    "            <!-- PÁGINA 1: EXPLORADOR (BARRA LATERAL ÚNICA A LA IZQUIERDA + REJILLA A ANCHO/ALTO COMPLETO) -->",
    "            <div class=\"files-page\" id=\"files-page-explorer\">",
    "              <div class=\"files-kpis-row\" id=\"files-kpis-row\"></div>",
    "",
    "              <div class=\"files-workspace-grid\">",
    "                <aside class=\"files-sidebar-col\">",
    "                  <div class=\"files-sidebar-block\">",
    "                    <div class=\"files-sec-head\">",
    "                      <span class=\"files-eyebrow\">VISTA Y TIPOS</span>",
    "                    </div>",
    "                    <div class=\"files-nav-list\" id=\"files-type-nav\"></div>",
    "                  </div>",
    "",
    "                  <div class=\"files-sidebar-block\">",
    "                    <div class=\"files-sec-head\">",
    "                      <span class=\"files-eyebrow\">CARPETAS</span>",
    "                      <button type=\"button\" class=\"files-mini-btn\" id=\"files-btn-new-folder\">",
    "                        <span class=\"ui-icon\" data-iconify=\"folder-plus\"></span>",
    "                        <span>Carpeta</span>",
    "                      </button>",
    "                    </div>",
    "                    <div class=\"files-folders-list\" id=\"files-folders-list\"></div>",
    "                  </div>",
    "                </aside>",
    "",
    "                <main class=\"files-docs-col\">",
    "                  <div class=\"files-sec-head\">",
    "                    <div>",
    "                      <span class=\"files-eyebrow\" id=\"files-current-scope-eyebrow\"",
    "                        >EXPLORACIÓN</span",
    "                      >",
    "                      <h3 id=\"files-current-folder-label\">Todos los archivos</h3>",
    "                    </div>",
    "                    <span class=\"files-count-label\" id=\"files-filtered-count\"",
    "                      >0 elementos</span",
    "                    >",
    "                  </div>",
    "                  <div class=\"files-docs-grid\" id=\"files-docs-grid\"></div>",
    "                </main>",
    "              </div>",
    "            </div>",
    "",
    "            <!-- PÁGINA 2: BORRADORES DEDICADOS -->",
    "            <div class=\"files-page\" id=\"files-page-drafts\" hidden>",
    "              <div class=\"files-sec-head\">",
    "                <div>",
    "                  <span class=\"files-eyebrow\">DOCUMENTOS Y CONTRATOS EN PREPARACIÓN</span>",
    "                  <h3>Borradores</h3>",
    "                </div>",
    "                <span class=\"files-pill\" id=\"files-drafts-count-pill\">0 borradores</span>",
    "              </div>",
    "              <div class=\"files-docs-grid\" id=\"files-drafts-grid\"></div>",
    "            </div>",
    "",
    "            <!-- PÁGINA 3: IMPRESORA CERCANA (GTA V PROP) E HISTORIAL -->",
    "            <div class=\"files-page\" id=\"files-page-printer\" hidden>",
    "              <div class=\"files-printer-banner\" id=\"files-printer-status-card\">",
    "                <div class=\"files-printer-banner-left\">",
    "                  <span class=\"files-printer-icon\" data-iconify=\"printer\"></span>",
    "                  <div>",
    "                    <span class=\"files-eyebrow\">ENLACE FÍSICO GTA V · PROP IMPRESORA</span>",
    "                    <h3 id=\"files-printer-status-title\">Comprobando impresora cercana…</h3>",
    "                    <p id=\"files-printer-status-desc\">",
    "                      Acércate a un prop de impresora en el mundo para enviar documentos a",
    "                      papel (pendiente de entregar ítem físico en inventario).",
    "                    </p>",
    "                  </div>",
    "                </div>",
    "                <div class=\"files-printer-banner-actions\">",
    "                  <button",
    "                    type=\"button\"",
    "                    class=\"files-btn-secondary\"",
    "                    id=\"files-btn-check-printer\">",
    "                    <span class=\"ui-icon\" data-iconify=\"refresh\"></span>",
    "                    <span>Buscar impresora</span>",
    "                  </button>",
    "                </div>",
    "              </div>",
    "",
    "              <div class=\"files-printer-grid\">",
    "                <div class=\"files-printer-col\">",
    "                  <div class=\"files-sec-head\">",
    "                    <span class=\"files-eyebrow\">LISTOS PARA ENVIAR A IMPRESORA</span>",
    "                    <span class=\"files-count-label\">1 clic para imprimir</span>",
    "                  </div>",
    "                  <div class=\"files-print-queue-list\" id=\"files-print-queue-list\"></div>",
    "                </div>",
    "",
    "                <div class=\"files-printer-col\">",
    "                  <div class=\"files-sec-head\">",
    "                    <span class=\"files-eyebrow\">REGISTRO DE IMPRESIONES</span>",
    "                    <span class=\"files-count-label\" id=\"files-printed-history-count\"",
    "                      >0 impresos</span",
    "                    >",
    "                  </div>",
    "                  <div",
    "                    class=\"files-printed-history-list\"",
    "                    id=\"files-printed-history-list\"></div>",
    "                </div>",
    "              </div>",
    "            </div>",
    "          </div>",
    "",
    "          <!-- MODAL AMPLIO DE VISOR / EDITOR / NUEVA CARPETA -->",
    "          <div class=\"files-modal-backdrop\" id=\"files-doc-modal\" hidden>",
    "            <div",
    "              class=\"files-modal-card\"",
    "              role=\"dialog\"",
    "              aria-modal=\"true\"",
    "              aria-labelledby=\"files-modal-title\">",
    "              <header class=\"files-modal-header\">",
    "                <div>",
    "                  <span class=\"files-eyebrow\" id=\"files-modal-eyebrow\">DOCUMENTO</span>",
    "                  <h3 id=\"files-modal-title\">Detalle del archivo</h3>",
    "                </div>",
    "                <button",
    "                  type=\"button\"",
    "                  class=\"files-modal-close\"",
    "                  id=\"files-modal-close\"",
    "                  aria-label=\"Cerrar\">",
    "                  <span class=\"ui-icon\" data-iconify=\"x\"></span>",
    "                </button>",
    "              </header>",
    "",
    "              <div class=\"files-modal-body\" id=\"files-modal-body\"></div>",
    "",
    "              <footer class=\"files-modal-footer\" id=\"files-modal-footer\"></footer>",
    "            </div>",
    "          </div>",
    "",
    "          <!-- MODAL DE CONFIRMACIÓN DE BORRADO -->",
    "          <div class=\"files-modal-backdrop\" id=\"files-confirm-modal\" hidden>",
    "            <div",
    "              class=\"files-modal-card files-confirm-card\"",
    "              role=\"dialog\"",
    "              aria-modal=\"true\"",
    "              aria-labelledby=\"files-confirm-title\">",
    "              <header class=\"files-modal-header\">",
    "                <div>",
    "                  <span class=\"files-eyebrow\">CONFIRMACIÓN REQUERIDA</span>",
    "                  <h3 id=\"files-confirm-title\">Eliminar archivo</h3>",
    "                </div>",
    "                <button",
    "                  type=\"button\"",
    "                  class=\"files-modal-close\"",
    "                  id=\"files-confirm-close\"",
    "                  aria-label=\"Cerrar\">",
    "                  <span class=\"ui-icon\" data-iconify=\"x\"></span>",
    "                </button>",
    "              </header>",
    "",
    "              <div class=\"files-modal-body\" id=\"files-confirm-body\"></div>",
    "",
    "              <footer class=\"files-modal-footer\">",
    "                <button type=\"button\" class=\"files-btn-secondary\" id=\"files-confirm-cancel\">",
    "                  Cancelar",
    "                </button>",
    "                <button type=\"button\" class=\"files-btn-danger\" id=\"files-confirm-accept\">",
    "                  <span class=\"ui-icon\" data-iconify=\"trash\"></span>",
    "                  <span>Sí, eliminar</span>",
    "                </button>",
    "              </footer>",
    "            </div>",
    "          </div>",
    "        ",
  ].join("\n");
})();

// ==========================================
// ARCHIVOS (files) — GESTOR DOCUMENTAL, BORRADORES, ARCHIVO E IMPRESORA
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "files",
  cat: "Productividad",
  name: "Archivos",
  icon: "folder",
  c: ["#f8cc70", "#dc8a32"],
  desc: "Documentos, PDFs, contratos, borradores e impresión",
  size: 80, // ~80 MB
});

(function initFilesApp() {
  const STORAGE_PREFIX = "dpPhone.filesApp.v2.";

  const TYPE_META = {
    contract: { label: "CONTRATO", icon: "file-text" },
    pdf: { label: "PDF", icon: "file-report" },
    doc: { label: "DOCUMENTO", icon: "notes" },
  };

  const SECTORS = [
    { id: "inmobiliaria", label: "Inmobiliaria" },
    { id: "motor", label: "Motor y Taller" },
    { id: "legal", label: "Legal y Civil" },
    { id: "negocios", label: "Empresas" },
    { id: "eventos", label: "Seguridad y Eventos" },
  ];

  const TEMPLATES_BY_SECTOR = {
    inmobiliaria: [
      {
        id: "lease_home",
        label: "Alquiler Vivienda",
        title: "Contrato de Arrendamiento de Vivienda",
        type: "contract",
        content:
          "CONTRATO DE ARRENDAMIENTO DE VIVIENDA\n\nArrendador: ______________________ (DNI/ID: ________)\nArrendatario: ___________________ (DNI/ID: ________)\nInmueble: _______________________ (Zona: ______)\nRenta mensual: $_________________ | Fianza: $_____\n\nCláusulas:\n1. Destino exclusivo a vivienda habitual.\n2. Prohibidas obras estructurales sin autorización escrita.\n3. Entrega de llaves y revisión de inventario al inicio.",
      },
      {
        id: "lease_local",
        label: "Traspaso de Local",
        title: "Contrato de Traspaso de Local Comercial",
        type: "contract",
        content:
          "CONTRATO DE TRASPASO DE LOCAL COMERCIAL\n\nCedente: ________________________ (ID: ________)\nCesionario: _____________________ (ID: ________)\nLocal / Negocio: ________________ (Ubicación: ___)\nImporte del traspaso: $___________\n\nCondiciones:\n- Incluye fondo de comercio y mobiliario inventariado.\n- Sujeto a normativas vigentes del municipio.",
      },
      {
        id: "pdf_inventory",
        label: "PDF Inventario Inmueble",
        title: "Acta e Inventario de Entrega.pdf",
        type: "pdf",
        content:
          "ACTA DE ENTREGA E INVENTARIO\n\nPropiedad: ______________________\nFecha / Hora: ___________________\nEstado general: _________________\n\nRelación de bienes y llaves entregadas:\n- ",
      },
    ],
    motor: [
      {
        id: "car_sale",
        label: "Compraventa Vehículo",
        title: "Contrato de Compraventa de Vehículo",
        type: "contract",
        content:
          "CONTRATO DE COMPRAVENTA DE VEHÍCULO\n\nVendedor: _______________________ (ID: ________)\nComprador: ______________________ (ID: ________)\nModelo: _________________________ | Matrícula: ____\nPrecio acordado: $_______________\n\nCláusulas:\n- Transferencia de titularidad y entrega de llaves.\n- Estado mecánico revisado de mutuo acuerdo.",
      },
      {
        id: "car_rent",
        label: "Alquiler / Flota",
        title: "Acuerdo de Alquiler de Vehículo",
        type: "contract",
        content:
          "ACUERDO DE ALQUILER DE VEHÍCULO\n\nTitular / Empresa: _______________\nConductor autorizado: _____________ (Licencia: ____)\nVehículo y matrícula: _____________\nTarifa: $_______________________ | Depósito: $____\n\nDevolución en el mismo estado y repostado.",
      },
      {
        id: "pdf_budget",
        label: "PDF Presupuesto Taller",
        title: "Presupuesto de Mecánica y Chapa.pdf",
        type: "pdf",
        content:
          "PRESUPUESTO DE TALLER\n\nCliente: ________________________ | Vehículo: _____\nMano de obra y piezas:\n- \n\nTotal estimado: $________________",
      },
    ],
    legal: [
      {
        id: "power_attorney",
        label: "Poder Notarial",
        title: "Poder de Representación Legal",
        type: "contract",
        content:
          "PODER DE REPRESENTACIÓN\n\nOtorgante: ______________________ (ID: ________)\nRepresentante / Bufete: _________\nFacultades conferidas:\n- Gestión de trámites, defensa y comparecencias autorizadas.\n\nVigencia y revocación conforme a acuerdo.",
      },
      {
        id: "nda",
        label: "Acuerdo Confidencialidad",
        title: "Acuerdo de Confidencialidad (NDA)",
        type: "contract",
        content:
          "ACUERDO DE CONFIDENCIALIDAD\n\nParte reveladora: _________________\nParte receptora: _________________\n\nAmbas partes se comprometen a mantener en reserva la información compartida durante el periodo acordado.",
      },
      {
        id: "pdf_certificate",
        label: "PDF Certificado Oficial",
        title: "Certificado Administrativo.pdf",
        type: "pdf",
        content:
          "CERTIFICADO OFICIAL\n\nTitular: ________________________ (ID: ________)\nExpediente / Código: ____________\n\nObjeto de certificación:\n- ",
      },
    ],
    negocios: [
      {
        id: "supply_contract",
        label: "Contrato Suministro",
        title: "Contrato de Suministro Periódico",
        type: "contract",
        content:
          "CONTRATO DE SUMINISTRO\n\nProveedor: ______________________\nCliente: ________________________\nProductos / Lotes: _______________\nCondiciones de pago y entrega: ____",
      },
      {
        id: "partnership",
        label: "Acuerdo de Socios",
        title: "Acuerdo de Colaboración y Reparto",
        type: "contract",
        content:
          "ACUERDO DE COLABORACIÓN EMPRESARIAL\n\nSocios / Entidades: ______________\nAportaciones y responsabilidades:\n- \n\nReparto de beneficios acordado: ___%",
      },
      {
        id: "doc_minutes",
        label: "Acta de Reunión",
        title: "Acta de Reunión y Decisiones",
        type: "doc",
        content:
          "ACTA DE REUNIÓN\n\nAsistentes: _____________________\nPuntos tratados:\n1. \n2. \n\nAcuerdos adoptados:",
      },
    ],
    eventos: [
      {
        id: "security_contract",
        label: "Contrato Escolta / Seguridad",
        title: "Contrato de Servicios de Seguridad",
        type: "contract",
        content:
          "CONTRATO DE SERVICIOS DE SEGURIDAD\n\nContratante: ____________________\nProveedor / Agencia: _____________\nCobertura / Zona / Evento: _______\nDuración y tarifa: _______________",
      },
      {
        id: "event_permit",
        label: "Autorización de Evento",
        title: "Solicitud y Acta de Evento.pdf",
        type: "pdf",
        content:
          "DOCUMENTO DE EVENTO\n\nOrganizador: ____________________\nLugar y horario: ________________\nAforo estimado y medidas: _________",
      },
      {
        id: "doc_incident",
        label: "Parte de Incidencias",
        title: "Parte de Incidencias Operativas",
        type: "doc",
        content:
          "PARTE DE INCIDENCIAS\n\nResponsable: ____________________\nHora y ubicación: ________________\nHechos registrados:\n- ",
      },
    ],
  };

  function buildCustomSelectHtml(id, options, selectedValue) {
    const current =
      options.find((o) => String(o.value) === String(selectedValue)) || options[0];
    return `
      <div class="files-custom-select" data-custom-select-id="${esc(id)}" data-value="${esc(current ? current.value : "")}">
        <button type="button" class="files-custom-select-trigger" id="${esc(id)}">
          <span class="files-custom-select-label">${esc(current ? current.label : "")}</span>
          <span class="ui-icon" data-iconify="chevron-down"></span>
        </button>
        <div class="files-custom-select-menu" role="listbox">
          ${options
            .map(
              (o) => `
            <button type="button" class="files-custom-select-option ${String(o.value) === String(current?.value) ? "is-selected" : ""}" data-opt-value="${esc(o.value)}">
              ${esc(o.label)}
            </button>
          `,
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function getCustomSelectValue(id, fallback = "") {
    const wrap = document.querySelector(`.files-custom-select[data-custom-select-id="${id}"]`);
    return wrap ? wrap.dataset.value || fallback : fallback;
  }

  function setCustomSelectValue(id, nextVal) {
    const wrap = document.querySelector(`.files-custom-select[data-custom-select-id="${id}"]`);
    if (!wrap) return;
    const opt = Array.from(wrap.querySelectorAll(".files-custom-select-option")).find(
      (b) => b.dataset.optValue === String(nextVal),
    );
    if (!opt) return;
    wrap.dataset.value = opt.dataset.optValue || "";
    const lbl = wrap.querySelector(".files-custom-select-label");
    if (lbl) lbl.textContent = opt.textContent.trim();
    wrap.querySelectorAll(".files-custom-select-option").forEach((b) => {
      b.classList.toggle("is-selected", b === opt);
    });
  }

  function bindCustomSelects(root) {
    root.querySelectorAll(".files-custom-select").forEach((wrap) => {
      const trigger = wrap.querySelector(".files-custom-select-trigger");
      const menu = wrap.querySelector(".files-custom-select-menu");
      trigger?.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !wrap.classList.contains("is-open");
        root.querySelectorAll(".files-custom-select.is-open").forEach((other) => {
          other.classList.remove("is-open");
        });
        wrap.classList.toggle("is-open", willOpen);
      });
      menu?.querySelectorAll(".files-custom-select-option").forEach((optBtn) => {
        optBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const val = optBtn.dataset.optValue || "";
          wrap.dataset.value = val;
          const lbl = wrap.querySelector(".files-custom-select-label");
          if (lbl) lbl.textContent = optBtn.textContent.trim();
          menu.querySelectorAll(".files-custom-select-option").forEach((b) => {
            b.classList.toggle("is-selected", b === optBtn);
          });
          wrap.classList.remove("is-open");
        });
      });
    });
  }

  const defaultData = () => ({
    folders: [
      { id: "general", name: "General" },
      { id: "contracts", name: "Contratos" },
      { id: "legal", name: "Trámites y PDFs" },
    ],
    files: [
      {
        id: "doc_contrato_alquiler",
        title: "Contrato de Arrendamiento · Vinewood",
        type: "contract",
        folderId: "contracts",
        code: "CTR-LS-2026-001",
        updatedAt: "Hoy",
        pages: 2,
        draft: false,
        archived: false,
        content:
          "ACUERDO DE ARRENDAMIENTO DE INMUEBLE\n\nPartes: Arrendador y Arrendatario registrados en San Andreas.\nObjeto: Cesión de uso de vivienda/local con fianza acordada y vigencia renovable.\nCláusulas: Mantenimiento ordinario a cargo del ocupante; prohibidas actividades ilícitas en el inmueble.\n\nEstado de firma: Firmado digitalmente.",
      },
      {
        id: "doc_pdf_identidad",
        title: "Certificado de Residencia y Padrón.pdf",
        type: "pdf",
        folderId: "legal",
        code: "PDF-PAD-88412",
        updatedAt: "Ayer",
        pages: 1,
        draft: false,
        archived: false,
        content:
          "CERTIFICADO OFICIAL · REGISTRO MUNICIPAL\n\nDocumento en formato PDF listo para archivo o impresión física.\nAcredita domicilio y situación administrativa en el condado.\n\nVerificación: Código válido para trámites civiles y notariales.",
      },
      {
        id: "doc_borrador_acuerdo",
        title: "Borrador · Acuerdo de Suministro",
        type: "contract",
        folderId: "contracts",
        code: "BOR-SUM-104",
        updatedAt: "Hoy",
        pages: 1,
        draft: true,
        archived: false,
        content:
          "BORRADOR PENDIENTE DE REVISIÓN\n\n- Revisar cantidades y plazos de entrega con la otra parte.\n- Marcar como definitivo antes de imprimir en papel.",
      },
    ],
    printedHistory: [],
  });

  let filesState = defaultData();
  let activePage = "explorer";
  let activeTypeFilter = "all"; // 'all' | 'pdf' | 'contract' | 'doc' | 'drafts' | 'archived'
  let activeFolderId = "all";
  let searchQuery = "";
  let printerNearby = null;
  let lastPrinterLabel = "Sin comprobar";
  let pendingDeleteHandler = null;

  function getStorageKey() {
    const imei = window.PhoneData?.imei ? String(window.PhoneData.imei) : "default";
    return `${STORAGE_PREFIX}${imei}`;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        filesState = {
          ...defaultData(),
          ...(parsed && typeof parsed === "object" ? parsed : {}),
        };
      } else {
        filesState = defaultData();
      }
    } catch {
      filesState = defaultData();
    }
    if (!Array.isArray(filesState.folders) || !filesState.folders.length) {
      filesState.folders = defaultData().folders;
    }
    if (!Array.isArray(filesState.files)) filesState.files = [];
    if (!Array.isArray(filesState.printedHistory)) filesState.printedHistory = [];
  }

  function saveState() {
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(filesState));
    } catch {}
    if (typeof persistAppSnapshot === "function") {
      persistAppSnapshot("files");
    }
  }

  function hydrateIcons(root) {
    if (!root || !window.iconifySvg) return;
    root.querySelectorAll("[data-iconify]").forEach((el) => {
      el.innerHTML = window.iconifySvg(el.dataset.iconify, "iconify-svg");
    });
  }

  function getFolderName(folderId) {
    return filesState.folders.find((f) => f.id === folderId)?.name || "General";
  }

  function getFilteredFiles() {
    const q = searchQuery.trim().toLowerCase();
    return filesState.files.filter((item) => {
      if (activeTypeFilter === "drafts") {
        if (!item.draft) return false;
      } else if (activeTypeFilter === "archived") {
        if (!item.archived) return false;
      } else {
        if (item.archived) return false;
        if (activeTypeFilter !== "all" && item.type !== activeTypeFilter) return false;
      }

      if (activeFolderId !== "all" && item.folderId !== activeFolderId) return false;
      if (!q) return true;
      return (
        String(item.title || "")
          .toLowerCase()
          .includes(q) ||
        String(item.code || "")
          .toLowerCase()
          .includes(q) ||
        String(item.content || "")
          .toLowerCase()
          .includes(q) ||
        String(TYPE_META[item.type]?.label || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }

  // TODO (FiveM): Implementar callback NUI `checkNearbyPrinter` para comprobar props de impresora
  // cercanos en el mundo (ej. prop_printer_01, prop_printer_02, v_res_printer).
  async function checkNearbyPrinter(notifyUser = false) {
    const titleEl = document.getElementById("files-printer-status-title");
    const descEl = document.getElementById("files-printer-status-desc");

    if (typeof devMode !== "undefined" && devMode) {
      printerNearby = true;
      lastPrinterLabel = "Modo prueba (prop_printer_01)";
    } else {
      try {
        const res = await nui("checkNearbyPrinter", {
          imei: window.PhoneData?.imei || null,
        });
        if (res && typeof res === "object") {
          printerNearby = Boolean(res.nearby);
          lastPrinterLabel =
            res.label ||
            res.model ||
            (printerNearby ? "Impresora cercana" : "Sin impresora cerca");
        } else {
          printerNearby = false;
          lastPrinterLabel = "No hay ninguna impresora cerca";
        }
      } catch {
        printerNearby = false;
        lastPrinterLabel = "No hay ninguna impresora cerca";
      }
    }

    if (titleEl) {
      titleEl.textContent = printerNearby
        ? `Impresora disponible · ${lastPrinterLabel}`
        : "No hay ninguna impresora cerca";
    }
    if (descEl) {
      descEl.textContent = printerNearby
        ? "Estás cerca de un prop de impresora. Envía el archivo a papel (pendiente de entregar ítem en inventario)."
        : "No se ha detectado ningún prop de impresora cerca. Acércate a una impresora en el mundo para poder imprimir en papel.";
    }

    if (notifyUser) {
      showNotification({
        appName: "Archivos",
        icon: printerNearby ? "check-circle" : "alert-triangle",
        title: printerNearby ? "Impresora detectada" : "Sin impresora cerca",
        message: printerNearby
          ? `Listo para enviar trabajos (${lastPrinterLabel}).`
          : "No hay ninguna impresora cerca de tu posición.",
        duration: 3000,
      });
    }
  }

  // TODO (FiveM): Implementar callback NUI `printDocumentToPrinter` para validar distancia
  // al prop de impresora y entregar el ÍTEM FÍSICO de papel/documento en el inventario del jugador.
  async function printDocument(docId) {
    const doc = filesState.files.find((f) => f.id === docId);
    if (!doc) return;

    await checkNearbyPrinter(false);

    if (!printerNearby) {
      showNotification({
        appName: "Archivos",
        icon: "alert-triangle",
        title: "No hay ninguna impresora cerca",
        message: "Acércate a un prop de impresora para poder imprimir este archivo.",
        duration: 3600,
      });
      return;
    }

    let serverOk = true;
    if (typeof devMode === "undefined" || !devMode) {
      try {
        const res = await nui("printDocumentToPrinter", {
          imei: window.PhoneData?.imei || null,
          document: {
            id: doc.id,
            title: doc.title,
            type: doc.type,
            code: doc.code,
            content: doc.content,
          },
        });
        serverOk = res !== false && (!res || res.ok !== false);
        if (res && res.noPrinter) {
          printerNearby = false;
          renderFilesApp();
          showNotification({
            appName: "Archivos",
            icon: "alert-triangle",
            title: "No hay ninguna impresora cerca",
            message: res.message || "No hay ninguna impresora cerca.",
            duration: 3600,
          });
          return;
        }
      } catch {
        serverOk = false;
      }
    }

    if (!serverOk) {
      showNotification({
        appName: "Archivos",
        icon: "alert-triangle",
        title: "Error de impresión",
        message: "No se ha podido completar el envío a la impresora.",
        duration: 3200,
      });
      return;
    }

    filesState.printedHistory.unshift({
      id: `prt_${Date.now()}`,
      docId: doc.id,
      title: doc.title,
      type: doc.type,
      code: doc.code,
      printer: lastPrinterLabel,
      time: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
    });
    if (filesState.printedHistory.length > 40) filesState.printedHistory.length = 40;
    saveState();
    renderFilesApp();

    showNotification({
      appName: "Archivos",
      icon: "check-circle",
      title: "Enviado a impresora",
      message: `"${doc.title}" impreso en papel. (Pendiente de entregar ítem en inventario).`,
      duration: 4200,
    });
  }

  function toggleArchiveDoc(docId) {
    const doc = filesState.files.find((f) => f.id === docId);
    if (!doc) return;
    doc.archived = !doc.archived;
    doc.updatedAt = "Ahora";
    saveState();
    renderFilesApp();
    showNotification({
      appName: "Archivos",
      icon: "archive",
      title: doc.archived ? "Archivo archivado" : "Archivo restaurado",
      message: doc.archived
        ? `"${doc.title}" movido a Archivados.`
        : `"${doc.title}" devuelto a activos.`,
      duration: 2600,
    });
  }

  function duplicateDoc(docId) {
    const doc = filesState.files.find((f) => f.id === docId);
    if (!doc) return;
    const copy = {
      ...doc,
      id: `doc_${Date.now()}`,
      title: `${doc.title} (Copia)`,
      code: `COP-${Math.floor(1000 + Math.random() * 9000)}`,
      updatedAt: "Ahora",
    };
    filesState.files.unshift(copy);
    saveState();
    renderFilesApp();
    showNotification({
      appName: "Archivos",
      icon: "copy",
      title: "Copia creada",
      message: `Se creó "${copy.title}".`,
      duration: 2500,
    });
  }

  function openConfirmDeleteModal({ title, description, onConfirm }) {
    const modal = document.getElementById("files-confirm-modal");
    const titleEl = document.getElementById("files-confirm-title");
    const bodyEl = document.getElementById("files-confirm-body");
    if (!modal || !bodyEl) return;

    pendingDeleteHandler = onConfirm;
    if (titleEl) titleEl.textContent = title || "Confirmar eliminación";
    bodyEl.innerHTML = `
      <div class="files-doc-sheet">
        <strong data-dp-style="dp-archivos-color-ffffff-font-size-calc-14px-var-text-scale">¿Seguro que deseas eliminar este elemento?</strong>
        <p class="files-doc-sheet-text" data-dp-style="dp-archivos-color-rgba-255-255-255-0-68">${esc(description || "Esta acción no se puede deshacer.")}</p>
      </div>
    `;
    modal.hidden = false;
    hydrateIcons(modal);
  }

  function closeConfirmDeleteModal() {
    const modal = document.getElementById("files-confirm-modal");
    if (modal) modal.hidden = true;
    pendingDeleteHandler = null;
  }

  function renderDocCard(doc) {
    const meta = TYPE_META[doc.type] || TYPE_META.doc;
    return `
      <article class="files-doc-card" data-doc-id="${esc(doc.id)}">
        <div>
          <div class="files-doc-top">
            <div class="files-doc-badges">
              <span class="files-doc-type-badge">
                <span class="ui-icon" data-iconify="${meta.icon}"></span>
                <span>${meta.label}</span>
              </span>
              ${doc.draft ? `<span class="files-doc-state-tag">BORRADOR</span>` : ""}
              ${doc.archived ? `<span class="files-doc-state-tag">ARCHIVADO</span>` : ""}
            </div>
            <span class="files-doc-meta">${esc(doc.code || "DOC")}</span>
          </div>
          <h4 class="files-doc-title">${esc(doc.title)}</h4>
          <div class="files-doc-meta">${esc(getFolderName(doc.folderId))} · ${esc(doc.updatedAt || "Hoy")} · ${doc.pages || 1} pág.</div>
        </div>

        <p class="files-doc-preview">${esc(doc.content || "")}</p>

        <div class="files-doc-actions">
          <div class="files-doc-actions-row primary-row">
            <button type="button" class="files-btn-secondary" data-doc-view="${esc(doc.id)}" title="Ver">
              <span class="ui-icon" data-iconify="eye"></span>
              <span>Ver</span>
            </button>
            <button type="button" class="files-btn-secondary" data-doc-edit="${esc(doc.id)}" title="Editar">
              <span class="ui-icon" data-iconify="edit"></span>
              <span>Editar</span>
            </button>
            <button type="button" class="files-btn-primary" data-doc-print="${esc(doc.id)}" title="Imprimir">
              <span class="ui-icon" data-iconify="printer"></span>
              <span>Imprimir</span>
            </button>
          </div>
          <div class="files-doc-actions-row secondary-row">
            <button type="button" class="files-btn-secondary" data-doc-archive="${esc(doc.id)}" title="${doc.archived ? "Desarchivar" : "Archivar"}">
              <span class="ui-icon" data-iconify="archive"></span>
              <span>${doc.archived ? "Sacar" : "Archivar"}</span>
            </button>
            <button type="button" class="files-btn-secondary" data-doc-dup="${esc(doc.id)}" title="Duplicar">
              <span class="ui-icon" data-iconify="copy"></span>
              <span>Copiar</span>
            </button>
            <button type="button" class="files-btn-danger" data-doc-delete="${esc(doc.id)}" title="Eliminar">
              <span class="ui-icon" data-iconify="trash"></span>
              <span>Borrar</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderFilesApp() {
    const appEl = document.getElementById("files-app");
    if (!appEl) return;

    const totalChip = document.getElementById("files-total-chip");
    const draftsBadge = document.getElementById("files-drafts-badge");
    const queueBadge = document.getElementById("files-queue-badge");
    const activeDocs = filesState.files.filter((f) => !f.archived);
    const draftsList = filesState.files.filter((f) => Boolean(f.draft));
    const archivedList = filesState.files.filter((f) => Boolean(f.archived));

    if (totalChip) totalChip.textContent = `${activeDocs.length} activos`;
    if (draftsBadge) draftsBadge.textContent = String(draftsList.length);
    if (queueBadge) queueBadge.textContent = String(filesState.printedHistory.length);

    document.querySelectorAll("[data-files-page]").forEach((tab) => {
      const isAct = tab.dataset.filesPage === activePage;
      tab.classList.toggle("active", isAct);
      tab.setAttribute("aria-selected", String(isAct));
    });
    const expPage = document.getElementById("files-page-explorer");
    const drfPage = document.getElementById("files-page-drafts");
    const prtPage = document.getElementById("files-page-printer");
    if (expPage) expPage.hidden = activePage !== "explorer";
    if (drfPage) drfPage.hidden = activePage !== "drafts";
    if (prtPage) prtPage.hidden = activePage !== "printer";

    // KPIs
    const kpisEl = document.getElementById("files-kpis-row");
    if (kpisEl) {
      const nContracts = activeDocs.filter((f) => f.type === "contract").length;
      const nPdf = activeDocs.filter((f) => f.type === "pdf").length;
      const nDrafts = draftsList.length;
      const nPrinted = filesState.printedHistory.length;
      kpisEl.innerHTML = `
        <div class="files-kpi-card">
          <div>
            <strong>${nContracts}</strong>
            <span>Contratos</span>
          </div>
          <span class="ui-icon" data-iconify="file-text"></span>
        </div>
        <div class="files-kpi-card">
          <div>
            <strong>${nPdf}</strong>
            <span>PDFs</span>
          </div>
          <span class="ui-icon" data-iconify="file-report"></span>
        </div>
        <div class="files-kpi-card">
          <div>
            <strong>${nDrafts}</strong>
            <span>Borradores</span>
          </div>
          <span class="ui-icon" data-iconify="edit"></span>
        </div>
        <div class="files-kpi-card">
          <div>
            <strong>${nPrinted}</strong>
            <span>Impresos</span>
          </div>
          <span class="ui-icon" data-iconify="printer"></span>
        </div>
      `;
    }

    // Menú lateral único de Vista y Tipos
    const typeNavEl = document.getElementById("files-type-nav");
    if (typeNavEl) {
      const navEntries = [
        {
          id: "all",
          label: "Todos los activos",
          icon: "layout-dashboard",
          count: activeDocs.length,
        },
        {
          id: "contract",
          label: "Contratos",
          icon: "file-text",
          count: activeDocs.filter((f) => f.type === "contract").length,
        },
        {
          id: "pdf",
          label: "PDFs",
          icon: "file-report",
          count: activeDocs.filter((f) => f.type === "pdf").length,
        },
        {
          id: "doc",
          label: "Documentos",
          icon: "notes",
          count: activeDocs.filter((f) => f.type === "doc").length,
        },
        { id: "drafts", label: "Borradores", icon: "edit", count: draftsList.length },
        { id: "archived", label: "Archivados", icon: "archive", count: archivedList.length },
      ];

      typeNavEl.innerHTML = navEntries
        .map(
          (entry) => `
          <button type="button" class="files-nav-item ${activeTypeFilter === entry.id ? "active" : ""}" data-files-filter="${entry.id}">
            <span class="files-nav-left"><span class="ui-icon" data-iconify="${entry.icon}"></span><span>${entry.label}</span></span>
            <span>${entry.count}</span>
          </button>
        `,
        )
        .join("");
    }

    // Menú lateral de Carpetas
    const foldersListEl = document.getElementById("files-folders-list");
    if (foldersListEl) {
      foldersListEl.innerHTML =
        `<button type="button" class="files-folder-item ${activeFolderId === "all" ? "active" : ""}" data-files-folder="all">
          <span class="files-folder-item-left"><span class="ui-icon" data-iconify="folder"></span><span>Todas las carpetas</span></span>
          <span>${activeDocs.length}</span>
        </button>` +
        filesState.folders
          .map((f) => {
            const count = activeDocs.filter((d) => d.folderId === f.id).length;
            return `<button type="button" class="files-folder-item ${activeFolderId === f.id ? "active" : ""}" data-files-folder="${esc(f.id)}">
              <span class="files-folder-item-left"><span class="ui-icon" data-iconify="folder"></span><span>${esc(f.name)}</span></span>
              <span>${count}</span>
            </button>`;
          })
          .join("");
    }

    const filtered = getFilteredFiles();
    const curFolderLbl = document.getElementById("files-current-folder-label");
    const filteredCntEl = document.getElementById("files-filtered-count");
    if (curFolderLbl) {
      const folderPart =
        activeFolderId === "all" ? "Todas las carpetas" : getFolderName(activeFolderId);
      const filterPart =
        activeTypeFilter === "drafts"
          ? "Borradores"
          : activeTypeFilter === "archived"
            ? "Archivados"
            : activeTypeFilter === "all"
              ? "Todos los archivos"
              : TYPE_META[activeTypeFilter]?.label || "Archivos";
      curFolderLbl.textContent = `${filterPart} · ${folderPart}`;
    }
    if (filteredCntEl) {
      filteredCntEl.textContent = `${filtered.length} ${filtered.length === 1 ? "elemento" : "elementos"}`;
    }

    const docsGridEl = document.getElementById("files-docs-grid");
    if (docsGridEl) {
      docsGridEl.innerHTML = filtered.length
        ? filtered.map(renderDocCard).join("")
        : `<div class="gallery-empty" data-dp-style="dp-archivos-grid-column-1-1"><span class="ui-icon" data-iconify="folder"></span><p>No hay archivos en esta vista.</p></div>`;
    }

    // Pestaña Borradores
    const draftsGridEl = document.getElementById("files-drafts-grid");
    const draftsPillEl = document.getElementById("files-drafts-count-pill");
    if (draftsPillEl) {
      draftsPillEl.textContent = `${draftsList.length} ${draftsList.length === 1 ? "borrador" : "borradores"}`;
    }
    if (draftsGridEl) {
      draftsGridEl.innerHTML = draftsList.length
        ? draftsList.map(renderDocCard).join("")
        : `<div class="gallery-empty" data-dp-style="dp-archivos-grid-column-1-1"><span class="ui-icon" data-iconify="edit"></span><p>No tienes borradores guardados.</p></div>`;
    }

    // Pestaña Impresora
    const queueListEl = document.getElementById("files-print-queue-list");
    if (queueListEl) {
      const printable = filesState.files.filter((f) => !f.archived);
      queueListEl.innerHTML = printable.length
        ? printable
            .map(
              (doc) => `
              <div class="files-queue-row">
                <div>
                  <strong>${esc(doc.title)}</strong>
                  <span>${esc(TYPE_META[doc.type]?.label || "DOC")} · ${esc(doc.code || "")}${doc.draft ? " · BORRADOR" : ""}</span>
                </div>
                <button type="button" class="files-btn-primary" data-doc-print="${esc(doc.id)}">Enviar a impresora</button>
              </div>
            `,
            )
            .join("")
        : `<p class="files-doc-meta">No hay archivos disponibles para imprimir.</p>`;
    }

    const histListEl = document.getElementById("files-printed-history-list");
    const histCountEl = document.getElementById("files-printed-history-count");
    if (histCountEl) histCountEl.textContent = `${filesState.printedHistory.length} impresos`;
    if (histListEl) {
      histListEl.innerHTML = filesState.printedHistory.length
        ? filesState.printedHistory
            .map(
              (h) => `
              <div class="files-queue-row">
                <div>
                  <strong>${esc(h.title)}</strong>
                  <span>${esc(h.time)} · ${esc(h.printer || "Impresora")}</span>
                </div>
                <span class="files-chip">PAPEL</span>
              </div>
            `,
            )
            .join("")
        : `<p class="files-doc-meta">Todavía no has enviado ningún archivo a imprimir.</p>`;
    }

    hydrateIcons(appEl);
  }

  function openViewModal(docId) {
    const doc = filesState.files.find((f) => f.id === docId);
    if (!doc) return;
    const modal = document.getElementById("files-doc-modal");
    const eyebrow = document.getElementById("files-modal-eyebrow");
    const title = document.getElementById("files-modal-title");
    const body = document.getElementById("files-modal-body");
    const footer = document.getElementById("files-modal-footer");
    if (!modal || !body || !footer) return;

    if (eyebrow) {
      eyebrow.textContent = `${TYPE_META[doc.type]?.label || "ARCHIVO"} · ${doc.code || ""}`;
    }
    if (title) title.textContent = doc.title;

    body.innerHTML = `
      <div class="files-doc-sheet">
        <div class="files-doc-meta">Carpeta: ${esc(getFolderName(doc.folderId))} · Estado: ${doc.archived ? "Archivado" : doc.draft ? "Borrador" : "Activo"} · Actualizado: ${esc(doc.updatedAt || "Hoy")}</div>
        <pre class="files-doc-sheet-text">${esc(doc.content || "")}</pre>
      </div>
    `;

    footer.innerHTML = `
      <button type="button" class="files-btn-secondary" id="files-modal-btn-archive">${doc.archived ? "Desarchivar" : "Archivar"}</button>
      <button type="button" class="files-btn-secondary" id="files-modal-btn-edit">Editar</button>
      <button type="button" class="files-btn-danger" id="files-modal-btn-delete">Eliminar</button>
      <button type="button" class="files-btn-primary" id="files-modal-btn-print">Enviar a impresora</button>
    `;

    document.getElementById("files-modal-btn-archive")?.addEventListener("click", () => {
      toggleArchiveDoc(doc.id);
      closeModal();
    });
    document.getElementById("files-modal-btn-edit")?.addEventListener("click", () => {
      openEditorModal(doc.id);
    });
    document.getElementById("files-modal-btn-delete")?.addEventListener("click", () => {
      openConfirmDeleteModal({
        title: `Eliminar "${doc.title}"`,
        description: `Se borrará permanentemente ${doc.title} (${doc.code || "DOC"}).`,
        onConfirm: () => {
          filesState.files = filesState.files.filter((f) => f.id !== doc.id);
          saveState();
          closeModal();
          renderFilesApp();
        },
      });
    });
    document.getElementById("files-modal-btn-print")?.addEventListener("click", () => {
      printDocument(doc.id);
    });

    modal.hidden = false;
    hydrateIcons(modal);
  }

  function openEditorModal(docId = null) {
    const existing = docId ? filesState.files.find((f) => f.id === docId) : null;
    const modal = document.getElementById("files-doc-modal");
    const eyebrow = document.getElementById("files-modal-eyebrow");
    const title = document.getElementById("files-modal-title");
    const body = document.getElementById("files-modal-body");
    const footer = document.getElementById("files-modal-footer");
    if (!modal || !body || !footer) return;

    if (eyebrow) eyebrow.textContent = existing ? "EDITAR ARCHIVO" : "NUEVO ARCHIVO";
    if (title)
      title.textContent = existing ? existing.title : "Crear documento / PDF / contrato";

    const folderOptions = filesState.folders.map((f) => ({ value: f.id, label: f.name }));
    const curFolder =
      existing?.folderId || (activeFolderId !== "all" ? activeFolderId : "general");
    const curType =
      existing?.type ||
      (activeTypeFilter === "contract" ||
      activeTypeFilter === "pdf" ||
      activeTypeFilter === "doc"
        ? activeTypeFilter
        : "contract");
    const isDraftInitial = existing
      ? Boolean(existing.draft)
      : activePage === "drafts" || activeTypeFilter === "drafts";

    let activeSector = "inmobiliaria";

    const renderTemplateButtons = () => {
      const list = TEMPLATES_BY_SECTOR[activeSector] || [];
      return list
        .map(
          (tpl) =>
            `<button type="button" class="files-template-chip" data-doc-tpl-id="${esc(tpl.id)}">${esc(tpl.label)}</button>`,
        )
        .join("");
    };

    body.innerHTML = `
      ${
        !existing
          ? `
        <div class="files-sector-bar" id="files-sector-bar">
          <span class="files-eyebrow">SECTOR:</span>
          ${SECTORS.map(
            (s) =>
              `<button type="button" class="files-sector-tab ${s.id === activeSector ? "active" : ""}" data-doc-sector="${esc(s.id)}">${esc(s.label)}</button>`,
          ).join("")}
        </div>
        <div class="files-templates-bar" id="files-templates-bar">
          <span class="files-eyebrow">PLANTILLAS:</span>
          <span id="files-templates-chips-wrap" data-dp-style="dp-archivos-display-inline-flex-gap-6px-flex-wrap-wrap">${renderTemplateButtons()}</span>
          <button type="button" class="files-template-chip" id="files-tpl-blank">En blanco</button>
        </div>
      `
          : ""
      }
      <label class="files-field-label">
        <span>Título</span>
        <input type="text" id="files-edit-title" class="files-field-input" maxlength="80" value="${esc(existing?.title || "")}" placeholder="Ej: Contrato de Compraventa.pdf" />
      </label>
      <div data-dp-style="dp-archivos-display-grid-grid-template-columns-1fr-1fr-1fr-gap-10px">
        <div class="files-field-label">
          <span>Tipo</span>
          ${buildCustomSelectHtml(
            "files-edit-type",
            [
              { value: "contract", label: "Contrato" },
              { value: "pdf", label: "PDF" },
              { value: "doc", label: "Documento" },
            ],
            curType,
          )}
        </div>
        <div class="files-field-label">
          <span>Carpeta</span>
          ${buildCustomSelectHtml("files-edit-folder", folderOptions, curFolder)}
        </div>
        <div class="files-field-label">
          <span>Estado</span>
          ${buildCustomSelectHtml(
            "files-edit-draft",
            [
              { value: "0", label: "Finalizado" },
              { value: "1", label: "Borrador" },
            ],
            isDraftInitial ? "1" : "0",
          )}
        </div>
      </div>
      <label class="files-field-label">
        <span>Contenido</span>
        <textarea id="files-edit-content" class="files-field-textarea" placeholder="Escribe las cláusulas, datos o texto del documento...">${esc(existing?.content || "")}</textarea>
      </label>
    `;

    footer.innerHTML = `
      <button type="button" class="files-btn-secondary" id="files-modal-btn-cancel">Cancelar</button>
      <button type="button" class="files-btn-primary" id="files-modal-btn-save">Guardar archivo</button>
    `;

    const bindTemplateClicks = () => {
      const wrap = document.getElementById("files-templates-chips-wrap");
      wrap?.querySelectorAll("[data-doc-tpl-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const allTpls = Object.values(TEMPLATES_BY_SECTOR).flat();
          const tpl = allTpls.find((t) => t.id === btn.dataset.docTplId);
          if (!tpl) return;
          const tInp = document.getElementById("files-edit-title");
          const cTxt = document.getElementById("files-edit-content");
          if (tInp) tInp.value = tpl.title;
          if (cTxt) cTxt.value = tpl.content;
          setCustomSelectValue("files-edit-type", tpl.type);
        });
      });
    };

    if (!existing) {
      modal.querySelectorAll("[data-doc-sector]").forEach((sBtn) => {
        sBtn.addEventListener("click", () => {
          activeSector = sBtn.dataset.docSector || "inmobiliaria";
          modal.querySelectorAll("[data-doc-sector]").forEach((b) => {
            b.classList.toggle("active", b === sBtn);
          });
          const wrap = document.getElementById("files-templates-chips-wrap");
          if (wrap) {
            wrap.innerHTML = renderTemplateButtons();
            hydrateIcons(wrap);
            bindTemplateClicks();
          }
        });
      });
      bindTemplateClicks();

      document.getElementById("files-tpl-blank")?.addEventListener("click", () => {
        const tInp = document.getElementById("files-edit-title");
        const cTxt = document.getElementById("files-edit-content");
        if (tInp) tInp.value = "";
        if (cTxt) cTxt.value = "";
        setCustomSelectValue("files-edit-type", "doc");
      });
    }

    bindCustomSelects(modal);

    document.getElementById("files-modal-btn-cancel")?.addEventListener("click", closeModal);
    document.getElementById("files-modal-btn-save")?.addEventListener("click", () => {
      const tVal = (document.getElementById("files-edit-title")?.value || "").trim();
      const typeVal = getCustomSelectValue("files-edit-type", "doc");
      const folderVal = getCustomSelectValue("files-edit-folder", "general");
      const draftVal = getCustomSelectValue("files-edit-draft", "0") === "1";
      const cVal = document.getElementById("files-edit-content")?.value || "";

      if (!tVal) {
        showNotification({
          appName: "Archivos",
          icon: "alert-triangle",
          title: "Título obligatorio",
          message: "Pon un nombre al archivo antes de guardarlo.",
          duration: 2500,
        });
        return;
      }

      if (existing) {
        existing.title = tVal;
        existing.type = typeVal;
        existing.folderId = folderVal;
        existing.draft = draftVal;
        existing.content = cVal;
        existing.pages = Math.max(1, Math.ceil(cVal.length / 700));
        existing.updatedAt = "Ahora";
      } else {
        filesState.files.unshift({
          id: `doc_${Date.now()}`,
          title: tVal,
          type: typeVal,
          folderId: folderVal,
          code: `${draftVal ? "BOR" : typeVal.toUpperCase().slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`,
          updatedAt: "Ahora",
          pages: Math.max(1, Math.ceil(cVal.length / 700)),
          draft: draftVal,
          archived: false,
          content: cVal,
        });
      }

      saveState();
      closeModal();
      renderFilesApp();
    });

    modal.hidden = false;
    hydrateIcons(modal);
  }

  function openNewFolderModal() {
    const modal = document.getElementById("files-doc-modal");
    const eyebrow = document.getElementById("files-modal-eyebrow");
    const title = document.getElementById("files-modal-title");
    const body = document.getElementById("files-modal-body");
    const footer = document.getElementById("files-modal-footer");
    if (!modal || !body || !footer) return;

    if (eyebrow) eyebrow.textContent = "EXPLORADOR";
    if (title) title.textContent = "Nueva carpeta";

    body.innerHTML = `
      <label class="files-field-label">
        <span>Nombre de la carpeta</span>
        <input type="text" id="files-new-folder-name" class="files-field-input" maxlength="32" placeholder="Ej: Escrituras, Facturas, Nóminas..." />
      </label>
    `;

    footer.innerHTML = `
      <button type="button" class="files-btn-secondary" id="files-modal-btn-cancel">Cancelar</button>
      <button type="button" class="files-btn-primary" id="files-modal-btn-create-folder">Crear carpeta</button>
    `;

    document.getElementById("files-modal-btn-cancel")?.addEventListener("click", closeModal);
    document.getElementById("files-modal-btn-create-folder")?.addEventListener("click", () => {
      const name = (document.getElementById("files-new-folder-name")?.value || "").trim();
      if (!name) return;
      const id = `fld_${Date.now()}`;
      filesState.folders.push({ id, name });
      activeFolderId = id;
      saveState();
      closeModal();
      renderFilesApp();
    });

    modal.hidden = false;
    hydrateIcons(modal);
  }

  function closeModal() {
    const modal = document.getElementById("files-doc-modal");
    if (modal) modal.hidden = true;
  }

  function openFilesApp() {
    if (typeof hideOverlayApps === "function") hideOverlayApps();
    if (typeof application !== "undefined" && application) application.hidden = true;
    if (typeof desktopScreen !== "undefined" && desktopScreen) desktopScreen.hidden = true;
    if (typeof desktopStatusbar !== "undefined" && desktopStatusbar)
      desktopStatusbar.hidden = false;
    if (typeof homeButton !== "undefined" && homeButton) homeButton.hidden = false;

    const appEl = document.getElementById("files-app");
    if (!appEl) return;

    loadState();
    appEl.hidden = false;
    state.appOpen = true;
    state.screen = "files";
    if (typeof saveUiState === "function") saveUiState();

    renderFilesApp();
    checkNearbyPrinter(false);
  }

  document.addEventListener("click", (e) => {
    const pageTab = e.target.closest("[data-files-page]");
    if (pageTab) {
      activePage = pageTab.dataset.filesPage || "explorer";
      renderFilesApp();
      if (activePage === "printer") checkNearbyPrinter(false);
      return;
    }

    const filterBtn = e.target.closest("[data-files-filter]");
    if (filterBtn) {
      activePage = "explorer";
      activeTypeFilter = filterBtn.dataset.filesFilter || "all";
      renderFilesApp();
      return;
    }

    const folderBtn = e.target.closest("[data-files-folder]");
    if (folderBtn) {
      activePage = "explorer";
      activeFolderId = folderBtn.dataset.filesFolder || "all";
      renderFilesApp();
      return;
    }

    if (e.target.closest("#files-btn-new-doc")) {
      openEditorModal(null);
      return;
    }

    if (e.target.closest("#files-btn-new-folder")) {
      openNewFolderModal();
      return;
    }

    if (e.target.closest("#files-btn-check-printer")) {
      checkNearbyPrinter(true);
      return;
    }

    if (e.target.closest("#files-modal-close")) {
      closeModal();
      return;
    }

    if (
      e.target.closest("#files-confirm-close") ||
      e.target.closest("#files-confirm-cancel")
    ) {
      closeConfirmDeleteModal();
      return;
    }

    if (e.target.closest("#files-confirm-accept")) {
      const fn = pendingDeleteHandler;
      closeConfirmDeleteModal();
      if (typeof fn === "function") fn();
      return;
    }

    const viewBtn = e.target.closest("[data-doc-view]");
    if (viewBtn) {
      openViewModal(viewBtn.dataset.docView);
      return;
    }

    const editBtn = e.target.closest("[data-doc-edit]");
    if (editBtn) {
      openEditorModal(editBtn.dataset.docEdit);
      return;
    }

    const printBtn = e.target.closest("[data-doc-print]");
    if (printBtn) {
      printDocument(printBtn.dataset.docPrint);
      return;
    }

    const archBtn = e.target.closest("[data-doc-archive]");
    if (archBtn) {
      toggleArchiveDoc(archBtn.dataset.docArchive);
      return;
    }

    const dupBtn = e.target.closest("[data-doc-dup]");
    if (dupBtn) {
      duplicateDoc(dupBtn.dataset.docDup);
      return;
    }

    const delBtn = e.target.closest("[data-doc-delete]");
    if (delBtn) {
      const id = delBtn.dataset.docDelete;
      const doc = filesState.files.find((f) => f.id === id);
      if (!doc) return;
      openConfirmDeleteModal({
        title: `Eliminar "${doc.title}"`,
        description: `Se borrará de forma permanente "${doc.title}" (${doc.code || "DOC"}).`,
        onConfirm: () => {
          filesState.files = filesState.files.filter((f) => f.id !== id);
          saveState();
          renderFilesApp();
          showNotification({
            appName: "Archivos",
            icon: "trash",
            title: "Archivo eliminado",
            message: `"${doc.title}" se ha eliminado.`,
            duration: 2400,
          });
        },
      });
    }

    if (!e.target.closest(".files-custom-select")) {
      document.querySelectorAll(".files-custom-select.is-open").forEach((el) => {
        el.classList.remove("is-open");
      });
    }
  });

  document.getElementById("files-search-input")?.addEventListener("input", (e) => {
    searchQuery = e.target.value || "";
    renderFilesApp();
  });

  (window.DP_APP_HANDLERS ||= {}).files = openFilesApp;
})();
