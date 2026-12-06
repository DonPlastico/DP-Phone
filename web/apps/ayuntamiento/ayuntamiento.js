// ==========================================
// AYUNTAMIENTO (cityhall) — MAQUETA VISUAL + TRIBUNAL JUDICIAL
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "cityhall",
  cat: "Ciudad",
  name: "Ayuntamiento",
  icon: "building-community",
  c: ["#c5ccd8", "#5f6b80"],
  desc: "Trámites, citas, registros y Tribunal judicial de Los Santos",
  size: 220,
});

(() => {
  const APP_ID = "cityhall";

  const PROCEDURES = [
    {
      id: "id-card",
      tag: "IDENTIDAD",
      title: "Renovación de DNI y Expediente",
      desc: "Solicitud de identificación civil, duplicados y actualización de datos.",
      fee: "$250",
      icon: "id-badge",
      logo: "images/ifruit-logo.webp",
    },
    {
      id: "business-reg",
      tag: "EMPRESAS",
      title: "Registro y Licencias de Local",
      desc: "Alta de actividad comercial, aperturas y consulta de permisos municipales.",
      fee: "$1,500",
      icon: "briefcase",
      logo: "images/ifruit-logo.webp",
    },
    {
      id: "property-deed",
      tag: "CATASTRO",
      title: "Certificado de Propiedad y Vivienda",
      desc: "Consulta catastral de inmuebles y altas de residencia en el municipio.",
      fee: "$400",
      icon: "building-estate",
      logo: "images/ifruit-logo.webp",
    },
    {
      id: "civic-appt",
      tag: "CITAS",
      title: "Cita Previa con Oficialía / Estado",
      desc: "Reserva turno con atención ciudadana, notaría o cargos públicos.",
      fee: "Gratuito",
      icon: "calendar",
      logo: "images/ifruit-logo.webp",
    },
  ];

  const TRIAL_CALENDAR = [
    {
      caseCode: "EXP-2026-041",
      date: "08 DIC · 18:00",
      room: "Sala 1 · Palacio de Justicia",
      title: "Caso Vespucci · Robo con fuerza y resistencia",
      status: "Programado",
      judge: "Mag. R. Vance",
    },
    {
      caseCode: "EXP-2026-044",
      date: "09 DIC · 19:30",
      room: "Sala 2 · Juzgado Central",
      title: "Caso Ruta 68 · Conducción temeraria y fuga",
      status: "En curso",
      judge: "Mag. E. Navarro",
    },
    {
      caseCode: "EXP-2026-049",
      date: "11 DIC · 21:00",
      room: "Sala 1 · Palacio de Justicia",
      title: "Caso Puerto LS · Posesión y contrabando",
      status: "Citación enviada",
      judge: "Mag. R. Vance",
    },
  ];

  const DEFENDANTS = [
    {
      id: "imp-1",
      name: "Marco Bellini",
      citizenId: "CIT-88412",
      crimes: ["Robo con violencia", "Desobediencia a la autoridad"],
      bail: "$15,000",
      status: "Prisión provisional",
      logo: "images/lspd-logo.webp",
      fallback: "gavel",
    },
    {
      id: "imp-2",
      name: "Elena Rojas",
      citizenId: "CIT-51904",
      crimes: ["Fuga de accidente", "Exceso de velocidad grave"],
      bail: "$4,500",
      status: "Libertad con cargos",
      logo: "images/ems-logo.webp",
      fallback: "scale",
    },
    {
      id: "imp-3",
      name: "Tomasz Novak",
      citizenId: "CIT-90321",
      crimes: ["Estafa comercial", "Falsificación documental"],
      bail: "$10,000",
      status: "Pendiente de vista",
      logo: "images/bspd-logo.webp",
      fallback: "file-report",
    },
  ];

  const PUBLIC_HEARINGS = [
    {
      id: "vis-1",
      code: "VISTA-109",
      date: "06 DIC · 20:00",
      access: "PÚBLICA · ACCESO LIBRE",
      summary: "Audiencia de fianza y lectura de cargos. Abierta a ciudadanos y prensa.",
      notes: "Se requiere identificación en la entrada de la sala judicial.",
    },
    {
      id: "vis-2",
      code: "VISTA-112",
      date: "08 DIC · 18:15",
      access: "PÚBLICA · AFORO LIMITADO",
      summary: "Vista oral por expediente de tráfico y daños en vía pública.",
      notes: "Declaración de testigos y peritaje de muestra.",
    },
  ];

  let rootEl = null;
  let activeSection = "cityhall"; // "cityhall" | "tribunal"
  let tribunalTab = "calendar"; // "calendar" | "defendants" | "hearings"
  let searchQuery = "";
  let selectedCaseCode = "EXP-2026-041";
  let sampleStatus = "";

  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );

  const icon = (name, cls = "ui-icon") =>
    typeof window.iconifySvg === "function" ? window.iconifySvg(name, cls) : "";

  function renderLogo(src, fbName, cls = "mun-logo-img") {
    const fb = `<div class="mun-logo-fallback">${icon(fbName || "building-community", "ui-icon")}</div>`;
    if (!src) return `<div class="mun-logo-box">${fb}</div>`;
    return `
      <div class="mun-logo-box">
        <img src="${esc(src)}" alt="" class="${cls}" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';" />
        <div class="mun-logo-fallback" data-dp-style="dp-ayuntamiento-display-none">${icon(fbName || "building-community", "ui-icon")}</div>
      </div>
    `;
  }

  function renderCityHallSection() {
    return `
      <div class="mun-grid-2">
        <section class="mun-panel">
          <div class="mun-sec-head">
            <div>
              <span class="mun-kicker">ATENCIÓN CIUDADANA · ACCESO GENERAL</span>
              <h3>Trámites y gestiones municipales</h3>
            </div>
            <span class="mun-pill">${PROCEDURES.length} trámites</span>
          </div>

          <div class="mun-cards-list">
            ${PROCEDURES.map(
              (p) => `
              <article class="mun-card">
                <div class="mun-card-top">
                  <div class="mun-card-left">
                    ${renderLogo(p.logo, p.icon)}
                    <div>
                      <span class="mun-tag">${esc(p.tag)}</span>
                      <h4>${esc(p.title)}</h4>
                      <p>${esc(p.desc)}</p>
                    </div>
                  </div>
                  <strong class="mun-fee">${esc(p.fee)}</strong>
                </div>

                <div class="mun-card-foot">
                  <button type="button" class="mun-btn light" data-mun-demo="Solicitar trámite: ${esc(p.title)}">
                    ${icon("file-plus", "ui-icon")}
                    <span>Solicitar</span>
                  </button>
                  <button type="button" class="mun-btn" data-mun-demo="Consultar requisitos: ${esc(p.title)}">
                    ${icon("info-circle", "ui-icon")}
                    <span>Requisitos</span>
                  </button>
                </div>
              </article>
            `,
            ).join("")}
          </div>
        </section>

        <aside class="mun-panel">
          <div class="mun-sec-head">
            <div>
              <span class="mun-kicker">PERMISOS Y EDICIÓN (MUESTRA)</span>
              <h3>Panel de estado y gobierno</h3>
            </div>
            <span class="mun-pill">MODO DEMO</span>
          </div>

          <div class="mun-role-box">
            <div class="mun-role-row">
              <span>Acceso actual</span>
              <strong>Ciudadano / Prueba abierta</strong>
            </div>
            <div class="mun-role-row">
              <span>Edición oficial</span>
              <strong>Policía · Admins · Owner · Estado</strong>
            </div>
          </div>

          <p class="mun-helper-copy">
            En la versión final, cualquier jugador podrá consultar trámites y juicios, mientras que editar expedientes, publicar vistas o gestionar actas quedará reservado a Policía, Estado, Admins y Owner. Por ahora todos los botones de prueba están activos.
          </p>

          <div class="mun-stack-btns">
            <button type="button" class="mun-btn light" data-mun-demo="Pedir cita en Ayuntamiento (muestra)">
              ${icon("calendar", "ui-icon")}
              <span>Pedir cita previa</span>
            </button>
            <button type="button" class="mun-btn" data-mun-demo="Abrir sección Tribunal">
              ${icon("gavel", "ui-icon")}
              <span>Ir a Tribunal judicial</span>
            </button>
            <button type="button" class="mun-btn" data-mun-demo="Editar registro oficial (permiso Estado/Policia/Admin - demo)">
              ${icon("edit", "ui-icon")}
              <span>Editar expediente (Demo)</span>
            </button>
          </div>
        </aside>
      </div>
    `;
  }

  function renderTribunalCalendar(q) {
    const list = TRIAL_CALENDAR.filter(
      (item) =>
        !q ||
        item.caseCode.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.judge.toLowerCase().includes(q),
    );
    const activeCase = list.find((i) => i.caseCode === selectedCaseCode) || list[0];

    return `
      <div class="mun-grid-2">
        <div class="mun-cards-list">
          ${list
            .map(
              (item) => `
            <article class="mun-card is-pick ${activeCase && item.caseCode === activeCase.caseCode ? "is-selected" : ""}" data-mun-case="${esc(item.caseCode)}">
              <div class="mun-card-top">
                <div>
                  <div class="mun-inline-badges">
                    <span class="mun-tag">${esc(item.caseCode)}</span>
                    <span class="mun-muted-tag">${esc(item.date)}</span>
                  </div>
                  <h4>${esc(item.title)}</h4>
                  <p>${esc(item.room)} · ${esc(item.judge)}</p>
                </div>
                <span class="mun-pill">${esc(item.status)}</span>
              </div>
            </article>
          `,
            )
            .join("")}
        </div>

        <aside class="mun-subcard">
          ${
            activeCase
              ? `
            <span class="mun-kicker">DETALLE DEL JUICIO (MUESTRA)</span>
            <h3>${esc(activeCase.caseCode)}</h3>
            <p class="mun-helper-copy">${esc(activeCase.title)}</p>
            <div class="mun-role-box">
              <div class="mun-role-row"><span>Fecha y hora</span><strong>${esc(activeCase.date)}</strong></div>
              <div class="mun-role-row"><span>Sala</span><strong>${esc(activeCase.room)}</strong></div>
              <div class="mun-role-row"><span>Magistrado</span><strong>${esc(activeCase.judge)}</strong></div>
              <div class="mun-role-row"><span>Estado</span><strong>${esc(activeCase.status)}</strong></div>
            </div>
            <div class="mun-card-foot">
              <button type="button" class="mun-btn light" data-mun-demo="Marcar recordatorio de juicio ${esc(activeCase.caseCode)}">
                ${icon("bell", "ui-icon")}
                <span>Recordar</span>
              </button>
              <button type="button" class="mun-btn" data-mun-demo="Editar juicio ${esc(activeCase.caseCode)} (Demo)">
                ${icon("edit", "ui-icon")}
                <span>Editar (Demo)</span>
              </button>
            </div>
          `
              : `<p class="mun-helper-copy">Sin resultados para el filtro actual.</p>`
          }
        </aside>
      </div>
    `;
  }

  function renderTribunalDefendants(q) {
    const list = DEFENDANTS.filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.citizenId.toLowerCase().includes(q) ||
        d.crimes.some((c) => c.toLowerCase().includes(q)),
    );

    return `
      <div class="mun-cards-grid-3">
        ${list
          .map(
            (d) => `
          <article class="mun-card">
            <div class="mun-card-top">
              <div class="mun-card-left">
                ${renderLogo(d.logo, d.fallback)}
                <div>
                  <span class="mun-tag">${esc(d.citizenId)}</span>
                  <h4>${esc(d.name)}</h4>
                  <p>${esc(d.status)}</p>
                </div>
              </div>
              <strong class="mun-fee">${esc(d.bail)}</strong>
            </div>

            <div class="mun-chips-row">
              ${d.crimes.map((cr) => `<span class="mun-chip">${esc(cr)}</span>`).join("")}
            </div>

            <div class="mun-card-foot">
              <button type="button" class="mun-btn" data-mun-demo="Ver ficha imputado: ${esc(d.name)}">
                ${icon("file-text", "ui-icon")}
                <span>Ficha</span>
              </button>
              <button type="button" class="mun-btn" data-mun-demo="Editar imputado ${esc(d.name)} (Demo)">
                ${icon("edit", "ui-icon")}
                <span>Editar</span>
              </button>
            </div>
          </article>
        `,
          )
          .join("")}
      </div>
    `;
  }

  function renderTribunalHearings(q) {
    const list = PUBLIC_HEARINGS.filter(
      (h) =>
        !q ||
        h.code.toLowerCase().includes(q) ||
        h.summary.toLowerCase().includes(q) ||
        h.date.toLowerCase().includes(q),
    );

    return `
      <div class="mun-cards-list">
        ${list
          .map(
            (h) => `
          <article class="mun-card">
            <div class="mun-card-top">
              <div>
                <div class="mun-inline-badges">
                  <span class="mun-tag">${esc(h.code)}</span>
                  <span class="mun-muted-tag">${esc(h.date)}</span>
                </div>
                <h4>${esc(h.access)}</h4>
                <p>${esc(h.summary)}</p>
              </div>
              <span class="mun-pill">PÚBLICA</span>
            </div>
            <div class="mun-card-sub-note">${esc(h.notes)}</div>
            <div class="mun-card-foot">
              <button type="button" class="mun-btn light" data-mun-demo="Consultar acta pública ${esc(h.code)}">
                ${icon("eye", "ui-icon")}
                <span>Ver detalle</span>
              </button>
              <button type="button" class="mun-btn" data-mun-demo="Publicar / editar vista ${esc(h.code)} (Demo)">
                ${icon("edit", "ui-icon")}
                <span>Gestionar vista</span>
              </button>
            </div>
          </article>
        `,
          )
          .join("")}
      </div>
    `;
  }

  function renderTribunalSection() {
    const q = searchQuery.trim().toLowerCase();
    let subHtml = "";
    if (tribunalTab === "defendants") subHtml = renderTribunalDefendants(q);
    else if (tribunalTab === "hearings") subHtml = renderTribunalHearings(q);
    else subHtml = renderTribunalCalendar(q);

    return `
      <div class="mun-tribunal-wrap">
        <div class="mun-bar-row">
          <div class="mun-subtabs" role="tablist">
            <button type="button" class="mun-subtab ${tribunalTab === "calendar" ? "active" : ""}" data-mun-ttab="calendar">
              ${icon("calendar", "ui-icon")}
              <span>Calendario de juicios</span>
            </button>
            <button type="button" class="mun-subtab ${tribunalTab === "defendants" ? "active" : ""}" data-mun-ttab="defendants">
              ${icon("users", "ui-icon")}
              <span>Imputados por delitos</span>
            </button>
            <button type="button" class="mun-subtab ${tribunalTab === "hearings" ? "active" : ""}" data-mun-ttab="hearings">
              ${icon("gavel", "ui-icon")}
              <span>Información pública de vistas</span>
            </button>
          </div>

          <div class="mun-search-box">
            ${icon("search", "ui-icon")}
            <input type="text" id="mun-tribunal-search" value="${esc(searchQuery)}" placeholder="Buscar caso, imputado o delito..." autocomplete="off" />
          </div>
        </div>

        ${subHtml}
      </div>
    `;
  }

  function renderApp() {
    if (!rootEl) return;

    rootEl.innerHTML = `
      <header class="mun-header">
        <div class="mun-brand">
          <div class="mun-brand-badge">${icon("building-community", "ui-icon")}</div>
          <div>
            <span class="mun-kicker">IFRUIT OS · GOBIERNO Y JUSTICIA</span>
            <div class="mun-title-row">
              <h2>Ayuntamiento</h2>
              <span class="mun-pill">MAQUETA VISUAL</span>
            </div>
          </div>
        </div>

        <nav class="mun-main-tabs" role="tablist">
          <button type="button" class="mun-main-tab ${activeSection === "cityhall" ? "active" : ""}" data-mun-sec="cityhall">
            ${icon("building-community", "ui-icon")}
            <span>Ayuntamiento</span>
          </button>
          <button type="button" class="mun-main-tab ${activeSection === "tribunal" ? "active" : ""}" data-mun-sec="tribunal">
            ${icon("gavel", "ui-icon")}
            <span>Tribunal</span>
          </button>
        </nav>

        <div class="mun-header-meta">
          <span>Acceso: <strong>Todos (Demo)</strong></span>
        </div>
      </header>

      ${
        sampleStatus
          ? `
        <div class="mun-banner">
          <span>Acción de muestra: <strong>${esc(sampleStatus)}</strong></span>
          <button type="button" class="mun-banner-close" id="mun-clear-banner">Cerrar</button>
        </div>
      `
          : ""
      }

      <main class="mun-body">
        ${activeSection === "tribunal" ? renderTribunalSection() : renderCityHallSection()}
      </main>
    `;
  }

  function bindEvents() {
    if (!rootEl || rootEl.dataset.bound) return;
    rootEl.dataset.bound = "1";

    rootEl.addEventListener("input", (e) => {
      if (e.target.id === "mun-tribunal-search") {
        searchQuery = e.target.value;
        renderApp();
        const input = document.getElementById("mun-tribunal-search");
        if (input) {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        }
      }
    });

    rootEl.addEventListener("click", (e) => {
      if (e.target.closest("#mun-clear-banner")) {
        sampleStatus = "";
        renderApp();
        return;
      }

      const secBtn = e.target.closest("[data-mun-sec]");
      if (secBtn) {
        activeSection = secBtn.dataset.munSec === "tribunal" ? "tribunal" : "cityhall";
        renderApp();
        return;
      }

      const tTabBtn = e.target.closest("[data-mun-ttab]");
      if (tTabBtn) {
        const next = tTabBtn.dataset.munTtab;
        if (next === "defendants" || next === "hearings" || next === "calendar") {
          tribunalTab = next;
          renderApp();
        }
        return;
      }

      const caseCard = e.target.closest("[data-mun-case]");
      if (caseCard) {
        selectedCaseCode = caseCard.dataset.munCase || "EXP-2026-041";
        renderApp();
        return;
      }

      const demoBtn = e.target.closest("[data-mun-demo]");
      if (demoBtn) {
        const msg = demoBtn.dataset.munDemo || "Acción de prueba";
        if (msg.includes("Ir a Tribunal")) {
          activeSection = "tribunal";
        }
        sampleStatus = msg;
        renderApp();
      }
    });
  }

  function ensureContainer() {
    if (rootEl) return rootEl;
    const appHost = document.querySelector(".application");
    if (!appHost) return null;

    rootEl = document.getElementById("ayuntamiento-app");
    if (!rootEl) {
      rootEl = document.createElement("section");
      rootEl.id = "ayuntamiento-app";
      rootEl.className = "ayuntamiento-app";
      rootEl.setAttribute("aria-label", "Ayuntamiento");
      rootEl.hidden = true;
      appHost.appendChild(rootEl);
    }

    bindEvents();
    return rootEl;
  }

  function openAyuntamiento() {
    const el = ensureContainer();
    if (!el) return;

    if (typeof window.hideOverlayApps === "function") {
      window.hideOverlayApps();
    }

    const desktopScreen = document.getElementById("desktop-screen");
    const desktopStatusbar = document.getElementById("desktop-statusbar");
    const homeButton = document.getElementById("home-button");
    const application = document.querySelector(".application");

    if (desktopScreen) desktopScreen.hidden = true;
    if (desktopStatusbar) desktopStatusbar.hidden = false;
    if (homeButton) homeButton.hidden = false;
    if (application) application.hidden = false;

    el.hidden = false;
    if (typeof state !== "undefined") {
      state.appOpen = true;
      state.screen = APP_ID;
    }
    if (typeof saveUiState === "function") {
      saveUiState();
    }

    renderApp();
  }

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = openAyuntamiento;
})();
