// ============================================================================
// DP-PHONE · MOTOR COMPARTIDO DE PORTALES DE TRABAJO
// Alimenta: MDT (LSPD / BSDP), SAED (EMS), TALLER (Multi-Taller) y TAXI
// ============================================================================
(() => {
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const ico = (name) =>
    window.iconifySvg ? window.iconifySvg(name, "ui-icon") : "";

  const isVid = (url) => /\.(webm|mp4|mov)(\?.*)?$/i.test(String(url || "").split("#")[0]);

  function fmtDate(ts) {
    const n = Number(ts || 0);
    if (!n) return "Ahora";
    const d = new Date(n > 1e12 ? n : n * 1000);
    if (isNaN(d.getTime())) return "Ahora";
    return d.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function currentImei() {
    return String(window.PhoneData?.imei || "DEV-LOCAL");
  }

  async function jpCall(action, payload = {}) {
    if (typeof window.nui === "function") {
      try {
        return await window.nui(action, payload);
      } catch (err) {
        console.error("[DP-Phone JobPortal] Error NUI:", action, err);
        return { ok: false, message: "Error de comunicación con el servidor." };
      }
    }
    return { ok: false, message: "Sin conexión NUI." };
  }

  // Registro de instancias activas por portal
  const INSTANCES = {};

  window.DPJobPortal = {
    register(config) {
      const portalKey = config.portal; // "mdt" | "ems" | "taller" | "taxi"
      const appId = config.appId; // "mdt" | "ems" | "mechanic" | "taxi"
      const sectionId = config.sectionId; // "mdt-app" | "ems-app" | "taller-app" | "taxi-app"

      const state = {
        loading: false,
        authenticated: false,
        needsSetup: false,
        stolenOrOtherOwner: false,
        playerHasJob: false,
        playerJobMeta: null,
        ownBadgeId: "",
        firstTimeHint: null,
        pendingLoginBadge: "",
        pendingLoginPass: "",
        suggestedName: "",
        authError: "",
        authSuccess: "",
        taxiPublicTab: config.allowCitizenTaxi === true ? false : false,
        account: null,
        records: [],
        staff: [],
        stats: { totalStaff: 0, onDutyStaff: 0, totalRecords: 0 },
        dutyStartedAt: 0,
        serverClockOffsetSec: 0,
        radioChannel: "NINGUNO",
        blip: { sprite: 56, color: 38 },
        dutyTimerInterval: null,
        activeView: "home",
        collapsedGroups: {},
        createOpen: false,
        captureDraftUrl: "",
        citizens: [],
        citizenQuery: "",
        citizensLoaded: false,
        vehicles: [],
        vehicleQuery: "",
        vehiclesLoaded: false,
        searchFilter: "",
        editingStaffCid: null,
        selectedStaffCid: null,
        staffSearchQuery: "",
        staffDraftAssignments: null, // { [divCode]: { code, name, enabled, role, isPrimary } }
        staffDraftLicenses: null,
        staffReason: "",
        staffReportOpen: false,
        staffReportPage: 1,
        staffDraftStatus: "Activo",
        staffDraftReportType: "Evaluación",
        openSelectKey: null,
        refMenuOpen: false,
        refSearch: "",
        boloTab: "active", // "active" | "history"
        boloSearch: "",
        boloSelectedId: null,
        boloPhotoDraft: "",
        pcSearch: "",
        pcChapter: "Todas",
        pcSelectedArt: null,
        calYear: new Date().getFullYear(),
        calMonth: new Date().getMonth(),
        calSelectedIso: "",
        calEditingNoteId: null,
        calDeleteConfirmId: null,
        calLiveTyping: null, // { dateIso, noteId, editorName, editorGrade, timer }
        calSaveTimers: {},
        licMode: "citizen", // "citizen" | "internal"
        licSelectedKey: "",
        licHolders: [],
        licHoldersLoading: false,
        licHolderSearch: "",
        licCategory: "Todas",
        licFilterQuery: "",
        licInternalQuery: "",
        licSelectedAgentCid: "",
        licCatalogLoaded: false,
        licGrantModal: null,
        licGrantQuery: "",
        licGrantCitizens: [],
        licGrantSearching: false,
        licCreateModal: null,
        annSearch: "",
        annExpanded: {},
        annCreateModal: null,
        brSearch: "",
        brStatusFilter: "all",
        brSelectedId: null,
        brTab: "notes",
        brNoteTag: "Consigna",
        brQuickNoteDraft: "",
        brUnitDraft: "",
        brBrushColor: "#ffffff",
        brBrushSize: 4,
        brBoardBg: "",
        brLiveCanvasUrl: "",
        brMediaCaption: "",
        brCreateModal: null,
        brZoomImg: "",
        appTab: "citizen",
        appSearch: "",
        appStatusFilter: "all",
        appReadId: null,
        appCreateModal: null,
        repSearch: "",
        repCorpFilter: "Todos los cuerpos",
        repTagFilter: "Todas las etiquetas",
        repPage: 1,
        repSelectedId: null,
        repModal: null,
        repSearchCitizens: [],
        repNoteDraft: "",
        toastMsg: "",
        tmapTool: "draw", // "draw" | "hotspot" | "pin"
        tmapColor: "#ffffff",
        tmapStrokes: [], // [{ color, points: [{x,y}] }]
        tmapMarkers: [], // [{ kind: "hotspot"|"pin", x, y, label }]
        tmapTitle: "",
        tmapNoteText: "",
      };

      const getRoot = () => document.getElementById(sectionId);

      function showToast(msg) {
        const text = String(msg || "").trim();
        if (!text) return;
        state.toastMsg = text;
        if (typeof showNotification === "function") {
          showNotification({
            appName: state.account?.dept?.shortName || config.portalLabel || "MDT",
            icon: config.icon || "shield-star",
            title: state.account?.dept?.shortName || config.portalLabel || "MDT",
            message: text,
            duration: 2800,
          });
        }
      }

      function canAccessItem(it) {
        if (!it) return false;
        const acc = state.account;
        if (!acc) return true;
        // Altos mandos (isBoss o rango >= 12) ven todo
        if (acc.isBoss || Number(acc.gradeLevel || 0) >= 12) return true;
        if (typeof it.minGrade === "number" && Number(acc.gradeLevel || 0) < it.minGrade) {
          return false;
        }
        if (Array.isArray(it.divisions) && it.divisions.length) {
          const myDiv = String(acc.division || "").toLowerCase();
          const okDiv = it.divisions.some((d) => myDiv.includes(String(d).toLowerCase()));
          if (!okDiv) return false;
        }
        return true;
      }

      function getCategoriesMap() {
        const map = {};
        (config.groups || []).forEach((g) => {
          (g.items || []).forEach((it) => {
            map[it.id] = it;
          });
        });
        return map;
      }

      async function bootstrap() {
        state.loading = true;
        state.authError = "";
        render();
        const res = await jpCall("jobPortalBootstrap", {
          portal: portalKey,
          imei: currentImei(),
        });
        state.loading = false;
        if (!res || !res.ok) {
          state.authError = res?.message || "No se pudo conectar con el servidor.";
          render();
          return;
        }
        state.playerHasJob = Boolean(res.playerHasJob);
        state.playerJobMeta = res.playerJobMeta || null;
        state.stolenOrOtherOwner = Boolean(res.stolenOrOtherOwner);
        state.ownBadgeId = res.ownBadgeId || "";
        state.firstTimeHint = res.firstTimeHint || null;

        if (res.authenticated && res.data) {
          applyAuthenticatedData(res.data);
        } else {
          state.authenticated = false;
          state.needsSetup = false;
          state.account = null;
          if (config.allowCitizenTaxi && !state.playerHasJob && !state.stolenOrOtherOwner) {
            state.taxiPublicTab = true;
          }
        }
        render();
      }

      function formatDurationHMS(totalSec) {
        const s = Math.max(0, Math.floor(Number(totalSec) || 0));
        const hh = String(Math.floor(s / 3600)).padStart(2, "0");
        const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
        const ss = String(s % 60).padStart(2, "0");
        return `${hh}:${mm}:${ss}`;
      }

      function formatDurationShort(totalSec) {
        const s = Math.max(0, Math.floor(Number(totalSec) || 0));
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        if (h > 0) return `${h}h ${m}m`;
        return `${m}m`;
      }

      function getCurrentDutyElapsedSec() {
        if (!state.account?.onDuty || !state.dutyStartedAt) return 0;
        const nowServer = Math.floor(Date.now() / 1000) + (state.serverClockOffsetSec || 0);
        return Math.max(0, nowServer - state.dutyStartedAt);
      }

      function stopDutyTimer() {
        if (state.dutyTimerInterval) {
          clearInterval(state.dutyTimerInterval);
          state.dutyTimerInterval = null;
        }
      }

      function renderClockDigitsMarkup(hmsStr) {
        return String(hmsStr || "00:00:00")
          .split("")
          .map((ch, idx) =>
            ch === ":"
              ? `<span class="jp-digit-sep">:</span>`
              : `<span class="jp-digit" data-jp-digit-idx="${idx}">${ch}</span>`,
          )
          .join("");
      }

      function syncDutyTimerLoop() {
        stopDutyTimer();
        if (!state.authenticated || !state.account?.onDuty || !state.dutyStartedAt) return;
        let lastStr = formatDurationHMS(getCurrentDutyElapsedSec());
        state.dutyTimerInterval = setInterval(() => {
          const root = getRoot();
          if (!root || root.hidden) return;
          const clockEl = root.querySelector("#jp-duty-clock");
          if (!clockEl) return;
          const nextStr = formatDurationHMS(getCurrentDutyElapsedSec());
          if (nextStr === lastStr) return;
          const digitEls = clockEl.querySelectorAll("[data-jp-digit-idx]");
          if (digitEls.length) {
            digitEls.forEach((el) => {
              const i = Number(el.dataset.jpDigitIdx);
              if (nextStr[i] !== lastStr[i]) {
                el.textContent = nextStr[i];
                el.classList.remove("is-flip");
                void el.offsetWidth;
                el.classList.add("is-flip");
              }
            });
          } else {
            clockEl.innerHTML = renderClockDigitsMarkup(nextStr);
          }
          lastStr = nextStr;
        }, 1000);
      }

      function applyAuthenticatedData(data) {
        state.authenticated = true;
        state.needsSetup = false;
        state.account = data.account || null;
        state.records = Array.isArray(data.records) ? data.records : [];
        state.staff = Array.isArray(data.staff) ? data.staff : [];
        state.stats = data.stats || { totalStaff: 0, onDutyStaff: 0, totalRecords: 0 };
        state.dutyStartedAt = Number(data.dutyStartedAt) || 0;
        if (Number(data.serverNow) > 0) {
          state.serverClockOffsetSec = Number(data.serverNow) - Math.floor(Date.now() / 1000);
        }
        state.radioChannel = data.radioChannel || "NINGUNO";
        if (data.blip && typeof data.blip === "object") {
          state.blip = {
            sprite: Number(data.blip.sprite) || 56,
            color: Number(data.blip.color ?? 38),
          };
        }
        state.authError = "";
        state.authSuccess = "";
        syncDutyTimerLoop();
      }

      async function refreshPortalData() {
        const res = await jpCall("jobPortalBootstrap", {
          portal: portalKey,
          imei: currentImei(),
        });
        if (res?.ok && res.authenticated && res.data) {
          applyAuthenticatedData(res.data);
          render();
        }
      }

      async function loadCitizens(query = "") {
        state.citizenQuery = query;
        const res = await jpCall("jobPortalSearchCitizens", { portal: portalKey, query });
        state.citizens = Array.isArray(res?.citizens) ? res.citizens : [];
        state.citizensLoaded = true;
        render();
      }

      async function loadLicenseCatalog() {
        const res = await jpCall("jobPortalGetLicenseCatalog", {});
        if (res?.ok && Array.isArray(res.customDefinitions)) {
          window.DPMdtLicensesCatalog?.setCustomDefinitions(res.customDefinitions);
          state.licCatalogLoaded = true;
          render();
        }
      }

      async function loadLicenseHolders(licenseKey) {
        if (!licenseKey) return;
        state.licSelectedKey = licenseKey;
        state.licHoldersLoading = true;
        render();
        const res = await jpCall("jobPortalGetLicenseHolders", { licenseKey });
        state.licHoldersLoading = false;
        state.licHolders = Array.isArray(res?.holders) ? res.holders : [];
        render();
      }

      async function searchGrantCitizens(query = "") {
        state.licGrantQuery = query;
        state.licGrantSearching = true;
        render();
        const res = await jpCall("jobPortalSearchServerCitizens", { query });
        state.licGrantSearching = false;
        state.licGrantCitizens = Array.isArray(res?.citizens) ? res.citizens : [];
        render();
      }

      async function loadVehicles(query = "") {
        state.vehicleQuery = query;
        const res = await jpCall("jobPortalSearchVehicles", { portal: portalKey, query });
        state.vehicles = Array.isArray(res?.vehicles) ? res.vehicles : [];
        state.vehiclesLoaded = true;
        render();
      }

      function renderAuthHeader(title, sub) {
        return `
          <header class="jp-header">
            <div class="jp-head-left">
              <div class="jp-head-icon">${ico(config.icon)}</div>
              <div class="jp-head-titles">
                <span class="jp-head-eyebrow">IFRUIT OS · TERMINAL PROFESIONAL</span>
                <div class="jp-head-title-row">
                  <h1>${esc(title)}</h1>
                  <span class="jp-badge-pill">${esc(sub)}</span>
                </div>
              </div>
            </div>
            <div class="jp-head-right">
              <span class="jp-badge-pill">ACCESO SEGURO</span>
            </div>
          </header>
        `;
      }

      function renderLoginScreen() {
        const deptTitle = state.playerJobMeta?.fullName || config.defaultTitle;
        const deptBadge = state.playerJobMeta?.code || config.defaultBadge;

        const taxiSwitchHtml = config.allowCitizenTaxi
          ? `
            <div class="jp-auth-tabs">
              <button type="button" class="jp-btn ${state.taxiPublicTab ? "is-primary" : ""}" data-jp-taxi-mode="citizen">
                ${ico("car")}<span>Pedir un Taxi</span>
              </button>
              <button type="button" class="jp-btn ${!state.taxiPublicTab ? "is-primary" : ""}" data-jp-taxi-mode="driver">
                ${ico("shield-star")}<span>Acceso Conductores</span>
              </button>
            </div>
          `
          : "";

        if (config.allowCitizenTaxi && state.taxiPublicTab) {
          return `
            ${renderAuthHeader("Downtown Cab Co.", "SERVICIO 24H")}
            <div class="jp-auth-wrap">
              ${taxiSwitchHtml}
              <form class="jp-auth-card" id="jp-taxi-request-form">
                <div class="jp-auth-head">
                  <div class="jp-head-icon">${ico("car")}</div>
                  <div>
                    <h2>Solicitar Taxi en tu ubicación</h2>
                    <p>Enviaremos tus coordenadas GPS directamente a la central de conductores.</p>
                  </div>
                </div>
                <div class="jp-field">
                  <label>Destino aproximado</label>
                  <input type="text" class="jp-input" id="jp-taxi-dest" placeholder="Ej. Comisaría Mission Row, Aeropuerto LSIA, Casino..." autocomplete="off" />
                </div>
                <div class="jp-field">
                  <label>Nota para el taxista (opcional)</label>
                  <textarea class="jp-textarea" id="jp-taxi-note" placeholder="Ej. Estoy en la puerta principal con chaqueta negra..."></textarea>
                </div>
                ${state.authError ? `<div class="jp-alert-box">${esc(state.authError)}</div>` : ""}
                ${state.authSuccess ? `<div class="jp-success-box">${esc(state.authSuccess)}</div>` : ""}
                <button type="submit" class="jp-btn is-primary">
                  ${ico("map-pin")}<span>Pedir Taxi ahora</span>
                </button>
              </form>
            </div>
          `;
        }

        if (state.needsSetup) {
          return `
            ${renderAuthHeader(deptTitle, "ACTIVACIÓN")}
            <div class="jp-auth-wrap">
              <form class="jp-auth-card" id="jp-setup-form">
                <div class="jp-auth-head">
                  <div class="jp-head-icon">${ico("lock")}</div>
                  <div>
                    <h2>Primer acceso · Configurar cuenta</h2>
                    <p>Debes indicar tu nombre de personaje y cambiar la contraseña provisional por una personal.</p>
                  </div>
                </div>
                <div class="jp-field">
                  <label>ID de Placa / Empleado asignado</label>
                  <input type="text" class="jp-input" value="${esc(state.pendingLoginBadge)}" disabled />
                </div>
                <div class="jp-field">
                  <label>Nombre completo del personaje</label>
                  <input type="text" class="jp-input" id="jp-setup-name" value="${esc(state.suggestedName)}" placeholder="Nombre y apellido IC" required autocomplete="off" />
                </div>
                <div class="jp-field">
                  <label>Nueva contraseña personal</label>
                  <input type="password" class="jp-input" id="jp-setup-pass" placeholder="Mínimo 4 caracteres" required autocomplete="new-password" />
                </div>
                <div class="jp-field">
                  <label>Confirmar nueva contraseña</label>
                  <input type="password" class="jp-input" id="jp-setup-confirm" placeholder="Repite tu nueva contraseña" required autocomplete="new-password" />
                </div>
                ${state.authError ? `<div class="jp-alert-box">${esc(state.authError)}</div>` : ""}
                <div style="display:flex;gap:8px;justify-content:flex-end;">
                  <button type="button" class="jp-btn" id="jp-setup-cancel">Volver</button>
                  <button type="submit" class="jp-btn is-primary">Guardar y entrar</button>
                </div>
              </form>
            </div>
          `;
        }

        const hintHtml = state.firstTimeHint
          ? `
            <div class="jp-hint-box">
              <div class="jp-hint-row">
                <strong>Credencial provisional de alta (solo primer acceso)</strong>
                <button type="button" class="jp-btn is-sm" id="jp-fill-provisional">Rellenar</button>
              </div>
              <div>ID Placa / Empleado: <strong>${esc(state.firstTimeHint.badgeId)}</strong></div>
              <div>Contraseña provisional: <strong>${esc(state.firstTimeHint.defaultPassword)}</strong></div>
              <span style="font-size:10.5px;color:#9ca3af;">Al iniciar sesión se te obligará a cambiar esta contraseña por una privada.</span>
            </div>
          `
          : "";

        return `
          ${renderAuthHeader(deptTitle, deptBadge)}
          <div class="jp-auth-wrap">
            ${taxiSwitchHtml}
            <form class="jp-auth-card" id="jp-login-form">
              <div class="jp-auth-head">
                <div class="jp-head-icon">${ico(config.icon)}</div>
                <div>
                  <h2>Inicio de sesión · ${esc(config.portalLabel)}</h2>
                  <p>${
                    state.stolenOrOtherOwner
                      ? "Dispositivo bloqueado para sesión externa. Se requieren credenciales válidas."
                      : "Introduce tu ID de placa/empleado y tu contraseña personal."
                  }</p>
                </div>
              </div>

              ${hintHtml}

              <div class="jp-field">
                <label>ID de Placa / Empleado (Citizen ID)</label>
                <input type="text" class="jp-input" id="jp-login-badge" value="${esc(
                  !state.stolenOrOtherOwner ? state.ownBadgeId : "",
                )}" placeholder="Ej. ABC12345" required autocomplete="off" />
              </div>

              <div class="jp-field">
                <label>Contraseña</label>
                <input type="password" class="jp-input" id="jp-login-pass" placeholder="Introduce tu contraseña" required autocomplete="current-password" />
              </div>

              ${state.authError ? `<div class="jp-alert-box">${esc(state.authError)}</div>` : ""}

              <button type="submit" class="jp-btn is-primary">
                ${ico("lock")}<span>Acceder al terminal</span>
              </button>
            </form>
          </div>
        `;
      }

      function renderHomeView() {
        const acc = state.account;
        const announcements = state.records.filter((r) => r.category === "announcement").slice(0, 4);
        const alerts = state.records.filter((r) => r.category === "alert" && r.status !== "resuelto");
        const capturesCount = state.records.filter((r) => r.category === "captures").length;
        const fines = state.records.filter((r) => r.category === "fine");
        const paidSum = fines.filter((f) => f.status === "pagada").reduce((a, b) => a + (Number(b.amount) || 0), 0);
        const pendingSum = fines.filter((f) => f.status === "pendiente").reduce((a, b) => a + (Number(b.amount) || 0), 0);
        const onDutyList = state.staff.filter((s) => s.onDuty).slice(0, 6);
        const isHighCmd = acc.isBoss || Number(acc.gradeLevel || 0) >= 10;
        const rankedStaff = state.staff
          .slice()
          .sort((a, b) => (b.weekDutySec || 0) - (a.weekDutySec || 0))
          .slice(0, 8);

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("home")}</div>
              <div>
                <h2>Inicio · ${esc(acc.dept.fullName)}</h2>
                <p>${esc(acc.dept.jurisdiction)} · Placa ${esc(acc.badgeId)} · ${esc(acc.gradeName)}</p>
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="jp-btn" data-jp-nav="alerts">${ico("alert-triangle")}<span>Alertas (${alerts.length})</span></button>
              <button type="button" class="jp-btn is-primary" data-jp-nav="reports">${ico("file-text")}<span>Nuevo expediente</span></button>
            </div>
          </div>

          <div class="jp-kpi-grid">
            <div class="jp-kpi-card">
              <span>En servicio</span>
              <strong>${state.stats.onDutyStaff} / ${state.stats.totalStaff}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Alertas activas</span>
              <strong>${alerts.length}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Capturas</span>
              <strong>${capturesCount}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Multas cobradas / deuda</span>
              <strong style="font-size:14px;padding-top:4px;">$${paidSum.toLocaleString("es-ES")} / $${pendingSum.toLocaleString("es-ES")}</strong>
            </div>
          </div>

          <div class="jp-two-col">
            <div class="jp-panel">
              <div class="jp-panel-head">
                <h3>Anuncios y Circulares</h3>
                <button type="button" class="jp-btn is-sm" data-jp-nav="announcement">Ver todos</button>
              </div>
              ${
                announcements.length
                  ? `<div class="jp-list">${announcements
                      .map(
                        (a) => `
                        <div class="jp-card">
                          <div class="jp-card-top">
                            <span class="jp-card-title">${esc(a.title)}</span>
                            <span class="jp-badge-pill">${esc(a.status)}</span>
                          </div>
                          <div class="jp-card-body">${esc(a.body)}</div>
                          <div class="jp-card-foot">
                            <span>${esc(a.authorName)}</span>
                            <span>${fmtDate(a.createdTs)}</span>
                          </div>
                        </div>
                      `,
                      )
                      .join("")}</div>`
                  : `<div class="jp-empty">Sin anuncios recientes.</div>`
              }
            </div>

            <div class="jp-panel">
              <div class="jp-panel-head">
                <h3>Personal en Servicio</h3>
                <button type="button" class="jp-btn is-sm" data-jp-nav="staff">Plantilla</button>
              </div>
              ${
                onDutyList.length
                  ? `<div class="jp-list">${onDutyList
                      .map(
                        (st) => `
                        <div class="jp-card">
                          <div class="jp-card-top">
                            <div>
                              <div class="jp-card-title">${esc(st.name)}</div>
                              <div class="jp-card-sub">${esc(st.gradeName)} · ${esc(st.division)} · Placa ${esc(st.badgeId)}</div>
                            </div>
                            <span class="jp-badge-pill is-duty-on">EN SERVICIO</span>
                          </div>
                        </div>
                      `,
                      )
                      .join("")}</div>`
                  : `<div class="jp-empty">No hay personal en servicio en este momento.</div>`
              }
            </div>
          </div>

          ${
            isHighCmd
              ? `
                <div class="jp-panel">
                  <div class="jp-panel-head">
                    <h3>Panel de Control · Ranking de Horas (Últimos 7 días)</h3>
                    <button type="button" class="jp-btn is-sm" data-jp-nav="staff_manage">Gestionar plantilla</button>
                  </div>
                  ${
                    rankedStaff.length
                      ? `<div class="jp-list">${rankedStaff
                          .map(
                            (st, idx) => `
                            <div class="jp-card">
                              <div class="jp-card-top">
                                <div>
                                  <div class="jp-card-title">#${idx + 1} · ${esc(st.name)}</div>
                                  <div class="jp-card-sub">${esc(st.gradeName)} · ${esc(st.division)} · Placa #${esc(st.badgeId)}</div>
                                </div>
                                <div style="display:flex;gap:6px;align-items:center;">
                                  <span class="jp-badge-pill">Hoy: ${formatDurationShort(st.todayDutySec || 0)}</span>
                                  <span class="jp-badge-pill is-solid">7d: ${formatDurationShort(st.weekDutySec || 0)}</span>
                                </div>
                              </div>
                            </div>
                          `,
                          )
                          .join("")}</div>`
                      : `<div class="jp-empty">Sin registros de horas todavía.</div>`
                  }
                </div>
              `
              : ""
          }

          <div class="jp-panel">
            <div class="jp-panel-head">
              <h3>Accesos Rápidos</h3>
            </div>
            <div class="jp-quick-grid">
              ${(config.quickLinks || [])
                .map(
                  (q) => `
                  <button type="button" class="jp-quick-tile" data-jp-nav="${esc(q.id)}">
                    ${ico(q.icon)}<span>${esc(q.label)}</span>
                  </button>
                `,
                )
                .join("")}
            </div>
          </div>
        `;
      }

      function renderCitizensView(meta) {
        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico(meta.icon || "user")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Consulta la base de datos de ciudadanos de San Andreas por nombre, CitizenID o teléfono.</p>
              </div>
            </div>
          </div>
          <form class="jp-search-bar" id="jp-citizen-search-form">
            <input type="text" class="jp-input" id="jp-citizen-q" value="${esc(state.citizenQuery)}" placeholder="Buscar por nombre, apellido, CitizenID o teléfono..." autocomplete="off" />
            <button type="submit" class="jp-btn is-primary">${ico("search")}<span>Buscar</span></button>
          </form>
          ${
            state.citizens.length
              ? `<div class="jp-list">${state.citizens
                  .map(
                    (c) => `
                    <div class="jp-card">
                      <div class="jp-card-top">
                        <div>
                          <div class="jp-card-title">${esc(c.name)}</div>
                          <div class="jp-card-sub">ID: ${esc(c.citizenid)} · Tel: ${esc(c.phone)} · Trabajo: ${esc(c.jobLabel)} ${c.gradeName ? `(${esc(c.gradeName)})` : ""}</div>
                        </div>
                        <span class="jp-badge-pill">${c.recordsCount} registros</span>
                      </div>
                      <div class="jp-card-foot">
                        <span>Nacimiento: ${esc(c.birthdate)} · Licencias: ${c.licenses.length ? esc(c.licenses.join(", ")) : "Ninguna"}</span>
                        <div class="jp-card-actions">
                          <button type="button" class="jp-btn is-sm" data-jp-open-report-cid="${esc(c.citizenid)}" data-jp-open-report-name="${esc(c.name)}">
                            ${ico("file-text")}<span>Abrir expediente</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  `,
                  )
                  .join("")}</div>`
              : `<div class="jp-empty">Pulsa Buscar o escribe un nombre para consultar ciudadanos.</div>`
          }
        `;
      }

      function renderVehiclesView(meta) {
        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico(meta.icon || "car")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Consulta matrículas registradas, propietarios y estado mecánico en San Andreas.</p>
              </div>
            </div>
          </div>
          <form class="jp-search-bar" id="jp-vehicle-search-form">
            <input type="text" class="jp-input" id="jp-vehicle-q" value="${esc(state.vehicleQuery)}" placeholder="Buscar por matrícula, modelo o propietario..." autocomplete="off" />
            <button type="submit" class="jp-btn is-primary">${ico("search")}<span>Buscar</span></button>
          </form>
          ${
            state.vehicles.length
              ? `<div class="jp-list">${state.vehicles
                  .map(
                    (v) => `
                    <div class="jp-card">
                      <div class="jp-card-top">
                        <div>
                          <div class="jp-card-title">${esc(v.plate)} · ${esc(String(v.model).toUpperCase())}</div>
                          <div class="jp-card-sub">Propietario: ${esc(v.ownerName)} (${esc(v.citizenid)}) · Garaje: ${esc(v.garage)}</div>
                        </div>
                        <span class="jp-badge-pill">${esc(v.stateLabel)}</span>
                      </div>
                      <div class="jp-card-foot">
                        <span>Combustible: ${v.fuel}% · Motor: ${v.engine}% · Carrocería: ${v.body}%</span>
                      </div>
                    </div>
                  `,
                  )
                  .join("")}</div>`
              : `<div class="jp-empty">No se encontraron vehículos para esa búsqueda.</div>`
          }
        `;
      }

      function getDivisionCatalog() {
        const defaults =
          portalKey === "mdt"
            ? [
                { code: "ASD", name: "Air Support Division" },
                { code: "IAA", name: "Asuntos Internos" },
                { code: "DB", name: "Detective Bureau" },
                { code: "METRO", name: "Metropolitan Division" },
                { code: "RTD", name: "Recruit Training Division" },
                { code: "RR.PP", name: "Relaciones Públicas" },
              ]
            : [];
        const blocked = /adam|lincoln|speed|swat|seb|sahp|división de investigación \(detectives\)/i;
        const custom = state.records
          .filter((r) => r.category === "division" && !blocked.test(String(r.title || "")))
          .map((r) => {
            const raw = String(r.title || "").trim();
            const code = raw
              .split(/\s+/)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
              .slice(0, 5);
            return { code: code || "DIV", name: raw };
          });
        const merged = [];
        const seen = new Set();
        [...defaults, ...custom].forEach((d) => {
          const k = d.name.toLowerCase();
          if (!k || seen.has(k)) return;
          seen.add(k);
          merged.push(d);
        });
        return merged;
      }

      function initStaffDraftFor(agent) {
        if (!agent) return;
        const catalog = getDivisionCatalog();
        const savedList = Array.isArray(agent.divisionsAssignments) ? agent.divisionsAssignments : [];
        const map = {};
        catalog.forEach((d) => {
          const found = savedList.find(
            (s) =>
              String(s.code || "").toLowerCase() === d.code.toLowerCase() ||
              String(s.name || "").toLowerCase() === d.name.toLowerCase(),
          );
          const isLegacyPrimary =
            !savedList.length &&
            agent.division &&
            (String(agent.division).toLowerCase() === d.name.toLowerCase() ||
              String(agent.division).toLowerCase() === d.code.toLowerCase());
          map[d.code] = {
            code: d.code,
            name: d.name,
            enabled: Boolean(found?.enabled || isLegacyPrimary),
            role: found?.role || "Sin rol específico",
            isPrimary: Boolean(found?.isPrimary || isLegacyPrimary),
          };
        });
        state.selectedStaffCid = agent.citizenid;
        state.staffDraftAssignments = map;
        state.staffDraftLicenses = Array.isArray(agent.internalLicenses)
          ? agent.internalLicenses.slice()
          : [];
        state.staffDraftStatus = agent.profStatus || "Activo";
        state.staffReason = "";
        state.openSelectKey = null;
      }

      function renderCustomSelect({ key, name = "", value = "", options = [], disabled = false, small = false }) {
        const isOpen = !disabled && state.openSelectKey === key;
        return `
          <div class="jp-cselect ${small ? "is-sm" : ""} ${isOpen ? "is-open" : ""}" data-jp-cselect-key="${esc(key)}">
            ${name ? `<input type="hidden" name="${esc(name)}" value="${esc(value)}" />` : ""}
            <button type="button" class="jp-cselect-btn" data-jp-cselect-toggle="${esc(key)}" ${disabled ? "disabled" : ""}>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(value || options[0] || "")}</span>
              ${ico("chevron-down")}
            </button>
            ${
              isOpen
                ? `<div class="jp-cselect-menu" role="listbox">${options
                    .map(
                      (opt) =>
                        `<button type="button" class="jp-cselect-opt ${opt === value ? "is-selected" : ""}" data-jp-cselect-pick="${esc(key)}" data-jp-cselect-val="${esc(opt)}">${esc(opt)}</button>`,
                    )
                    .join("")}</div>`
                : ""
            }
          </div>
        `;
      }

      function renderStaffManageView(meta) {
        const q = state.staffSearchQuery.trim().toLowerCase();
        const myCid = state.account?.citizenid || "";
        const filtered = state.staff
          .filter((st) => {
            if (!q) return true;
            return (
              String(st.name).toLowerCase().includes(q) ||
              String(st.badgeId).toLowerCase().includes(q) ||
              String(st.citizenid).toLowerCase().includes(q) ||
              String(st.gradeName).toLowerCase().includes(q)
            );
          })
          .sort((a, b) => {
            const gDiff = (Number(b.gradeLevel) || 0) - (Number(a.gradeLevel) || 0);
            if (gDiff !== 0) return gDiff;
            return String(a.name || "").localeCompare(String(b.name || ""));
          });

        let selected = state.staff.find((s) => s.citizenid === state.selectedStaffCid) || filtered[0] || state.staff[0] || null;
        if (selected && (!state.staffDraftAssignments || state.selectedStaffCid !== selected.citizenid)) {
          initStaffDraftFor(selected);
        }

        const catalog = getDivisionCatalog();
        const roles = [
          "Sin rol específico",
          "Agente / Operario",
          "Instructor",
          "Investigador",
          "Supervisor",
          "Subjefe de División",
          "Jefe de División",
        ];
        const intLics = state.records.filter((r) => r.category === "internal_license").map((r) => r.title);
        const auditLogs = selected
          ? state.records
              .filter((r) => r.category === "staff_audit" && r.targetCid === selected.citizenid)
              .slice(0, 30)
          : [];

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("users")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Centro de mando · Asignación de divisiones, responsabilidades y auditoría</p>
              </div>
            </div>
          </div>

          <div class="jp-sm-layout">
            <div class="jp-sm-left">
              <div class="jp-sm-left-head">
                <div>
                  <div class="jp-sm-left-eyebrow">
                    <span>PLANTILLA ${esc(state.account.dept.code)}</span>
                    <span class="jp-badge-pill">${filtered.length}</span>
                  </div>
                  <div class="jp-sm-left-sub">Seleccionar agente</div>
                </div>
              </div>

              <div class="jp-sm-search-wrap">
                ${ico("search")}
                <input type="text" class="jp-input" id="jp-sm-search-input" value="${esc(state.staffSearchQuery)}" placeholder="Buscar por nombre, placa o ID..." autocomplete="off" />
              </div>

              <div class="jp-sm-roster">
                ${
                  filtered.length
                    ? filtered
                        .map((st) => {
                          const active = selected && selected.citizenid === st.citizenid;
                          const isMe = myCid && st.citizenid === myCid;
                          return `
                            <button type="button" class="jp-sm-agent-row ${active ? "is-selected" : ""} ${isMe ? "is-me" : ""}" data-jp-sm-select="${esc(st.citizenid)}">
                              <div class="jp-sm-agent-left">
                                <span class="jp-sm-duty-dot ${st.onDuty ? "is-on" : "is-off"}" title="${st.onDuty ? "En servicio" : "Fuera de servicio"}"></span>
                                <div class="jp-sm-avatar">${esc(getAgentInitials(st.name))}</div>
                                <div class="jp-sm-agent-copy">
                                  <strong>${esc(st.name)}${isMe ? `<span class="jp-sm-me-tag">TÚ</span>` : ""}</strong>
                                  <span>#${esc(st.badgeId)} · ${esc(st.citizenid)}</span>
                                </div>
                              </div>
                              <div class="jp-sm-agent-right">
                                <strong>${esc(st.gradeName)}</strong>
                                <span>${esc(state.account.dept.code)}</span>
                              </div>
                            </button>
                          `;
                        })
                        .join("")
                    : `<div class="jp-empty">Sin agentes encontrados.</div>`
                }
              </div>
            </div>

            <div class="jp-sm-right">
              ${
                selected
                  ? `
                    <div class="jp-sm-hero">
                      <div class="jp-sm-hero-left">
                        <div class="jp-sm-avatar is-lg">${esc(getAgentInitials(selected.name))}</div>
                        <div>
                          <div class="jp-sm-hero-eyebrow">${esc(state.account.dept.code)} · ${selected.badgeId ? `PLACA #${esc(selected.badgeId)}` : "SIN PLACA"}</div>
                          <div class="jp-sm-hero-name">${esc(selected.name)}</div>
                          <div class="jp-sm-hero-sub">${esc(selected.gradeName)} · ${esc(selected.citizenid)}</div>
                        </div>
                      </div>
                    </div>

                    <form class="jp-panel" id="jp-sm-info-form">
                      <div class="jp-panel-head">
                        <div style="display:flex;align-items:center;gap:8px;">
                          ${ico("id-badge")}
                          <div>
                            <h3>Información profesional</h3>
                            <span style="font-size:9.5px;color:rgba(255,255,255,0.42);letter-spacing:0.06em;">DATOS INTERNOS DE LA PLANTILLA</span>
                          </div>
                        </div>
                      </div>
                      <div class="jp-sm-info-grid">
                        <div class="jp-field">
                          <label>Estado</label>
                          ${renderCustomSelect({
                            key: "profStatus",
                            name: "profStatus",
                            value: state.staffDraftStatus || selected.profStatus || "Activo",
                            options: ["Activo", "Baja médica", "Suspendido", "Vacaciones", "Inactivo"],
                          })}
                        </div>
                        <div class="jp-field">
                          <label>Fecha de incorporación</label>
                          <div class="dp-date-wrap">
                            <input type="text" readonly data-dp-datepicker class="jp-input dp-date-input" name="hireDate" value="${esc(selected.hireDate || "")}" placeholder="YYYY-MM-DD" />
                            <span class="dp-date-ico">${ico("calendar")}</span>
                          </div>
                        </div>
                        <div class="jp-field">
                          <label>Teléfono profesional</label>
                          <input type="text" class="jp-input" name="workPhone" value="${esc(selected.workPhone || selected.phone || "")}" placeholder="Número o extensión" autocomplete="off" />
                        </div>
                      </div>
                      <div class="jp-sm-inline-action">
                        <div class="jp-field">
                          <label>Motivo del cambio</label>
                          <input type="text" class="jp-input" name="reason" placeholder="Obligatorio para registrar el cambio" required autocomplete="off" />
                        </div>
                        <button type="submit" class="jp-btn is-primary" style="height:34px;">
                          ${ico("check")}<span>Guardar información</span>
                        </button>
                      </div>
                    </form>

                    <form class="jp-panel" id="jp-sm-badge-form">
                      <div class="jp-panel-head">
                        <div style="display:flex;align-items:center;gap:8px;">
                          ${ico("shield")}
                          <div>
                            <h3>Placa policial</h3>
                            <span style="font-size:9.5px;color:rgba(255,255,255,0.42);letter-spacing:0.06em;">ASIGNACIÓN Y CAMBIOS RESERVADOS A COMANDANCIA</span>
                          </div>
                        </div>
                      </div>
                      <div class="jp-sm-inline-action">
                        <div class="jp-field">
                          <label>Número de placa</label>
                          <input type="text" class="jp-input" name="badgeId" value="${esc(selected.badgeId || "")}" placeholder="Ej: 1247" required autocomplete="off" />
                        </div>
                        <button type="submit" class="jp-btn is-primary" style="height:34px;">
                          ${ico("shield")}<span>Guardar placa</span>
                        </button>
                      </div>
                    </form>

                    ${(() => {
                      const agentReports = state.records.filter(
                        (r) => r.category === "staff_report" && r.targetCid === selected.citizenid,
                      );
                      const perPage = 5;
                      const totalPages = Math.max(1, Math.ceil(agentReports.length / perPage));
                      const page = Math.min(totalPages, Math.max(1, state.staffReportPage || 1));
                      const slice = agentReports.slice((page - 1) * perPage, page * perPage);
                      return `
                        <div class="jp-panel">
                          <div class="jp-panel-head">
                            <div style="display:flex;align-items:center;gap:8px;">
                              ${ico("file-text")}
                              <div>
                                <h3>Informes</h3>
                                <span style="font-size:9.5px;color:rgba(255,255,255,0.42);letter-spacing:0.06em;">HISTORIAL DE INFORMES DE ${esc(String(selected.name || "").toUpperCase())}</span>
                              </div>
                            </div>
                            <button type="button" class="jp-btn is-sm is-primary" id="jp-sm-toggle-report">
                              ${ico("plus")}<span>${state.staffReportOpen ? "Cancelar" : "Nuevo informe"}</span>
                            </button>
                          </div>

                          ${
                            state.staffReportOpen
                              ? `
                                <form class="jp-form-card" id="jp-sm-report-form">
                                  <div class="jp-form-grid-2">
                                    <div class="jp-field">
                                      <label>Tipo de informe</label>
                                      ${renderCustomSelect({
                                        key: "reportType",
                                        name: "subtitle",
                                        value: state.staffDraftReportType || "Evaluación",
                                        options: ["Evaluación", "Mérito", "Disciplinario", "Incidencia"],
                                      })}
                                    </div>
                                    <div class="jp-field">
                                      <label>Título</label>
                                      <input type="text" class="jp-input" name="title" placeholder="Resumen del informe..." required autocomplete="off" />
                                    </div>
                                  </div>
                                  <div class="jp-field">
                                    <label>Detalle</label>
                                    <textarea class="jp-textarea" name="body" placeholder="Observaciones internas..."></textarea>
                                  </div>
                                  <div style="display:flex;justify-content:flex-end;">
                                    <button type="submit" class="jp-btn is-primary is-sm">Guardar informe</button>
                                  </div>
                                </form>
                              `
                              : ""
                          }

                          <div class="jp-sm-table-wrap">
                            <div class="jp-sm-table-head">
                              <span>Fecha</span>
                              <span>Tipo</span>
                              <span>Título</span>
                              <span>Acción</span>
                            </div>
                            ${
                              slice.length
                                ? slice
                                    .map(
                                      (rep) => `
                                      <div class="jp-sm-table-row">
                                        <span>${fmtDate(rep.createdTs)}</span>
                                        <span><span class="jp-badge-pill">${esc(rep.subtitle || "Informe")}</span></span>
                                        <span><strong>${esc(rep.title)}</strong>${rep.body ? `<div style="font-size:10px;color:rgba(255,255,255,0.5);">${esc(rep.body)}</div>` : ""}</span>
                                        <span><button type="button" class="jp-btn is-sm is-danger" data-jp-del-rec="${rep.id}">Borrar</button></span>
                                      </div>
                                    `,
                                    )
                                    .join("")
                                : `<div class="jp-empty" style="border:0;">Sin informes registrados.</div>`
                            }
                          </div>

                          <div class="jp-sm-table-foot">
                            <button type="button" class="jp-btn is-sm" id="jp-sm-rep-prev" ${page <= 1 ? "disabled" : ""}>Anterior</button>
                            <span>Página ${page}</span>
                            <button type="button" class="jp-btn is-sm" id="jp-sm-rep-next" ${page >= totalPages ? "disabled" : ""}>Siguiente</button>
                          </div>
                        </div>
                      `;
                    })()}

                    <div class="jp-panel">
                      <div class="jp-panel-head">
                        <div>
                          <h3>Divisiones y responsabilidades</h3>
                          <span style="font-size:9.5px;color:rgba(255,255,255,0.42);letter-spacing:0.06em;">UNA DIVISIÓN PUEDE MARCARSE COMO PRINCIPAL (★)</span>
                        </div>
                      </div>

                      <div class="jp-sm-div-list">
                        ${catalog
                          .map((d) => {
                            const entry = state.staffDraftAssignments?.[d.code] || {
                              code: d.code,
                              name: d.name,
                              enabled: false,
                              role: "Sin rol específico",
                              isPrimary: false,
                            };
                            return `
                              <div class="jp-sm-div-row ${entry.enabled ? "is-checked" : ""}">
                                <input type="checkbox" data-jp-sm-div-check="${esc(d.code)}" ${entry.enabled ? "checked" : ""} />
                                <div class="jp-sm-div-info">
                                  <span class="jp-sm-div-code">${esc(d.code)}</span>
                                  <span class="jp-sm-div-name">${esc(d.name)}</span>
                                </div>
                                ${renderCustomSelect({
                                  key: `divRole:${d.code}`,
                                  value: entry.role,
                                  options: roles,
                                  disabled: !entry.enabled,
                                  small: true,
                                })}
                                <button type="button" class="jp-sm-star-btn ${entry.isPrimary ? "is-primary" : ""}" data-jp-sm-div-primary="${esc(d.code)}" ${!entry.enabled ? "disabled" : ""} title="Marcar como división principal">
                                  ${ico("star")}
                                </button>
                              </div>
                            `;
                          })
                          .join("")}
                      </div>

                      ${
                        intLics.length
                          ? `
                            <div style="padding-top:6px;">
                              <div style="font-size:9.5px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:rgba(255,255,255,0.48);margin-bottom:6px;">Licencias internas habilitadas</div>
                              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                                ${intLics
                                  .map((l) => {
                                    const on = (state.staffDraftLicenses || []).includes(l);
                                    return `<button type="button" class="jp-btn is-sm ${on ? "is-primary" : ""}" data-jp-sm-lic-toggle="${esc(l)}">${esc(l)}</button>`;
                                  })
                                  .join("")}
                              </div>
                            </div>
                          `
                          : ""
                      }

                      <div class="jp-sm-save-bar">
                        <input type="text" class="jp-input" id="jp-sm-reason-input" value="${esc(state.staffReason)}" placeholder="Motivo del cambio de asignaciones..." autocomplete="off" />
                        <button type="button" class="jp-btn is-primary" id="jp-sm-save-btn">
                          ${ico("check")}<span>Guardar asignaciones</span>
                        </button>
                      </div>
                    </div>

                    <div class="jp-panel">
                      <div class="jp-panel-head">
                        <div>
                          <h3>Historial profesional</h3>
                          <span style="font-size:9.5px;color:rgba(255,255,255,0.42);letter-spacing:0.06em;">ÚLTIMOS 30 MOVIMIENTOS AUDITADOS</span>
                        </div>
                      </div>
                      ${
                        auditLogs.length
                          ? `<div class="jp-list">${auditLogs
                              .map(
                                (log) => `
                                <div class="jp-sm-audit-row">
                                  <div class="jp-sm-audit-left">
                                    ${ico("clock")}
                                    <div>
                                      <div class="jp-card-title" style="font-size:12px;">${esc(log.title)}</div>
                                      <div class="jp-card-sub">${esc(log.subtitle)}</div>
                                      ${log.body ? `<div class="jp-card-sub" style="color:rgba(255,255,255,0.68);margin-top:2px;">${esc(log.body)}</div>` : ""}
                                    </div>
                                  </div>
                                  <span class="jp-sm-audit-date">${fmtDate(log.createdTs)}</span>
                                </div>
                              `,
                              )
                              .join("")}</div>`
                          : `<div class="jp-empty">Sin movimientos auditados para este agente todavía.</div>`
                      }
                    </div>
                  `
                  : `<div class="jp-empty">Selecciona un agente en la lista de la izquierda.</div>`
              }
            </div>
          </div>
        `;
      }

      function renderStaffView(meta, allowManage) {
        if (allowManage) return renderStaffManageView(meta);
        const divisions = state.records.filter((r) => r.category === "division").map((r) => r.title);
        if (!divisions.includes("General")) divisions.unshift("General");
        const intLics = state.records.filter((r) => r.category === "internal_license").map((r) => r.title);

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico(meta.icon || "users")}</div>
              <div>
                <h2>${esc(meta.label)} · ${esc(state.account.dept.shortName)}</h2>
                <p>${state.stats.onDutyStaff} en servicio de ${state.stats.totalStaff} miembros registrados en ${esc(state.account.dept.fullName)}.</p>
              </div>
            </div>
          </div>
          <div class="jp-list">
            ${
              state.staff.length
                ? state.staff
                    .map((st) => {
                      const isEditing = allowManage && state.editingStaffCid === st.citizenid;
                      return `
                        <div class="jp-card">
                          <div class="jp-card-top">
                            <div>
                              <div class="jp-card-title">${esc(st.name)} ${st.isBoss ? '<span class="jp-badge-pill is-solid" style="margin-left:6px;">MANDO</span>' : ""}</div>
                              <div class="jp-card-sub">Placa: ${esc(st.badgeId)} · Rango: ${esc(st.gradeName)} · División: ${esc(st.division)} ${st.phone ? `· Tel: ${esc(st.phone)}` : ""}</div>
                            </div>
                            <span class="jp-badge-pill ${st.onDuty ? "is-duty-on" : "is-duty-off"}">${st.onDuty ? "EN SERVICIO" : st.online ? "ONLINE · 10-7" : "OFFLINE"}</span>
                          </div>
                          <div class="jp-card-foot">
                            <span>Licencias internas: ${st.internalLicenses?.length ? esc(st.internalLicenses.join(", ")) : "Ninguna"} · Hoy: <strong>${formatDurationShort(st.todayDutySec || 0)}</strong> · 7d: <strong>${formatDurationShort(st.weekDutySec || 0)}</strong> (${st.shiftsCount || 0} turnos)</span>
                            ${
                              allowManage
                                ? `<button type="button" class="jp-btn is-sm" data-jp-edit-staff="${esc(st.citizenid)}">${isEditing ? "Cerrar" : "Asignar división / licencias"}</button>`
                                : ""
                            }
                          </div>
                          ${
                            isEditing
                              ? `
                                <form class="jp-form-card" data-jp-staff-form="${esc(st.citizenid)}" data-jp-staff-name="${esc(st.name)}" style="margin-top:6px;">
                                  <div class="jp-field">
                                    <label>División asignada</label>
                                    <select class="jp-select" name="division">
                                      ${divisions.map((d) => `<option value="${esc(d)}" ${st.division === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
                                    </select>
                                  </div>
                                  <div class="jp-field">
                                    <label>Licencias / Habilitaciones internas</label>
                                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                                      ${
                                        intLics.length
                                          ? intLics
                                              .map((l) => {
                                                const checked = (st.internalLicenses || []).includes(l);
                                                return `<label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:#e4e4e7;text-transform:none;letter-spacing:0;">
                                                  <input type="checkbox" name="lic" value="${esc(l)}" ${checked ? "checked" : ""} />
                                                  <span>${esc(l)}</span>
                                                </label>`;
                                              })
                                              .join("")
                                          : `<span style="font-size:11px;color:#8b919d;">Crea primero licencias internas en el apartado correspondiente.</span>`
                                      }
                                    </div>
                                  </div>
                                  <div style="display:flex;justify-content:flex-end;">
                                    <button type="submit" class="jp-btn is-primary is-sm">Guardar asignación</button>
                                  </div>
                                </form>
                              `
                              : ""
                          }
                        </div>
                      `;
                    })
                    .join("")
                : `<div class="jp-empty">No hay empleados registrados en este departamento todavía.</div>`
            }
          </div>
        `;
      }

      function renderCapturesView(meta) {
        const list = state.records.filter((r) => r.category === "captures");
        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico(meta.icon || "camera")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Historial de detenciones y capturas: nombre, tiempo de cárcel, objetos requisados y foto.</p>
              </div>
            </div>
            <button type="button" class="jp-btn is-primary" id="jp-toggle-create">
              ${ico("plus")}<span>${state.createOpen ? "Cancelar" : "Registrar captura"}</span>
            </button>
          </div>

          ${
            state.createOpen
              ? `
                <form class="jp-form-card" id="jp-record-form" data-cat="captures">
                  <div class="jp-form-grid-2">
                    <div class="jp-field">
                      <label>Nombre del detenido / título</label>
                      <input type="text" class="jp-input" name="title" placeholder="Ej. Marcus Vance · Robo a mano armada" required autocomplete="off" />
                    </div>
                    <div class="jp-field">
                      <label>Citizen ID / DNI (opcional)</label>
                      <input type="text" class="jp-input" name="targetCid" placeholder="Ej. KLS94102" autocomplete="off" />
                    </div>
                  </div>
                  <div class="jp-form-grid-2">
                    <div class="jp-field">
                      <label>Tiempo de cárcel (meses)</label>
                      <input type="number" class="jp-input" name="jailMonths" min="0" value="0" />
                    </div>
                    <div class="jp-field">
                      <label>Multa asociada ($)</label>
                      <input type="number" class="jp-input" name="amount" min="0" value="0" />
                    </div>
                  </div>
                  <div class="jp-field">
                    <label>Objetos requisados / incautados</label>
                    <input type="text" class="jp-input" name="seizedItems" placeholder="Ej. 1x Pistola 9mm, 24x Bolsas, $1.400 dinero negro..." autocomplete="off" />
                  </div>
                  <div class="jp-field">
                    <label>Foto de ficha / evidencia (URL, Mi Galería o Cámara)</label>
                    <div class="dp-media-src-row">
                      <input type="text" class="jp-input" name="mediaUrl" id="jp-capture-url" value="${esc(state.captureDraftUrl)}" placeholder="https://... (opcional)" autocomplete="off" />
                      <button type="button" class="dp-media-src-btn" id="jp-cap-pick-gal">${ico("photo")}<span>Galería</span></button>
                      <button type="button" class="dp-media-src-btn" id="jp-cap-pick-cam">${ico("camera")}<span>Cámara</span></button>
                    </div>
                  </div>
                  <div class="jp-field">
                    <label>Notas de la detención</label>
                    <textarea class="jp-textarea" name="body" placeholder="Circunstancias de la captura, cómplices, declaración..."></textarea>
                  </div>
                  <div style="display:flex;justify-content:flex-end;">
                    <button type="submit" class="jp-btn is-primary">Guardar captura</button>
                  </div>
                </form>
              `
              : ""
          }

          ${
            list.length
              ? `<div class="jp-capture-grid">${list
                  .map((r) => {
                    const url = r.meta?.mediaUrl || "";
                    const vid = isVid(url);
                    const months = Number(r.meta?.jailMonths || 0);
                    const seized = String(r.meta?.seizedItems || "").trim();
                    return `
                      <div class="jp-capture-card">
                        ${
                          url
                            ? `<div class="jp-capture-media">${
                                vid
                                  ? `<video src="${esc(url)}" muted playsinline controls></video>`
                                  : `<img src="${esc(url)}" alt="${esc(r.title)}" />`
                              }</div>`
                            : ""
                        }
                        <div class="jp-capture-info">
                          <strong style="font-size:12px;">${esc(r.title)}</strong>
                          ${r.targetCid ? `<span style="font-size:10px;color:rgba(255,255,255,0.48);">ID: ${esc(r.targetCid)}</span>` : ""}
                          <div class="jp-capture-meta-row">
                            ${months > 0 ? `<span class="jp-badge-pill is-solid">${months} meses</span>` : ""}
                            ${r.amount > 0 ? `<span class="jp-badge-pill">$${Number(r.amount).toLocaleString("es-ES")}</span>` : ""}
                          </div>
                          ${seized ? `<span style="font-size:10.5px;color:rgba(255,255,255,0.78);margin-top:2px;"><strong>Requisado:</strong> ${esc(seized)}</span>` : ""}
                          ${r.body ? `<span style="font-size:10.5px;color:rgba(255,255,255,0.56);">${esc(r.body)}</span>` : ""}
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:5px;font-size:9.5px;color:rgba(255,255,255,0.42);">
                            <span>${esc(r.authorName)} · ${fmtDate(r.createdTs)}</span>
                            <button type="button" class="jp-btn is-sm is-danger" data-jp-del-rec="${r.id}">Borrar</button>
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join("")}</div>`
              : `<div class="jp-empty">No hay capturas registradas todavía.</div>`
          }
        `;
      }

      function renderControlPanelView() {
        const fines = state.records.filter((r) => r.category === "fine");
        const pendingFines = fines.filter((f) => f.status === "pendiente");
        const paidFines = fines.filter((f) => f.status === "pagada");
        const pendingSum = pendingFines.reduce((a, b) => a + (Number(b.amount) || 0), 0);
        const paidSum = paidFines.reduce((a, b) => a + (Number(b.amount) || 0), 0);
        const capturesCount = state.records.filter((r) => r.category === "captures").length;
        const rankedStaff = state.staff
          .slice()
          .sort((a, b) => (b.weekDutySec || 0) - (a.weekDutySec || 0))
          .slice(0, 12);

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("layout-grid")}</div>
              <div>
                <h2>Panel de Control · Jefatura ${esc(state.account.dept.shortName)}</h2>
                <p>Supervisión de horas de servicio, recaudación, capturas y estado operativo del cuerpo.</p>
              </div>
            </div>
          </div>

          <div class="jp-kpi-grid">
            <div class="jp-kpi-card">
              <span>Personal activo</span>
              <strong>${state.stats.onDutyStaff} / ${state.stats.totalStaff}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Capturas totales</span>
              <strong>${capturesCount}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Multas cobradas</span>
              <strong>$${paidSum.toLocaleString("es-ES")}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Deuda pendiente</span>
              <strong>$${pendingSum.toLocaleString("es-ES")}</strong>
            </div>
          </div>

          <div class="jp-panel">
            <div class="jp-panel-head">
              <h3>Ranking de Horas de Servicio (Últimos 7 días)</h3>
              <button type="button" class="jp-btn is-sm" data-jp-nav="staff_manage">Gestionar plantilla</button>
            </div>
            ${
              rankedStaff.length
                ? `<div class="jp-list">${rankedStaff
                    .map(
                      (st, idx) => `
                      <div class="jp-card">
                        <div class="jp-card-top">
                          <div>
                            <div class="jp-card-title">#${idx + 1} · ${esc(st.name)}</div>
                            <div class="jp-card-sub">${esc(st.gradeName)} · ${esc(st.division)} · Placa ${esc(st.badgeId)}</div>
                          </div>
                          <div style="display:flex;gap:6px;align-items:center;">
                            <span class="jp-badge-pill">Hoy: ${formatDurationShort(st.todayDutySec || 0)}</span>
                            <span class="jp-badge-pill is-solid">7d: ${formatDurationShort(st.weekDutySec || 0)}</span>
                          </div>
                        </div>
                      </div>
                    `,
                    )
                    .join("")}</div>`
                : `<div class="jp-empty">Sin registros de horas todavía.</div>`
            }
          </div>
        `;
      }

      function renderDebtorsView(meta) {
        const pending = state.records.filter((r) => r.category === "fine" && r.status === "pendiente");
        const byPerson = new Map();
        pending.forEach((f) => {
          const key = f.targetCid || f.targetName || `fine_${f.id}`;
          if (!byPerson.has(key)) {
            byPerson.set(key, {
              name: f.targetName || f.title || "Ciudadano",
              cid: f.targetCid || "",
              total: 0,
              fines: [],
            });
          }
          const entry = byPerson.get(key);
          entry.total += Number(f.amount) || 0;
          entry.fines.push(f);
        });
        const debtors = Array.from(byPerson.values()).sort((a, b) => b.total - a.total);

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico(meta.icon || "coins")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Ciudadanos con multas pendientes de pago agrupados automáticamente por deuda total.</p>
              </div>
            </div>
            <button type="button" class="jp-btn" data-jp-nav="fines">${ico("receipt")}<span>Ir a Multas</span></button>
          </div>
          ${
            debtors.length
              ? `<div class="jp-list">${debtors
                  .map(
                    (d) => `
                    <div class="jp-card">
                      <div class="jp-card-top">
                        <div>
                          <div class="jp-card-title">${esc(d.name)}</div>
                          <div class="jp-card-sub">${d.cid ? `ID: ${esc(d.cid)} · ` : ""}${d.fines.length} multa(s) impagada(s)</div>
                        </div>
                        <span class="jp-badge-pill is-solid">$${d.total.toLocaleString("es-ES")}</span>
                      </div>
                      <div class="jp-card-body">${d.fines.map((f) => `• ${f.title} ($${Number(f.amount || 0).toLocaleString("es-ES")})`).join("\n")}</div>
                      <div class="jp-card-foot">
                        <span>Última multa: ${fmtDate(d.fines[0]?.createdTs)}</span>
                        <div class="jp-card-actions">
                          <button type="button" class="jp-btn is-sm" data-jp-status-rec="${d.fines[0].id}" data-jp-status-val="pagada">Marcar pagada</button>
                        </div>
                      </div>
                    </div>
                  `,
                  )
                  .join("")}</div>`
              : `<div class="jp-empty">No hay deudores con multas pendientes en este momento.</div>`
          }
        `;
      }

      function renderTacticalMapView(meta) {
        const savedSchemes = state.records.filter((r) => r.category === "tactical_scheme");
        const colors = ["#ffffff", "#ef4444", "#facc15", "#38bdf8"];

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico(meta.icon || "compass")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Mapa interactivo de Los Santos: dibuja rutas, marca zonas calientes, coloca notas y guarda esquemas para el cuerpo.</p>
              </div>
            </div>
          </div>

          <div class="jp-tmap-toolbar">
            <div class="jp-tmap-tools">
              <button type="button" class="jp-btn is-sm ${state.tmapTool === "draw" ? "is-primary" : ""}" data-jp-tmap-tool="draw">${ico("edit")}<span>Dibujar</span></button>
              <button type="button" class="jp-btn is-sm ${state.tmapTool === "hotspot" ? "is-primary" : ""}" data-jp-tmap-tool="hotspot">${ico("alert-triangle")}<span>Zona caliente</span></button>
              <button type="button" class="jp-btn is-sm ${state.tmapTool === "pin" ? "is-primary" : ""}" data-jp-tmap-tool="pin">${ico("map-pin")}<span>Nota</span></button>
              ${colors
                .map(
                  (c) =>
                    `<button type="button" class="jp-tmap-swatch ${state.tmapColor === c ? "is-active" : ""}" data-jp-tmap-color="${c}" style="background:${c}" title="Color"></button>`,
                )
                .join("")}
            </div>
            <div class="jp-tmap-tools">
              <input type="text" class="jp-input" id="jp-tmap-note-inp" value="${esc(state.tmapNoteText)}" placeholder="Etiqueta para zona/nota..." style="width:165px;height:27px;" autocomplete="off" />
              <button type="button" class="jp-btn is-sm" id="jp-tmap-undo">Deshacer</button>
              <button type="button" class="jp-btn is-sm is-danger" id="jp-tmap-clear">Limpiar</button>
            </div>
          </div>

          <div class="jp-tmap-stage" id="jp-tmap-stage">
            <img src="images/los_santos_map.webp" alt="Mapa táctico Los Santos" class="jp-tmap-bg" draggable="false" />
            <canvas class="jp-tmap-canvas" id="jp-tmap-canvas"></canvas>
            ${state.tmapMarkers
              .map(
                (m, idx) => `
                <div class="jp-tmap-pin" style="left:${m.x * 100}%;top:${m.y * 100}%;" data-jp-tmap-rm-marker="${idx}" title="Clic para quitar">
                  ${
                    m.kind === "hotspot"
                      ? `<div class="jp-tmap-hotspot"><span class="jp-tmap-pin-tag">${esc(m.label || "ZONA CALIENTE")}</span></div>`
                      : `<span class="jp-tmap-pin-tag">${esc(m.label || "Nota #" + (idx + 1))}</span>`
                  }
                </div>
              `,
              )
              .join("")}
          </div>

          <form class="jp-search-bar" id="jp-tmap-save-form">
            <input type="text" class="jp-input" id="jp-tmap-title" value="${esc(state.tmapTitle)}" placeholder="Nombre del esquema táctico (ej. Operativo Joyería Vangelico)..." autocomplete="off" required />
            <button type="submit" class="jp-btn is-primary">Guardar esquema</button>
          </form>

          <div class="jp-panel">
            <div class="jp-panel-head"><h3>Esquemas guardados del departamento (${savedSchemes.length})</h3></div>
            ${
              savedSchemes.length
                ? `<div class="jp-list">${savedSchemes
                    .map(
                      (s) => `
                      <div class="jp-card">
                        <div class="jp-card-top">
                          <div>
                            <div class="jp-card-title">${esc(s.title)}</div>
                            <div class="jp-card-sub">Por ${esc(s.authorName)} · ${fmtDate(s.createdTs)}</div>
                          </div>
                          <div class="jp-card-actions">
                            <button type="button" class="jp-btn is-sm is-primary" data-jp-tmap-load="${s.id}">Cargar</button>
                            <button type="button" class="jp-btn is-sm is-danger" data-jp-del-rec="${s.id}">Borrar</button>
                          </div>
                        </div>
                      </div>
                    `,
                    )
                    .join("")}</div>`
                : `<div class="jp-empty">Aún no hay esquemas tácticos guardados.</div>`
            }
          </div>
        `;
      }

      function initTacticalCanvas() {
        const root = getRoot();
        const canvas = root?.querySelector("#jp-tmap-canvas");
        const stage = root?.querySelector("#jp-tmap-stage");
        if (!canvas || !stage) return;

        const rect = stage.getBoundingClientRect();
        canvas.width = Math.max(300, Math.floor(rect.width));
        canvas.height = Math.max(200, Math.floor(rect.height));

        const ctx = canvas.getContext("2d");
        const redraw = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.lineWidth = 2.5;
          state.tmapStrokes.forEach((st) => {
            if (!st.points || st.points.length < 2) return;
            ctx.strokeStyle = st.color || "#ffffff";
            ctx.beginPath();
            ctx.moveTo(st.points[0].x * canvas.width, st.points[0].y * canvas.height);
            for (let i = 1; i < st.points.length; i++) {
              ctx.lineTo(st.points[i].x * canvas.width, st.points[i].y * canvas.height);
            }
            ctx.stroke();
          });
        };
        redraw();

        let drawing = false;
        let currentStroke = null;
        const getNorm = (ev) => {
          const r = canvas.getBoundingClientRect();
          return {
            x: Math.min(1, Math.max(0, (ev.clientX - r.left) / Math.max(1, r.width))),
            y: Math.min(1, Math.max(0, (ev.clientY - r.top) / Math.max(1, r.height))),
          };
        };

        canvas.onpointerdown = (ev) => {
          const pt = getNorm(ev);
          if (state.tmapTool === "draw") {
            drawing = true;
            currentStroke = { color: state.tmapColor, points: [pt] };
            state.tmapStrokes.push(currentStroke);
            canvas.setPointerCapture?.(ev.pointerId);
          } else {
            const label =
              root.querySelector("#jp-tmap-note-inp")?.value.trim() ||
              (state.tmapTool === "hotspot" ? "ZONA CALIENTE" : `Nota #${state.tmapMarkers.length + 1}`);
            state.tmapMarkers.push({ kind: state.tmapTool, x: pt.x, y: pt.y, label });
            render();
          }
        };
        canvas.onpointermove = (ev) => {
          if (!drawing || !currentStroke) return;
          currentStroke.points.push(getNorm(ev));
          redraw();
        };
        const stopDraw = () => {
          drawing = false;
          currentStroke = null;
        };
        canvas.onpointerup = stopDraw;
        canvas.onpointercancel = stopDraw;
      }

      function renderOptionsView() {
        const acc = state.account;
        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("sliders")}</div>
              <div>
                <h2>Opciones y Seguridad del Terminal</h2>
                <p>Gestiona tu nombre visible, tu contraseña privada y la sesión en este dispositivo.</p>
              </div>
            </div>
          </div>

          <div class="jp-two-col">
            <form class="jp-form-card" id="jp-change-pass-form">
              <div class="jp-panel-head"><h3>Cambiar contraseña y perfil</h3></div>
              <div class="jp-field">
                <label>ID de Placa / Empleado</label>
                <input type="text" class="jp-input" value="${esc(acc.badgeId)}" disabled />
              </div>
              <div class="jp-field">
                <label>Nombre visible en el terminal</label>
                <input type="text" class="jp-input" name="displayName" value="${esc(acc.displayName)}" required />
              </div>
              <div class="jp-field">
                <label>Contraseña actual</label>
                <input type="password" class="jp-input" name="currentPassword" required autocomplete="current-password" />
              </div>
              <div class="jp-field">
                <label>Nueva contraseña</label>
                <input type="password" class="jp-input" name="newPassword" required autocomplete="new-password" />
              </div>
              <div class="jp-field">
                <label>Confirmar nueva contraseña</label>
                <input type="password" class="jp-input" name="confirmPassword" required autocomplete="new-password" />
              </div>
              ${state.authError ? `<div class="jp-alert-box">${esc(state.authError)}</div>` : ""}
              ${state.authSuccess ? `<div class="jp-success-box">${esc(state.authSuccess)}</div>` : ""}
              <button type="submit" class="jp-btn is-primary">Actualizar credenciales</button>
            </form>

            <div class="jp-panel">
              <div class="jp-panel-head"><h3>Sesión y Seguridad Anti-Robo</h3></div>
              <p style="margin:0;font-size:12px;color:#a1a1aa;line-height:1.5;">
                Tu sesión está vinculada de forma exclusiva a tu identidad (<strong>${esc(acc.citizenid)}</strong>) en este terminal.
                Si otro jugador intenta abrir esta aplicación desde tu teléfono, el sistema le exigirá obligatoriamente tu ID de placa y tu contraseña personal.
              </p>
              <div class="jp-card">
                <div class="jp-card-sub">Departamento activo</div>
                <div class="jp-card-title">${esc(acc.dept.fullName)}</div>
                <div class="jp-card-sub">${esc(acc.dept.jurisdiction)}</div>
              </div>
              <button type="button" class="jp-btn is-danger" id="jp-logout-btn-opt">
                ${ico("log-out")}<span>Cerrar sesión en este dispositivo</span>
              </button>
            </div>
          </div>
        `;
      }

      function renderGenericRecordView(meta) {
        const cat = meta.category || meta.id;
        const q = state.searchFilter.trim().toLowerCase();
        const items = state.records.filter((r) => {
          if (r.category !== cat) return false;
          if (!q) return true;
          return (
            String(r.title).toLowerCase().includes(q) ||
            String(r.subtitle).toLowerCase().includes(q) ||
            String(r.body).toLowerCase().includes(q) ||
            String(r.targetName).toLowerCase().includes(q)
          );
        });

        const hasAmount = meta.hasAmount === true;
        const hasTarget = meta.hasTarget === true;
        const statuses = meta.statuses || ["activo", "en curso", "resuelto"];

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico(meta.icon || "file-text")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>${esc(meta.desc || "Registros sincronizados en tiempo real para " + state.account.dept.shortName + ".")}</p>
              </div>
            </div>
            <button type="button" class="jp-btn is-primary" id="jp-toggle-create">
              ${ico("plus")}<span>${state.createOpen ? "Cancelar" : meta.createLabel || "Nuevo registro"}</span>
            </button>
          </div>

          ${
            state.createOpen
              ? `
                <form class="jp-form-card" id="jp-record-form" data-cat="${esc(cat)}">
                  <div class="jp-form-grid-2">
                    <div class="jp-field">
                      <label>${esc(meta.titleLabel || "Título")}</label>
                      <input type="text" class="jp-input" name="title" placeholder="${esc(meta.titlePlaceholder || "Escribe un título...")}" required autocomplete="off" />
                    </div>
                    <div class="jp-field">
                      <label>${esc(meta.subLabel || "Subtítulo / Referencia")}</label>
                      <input type="text" class="jp-input" name="subtitle" placeholder="${esc(meta.subPlaceholder || "Opcional...")}" autocomplete="off" />
                    </div>
                  </div>
                  ${
                    hasTarget || hasAmount
                      ? `<div class="jp-form-grid-2">
                          ${
                            hasTarget
                              ? `<div class="jp-field">
                                  <label>Ciudadano / Implicado</label>
                                  <input type="text" class="jp-input" name="targetName" id="jp-rec-target-name" placeholder="Nombre del ciudadano..." autocomplete="off" />
                                  <input type="hidden" name="targetCid" id="jp-rec-target-cid" />
                                </div>`
                              : ""
                          }
                          ${
                            hasAmount
                              ? `<div class="jp-field">
                                  <label>Importe ($)</label>
                                  <input type="number" class="jp-input" name="amount" min="0" value="0" />
                                </div>`
                              : ""
                          }
                        </div>`
                      : ""
                  }
                  <div class="jp-field">
                    <label>Detalles / Contenido</label>
                    <textarea class="jp-textarea" name="body" placeholder="Describe todos los detalles relevantes..."></textarea>
                  </div>
                  <div style="display:flex;justify-content:flex-end;gap:8px;">
                    <button type="submit" class="jp-btn is-primary">Guardar</button>
                  </div>
                </form>
              `
              : ""
          }

          <div class="jp-search-bar">
            <input type="text" class="jp-input" id="jp-filter-input" value="${esc(state.searchFilter)}" placeholder="Filtrar en ${esc(meta.label)}..." autocomplete="off" />
          </div>

          <div class="jp-list">
            ${
              items.length
                ? items
                    .map((r) => {
                      const hasGps = r.meta && Number.isFinite(Number(r.meta.x)) && Number.isFinite(Number(r.meta.y));
                      return `
                        <div class="jp-card">
                          <div class="jp-card-top">
                            <div>
                              <div class="jp-card-title">${esc(r.title)}</div>
                              ${r.subtitle ? `<div class="jp-card-sub">${esc(r.subtitle)}</div>` : ""}
                            </div>
                            <div style="display:flex;align-items:center;gap:6px;">
                              ${r.amount > 0 ? `<span class="jp-badge-pill is-solid">$${Number(r.amount).toLocaleString("es-ES")}</span>` : ""}
                              <span class="jp-badge-pill">${esc(r.status)}</span>
                            </div>
                          </div>
                          ${r.body ? `<div class="jp-card-body">${esc(r.body)}</div>` : ""}
                          <div class="jp-card-foot">
                            <span>
                              ${r.targetName ? `Implicado: <strong>${esc(r.targetName)}</strong> · ` : ""}
                              Por ${esc(r.authorName || "Sistema")} · ${fmtDate(r.createdTs)}
                            </span>
                            <div class="jp-card-actions">
                              ${
                                hasGps
                                  ? `<button type="button" class="jp-btn is-sm is-primary" data-jp-gps-x="${r.meta.x}" data-jp-gps-y="${r.meta.y}">${ico("map-pin")}<span>GPS</span></button>`
                                  : ""
                              }
                              ${statuses
                                .filter((s) => s !== r.status)
                                .slice(0, 2)
                                .map(
                                  (s) =>
                                    `<button type="button" class="jp-btn is-sm" data-jp-status-rec="${r.id}" data-jp-status-val="${esc(s)}">Marcar ${esc(s)}</button>`,
                                )
                                .join("")}
                              <button type="button" class="jp-btn is-sm is-danger" data-jp-del-rec="${r.id}">Borrar</button>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join("")
                : `<div class="jp-empty">No hay registros en ${esc(meta.label)} todavía.</div>`
            }
          </div>
        `;
      }

      function getAgentInitials(name) {
        const parts = String(name || "AG")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        if (!parts.length) return "AG";
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }

      function renderProfileView() {
        const acc = state.account;
        const meInStaff = state.staff.find((s) => s.citizenid === acc.citizenid);
        const todaySec = (meInStaff?.todayDutySec || 0) + (acc.onDuty ? getCurrentDutyElapsedSec() : 0);
        const weekSec = (meInStaff?.weekDutySec || 0) + (acc.onDuty ? getCurrentDutyElapsedSec() : 0);
        const shiftsCount = meInStaff?.shiftsCount || 0;

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("user")}</div>
              <div>
                <h2>Mi Perfil de Agente / Empleado</h2>
                <p>${esc(acc.dept.fullName)} · ${esc(acc.dept.jurisdiction)}</p>
              </div>
            </div>
            <button type="button" class="jp-btn" data-jp-nav="options">${ico("sliders")}<span>Opciones y contraseña</span></button>
          </div>

          <div class="jp-kpi-grid">
            <div class="jp-kpi-card">
              <span>Placa / ID</span>
              <strong style="font-size:15px;padding-top:3px;">${esc(acc.badgeId)}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Rango</span>
              <strong style="font-size:15px;padding-top:3px;">${esc(acc.gradeName)}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Horas hoy</span>
              <strong>${formatDurationShort(todaySec)}</strong>
            </div>
            <div class="jp-kpi-card">
              <span>Horas 7 días</span>
              <strong>${formatDurationShort(weekSec)}</strong>
            </div>
          </div>

          <div class="jp-two-col">
            <div class="jp-panel">
              <div class="jp-panel-head"><h3>Datos del expediente interno</h3></div>
              <div class="jp-card">
                <div class="jp-card-sub">Nombre visible</div>
                <div class="jp-card-title">${esc(acc.displayName)}</div>
                <div class="jp-card-sub" style="margin-top:6px;">División asignada</div>
                <div class="jp-card-title">${esc(acc.division || "General")}</div>
                <div class="jp-card-sub" style="margin-top:6px;">Licencias internas</div>
                <div class="jp-card-body">${acc.internalLicenses?.length ? esc(acc.internalLicenses.join(" · ")) : "Sin habilitaciones adicionales."}</div>
                <div class="jp-card-foot">
                  <span>Turnos registrados: ${shiftsCount}</span>
                  <span>Estado: ${acc.onDuty ? "En servicio" : "Fuera de servicio"}</span>
                </div>
              </div>
            </div>

            <div class="jp-panel">
              <div class="jp-panel-head"><h3>Sesión en este dispositivo</h3></div>
              <p style="margin:0;font-size:11.5px;color:rgba(255,255,255,0.6);line-height:1.5;">
                Si prestas o pierdes el móvil, nadie podrá acceder sin tu ID de placa y tu contraseña personal.
              </p>
              <button type="button" class="jp-btn is-danger" id="jp-logout-btn-opt">
                ${ico("log-out")}<span>Cerrar sesión</span>
              </button>
            </div>
          </div>
        `;
      }

      function renderAlertsBoloView(meta) {
        const allAlerts = state.records.filter((r) => r.category === "alert");
        const activeList = allAlerts.filter((r) => r.status !== "resuelto");
        const historyList = allAlerts.filter((r) => r.status === "resuelto");
        const baseList = state.boloTab === "history" ? historyList : activeList;
        const q = state.boloSearch.trim().toLowerCase();
        const filtered = baseList.filter((r) => {
          if (!q) return true;
          return (
            String(r.title).toLowerCase().includes(q) ||
            String(r.targetName).toLowerCase().includes(q) ||
            String(r.targetCid).toLowerCase().includes(q) ||
            String(r.subtitle).toLowerCase().includes(q)
          );
        });
        const selected = state.boloSelectedId
          ? allAlerts.find((r) => String(r.id) === String(state.boloSelectedId))
          : null;

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("alert-triangle")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Alertas prioritarias · Personas en búsqueda y captura</p>
              </div>
            </div>
            <form class="jp-search-bar" id="jp-bolo-search-form" style="min-width:340px;max-width:460px;flex:1;justify-content:flex-end;">
              <div class="jp-sm-search-wrap" style="flex:1;">
                ${ico("search")}
                <input type="text" class="jp-input" id="jp-bolo-search-inp" value="${esc(state.boloSearch)}" placeholder="Buscar ciudadano por nombre o ID..." autocomplete="off" />
              </div>
              <button type="submit" class="jp-btn is-primary">Buscar</button>
            </form>
          </div>

          ${
            state.createOpen
              ? `
                <form class="jp-form-card" id="jp-bolo-create-form">
                  <div class="jp-form-grid-2">
                    <div class="jp-field">
                      <label>Nombre del ciudadano</label>
                      <input type="text" class="jp-input" name="title" placeholder="Ej. Ray Savage" required autocomplete="off" />
                    </div>
                    <div class="jp-field">
                      <label>Citizen ID</label>
                      <input type="text" class="jp-input" name="targetCid" placeholder="Ej. VXLX7F0C" autocomplete="off" />
                    </div>
                  </div>
                  <div class="jp-form-grid-2">
                    <div class="jp-field">
                      <label>Motivo / Orden (Tag)</label>
                      <input type="text" class="jp-input" name="subtitle" placeholder="Ej. DETENER E IMPUTAR DELITO" required autocomplete="off" />
                    </div>
                    <div class="jp-field">
                      <label>Foto de ficha (URL, Galería o Cámara)</label>
                      <div class="dp-media-src-row">
                        <input type="text" class="jp-input" name="photoUrl" id="jp-bolo-photo-inp" value="${esc(state.boloPhotoDraft)}" placeholder="https://... (opcional)" autocomplete="off" />
                        <button type="button" class="dp-media-src-btn" id="jp-bolo-pick-gal">${ico("photo")}</button>
                        <button type="button" class="dp-media-src-btn" id="jp-bolo-pick-cam">${ico("camera")}</button>
                      </div>
                    </div>
                  </div>
                  <div class="jp-field">
                    <label>Detalles operativos / Notas</label>
                    <textarea class="jp-textarea" name="body" placeholder="Descripción, vehículos asociados, peligrosidad..."></textarea>
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                    <label style="display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#e4e4e7;cursor:pointer;">
                      <input type="checkbox" name="dangerous" value="1" />
                      <span>Marcar como SUJETO PELIGROSO</span>
                    </label>
                    <button type="submit" class="jp-btn is-primary">Publicar alerta</button>
                  </div>
                </form>
              `
              : ""
          }

          <div class="jp-bolo-tabs">
            <button type="button" class="jp-bolo-tab ${state.boloTab === "active" ? "is-active" : ""}" data-jp-bolo-tab="active">
              <span>Activas</span>
              <span class="jp-badge-pill">${activeList.length}</span>
            </button>
            <button type="button" class="jp-bolo-tab ${state.boloTab === "history" ? "is-active" : ""}" data-jp-bolo-tab="history">
              <span>Histórico</span>
              <span class="jp-badge-pill">${historyList.length}</span>
            </button>
          </div>

          <div class="jp-bolo-container">
            <div class="jp-bolo-container-head">
              <div>
                <span class="jp-bolo-eyebrow">${ico("radar-2")}<span>PRIORIDAD OPERATIVA</span></span>
                <h3>${state.boloTab === "history" ? "Histórico de alertas resueltas" : "En busca y captura"}</h3>
              </div>
              <span class="jp-bolo-count-right">${filtered.length} ${filtered.length === 1 ? "PERSONA" : "PERSONAS"} ${state.boloTab === "history" ? "EN HISTÓRICO" : "EN BÚSQUEDA"}</span>
            </div>

            ${
              filtered.length
                ? `<div class="jp-bolo-grid">${filtered
                    .map((r) => {
                      const photo = String(r.meta?.photoUrl || "").trim();
                      const dangerous = Boolean(r.meta?.dangerous);
                      return `
                        <article class="jp-bolo-card" data-jp-bolo-open="${r.id}">
                          <div class="jp-bolo-photo">
                            ${
                              photo
                                ? `<img src="${esc(photo)}" alt="${esc(r.title)}" onerror="this.remove()" />`
                                : `<div class="jp-bolo-photo-placeholder">${ico("user")}</div>`
                            }
                            ${dangerous ? `<span class="jp-bolo-danger-pill">${ico("alert-triangle")}<span>Sujeto peligroso</span></span>` : ""}
                            <span class="jp-bolo-open-btn" title="Ver ficha completa">${ico("arrow-up-right")}</span>
                          </div>
                          <div class="jp-bolo-body">
                            <div class="jp-bolo-name">${esc(r.title)}</div>
                            <div class="jp-bolo-cid">${esc(r.targetCid || "SIN ID")}</div>
                            <div class="jp-bolo-time">${ico("clock")}<span>${fmtDate(r.createdTs)}</span></div>
                            <div class="jp-bolo-reason-tag" title="${esc(r.subtitle || "BÚSQUEDA Y CAPTURA")}">
                              ${ico("shield")}<span>${esc(r.subtitle || "DETENER E IMPUTAR DELITO")}</span>
                            </div>
                          </div>
                        </article>
                      `;
                    })
                    .join("")}</div>`
                : `<div class="jp-empty">${state.boloTab === "history" ? "No hay alertas resueltas en el histórico." : "No hay personas en búsqueda y captura."}</div>`
            }
          </div>
        `;
      }

      function renderCalendarBoardView(meta) {
        const MONTHS_ES = [
          "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
          "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
        ];
        const y = state.calYear;
        const m = state.calMonth;
        const pad2 = (n) => String(n).padStart(2, "0");
        const today = new Date();
        const todayIso = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`;

        const allCalNotes = state.records.filter((r) => r.category === "calendar_day");
        const byDate = new Map();
        allCalNotes.forEach((n) => {
          const iso = String(n.meta?.dateIso || n.subtitle || "").trim();
          if (!iso) return;
          if (!byDate.has(iso)) byDate.set(iso, []);
          byDate.get(iso).push(n);
        });

        const firstDay = new Date(y, m, 1);
        const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
        const daysInMonth = new Date(y, m + 1, 0).getDate();

        const cells = [];
        for (let i = 0; i < startOffset; i++) {
          cells.push(`<div class="jp-cal-cell is-empty-pad"></div>`);
        }
        for (let d = 1; d <= daysInMonth; d++) {
          const iso = `${y}-${pad2(m + 1)}-${pad2(d)}`;
          const notes = byDate.get(iso) || [];
          const isToday = iso === todayIso;
          const isPast = iso < todayIso;
          const isSel = iso === state.calSelectedIso;
          const previews = notes
            .slice(0, 2)
            .map((n) => `<div class="jp-cal-preview-line">${esc(n.title || "Sin título")}</div>`)
            .join("");
          cells.push(`
            <button type="button" class="jp-cal-cell ${isToday ? "is-today" : ""} ${isPast ? "is-past" : ""} ${isSel ? "is-selected" : ""}" data-jp-cal-day="${iso}">
              <span class="jp-cal-day-num">${d}</span>
              ${previews || (isPast ? "" : `<span class="jp-cal-cell-plus">+</span>`)}
              ${notes.length ? `<span class="jp-cal-dot" title="${notes.length} nota(s)"></span>` : ""}
            </button>
          `);
        }

        const selIso = state.calSelectedIso;
        const selIsPast = Boolean(selIso && selIso < todayIso);
        const selNotes = selIso ? byDate.get(selIso) || [] : [];
        const liveTyping =
          state.calLiveTyping && state.calLiveTyping.dateIso === selIso ? state.calLiveTyping : null;

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("calendar")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Planificación conjunta del cuerpo · Edición y sincronización en tiempo real</p>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button type="button" class="jp-btn is-sm" id="jp-cal-prev">${ico("chevron-left")}</button>
              <button type="button" class="jp-btn is-sm" id="jp-cal-today">Hoy</button>
              <button type="button" class="jp-btn is-sm" id="jp-cal-next">${ico("chevron-right")}</button>
            </div>
          </div>

          <div class="jp-cal-board">
            <div class="jp-cal-month-bar">
              <h3 class="jp-cal-month-title">${MONTHS_ES[m]} de ${y}</h3>
            </div>
            <div class="jp-cal-weekdays">
              <span>LUN</span><span>MAR</span><span>MIÉ</span><span>JUE</span><span>VIE</span><span>SÁB</span><span>DOM</span>
            </div>
            <div class="jp-cal-grid">${cells.join("")}</div>
            <div class="jp-cal-hint">Haz clic en cualquier día para ver, añadir o editar notas en tiempo real junto al resto del cuerpo.</div>
          </div>

          ${
            selIso
              ? `
                <div class="jp-cal-modal-overlay" id="jp-cal-modal-overlay">
                <div class="jp-cal-day-drawer" role="dialog" aria-modal="true" aria-label="Notas del día">
                  <div class="jp-panel-head">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <h3>Notas del ${esc(selIso)} (${selNotes.length})</h3>
                      ${
                        liveTyping
                          ? `<span class="jp-cal-live-pill">• ${esc(liveTyping.editorName)} (${esc(liveTyping.editorGrade || "Agente")}) está escribiendo...</span>`
                          : ""
                      }
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;">
                      ${
                        selIsPast
                          ? ""
                          : `<button type="button" class="jp-btn is-sm is-primary" id="jp-cal-add-note">${ico("plus")}<span>Añadir nota</span></button>`
                      }
                      <button type="button" class="jp-btn is-sm" id="jp-cal-close-day">Cerrar</button>
                    </div>
                  </div>

                  ${
                    selNotes.length
                      ? (() => {
                          // Agrupar notas separadas por autor/persona
                          const groups = new Map();
                          selNotes.forEach((n) => {
                            const cm = n.meta || {};
                            const authorName = cm.createdByName || n.authorName || "Agente";
                            const authorGrade = cm.createdByGrade || "";
                            const key = `${authorName}|${authorGrade}`;
                            if (!groups.has(key)) {
                              groups.set(key, { authorName, authorGrade, items: [] });
                            }
                            groups.get(key).items.push(n);
                          });
                          return `<div class="jp-list">${Array.from(groups.values())
                            .map(
                              (grp) => `
                              <div class="jp-cal-author-group">
                                <div class="jp-cal-author-head">
                                  <div class="jp-sm-avatar" style="width:26px;height:26px;font-size:9.5px;">${esc(getAgentInitials(grp.authorName))}</div>
                                  <div>
                                    <strong>${esc(grp.authorName)}</strong>
                                    ${grp.authorGrade ? `<span> · ${esc(grp.authorGrade)}</span>` : ""}
                                  </div>
                                  <span class="jp-badge-pill" style="margin-left:auto;">${grp.items.length} ${grp.items.length === 1 ? "nota" : "notas"}</span>
                                </div>
                                ${grp.items
                                  .map((n) => {
                                    const cm = n.meta || {};
                                    const createdAt = fmtDate(cm.createdAtTs || n.createdTs);
                                    const history = Array.isArray(cm.editHistory) ? cm.editHistory : [];
                                    const histBadges = history.length
                                      ? history
                                          .map(
                                            (ev) =>
                                              `<span class="jp-cal-audit-badge" title="Editado">${ico("edit")}<span><strong>${esc(ev.name || "Agente")}</strong>${ev.grade ? ` · ${esc(ev.grade)}` : ""} · ${fmtDate(ev.ts)}</span></span>`,
                                          )
                                          .join("")
                                      : cm.editedAtTs && Number(cm.editedAtTs) !== Number(cm.createdAtTs)
                                        ? `<span class="jp-cal-audit-badge" title="Editado">${ico("edit")}<span><strong>${esc(cm.editedByName || grp.authorName)}</strong>${cm.editedByGrade ? ` · ${esc(cm.editedByGrade)}` : ""} · ${fmtDate(cm.editedAtTs)}</span></span>`
                                        : "";
                                    return `
                                      <div class="jp-cal-note-read">
                                        <div class="jp-cal-note-read-top">
                                          <div class="jp-cal-note-read-title">${esc(n.title || "Sin título")}</div>
                                          ${
                                            selIsPast
                                              ? ""
                                              : `<div style="display:flex;gap:5px;flex-shrink:0;">
                                                  <button type="button" class="jp-head-icon-btn" data-jp-cal-open-edit="${n.id}" title="Editar nota">${ico("edit")}</button>
                                                  <button type="button" class="jp-head-icon-btn" data-jp-cal-ask-del="${n.id}" title="Eliminar nota">${ico("trash")}</button>
                                                </div>`
                                          }
                                        </div>
                                        ${n.body ? `<div class="jp-cal-note-read-body">${esc(n.body)}</div>` : ""}
                                        <div class="jp-cal-note-meta">
                                          <span class="jp-cal-audit-badge is-created" title="Creado">${ico("plus")}<span><strong>${esc(grp.authorName)}</strong>${grp.authorGrade ? ` · ${esc(grp.authorGrade)}` : ""} · ${createdAt}</span></span>
                                          ${histBadges}
                                        </div>
                                      </div>
                                    `;
                                  })
                                  .join("")}
                              </div>
                            `,
                            )
                            .join("")}</div>`;
                        })()
                      : `<div class="jp-empty">${selIsPast ? "No hubo notas registradas en esta fecha pasada." : "No hay notas para este día. Pulsa <strong>+ Añadir nota</strong> para crear una en tiempo real."}</div>`
                  }
                </div>
                </div>
              `
              : ""
          }

          ${
            state.calEditingNoteId
              ? (() => {
                  const editNote = state.records.find((r) => Number(r.id) === Number(state.calEditingNoteId));
                  if (!editNote) return "";
                  return `
                    <div class="jp-cal-submodal-overlay" id="jp-cal-edit-overlay">
                      <div class="jp-cal-submodal-card" role="dialog" aria-modal="true" aria-label="Editar nota" data-jp-cal-note-id="${editNote.id}">
                        <div class="jp-panel-head">
                          <h3>Editar nota en tiempo real</h3>
                          <span class="jp-badge-pill">AUTO-GUARDADO</span>
                        </div>
                        <div class="jp-field">
                          <label>Título</label>
                          <input type="text" class="jp-input" data-jp-cal-live="title" data-jp-cal-id="${editNote.id}" value="${esc(editNote.title)}" placeholder="Título del evento o nota..." autocomplete="off" />
                        </div>
                        <div class="jp-field">
                          <label>Contenido / Detalles</label>
                          <textarea class="jp-textarea" style="min-height:110px;" data-jp-cal-live="body" data-jp-cal-id="${editNote.id}" placeholder="Escribe los detalles (se sincroniza al instante con todo el cuerpo)...">${esc(editNote.body)}</textarea>
                        </div>
                        <div style="display:flex;justify-content:flex-end;gap:8px;">
                          <button type="button" class="jp-btn is-primary" id="jp-cal-close-edit">Listo</button>
                        </div>
                      </div>
                    </div>
                  `;
                })()
              : ""
          }

          ${
            state.calDeleteConfirmId
              ? (() => {
                  const delNote = state.records.find((r) => Number(r.id) === Number(state.calDeleteConfirmId));
                  return `
                    <div class="jp-cal-submodal-overlay" id="jp-cal-del-overlay">
                      <div class="jp-cal-submodal-card" role="dialog" aria-modal="true" aria-label="Confirmar borrado">
                        <div class="jp-panel-head">
                          <h3>Confirmar eliminación</h3>
                        </div>
                        <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.75);line-height:1.5;">
                          ¿Seguro que quieres eliminar la nota <strong>"${esc(delNote?.title || "esta nota")}"</strong> del calendario compartido? Esta acción afectará a todo el cuerpo.
                        </p>
                        <div style="display:flex;justify-content:flex-end;gap:8px;">
                          <button type="button" class="jp-btn" id="jp-cal-cancel-del">Cancelar</button>
                          <button type="button" class="jp-btn is-primary" data-jp-cal-confirm-del="${Number(state.calDeleteConfirmId)}">Sí, eliminar</button>
                        </div>
                      </div>
                    </div>
                  `;
                })()
              : ""
          }
        `;
      }

      function renderPenalCodeView(meta) {
        const pc = window.DP_PENAL_CODE || { chapters: [], articles: [] };
        const allArticles = Array.isArray(pc.articles) ? pc.articles : [];
        const chapters = Array.isArray(pc.chapters) ? pc.chapters : [];
        const chapterOptions = ["Todas", ...chapters.map((c) => `${c.id} · ${c.tag}`)];

        const q = state.pcSearch.trim().toLowerCase();
        const selectedChapNum =
          state.pcChapter && state.pcChapter !== "Todas"
            ? Number(String(state.pcChapter).split("·")[0].trim())
            : 0;

        const filtered = allArticles.filter((a) => {
          if (selectedChapNum && a.chapterId !== selectedChapNum) return false;
          if (!q) return true;
          return (
            String(a.title).toLowerCase().includes(q) ||
            String(a.article).toLowerCase().includes(q) ||
            String(a.description).toLowerCase().includes(q) ||
            String(a.category).toLowerCase().includes(q)
          );
        });

        const selected = state.pcSelectedArt
          ? allArticles.find((a) => a.article === state.pcSelectedArt) || null
          : null;

        const groupedHtml = chapters
          .map((ch) => {
            const list = filtered.filter((a) => a.chapterId === ch.id);
            if (!list.length) return "";
            return `
              <div class="jp-pc-chapter">
                <div class="jp-pc-chapter-head">
                  <span class="jp-pc-chapter-num">${ch.id}</span>
                  <span>${esc(ch.title)}</span>
                </div>
                ${list
                  .map((a) => {
                    const isSel = selected && selected.article === a.article;
                    return `
                      <button type="button" class="jp-pc-item ${isSel ? "is-selected" : ""}" data-jp-pc-select="${esc(a.article)}">
                        <div class="jp-pc-item-left">
                          <strong>${esc(a.title)}</strong>
                          <span>Art. ${esc(a.article)}</span>
                        </div>
                        <div class="jp-pc-item-right">
                          <span class="jp-pc-item-fine">$${Number(a.fine).toLocaleString("es-ES")}</span>
                          <span class="jp-pc-item-months ${a.months > 0 ? "has-jail" : ""}">${a.months} MESES</span>
                        </div>
                      </button>
                    `;
                  })
                  .join("")}
              </div>
            `;
          })
          .join("");

        return `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("book")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Referencia legal · Estado de San Andreas</p>
              </div>
            </div>
            <button type="button" class="jp-btn" id="jp-pc-export">
              ${ico("file-text")}<span>Exportar</span>
            </button>
          </div>

          <div class="jp-pc-layout">
            <div class="jp-pc-left">
              <div class="jp-sm-left-eyebrow">
                <span>${allArticles.length} INFRACCIONES CATALOGADAS</span>
              </div>

              <div class="jp-pc-filter-row">
                <div class="jp-sm-search-wrap">
                  ${ico("search")}
                  <input type="text" class="jp-input" id="jp-pc-search-inp" value="${esc(state.pcSearch)}" placeholder="Buscar artículo o delito..." autocomplete="off" />
                </div>
                ${renderCustomSelect({
                  key: "pcChapter",
                  value: state.pcChapter || "Todas",
                  options: chapterOptions,
                  small: true,
                })}
              </div>

              <div class="jp-pc-list">
                ${groupedHtml || `<div class="jp-empty">No se encontraron infracciones.</div>`}
              </div>

              <div class="jp-pc-foot">Mostrando ${filtered.length} de ${allArticles.length} infracciones</div>
            </div>

            <div class="jp-pc-right">
              ${
                selected
                  ? `
                    <div>
                      <div class="jp-pc-art-eyebrow">ARTÍCULO ${esc(selected.article)} · ${esc(selected.chapterTitle)}</div>
                      <h3 class="jp-pc-art-title">${esc(selected.title)}</h3>
                    </div>

                    <div>
                      <div class="jp-pc-sec-label">${ico("info")}<span>Descripción legal</span></div>
                      <div class="jp-card-body">${esc(selected.description)}</div>
                      <div style="margin-top:8px;font-size:11.5px;color:#ffffff;">
                        <strong>Tipo de sanción:</strong> ${esc(selected.sanctionType)}
                      </div>
                    </div>

                    <div>
                      <div class="jp-pc-sec-label">${ico("receipt")}<span>Resumen de sanción</span></div>
                      <div class="jp-pc-sanction-boxes">
                        <div class="jp-pc-big-box">
                          <span>MULTA ECONÓMICA</span>
                          <strong>$${Number(selected.fine).toLocaleString("es-ES")}</strong>
                        </div>
                        <div class="jp-pc-big-box">
                          <span>PENA DE PRISIÓN</span>
                          <strong>${selected.months} MESES</strong>
                        </div>
                      </div>
                    </div>

                    <div class="jp-pc-kv-list">
                      <div class="jp-pc-kv-row">
                        <span>Categoría</span>
                        <span class="jp-badge-pill">${esc(selected.category)}</span>
                      </div>
                      <div class="jp-pc-kv-row">
                        <span>Atenuantes admitidos</span>
                        <strong>${esc(selected.attenuants)}</strong>
                      </div>
                      <div class="jp-pc-kv-row">
                        <span>Agravantes aplicables</span>
                        <strong>${esc(selected.aggravants)}</strong>
                      </div>
                    </div>

                    <div class="jp-pc-meta-grid-4">
                      <div class="jp-pc-meta-cell">
                        <span>Artículo</span>
                        <strong>${esc(selected.article)}</strong>
                      </div>
                      <div class="jp-pc-meta-cell">
                        <span>Tipo de infracción</span>
                        <strong>${esc(selected.sanctionType)}</strong>
                      </div>
                      <div class="jp-pc-meta-cell">
                        <span>Estado</span>
                        <strong>• ${esc(selected.status)}</strong>
                      </div>
                      <div class="jp-pc-meta-cell">
                        <span>Sujeto peligroso</span>
                        <strong>${selected.dangerous ? "Sí (Prioridad)" : "No"}</strong>
                      </div>
                    </div>

                    <div>
                      <div class="jp-pc-sec-label">${ico("search")}<span>Pruebas, evidencias y tests requeridos</span></div>
                      <div class="jp-pc-evidence-chips">
                        ${(selected.evidences || []).map((ev) => `<span class="jp-pc-evidence-chip">${esc(ev)}</span>`).join("")}
                      </div>
                    </div>

                    <div class="jp-pc-kv-list">
                      <div class="jp-pc-kv-row">
                        <span>Impacto en licencias / puntos</span>
                        <strong>${esc(selected.licenseImpact)}</strong>
                      </div>
                      <div class="jp-pc-kv-row">
                        <span>Depósito / Decomiso</span>
                        <strong>${esc(selected.impoundMeasure)}</strong>
                      </div>
                      <div class="jp-pc-kv-row">
                        <span>Régimen de fianza</span>
                        <strong>${esc(selected.bailPolicy)}</strong>
                      </div>
                      <div class="jp-pc-kv-row">
                        <span>División competente</span>
                        <strong>${esc(selected.division)}</strong>
                      </div>
                    </div>
                  `
                  : `
                    <div class="jp-pc-empty-state">
                      <div class="jp-pc-empty-icon">${ico("alert-triangle")}</div>
                      <strong>Selecciona un artículo o delito</strong>
                      <span>Pulsa cualquier infracción de la lista de la izquierda para consultar su descripción legal, sanción económica, condena y pruebas requeridas.</span>
                    </div>
                  `
              }
            </div>
          </div>
        `;
      }

      function initialsOf(name) {
        const parts = String(name || "?")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        if (!parts.length) return "?";
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }

      function addDaysIso(days) {
        const d = Number(days) || 0;
        if (d <= 0) return "";
        const dt = new Date();
        dt.setDate(dt.getDate() + d);
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      }

      function renderLicensesHubView() {
        const catalog = window.DPMdtLicensesCatalog || { categories: [], citizenLicenses: [], internalLicenses: [] };
        const categories = Array.isArray(catalog.categories) ? catalog.categories : [];
        const allCitizenLics = Array.isArray(catalog.citizenLicenses) ? catalog.citizenLicenses : [];
        const allInternalLics = Array.isArray(catalog.internalLicenses) ? catalog.internalLicenses : [];
        const canManageInternal =
          state.account?.isBoss || Number(state.account?.gradeLevel || 0) >= 8;

        const mode = state.licMode === "internal" ? "internal" : "citizen";

        let modalHtml = "";
        if (state.licModal) {
          const m = state.licModal;
          const isGrant = m.action === "grant";
          const targetName = state.licSelectedCitizen?.name || state.licSelectedCid;
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-lic-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-card">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">${isGrant ? "EXPEDIR / RENOVAR LICENCIA" : "REVOCAR LICENCIA"}</div>
                    <h3>${esc(m.licenseLabel)}</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-lic-modal-close">Cerrar</button>
                </div>

                <div class="jp-lic-modal-target">
                  <span>Titular: <strong>${esc(targetName)}</strong></span>
                  <span class="jp-lic-code">${esc(state.licSelectedCid)}</span>
                </div>

                ${
                  isGrant
                    ? `
                  <div class="jp-field">
                    <label>Duración rápida</label>
                    <div class="jp-lic-presets">
                      <button type="button" class="jp-btn is-sm ${!m.expiresAt ? "is-primary" : ""}" data-jp-lic-preset="0">Permanente</button>
                      <button type="button" class="jp-btn is-sm" data-jp-lic-preset="30">30 días</button>
                      <button type="button" class="jp-btn is-sm" data-jp-lic-preset="60">60 días</button>
                      <button type="button" class="jp-btn is-sm" data-jp-lic-preset="90">90 días</button>
                      <button type="button" class="jp-btn is-sm" data-jp-lic-preset="180">180 días</button>
                      <button type="button" class="jp-btn is-sm" data-jp-lic-preset="365">1 año</button>
                    </div>
                  </div>
                  <div class="jp-field">
                    <label>Fecha de caducidad (vacío = Permanente)</label>
                    <input type="text" id="jp-lic-modal-exp" class="jp-input" readonly data-dp-datepicker data-dp-title="Caducidad de licencia" placeholder="Sin caducidad (Permanente)" value="${esc(m.expiresAt || "")}" />
                  </div>
                `
                    : ""
                }

                <div class="jp-field">
                  <label>${isGrant ? "Observaciones / Expediente (opcional)" : "Motivo de la revocación"}</label>
                  <textarea id="jp-lic-modal-notes" class="jp-textarea" rows="3" maxlength="240" placeholder="${
                    isGrant
                      ? "Ej: Aprobado examen práctico y pago de tasa municipal..."
                      : "Ej: Retirada por infracción grave / uso indebido / orden judicial..."
                  }">${esc(m.notes || "")}</textarea>
                </div>

                <div class="jp-row" style="justify-content:flex-end;gap:8px;">
                  <button type="button" class="jp-btn is-sm" id="jp-lic-modal-close-2">Cancelar</button>
                  <button type="button" class="jp-btn is-primary is-sm" id="jp-lic-modal-confirm">
                    ${isGrant ? "Confirmar concesión" : "Confirmar revocación"}
                  </button>
                </div>
              </div>
            </div>
          `;
        }

        let bodyHtml = "";
        if (mode === "citizen") {
          const catOptions = ["Todas", ...categories.map((c) => c.label)];
          const selectedCatObj = categories.find((c) => c.label === state.licCategory) || null;
          const qLic = (state.licFilterQuery || "").trim().toLowerCase();

          const selCitizen = state.licSelectedCitizen;
          const licMap = state.licMap || {};

          let activeTotal = 0;
          let revokedTotal = 0;
          allCitizenLics.forEach((l) => {
            const st = licMap[l.key]?.status;
            if (st === "active") activeTotal += 1;
            else if (st === "revoked" || st === "expired") revokedTotal += 1;
          });

          const filteredLics = allCitizenLics.filter((l) => {
            if (selectedCatObj && l.category !== selectedCatObj.id) return false;
            if (state.licOnlyActive && licMap[l.key]?.status !== "active") return false;
            if (!qLic) return true;
            return (
              l.name.toLowerCase().includes(qLic) ||
              l.code.toLowerCase().includes(qLic) ||
              l.key.toLowerCase().includes(qLic) ||
              l.desc.toLowerCase().includes(qLic)
            );
          });

          const grouped = new Map();
          filteredLics.forEach((l) => {
            if (!grouped.has(l.category)) grouped.set(l.category, []);
            grouped.get(l.category).push(l);
          });

          bodyHtml = `
            <div class="jp-lic-layout">
              <div class="jp-lic-left">
                <div class="jp-lic-left-head">
                  <span class="jp-lic-section-label">CIUDADANOS (${state.citizens.length})</span>
                  <div class="jp-lic-search-row">
                    <div class="jp-sm-search-wrap" style="flex:1;">
                      ${ico("search")}
                      <input type="text" class="jp-input" id="jp-lic-cid-search" placeholder="Buscar por CitizenID o nombre..." value="${esc(state.licCitizenQuery)}" autocomplete="off" />
                    </div>
                    <button type="button" class="jp-btn is-sm is-primary" id="jp-lic-cid-go">Buscar</button>
                  </div>
                </div>
                <div class="jp-lic-list">
                  ${
                    state.citizens.length
                      ? state.citizens
                          .map((c) => {
                            const isSel = c.citizenid === state.licSelectedCid;
                            const count = typeof c.activeLicensesCount === "number" ? c.activeLicensesCount : (c.licenses?.length || 0);
                            return `
                              <button type="button" class="jp-lic-person ${isSel ? "is-selected" : ""}" data-jp-lic-select-cid="${esc(c.citizenid)}">
                                <div class="jp-lic-avatar">${esc(initialsOf(c.name))}</div>
                                <div class="jp-lic-person-copy">
                                  <strong>${esc(c.name)}</strong>
                                  <span>${esc(c.citizenid)} · ${esc(c.jobLabel || "Ciudadano")}</span>
                                </div>
                                <span class="jp-lic-count-pill ${count > 0 ? "has-active" : ""}">${count}</span>
                              </button>
                            `;
                          })
                          .join("")
                      : `<div class="jp-empty" style="padding:20px 10px;">Sin resultados. Escribe un CitizenID o nombre y pulsa Buscar.</div>`
                  }
                </div>
              </div>

              <div class="jp-lic-right">
                ${
                  !state.licSelectedCid
                    ? `
                  <div class="jp-pc-empty-state">
                    <div class="jp-pc-empty-icon">${ico("id-badge")}</div>
                    <strong>Selecciona un ciudadano por su ID</strong>
                    <span>Busca a cualquier ciudadano por su CitizenID o nombre a la izquierda para consultar, otorgar, renovar o revocar cualquiera de las ${allCitizenLics.length} licencias oficiales de San Andreas.</span>
                  </div>
                `
                    : state.licLoading
                      ? `<div class="jp-empty" style="padding:40px 16px;">Cargando registro oficial de licencias...</div>`
                      : `
                  <div class="jp-lic-holder-bar">
                    <div class="jp-lic-holder-id">
                      <div class="jp-lic-avatar is-lg">${esc(initialsOf(selCitizen?.name || state.licSelectedCid))}</div>
                      <div>
                        <h3>${esc(selCitizen?.name || state.licSelectedCid)}</h3>
                        <span>ID: <strong>${esc(state.licSelectedCid)}</strong> · Tel: ${esc(selCitizen?.phone || "—")} · ${esc(selCitizen?.jobLabel || "Ciudadano")}</span>
                      </div>
                    </div>
                    <div class="jp-lic-holder-stats">
                      <div class="jp-lic-mini-stat"><strong>${activeTotal}</strong><span>Activas</span></div>
                      <div class="jp-lic-mini-stat"><strong>${revokedTotal}</strong><span>Revocadas</span></div>
                      <div class="jp-lic-mini-stat"><strong>${allCitizenLics.length}</strong><span>Catálogo</span></div>
                    </div>
                  </div>

                  <div class="jp-lic-filters-bar">
                    <div class="jp-sm-search-wrap" style="flex:1;">
                      ${ico("search")}
                      <input type="text" class="jp-input" id="jp-lic-filter-input" placeholder="Filtrar licencia (ej: construcción, casino, alcohol, armas, pesca...)" value="${esc(state.licFilterQuery)}" autocomplete="off" />
                    </div>
                    <div style="width:210px;flex-shrink:0;">
                      ${renderCustomSelect({ key: "licCat", value: state.licCategory || "Todas", options: catOptions, small: true })}
                    </div>
                    <button type="button" class="jp-btn is-sm ${state.licOnlyActive ? "is-primary" : ""}" id="jp-lic-only-active">
                      Solo activas
                    </button>
                  </div>

                  <div class="jp-lic-catalog-scroll">
                    ${
                      grouped.size
                        ? Array.from(grouped.entries())
                            .map(([catId, items]) => {
                              const catMeta = categories.find((c) => c.id === catId) || { label: catId, icon: "file-text" };
                              return `
                                <div class="jp-lic-cat-block">
                                  <div class="jp-lic-cat-head">
                                    ${ico(catMeta.icon || "file-text")}
                                    <span>${esc(catMeta.label)}</span>
                                    <span class="jp-lic-cat-num">${items.length}</span>
                                  </div>
                                  <div class="jp-lic-cards-grid">
                                    ${items
                                      .map((l) => {
                                        const rec = licMap[l.key] || null;
                                        const st = rec?.status || "none";
                                        const isActive = st === "active";
                                        const isRevoked = st === "revoked";
                                        const isExpired = st === "expired";
                                        const statusLabel = isActive
                                          ? "ACTIVA"
                                          : isExpired
                                            ? "CADUCADA"
                                            : isRevoked
                                              ? "REVOCADA"
                                              : "NO EXPEDIDA";
                                        const metaLine = isActive
                                          ? `Exp: ${rec.expiresAt ? rec.expiresAt : "Permanente"}${rec.issuedBy ? ` · ${rec.issuedBy}` : ""}`
                                          : isRevoked
                                            ? `Revocada${rec.revokedBy ? ` por ${rec.revokedBy}` : ""}${rec.notes ? ` · ${rec.notes}` : ""}`
                                            : isExpired
                                              ? `Caducó el ${rec.expiresAt || "—"}`
                                              : `Tasa ref: $${Number(l.fee || 0).toLocaleString("es-ES")} · ${l.fineRef || ""}`;
                                        return `
                                          <div class="jp-lic-card ${isActive ? "is-active" : ""} ${isRevoked || isExpired ? "is-revoked" : ""}">
                                            <div class="jp-lic-card-top">
                                              <span class="jp-lic-code">${esc(l.code)}</span>
                                              <span class="jp-lic-status-pill ${isActive ? "is-active" : isRevoked || isExpired ? "is-revoked" : ""}">${statusLabel}</span>
                                            </div>
                                            <strong class="jp-lic-card-name">${esc(l.name)}</strong>
                                            <p class="jp-lic-card-desc">${esc(l.desc)}</p>
                                            <div class="jp-lic-card-meta">${esc(metaLine)}</div>
                                            <div class="jp-lic-card-actions">
                                              ${
                                                isActive
                                                  ? `
                                                <button type="button" class="jp-btn is-sm" data-jp-lic-open-modal="grant" data-jp-lic-key="${esc(l.key)}">Renovar</button>
                                                <button type="button" class="jp-btn is-sm is-danger" data-jp-lic-open-modal="revoke" data-jp-lic-key="${esc(l.key)}">Quitar</button>
                                              `
                                                  : `
                                                <button type="button" class="jp-btn is-sm is-primary" data-jp-lic-open-modal="grant" data-jp-lic-key="${esc(l.key)}">Otorgar</button>
                                              `
                                              }
                                            </div>
                                          </div>
                                        `;
                                      })
                                      .join("")}
                                  </div>
                                </div>
                              `;
                            })
                            .join("")
                        : `<div class="jp-empty" style="padding:28px 16px;">No hay licencias que coincidan con el filtro actual.</div>`
                    }

                    <div class="jp-lic-logs-box">
                      <div class="jp-lic-cat-head">
                        ${ico("clock")}
                        <span>Historial de movimientos del titular (${state.licLogs.length})</span>
                      </div>
                      ${
                        state.licLogs.length
                          ? `<div class="jp-lic-logs-list">
                              ${state.licLogs
                                .map(
                                  (lg) => `
                                <div class="jp-lic-log-row">
                                  <span class="jp-lic-log-badge ${lg.action === "grant" ? "is-grant" : "is-revoke"}">${lg.action === "grant" ? "+" : "×"}</span>
                                  <div class="jp-lic-log-copy">
                                    <strong>${esc(lg.license_label || lg.license_key)}</strong>
                                    <span>${lg.action === "grant" ? "Concedida" : "Revocada"} por <strong>${esc(lg.actor_name || "Agente")}</strong>${lg.actor_rank ? ` · ${esc(lg.actor_rank)}` : ""}${lg.expires_at ? ` · Cad: ${esc(lg.expires_at)}` : ""}${lg.notes ? ` — ${esc(lg.notes)}` : ""}</span>
                                  </div>
                                  <span class="jp-lic-log-time">${esc(lg.created_str || "")}</span>
                                </div>
                              `,
                                )
                                .join("")}
                            </div>`
                          : `<div class="jp-empty" style="padding:12px;">Sin movimientos registrados todavía.</div>`
                      }
                    </div>
                  </div>
                `
                }
              </div>
            </div>
          `;
        } else {
          const qAg = (state.licInternalQuery || "").trim().toLowerCase();
          const sortedStaff = [...state.staff]
            .sort((a, b) => Number(b.gradeLevel || 0) - Number(a.gradeLevel || 0))
            .filter((s) => {
              if (!qAg) return true;
              return (
                String(s.name || "").toLowerCase().includes(qAg) ||
                String(s.citizenid || "").toLowerCase().includes(qAg) ||
                String(s.badgeId || "").toLowerCase().includes(qAg) ||
                String(s.gradeName || "").toLowerCase().includes(qAg)
              );
            });

          const selAgent =
            sortedStaff.find((s) => s.citizenid === state.licSelectedAgentCid) ||
            state.staff.find((s) => s.citizenid === state.licSelectedAgentCid) ||
            sortedStaff[0] ||
            null;
          const activeSet = new Set(Array.isArray(selAgent?.internalLicenses) ? selAgent.internalLicenses : []);

          bodyHtml = `
            <div class="jp-lic-layout">
              <div class="jp-lic-left">
                <div class="jp-lic-left-head">
                  <span class="jp-lic-section-label">AGENTES DEL CUERPO (${sortedStaff.length})</span>
                  <div class="jp-sm-search-wrap">
                    ${ico("search")}
                    <input type="text" class="jp-input" id="jp-lic-int-search" placeholder="Buscar agente por placa, ID o nombre..." value="${esc(state.licInternalQuery)}" autocomplete="off" />
                  </div>
                </div>
                <div class="jp-lic-list">
                  ${sortedStaff
                    .map((ag) => {
                      const isSel = selAgent && ag.citizenid === selAgent.citizenid;
                      const cnt = Array.isArray(ag.internalLicenses) ? ag.internalLicenses.length : 0;
                      return `
                        <button type="button" class="jp-lic-person ${isSel ? "is-selected" : ""}" data-jp-lic-select-agent="${esc(ag.citizenid)}">
                          <div class="jp-lic-avatar">${esc(initialsOf(ag.name))}</div>
                          <div class="jp-lic-person-copy">
                            <strong>${esc(ag.name)}</strong>
                            <span>#${esc(ag.badgeId || ag.citizenid)} · ${esc(ag.gradeName || "Agente")}</span>
                          </div>
                          <span class="jp-lic-count-pill ${cnt > 0 ? "has-active" : ""}">${cnt}/${allInternalLics.length}</span>
                        </button>
                      `;
                    })
                    .join("")}
                </div>
              </div>

              <div class="jp-lic-right">
                ${
                  !selAgent
                    ? `<div class="jp-pc-empty-state"><div class="jp-pc-empty-icon">${ico("award")}</div><strong>Sin agentes disponibles</strong></div>`
                    : `
                  <div class="jp-lic-holder-bar">
                    <div class="jp-lic-holder-id">
                      <div class="jp-lic-avatar is-lg">${esc(initialsOf(selAgent.name))}</div>
                      <div>
                        <h3>${esc(selAgent.name)}</h3>
                        <span>Placa #${esc(selAgent.badgeId || selAgent.citizenid)} · ${esc(selAgent.gradeName || "Agente")} · División: ${esc(selAgent.division || "General")}</span>
                      </div>
                    </div>
                    <div class="jp-lic-holder-stats">
                      <div class="jp-lic-mini-stat"><strong>${activeSet.size}</strong><span>Activas</span></div>
                      <div class="jp-lic-mini-stat"><strong>${allInternalLics.length}</strong><span>Totales</span></div>
                    </div>
                  </div>
                  <div class="jp-lic-catalog-scroll">
                    <div class="jp-lic-cards-grid">
                      ${allInternalLics
                        .map((il) => {
                          const on = activeSet.has(il.key);
                          return `
                            <div class="jp-lic-card ${on ? "is-active" : ""}">
                              <div class="jp-lic-card-top">
                                <span class="jp-lic-code">${esc(il.code)} · ${esc(il.division)}</span>
                                <span class="jp-lic-status-pill ${on ? "is-active" : ""}">${on ? "HABILITADO" : "NO ASIGNADA"}</span>
                              </div>
                              <strong class="jp-lic-card-name">${esc(il.key)}</strong>
                              <p class="jp-lic-card-desc">${esc(il.desc)}</p>
                              <div class="jp-lic-card-actions">
                                ${
                                  canManageInternal
                                    ? `<button type="button" class="jp-btn is-sm ${on ? "is-danger" : "is-primary"}" data-jp-lic-toggle-int="${esc(il.key)}" data-jp-lic-int-cid="${esc(selAgent.citizenid)}" data-jp-lic-int-next="${on ? "0" : "1"}">${on ? "Retirar habilitación" : "Conceder habilitación"}</button>`
                                    : `<span style="font-size:10.5px;color:rgba(255,255,255,0.45);">Solo mandos autorizados</span>`
                                }
                              </div>
                            </div>
                          `;
                        })
                        .join("")}
                    </div>
                  </div>
                `
                }
              </div>
            </div>
          `;
        }

        return `
          <div class="jp-pc-head">
            <div class="jp-pc-head-left">
              <div class="jp-pc-head-icon">${ico("id-badge")}</div>
              <div>
                <h2 class="jp-view-title" style="margin:0;">Licencias y Habilitaciones</h2>
                <p class="jp-view-sub" style="margin:2px 0 0;">Registro estatal de permisos ciudadanos y habilitaciones internas del cuerpo.</p>
              </div>
            </div>
            <div class="jp-lic-mode-tabs">
              <button type="button" class="jp-btn is-sm ${mode === "citizen" ? "is-primary" : ""}" data-jp-lic-mode="citizen">
                Licencias Ciudadanas (${allCitizenLics.length})
              </button>
              <button type="button" class="jp-btn is-sm ${mode === "internal" ? "is-primary" : ""}" data-jp-lic-mode="internal">
                Habilitaciones Internas (${allInternalLics.length})
              </button>
            </div>
          </div>
          ${bodyHtml}
          ${modalHtml}
        `;
      }

      function renderActiveView() {
        if (state.activeView === "home") return renderHomeView();
        if (state.activeView === "options") return renderOptionsView();
        if (state.activeView === "profile") return renderProfileView();
        const cats = getCategoriesMap();
        const meta = cats[state.activeView];
        if (!meta) return renderHomeView();
        if (meta.kind === "citizens") return renderCitizensView(meta);
        if (meta.kind === "vehicles") return renderVehiclesView(meta);
        if (meta.kind === "staff") return renderStaffView(meta, false);
        if (meta.kind === "staff_manage") return renderStaffView(meta, true);
        if (meta.kind === "captures") return renderCapturesView(meta);
        if (meta.kind === "control_panel") return renderControlPanelView();
        if (meta.kind === "debtors") return renderDebtorsView(meta);
        if (meta.kind === "tactical_map") return renderTacticalMapView(meta);
        if (meta.kind === "alerts_bolo") return renderAlertsBoloView(meta);
        if (meta.kind === "penal_code") return renderPenalCodeView(meta);
        if (meta.kind === "calendar_board") return renderCalendarBoardView(meta);
        if (meta.kind === "announcements_board") {
          return window.DPMdtAnnouncements
            ? window.DPMdtAnnouncements.render({ state, esc, ico, renderCustomSelect })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "briefings_board") {
          return window.DPMdtBriefings
            ? window.DPMdtBriefings.render({ state, esc, ico, renderCustomSelect })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "appointments_board") {
          return window.DPMdtAppointments
            ? window.DPMdtAppointments.render({ state, esc, ico, renderCustomSelect })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "reports_board") {
          return window.DPMdtReports
            ? window.DPMdtReports.render({ state, esc, ico, initialsOf, renderCustomSelect })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "cameras_board") {
          return window.DPMdtCameras
            ? window.DPMdtCameras.render({ state, esc, ico, initialsOf })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "licenses_hub") {
          return typeof window.DPMdtRenderLicensesHub === "function"
            ? window.DPMdtRenderLicensesHub({ state, esc, ico, initialsOf, renderCustomSelect })
            : renderLicensesHubView(meta);
        }
        if (meta.kind === "options") return renderOptionsView();
        return renderGenericRecordView(meta);
      }

      function renderDashboard() {
        const acc = state.account;
        const alertCount = state.records.filter((r) => r.category === "alert" && r.status !== "resuelto").length;
        const clockText = acc.onDuty ? formatDurationHMS(getCurrentDutyElapsedSec()) : "00:00:00";
        const initials = getAgentInitials(acc.displayName);

        return `
          <header class="jp-header">
            <div class="jp-head-left">
              <div class="jp-head-icon">${ico(config.icon)}</div>
              <div class="jp-head-titles">
                <span class="jp-head-eyebrow">IFRUIT OS · ${esc(acc.dept.code)} · ${esc(acc.dept.jurisdiction)}</span>
                <div class="jp-head-title-row">
                  <h1>${esc(acc.dept.fullName)}</h1>
                </div>
              </div>
            </div>
            <div class="jp-head-right">
              <div class="jp-head-metric" title="Tiempo en servicio actual">
                ${ico("clock")}
                <span class="jp-duty-clock ${acc.onDuty ? "" : "is-off"}" id="jp-duty-clock">${renderClockDigitsMarkup(clockText)}</span>
              </div>

              <span class="jp-head-sep" aria-hidden="true"></span>

              <div class="jp-head-metric jp-radio-inline" title="Canal de radio (pma-voice / mm_radio)">
                ${ico("radar-2")}
                <span class="jp-radio-val">${esc(state.radioChannel || "NINGUNO")}</span>
                <span class="jp-radio-label">CANAL RADIO</span>
              </div>

              <span class="jp-head-sep" aria-hidden="true"></span>

              <div class="jp-roster-counters">
                <span class="jp-roster-stat" title="Total de personal en ${esc(acc.dept.shortName)}">
                  ${ico("shield")}<span>${state.stats.totalStaff}</span>
                </span>
                <span class="jp-roster-stat is-active-star" title="Personal actualmente en servicio">
                  ${ico("star")}<span>${state.stats.onDutyStaff}</span>
                  <span class="jp-roster-label">EN SERVICIO</span>
                </span>
              </div>

              <span class="jp-head-sep" aria-hidden="true"></span>

              <button type="button" class="jp-duty-toggle-btn ${acc.onDuty ? "is-on" : "is-off"}" id="jp-toggle-duty-btn" title="Pulsa para entrar o salir de servicio">
                <span class="jp-duty-dot" aria-hidden="true"></span>
                <span>${acc.onDuty ? "En servicio" : "Fuera de servicio"}</span>
              </button>

              <span class="jp-head-sep" aria-hidden="true"></span>

              <div class="jp-ref-wrap">
                <button type="button" class="jp-ref-btn ${state.refMenuOpen ? "is-active" : ""}" id="jp-toggle-ref-menu" title="Referencias · Tu Blip en el mapa">
                  ${ico("police-badge")}
                </button>
                ${
                  state.refMenuOpen
                    ? (() => {
                        const BLIP_CATS = [
                          {
                            title: "EN TIERRA",
                            items: [
                              // Patrullas, Sedanes y Deportivos
                              { sprite: 56, label: "Patrulla LSPD" },
                              { sprite: 225, label: "Vehículo Secreta" },
                              { sprite: 825, label: "Buffalo STX / Patrulla", minGrade: 2 },
                              { sprite: 823, label: "Deity / Ejecutivo", minGrade: 4 },
                              { sprite: 523, label: "Deportivo Interceptor", minGrade: 4, license: "Interceptor" },
                              { sprite: 756, label: "Deportivo Retro", minGrade: 4, license: "Interceptor" },
                              { sprite: 824, label: "Champion / HSIU", minGrade: 5, license: "Interceptor" },
                              { sprite: 530, label: "Interceptor Especial", minGrade: 5, license: "Interceptor" },
                              { sprite: 663, label: "Impaler / Muscle", minGrade: 3 },
                              { sprite: 669, label: "ZR380 / Persecución", minGrade: 5, license: "Interceptor" },
                              { sprite: 595, label: "Unidad Especial WP1", minGrade: 6, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 198, label: "Taxi / Camuflado", minGrade: 3, divisions: ["Detective Bureau", "DB"] },
                              { sprite: 950, label: "Vehículo Autónomo", minGrade: 4 },
                              // SUVs, Todoterrenos y Buggies
                              { sprite: 821, label: "Granger SUV", minGrade: 2 },
                              { sprite: 820, label: "Jubilee SUV", minGrade: 3 },
                              { sprite: 818, label: "Patriot Mil-Spec", minGrade: 5 },
                              { sprite: 757, label: "Squaddie 4x4", minGrade: 4 },
                              { sprite: 800, label: "Crusader 4x4", minGrade: 4 },
                              { sprite: 745, label: "Winky / Campo", minGrade: 3 },
                              { sprite: 735, label: "Buggy Táctico 1", minGrade: 4 },
                              { sprite: 736, label: "Buggy Táctico 2", minGrade: 4 },
                              { sprite: 558, label: "Buggy Armado", minGrade: 7, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 559, label: "Todoterreno Armado", minGrade: 7, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 560, label: "Semioruga Táctico", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 561, label: "Blindado Ligero", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 532, label: "Vehículo Blindado", minGrade: 7, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 659, label: "Brutus Blindado", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              // Furgonetas, Camiones y Emergencias
                              { sprite: 853, label: "Furgoneta Burrito" },
                              { sprite: 67, label: "Furgón Blindado / SWAT", minGrade: 6, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 799, label: "Slamvan / Apoyo", minGrade: 3 },
                              { sprite: 884, label: "Transporte Oficial", minGrade: 4 },
                              { sprite: 513, label: "Autobús Traslados", minGrade: 4 },
                              { sprite: 477, label: "Camión Logístico", minGrade: 4 },
                              { sprite: 750, label: "Camión Militar", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 734, label: "Camión Nieve / Rescate", minGrade: 4 },
                              { sprite: 943, label: "Camión Bomberos / Apoyo", minGrade: 4 },
                              { sprite: 318, label: "Camión Servicio", minGrade: 2 },
                              { sprite: 596, label: "Transporte Táctico WP2", minGrade: 7, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 632, label: "Furgón Mando Móvil 1", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 635, label: "Blindado Mando 4", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 636, label: "Blindado Mando 5", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              { sprite: 637, label: "Blindado Mando 6", minGrade: 8, divisions: ["Metropolitan Division", "METRO"] },
                              // Motos y Quads
                              { sprite: 348, label: "Moto Patrulla", minGrade: 1, license: "Motociclista" },
                              { sprite: 522, label: "Moto Interceptora", minGrade: 3, license: "Motociclista" },
                              { sprite: 661, label: "Moto Táctica", minGrade: 5, license: "Motociclista" },
                              { sprite: 512, label: "Quad Patrulla", minGrade: 2 },
                              { sprite: 749, label: "Quad Militar / Montaña", minGrade: 4 },
                            ],
                          },
                          {
                            title: "AIRE Y AGUA",
                            items: [
                              // Helicópteros
                              { sprite: 43, label: "Helicóptero ASD", minGrade: 9, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 862, label: "Conada Táctico", minGrade: 9, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 753, label: "Sea Sparrow", minGrade: 9, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 759, label: "Valkyrie Táctico", minGrade: 10, divisions: ["Air Support Division", "ASD", "METRO"], license: "AIR-1" },
                              { sprite: 481, label: "Cargobob Transporte", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 905, label: "Cargobob CH-53", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 576, label: "Heli Especial WP5", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 602, label: "Heli Asalto WP8", minGrade: 10, divisions: ["Air Support Division", "ASD", "METRO"], license: "AIR-1" },
                              { sprite: 612, label: "Aeronave Táctica", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 589, label: "Avenger / Mando Aéreo", minGrade: 11, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              // Aviones y Cazas
                              { sprite: 16, label: "Avión Policial", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 423, label: "Avioneta Patrulla", minGrade: 9, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 424, label: "Caza Intercepción", minGrade: 11, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 861, label: "Raiju Stealth", minGrade: 12, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 758, label: "Jet Ala Plegable", minGrade: 11, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 307, label: "Avión Suministros", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 865, label: "Streamer 216", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 916, label: "Duster Recon", minGrade: 9, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 917, label: "Titan Transporte", minGrade: 11, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 572, label: "Aeronave SM-1", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 573, label: "Aeronave SM-2", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 574, label: "Aeronave SM-3", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 575, label: "Aeronave SM-4", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 578, label: "Aeronave SM-7", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 579, label: "Aeronave SM-8", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 580, label: "Aeronave SM-9", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 581, label: "Aeronave SM-10", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 582, label: "Aeronave SM-11", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 583, label: "Aeronave SM-12", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 584, label: "Aeronave SM-13", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 585, label: "Aeronave SM-14", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 600, label: "Aeronave NHP-6", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              { sprite: 640, label: "Aeronave Táctica WP7", minGrade: 10, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              // Drones y Dirigibles
                              { sprite: 627, label: "Dron Vigilancia", minGrade: 5, divisions: ["Detective Bureau", "DB", "ASD"] },
                              { sprite: 741, label: "Control de Dron", minGrade: 5, divisions: ["Detective Bureau", "DB", "ASD"] },
                              { sprite: 638, label: "Dirigible Observación", minGrade: 11, divisions: ["Air Support Division", "ASD"], license: "AIR-1" },
                              // Embarcaciones y Submarinos
                              { sprite: 755, label: "Lancha Patrullera", minGrade: 3, license: "Guardacostas" },
                              { sprite: 427, label: "Lancha Guardacostas", minGrade: 3, license: "Guardacostas" },
                              { sprite: 410, label: "Embarcación Táctica", minGrade: 3, license: "Guardacostas" },
                              { sprite: 754, label: "Zódiac / Dinghy", minGrade: 2, license: "Guardacostas" },
                              { sprite: 471, label: "Moto Acuática", minGrade: 2, license: "Guardacostas" },
                              { sprite: 455, label: "Buque / Yate Mando", minGrade: 6, license: "Guardacostas" },
                              { sprite: 911, label: "Buque Logístico", minGrade: 8, license: "Guardacostas" },
                              { sprite: 746, label: "Minisubmarino", minGrade: 8, divisions: ["Metropolitan Division", "METRO", "ASD"], license: "Guardacostas" },
                            ],
                          },
                          {
                            title: "OPERACIONES",
                            items:
                              Array.isArray(window.DP_BLIPS_OPERATIONS) && window.DP_BLIPS_OPERATIONS.length
                                ? window.DP_BLIPS_OPERATIONS
                                : [
                                    { sprite: 280, label: "Agente a pie" },
                                    { sprite: 273, label: "Unidad K9" },
                                    { sprite: 60, label: "Comisaría / Escudo" },
                                    { sprite: 1, label: "Punto Estándar" },
                                  ],
                          },
                        ];
                        const BLIP_COLORS = [
                          { id: 0, hex: "#fefefe", name: "White" }, { id: 1, hex: "#e03232", name: "Red" }, { id: 2, hex: "#71cb71", name: "Green" }, { id: 3, hex: "#5db6e5", name: "Blue" },
                          { id: 4, hex: "#fefefe", name: "White" }, { id: 5, hex: "#eec64e", name: "Yellow" }, { id: 6, hex: "#c25050", name: "Light Red" }, { id: 7, hex: "#9c6eaf", name: "Violet" },
                          { id: 8, hex: "#fe7ac3", name: "Pink" }, { id: 9, hex: "#f59d79", name: "Light Orange" }, { id: 10, hex: "#b18f83", name: "Light Brown" }, { id: 11, hex: "#8dcea7", name: "Light Green" },
                          { id: 12, hex: "#70a8ae", name: "Light Blue" }, { id: 13, hex: "#d3d1e7", name: "Light Purple" }, { id: 14, hex: "#8f7e98", name: "Dark Purple" }, { id: 15, hex: "#6ac4bf", name: "Cyan" },
                          { id: 16, hex: "#d5c398", name: "Light Yellow" }, { id: 17, hex: "#ea8e50", name: "Orange" }, { id: 18, hex: "#97cae9", name: "Light Blue" }, { id: 19, hex: "#b26287", name: "Dark Pink" },
                          { id: 20, hex: "#8f8d79", name: "Dark Yellow" }, { id: 21, hex: "#a6755e", name: "Dark Orange" }, { id: 22, hex: "#afa8a8", name: "Light Gray" }, { id: 23, hex: "#e78d9a", name: "Light Pink" },
                          { id: 24, hex: "#bbd65b", name: "Lemon Green" }, { id: 25, hex: "#0c7b56", name: "Forest Green" }, { id: 26, hex: "#7ac3fe", name: "Electric Blue" }, { id: 27, hex: "#ab3ce6", name: "Bright Purple" },
                          { id: 28, hex: "#cda80c", name: "Dark Yellow" }, { id: 29, hex: "#4561ab", name: "Dark Blue" }, { id: 30, hex: "#29a5b8", name: "Dark Cyan" }, { id: 31, hex: "#b89b7b", name: "Light Brown" },
                          { id: 32, hex: "#c8e0fe", name: "Light Blue" }, { id: 33, hex: "#f0f096", name: "Light Yellow" }, { id: 34, hex: "#ed8ca1", name: "Light Pink" }, { id: 35, hex: "#f98a8a", name: "Light Red" },
                          { id: 36, hex: "#fbeea5", name: "Beige" }, { id: 37, hex: "#fefefe", name: "White" }, { id: 38, hex: "#2c6db8", name: "Blue" }, { id: 39, hex: "#9a9a9a", name: "Light Gray" },
                          { id: 40, hex: "#4c4c4c", name: "Dark Gray" }, { id: 41, hex: "#f29d9d", name: "Pink Red" }, { id: 42, hex: "#6cb7d6", name: "Blue" }, { id: 43, hex: "#afedae", name: "Light Green" },
                          { id: 44, hex: "#ffa75f", name: "Light Orange" }, { id: 45, hex: "#f1f1f1", name: "White" }, { id: 46, hex: "#ecf029", name: "Gold" }, { id: 47, hex: "#ff9a18", name: "Orange" },
                          { id: 48, hex: "#f644a5", name: "Brilliant Rose" }, { id: 49, hex: "#e03a3a", name: "Red" }, { id: 50, hex: "#8a6de3", name: "Medium Purple" }, { id: 51, hex: "#ff8b5c", name: "Salmon" },
                          { id: 52, hex: "#416c41", name: "Dark Green" }, { id: 53, hex: "#b3ddf3", name: "Blizzard Blue" }, { id: 54, hex: "#3a6479", name: "Oracle Blue" }, { id: 55, hex: "#a0a0a0", name: "Silver" },
                          { id: 56, hex: "#847232", name: "Brown" }, { id: 57, hex: "#65b9e7", name: "Blue" }, { id: 58, hex: "#4b4175", name: "East Bay" }, { id: 59, hex: "#e13b3b", name: "Red" },
                          { id: 60, hex: "#f0cb58", name: "Yellow Orange" }, { id: 61, hex: "#cd3f98", name: "Mulberry Pink" }, { id: 62, hex: "#cfcfcf", name: "Alto Gray" }, { id: 63, hex: "#276a9f", name: "Jelly Bean Blue" },
                          { id: 64, hex: "#d87b1b", name: "Dark Orange" }, { id: 65, hex: "#8e8393", name: "Mamba" }, { id: 66, hex: "#f0cb57", name: "Yellow Orange" }, { id: 67, hex: "#65b9e7", name: "Blue" },
                          { id: 68, hex: "#65b9e7", name: "Blue" }, { id: 69, hex: "#79cd79", name: "Green" }, { id: 70, hex: "#efca57", name: "Yellow Orange" }, { id: 71, hex: "#efca57", name: "Yellow Orange" },
                          { id: 72, hex: "#3d3d3d", name: "Transparent Black", alpha: true }, { id: 73, hex: "#efca57", name: "Yellow Orange" }, { id: 74, hex: "#65b9e7", name: "Blue" }, { id: 75, hex: "#e03232", name: "Red" },
                          { id: 76, hex: "#782323", name: "Deep Red" }, { id: 77, hex: "#65b9e7", name: "Blue" }, { id: 78, hex: "#3a6479", name: "Oracle Blue" }, { id: 79, hex: "#e03232", name: "Transparent Red", alpha: true },
                          { id: 80, hex: "#65b9e7", name: "Transparent Blue", alpha: true }, { id: 81, hex: "#f2a40c", name: "Orange" }, { id: 82, hex: "#a4ccaa", name: "Light Green" }, { id: 83, hex: "#a854f2", name: "Purple" },
                          { id: 84, hex: "#65b9e7", name: "Blue" }, { id: 85, hex: "#3d3d3d", name: "Transparent Black", alpha: true },
                        ];

                        const canUseBlip = (it) => {
                          if (acc.isBoss || Number(acc.gradeLevel || 0) >= 12) return true;
                          let allowed = true;
                          if (typeof it.minGrade === "number" && Number(acc.gradeLevel || 0) < it.minGrade) allowed = false;
                          if (Array.isArray(it.divisions) && it.divisions.length) {
                            const divStr = String(acc.division || "").toLowerCase();
                            if (it.divisions.some((d) => divStr.includes(d.toLowerCase()))) allowed = true;
                          }
                          if (it.license && Array.isArray(acc.internalLicenses)) {
                            if (acc.internalLicenses.some((l) => String(l).toLowerCase().includes(it.license.toLowerCase()))) allowed = true;
                          }
                          return allowed;
                        };

                        const curSprite = Number(state.blip?.sprite) || 56;
                        const curColorId = Number(state.blip?.color ?? 38);
                        const curColorHex = (BLIP_COLORS.find((c) => c.id === curColorId) || BLIP_COLORS.find((c) => c.id === 38) || BLIP_COLORS[0]).hex;
                        const allItems = BLIP_CATS.flatMap((c) => c.items);
                        const curItem = allItems.find((i) => i.sprite === curSprite) || allItems[0];
                        const blipImgUrl = (sp) => `assets/blips/${sp}.png`;

                        return `
                          <div class="jp-ref-popover" id="jp-ref-popover" role="menu">
                            <div class="jp-blip-head">
                              <div class="jp-blip-preview-left">
                                <div class="jp-blip-preview-box" style="background:${curColorHex};">
                                  <img src="${blipImgUrl(curSprite)}" alt="" />
                                </div>
                                <div>
                                  <div style="font-size:8.5px;font-weight:800;letter-spacing:0.1em;color:rgba(255,255,255,0.44);">TU BLIP · REFERENCIA</div>
                                  <div style="font-size:13px;font-weight:800;color:#ffffff;">${esc(curItem.label)}</div>
                                </div>
                              </div>
                              <button type="button" class="jp-btn is-sm" id="jp-close-ref-menu">Cerrar</button>
                            </div>

                            <div class="jp-blip-cols">
                              <div class="jp-blip-col-left-wrap">
                                <div class="jp-sm-search-wrap jp-blip-search-sticky">
                                  ${ico("search")}
                                  <input type="text" class="jp-input" id="jp-ref-search-inp" value="${esc(state.refSearch || "")}" placeholder="Buscar icono por nombre o #ID..." autocomplete="off" />
                                </div>
                                <div class="jp-blip-col-left">
                                  ${BLIP_CATS.map((cat) => {
                                    const rq = (state.refSearch || "").trim().toLowerCase();
                                    const visibleItems = rq
                                      ? cat.items.filter(
                                          (it) =>
                                            String(it.label || "").toLowerCase().includes(rq) ||
                                            String(it.sprite).includes(rq),
                                        )
                                      : cat.items;
                                    if (!visibleItems.length) return "";
                                    return `
                                    <div>
                                      <div class="jp-blip-cat-label">${cat.title} (${visibleItems.length})</div>
                                      <div class="jp-blip-icon-grid">
                                        ${visibleItems
                                          .map((it) => {
                                            const ok = canUseBlip(it);
                                            const sel = it.sprite === curSprite;
                                            const lockTip = ok
                                              ? `${it.label} (#${it.sprite})`
                                              : `${it.label} (#${it.sprite}) · Bloqueado (Requiere ${it.divisions ? it.divisions[0] : it.license ? it.license : `rango ${it.minGrade}+`})`;
                                            return `
                                              <button type="button" class="jp-blip-icon-btn ${sel ? "is-selected" : ""}" style="--blip-bg:${curColorHex};" data-jp-blip-sprite="${it.sprite}" ${ok ? "" : "disabled"} title="${esc(lockTip)}">
                                                <img src="${blipImgUrl(it.sprite)}" loading="lazy" alt="${esc(it.label)}" />
                                                ${ok ? "" : `<span class="jp-blip-lock-dot">${ico("lock")}</span>`}
                                              </button>
                                            `;
                                          })
                                          .join("")}
                                      </div>
                                    </div>
                                  `;
                                  }).join("")}
                                </div>
                              </div>

                              <div>
                                <div class="jp-blip-cat-label">CAMBIAR COLOR</div>
                                <div class="jp-blip-color-grid">
                                  ${BLIP_COLORS.map(
                                    (c) => `
                                    <button type="button" class="jp-blip-color-btn ${c.id === curColorId ? "is-selected" : ""} ${c.alpha ? "is-alpha" : ""}" style="background-color:${c.hex};" data-jp-blip-color="${c.id}" title="#${c.id} · ${esc(c.name || "")}"></button>
                                  `,
                                  ).join("")}
                                </div>
                              </div>
                            </div>

                            <div class="jp-blip-foot">
                              <span><strong>${esc(curItem.label)}</strong> · Sprite #${curSprite} · Color #${curColorId}</span>
                              <span>Visible para el resto del cuerpo</span>
                            </div>
                          </div>
                        `;
                      })()
                    : ""
                }
              </div>

              <span class="jp-head-sep" aria-hidden="true"></span>

              <button type="button" class="jp-head-icon-btn ${state.activeView === "options" ? "is-active" : ""}" data-jp-nav="options" title="Opciones y seguridad">
                ${ico("sliders")}
              </button>

              <button type="button" class="jp-head-profile-btn ${state.activeView === "profile" ? "is-active" : ""}" data-jp-nav="profile" title="${esc(acc.displayName)} · Placa ${esc(acc.badgeId)}">
                ${esc(initials)}
              </button>
            </div>
          </header>

          <div class="jp-shell">
            <aside class="jp-sidebar">
              <button type="button" class="jp-nav-btn ${state.activeView === "home" ? "is-active" : ""}" data-jp-nav="home">
                ${ico("home")}<span>Inicio</span>
              </button>

              ${(config.groups || [])
                .map((g) => {
                  const visibleItems = (g.items || []).filter((it) => canAccessItem(it));
                  if (!visibleItems.length) return "";
                  const collapsed = Boolean(state.collapsedGroups[g.id]);
                  return `
                    <div class="jp-nav-group ${collapsed ? "is-collapsed" : ""}">
                      <button type="button" class="jp-nav-group-toggle" data-jp-toggle-group="${esc(g.id)}">
                        <span>${esc(g.title)}</span>
                        <span class="jp-chev">${ico("chevron-down")}</span>
                      </button>
                      <div class="jp-nav-items">
                        ${visibleItems
                          .map((it) => {
                            const badge =
                              it.id === "alerts" && alertCount > 0
                                ? `<span class="jp-nav-count">${alertCount}</span>`
                                : "";
                            return `
                              <button type="button" class="jp-nav-btn ${state.activeView === it.id ? "is-active" : ""}" data-jp-nav="${esc(it.id)}">
                                ${ico(it.icon || "file-text")}<span>${esc(it.label)}</span>${badge}
                              </button>
                            `;
                          })
                          .join("")}
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </aside>

            <main class="jp-main">
              ${renderActiveView()}
            </main>
          </div>
        `;
      }

      function getSelectedReportRecord() {
        const list = (state.records || [])
          .filter((r) => r.category === "report")
          .sort((a, b) => Number(b.createdTs || b.id || 0) - Number(a.createdTs || a.id || 0));
        if (!list.length) return null;
        if (state.repSelectedId) {
          const f = list.find((r) => Number(r.id) === Number(state.repSelectedId));
          if (f) return f;
        }
        return list[0];
      }

      async function persistReportPatch(rec, patch = {}) {
        if (!rec) return false;
        if (window.DPMdtReports?.canEdit && !window.DPMdtReports.canEdit(rec, state.account)) {
          showToast("Solo el autor, los agentes implicados o el Jefe del cuerpo pueden editar este informe.");
          return false;
        }
        const meta = { ...(rec.meta && typeof rec.meta === "object" ? rec.meta : {}), ...(patch.meta || {}) };
        const nextTitle = patch.title !== undefined ? patch.title : rec.title;
        const nextBody = patch.body !== undefined ? patch.body : rec.body;
        const nextStatus = patch.status !== undefined ? patch.status : rec.status;
        const res = await jpCall("jobPortalSaveReport", {
          portal: portalKey,
          jobName: state.account?.jobName || "police",
          id: Number(rec.id),
          title: nextTitle,
          body: nextBody,
          status: nextStatus,
          meta,
        });
        if (res && res.ok) {
          rec.title = nextTitle;
          rec.body = nextBody;
          rec.status = nextStatus;
          rec.meta = meta;
          return true;
        }
        showToast(res?.message || "No se pudo guardar el informe.");
        return false;
      }

      function getSelectedBriefingRecord() {
        const list = (state.records || []).filter((r) => r.category === "briefing");
        if (!list.length) return null;
        if (state.brSelectedId) {
          const found = list.find((r) => Number(r.id) === Number(state.brSelectedId));
          if (found) return found;
        }
        return list[0];
      }

      async function persistBriefingPatch(rec, patch = {}) {
        if (!rec) return false;
        const meta = { ...(rec.meta && typeof rec.meta === "object" ? rec.meta : {}), ...(patch.meta || {}) };
        const nextTitle = patch.title !== undefined ? patch.title : rec.title;
        const nextBody = patch.body !== undefined ? patch.body : rec.body;
        const nextStatus = patch.status !== undefined ? patch.status : rec.status;
        const res = await jpCall("jobPortalSaveBriefing", {
          portal: portalKey,
          jobName: state.account?.jobName || "police",
          id: Number(rec.id),
          title: nextTitle,
          body: nextBody,
          status: nextStatus,
          meta,
        });
        if (res && res.ok) {
          rec.title = nextTitle;
          rec.body = nextBody;
          rec.status = nextStatus;
          rec.meta = meta;
          return true;
        }
        showToast(res?.message || "No se pudo guardar el briefing.");
        return false;
      }

      function initBriefingCanvas() {
        const root = getRoot();
        const canvas = root?.querySelector("#jp-br-canvas");
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const srcUrl = state.brLiveCanvasUrl || canvas.dataset.brImg || "";
        if (srcUrl) {
          const img = new Image();
          img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          };
          img.src = srcUrl;
        }
        if (canvas.dataset.brBound === "1") return;
        canvas.dataset.brBound = "1";
        let drawing = false;
        const getPt = (ev) => {
          const rect = canvas.getBoundingClientRect();
          return {
            x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
            y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
          };
        };
        canvas.addEventListener("pointerdown", (ev) => {
          drawing = true;
          canvas.setPointerCapture?.(ev.pointerId);
          const p = getPt(ev);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.strokeStyle = state.brBrushColor || "#ffffff";
          ctx.lineWidth = Number(state.brBrushSize || 4);
        });
        canvas.addEventListener("pointermove", (ev) => {
          if (!drawing) return;
          const p = getPt(ev);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        });
        const finish = () => {
          if (!drawing) return;
          drawing = false;
          ctx.closePath();
          try {
            state.brLiveCanvasUrl = canvas.toDataURL("image/png");
          } catch {}
        };
        canvas.addEventListener("pointerup", finish);
        canvas.addEventListener("pointercancel", finish);
        canvas.addEventListener("pointerleave", finish);
      }

      function render() {
        const root = getRoot();
        if (!root) return;
        const doRender = () => {
          if (state.loading && !state.authenticated && !state.needsSetup) {
            root.innerHTML = `
              ${renderAuthHeader(config.defaultTitle, config.defaultBadge)}
              <div class="jp-auth-wrap"><div class="jp-empty">Conectando con el terminal...</div></div>
            `;
            return;
          }
          root.innerHTML = state.authenticated && state.account ? renderDashboard() : renderLoginScreen();
        };
        if (typeof window.dpPreserveScroll === "function") {
          window.dpPreserveScroll(root, doRender);
        } else {
          doRender();
        }
        if (state.authenticated && state.activeView === "tactical_map") {
          requestAnimationFrame(() => initTacticalCanvas());
        }
        if (state.authenticated && state.activeView === "briefings" && state.brTab === "board") {
          requestAnimationFrame(() => initBriefingCanvas());
        }
      }

      function bindEvents() {
        const root = getRoot();
        if (!root || root.dataset.jpBound === "1") return;
        root.dataset.jpBound = "1";

        root.addEventListener("click", async (e) => {
          if (e.target.closest("#jp-toggle-ref-menu")) {
            state.refMenuOpen = !state.refMenuOpen;
            render();
            return;
          }
          if (e.target.closest("#jp-close-ref-menu")) {
            state.refMenuOpen = false;
            render();
            return;
          }
          const blipSpBtn = e.target.closest("[data-jp-blip-sprite]");
          if (blipSpBtn && !blipSpBtn.disabled) {
            state.blip = {
              sprite: Number(blipSpBtn.dataset.jpBlipSprite) || 56,
              color: Number(state.blip?.color ?? 38),
            };
            render();
            jpCall("jobPortalSetBlip", { portal: portalKey, sprite: state.blip.sprite, color: state.blip.color }).catch(() => {});
            return;
          }
          const blipColBtn = e.target.closest("[data-jp-blip-color]");
          if (blipColBtn) {
            state.blip = {
              sprite: Number(state.blip?.sprite) || 56,
              color: Number(blipColBtn.dataset.jpBlipColor ?? 38),
            };
            render();
            jpCall("jobPortalSetBlip", { portal: portalKey, sprite: state.blip.sprite, color: state.blip.color }).catch(() => {});
            return;
          }
          if (state.refMenuOpen && !e.target.closest("#jp-ref-popover")) {
            state.refMenuOpen = false;
            render();
          }

          // Custom Select monocromático
          const csToggle = e.target.closest("[data-jp-cselect-toggle]");
          if (csToggle) {
            const k = csToggle.dataset.jpCselectToggle;
            state.openSelectKey = state.openSelectKey === k ? null : k;
            render();
            return;
          }
          const csPick = e.target.closest("[data-jp-cselect-pick]");
          if (csPick) {
            const k = csPick.dataset.jpCselectPick;
            const val = csPick.dataset.jpCselectVal || "";
            if (k === "profStatus") {
              state.staffDraftStatus = val;
            } else if (k === "reportType") {
              state.staffDraftReportType = val;
            } else if (k === "pcChapter") {
              state.pcChapter = val || "Todas";
            } else if (k === "licCat") {
              state.licCategory = val || "Todas";
            } else if (k === "licNewCat" && state.licCreateModal) {
              const num = Number(String(val).split("·")[0].trim());
              const found = (window.DPMdtLicensesCatalog?.categories || []).find((c) => c.num === num);
              if (found) state.licCreateModal.category = found.id;
            } else if (k === "licNewMode" && state.licCreateModal) {
              state.licCreateModal.hasPoints = String(val).includes("puntos");
            } else if (k === "annDept" && state.annCreateModal) {
              state.annCreateModal.deptTag = val;
            } else if (k === "annLayout" && state.annCreateModal) {
              state.annCreateModal.layout = String(val).includes("Destacado") ? "wide" : "grid";
            } else if (k === "brNoteTag") {
              state.brNoteTag = val || "Consigna";
            } else if (k === "brNewShift" && state.brCreateModal) {
              state.brCreateModal.shiftType = val;
            } else if (k === "brNewStatus" && state.brCreateModal) {
              state.brCreateModal.status = val === "Finalizado" ? "finalizado" : "en_curso";
            } else if (k === "appNewMod" && state.appCreateModal) {
              state.appCreateModal.modality = val;
            } else if (k === "appNewDept" && state.appCreateModal) {
              state.appCreateModal.dept = val;
            } else if (k === "repCorp") {
              state.repCorpFilter = val || "Todos los cuerpos";
              state.repPage = 1;
            } else if (k === "repTag") {
              state.repTagFilter = val || "Todas las etiquetas";
              state.repPage = 1;
            } else if (k === "repStatus") {
              const rec = getSelectedReportRecord();
              const found = (window.DPMdtReports?.statuses || []).find((s) => s.label === val);
              if (rec && found) {
                persistReportPatch(rec, { status: found.key }).then((ok) => {
                  if (ok) {
                    showToast(`Estado actualizado: ${found.label}`);
                    render();
                  }
                });
              }
            } else if (k === "repNewStatus" && state.repModal) {
              const found = (window.DPMdtReports?.statuses || []).find((s) => s.label === val);
              if (found) state.repModal.status = found.key;
            } else if (k === "repNewSusState" && state.repModal) {
              state.repModal.susState = val || "Detenido";
            } else if (k === "repNewWitRole" && state.repModal) {
              state.repModal.witRole = val || "Testigo";
            } else if (k === "repNewChgSus" && state.repModal) {
              state.repModal.chgSuspect = val;
            } else if (k === "repSusState" && state.repModal) {
              state.repModal.susState = val || "Detenido";
            } else if (k === "repWitRole" && state.repModal) {
              state.repModal.role = val || "Testigo";
            } else if (k === "repChgSus" && state.repModal) {
              state.repModal.suspect = val;
            } else if (k.startsWith("divRole:") && state.staffDraftAssignments) {
              const code = k.slice("divRole:".length);
              if (state.staffDraftAssignments[code] && state.staffDraftAssignments[code].enabled) {
                state.staffDraftAssignments[code].role = val;
              }
            }
            state.openSelectKey = null;
            render();
            return;
          }
          if (state.openSelectKey && !e.target.closest(".jp-cselect")) {
            state.openSelectKey = null;
            render();
          }

          // Calendario colaborativo
          if (e.target.closest("#jp-cal-prev")) {
            state.calMonth -= 1;
            if (state.calMonth < 0) {
              state.calMonth = 11;
              state.calYear -= 1;
            }
            render();
            return;
          }
          if (e.target.closest("#jp-cal-next")) {
            state.calMonth += 1;
            if (state.calMonth > 11) {
              state.calMonth = 0;
              state.calYear += 1;
            }
            render();
            return;
          }
          if (e.target.closest("#jp-cal-today")) {
            const t = new Date();
            state.calYear = t.getFullYear();
            state.calMonth = t.getMonth();
            render();
            return;
          }
          const calDay = e.target.closest("[data-jp-cal-day]");
          if (calDay) {
            state.calSelectedIso = calDay.dataset.jpCalDay || "";
            render();
            return;
          }
          if (e.target.closest("#jp-cal-close-day") || e.target.id === "jp-cal-modal-overlay") {
            state.calSelectedIso = "";
            state.calEditingNoteId = null;
            state.calDeleteConfirmId = null;
            render();
            return;
          }
          if (e.target.closest("#jp-cal-add-note") && state.account && state.calSelectedIso) {
            const res = await jpCall("jobPortalCalendarUpsert", {
              portal: portalKey,
              jobName: state.account.jobName,
              dateIso: state.calSelectedIso,
              title: "Nueva nota",
              body: "",
              authorName: state.account.displayName,
              authorGrade: state.account.gradeName,
            });
            if (res?.ok && res.record) {
              state.records.unshift(res.record);
              state.calEditingNoteId = res.record.id;
              render();
              const firstTitle = root.querySelector(`[data-jp-cal-id="${res.record.id}"][data-jp-cal-live="title"]`);
              firstTitle?.focus();
              firstTitle?.select?.();
            }
            return;
          }
          const openEdit = e.target.closest("[data-jp-cal-open-edit]");
          if (openEdit) {
            state.calEditingNoteId = Number(openEdit.dataset.jpCalOpenEdit);
            render();
            const inp = root.querySelector(`[data-jp-cal-id="${state.calEditingNoteId}"][data-jp-cal-live="title"]`);
            inp?.focus();
            return;
          }
          if (e.target.closest("#jp-cal-close-edit") || e.target.id === "jp-cal-edit-overlay") {
            state.calEditingNoteId = null;
            render();
            return;
          }
          const askDel = e.target.closest("[data-jp-cal-ask-del]");
          if (askDel) {
            state.calDeleteConfirmId = Number(askDel.dataset.jpCalAskDel);
            render();
            return;
          }
          if (e.target.closest("#jp-cal-cancel-del") || e.target.id === "jp-cal-del-overlay") {
            state.calDeleteConfirmId = null;
            render();
            return;
          }
          const confirmDel = e.target.closest("[data-jp-cal-confirm-del]");
          if (confirmDel && state.account) {
            const delId = Number(confirmDel.dataset.jpCalConfirmDel);
            await jpCall("jobPortalCalendarDelete", {
              portal: portalKey,
              jobName: state.account.jobName,
              id: delId,
            });
            state.records = state.records.filter((r) => Number(r.id) !== delId);
            state.calDeleteConfirmId = null;
            render();
            return;
          }

          const pcSel = e.target.closest("[data-jp-pc-select]");
          if (pcSel) {
            state.pcSelectedArt = pcSel.dataset.jpPcSelect || "";
            render();
            return;
          }
          if (e.target.closest("#jp-pc-export")) {
            const pc = window.DP_PENAL_CODE?.articles || [];
            const cur = pc.find((a) => a.article === state.pcSelectedArt) || pc[0];
            if (cur && typeof window.dpCopyToClipboard === "function") {
              window.dpCopyToClipboard(
                `Art. ${cur.article} · ${cur.title} | Multa: $${cur.fine} | Prisión: ${cur.months} meses | ${cur.description}`,
              );
              if (typeof showNotification === "function") {
                showNotification({
                  appName: "Código Penal",
                  icon: "book",
                  title: "Artículo exportado",
                  message: `Art. ${cur.article} copiado al portapapeles.`,
                });
              }
            }
            return;
          }

          const boloTabBtn = e.target.closest("[data-jp-bolo-tab]");
          if (boloTabBtn) {
            state.boloTab = boloTabBtn.dataset.jpBoloTab === "history" ? "history" : "active";
            state.boloSelectedId = null;
            render();
            return;
          }
          if (e.target.closest("#jp-bolo-pick-gal")) {
            window.DPPhoneOpenGalleryPicker?.(
              (url) => {
                if (!url) return;
                state.boloPhotoDraft = url;
                const inp = root.querySelector("#jp-bolo-photo-inp");
                if (inp) inp.value = url;
              },
              { title: "Foto de búsqueda · Mi Galería", imagesOnly: true },
            );
            return;
          }
          if (e.target.closest("#jp-bolo-pick-cam")) {
            window.DPPhoneOpenCameraForCallback?.(
              (res) => {
                if (!res?.url) return;
                state.boloPhotoDraft = res.url;
                const inp = root.querySelector("#jp-bolo-photo-inp");
                if (inp) inp.value = res.url;
              },
              { mode: "photo" },
            );
            return;
          }

          if (e.target.closest("#jp-sm-toggle-report")) {
            state.staffReportOpen = !state.staffReportOpen;
            render();
            return;
          }
          if (e.target.closest("#jp-sm-rep-prev")) {
            state.staffReportPage = Math.max(1, (state.staffReportPage || 1) - 1);
            render();
            return;
          }
          if (e.target.closest("#jp-sm-rep-next")) {
            state.staffReportPage = (state.staffReportPage || 1) + 1;
            render();
            return;
          }

          const taxiModeBtn = e.target.closest("[data-jp-taxi-mode]");
          if (taxiModeBtn) {
            state.taxiPublicTab = taxiModeBtn.dataset.jpTaxiMode === "citizen";
            state.authError = "";
            state.authSuccess = "";
            render();
            return;
          }

          if (e.target.closest("#jp-fill-provisional") && state.firstTimeHint) {
            const b = root.querySelector("#jp-login-badge");
            const p = root.querySelector("#jp-login-pass");
            if (b) b.value = state.firstTimeHint.badgeId || "";
            if (p) p.value = state.firstTimeHint.defaultPassword || "";
            return;
          }

          if (e.target.closest("#jp-setup-cancel")) {
            state.needsSetup = false;
            state.authError = "";
            render();
            return;
          }

          // ---- EVENTOS DE CÁMARAS DE SEGURIDAD (GPS) ----
          const camGpsBtn = e.target.closest("[data-jp-cam-gps-x]");
          if (camGpsBtn) {
            const x = Number(camGpsBtn.dataset.jpCamGpsX);
            const y = Number(camGpsBtn.dataset.jpCamGpsY);
            const lbl = camGpsBtn.dataset.jpCamGpsLabel || "Cámara instalada";
            if (!Number.isNaN(x) && !Number.isNaN(y)) {
              jpCall("jobPortalSetGps", { x, y }).catch(() => {});
              showToast(`GPS marcado en: ${lbl}`);
            }
            return;
          }

          // ---- EVENTOS DE INFORMES POLICIALES ----
          const repSelBtn = e.target.closest("[data-jp-rep-select]");
          if (repSelBtn) {
            state.repSelectedId = Number(repSelBtn.dataset.jpRepSelect);
            render();
            return;
          }
          if (e.target.closest("#jp-rep-prev")) {
            state.repPage = Math.max(1, (state.repPage || 1) - 1);
            render();
            return;
          }
          if (e.target.closest("#jp-rep-next")) {
            state.repPage = (state.repPage || 1) + 1;
            render();
            return;
          }
          if (e.target.closest("#jp-rep-open-create")) {
            state.repSearchCitizens = [];
            state.repModal = {
              kind: "create",
              tab: "general",
              title: "",
              location: "",
              body: "",
              status: "registrado",
              tags: [],
              officers: [],
              tacCommander: null,
              suspects: [],
              vehicles: [],
              witnesses: [],
              charges: [],
              evidences: [],
              initialNote: "",
              agQuery: "",
              susState: "Detenido",
              susQuery: "",
              witRole: "Testigo",
              chgSuspect: "",
              chgQuery: "",
              evCode: `EV-${Math.floor(1000 + Math.random() * 9000)}`,
              evLabel: "",
              evQty: 1,
              evLocker: "",
              evUrl: "",
            };
            render();
            return;
          }
          const repCreateTabBtn = e.target.closest("[data-jp-rep-create-tab]");
          if (repCreateTabBtn && state.repModal?.kind === "create") {
            state.repModal.tab = repCreateTabBtn.dataset.jpRepCreateTab || "general";
            render();
            return;
          }
          const repNewTagBtn = e.target.closest("[data-jp-rep-new-toggle-tag]");
          if (repNewTagBtn && state.repModal?.kind === "create") {
            const tg = repNewTagBtn.dataset.jpRepNewToggleTag;
            if (tg) {
              const list = Array.isArray(state.repModal.tags) ? state.repModal.tags : [];
              state.repModal.tags = list.includes(tg) ? list.filter((x) => x !== tg) : [...list, tg];
              render();
            }
            return;
          }
          if (e.target.closest("#jp-rep-new-custom-tag-add") && state.repModal?.kind === "create") {
            const tg = (root.querySelector("#jp-rep-new-custom-tag-inp")?.value || "").trim().slice(0, 32);
            if (tg) {
              const list = Array.isArray(state.repModal.tags) ? state.repModal.tags : [];
              if (!list.includes(tg)) state.repModal.tags = [...list, tg];
              render();
            }
            return;
          }
          const repNewPickAg = e.target.closest("[data-jp-rep-new-pick-ag]");
          if (repNewPickAg && state.repModal?.kind === "create") {
            const cid = repNewPickAg.dataset.jpRepNewPickAg || "";
            const name = repNewPickAg.dataset.jpRepNewPickAgName || "Agente";
            const list = Array.isArray(state.repModal.officers) ? state.repModal.officers : [];
            if (!list.some((o) => o.cid === cid)) {
              state.repModal.officers = [...list, { cid, name }];
              showToast(`Compañero añadido: ${name}`);
              render();
            }
            return;
          }
          const repNewDelAg = e.target.closest("[data-jp-rep-new-del-ag]");
          if (repNewDelAg && state.repModal?.kind === "create") {
            state.repModal.officers.splice(Number(repNewDelAg.dataset.jpRepNewDelAg), 1);
            render();
            return;
          }
          const repNewPickTac = e.target.closest("[data-jp-rep-new-pick-tac]");
          if (repNewPickTac && state.repModal?.kind === "create") {
            state.repModal.tacCommander = {
              cid: repNewPickTac.dataset.jpRepNewPickTac || "",
              name: repNewPickTac.dataset.jpRepNewPickTacName || "Mando",
            };
            showToast(`Mando TAC asignado: ${state.repModal.tacCommander.name}`);
            render();
            return;
          }
          if (e.target.closest("#jp-rep-new-clear-tac") && state.repModal?.kind === "create") {
            state.repModal.tacCommander = null;
            render();
            return;
          }
          if (e.target.closest("#jp-rep-new-sus-go") && state.repModal?.kind === "create") {
            const q = root.querySelector("#jp-rep-new-sus-q")?.value.trim() || "";
            state.repModal.susQuery = q;
            const res = await jpCall("jobPortalSearchServerCitizens", { query: q });
            state.repSearchCitizens = Array.isArray(res?.citizens) ? res.citizens : [];
            render();
            return;
          }
          const repNewPickSus = e.target.closest("[data-jp-rep-new-pick-sus]");
          if (repNewPickSus && state.repModal?.kind === "create") {
            state.repModal.suspects.push({
              cid: repNewPickSus.dataset.jpRepNewPickSus || "",
              name: repNewPickSus.dataset.jpRepNewPickSusName || "Ciudadano",
              state: state.repModal.susState || "Detenido",
            });
            showToast("Detenido / sospechoso añadido.");
            render();
            return;
          }
          if (e.target.closest("#jp-rep-new-sus-manual-add") && state.repModal?.kind === "create") {
            const nm = root.querySelector("#jp-rep-new-sus-manual")?.value.trim() || "";
            if (nm) {
              state.repModal.suspects.push({
                cid: "NO-ID",
                name: nm,
                state: state.repModal.susState || "Detenido",
              });
              render();
            }
            return;
          }
          const repNewDelSus = e.target.closest("[data-jp-rep-new-del-sus]");
          if (repNewDelSus && state.repModal?.kind === "create") {
            state.repModal.suspects.splice(Number(repNewDelSus.dataset.jpRepNewDelSus), 1);
            render();
            return;
          }
          if (e.target.closest("#jp-rep-new-veh-add") && state.repModal?.kind === "create") {
            const plate = (root.querySelector("#jp-rep-new-veh-plate")?.value.trim() || "").toUpperCase();
            const model = root.querySelector("#jp-rep-new-veh-model")?.value.trim() || "";
            if (plate) {
              state.repModal.vehicles.push({ plate, model });
              render();
            }
            return;
          }
          const repNewDelVeh = e.target.closest("[data-jp-rep-new-del-veh]");
          if (repNewDelVeh && state.repModal?.kind === "create") {
            state.repModal.vehicles.splice(Number(repNewDelVeh.dataset.jpRepNewDelVeh), 1);
            render();
            return;
          }
          if (e.target.closest("#jp-rep-new-wit-add") && state.repModal?.kind === "create") {
            const name = root.querySelector("#jp-rep-new-wit-name")?.value.trim() || "";
            const phone = root.querySelector("#jp-rep-new-wit-phone")?.value.trim() || "";
            if (name) {
              state.repModal.witnesses.push({ name, phone, role: state.repModal.witRole || "Testigo" });
              render();
            }
            return;
          }
          const repNewDelWit = e.target.closest("[data-jp-rep-new-del-wit]");
          if (repNewDelWit && state.repModal?.kind === "create") {
            state.repModal.witnesses.splice(Number(repNewDelWit.dataset.jpRepNewDelWit), 1);
            render();
            return;
          }
          const repNewPickArt = e.target.closest("[data-jp-rep-new-pick-art]");
          if (repNewPickArt && state.repModal?.kind === "create") {
            const artCode = repNewPickArt.dataset.jpRepNewPickArt;
            const artObj = (window.DP_PENAL_CODE?.articles || []).find((a) => String(a.article) === String(artCode));
            if (artObj) {
              const defSus = state.repModal.chgSuspect || state.repModal.suspects?.[0]?.name || "Sujeto principal";
              state.repModal.charges.push({
                suspect: defSus,
                article: artObj.article,
                title: artObj.title,
                fine: Number(artObj.fine) || 0,
                months: Number(artObj.months) || 0,
              });
              showToast(`Cargo añadido: Art. ${artObj.article}`);
              render();
            }
            return;
          }
          const repNewDelChg = e.target.closest("[data-jp-rep-new-del-chg]");
          if (repNewDelChg && state.repModal?.kind === "create") {
            state.repModal.charges.splice(Number(repNewDelChg.dataset.jpRepNewDelChg), 1);
            render();
            return;
          }
          if (e.target.closest("#jp-rep-new-ev-gal") && state.repModal?.kind === "create") {
            window.DPPhoneOpenGalleryPicker?.(
              (url) => {
                if (!url || !state.repModal) return;
                state.repModal.evUrl = url;
                const inp = root.querySelector("#jp-rep-new-ev-url");
                if (inp) inp.value = url;
              },
              { title: "Foto de evidencia · Mi Galería", imagesOnly: true },
            );
            return;
          }
          if (e.target.closest("#jp-rep-new-ev-cam") && state.repModal?.kind === "create") {
            window.DPPhoneOpenCameraForCallback?.(
              (res) => {
                if (!res?.url || !state.repModal) return;
                state.repModal.evUrl = res.url;
                const inp = root.querySelector("#jp-rep-new-ev-url");
                if (inp) inp.value = res.url;
              },
              { mode: "photo" },
            );
            return;
          }
          if (e.target.closest("#jp-rep-new-ev-link") && state.repModal?.kind === "create") {
            window.DPPhoneOpenUrlPrompt?.(
              (url) => {
                if (!url || !state.repModal) return;
                state.repModal.evUrl = url;
                const inp = root.querySelector("#jp-rep-new-ev-url");
                if (inp) inp.value = url;
              },
              { title: "URL de foto de evidencia" },
            );
            return;
          }
          if (e.target.closest("#jp-rep-new-ev-add") && state.repModal?.kind === "create") {
            const code = root.querySelector("#jp-rep-new-ev-code")?.value.trim() || `EV-${Math.floor(1000 + Math.random() * 9000)}`;
            const label = root.querySelector("#jp-rep-new-ev-label")?.value.trim() || "";
            const qty = Math.max(1, Number(root.querySelector("#jp-rep-new-ev-qty")?.value || 1));
            const locker = root.querySelector("#jp-rep-new-ev-locker")?.value.trim() || "";
            const url = root.querySelector("#jp-rep-new-ev-url")?.value.trim() || "";
            if (label) {
              state.repModal.evidences.push({ code, label, qty, locker, url });
              state.repModal.evCode = `EV-${Math.floor(1000 + Math.random() * 9000)}`;
              state.repModal.evLabel = "";
              state.repModal.evQty = 1;
              state.repModal.evLocker = "";
              state.repModal.evUrl = "";
              showToast("Evidencia / arma añadida al informe.");
              render();
            } else {
              showToast("Indica qué objeto o arma se ha intervenido.");
            }
            return;
          }
          const repNewDelEv = e.target.closest("[data-jp-rep-new-del-ev]");
          if (repNewDelEv && state.repModal?.kind === "create") {
            state.repModal.evidences.splice(Number(repNewDelEv.dataset.jpRepNewDelEv), 1);
            render();
            return;
          }
          if (e.target.closest("#jp-rep-open-tags")) {
            const rec = getSelectedReportRecord();
            if (rec) state.repSelectedId = Number(rec.id);
            state.repModal = { kind: "tags" };
            render();
            return;
          }
          const repFilterTagBtn = e.target.closest("[data-jp-rep-filter-tag]");
          if (repFilterTagBtn) {
            const tg = repFilterTagBtn.dataset.jpRepFilterTag || "";
            if (tg) {
              state.repTagFilter = state.repTagFilter === tg ? "Todas las etiquetas" : tg;
              state.repPage = 1;
              showToast(
                state.repTagFilter === "Todas las etiquetas"
                  ? "Filtro de etiquetas limpiado."
                  : `Filtrando informes por: ${tg}`,
              );
              render();
            }
            return;
          }
          if (e.target.closest("#jp-rep-add-sus")) {
            state.repModal = { kind: "suspect", query: "", susState: "Detenido" };
            render();
            const res = await jpCall("jobPortalSearchServerCitizens", { query: "" });
            state.repSearchCitizens = Array.isArray(res?.citizens) ? res.citizens : [];
            render();
            return;
          }
          if (e.target.closest("#jp-rep-sus-go") && state.repModal) {
            const q = root.querySelector("#jp-rep-sus-q")?.value.trim() || "";
            state.repModal.query = q;
            const res = await jpCall("jobPortalSearchServerCitizens", { query: q });
            state.repSearchCitizens = Array.isArray(res?.citizens) ? res.citizens : [];
            render();
            return;
          }
          const repPickSus = e.target.closest("[data-jp-rep-pick-sus]");
          if (repPickSus) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const prev = Array.isArray(rec.meta?.suspects) ? rec.meta.suspects.slice() : [];
              prev.push({
                cid: repPickSus.dataset.jpRepPickSus || "",
                name: repPickSus.dataset.jpRepPickName || "Ciudadano",
                state: state.repModal?.susState || "Detenido",
              });
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { suspects: prev } })) {
                showToast("Sospechoso vinculado al informe.");
                render();
              }
            }
            return;
          }
          if (e.target.closest("#jp-rep-sus-manual-add")) {
            const rec = getSelectedReportRecord();
            const nm = root.querySelector("#jp-rep-sus-manual-name")?.value.trim() || "";
            if (rec && nm) {
              const prev = Array.isArray(rec.meta?.suspects) ? rec.meta.suspects.slice() : [];
              prev.push({ cid: "NO-ID", name: nm, state: state.repModal?.susState || "Detenido" });
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { suspects: prev } })) {
                showToast("Sujeto añadido al informe.");
                render();
              }
            }
            return;
          }
          const repDelSus = e.target.closest("[data-jp-rep-del-sus]");
          if (repDelSus) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const prev = Array.isArray(rec.meta?.suspects) ? rec.meta.suspects.slice() : [];
              prev.splice(Number(repDelSus.dataset.jpRepDelSus), 1);
              if (await persistReportPatch(rec, { meta: { suspects: prev } })) render();
            }
            return;
          }
          if (e.target.closest("#jp-rep-add-veh")) {
            state.repModal = { kind: "vehicle" };
            render();
            return;
          }
          if (e.target.closest("#jp-rep-veh-save")) {
            const rec = getSelectedReportRecord();
            const plate = (root.querySelector("#jp-rep-veh-plate")?.value.trim() || "").toUpperCase();
            const model = root.querySelector("#jp-rep-veh-model")?.value.trim() || "";
            if (rec && plate) {
              const prev = Array.isArray(rec.meta?.vehicles) ? rec.meta.vehicles.slice() : [];
              prev.push({ plate, model });
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { vehicles: prev } })) {
                showToast(`Vehículo ${plate} vinculado.`);
                render();
              }
            }
            return;
          }
          const repDelVeh = e.target.closest("[data-jp-rep-del-veh]");
          if (repDelVeh) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const prev = Array.isArray(rec.meta?.vehicles) ? rec.meta.vehicles.slice() : [];
              prev.splice(Number(repDelVeh.dataset.jpRepDelVeh), 1);
              if (await persistReportPatch(rec, { meta: { vehicles: prev } })) render();
            }
            return;
          }
          if (e.target.closest("#jp-rep-set-tac")) {
            state.repModal = { kind: "tac", query: "" };
            render();
            return;
          }
          if (e.target.closest("#jp-rep-add-ag")) {
            state.repModal = { kind: "officer", query: "" };
            render();
            return;
          }
          const repPickAg = e.target.closest("[data-jp-rep-pick-ag]");
          if (repPickAg) {
            const rec = getSelectedReportRecord();
            const cid = repPickAg.dataset.jpRepPickAg || "";
            const name = repPickAg.dataset.jpRepPickAgName || "Agente";
            const mode = repPickAg.dataset.jpRepPickMode;
            if (rec) {
              state.repModal = null;
              if (mode === "tac") {
                if (await persistReportPatch(rec, { meta: { tacCommander: { cid, name } } })) {
                  showToast(`Mando TAC asignado: ${name}`);
                  render();
                }
              } else {
                const prev = Array.isArray(rec.meta?.officers) ? rec.meta.officers.slice() : [];
                if (!prev.some((o) => o.cid === cid)) prev.push({ cid, name });
                if (await persistReportPatch(rec, { meta: { officers: prev } })) {
                  showToast(`Agente añadido: ${name}`);
                  render();
                }
              }
            }
            return;
          }
          const repDelAg = e.target.closest("[data-jp-rep-del-ag]");
          if (repDelAg) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const prev = Array.isArray(rec.meta?.officers) ? rec.meta.officers.slice() : [];
              prev.splice(Number(repDelAg.dataset.jpRepDelAg), 1);
              if (await persistReportPatch(rec, { meta: { officers: prev } })) render();
            }
            return;
          }
          if (e.target.closest("#jp-rep-add-wit")) {
            state.repModal = { kind: "witness", role: "Testigo" };
            render();
            return;
          }
          if (e.target.closest("#jp-rep-wit-save")) {
            const rec = getSelectedReportRecord();
            const name = root.querySelector("#jp-rep-wit-name")?.value.trim() || "";
            const phone = root.querySelector("#jp-rep-wit-phone")?.value.trim() || "";
            if (rec && name) {
              const prev = Array.isArray(rec.meta?.witnesses) ? rec.meta.witnesses.slice() : [];
              prev.push({ name, phone, role: state.repModal?.role || "Testigo" });
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { witnesses: prev } })) {
                showToast("Testigo / víctima añadido.");
                render();
              }
            }
            return;
          }
          const repDelWit = e.target.closest("[data-jp-rep-del-wit]");
          if (repDelWit) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const prev = Array.isArray(rec.meta?.witnesses) ? rec.meta.witnesses.slice() : [];
              prev.splice(Number(repDelWit.dataset.jpRepDelWit), 1);
              if (await persistReportPatch(rec, { meta: { witnesses: prev } })) render();
            }
            return;
          }
          if (e.target.closest("#jp-rep-add-chg")) {
            const rec = getSelectedReportRecord();
            const firstSus = rec?.meta?.suspects?.[0]?.name || "Sujeto principal";
            state.repModal = { kind: "charge", query: "", suspect: firstSus };
            render();
            return;
          }
          const repPickArt = e.target.closest("[data-jp-rep-pick-art]");
          if (repPickArt) {
            const rec = getSelectedReportRecord();
            const artCode = repPickArt.dataset.jpRepPickArt;
            const artObj = (window.DP_PENAL_CODE?.articles || []).find((a) => String(a.article) === String(artCode));
            if (rec && artObj) {
              const prev = Array.isArray(rec.meta?.charges) ? rec.meta.charges.slice() : [];
              prev.push({
                suspect: state.repModal?.suspect || "Sujeto principal",
                article: artObj.article,
                title: artObj.title,
                fine: Number(artObj.fine) || 0,
                months: Number(artObj.months) || 0,
              });
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { charges: prev } })) {
                showToast(`Cargo añadido: Art. ${artObj.article}`);
                render();
              }
            }
            return;
          }
          const repDelChg = e.target.closest("[data-jp-rep-del-chg]");
          if (repDelChg) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const prev = Array.isArray(rec.meta?.charges) ? rec.meta.charges.slice() : [];
              prev.splice(Number(repDelChg.dataset.jpRepDelChg), 1);
              if (await persistReportPatch(rec, { meta: { charges: prev } })) render();
            }
            return;
          }
          if (e.target.closest("#jp-rep-add-ev")) {
            state.repModal = { kind: "evidence", code: `EV-${Math.floor(1000 + Math.random() * 9000)}`, label: "", qty: 1, locker: "", url: "" };
            render();
            return;
          }
          if (e.target.closest("#jp-rep-ev-gal") && state.repModal) {
            window.DPPhoneOpenGalleryPicker?.((url) => {
              if (!url || !state.repModal) return;
              state.repModal.url = url;
              const inp = root.querySelector("#jp-rep-ev-url");
              if (inp) inp.value = url;
            }, { title: "Foto de evidencia · Mi Galería", imagesOnly: true });
            return;
          }
          if (e.target.closest("#jp-rep-ev-cam") && state.repModal) {
            window.DPPhoneOpenCameraForCallback?.((res) => {
              if (!res?.url || !state.repModal) return;
              state.repModal.url = res.url;
              const inp = root.querySelector("#jp-rep-ev-url");
              if (inp) inp.value = res.url;
            }, { mode: "photo" });
            return;
          }
          if (e.target.closest("#jp-rep-ev-link") && state.repModal) {
            window.DPPhoneOpenUrlPrompt?.((url) => {
              if (!url || !state.repModal) return;
              state.repModal.url = url;
              const inp = root.querySelector("#jp-rep-ev-url");
              if (inp) inp.value = url;
            }, { title: "URL de foto de evidencia" });
            return;
          }
          if (e.target.closest("#jp-rep-ev-save")) {
            const rec = getSelectedReportRecord();
            const code = root.querySelector("#jp-rep-ev-code")?.value.trim() || "EV-0000";
            const label = root.querySelector("#jp-rep-ev-label")?.value.trim() || "";
            const qty = Math.max(1, Number(root.querySelector("#jp-rep-ev-qty")?.value || 1));
            const locker = root.querySelector("#jp-rep-ev-locker")?.value.trim() || "";
            const url = root.querySelector("#jp-rep-ev-url")?.value.trim() || "";
            if (rec && label) {
              const prev = Array.isArray(rec.meta?.evidences) ? rec.meta.evidences.slice() : [];
              prev.push({ code, label, qty, locker, url });
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { evidences: prev } })) {
                showToast("Evidencia registrada en el informe.");
                render();
              }
            }
            return;
          }
          const repDelEv = e.target.closest("[data-jp-rep-del-ev]");
          if (repDelEv) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const prev = Array.isArray(rec.meta?.evidences) ? rec.meta.evidences.slice() : [];
              prev.splice(Number(repDelEv.dataset.jpRepDelEv), 1);
              if (await persistReportPatch(rec, { meta: { evidences: prev } })) render();
            }
            return;
          }
          const repToggleTag = e.target.closest("[data-jp-rep-toggle-tag]");
          if (repToggleTag) {
            const rec = getSelectedReportRecord();
            const tg = repToggleTag.dataset.jpRepToggleTag;
            if (rec && tg) {
              const prev = Array.isArray(rec.meta?.tags) ? rec.meta.tags.slice() : [];
              const had = prev.includes(tg);
              const next = had ? prev.filter((x) => x !== tg) : [...prev, tg];
              if (await persistReportPatch(rec, { meta: { tags: next } })) {
                showToast(had ? `Etiqueta quitada: ${tg}` : `Etiqueta añadida: ${tg}`);
                render();
              }
            }
            return;
          }
          if (e.target.closest("#jp-rep-custom-tag-add")) {
            const rec = getSelectedReportRecord();
            const inp = root.querySelector("#jp-rep-custom-tag-inp");
            const tg = (inp?.value || "").trim().slice(0, 32);
            if (rec && tg) {
              const prev = Array.isArray(rec.meta?.tags) ? rec.meta.tags.slice() : [];
              if (!prev.includes(tg)) {
                const next = [...prev, tg];
                if (await persistReportPatch(rec, { meta: { tags: next } })) {
                  showToast(`Etiqueta añadida: ${tg}`);
                  render();
                }
              } else {
                showToast("Esa etiqueta ya está asignada.");
              }
            }
            return;
          }
          if (e.target.closest("#jp-rep-create-save")) {
            const rm = state.repModal?.kind === "create" ? state.repModal : {};
            const title = (root.querySelector("#jp-rep-new-title")?.value ?? rm.title ?? "").trim() || "Informe policial sin título";
            const location = (root.querySelector("#jp-rep-new-loc")?.value ?? rm.location ?? "").trim();
            const body = root.querySelector("#jp-rep-new-body")?.value ?? rm.body ?? "";
            const initialNote = (root.querySelector("#jp-rep-new-note")?.value ?? rm.initialNote ?? "").trim();
            const notes = [];
            if (initialNote) {
              const now = new Date();
              const at = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
              notes.push({ at, text: initialNote, author: state.account?.displayName || "Agente" });
            }
            const officers = Array.isArray(rm.officers) ? rm.officers.slice() : [];
            const myCid = state.account?.citizenid || "";
            if (myCid && !officers.some((o) => o.cid === myCid)) {
              officers.unshift({ cid: myCid, name: state.account?.displayName || "Agente" });
            }
            const res = await jpCall("jobPortalSaveReport", {
              portal: portalKey,
              jobName: state.account?.jobName || "police",
              title,
              body,
              status: rm.status || "registrado",
              meta: {
                location,
                tags: Array.isArray(rm.tags) ? rm.tags : [],
                suspects: Array.isArray(rm.suspects) ? rm.suspects : [],
                vehicles: Array.isArray(rm.vehicles) ? rm.vehicles : [],
                tacCommander: rm.tacCommander || null,
                officers,
                witnesses: Array.isArray(rm.witnesses) ? rm.witnesses : [],
                charges: Array.isArray(rm.charges) ? rm.charges : [],
                evidences: Array.isArray(rm.evidences) ? rm.evidences : [],
                notes,
              },
            });
            if (res && res.ok) {
              state.repModal = null;
              state.repSelectedId = Number(res.id) || null;
              state.repPage = 1;
              showToast(`Informe creado: ${res.reportNumber || ""}`);
              await refreshPortalData();
            }
            return;
          }
          if (e.target.closest("#jp-rep-save-body")) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const body = root.querySelector("#jp-rep-body-inp")?.value ?? rec.body;
              const location = root.querySelector("#jp-rep-loc-inp")?.value.trim() ?? (rec.meta?.location || "");
              if (await persistReportPatch(rec, { body, meta: { location } })) {
                showToast("Informe guardado correctamente.");
                render();
              }
            }
            return;
          }
          if (e.target.closest("#jp-rep-add-note")) {
            const rec = getSelectedReportRecord();
            const txt = root.querySelector("#jp-rep-note-inp")?.value.trim() || "";
            if (rec && txt) {
              const now = new Date();
              const at = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
              const prev = Array.isArray(rec.meta?.notes) ? rec.meta.notes.slice() : [];
              prev.push({ at, text: txt, author: state.account?.displayName || "Agente" });
              if (await persistReportPatch(rec, { meta: { notes: prev } })) {
                state.repNoteDraft = "";
                render();
              }
            }
            return;
          }
          if (e.target.closest("#jp-rep-delete")) {
            const rec = getSelectedReportRecord();
            if (rec) {
              if (window.DPMdtReports?.canDelete && !window.DPMdtReports.canDelete(rec, state.account)) {
                showToast("Solo el autor o el Jefe del cuerpo pueden eliminar este informe.");
                return;
              }
              const res = await jpCall("jobPortalDeleteRecord", { id: Number(rec.id) });
              if (res && res.ok) {
                state.repSelectedId = null;
                showToast("Informe eliminado.");
                await refreshPortalData();
              } else {
                showToast(res?.message || "No se pudo eliminar el informe.");
              }
            }
            return;
          }
          if (
            e.target.closest("#jp-rep-modal-close") ||
            e.target.closest("#jp-rep-modal-close-2") ||
            e.target.id === "jp-rep-modal-backdrop"
          ) {
            state.repModal = null;
            render();
            return;
          }

          // ---- EVENTOS DE CITAS LSPD / BSDP ----
          const appTabBtn = e.target.closest("[data-jp-app-tab]");
          if (appTabBtn) {
            state.appTab = appTabBtn.dataset.jpAppTab === "internal" ? "internal" : "citizen";
            render();
            return;
          }
          const appFilterBtn = e.target.closest("[data-jp-app-filter]");
          if (appFilterBtn) {
            state.appStatusFilter = appFilterBtn.dataset.jpAppFilter || "all";
            render();
            return;
          }
          const appReadBtn = e.target.closest("[data-jp-app-read]");
          if (appReadBtn) {
            state.appReadId = Number(appReadBtn.dataset.jpAppRead);
            render();
            return;
          }
          if (e.target.closest("#jp-app-read-close") || e.target.id === "jp-app-read-backdrop") {
            state.appReadId = null;
            render();
            return;
          }
          const appPhoneBtn = e.target.closest("[data-jp-app-copy-phone]");
          if (appPhoneBtn) {
            const ph = appPhoneBtn.dataset.jpAppCopyPhone || "";
            if (ph && ph !== "Sin teléfono") {
              navigator.clipboard?.writeText(ph).catch(() => {});
              if (typeof window.dpCopyToClipboard === "function") window.dpCopyToClipboard(ph);
              showToast(`Teléfono copiado: ${ph}`);
            }
            return;
          }
          const appStatusBtn = e.target.closest("[data-jp-app-set-status]");
          if (appStatusBtn) {
            const id = Number(appStatusBtn.dataset.jpAppId);
            const nextStatus = appStatusBtn.dataset.jpAppSetStatus || "atendida";
            const res = await jpCall("jobPortalUpdateAppointmentStatus", { id, status: nextStatus });
            if (res && res.ok) {
              const rec = state.records.find((r) => Number(r.id) === id);
              if (rec) {
                rec.status = res.status || nextStatus;
                if (res.meta) rec.meta = res.meta;
              }
              showToast(nextStatus === "atendida" ? "Cita marcada como atendida." : nextStatus === "cancelada" ? "Cita cancelada." : "Cita reabierta como pendiente.");
              render();
            }
            return;
          }
          const appDelBtn = e.target.closest("[data-jp-app-del]");
          if (appDelBtn) {
            const id = Number(appDelBtn.dataset.jpAppDel);
            await jpCall("jobPortalDeleteRecord", { id });
            if (Number(state.appReadId) === id) state.appReadId = null;
            showToast("Solicitud eliminada.");
            await refreshPortalData();
            return;
          }
          if (e.target.closest("#jp-app-open-create")) {
            const corp = state.account?.dept?.shortName || "LSPD";
            const isInt = state.appTab === "internal";
            state.appCreateModal = {
              scope: isInt ? "internal" : "citizen",
              targetName: "",
              targetCid: "",
              phone: "",
              modality: isInt ? "Presencial · Despacho Jefatura" : "Presencial",
              dept: isInt ? "Ascenso · Jefatura" : `Administrativo · ${corp}`,
              dateIso: "",
              timeStr: "",
              body: "",
            };
            render();
            return;
          }
          if (
            e.target.closest("#jp-app-create-close") ||
            e.target.closest("#jp-app-create-close-2") ||
            e.target.id === "jp-app-create-backdrop"
          ) {
            state.appCreateModal = null;
            render();
            return;
          }
          if (e.target.closest("#jp-app-create-save") && state.appCreateModal) {
            const targetName = root.querySelector("#jp-app-new-name")?.value.trim() || "";
            const targetCid = root.querySelector("#jp-app-new-cid")?.value.trim() || "";
            const phone = root.querySelector("#jp-app-new-phone")?.value.trim() || "";
            const dateIso = root.querySelector("#jp-app-new-date")?.value.trim() || "";
            const timeStr = root.querySelector("#jp-app-new-time")?.value.trim() || "";
            const body = root.querySelector("#jp-app-new-body")?.value.trim() || "";
            if (!targetName || !body) {
              showToast("Completa el nombre y el motivo de la solicitud.");
              return;
            }
            let appointmentStr = "";
            if (dateIso) {
              const parts = dateIso.split("-");
              appointmentStr = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}${timeStr ? ` ${timeStr}` : ""}` : dateIso;
            }
            const res = await jpCall("jobPortalSaveAppointment", {
              portal: portalKey,
              jobName: state.account?.jobName || "police",
              scope: state.appCreateModal.scope,
              targetName,
              targetCid,
              phone,
              modality: state.appCreateModal.modality,
              dept: state.appCreateModal.dept,
              appointmentStr,
              body,
            });
            if (res && res.ok) {
              state.appCreateModal = null;
              showToast("Cita registrada correctamente.");
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo registrar la cita.");
            }
            return;
          }

          // ---- EVENTOS DE BRIEFINGS ----
          const brSelBtn = e.target.closest("[data-jp-br-select]");
          if (brSelBtn) {
            state.brSelectedId = Number(brSelBtn.dataset.jpBrSelect);
            state.brLiveCanvasUrl = "";
            state.brBoardBg = "";
            render();
            return;
          }
          const brTabBtn = e.target.closest("[data-jp-br-tab]");
          if (brTabBtn) {
            state.brTab = brTabBtn.dataset.jpBrTab || "notes";
            render();
            return;
          }
          const brFilterBtn = e.target.closest("[data-jp-br-filter]");
          if (brFilterBtn) {
            state.brStatusFilter = brFilterBtn.dataset.jpBrFilter || "all";
            render();
            return;
          }
          if (e.target.closest("#jp-br-open-create")) {
            const now = new Date();
            const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
            const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
            state.brCreateModal = {
              title: "",
              dateIso: iso,
              timeStr: hm,
              shiftType: "Turno Noche",
              status: "en_curso",
            };
            render();
            return;
          }
          if (
            e.target.closest("#jp-br-modal-close") ||
            e.target.closest("#jp-br-modal-close-2") ||
            e.target.id === "jp-br-modal-backdrop"
          ) {
            state.brCreateModal = null;
            render();
            return;
          }
          if (e.target.closest("#jp-br-create-confirm") && state.brCreateModal) {
            const title = root.querySelector("#jp-br-new-title")?.value.trim() || "";
            const dateIso = root.querySelector("#jp-br-new-date")?.value.trim() || state.brCreateModal.dateIso;
            const timeStr = root.querySelector("#jp-br-new-time")?.value.trim() || state.brCreateModal.timeStr;
            if (!title) {
              showToast("Escribe un título para el briefing.");
              return;
            }
            const res = await jpCall("jobPortalSaveBriefing", {
              portal: portalKey,
              jobName: state.account?.jobName || "police",
              title,
              body: "",
              status: state.brCreateModal.status || "en_curso",
              meta: {
                dateIso,
                timeStr,
                shiftType: state.brCreateModal.shiftType || "Turno General",
                hostName: state.account?.displayName || "Mando",
                hostRank: state.account?.gradeName || "",
                notes: [],
                units: [],
                media: [],
                boardBg: "grid",
                boardDataUrl: "",
              },
            });
            if (res && res.ok) {
              state.brCreateModal = null;
              state.brSelectedId = Number(res.id) || null;
              state.brTab = "notes";
              state.brLiveCanvasUrl = "";
              showToast("Briefing creado. Ya puedes tomar apuntes en vivo.");
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo crear el briefing.");
            }
            return;
          }
          if (e.target.closest("#jp-br-add-note")) {
            const rec = getSelectedBriefingRecord();
            const txt = root.querySelector("#jp-br-quick-note-inp")?.value.trim() || "";
            if (!rec || !txt) return;
            const now = new Date();
            const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
            const prevNotes = Array.isArray(rec.meta?.notes) ? rec.meta.notes.slice() : [];
            prevNotes.push({
              id: `n_${Date.now()}`,
              time: hm,
              tag: state.brNoteTag || "Consigna",
              text: txt,
              author: state.account?.displayName || "Encargado",
            });
            const ok = await persistBriefingPatch(rec, { meta: { notes: prevNotes } });
            if (ok) {
              state.brQuickNoteDraft = "";
              render();
            }
            return;
          }
          const brDelNoteBtn = e.target.closest("[data-jp-br-del-note]");
          if (brDelNoteBtn) {
            const rec = getSelectedBriefingRecord();
            const idx = Number(brDelNoteBtn.dataset.jpBrDelNote);
            if (!rec) return;
            const prevNotes = Array.isArray(rec.meta?.notes) ? rec.meta.notes.slice() : [];
            prevNotes.splice(idx, 1);
            if (await persistBriefingPatch(rec, { meta: { notes: prevNotes } })) render();
            return;
          }
          const brFmtBtn = e.target.closest("[data-jp-br-fmt]");
          if (brFmtBtn) {
            const ed = root.querySelector("#jp-br-editor");
            if (ed) {
              ed.focus();
              const [cmd, arg] = String(brFmtBtn.dataset.jpBrFmt || "").split(":");
              try {
                document.execCommand(cmd, false, arg || null);
              } catch {}
            }
            return;
          }
          if (e.target.closest("#jp-br-save-body")) {
            const rec = getSelectedBriefingRecord();
            const ed = root.querySelector("#jp-br-editor");
            if (!rec || !ed) return;
            const html = window.DPMdtAnnouncements
              ? window.DPMdtAnnouncements.sanitizeRichHtml(ed.innerHTML)
              : ed.innerHTML;
            if (await persistBriefingPatch(rec, { body: html })) {
              showToast("Acta del briefing guardada.");
              render();
            }
            return;
          }
          if (e.target.closest("#jp-br-add-unit")) {
            const rec = getSelectedBriefingRecord();
            const txt = root.querySelector("#jp-br-unit-inp")?.value.trim() || "";
            if (!rec || !txt) return;
            const prev = Array.isArray(rec.meta?.units) ? rec.meta.units.slice() : [];
            prev.push(txt);
            if (await persistBriefingPatch(rec, { meta: { units: prev } })) {
              state.brUnitDraft = "";
              render();
            }
            return;
          }
          const brDelUnitBtn = e.target.closest("[data-jp-br-del-unit]");
          if (brDelUnitBtn) {
            const rec = getSelectedBriefingRecord();
            const idx = Number(brDelUnitBtn.dataset.jpBrDelUnit);
            if (!rec) return;
            const prev = Array.isArray(rec.meta?.units) ? rec.meta.units.slice() : [];
            prev.splice(idx, 1);
            if (await persistBriefingPatch(rec, { meta: { units: prev } })) render();
            return;
          }
          const brColorBtn = e.target.closest("[data-jp-br-color]");
          if (brColorBtn) {
            state.brBrushColor = brColorBtn.dataset.jpBrColor || "#ffffff";
            render();
            return;
          }
          const brSizeBtn = e.target.closest("[data-jp-br-size]");
          if (brSizeBtn) {
            state.brBrushSize = Number(brSizeBtn.dataset.jpBrSize || 4);
            render();
            return;
          }
          const brBgBtn = e.target.closest("[data-jp-br-bg]");
          if (brBgBtn) {
            state.brBoardBg = brBgBtn.dataset.jpBrBg || "grid";
            render();
            return;
          }
          if (e.target.closest("#jp-br-board-clear")) {
            const canvas = root.querySelector("#jp-br-canvas");
            if (canvas) {
              const ctx = canvas.getContext("2d");
              ctx?.clearRect(0, 0, canvas.width, canvas.height);
            }
            state.brLiveCanvasUrl = "";
            const rec = getSelectedBriefingRecord();
            if (rec) {
              await persistBriefingPatch(rec, { meta: { boardDataUrl: "", boardBg: state.brBoardBg || rec.meta?.boardBg || "grid" } });
              showToast("Pizarra limpiada.");
              render();
            }
            return;
          }
          if (e.target.closest("#jp-br-board-save")) {
            const rec = getSelectedBriefingRecord();
            const canvas = root.querySelector("#jp-br-canvas");
            if (!rec || !canvas) return;
            const dataUrl = canvas.toDataURL("image/png");
            state.brLiveCanvasUrl = dataUrl;
            const bg = state.brBoardBg || rec.meta?.boardBg || "grid";
            if (await persistBriefingPatch(rec, { meta: { boardDataUrl: dataUrl, boardBg: bg } })) {
              showToast("Pizarra guardada en el briefing.");
              render();
            }
            return;
          }
          const addBriefingMediaItem = async (url) => {
            const rec = getSelectedBriefingRecord();
            if (!rec || !url) return;
            const caption = root.querySelector("#jp-br-media-caption")?.value.trim() || state.brMediaCaption || "";
            const kind = window.DPMdtBriefings?.detectMediaKind?.(url) || "image";
            const now = new Date();
            const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
            const prev = Array.isArray(rec.meta?.media) ? rec.meta.media.slice() : [];
            prev.unshift({
              url,
              kind,
              caption,
              addedBy: state.account?.displayName || "Encargado",
              addedAt: hm,
            });
            if (await persistBriefingPatch(rec, { meta: { media: prev } })) {
              state.brMediaCaption = "";
              showToast("Archivo adjuntado al briefing.");
              render();
            }
          };
          if (e.target.closest("#jp-br-pick-gal")) {
            window.DPPhoneOpenGalleryPicker?.((url) => addBriefingMediaItem(url), {
              title: "Adjuntar al Briefing · Mi Galería",
            });
            return;
          }
          if (e.target.closest("#jp-br-pick-cam")) {
            window.DPPhoneOpenCameraForCallback?.((res) => {
              if (res?.url) addBriefingMediaItem(res.url);
            });
            return;
          }
          if (e.target.closest("#jp-br-pick-url")) {
            window.DPPhoneOpenUrlPrompt?.((url) => addBriefingMediaItem(url), {
              title: "Adjuntar URL de imagen, vídeo o YouTube",
              placeholder: "https://youtube.com/watch?v=... o enlace directo de foto/vídeo",
            });
            return;
          }
          const brDelMediaBtn = e.target.closest("[data-jp-br-del-media]");
          if (brDelMediaBtn) {
            const rec = getSelectedBriefingRecord();
            const idx = Number(brDelMediaBtn.dataset.jpBrDelMedia);
            if (!rec) return;
            const prev = Array.isArray(rec.meta?.media) ? rec.meta.media.slice() : [];
            prev.splice(idx, 1);
            if (await persistBriefingPatch(rec, { meta: { media: prev } })) render();
            return;
          }
          const brZoomEl = e.target.closest("[data-jp-br-zoom]");
          if (brZoomEl) {
            state.brZoomImg = brZoomEl.dataset.jpBrZoom || "";
            render();
            return;
          }
          if (e.target.closest("#jp-br-zoom-close") || e.target.id === "jp-br-zoom-backdrop") {
            state.brZoomImg = "";
            render();
            return;
          }
          if (e.target.closest("#jp-br-toggle-status")) {
            const rec = getSelectedBriefingRecord();
            if (!rec) return;
            const nextStatus = rec.status === "en_curso" ? "finalizado" : "en_curso";
            if (await persistBriefingPatch(rec, { status: nextStatus })) {
              showToast(nextStatus === "finalizado" ? "Briefing marcado como finalizado." : "Briefing reabierto en curso.");
              render();
            }
            return;
          }
          if (e.target.closest("#jp-br-delete")) {
            const rec = getSelectedBriefingRecord();
            if (!rec) return;
            const res = await jpCall("jobPortalDeleteBriefing", { portal: portalKey, id: Number(rec.id) });
            if (res && res.ok) {
              state.brSelectedId = null;
              state.brLiveCanvasUrl = "";
              showToast("Briefing eliminado.");
              await refreshPortalData();
            } else {
              showToast(res?.message || "No tienes permiso para eliminar briefings.");
            }
            return;
          }

          if (e.target.closest("#jp-ann-open-create")) {
            const tags = window.DPMdtAnnouncements?.getDeptTagsForAccount?.(state.account) || ["LSPD · COMUNICADO"];
            state.annCreateModal = {
              title: "",
              deptTag: tags[0],
              layout: "grid",
              pinned: false,
              bodyHtml: "",
              tagsText: "",
            };
            render();
            return;
          }
          if (
            e.target.closest("#jp-ann-modal-close") ||
            e.target.id === "jp-ann-modal-backdrop"
          ) {
            state.annCreateModal = null;
            render();
            return;
          }
          if (e.target.closest("#jp-ann-pin-toggle") && state.annCreateModal) {
            const ed = root.querySelector("#jp-ann-editor");
            if (ed) state.annCreateModal.bodyHtml = ed.innerHTML;
            state.annCreateModal.title = root.querySelector("#jp-ann-title-inp")?.value || "";
            state.annCreateModal.tagsText = root.querySelector("#jp-ann-tags-inp")?.value || "";
            state.annCreateModal.pinned = !state.annCreateModal.pinned;
            render();
            return;
          }
          const annFmtBtn = e.target.closest("[data-jp-ann-fmt]");
          if (annFmtBtn) {
            const ed = root.querySelector("#jp-ann-editor");
            if (ed) {
              ed.focus();
              const spec = annFmtBtn.dataset.jpAnnFmt || "";
              const [cmd, arg] = spec.split(":");
              if (cmd === "createLink") {
                if (typeof window.DPPhoneOpenUrlPrompt === "function") {
                  window.DPPhoneOpenUrlPrompt((url) => {
                    if (!url) return;
                    ed.focus();
                    try {
                      document.execCommand("createLink", false, url);
                    } catch {}
                    if (state.annCreateModal) state.annCreateModal.bodyHtml = ed.innerHTML;
                  }, { title: "Insertar enlace en comunicado" });
                }
                return;
              }
              try {
                document.execCommand(cmd, false, arg || null);
              } catch {}
              if (state.annCreateModal) state.annCreateModal.bodyHtml = ed.innerHTML;
            }
            return;
          }
          if (e.target.closest("#jp-ann-publish-btn") && state.annCreateModal) {
            const title = root.querySelector("#jp-ann-title-inp")?.value.trim() || "";
            const ed = root.querySelector("#jp-ann-editor");
            const rawHtml = ed ? ed.innerHTML : state.annCreateModal.bodyHtml || "";
            const body = window.DPMdtAnnouncements
              ? window.DPMdtAnnouncements.sanitizeRichHtml(rawHtml)
              : rawHtml;
            const tagsText = root.querySelector("#jp-ann-tags-inp")?.value || "";
            const tags = tagsText
              .split(",")
              .map((t) => t.trim().toUpperCase())
              .filter(Boolean)
              .slice(0, 6);
            if (!title || !body.replace(/<[^>]+>/g, "").trim()) {
              showToast("Completa el título y el contenido del anuncio.");
              return;
            }
            const res = await jpCall("jobPortalSaveAnnouncement", {
              portal: portalKey,
              jobName: state.account?.jobName || "police",
              title,
              body,
              deptTag: state.annCreateModal.deptTag || "LSPD · COMUNICADO",
              layout: state.annCreateModal.layout || "grid",
              pinned: Boolean(state.annCreateModal.pinned),
              tags,
            });
            if (res && res.ok) {
              state.annCreateModal = null;
              showToast("Comunicado publicado en el tablón.");
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo publicar el anuncio.");
            }
            return;
          }
          const annExpBtn = e.target.closest("[data-jp-ann-expand]");
          if (annExpBtn) {
            const id = annExpBtn.dataset.jpAnnExpand;
            state.annExpanded = state.annExpanded || {};
            state.annExpanded[id] = !state.annExpanded[id];
            render();
            return;
          }
          const annReadBtn = e.target.closest("[data-jp-ann-toggle-read]");
          if (annReadBtn) {
            const id = Number(annReadBtn.dataset.jpAnnToggleRead);
            const res = await jpCall("jobPortalToggleAnnouncementRead", { id });
            if (res && res.ok) {
              const rec = state.records.find((r) => Number(r.id) === id);
              if (rec) {
                rec.meta = rec.meta && typeof rec.meta === "object" ? rec.meta : {};
                rec.meta.readBy = Array.isArray(res.readBy) ? res.readBy : [];
              }
              showToast(res.isRead ? "Comunicado marcado como visto." : "Comunicado marcado como no visto.");
              render();
            }
            return;
          }
          const annPinBtn = e.target.closest("[data-jp-ann-pin]");
          if (annPinBtn) {
            const id = Number(annPinBtn.dataset.jpAnnPin);
            const res = await jpCall("jobPortalTogglePinAnnouncement", { id });
            if (res && res.ok) {
              showToast(res.pinned ? "Anuncio fijado arriba del todo." : "Anuncio desfijado.");
              await refreshPortalData();
            }
            return;
          }
          const annDelBtn = e.target.closest("[data-jp-ann-del]");
          if (annDelBtn) {
            const id = Number(annDelBtn.dataset.jpAnnDel);
            await jpCall("jobPortalDeleteRecord", { id });
            showToast("Anuncio eliminado.");
            await refreshPortalData();
            return;
          }

          const licModeBtn = e.target.closest("[data-jp-lic-mode]");
          if (licModeBtn) {
            state.licMode = licModeBtn.dataset.jpLicMode === "internal" ? "internal" : "citizen";
            render();
            return;
          }
          const licDefBtn = e.target.closest("[data-jp-lic-select-def]");
          if (licDefBtn) {
            const k = licDefBtn.dataset.jpLicSelectDef;
            if (k) loadLicenseHolders(k);
            return;
          }
          const licPickAgent = e.target.closest("[data-jp-lic-select-agent]");
          if (licPickAgent) {
            state.licSelectedAgentCid = licPickAgent.dataset.jpLicSelectAgent || "";
            render();
            return;
          }
          if (e.target.closest("#jp-lic-open-create")) {
            state.licCreateModal = {
              name: "",
              code: "",
              category: "locales",
              hasPoints: false,
              fee: 1500,
              defaultDays: 90,
              obtainLocation: "Ayuntamiento / Comisaría",
              fineRef: "Art. 8.5 · Actividad sin licencia",
              desc: "",
              permsText: "",
            };
            render();
            return;
          }
          if (
            e.target.closest("#jp-lic-create-close") ||
            e.target.closest("#jp-lic-create-close-2") ||
            e.target.id === "jp-lic-create-backdrop"
          ) {
            state.licCreateModal = null;
            render();
            return;
          }
          if (e.target.closest("#jp-lic-create-save") && state.licCreateModal) {
            const name = root.querySelector("#jp-lic-new-name")?.value.trim() || "";
            if (!name) {
              showToast("Escribe el nombre de la licencia.");
              return;
            }
            const code = root.querySelector("#jp-lic-new-code")?.value.trim() || "";
            const fee = Number(root.querySelector("#jp-lic-new-fee")?.value || 0);
            const defaultDays = Number(root.querySelector("#jp-lic-new-days")?.value || 0);
            const obtainLocation = root.querySelector("#jp-lic-new-loc")?.value.trim() || "";
            const fineRef = root.querySelector("#jp-lic-new-fine")?.value.trim() || "";
            const desc = root.querySelector("#jp-lic-new-desc")?.value.trim() || "";
            const permsRaw = root.querySelector("#jp-lic-new-perms")?.value || "";
            const permissions = permsRaw
              .split(/\r?\n/)
              .map((x) => x.trim())
              .filter(Boolean);

            const res = await jpCall("jobPortalCreateLicenseDef", {
              name,
              code,
              category: state.licCreateModal.category || "servicios",
              hasPoints: Boolean(state.licCreateModal.hasPoints),
              fee,
              defaultDays,
              obtainLocation,
              fineRef,
              desc,
              permissions,
            });
            if (res && res.ok) {
              if (Array.isArray(res.customDefinitions)) {
                window.DPMdtLicensesCatalog?.setCustomDefinitions(res.customDefinitions);
              }
              state.licCreateModal = null;
              showToast(`Licencia creada: ${name}`);
              if (res.key) loadLicenseHolders(res.key);
              else render();
            } else {
              showToast(res?.message || "No se pudo crear la licencia.");
            }
            return;
          }
          const openGrantBtn = e.target.closest("#jp-lic-open-grant");
          if (openGrantBtn) {
            const k = openGrantBtn.dataset.jpLicKey || state.licSelectedKey;
            const item = window.DPMdtLicensesCatalog?.getByKey(k);
            if (item) {
              state.licGrantModal = {
                licenseKey: item.key,
                selectedCid: "",
                selectedName: "",
                expiresAt: addDaysIso(item.defaultDays || 0),
                points: item.hasPoints ? 12 : null,
                notes: "",
              };
              searchGrantCitizens("");
            }
            return;
          }
          const renewBtn = e.target.closest("[data-jp-lic-renew-cid]");
          if (renewBtn && state.licSelectedKey) {
            const item = window.DPMdtLicensesCatalog?.getByKey(state.licSelectedKey);
            if (item) {
              state.licGrantModal = {
                licenseKey: item.key,
                selectedCid: renewBtn.dataset.jpLicRenewCid || "",
                selectedName: renewBtn.dataset.jpLicName || "",
                expiresAt: addDaysIso(item.defaultDays || 0),
                points: item.hasPoints ? 12 : null,
                notes: "",
              };
              render();
            }
            return;
          }
          if (e.target.closest("#jp-lic-grant-search-go")) {
            const q = root.querySelector("#jp-lic-grant-search")?.value.trim() || "";
            searchGrantCitizens(q);
            return;
          }
          const pickGrantBtn = e.target.closest("[data-jp-lic-grant-pick]");
          if (pickGrantBtn && state.licGrantModal) {
            state.licGrantModal.selectedCid = pickGrantBtn.dataset.jpLicGrantPick || "";
            state.licGrantModal.selectedName = pickGrantBtn.dataset.jpLicGrantName || "";
            render();
            return;
          }
          if (e.target.closest("#jp-lic-grant-change-person") && state.licGrantModal) {
            state.licGrantModal.selectedCid = "";
            state.licGrantModal.selectedName = "";
            searchGrantCitizens(state.licGrantQuery || "");
            return;
          }
          const licPresetBtn = e.target.closest("[data-jp-lic-preset]");
          if (licPresetBtn && state.licGrantModal) {
            const days = Number(licPresetBtn.dataset.jpLicPreset || 0);
            state.licGrantModal.expiresAt = addDaysIso(days);
            const inp = root.querySelector("#jp-lic-grant-exp");
            if (inp) inp.value = state.licGrantModal.expiresAt;
            render();
            return;
          }
          if (
            e.target.closest("#jp-lic-grant-close") ||
            e.target.closest("#jp-lic-grant-close-2") ||
            e.target.id === "jp-lic-grant-backdrop"
          ) {
            state.licGrantModal = null;
            render();
            return;
          }
          if (e.target.closest("#jp-lic-grant-confirm") && state.licGrantModal) {
            const gm = state.licGrantModal;
            const item = window.DPMdtLicensesCatalog?.getByKey(gm.licenseKey);
            const expVal = root.querySelector("#jp-lic-grant-exp")?.value.trim() || gm.expiresAt || "";
            const notesVal = root.querySelector("#jp-lic-grant-notes")?.value.trim() || "";
            const ptsEl = root.querySelector("#jp-lic-grant-pts");
            const ptsVal = item?.hasPoints ? Math.max(0, Math.min(12, Number(ptsEl ? ptsEl.value : gm.points ?? 12))) : null;
            const res = await jpCall("jobPortalSetCitizenLicense", {
              portal: portalKey,
              citizenid: gm.selectedCid,
              licenseKey: gm.licenseKey,
              licenseLabel: item?.name || gm.licenseKey,
              category: item?.category || "general",
              action: "grant",
              hasPoints: Boolean(item?.hasPoints),
              points: ptsVal,
              expiresAt: expVal,
              notes: notesVal,
            });
            if (res && res.ok) {
              state.licGrantModal = null;
              showToast(`Licencia concedida a ${gm.selectedName || gm.selectedCid}`);
              loadLicenseHolders(gm.licenseKey);
            } else {
              showToast(res?.message || "No se pudo otorgar la licencia.");
            }
            return;
          }
          const ptsDeltaBtn = e.target.closest("[data-jp-lic-pts-delta], [data-jp-lic-pts-set]");
          if (ptsDeltaBtn && state.licSelectedKey) {
            const cid = ptsDeltaBtn.dataset.jpLicCid || "";
            const item = window.DPMdtLicensesCatalog?.getByKey(state.licSelectedKey);
            let nextPts = 12;
            if (ptsDeltaBtn.dataset.jpLicPtsSet !== undefined) {
              nextPts = Number(ptsDeltaBtn.dataset.jpLicPtsSet);
            } else {
              const cur = Number(ptsDeltaBtn.dataset.jpLicCur ?? 12);
              const delta = Number(ptsDeltaBtn.dataset.jpLicPtsDelta || 0);
              nextPts = Math.max(0, Math.min(12, cur + delta));
            }
            const res = await jpCall("jobPortalSetCitizenLicense", {
              portal: portalKey,
              citizenid: cid,
              licenseKey: state.licSelectedKey,
              licenseLabel: item?.name || state.licSelectedKey,
              category: item?.category || "vehiculos",
              action: "points",
              hasPoints: true,
              points: nextPts,
              notes: "",
            });
            if (res && res.ok) {
              showToast(`Puntos actualizados a ${nextPts}/12`);
              loadLicenseHolders(state.licSelectedKey);
            }
            return;
          }
          const revokeHolderBtn = e.target.closest("[data-jp-lic-revoke-cid]");
          if (revokeHolderBtn && state.licSelectedKey) {
            const cid = revokeHolderBtn.dataset.jpLicRevokeCid || "";
            const name = revokeHolderBtn.dataset.jpLicName || cid;
            const item = window.DPMdtLicensesCatalog?.getByKey(state.licSelectedKey);
            const res = await jpCall("jobPortalSetCitizenLicense", {
              portal: portalKey,
              citizenid: cid,
              licenseKey: state.licSelectedKey,
              licenseLabel: item?.name || state.licSelectedKey,
              category: item?.category || "general",
              action: "revoke",
              notes: "Revocada desde terminal MDT",
            });
            if (res && res.ok) {
              showToast(`Licencia retirada a ${name}`);
              loadLicenseHolders(state.licSelectedKey);
            }
            return;
          }
          const licIntBtn = e.target.closest("[data-jp-lic-toggle-int]");
          if (licIntBtn) {
            const licName = licIntBtn.dataset.jpLicToggleInt || "";
            const targetCid = licIntBtn.dataset.jpLicIntCid || "";
            const enabled = licIntBtn.dataset.jpLicIntNext === "1";
            const res = await jpCall("jobPortalToggleInternalLicense", {
              portal: portalKey,
              jobName: state.account?.jobName || "police",
              citizenid: targetCid,
              licenseName: licName,
              enabled,
            });
            if (res && res.ok) {
              const stRow = state.staff.find((s) => s.citizenid === targetCid);
              if (stRow) stRow.internalLicenses = res.internalLicenses || [];
              if (state.account && state.account.citizenid === targetCid) {
                state.account.internalLicenses = res.internalLicenses || [];
              }
              showToast(enabled ? `Habilitación concedida: ${licName}` : `Habilitación retirada: ${licName}`);
              render();
            } else {
              showToast(res?.message || "No se pudo actualizar la habilitación.");
            }
            return;
          }

          const navBtn = e.target.closest("[data-jp-nav]");
          if (navBtn) {
            const nextView = navBtn.dataset.jpNav;
            state.activeView = nextView;
            state.createOpen = false;
            state.searchFilter = "";
            state.authError = "";
            state.authSuccess = "";
            render();
            const meta = getCategoriesMap()[nextView];
            if (meta?.kind === "citizens" && !state.citizensLoaded) loadCitizens("");
            if (meta?.kind === "licenses_hub" && !state.licCatalogLoaded) loadLicenseCatalog();
            if (meta?.kind === "vehicles" && !state.vehiclesLoaded) loadVehicles("");
            return;
          }

          const grpBtn = e.target.closest("[data-jp-toggle-group]");
          if (grpBtn) {
            const gid = grpBtn.dataset.jpToggleGroup;
            state.collapsedGroups[gid] = !state.collapsedGroups[gid];
            render();
            return;
          }

          if (e.target.closest("#jp-toggle-create")) {
            state.createOpen = !state.createOpen;
            render();
            return;
          }

          if (e.target.closest("#jp-toggle-duty-btn")) {
            const res = await jpCall("jobPortalToggleDuty", { portal: portalKey });
            if (res?.ok && state.account) {
              state.account.onDuty = Boolean(res.onDuty);
              state.dutyStartedAt = Number(res.dutyStartedAt) || 0;
              if (Number(res.serverNow) > 0) {
                state.serverClockOffsetSec = Number(res.serverNow) - Math.floor(Date.now() / 1000);
              }
              syncDutyTimerLoop();
              if (!state.account.onDuty && Number(res.savedSeconds) > 0 && typeof showNotification === "function") {
                showNotification({
                  appName: state.account.dept?.shortName || config.portalLabel,
                  icon: "clock",
                  title: "Turno guardado",
                  message: `Servicio registrado: ${formatDurationHMS(res.savedSeconds)}.`,
                });
              }
              await refreshPortalData();
            }
            return;
          }

          if (e.target.closest("#jp-logout-btn") || e.target.closest("#jp-logout-btn-opt")) {
            await jpCall("jobPortalLogout", { portal: portalKey, imei: currentImei() });
            state.authenticated = false;
            state.account = null;
            state.activeView = "home";
            await bootstrap();
            return;
          }

          const openRepBtn = e.target.closest("[data-jp-open-report-cid]");
          if (openRepBtn) {
            const tCid = openRepBtn.dataset.jpOpenReportCid || "";
            const tName = openRepBtn.dataset.jpOpenReportName || "";
            state.activeView = "reports";
            state.createOpen = true;
            render();
            const nInp = root.querySelector("#jp-rec-target-name");
            const cInp = root.querySelector("#jp-rec-target-cid");
            if (nInp) nInp.value = tName;
            if (cInp) cInp.value = tCid;
            return;
          }

          const editStaffBtn = e.target.closest("[data-jp-edit-staff]");
          if (editStaffBtn) {
            const cid = editStaffBtn.dataset.jpEditStaff;
            state.editingStaffCid = state.editingStaffCid === cid ? null : cid;
            render();
            return;
          }

          if (e.target.closest("#jp-cap-pick-gal")) {
            window.DPPhoneOpenGalleryPicker?.((url) => {
              if (!url) return;
              state.captureDraftUrl = url;
              const inp = root.querySelector("#jp-capture-url");
              if (inp) inp.value = url;
            });
            return;
          }

          if (e.target.closest("#jp-cap-pick-cam")) {
            window.DPPhoneOpenCameraForCallback?.((res) => {
              if (!res?.url) return;
              state.captureDraftUrl = res.url;
              const inp = root.querySelector("#jp-capture-url");
              if (inp) inp.value = res.url;
            });
            return;
          }

          const gpsBtn = e.target.closest("[data-jp-gps-x]");
          if (gpsBtn) {
            await jpCall("jobPortalSetGps", {
              x: Number(gpsBtn.dataset.jpGpsX),
              y: Number(gpsBtn.dataset.jpGpsY),
            });
            if (typeof showNotification === "function") {
              showNotification({
                appName: state.account?.dept?.shortName || config.portalLabel,
                icon: "map-pin",
                title: "Ruta marcada en GPS",
                message: "Coordenadas fijadas en el navegador del vehículo.",
              });
            }
            return;
          }

          const stBtn = e.target.closest("[data-jp-status-rec]");
          if (stBtn) {
            await jpCall("jobPortalUpdateRecord", {
              id: Number(stBtn.dataset.jpStatusRec),
              status: stBtn.dataset.jpStatusVal,
            });
            await refreshPortalData();
            return;
          }

          const delBtn = e.target.closest("[data-jp-del-rec]");
          if (delBtn) {
            await jpCall("jobPortalDeleteRecord", {
              id: Number(delBtn.dataset.jpDelRec),
            });
            await refreshPortalData();
            return;
          }

          const tmapTool = e.target.closest("[data-jp-tmap-tool]");
          if (tmapTool) {
            state.tmapTool = tmapTool.dataset.jpTmapTool || "draw";
            render();
            return;
          }
          const tmapCol = e.target.closest("[data-jp-tmap-color]");
          if (tmapCol) {
            state.tmapColor = tmapCol.dataset.jpTmapColor || "#ffffff";
            render();
            return;
          }
          if (e.target.closest("#jp-tmap-undo")) {
            if (state.tmapStrokes.length) state.tmapStrokes.pop();
            else if (state.tmapMarkers.length) state.tmapMarkers.pop();
            render();
            return;
          }
          if (e.target.closest("#jp-tmap-clear")) {
            state.tmapStrokes = [];
            state.tmapMarkers = [];
            render();
            return;
          }
          const rmMk = e.target.closest("[data-jp-tmap-rm-marker]");
          if (rmMk) {
            state.tmapMarkers.splice(Number(rmMk.dataset.jpTmapRmMarker), 1);
            render();
            return;
          }
          const loadSch = e.target.closest("[data-jp-tmap-load]");
          if (loadSch) {
            const rec = state.records.find((r) => String(r.id) === String(loadSch.dataset.jpTmapLoad));
            if (rec?.meta) {
              state.tmapTitle = rec.title || "";
              state.tmapStrokes = Array.isArray(rec.meta.strokes) ? rec.meta.strokes : [];
              state.tmapMarkers = Array.isArray(rec.meta.markers) ? rec.meta.markers : [];
              render();
            }
            return;
          }

          // Gestión de Plantilla (Master-Detail)
          const selAgent = e.target.closest("[data-jp-sm-select]");
          if (selAgent) {
            const ag = state.staff.find((s) => s.citizenid === selAgent.dataset.jpSmSelect);
            if (ag) {
              initStaffDraftFor(ag);
              render();
            }
            return;
          }
          const primBtn = e.target.closest("[data-jp-sm-div-primary]");
          if (primBtn && state.staffDraftAssignments) {
            const code = primBtn.dataset.jpSmDivPrimary;
            if (!state.staffDraftAssignments[code]?.enabled) return;
            Object.keys(state.staffDraftAssignments).forEach((k) => {
              state.staffDraftAssignments[k].isPrimary = k === code;
            });
            render();
            return;
          }
          const licBtn = e.target.closest("[data-jp-sm-lic-toggle]");
          if (licBtn) {
            const l = licBtn.dataset.jpSmLicToggle;
            state.staffDraftLicenses = Array.isArray(state.staffDraftLicenses) ? state.staffDraftLicenses : [];
            if (state.staffDraftLicenses.includes(l)) {
              state.staffDraftLicenses = state.staffDraftLicenses.filter((x) => x !== l);
            } else {
              state.staffDraftLicenses.push(l);
            }
            render();
            return;
          }
          if (e.target.closest("#jp-sm-save-btn") && state.account && state.selectedStaffCid) {
            const target = state.staff.find((s) => s.citizenid === state.selectedStaffCid);
            if (!target) return;
            const list = Object.values(state.staffDraftAssignments || {});
            const primary = list.find((x) => x.isPrimary && x.enabled) || list.find((x) => x.enabled);
            const mainDiv = primary ? primary.name : "General";
            const reason = root.querySelector("#jp-sm-reason-input")?.value.trim() || state.staffReason || "";
            await jpCall("jobPortalUpdateStaffMeta", {
              portal: portalKey,
              jobName: state.account.jobName,
              targetCid: target.citizenid,
              targetName: target.name,
              authorName: state.account.displayName,
              division: mainDiv,
              internalLicenses: state.staffDraftLicenses || [],
              divisionsAssignments: list,
              reason,
            });
            state.staffReason = "";
            await refreshPortalData();
            const refreshed = state.staff.find((s) => s.citizenid === target.citizenid);
            if (refreshed) initStaffDraftFor(refreshed);
            render();
            if (typeof showNotification === "function") {
              showNotification({
                appName: state.account.dept?.shortName || config.portalLabel,
                icon: "check",
                title: "Asignaciones guardadas",
                message: `Perfil de ${target.name} actualizado y auditado.`,
              });
            }
            return;
          }
        });

        root.addEventListener("change", (e) => {
          const chk = e.target.closest?.("[data-jp-sm-div-check]");
          if (chk && state.staffDraftAssignments) {
            const code = chk.dataset.jpSmDivCheck;
            if (state.staffDraftAssignments[code]) {
              state.staffDraftAssignments[code].enabled = chk.checked;
              if (!chk.checked) state.staffDraftAssignments[code].isPrimary = false;
            }
            render();
            return;
          }
          const sel = e.target.closest?.("[data-jp-sm-div-role]");
          if (sel && state.staffDraftAssignments) {
            const code = sel.dataset.jpSmDivRole;
            if (state.staffDraftAssignments[code]) {
              state.staffDraftAssignments[code].role = sel.value;
              if (sel.value !== "Sin rol específico") {
                state.staffDraftAssignments[code].enabled = true;
              }
            }
            render();
          }
        });

        root.addEventListener("input", (e) => {
          const calLive = e.target.closest?.("[data-jp-cal-live]");
          if (calLive && state.account && state.calSelectedIso) {
            const noteId = Number(calLive.dataset.jpCalId);
            const card = calLive.closest("[data-jp-cal-note-id]");
            const titleVal = card?.querySelector('[data-jp-cal-live="title"]')?.value || "";
            const bodyVal = card?.querySelector('[data-jp-cal-live="body"]')?.value || "";

            // Actualizar estado local al instante (sin re-renderizar para no perder foco)
            const rec = state.records.find((r) => Number(r.id) === noteId);
            if (rec) {
              rec.title = titleVal;
              rec.body = bodyVal;
              // Actualizar preview de la celda del mes al instante
              const dayBtn = root.querySelector(`[data-jp-cal-day="${state.calSelectedIso}"]`);
              const firstPrev = dayBtn?.querySelector(".jp-cal-preview-line");
              if (firstPrev && Number(rec.id) === Number(state.records.find((x) => x.category === "calendar_day" && (x.meta?.dateIso || x.subtitle) === state.calSelectedIso)?.id)) {
                firstPrev.textContent = titleVal || "Sin título";
              }
            }

            // Emitir tecleo en tiempo real a otros compañeros del cuerpo
            jpCall("jobPortalCalendarTyping", {
              portal: portalKey,
              jobName: state.account.jobName,
              dateIso: state.calSelectedIso,
              noteId,
              title: titleVal,
              body: bodyVal,
              editorName: state.account.displayName,
              editorGrade: state.account.gradeName,
            }).catch(() => {});

            // Auto-guardar en SQL y sincronizar a los demás a los 280ms
            clearTimeout(state.calSaveTimers[noteId]);
            state.calSaveTimers[noteId] = setTimeout(async () => {
              const res = await jpCall("jobPortalCalendarUpsert", {
                portal: portalKey,
                jobName: state.account.jobName,
                dateIso: state.calSelectedIso,
                id: noteId,
                title: titleVal,
                body: bodyVal,
                authorName: state.account.displayName,
                authorGrade: state.account.gradeName,
              });
              if (res?.ok && res.record) {
                const idx = state.records.findIndex((r) => Number(r.id) === noteId);
                if (idx >= 0) state.records[idx] = res.record;
              }
            }, 280);
            return;
          }

          if (e.target.id === "jp-pc-search-inp") {
            state.pcSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-pc-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-bolo-search-inp") {
            state.boloSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-bolo-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-sm-search-input") {
            state.staffSearchQuery = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-sm-search-input");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-sm-reason-input") {
            state.staffReason = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-tmap-note-inp") {
            state.tmapNoteText = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-tmap-title") {
            state.tmapTitle = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-rep-search-inp") {
            state.repSearch = e.target.value || "";
            state.repPage = 1;
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-rep-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-rep-chg-q" && state.repModal) {
            state.repModal.query = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-rep-chg-q");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-rep-note-inp") {
            state.repNoteDraft = e.target.value || "";
            return;
          }
          if (state.repModal?.kind === "create") {
            if (e.target.id === "jp-rep-new-title") {
              state.repModal.title = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-loc") {
              state.repModal.location = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-body") {
              state.repModal.body = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-note") {
              state.repModal.initialNote = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-ev-code") {
              state.repModal.evCode = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-ev-locker") {
              state.repModal.evLocker = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-ev-label") {
              state.repModal.evLabel = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-ev-qty") {
              state.repModal.evQty = e.target.value || 1;
              return;
            }
            if (e.target.id === "jp-rep-new-ev-url") {
              state.repModal.evUrl = e.target.value || "";
              return;
            }
            if (e.target.id === "jp-rep-new-ag-q") {
              state.repModal.agQuery = e.target.value || "";
              const caret = e.target.selectionStart;
              render();
              const next = root.querySelector("#jp-rep-new-ag-q");
              if (next) {
                next.focus();
                if (typeof caret === "number") next.setSelectionRange(caret, caret);
              }
              return;
            }
            if (e.target.id === "jp-rep-new-chg-q") {
              state.repModal.chgQuery = e.target.value || "";
              const caret = e.target.selectionStart;
              render();
              const next = root.querySelector("#jp-rep-new-chg-q");
              if (next) {
                next.focus();
                if (typeof caret === "number") next.setSelectionRange(caret, caret);
              }
              return;
            }
          }
          if (e.target.id === "jp-app-search-inp") {
            state.appSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-app-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-app-new-name" && state.appCreateModal) {
            state.appCreateModal.targetName = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-app-new-cid" && state.appCreateModal) {
            state.appCreateModal.targetCid = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-app-new-phone" && state.appCreateModal) {
            state.appCreateModal.phone = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-app-new-time" && state.appCreateModal) {
            state.appCreateModal.timeStr = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-app-new-body" && state.appCreateModal) {
            state.appCreateModal.body = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-br-search-inp") {
            state.brSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-br-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-br-quick-note-inp") {
            state.brQuickNoteDraft = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-br-unit-inp") {
            state.brUnitDraft = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-br-media-caption") {
            state.brMediaCaption = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-br-new-title" && state.brCreateModal) {
            state.brCreateModal.title = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-br-new-time" && state.brCreateModal) {
            state.brCreateModal.timeStr = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-ann-search-inp") {
            state.annSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-ann-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-ann-title-inp" && state.annCreateModal) {
            state.annCreateModal.title = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-ann-tags-inp" && state.annCreateModal) {
            state.annCreateModal.tagsText = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-ref-search-inp") {
            state.refSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-ref-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-lic-grant-search") {
            state.licGrantQuery = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-lic-holder-search") {
            state.licHolderSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-lic-holder-search");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-lic-filter-input") {
            state.licFilterQuery = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-lic-filter-input");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-lic-int-search") {
            state.licInternalQuery = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-lic-int-search");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-lic-grant-notes" && state.licGrantModal) {
            state.licGrantModal.notes = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-lic-grant-exp" && state.licGrantModal) {
            state.licGrantModal.expiresAt = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-lic-grant-pts" && state.licGrantModal) {
            state.licGrantModal.points = Number(e.target.value || 0);
            return;
          }
          if (e.target.id === "jp-filter-input") {
            state.searchFilter = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const nextInp = root.querySelector("#jp-filter-input");
            if (nextInp) {
              nextInp.focus();
              if (typeof caret === "number") nextInp.setSelectionRange(caret, caret);
            }
          }
        });

        root.addEventListener("submit", async (e) => {
          const form = e.target;
          if (!form || form.tagName !== "FORM") return;
          e.preventDefault();

          if (form.id === "jp-taxi-request-form") {
            const destination = root.querySelector("#jp-taxi-dest")?.value.trim() || "";
            const note = root.querySelector("#jp-taxi-note")?.value.trim() || "";
            const res = await jpCall("jobPortalRequestTaxi", { destination, note });
            if (res?.ok) {
              state.authError = "";
              state.authSuccess = res.toast || "Solicitud enviada a los taxistas disponibles.";
            } else {
              state.authError = res?.message || "No se pudo solicitar el taxi.";
            }
            render();
            return;
          }

          if (form.id === "jp-login-form") {
            const badgeId = root.querySelector("#jp-login-badge")?.value.trim() || "";
            const password = root.querySelector("#jp-login-pass")?.value.trim() || "";
            const res = await jpCall("jobPortalLogin", {
              portal: portalKey,
              imei: currentImei(),
              badgeId,
              password,
            });
            if (!res || !res.ok) {
              state.authError = res?.message || "Credenciales incorrectas.";
              render();
              return;
            }
            if (res.needsSetup) {
              state.needsSetup = true;
              state.pendingLoginBadge = badgeId;
              state.pendingLoginPass = password;
              state.suggestedName = res.suggestedName || "";
              state.authError = "";
              render();
              return;
            }
            if (res.authenticated && res.data) {
              applyAuthenticatedData(res.data);
              render();
            }
            return;
          }

          if (form.id === "jp-setup-form") {
            const displayName = root.querySelector("#jp-setup-name")?.value.trim() || "";
            const newPassword = root.querySelector("#jp-setup-pass")?.value.trim() || "";
            const confirmPassword = root.querySelector("#jp-setup-confirm")?.value.trim() || "";
            if (newPassword !== confirmPassword) {
              state.authError = "Las contraseñas no coinciden. Revísalas.";
              render();
              return;
            }
            const res = await jpCall("jobPortalCompleteSetup", {
              portal: portalKey,
              imei: currentImei(),
              badgeId: state.pendingLoginBadge,
              currentPassword: state.pendingLoginPass,
              displayName,
              newPassword,
              confirmPassword,
            });
            if (!res || !res.ok) {
              state.authError = res?.message || "No se pudo completar la activación.";
              render();
              return;
            }
            if (res.authenticated && res.data) {
              applyAuthenticatedData(res.data);
              render();
            }
            return;
          }

          if (form.id === "jp-citizen-search-form") {
            await loadCitizens(root.querySelector("#jp-citizen-q")?.value.trim() || "");
            return;
          }

          if (form.id === "jp-vehicle-search-form") {
            await loadVehicles(root.querySelector("#jp-vehicle-q")?.value.trim() || "");
            return;
          }

          if (form.id === "jp-bolo-search-form") {
            state.boloSearch = root.querySelector("#jp-bolo-search-inp")?.value || "";
            render();
            return;
          }

          if (form.id === "jp-bolo-create-form" && state.account) {
            const fd = new FormData(form);
            const title = String(fd.get("title") || "").trim();
            const targetCid = String(fd.get("targetCid") || "").trim().toUpperCase();
            const subtitle = String(fd.get("subtitle") || "").trim();
            const body = String(fd.get("body") || "").trim();
            const photoUrl = String(fd.get("photoUrl") || "").trim();
            const dangerous = fd.get("dangerous") === "1";
            const res = await jpCall("jobPortalCreateRecord", {
              portal: portalKey,
              jobName: state.account.jobName,
              category: "alert",
              title,
              subtitle,
              body,
              status: "pendiente",
              targetCid,
              targetName: title,
              authorName: state.account.displayName,
              meta: { dangerous, photoUrl },
            });
            if (res?.ok) {
              state.createOpen = false;
              state.boloPhotoDraft = "";
              state.boloTab = "active";
              await refreshPortalData();
            }
            return;
          }

          if (form.id === "jp-sm-info-form" && state.account && state.selectedStaffCid) {
            const target = state.staff.find((s) => s.citizenid === state.selectedStaffCid);
            if (!target) return;
            const fd = new FormData(form);
            const res = await jpCall("jobPortalUpdateStaffInfo", {
              portal: portalKey,
              jobName: state.account.jobName,
              targetCid: target.citizenid,
              targetName: target.name,
              authorName: state.account.displayName,
              profStatus: String(fd.get("profStatus") || "Activo"),
              hireDate: String(fd.get("hireDate") || ""),
              workPhone: String(fd.get("workPhone") || "").trim(),
              reason: String(fd.get("reason") || "").trim(),
            });
            if (res?.ok) {
              await refreshPortalData();
              const refreshed = state.staff.find((s) => s.citizenid === target.citizenid);
              if (refreshed) initStaffDraftFor(refreshed);
              render();
              if (typeof showNotification === "function") {
                showNotification({ appName: state.account.dept?.shortName || config.portalLabel, icon: "check", title: "Información guardada", message: `Datos de ${target.name} actualizados.` });
              }
            }
            return;
          }

          if (form.id === "jp-sm-badge-form" && state.account && state.selectedStaffCid) {
            const target = state.staff.find((s) => s.citizenid === state.selectedStaffCid);
            if (!target) return;
            const fd = new FormData(form);
            const res = await jpCall("jobPortalUpdateStaffBadge", {
              portal: portalKey,
              jobName: state.account.jobName,
              targetCid: target.citizenid,
              targetName: target.name,
              authorName: state.account.displayName,
              badgeId: String(fd.get("badgeId") || "").trim(),
            });
            if (res?.ok) {
              await refreshPortalData();
              const refreshed = state.staff.find((s) => s.citizenid === target.citizenid);
              if (refreshed) initStaffDraftFor(refreshed);
              render();
              if (typeof showNotification === "function") {
                showNotification({ appName: state.account.dept?.shortName || config.portalLabel, icon: "shield", title: "Placa actualizada", message: `Nueva placa asignada a ${target.name}.` });
              }
            }
            return;
          }

          if (form.id === "jp-sm-report-form" && state.account && state.selectedStaffCid) {
            const target = state.staff.find((s) => s.citizenid === state.selectedStaffCid);
            if (!target) return;
            const fd = new FormData(form);
            const res = await jpCall("jobPortalCreateRecord", {
              portal: portalKey,
              jobName: state.account.jobName,
              category: "staff_report",
              title: String(fd.get("title") || "").trim(),
              subtitle: String(fd.get("subtitle") || "Evaluación").trim(),
              body: String(fd.get("body") || "").trim(),
              targetCid: target.citizenid,
              targetName: target.name,
              authorName: state.account.displayName,
            });
            if (res?.ok) {
              state.staffReportOpen = false;
              state.staffReportPage = 1;
              await refreshPortalData();
            }
            return;
          }

          if (form.id === "jp-tmap-save-form" && state.account) {
            const title = root.querySelector("#jp-tmap-title")?.value.trim() || "Esquema táctico";
            const res = await jpCall("jobPortalCreateRecord", {
              portal: portalKey,
              jobName: state.account.jobName,
              category: "tactical_scheme",
              title,
              subtitle: `${state.tmapMarkers.length} marcas · ${state.tmapStrokes.length} trazos`,
              body: "Esquema táctico interactivo guardado desde el mapa de Los Santos.",
              authorName: state.account.displayName,
              meta: {
                strokes: state.tmapStrokes.slice(0, 40),
                markers: state.tmapMarkers.slice(0, 30),
              },
            });
            if (res?.ok) {
              state.tmapTitle = "";
              await refreshPortalData();
            }
            return;
          }

          if (form.id === "jp-record-form" && state.account) {
            const cat = form.dataset.cat;
            const fd = new FormData(form);
            const mediaUrl = String(fd.get("mediaUrl") || "").trim();
            const jailMonths = Number(fd.get("jailMonths") || 0);
            const seizedItems = String(fd.get("seizedItems") || "").trim();
            const metaObj = {};
            if (mediaUrl) metaObj.mediaUrl = mediaUrl;
            if (jailMonths > 0) metaObj.jailMonths = jailMonths;
            if (seizedItems) metaObj.seizedItems = seizedItems;
            const res = await jpCall("jobPortalCreateRecord", {
              portal: portalKey,
              jobName: state.account.jobName,
              category: cat,
              title: String(fd.get("title") || "").trim(),
              subtitle: String(fd.get("subtitle") || "").trim(),
              body: String(fd.get("body") || "").trim(),
              targetCid: String(fd.get("targetCid") || "").trim(),
              targetName: String(fd.get("targetName") || "").trim(),
              amount: Number(fd.get("amount") || 0),
              authorName: state.account.displayName,
              meta: metaObj,
            });
            if (res?.ok) {
              state.createOpen = false;
              state.captureDraftUrl = "";
              await refreshPortalData();
            }
            return;
          }

          if (form.dataset.jpStaffForm && state.account) {
            const targetCid = form.dataset.jpStaffForm;
            const targetName = form.dataset.jpStaffName || "";
            const division = form.querySelector('[name="division"]')?.value || "General";
            const internalLicenses = Array.from(form.querySelectorAll('input[name="lic"]:checked')).map(
              (el) => el.value,
            );
            await jpCall("jobPortalUpdateStaffMeta", {
              portal: portalKey,
              jobName: state.account.jobName,
              targetCid,
              targetName,
              division,
              internalLicenses,
            });
            state.editingStaffCid = null;
            await refreshPortalData();
            return;
          }

          if (form.id === "jp-change-pass-form" && state.account) {
            const fd = new FormData(form);
            const res = await jpCall("jobPortalChangePassword", {
              accountId: state.account.id,
              displayName: String(fd.get("displayName") || "").trim(),
              currentPassword: String(fd.get("currentPassword") || "").trim(),
              newPassword: String(fd.get("newPassword") || "").trim(),
              confirmPassword: String(fd.get("confirmPassword") || "").trim(),
            });
            if (res?.ok) {
              state.account.displayName = res.displayName || state.account.displayName;
              state.authError = "";
              state.authSuccess = res.toast || "Contraseña actualizada.";
              form.reset();
            } else {
              state.authSuccess = "";
              state.authError = res?.message || "No se pudo cambiar la contraseña.";
            }
            render();
          }
        });
      }

      function openPortalApp() {
        const root = getRoot();
        if (!root) return;
        if (typeof hideOverlayApps === "function") hideOverlayApps();
        if (typeof setAppShellVisible === "function") {
          setAppShellVisible(appId);
        } else {
          const appHost = document.querySelector(".application");
          if (appHost) appHost.hidden = true;
          if (typeof desktopScreen !== "undefined" && desktopScreen) desktopScreen.hidden = true;
          if (typeof homeButton !== "undefined" && homeButton) homeButton.hidden = false;
          root.hidden = false;
        }
        bindEvents();
        bootstrap();
      }

      (window.DP_APP_HANDLERS ||= {})[appId] = openPortalApp;
      (window.DP_APP_LIFECYCLE_HANDLERS ||= {})[appId] = {
        preserveOnReopen: false,
        isOverlayOpen: () => {
          const root = getRoot();
          return Boolean(root && !root.hidden);
        },
        onHide: () => {
          stopDutyTimer();
          const root = getRoot();
          if (root) root.hidden = true;
        },
      };

      INSTANCES[portalKey] = { open: openPortalApp, state };

      // Escuchar sincronización en tiempo real de otros compañeros del cuerpo
      window.addEventListener("message", ({ data }) => {
        if (!data || !state.authenticated || !state.account) return;
        const payload = data.data || {};
        if (payload.portal !== portalKey || payload.jobName !== state.account.jobName) return;

        if (data.action === "jobCalendarSync") {
          if (payload.op === "upsert" && payload.record) {
            const idx = state.records.findIndex((r) => Number(r.id) === Number(payload.record.id));
            if (idx >= 0) state.records[idx] = payload.record;
            else state.records.unshift(payload.record);
            if (state.activeView === "calendar") render();
          } else if (payload.op === "delete" && payload.id) {
            state.records = state.records.filter((r) => Number(r.id) !== Number(payload.id));
            if (state.activeView === "calendar") render();
          }
        } else if (data.action === "jobCalendarTyping") {
          const rec = state.records.find((r) => Number(r.id) === Number(payload.noteId));
          if (rec) {
            rec.title = payload.title || rec.title;
            rec.body = payload.body ?? rec.body;
          }
          if (state.calLiveTyping?.timer) clearTimeout(state.calLiveTyping.timer);
          state.calLiveTyping = {
            dateIso: payload.dateIso,
            noteId: payload.noteId,
            editorName: payload.editorName || "Compañero",
            editorGrade: payload.editorGrade || "",
            timer: setTimeout(() => {
              state.calLiveTyping = null;
              if (state.activeView === "calendar") render();
            }, 2200),
          };
          if (state.activeView === "calendar") {
            const root = getRoot();
            const titleEl = root?.querySelector(`[data-jp-cal-id="${payload.noteId}"][data-jp-cal-live="title"]`);
            const bodyEl = root?.querySelector(`[data-jp-cal-id="${payload.noteId}"][data-jp-cal-live="body"]`);
            if (titleEl && document.activeElement !== titleEl) titleEl.value = payload.title || "";
            if (bodyEl && document.activeElement !== bodyEl) bodyEl.value = payload.body || "";
            if (!titleEl && !bodyEl) render();
          }
        }
      });
    },
  };
})();
