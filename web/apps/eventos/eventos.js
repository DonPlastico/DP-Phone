// ==========================================
// EVENTOS (events) — Empresas y Ciudadanos · Zonas, Mini-Mapa y GPS
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "events",
  cat: "Entretenimiento",
  name: "Eventos",
  icon: "confetti",
  c: ["#ffffff", "#d4d4dc"],
  desc: "Eventos de empresas y ciudadanos con mini-mapa de zona y GPS",
  size: 90,
});

(() => {
  const MAP_CONFIG = {
    width: 11150,
    height: 13150,
    offsetX: 43.8,
    offsetY: 63.9,
  };

  const EVENT_CATEGORIES = [
    "Paintball",
    "Carreras",
    "Fiesta",
    "Torneo",
    "Quedada",
    "Corporativo",
    "Subasta",
    "Otro",
  ];

  const PRESET_ZONES = [
    {
      label: "Arena Paintball · La Mesa",
      zoneName: "La Mesa · Arena Industrial",
      address: "Popular St / Supply St",
      x: 812.4,
      y: -2157.8,
      z: 29.6,
    },
    {
      label: "Aeropuerto LSIA",
      zoneName: "Aeropuerto Internacional LSIA",
      address: "Pista Sur · Hangar 4",
      x: -1336.2,
      y: -3044.5,
      z: 13.9,
    },
    {
      label: "Observatorio Galileo",
      zoneName: "Observatorio Galileo",
      address: "Galileo Rd · Mirador Sur",
      x: -425.6,
      y: 1123.4,
      z: 325.8,
    },
    {
      label: "Muelle Del Perro",
      zoneName: "Del Perro Pier",
      address: "Red Desert Ave · Muelle",
      x: -1835.4,
      y: -1220.6,
      z: 13.0,
    },
    {
      label: "Plaza Legión",
      zoneName: "Legion Square",
      address: "San Andreas Ave · Centro",
      x: 195.2,
      y: -934.0,
      z: 30.7,
    },
    {
      label: "Vinewood Bowl",
      zoneName: "Vinewood Bowl",
      address: "Vinewood Park Dr",
      x: 686.2,
      y: 577.9,
      z: 130.5,
    },
    {
      label: "Aeródromo Sandy",
      zoneName: "Sandy Shores Airfield",
      address: "Alhambra Dr · Desierto",
      x: 1735.0,
      y: 3294.0,
      z: 41.2,
    },
  ];

  const state = {
    initialized: false,
    loading: false,
    events: [],
    me: {
      cid: "",
      name: "Ciudadano",
      jobName: "unemployed",
      jobLabel: "Desempleado",
      canCreateCompany: false,
    },
    filterScope: "all", // 'all' | 'company' | 'user' | 'attending'
    filterCategory: "all",
    search: "",
    selectedId: null,
    mapFullView: false,
    gpsFeedbackId: null,
    createOpen: false,
    draft: {
      organizerType: "user",
      organizerLabel: "",
      title: "",
      category: "Paintball",
      eventDate: "Hoy · 21:30",
      entryFee: "0",
      maxCapacity: "30",
      zoneName: PRESET_ZONES[0].zoneName,
      address: PRESET_ZONES[0].address,
      coordX: PRESET_ZONES[0].x,
      coordY: PRESET_ZONES[0].y,
      coordZ: PRESET_ZONES[0].z,
      description: "",
      error: "",
      submitting: false,
    },
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  function gtaToCss(x, y) {
    const left = clamp((Number(x || 0) / MAP_CONFIG.width) * 100 + MAP_CONFIG.offsetX, 4, 96);
    const top = clamp((-Number(y || 0) / MAP_CONFIG.height) * 100 + MAP_CONFIG.offsetY, 4, 96);
    return { left, top };
  }

  function cssToGta(leftPct, topPct) {
    const x = Math.round((((leftPct - MAP_CONFIG.offsetX) / 100) * MAP_CONFIG.width) * 10) / 10;
    const y = Math.round((-(((topPct - MAP_CONFIG.offsetY) / 100) * MAP_CONFIG.height)) * 10) / 10;
    return { x, y };
  }

  function formatMoney(val) {
    const n = Number(val) || 0;
    if (n <= 0) return "GRATIS";
    return `$${n.toLocaleString("es-ES")}`;
  }

  async function nuiEvents(endpoint, payload = {}) {
    try {
      const resName =
        typeof GetParentResourceName === "function" ? GetParentResourceName() : "DP-Phone";
      const res = await fetch(`https://${resName}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch {
      return { ok: false, message: "Sin conexión con el servidor." };
    }
  }

  function getFilteredEvents() {
    const q = state.search.trim().toLowerCase();
    return state.events.filter((ev) => {
      if (state.filterScope === "company" && ev.organizerType !== "company") return false;
      if (state.filterScope === "user" && ev.organizerType !== "user") return false;
      if (state.filterScope === "attending" && !ev.isAttending) return false;
      if (state.filterCategory !== "all" && ev.category !== state.filterCategory) return false;
      if (q) {
        const hay = `${ev.title} ${ev.zoneName} ${ev.address} ${ev.organizerLabel} ${ev.category} ${ev.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getSelectedEvent() {
    const filtered = getFilteredEvents();
    const found = filtered.find((e) => e.id === state.selectedId);
    if (found) return found;
    return filtered[0] || state.events[0] || null;
  }

  function renderMiniMap(ev) {
    const pos = gtaToCss(ev.coordX, ev.coordY);
    const zoom = state.mapFullView ? 1 : 2.6;
    const mapStyle = state.mapFullView
      ? `--evt-map-zoom: 1; transform: none;`
      : `--evt-map-zoom: ${zoom}; transform-origin: ${pos.left}% ${pos.top}%; transform: translate(-${pos.left}%, -${pos.top}%) scale(${zoom});`;

    const otherPins = state.mapFullView
      ? state.events
          .filter((o) => o.id !== ev.id)
          .slice(0, 15)
          .map((o) => {
            const p = gtaToCss(o.coordX, o.coordY);
            return `<button type="button" class="evt-map-pin-mini" style="left:${p.left}%;top:${p.top}%;" data-evt-select="${o.id}" title="${esc(o.title)}"></button>`;
          })
          .join("")
      : "";

    const gpsDone = state.gpsFeedbackId === ev.id;

    return `
      <div class="evt-map-card">
        <div class="evt-map-head">
          <div class="evt-map-head-left">
            <span class="evt-eyebrow">MINI-MAPA DE ZONA</span>
            <div class="evt-map-zone-line">
              <span data-iconify="map-pin"></span>
              <strong>${esc(ev.zoneName)}</strong>
              ${ev.address ? `<span class="evt-map-addr">· ${esc(ev.address)}</span>` : ""}
            </div>
          </div>
          <div class="evt-map-head-right">
            <span class="evt-coords-badge">X ${Math.round(ev.coordX)} · Y ${Math.round(ev.coordY)}</span>
            <button type="button" class="evt-btn evt-btn-sm" data-evt-action="toggle-map-zoom">
              <span data-iconify="${state.mapFullView ? "crosshair" : "map-2"}"></span>
              <span>${state.mapFullView ? "Zoom zona" : "Mapa completo"}</span>
            </button>
          </div>
        </div>

        <div class="evt-map-viewport ${state.mapFullView ? "is-full" : "is-zoomed"}">
          <div class="evt-map-canvas" style="${mapStyle}">
            <img src="images/los_santos_map.webp" alt="Mapa de Los Santos" class="evt-map-img" draggable="false" />
            ${otherPins}
            <div class="evt-map-pin" style="left:${pos.left}%;top:${pos.top}%;">
              <span class="evt-map-pulse"></span>
              <span class="evt-map-dot"></span>
              <span class="evt-map-label">${esc(ev.zoneName)}</span>
            </div>
          </div>
          <div class="evt-map-crosshair-overlay" aria-hidden="true"></div>
          <button type="button" class="evt-btn evt-btn-primary evt-map-gps-fab" data-evt-gps="${ev.id}">
            <span data-iconify="${gpsDone ? "check" : "compass"}"></span>
            <span>${gpsDone ? "Ruta marcada en GPS" : "Marcar en GPS"}</span>
          </button>
        </div>
      </div>
    `;
  }

  function renderCreateView() {
    const d = state.draft;
    const pos = gtaToCss(d.coordX, d.coordY);
    const defaultCompany = state.me.canCreateCompany ? state.me.jobLabel : "";

    return `
      <div class="evt-create-shell">
        <div class="evt-create-head">
          <div>
            <span class="evt-eyebrow">NUEVO EVENTO EN LOS SANTOS</span>
            <h3>Publicar evento en el mapa</h3>
          </div>
          <button type="button" class="evt-btn evt-btn-sm" data-evt-action="close-create">
            <span data-iconify="arrow-left"></span>
            <span>Volver al listado</span>
          </button>
        </div>

        <div class="evt-create-grid">
          <div class="evt-create-form">
            <div class="evt-field">
              <label>TIPO DE ORGANIZADOR</label>
              <div class="evt-seg-row">
                <button type="button" class="evt-seg-btn ${d.organizerType === "user" ? "is-active" : ""}" data-evt-org="user">
                  <span data-iconify="user-filled"></span>
                  <span>Ciudadano (${esc(state.me.name)})</span>
                </button>
                <button type="button" class="evt-seg-btn ${d.organizerType === "company" ? "is-active" : ""}" data-evt-org="company">
                  <span data-iconify="briefcase"></span>
                  <span>Empresa${defaultCompany ? ` (${esc(defaultCompany)})` : ""}</span>
                </button>
              </div>
            </div>

            ${
              d.organizerType === "company"
                ? `<div class="evt-field">
                    <label>NOMBRE DE LA EMPRESA / LOCAL</label>
                    <input type="text" id="evt-inp-org-label" class="evt-input" maxlength="120" placeholder="Ej. LS Tactical Arena, Bahama Mamas..." value="${esc(d.organizerLabel || defaultCompany)}" autocomplete="off" />
                  </div>`
                : ""
            }

            <div class="evt-field">
              <label>TÍTULO DEL EVENTO</label>
              <input type="text" id="evt-inp-title" class="evt-input" maxlength="160" placeholder="Ej. Torneo Paintball 5v5 Nocturno" value="${esc(d.title)}" autocomplete="off" />
            </div>

            <div class="evt-field">
              <label>CATEGORÍA</label>
              <div class="evt-cat-grid">
                ${EVENT_CATEGORIES.map(
                  (c) => `<button type="button" class="evt-cat-pill ${d.category === c ? "is-active" : ""}" data-evt-draft-cat="${esc(c)}">${esc(c)}</button>`
                ).join("")}
              </div>
            </div>

            <div class="evt-row-3">
              <div class="evt-field">
                <label>FECHA Y HORA</label>
                <input type="text" id="evt-inp-date" class="evt-input" maxlength="60" placeholder="Hoy · 21:30" value="${esc(d.eventDate)}" autocomplete="off" />
              </div>
              <div class="evt-field">
                <label>ENTRADA ($0 = GRATIS)</label>
                <input type="number" id="evt-inp-fee" class="evt-input" min="0" max="1000000" value="${esc(d.entryFee)}" />
              </div>
              <div class="evt-field">
                <label>AFORO (0 = ILIMITADO)</label>
                <input type="number" id="evt-inp-cap" class="evt-input" min="0" max="500" value="${esc(d.maxCapacity)}" />
              </div>
            </div>

            <div class="evt-row-2">
              <div class="evt-field">
                <label>ZONA / RECINTO</label>
                <input type="text" id="evt-inp-zone" class="evt-input" maxlength="120" placeholder="Ej. La Mesa · Arena Paintball" value="${esc(d.zoneName)}" autocomplete="off" />
              </div>
              <div class="evt-field">
                <label>DIRECCIÓN / REFERENCIA</label>
                <input type="text" id="evt-inp-addr" class="evt-input" maxlength="160" placeholder="Ej. Popular St / Nave 4" value="${esc(d.address)}" autocomplete="off" />
              </div>
            </div>

            <div class="evt-field">
              <label>DETALLES, NORMAS Y PREMIOS</label>
              <textarea id="evt-inp-desc" class="evt-textarea" rows="4" placeholder="Explica en qué consiste el evento, requisitos, premios o punto de encuentro...">${esc(d.description)}</textarea>
            </div>

            ${d.error ? `<div class="evt-error-box">${esc(d.error)}</div>` : ""}

            <div class="evt-create-actions">
              <button type="button" class="evt-btn" data-evt-action="close-create">Cancelar</button>
              <button type="button" class="evt-btn evt-btn-primary" id="evt-submit-btn" ${d.submitting ? "disabled" : ""}>
                <span data-iconify="check"></span>
                <span>${d.submitting ? "Publicando..." : "Publicar evento"}</span>
              </button>
            </div>
          </div>

          <div class="evt-create-map-col">
            <div class="evt-picker-head">
              <div>
                <span class="evt-eyebrow">SELECTOR DE UBICACIÓN</span>
                <strong>Toca el mapa para fijar el punto GPS</strong>
              </div>
              <button type="button" class="evt-btn evt-btn-sm" data-evt-action="use-my-loc">
                <span data-iconify="crosshair"></span>
                <span>Mi ubicación</span>
              </button>
            </div>

            <div class="evt-preset-strip">
              ${PRESET_ZONES.map(
                (z, i) => `<button type="button" class="evt-preset-chip" data-evt-preset="${i}">${esc(z.label)}</button>`
              ).join("")}
            </div>

            <div class="evt-picker-map" id="evt-picker-map" title="Haz clic para situar el evento">
              <img src="images/los_santos_map.webp" alt="Mapa de Los Santos" class="evt-map-img" draggable="false" />
              <div class="evt-map-pin" id="evt-picker-pin" style="left:${pos.left}%;top:${pos.top}%;">
                <span class="evt-map-pulse"></span>
                <span class="evt-map-dot"></span>
              </div>
              <div class="evt-picker-coords" id="evt-picker-coords">
                X ${Math.round(d.coordX)} · Y ${Math.round(d.coordY)}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderDetailColumn(ev) {
    if (state.createOpen) return renderCreateView();

    if (!ev) {
      return `
        <div class="evt-empty-state">
          <div class="evt-empty-icon" data-iconify="calendar"></div>
          <h3>Sin eventos en esta vista</h3>
          <p>Prueba a cambiar los filtros o crea un evento nuevo para empresas o ciudadanos.</p>
          <button type="button" class="evt-btn evt-btn-primary" data-evt-action="open-create">
            <span data-iconify="plus"></span>
            <span>Crear evento</span>
          </button>
        </div>
      `;
    }

    const capText = ev.maxCapacity > 0 ? `${ev.attendeesCount} / ${ev.maxCapacity}` : `${ev.attendeesCount} confirmados`;
    const capPct = ev.maxCapacity > 0 ? Math.min(100, Math.round((ev.attendeesCount / ev.maxCapacity) * 100)) : 0;
    const isFull = ev.maxCapacity > 0 && ev.attendeesCount >= ev.maxCapacity && !ev.isAttending;

    return `
      <div class="evt-detail-scroll">
        <article class="evt-detail-card">
          <div class="evt-detail-banner">
            <div class="evt-detail-title-wrap">
              <div class="evt-detail-tags">
                <span class="evt-badge evt-badge-solid">${esc(ev.category.toUpperCase())}</span>
                <span class="evt-badge">${ev.organizerType === "company" ? "EMPRESA" : "CIUDADANO"}</span>
                <span class="evt-badge">${formatMoney(ev.entryFee)}</span>
              </div>
              <h3 class="evt-detail-title">${esc(ev.title)}</h3>
              <div class="evt-detail-org">
                <span data-iconify="${ev.organizerType === "company" ? "briefcase" : "user-filled"}"></span>
                <span>Organizado por <strong>${esc(ev.organizerLabel)}</strong></span>
              </div>
            </div>
            <div class="evt-detail-date-box">
              <span class="evt-eyebrow">FECHA Y HORA</span>
              <strong>${esc(ev.eventDate)}</strong>
            </div>
          </div>

          ${renderMiniMap(ev)}

          <div class="evt-detail-body-grid">
            <div class="evt-info-panel">
              <span class="evt-eyebrow">DETALLES DEL EVENTO</span>
              <div class="evt-desc-text">${esc(ev.description)}</div>
            </div>

            <div class="evt-rsvp-panel">
              <div class="evt-rsvp-head">
                <div>
                  <span class="evt-eyebrow">ASISTENCIA</span>
                  <strong>${capText}</strong>
                </div>
                <span class="evt-badge">${ev.maxCapacity > 0 ? `${capPct}% aforo` : "Abierto"}</span>
              </div>

              ${
                ev.maxCapacity > 0
                  ? `<div class="evt-cap-bar"><div class="evt-cap-fill" style="width:${capPct}%"></div></div>`
                  : ""
              }

              <div class="evt-attendees-list">
                ${
                  (ev.attendeesPreview || []).length
                    ? ev.attendeesPreview
                        .map((name) => `<span class="evt-attendee-chip">${esc(name)}</span>`)
                        .join("")
                    : `<span class="evt-muted">Sé el primero en confirmar asistencia.</span>`
                }
              </div>

              <div class="evt-rsvp-actions">
                <button type="button" class="evt-btn ${ev.isAttending ? "" : "evt-btn-primary"}" data-evt-rsvp="${ev.id}" ${isFull ? "disabled" : ""}>
                  <span data-iconify="${ev.isAttending ? "x" : "check"}"></span>
                  <span>${isFull ? "Aforo completo" : ev.isAttending ? "Cancelar asistencia" : "Confirmar asistencia"}</span>
                </button>
                <button type="button" class="evt-btn" data-evt-gps="${ev.id}">
                  <span data-iconify="compass"></span>
                  <span>Marcar en GPS</span>
                </button>
                ${
                  ev.isOwner
                    ? `<button type="button" class="evt-btn evt-btn-danger" data-evt-delete="${ev.id}">
                        <span data-iconify="trash"></span>
                        <span>Cancelar evento</span>
                      </button>`
                    : ""
                }
              </div>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  function renderListColumn(filtered, selected) {
    return `
      <div class="evt-list-col">
        <div class="evt-search-wrap">
          <span class="evt-search-ico" data-iconify="search"></span>
          <input type="text" id="evt-search-input" class="evt-input evt-search-input" placeholder="Buscar evento, zona o empresa..." value="${esc(state.search)}" autocomplete="off" />
        </div>

        <div class="evt-cat-filter-strip">
          <button type="button" class="evt-cat-pill ${state.filterCategory === "all" ? "is-active" : ""}" data-evt-filter-cat="all">Todas</button>
          ${EVENT_CATEGORIES.map(
            (c) => `<button type="button" class="evt-cat-pill ${state.filterCategory === c ? "is-active" : ""}" data-evt-filter-cat="${esc(c)}">${esc(c)}</button>`
          ).join("")}
        </div>

        <div class="evt-list-meta">
          <span>EVENTOS ACTIVOS</span>
          <span>${filtered.length}</span>
        </div>

        <div class="evt-list-scroll">
          ${
            filtered.length
              ? filtered
                  .map((ev) => {
                    const isSel = !state.createOpen && selected && selected.id === ev.id;
                    const cap = ev.maxCapacity > 0 ? `${ev.attendeesCount}/${ev.maxCapacity}` : `${ev.attendeesCount}`;
                    return `
                      <div class="evt-card-item ${isSel ? "is-selected" : ""}" data-evt-select="${ev.id}">
                        <div class="evt-card-top">
                          <span class="evt-mini-tag">${esc(ev.category)}</span>
                          <span class="evt-mini-tag ${ev.organizerType === "company" ? "is-emp" : ""}">${ev.organizerType === "company" ? "EMPRESA" : "USUARIO"}</span>
                          <span class="evt-card-date">${esc(ev.eventDate)}</span>
                        </div>
                        <div class="evt-card-title">${esc(ev.title)}</div>
                        <div class="evt-card-zone">
                          <span data-iconify="map-pin"></span>
                          <span>${esc(ev.zoneName)}</span>
                        </div>
                        <div class="evt-card-foot">
                          <span>${esc(ev.organizerLabel)}</span>
                          <span class="evt-card-stats">
                            <strong>${formatMoney(ev.entryFee)}</strong> · ${cap} asist.
                          </span>
                        </div>
                      </div>
                    `;
                  })
                  .join("")
              : `<div class="evt-list-empty">No hay eventos que coincidan con tu búsqueda.</div>`
          }
        </div>
      </div>
    `;
  }

  function renderEventsApp() {
    const root = document.getElementById("events-app");
    if (!root) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(root, renderEventsAppInner);
    } else {
      renderEventsAppInner();
    }
  }

  function renderEventsAppInner() {
    const root = document.getElementById("events-app");
    if (!root) return;

    const filtered = getFilteredEvents();
    const selected = getSelectedEvent();
    if (selected && !state.selectedId) state.selectedId = selected.id;

    root.innerHTML = `
      <div class="evt-shell">
        <header class="evt-topbar">
          <div class="evt-brand">
            <div class="evt-brand-icon" data-iconify="confetti"></div>
            <div>
              <span class="evt-eyebrow">IFRUIT OS · AGENDA DE LA CIUDAD</span>
              <h2>Eventos <span class="evt-count-pill">${state.events.length} activos</span></h2>
            </div>
          </div>

          <div class="evt-scope-tabs" role="tablist">
            <button type="button" class="evt-scope-btn ${state.filterScope === "all" ? "is-active" : ""}" data-evt-scope="all">Todos</button>
            <button type="button" class="evt-scope-btn ${state.filterScope === "company" ? "is-active" : ""}" data-evt-scope="company">Empresas</button>
            <button type="button" class="evt-scope-btn ${state.filterScope === "user" ? "is-active" : ""}" data-evt-scope="user">Ciudadanos</button>
            <button type="button" class="evt-scope-btn ${state.filterScope === "attending" ? "is-active" : ""}" data-evt-scope="attending">Mis asistencias</button>
          </div>

          <div class="evt-top-actions">
            <button type="button" class="evt-btn evt-btn-primary" data-evt-action="${state.createOpen ? "close-create" : "open-create"}">
              <span data-iconify="${state.createOpen ? "x" : "plus"}"></span>
              <span>${state.createOpen ? "Cerrar creador" : "Crear evento"}</span>
            </button>
          </div>
        </header>

        <div class="evt-workspace ${state.createOpen ? "is-create" : ""}">
          ${state.createOpen ? "" : renderListColumn(filtered, selected)}
          <main class="evt-main-col">
            ${renderDetailColumn(selected)}
          </main>
        </div>
      </div>
    `;

    if (typeof window.renderIconifyIcons === "function") {
      window.renderIconifyIcons(root);
    }
  }

  async function loadEvents(silent = false) {
    if (!silent) state.loading = true;
    const res = await nuiEvents("eventsGetAll");
    state.loading = false;
    if (res && res.ok) {
      state.events = Array.isArray(res.events) ? res.events : [];
      if (res.me) {
        state.me = res.me;
        if (!state.draft.organizerLabel && res.me.canCreateCompany) {
          state.draft.organizerLabel = res.me.jobLabel || "";
        }
      }
      if (!state.selectedId && state.events.length) {
        state.selectedId = state.events[0].id;
      }
    }
    renderEventsApp();
  }

  function syncDraftFromDom() {
    const getVal = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : null;
    };
    const org = getVal("evt-inp-org-label");
    if (org !== null) state.draft.organizerLabel = org;
    const title = getVal("evt-inp-title");
    if (title !== null) state.draft.title = title;
    const date = getVal("evt-inp-date");
    if (date !== null) state.draft.eventDate = date;
    const fee = getVal("evt-inp-fee");
    if (fee !== null) state.draft.entryFee = fee;
    const cap = getVal("evt-inp-cap");
    if (cap !== null) state.draft.maxCapacity = cap;
    const zone = getVal("evt-inp-zone");
    if (zone !== null) state.draft.zoneName = zone;
    const addr = getVal("evt-inp-addr");
    if (addr !== null) state.draft.address = addr;
    const desc = getVal("evt-inp-desc");
    if (desc !== null) state.draft.description = desc;
  }

  async function handleSubmitCreate() {
    syncDraftFromDom();
    const d = state.draft;
    if (d.title.trim().length < 4) {
      d.error = "El título debe tener al menos 4 caracteres.";
      renderEventsApp();
      return;
    }
    if (d.description.trim().length < 10) {
      d.error = "Describe el evento con al menos 10 caracteres.";
      renderEventsApp();
      return;
    }
    d.error = "";
    d.submitting = true;
    renderEventsApp();

    const res = await nuiEvents("eventsCreate", {
      organizerType: d.organizerType,
      organizerLabel: d.organizerLabel.trim(),
      title: d.title.trim(),
      category: d.category,
      eventDate: d.eventDate.trim() || "Hoy · 21:30",
      entryFee: Number(d.entryFee) || 0,
      maxCapacity: Number(d.maxCapacity) || 0,
      zoneName: d.zoneName.trim() || "Los Santos",
      address: d.address.trim(),
      coordX: Number(d.coordX) || 0,
      coordY: Number(d.coordY) || 0,
      coordZ: Number(d.coordZ) || 30,
      description: d.description.trim(),
    });

    d.submitting = false;
    if (!res || !res.ok) {
      d.error = res?.message || "No se pudo publicar el evento.";
      renderEventsApp();
      return;
    }

    state.events = Array.isArray(res.events) ? res.events : state.events;
    state.selectedId = res.eventId || state.events[0]?.id || null;
    state.createOpen = false;
    state.mapFullView = false;
    d.title = "";
    d.description = "";
    d.error = "";
    renderEventsApp();
  }

  function bindEventsOnce() {
    if (state.initialized) return;
    state.initialized = true;

    document.addEventListener("input", (e) => {
      const root = document.getElementById("events-app");
      if (!root || root.hidden) return;
      if (e.target?.id === "evt-search-input") {
        state.search = e.target.value || "";
        const listCol = root.querySelector(".evt-list-col");
        if (listCol) {
          const pos = e.target.selectionStart;
          const filtered = getFilteredEvents();
          const selected = getSelectedEvent();
          const wrap = document.createElement("div");
          wrap.innerHTML = renderListColumn(filtered, selected);
          listCol.replaceWith(wrap.firstElementChild);
          const nextInp = document.getElementById("evt-search-input");
          if (nextInp) {
            nextInp.focus();
            nextInp.setSelectionRange(pos, pos);
          }
          if (typeof window.renderIconifyIcons === "function") window.renderIconifyIcons(root);
        }
      }
    });

    document.addEventListener("click", async (e) => {
      const root = document.getElementById("events-app");
      if (!root || root.hidden) return;

      const pickerMap = e.target.closest("#evt-picker-map");
      if (pickerMap) {
        const rect = pickerMap.getBoundingClientRect();
        const leftPct = clamp(((e.clientX - rect.left) / rect.width) * 100, 4, 96);
        const topPct = clamp(((e.clientY - rect.top) / rect.height) * 100, 4, 96);
        const gta = cssToGta(leftPct, topPct);
        state.draft.coordX = gta.x;
        state.draft.coordY = gta.y;
        const pin = document.getElementById("evt-picker-pin");
        if (pin) {
          pin.style.left = `${leftPct}%`;
          pin.style.top = `${topPct}%`;
        }
        const badge = document.getElementById("evt-picker-coords");
        if (badge) badge.textContent = `X ${Math.round(gta.x)} · Y ${Math.round(gta.y)}`;
        return;
      }

      const scopeBtn = e.target.closest("[data-evt-scope]");
      if (scopeBtn) {
        state.filterScope = scopeBtn.dataset.evtScope;
        state.createOpen = false;
        renderEventsApp();
        return;
      }

      const fCatBtn = e.target.closest("[data-evt-filter-cat]");
      if (fCatBtn) {
        state.filterCategory = fCatBtn.dataset.evtFilterCat;
        renderEventsApp();
        return;
      }

      const selectEl = e.target.closest("[data-evt-select]");
      if (selectEl) {
        state.selectedId = Number(selectEl.dataset.evtSelect);
        state.createOpen = false;
        state.mapFullView = false;
        renderEventsApp();
        return;
      }

      const orgBtn = e.target.closest("[data-evt-org]");
      if (orgBtn) {
        syncDraftFromDom();
        state.draft.organizerType = orgBtn.dataset.evtOrg;
        renderEventsApp();
        return;
      }

      const draftCat = e.target.closest("[data-evt-draft-cat]");
      if (draftCat) {
        syncDraftFromDom();
        state.draft.category = draftCat.dataset.evtDraftCat;
        renderEventsApp();
        return;
      }

      const presetBtn = e.target.closest("[data-evt-preset]");
      if (presetBtn) {
        syncDraftFromDom();
        const z = PRESET_ZONES[Number(presetBtn.dataset.evtPreset)];
        if (z) {
          state.draft.zoneName = z.zoneName;
          state.draft.address = z.address;
          state.draft.coordX = z.x;
          state.draft.coordY = z.y;
          state.draft.coordZ = z.z;
          renderEventsApp();
        }
        return;
      }

      const gpsBtn = e.target.closest("[data-evt-gps]");
      if (gpsBtn) {
        const id = Number(gpsBtn.dataset.evtGps);
        const ev = state.events.find((x) => x.id === id);
        if (ev) {
          await nuiEvents("setGps", { x: ev.coordX, y: ev.coordY });
          state.gpsFeedbackId = ev.id;
          renderEventsApp();
          setTimeout(() => {
            if (state.gpsFeedbackId === ev.id) {
              state.gpsFeedbackId = null;
              if (!root.hidden) renderEventsApp();
            }
          }, 2600);
        }
        return;
      }

      const rsvpBtn = e.target.closest("[data-evt-rsvp]");
      if (rsvpBtn) {
        const id = Number(rsvpBtn.dataset.evtRsvp);
        const res = await nuiEvents("eventsToggleRsvp", { eventId: id });
        if (res && res.ok && Array.isArray(res.events)) {
          state.events = res.events;
          renderEventsApp();
        }
        return;
      }

      const delBtn = e.target.closest("[data-evt-delete]");
      if (delBtn) {
        const id = Number(delBtn.dataset.evtDelete);
        const res = await nuiEvents("eventsDelete", { eventId: id });
        if (res && res.ok && Array.isArray(res.events)) {
          state.events = res.events;
          state.selectedId = state.events[0]?.id || null;
          renderEventsApp();
        }
        return;
      }

      if (e.target.closest("#evt-submit-btn")) {
        await handleSubmitCreate();
        return;
      }

      const act = e.target.closest("[data-evt-action]")?.dataset.evtAction;
      if (!act) return;

      if (act === "open-create") {
        state.createOpen = true;
        state.draft.error = "";
        renderEventsApp();
      } else if (act === "close-create") {
        state.createOpen = false;
        renderEventsApp();
      } else if (act === "toggle-map-zoom") {
        state.mapFullView = !state.mapFullView;
        renderEventsApp();
      } else if (act === "use-my-loc") {
        syncDraftFromDom();
        const loc = await nuiEvents("getCurrentLocation");
        if (loc && loc.ok) {
          state.draft.coordX = Number(loc.x) || 0;
          state.draft.coordY = Number(loc.y) || 0;
          state.draft.coordZ = Number(loc.z) || 30;
          if (loc.zone) state.draft.zoneName = loc.zone;
          if (loc.place) state.draft.address = loc.place;
          renderEventsApp();
        }
      }
    });

    window.addEventListener("message", (event) => {
      const msg = event.data;
      if (!msg || msg.action !== "eventsUpdated") return;
      const root = document.getElementById("events-app");
      if (root && !root.hidden) {
        loadEvents(true);
      }
    });
  }

  (window.DP_APP_HANDLERS ||= {}).events = async () => {
    bindEventsOnce();
    if (typeof window.openAppScreen === "function") {
      window.openAppScreen("events");
    } else {
      const desktop = document.getElementById("desktop-screen");
      if (desktop) desktop.hidden = true;
      const root = document.getElementById("events-app");
      if (root) root.hidden = false;
    }
    state.createOpen = false;
    renderEventsApp();
    await loadEvents(false);
  };
})();
