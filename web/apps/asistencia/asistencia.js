// ==========================================
// ASISTENCIA (roadside) — MAQUETA VISUAL AMPLIADA DE SERVICIOS
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "roadside",
  cat: "Vehículos",
  name: "Asistencia",
  icon: "lifebuoy",
  c: ["#ff9a5c", "#c4481a"],
  desc: "Emergencias, grúa, mecánico, sheriffs, bomberos, taxi y legal",
  size: 120,
});

(() => {
  const APP_ID = "roadside";

  const SERVICES = [
    {
      id: "police",
      group: "emergency",
      code: "911",
      phone: "911-LSPD",
      name: "Policía · LSPD",
      desc: "Patrulla urbana, tráfico y respuesta inmediata",
      units: "3 activos",
      eta: "~2 min",
      logo: "images/lspd-logo.webp",
      fallback: "shield-star",
      presets: [
        "Robo en curso",
        "Disparos",
        "Atropello / fuga",
        "Altercado en calle",
        "Vehículo sospechoso",
        "Control vial",
        "Robo en comercio",
        "Apoyo urgente",
      ],
      placeholder: "Describe el suceso, sospechosos, matrícula o punto exacto...",
    },
    {
      id: "ems",
      group: "emergency",
      code: "911",
      phone: "911-EMS",
      name: "EMS · Médicos",
      desc: "Ambulancias, paramédicos y urgencias sanitarias",
      units: "2 activos",
      eta: "~3 min",
      logo: "images/ems-logo.webp",
      fallback: "medical-cross",
      presets: [
        "Herido grave",
        "Inconsciente",
        "Accidente tráfico",
        "Caída / fractura",
        "Intoxicación",
        "Emergencia médica",
        "Traslado hospital",
        "Revisión en vía",
      ],
      placeholder: "Estado de la persona, síntomas, heridas o acceso...",
    },
    {
      id: "sheriff",
      group: "emergency",
      code: "911",
      phone: "911-BCSO",
      name: "Sheriffs · Condado",
      desc: "Rutas, autopista, Sandy Shores y Paleto Bay",
      units: "2 activos",
      eta: "~4 min",
      logo: "images/bspd-logo.webp",
      fallback: "compass",
      presets: [
        "Incidente en ruta",
        "Conducción temeraria",
        "Zona rural / monte",
        "Control carretera",
        "Sospechoso en finca",
        "Accidente autopista",
        "Aviso vecinal",
        "Apoyo condado",
      ],
      placeholder: "Indica autopista, tramo, pueblo o referencia rural...",
    },
    {
      id: "fire",
      group: "emergency",
      code: "911",
      phone: "911-FIRE",
      name: "Bomberos",
      desc: "Incendios, rescate técnico y fugas en vía",
      units: "1 activo",
      eta: "~4 min",
      logo: "images/bspd-logo.webp",
      fallback: "flame",
      presets: [
        "Vehículo ardiendo",
        "Fuego en edificio",
        "Rescate atrapado",
        "Fuga de gas / fuel",
        "Incendio forestal",
        "Cableado / chispa",
        "Humo denso",
        "Limpieza calzada",
      ],
      placeholder: "Tipo de incendio, humo, peligro o personas atrapadas...",
    },
    {
      id: "tow",
      group: "vehicles",
      code: "311",
      phone: "311-GRUA",
      name: "Grúa y Mecánico",
      desc: "Remolque, reparación en vía, batería y combustible",
      units: "4 grúas",
      eta: "~3 min",
      logo: "",
      fallback: "car-garage",
      presets: [
        "Pedir grúa",
        "Avería motor",
        "Sin combustible",
        "Batería descargada",
        "Pinchazo rueda",
        "Vehículo volcado",
        "Reparación en sitio",
        "Traslado a taller",
      ],
      placeholder: "Modelo del vehículo, matrícula y qué fallo presenta...",
    },
    {
      id: "taxi",
      group: "vehicles",
      code: "311",
      phone: "311-TAXI",
      name: "Taxi Downtown",
      desc: "Recogida rápida, viajes urbanos y traslados",
      units: "5 taxis",
      eta: "~2 min",
      logo: "",
      fallback: "car",
      presets: [
        "Recogida inmediata",
        "Viaje largo",
        "2-4 pasajeros",
        "Con equipaje",
        "Aeropuerto / muelle",
        "Espera breve",
        "Viaje nocturno",
        "Punto de encuentro",
      ],
      placeholder: "¿Dónde te recogemos, destino y cuántos pasajeros sois?",
    },
    {
      id: "doj",
      group: "legal",
      code: "511",
      phone: "511-DOJ",
      name: "DOJ · Justicia",
      desc: "Juzgado, órdenes, fianzas y consultas legales",
      units: "2 jueces/fisc.",
      eta: "Cita / Línea",
      logo: "",
      fallback: "scale",
      presets: [
        "Consulta judicial",
        "Estado de fianza",
        "Citación / audiencia",
        "Revisión acta",
        "Permiso / licencia",
        "Denuncia formal",
        "Solicitud fiscalía",
        "Turno de guardia",
      ],
      placeholder: "Indica tu expediente, motivo de consulta o trámite...",
    },
    {
      id: "lawyer",
      group: "legal",
      code: "511",
      phone: "511-LEGAL",
      name: "Bufete y Abogados",
      desc: "Defensa penal, contratos y asesoría privada",
      units: "3 letrados",
      eta: "~5 min",
      logo: "",
      fallback: "briefcase",
      presets: [
        "Asistencia en comisaría",
        "Defensa legal",
        "Contrato / empresa",
        "Reclamación daños",
        "Recurso multa",
        "Asesoría privada",
        "Representación juicio",
        "Urgencia jurídica",
      ],
      placeholder: "Resume tu situación legal o dónde requieres asistencia...",
    },
  ];

  const DEMO_LOGS = [
    {
      kind: "dispatch",
      title: "Grúa y Mecánico",
      code: "311 · DISPATCH",
      time: "Hoy · 16:40",
      note: "Motivo: Pedir grúa · Ubicación: Legion Square.",
    },
    {
      kind: "call",
      title: "Policía · LSPD",
      code: "911 · LLAMADA",
      time: "Hoy · 15:12",
      note: "Llamada de prueba (anónimo: desactivado).",
    },
    {
      kind: "message",
      title: "EMS · Médicos",
      code: "911 · CHAT / MSG",
      time: "Ayer · 22:05",
      note: "Apertura de chat de muestra (sin app Mensajes aún).",
    },
    {
      kind: "dispatch",
      title: "Taxi Downtown",
      code: "311 · RECOGIDA",
      time: "Ayer · 18:30",
      note: "Solicitud de recogida con mensaje anónimo de ejemplo.",
    },
  ];

  let rootEl = null;
  let activeTab = "dispatch"; // "dispatch" | "history"
  let categoryFilter = "all"; // "all" | "emergency" | "vehicles" | "legal"
  let historyFilter = "all"; // "all" | "dispatch" | "call" | "message"
  let selectedId = "police";
  let pickedPreset = "";
  let anonCall = false;
  let anonMsg = false;
  let attachGps = true;
  let priorityMode = "NORMAL"; // "NORMAL" | "URGENTE" | "CÓDIGO 3"
  let messageText = "";
  let demoNotice = "";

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

  function renderEmblem(srv) {
    const fb = `<div class="ast-emblem-fallback">${icon(srv.fallback || "lifebuoy", "ui-icon")}</div>`;
    if (!srv.logo) return `<div class="ast-emblem-box">${fb}</div>`;
    return `
      <div class="ast-emblem-box">
        <img src="${esc(srv.logo)}" alt="${esc(srv.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='grid';" />
        <div class="ast-emblem-fallback" data-dp-style="dp-asistencia-display-none">${icon(srv.fallback || "lifebuoy", "ui-icon")}</div>
      </div>
    `;
  }

  function setDemoNotice(text) {
    demoNotice = text;
    renderApp();
  }

  function renderDispatch() {
    const filtered =
      categoryFilter === "all" ? SERVICES : SERVICES.filter((s) => s.group === categoryFilter);
    const activeSrv = SERVICES.find((s) => s.id === selectedId) || filtered[0] || SERVICES[0];

    return `
      <div class="ast-workspace">
        <section class="ast-directory-col">
          <div class="ast-bar-row">
            <div>
              <span class="ast-kicker">DIRECTORIO DE SERVICIOS</span>
              <div class="ast-filter-pills" data-dp-style="dp-asistencia-margin-top-4px">
                <button type="button" class="ast-filter-pill ${categoryFilter === "all" ? "active" : ""}" data-ast-filter="all">Todos (${SERVICES.length})</button>
                <button type="button" class="ast-filter-pill ${categoryFilter === "emergency" ? "active" : ""}" data-ast-filter="emergency">Emergencias</button>
                <button type="button" class="ast-filter-pill ${categoryFilter === "vehicles" ? "active" : ""}" data-ast-filter="vehicles">Grúa y Taxi</button>
                <button type="button" class="ast-filter-pill ${categoryFilter === "legal" ? "active" : ""}" data-ast-filter="legal">Legal</button>
              </div>
            </div>
            <span class="ast-badge-outline">${filtered.length} activos</span>
          </div>

          <div class="ast-rows-stack">
            ${filtered
              .map(
                (srv) => `
              <div class="ast-service-row ${srv.id === activeSrv.id ? "is-active" : ""}" data-ast-pick="${esc(srv.id)}">
                <div class="ast-row-left">
                  ${renderEmblem(srv)}
                  <div class="ast-row-meta">
                    <div class="ast-row-top-line">
                      <span class="ast-dial-code">${esc(srv.code)}</span>
                      <span class="ast-unit-count">${esc(srv.units)} · ${esc(srv.eta)}</span>
                    </div>
                    <strong>${esc(srv.name)}</strong>
                    <span class="ast-row-desc">${esc(srv.desc)}</span>
                  </div>
                </div>

                <div class="ast-row-btns">
                  <button type="button" class="ast-btn light" data-ast-action="dispatch" data-ast-srv="${esc(srv.id)}">
                    ${icon("bell", "ui-icon")}
                    <span>Alerta</span>
                  </button>
                  <button type="button" class="ast-btn" data-ast-action="call" data-ast-srv="${esc(srv.id)}">
                    ${icon("phone", "ui-icon")}
                    <span>Llamar</span>
                  </button>
                  <button type="button" class="ast-btn" data-ast-action="chat" data-ast-srv="${esc(srv.id)}" title="Abrir chat">
                    ${icon("message", "ui-icon")}
                    <span>Chat</span>
                  </button>
                </div>
              </div>
            `,
              )
              .join("")}
          </div>
        </section>

        <aside class="ast-console-col">
          <div class="ast-dispatch-box">
            <div>
              <div class="ast-selected-header">
                <div class="ast-row-left">
                  ${renderEmblem(activeSrv)}
                  <div class="ast-selected-title">
                    <span class="ast-kicker">${esc(activeSrv.phone)} · ${esc(activeSrv.units)}</span>
                    <h3>${esc(activeSrv.name)}</h3>
                  </div>
                </div>
                <button type="button" class="ast-btn" data-ast-action="copy-line" data-ast-srv="${esc(activeSrv.id)}" title="Copiar línea (muestra)">
                  ${icon("copy", "ui-icon")}
                  <span>${esc(activeSrv.code)}</span>
                </button>
              </div>

              <div class="ast-quick-channel-bar" data-dp-style="dp-asistencia-margin-top-8px">
                <button type="button" class="ast-btn" data-ast-action="anon-call" data-ast-srv="${esc(activeSrv.id)}">
                  ${icon("eye-off", "ui-icon")}
                  <span>Llamada anónima</span>
                </button>
                <button type="button" class="ast-btn" data-ast-action="anon-msg" data-ast-srv="${esc(activeSrv.id)}">
                  ${icon("send", "ui-icon")}
                  <span>Mensaje anónimo</span>
                </button>
              </div>

              <div class="ast-input-wrap" data-dp-style="dp-asistencia-margin-top-8px">
                <div class="ast-input-top">
                  <span>Motivo o detalle del aviso</span>
                  <small>${messageText.length}/280</small>
                </div>
                <textarea
                  id="ast-msg-field"
                  class="ast-textarea"
                  maxlength="280"
                  placeholder="${esc(activeSrv.placeholder)}">${esc(messageText)}</textarea>
              </div>

              <div class="ast-chips-wrap" data-dp-style="dp-asistencia-margin-top-7px">
                ${activeSrv.presets
                  .map(
                    (p) => `
                  <button type="button" class="ast-chip-btn ${pickedPreset === p ? "is-picked" : ""}" data-ast-preset="${esc(p)}">
                    ${esc(p)}
                  </button>
                `,
                  )
                  .join("")}
              </div>

              <div class="ast-options-stack" data-dp-style="dp-asistencia-margin-top-8px">
                <div class="ast-option-line">
                  <div>
                    <small>Prioridad de muestra</small>
                    <strong>${esc(priorityMode)}</strong>
                  </div>
                  <div class="ast-filter-pills">
                    ${["NORMAL", "URGENTE", "CÓDIGO 3"]
                      .map(
                        (prio) => `
                      <button type="button" class="ast-filter-pill ${priorityMode === prio ? "active" : ""}" data-ast-prio="${esc(prio)}">
                        ${esc(prio)}
                      </button>
                    `,
                      )
                      .join("")}
                  </div>
                </div>

                <div class="ast-option-line">
                  <div>
                    <small>Ubicación (muestra)</small>
                    <strong>Legion Square · Vespucci Blvd</strong>
                  </div>
                  <button type="button" class="ast-toggle-box ${attachGps ? "is-on" : ""}" id="ast-gps-btn" aria-pressed="${attachGps}">
                    <span></span>
                  </button>
                </div>

                <div class="ast-option-line">
                  <div>
                    <small>Llamada en anónimo</small>
                    <strong>Ocultar identidad al llamar</strong>
                  </div>
                  <button type="button" class="ast-toggle-box ${anonCall ? "is-on" : ""}" id="ast-anon-call-btn" aria-pressed="${anonCall}">
                    <span></span>
                  </button>
                </div>

                <div class="ast-option-line">
                  <div>
                    <small>Mensaje / chat en anónimo</small>
                    <strong>Enviar mensaje sin mostrar número</strong>
                  </div>
                  <button type="button" class="ast-toggle-box ${anonMsg ? "is-on" : ""}" id="ast-anon-msg-btn" aria-pressed="${anonMsg}">
                    <span></span>
                  </button>
                </div>
              </div>
            </div>

            <div class="ast-footer-cta" data-dp-style="dp-asistencia-margin-top-8px">
              <button type="button" class="ast-cta-main" data-ast-action="dispatch" data-ast-srv="${esc(activeSrv.id)}">
                ${icon("bell", "ui-icon")}
                <span>Mandar alerta</span>
              </button>
              <button type="button" class="ast-cta-alt" data-ast-action="call" data-ast-srv="${esc(activeSrv.id)}">
                ${icon("phone", "ui-icon")}
                <span>Llamar</span>
              </button>
              <button type="button" class="ast-cta-alt" data-ast-action="chat" data-ast-srv="${esc(activeSrv.id)}">
                ${icon("message", "ui-icon")}
                <span>Chat</span>
              </button>
            </div>
          </div>

          <div class="ast-radar-box">
            <span class="ast-kicker">RESUMEN DE SERVICIO</span>
            <div class="ast-radar-grid">
              <div class="ast-radar-metric">
                <span>ETA / Respuesta</span>
                <strong>${esc(activeSrv.eta)}</strong>
              </div>
              <div class="ast-radar-metric">
                <span>Modo anónimo</span>
                <strong>${anonCall || anonMsg ? "Activado" : "Visible"}</strong>
              </div>
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  function renderHistory() {
    const items =
      historyFilter === "all" ? DEMO_LOGS : DEMO_LOGS.filter((l) => l.kind === historyFilter);

    return `
      <div class="ast-directory-col" data-dp-style="dp-asistencia-flex-1">
        <div class="ast-bar-row">
          <div>
            <span class="ast-kicker">HISTORIAL DE ASISTENCIA</span>
            <div class="ast-filter-pills" data-dp-style="dp-asistencia-margin-top-4px">
              <button type="button" class="ast-filter-pill ${historyFilter === "all" ? "active" : ""}" data-ast-hfilter="all">Todo</button>
              <button type="button" class="ast-filter-pill ${historyFilter === "dispatch" ? "active" : ""}" data-ast-hfilter="dispatch">Alertas</button>
              <button type="button" class="ast-filter-pill ${historyFilter === "call" ? "active" : ""}" data-ast-hfilter="call">Llamadas</button>
              <button type="button" class="ast-filter-pill ${historyFilter === "message" ? "active" : ""}" data-ast-hfilter="message">Mensajes</button>
            </div>
          </div>
          <button type="button" class="ast-btn light" data-ast-tab="dispatch">
            ${icon("lifebuoy", "ui-icon")}
            <span>Volver a servicios</span>
          </button>
        </div>

        <div class="ast-history-list">
          ${items
            .map(
              (log) => `
            <div class="ast-history-card">
              <div class="ast-history-head">
                <span class="ast-dial-code">${esc(log.code)}</span>
                <span class="ast-unit-count">${esc(log.time)}</span>
              </div>
              <strong>${esc(log.title)}</strong>
              <span data-dp-style="dp-asistencia-font-size-11px-color-rgba-255-255-255-0-55">${esc(log.note)}</span>
            </div>
          `,
            )
            .join("")}
        </div>
      </div>
    `;
  }

  function renderApp() {
    if (!rootEl) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(rootEl, renderAppInner);
    } else {
      renderAppInner();
    }
  }

  function renderAppInner() {
    if (!rootEl) return;

    rootEl.innerHTML = `
      <header class="ast-topbar">
        <div class="ast-brand">
          <div class="ast-brand-mark">${icon("lifebuoy", "ui-icon")}</div>
          <div>
            <span class="ast-kicker">IFRUIT OS · EMERGENCIAS Y SERVICIOS</span>
            <div class="ast-title-row">
              <h2>Asistencia</h2>
            </div>
          </div>
        </div>

        <div class="ast-nav-group">
          <div class="ast-seg-tabs" role="tablist">
            <button type="button" class="ast-seg-btn ${activeTab === "dispatch" ? "active" : ""}" data-ast-tab="dispatch">
              ${icon("lifebuoy", "ui-icon")}
              <span>Servicios</span>
            </button>
            <button type="button" class="ast-seg-btn ${activeTab === "history" ? "active" : ""}" data-ast-tab="history">
              ${icon("clock", "ui-icon")}
              <span>Registro</span>
            </button>
          </div>
          <div class="ast-line-chip">Línea <strong>555-0173</strong></div>
        </div>
      </header>

      ${
        demoNotice
          ? `
        <div class="ast-toast-bar">
          <span><strong>${esc(demoNotice)}</strong></span>
          <button type="button" class="ast-toast-clear" id="ast-clear-notice">Ocultar</button>
        </div>
      `
          : ""
      }

      <main class="ast-main">
        ${activeTab === "history" ? renderHistory() : renderDispatch()}
      </main>
    `;
  }

  function bindEvents() {
    if (!rootEl || rootEl.dataset.bound) return;
    rootEl.dataset.bound = "1";

    rootEl.addEventListener("input", (e) => {
      if (e.target.id === "ast-msg-field") {
        messageText = e.target.value;
        const counter = rootEl.querySelector(".ast-input-top small");
        if (counter) counter.textContent = `${messageText.length}/280`;
      }
    });

    rootEl.addEventListener("click", (e) => {
      if (e.target.closest("#ast-clear-notice")) {
        setDemoNotice("");
        return;
      }

      const tabBtn = e.target.closest("[data-ast-tab]");
      if (tabBtn) {
        activeTab = tabBtn.dataset.astTab === "history" ? "history" : "dispatch";
        renderApp();
        return;
      }

      const filterBtn = e.target.closest("[data-ast-filter]");
      if (filterBtn) {
        categoryFilter = filterBtn.dataset.astFilter || "all";
        renderApp();
        return;
      }

      const hFilterBtn = e.target.closest("[data-ast-hfilter]");
      if (hFilterBtn) {
        historyFilter = hFilterBtn.dataset.astHfilter || "all";
        renderApp();
        return;
      }

      const prioBtn = e.target.closest("[data-ast-prio]");
      if (prioBtn) {
        priorityMode = prioBtn.dataset.astPrio || "NORMAL";
        renderApp();
        return;
      }

      if (e.target.closest("#ast-gps-btn")) {
        attachGps = !attachGps;
        renderApp();
        return;
      }

      if (e.target.closest("#ast-anon-call-btn")) {
        anonCall = !anonCall;
        renderApp();
        return;
      }

      if (e.target.closest("#ast-anon-msg-btn")) {
        anonMsg = !anonMsg;
        renderApp();
        return;
      }

      const actBtn = e.target.closest("[data-ast-action]");
      if (actBtn) {
        const srvId = actBtn.dataset.astSrv || selectedId;
        const srv = SERVICES.find((s) => s.id === srvId) || SERVICES[0];
        selectedId = srv.id;
        const kind = actBtn.dataset.astAction;
        if (kind === "call") {
          setDemoNotice(
            `Llamar a ${srv.name} (${srv.phone}) · anónimo: ${anonCall ? "SÍ" : "NO"}`,
          );
        } else if (kind === "anon-call") {
          anonCall = true;
          setDemoNotice(`Llamada anónima preparada para ${srv.name} (${srv.phone})`);
        } else if (kind === "chat") {
          setDemoNotice(
            `Abrir chat en Mensajes con ${srv.name} · anónimo: ${anonMsg ? "SÍ" : "NO"}`,
          );
        } else if (kind === "anon-msg") {
          anonMsg = true;
          setDemoNotice(`Mensaje anónimo preparado para ${srv.name}`);
        } else if (kind === "copy-line") {
          setDemoNotice(`Línea de muestra: ${srv.phone} (${srv.code})`);
        } else {
          setDemoNotice(
            `Alerta/Dispatch a ${srv.name} · Prioridad ${priorityMode} · GPS: ${attachGps ? "SÍ" : "NO"}`,
          );
        }
        return;
      }

      const presetBtn = e.target.closest("[data-ast-preset]");
      if (presetBtn) {
        const val = presetBtn.dataset.astPreset || "";
        pickedPreset = pickedPreset === val ? "" : val;
        if (pickedPreset && !messageText.includes(pickedPreset)) {
          messageText = messageText ? `${messageText} · ${pickedPreset}` : pickedPreset;
        }
        renderApp();
        return;
      }

      const row = e.target.closest("[data-ast-pick]");
      if (row) {
        selectedId = row.dataset.astPick || "police";
        pickedPreset = "";
        renderApp();
      }
    });
  }

  function ensureContainer() {
    if (rootEl) return rootEl;
    const appHost = document.querySelector(".application");
    if (!appHost) return null;

    rootEl = document.getElementById("asistencia-app");
    if (!rootEl) {
      rootEl = document.createElement("section");
      rootEl.id = "asistencia-app";
      rootEl.className = "asistencia-app";
      rootEl.setAttribute("aria-label", "Asistencia");
      rootEl.hidden = true;
      appHost.appendChild(rootEl);
    }

    bindEvents();
    return rootEl;
  }

  function openAsistencia() {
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

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = openAsistencia;
})();
