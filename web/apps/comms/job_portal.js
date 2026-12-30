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
        if (portalKey === "mdt") return;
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
        // Divisiones especiales: solo miembros asignados a cada división o altos mandos
        if (
          (it.id === "special_ops" || it.id === "inspectors" || it.id === "fib") &&
          window.DPMdtSpecialDivisions
        ) {
          return window.DPMdtSpecialDivisions.hasDivisionAccess(acc, it.id);
        }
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
        state.divisions = Array.isArray(data.divisions) ? data.divisions : [];
        state.societyBalance = Number(data.societyBalance) || 0;
        state.tempRadios = Array.isArray(data.tempRadios) ? data.tempRadios : state.tempRadios || [];
        if (state.rad && window.DPMdtRadios) {
          window.DPMdtRadios.syncTempChannels(state.rad, state.tempRadios);
        }
        if (state.selectedStaffCid && state.activeView === "staff_manage") {
          const curAg = state.staff.find((s) => s.citizenid === state.selectedStaffCid);
          if (curAg) initStaffDraftFor(curAg);
        }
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
        if (Array.isArray(state.divisions) && state.divisions.length > 0) {
          return state.divisions
            .filter((d) => d.isActive !== false)
            .map((d) => ({
              id: d.id,
              code: String(d.code || "DIV"),
              name: String(d.name || "División"),
              roles: Array.isArray(d.roles) ? d.roles : [],
              permissions: Array.isArray(d.permissions) ? d.permissions : [],
            }));
        }
        return portalKey === "mdt"
          ? [
              { code: "ASD", name: "Air Support Division", roles: [], permissions: [] },
              { code: "IAA", name: "Asuntos Internos", roles: [], permissions: [] },
              { code: "DB", name: "Detective Bureau", roles: [], permissions: [] },
              { code: "METRO", name: "Metropolitan Division", roles: [], permissions: [] },
              { code: "RTD", name: "Recruit Training Division", roles: [], permissions: [] },
              { code: "RR.PP", name: "Relaciones Públicas", roles: [], permissions: [] },
            ]
          : [];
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

        const viewMode = state.staffViewMode === "grid" ? "grid" : "list";

        const headHtml = `
          <div class="jp-section-head">
            <div style="display:flex;align-items:center;gap:10px;">
              <div class="jp-head-icon">${ico("users")}</div>
              <div>
                <h2>${esc(meta.label)}</h2>
                <p>Centro de mando · Asignación de divisiones, responsabilidades y auditoría</p>
              </div>
            </div>
            <div class="jp-row" style="gap:8px;">
              ${
                viewMode === "grid"
                  ? `<div class="jp-sm-search-wrap" style="width:240px;">
                      ${ico("search")}
                      <input type="text" class="jp-input" id="jp-sm-search-input" value="${esc(state.staffSearchQuery)}" placeholder="Buscar por nombre, placa o ID..." autocomplete="off" />
                    </div>`
                  : ""
              }
              <div class="jp-sm-view-toggle">
                <button type="button" class="jp-sm-vbtn ${viewMode === "list" ? "is-active" : ""}" data-jp-sm-view="list" title="Vista en lista">
                  ${ico("list-bullets")}
                </button>
                <button type="button" class="jp-sm-vbtn ${viewMode === "grid" ? "is-active" : ""}" data-jp-sm-view="grid" title="Vista en cuadrícula">
                  ${ico("layout-grid")}
                </button>
              </div>
            </div>
          </div>
        `;

        const detailHtml = selected
          ? `
                    <div class="jp-sm-hero">
                      <div class="jp-sm-hero-left">
                        <div class="jp-sm-avatar is-lg">${selected.avatar ? `<img src="${esc(selected.avatar)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />` : esc(getAgentInitials(selected.name))}</div>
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
                                  options: Array.isArray(d.roles) && d.roles.length ? ["Sin rol específico", ...d.roles] : roles,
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
          : `<div class="jp-empty">Selecciona un agente en la lista de la izquierda.</div>`;

        const tiers = [
          { title: "Jefatura y Comandancia", items: filtered.filter((s) => (Number(s.gradeLevel) || 0) >= 10) },
          { title: "Mandos e Investigación", items: filtered.filter((s) => (Number(s.gradeLevel) || 0) >= 6 && (Number(s.gradeLevel) || 0) < 10) },
          { title: "Patrulla y Oficiales", items: filtered.filter((s) => (Number(s.gradeLevel) || 0) < 6) },
        ].filter((t) => t.items.length > 0);

        if (viewMode === "grid") {
          const gridModalHtml =
            state.staffGridModalOpen && selected
              ? `
                <div class="jp-cal-modal-backdrop" id="jp-sm-grid-modal-backdrop">
                  <div class="jp-cal-submodal-card jp-sm-detail-modal">
                    <div class="jp-cal-modal-head">
                      <div>
                        <div class="jp-eyebrow">EXPEDIENTE DE PLANTILLA · ${esc(state.account.dept.code)}</div>
                        <h3>${esc(selected.name)} · #${esc(selected.badgeId || selected.citizenid)}</h3>
                      </div>
                    </div>
                    <div class="jp-sm-detail-modal-body">
                      ${detailHtml}
                    </div>
                  </div>
                </div>
              `
              : "";

          return `
            ${headHtml}
            <div class="jp-sm-grid-wrap">
              ${
                tiers.length
                  ? tiers
                      .map(
                        (tier) => `
                      <div class="jp-sm-tier-block">
                        <div class="jp-sm-tier-divider"><span>${esc(tier.title)} (${tier.items.length})</span></div>
                        <div class="jp-sm-grid-cards">
                          ${tier.items
                            .map((st) => {
                              const isMe = myCid && st.citizenid === myCid;
                              const assigns = Array.isArray(st.divisionsAssignments) ? st.divisionsAssignments : [];
                              const primaryObj = assigns.find((a) => a.isPrimary) || assigns[0];
                              const divLabel = primaryObj?.name || st.division || "General";
                              return `
                                <button type="button" class="jp-sm-grid-card ${isMe ? "is-me" : ""}" data-jp-sm-grid-open="${esc(st.citizenid)}">
                                  <div class="jp-sm-grid-portrait">
                                    <span class="jp-sm-grid-badge-ico">${ico("police-badge")}</span>
                                    <span class="jp-sm-duty-dot ${st.onDuty ? "is-on" : "is-off"}" title="${st.onDuty ? "En servicio" : "Fuera de servicio"}"></span>
                                    ${st.avatar ? `<img src="${esc(st.avatar)}" alt="" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;" />` : `<div class="jp-sm-grid-initials">${esc(getAgentInitials(st.name))}</div>`}
                                    ${isMe ? `<span class="jp-sm-grid-me">TÚ</span>` : ""}
                                  </div>
                                  <div class="jp-sm-grid-info">
                                    <strong class="jp-sm-grid-name">${esc(st.name)}</strong>
                                    <span class="jp-sm-grid-cid">${esc(st.citizenid)}</span>
                                    <div class="jp-sm-grid-meta">
                                      <span>${ico("id-badge")}<span>Placa: ${esc(st.badgeId || "—")}</span></span>
                                      <span>${ico("star")}<span>${esc(st.gradeName)}</span></span>
                                      <span>${ico("shield")}<span>${esc(divLabel)}</span></span>
                                    </div>
                                  </div>
                                </button>
                              `;
                            })
                            .join("")}
                        </div>
                      </div>
                    `,
                      )
                      .join("")
                  : `<div class="jp-empty" style="padding:30px;">Sin agentes encontrados.</div>`
              }
            </div>
            ${gridModalHtml}
          `;
        }

        return `
          ${headHtml}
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
                  tiers.length
                    ? tiers
                        .map(
                          (tier) => `
                        <div class="jp-sm-tier-divider is-list"><span>${esc(tier.title)} (${tier.items.length})</span></div>
                        ${tier.items
                          .map((st) => {
                            const active = selected && selected.citizenid === st.citizenid;
                            const isMe = myCid && st.citizenid === myCid;
                            return `
                              <button type="button" class="jp-sm-agent-row ${active ? "is-selected" : ""} ${isMe ? "is-me" : ""}" data-jp-sm-select="${esc(st.citizenid)}">
                                <div class="jp-sm-agent-left">
                                  <span class="jp-sm-duty-dot ${st.onDuty ? "is-on" : "is-off"}" title="${st.onDuty ? "En servicio" : "Fuera de servicio"}"></span>
                                  <div class="jp-sm-avatar">${st.avatar ? `<img src="${esc(st.avatar)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />` : esc(getAgentInitials(st.name))}</div>
                                  <div class="jp-sm-agent-copy">
                                    <strong>${esc(st.name)}${isMe ? `<span class="jp-sm-me-tag">TÚ</span>` : ""}</strong>
                                    <span class="jp-cit-sm-meta">
                                      <span>${ico("shield")}#${esc(st.badgeId)}</span>
                                      <span>${ico("id-badge")}${esc(st.citizenid)}</span>
                                    </span>
                                  </div>
                                </div>
                                <div class="jp-sm-agent-right">
                                  <strong>${esc(st.gradeName)}</strong>
                                </div>
                              </button>
                            `;
                          })
                          .join("")}
                      `,
                        )
                        .join("")
                    : `<div class="jp-empty">Sin agentes encontrados.</div>`
                }
              </div>
            </div>

            <div class="jp-sm-right">
              ${detailHtml}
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
        const prof = acc.profile && typeof acc.profile === "object" ? acc.profile : {};
        const myAvatar = state.profileDraftAvatar !== undefined ? state.profileDraftAvatar : (prof.avatar || acc.avatar || meInStaff?.avatar || "");
        const tab = state.profileTab || "overview";

        const myDecs = (state.records || []).filter(
          (r) => r.category === "decoration" && String(r.targetCid || "") === String(acc.citizenid || ""),
        );
        const myReportsCount = (state.records || []).filter(
          (r) => r.category === "report" && (String(r.authorCid || "") === String(acc.citizenid || "") || String(r.authorName || "") === String(acc.displayName || "")),
        ).length;
        const myCapturesCount = (state.records || []).filter(
          (r) => r.category === "capture" && String(r.authorName || "") === String(acc.displayName || ""),
        ).length;

        let tabBody = "";

        if (tab === "overview") {
          tabBody = `
            <div class="jp-two-col">
              <div class="jp-panel">
                <div class="jp-panel-head"><h3>Datos del expediente interno</h3></div>
                <div class="jp-home-kpis-2">
                  <div class="jp-home-kpi"><span>Nombre visible</span><strong>${esc(acc.displayName)}</strong><small>${esc(acc.citizenid)}</small></div>
                  <div class="jp-home-kpi"><span>Indicativo / Callsign</span><strong>${esc(prof.callsign || "Sin asignar")}</strong><small>Placa #${esc(acc.badgeId)}</small></div>
                  <div class="jp-home-kpi"><span>Teléfono profesional</span><strong>${esc(prof.workPhone || meInStaff?.workPhone || meInStaff?.phone || "No registrado")}</strong><small>Contacto interno</small></div>
                  <div class="jp-home-kpi"><span>Correo interno</span><strong>${esc(prof.email || "No registrado")}</strong><small>${esc(acc.dept.shortName)}</small></div>
                  <div class="jp-home-kpi"><span>División asignada</span><strong>${esc(acc.division || "General")}</strong><small>Turnos: ${shiftsCount}</small></div>
                  <div class="jp-home-kpi"><span>Especialidad</span><strong>${esc(prof.specialty || "Patrulla general")}</strong><small>Estado: ${acc.onDuty ? "En servicio" : "Fuera"}</small></div>
                </div>
                <div class="jp-home-kpi" style="margin-top:8px;">
                  <span>Habilitaciones internas</span>
                  <strong style="font-size:11.5px;white-space:normal;">${acc.internalLicenses?.length ? esc(acc.internalLicenses.join(" · ")) : "Sin habilitaciones adicionales."}</strong>
                </div>
                ${
                  prof.signature || prof.bio
                    ? `<div class="jp-home-kpi" style="margin-top:8px;">
                         <span>Biografía y firma en informes</span>
                         <strong style="font-size:11.5px;white-space:normal;">${esc(prof.bio || "—")}</strong>
                         ${prof.signature ? `<small style="margin-top:3px;">Firma: ${esc(prof.signature)}</small>` : ""}
                       </div>`
                    : ""
                }
              </div>

              <div style="display:flex;flex-direction:column;gap:10px;">
                <div class="jp-panel">
                  <div class="jp-panel-head"><h3>Mi actividad operativa</h3></div>
                  <div class="jp-home-kpis-2">
                    <button type="button" class="jp-home-kpi is-click" data-jp-nav="reports"><span>Informes redactados</span><strong>${myReportsCount}</strong><small>Ir a Informes →</small></button>
                    <button type="button" class="jp-home-kpi is-click" data-jp-nav="captures"><span>Capturas registradas</span><strong>${myCapturesCount}</strong><small>Ir a Mis capturas →</small></button>
                  </div>
                </div>

                <div class="jp-panel" style="flex:1;">
                  <div class="jp-panel-head"><h3>Mis condecoraciones (${myDecs.length})</h3></div>
                  ${
                    myDecs.length
                      ? `<div class="jp-home-mini-list">
                          ${myDecs
                            .map(
                              (d) => `
                            <div class="jp-home-mini-row">
                              <div style="min-width:0;flex:1;">
                                <strong>${esc(d.title)}</strong>
                                <span>${esc(d.subtitle || "Distinción oficial")} · Por ${esc(d.authorName || "Jefatura")}</span>
                              </div>
                              <span class="jp-cit-mini-badge is-solid">${ico("award")}</span>
                            </div>
                          `,
                            )
                            .join("")}
                        </div>`
                      : `<div class="jp-cit-empty-inline">Todavía no tienes condecoraciones registradas.</div>`
                  }
                </div>
              </div>
            </div>
          `;
        } else if (tab === "edit") {
          const defViewMap = {
            home: "Inicio (Dashboard)",
            central: "Centro de Mando",
            reports: "Informes",
            citizens: "Ciudadanos",
          };
          const curDefLabel = defViewMap[state.profileDraftDefaultView || prof.defaultView || "home"] || defViewMap.home;
          tabBody = `
            <form class="jp-panel" id="jp-my-profile-form">
              <div class="jp-panel-head"><h3>Editar datos personales y foto de perfil</h3></div>
              ${state.authSuccess ? `<div class="jp-boss-banner">${ico("check")}<span>${esc(state.authSuccess)}</span></div>` : ""}
              ${state.authError ? `<div class="jp-alert is-error">${esc(state.authError)}</div>` : ""}

              <div class="jp-field">
                <label>FOTO DE PERFIL (SOLO FOTOS · SE SINCRONIZA EN OFICIALES, INICIO Y CIUDADANOS)</label>
                <div class="jp-row" style="gap:8px;align-items:center;">
                  <div class="jp-sm-avatar" style="width:48px;height:48px;font-size:15px;">
                    ${myAvatar ? `<img src="${esc(myAvatar)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />` : esc(initialsOf(acc.displayName))}
                  </div>
                  <input type="text" class="jp-input" id="jp-myprof-avatar" name="avatar" value="${esc(myAvatar)}" placeholder="URL de foto o usa Cámara / Galería..." style="flex:1;" autocomplete="off" />
                  <button type="button" class="jp-btn is-sm" id="jp-myprof-cam">${ico("camera")}<span>Cámara</span></button>
                  <button type="button" class="jp-btn is-sm" id="jp-myprof-gal">${ico("image")}<span>Galería</span></button>
                </div>
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field"><label>NOMBRE VISIBLE EN EL TERMINAL *</label><input type="text" class="jp-input" name="displayName" value="${esc(acc.displayName)}" required autocomplete="off" /></div>
                <div class="jp-field"><label>INDICATIVO / CALLSIGN</label><input type="text" class="jp-input" name="callsign" value="${esc(prof.callsign || "")}" placeholder="Ej: A-255, L-10, COM-01" autocomplete="off" /></div>
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field"><label>TELÉFONO PROFESIONAL / EXTENSIÓN</label><input type="text" class="jp-input" name="workPhone" value="${esc(prof.workPhone || meInStaff?.workPhone || "")}" placeholder="Ej: 555-0199" autocomplete="off" /></div>
                <div class="jp-field"><label>CORREO / CONTACTO INTERNO</label><input type="text" class="jp-input" name="email" value="${esc(prof.email || "")}" placeholder="Ej: a.vittorio@lspd.sa" autocomplete="off" /></div>
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field"><label>ESPECIALIDAD OPERATIVA</label><input type="text" class="jp-input" name="specialty" value="${esc(prof.specialty || "")}" placeholder="Ej: Mando táctico, Negociación, Tráfico" autocomplete="off" /></div>
                <div class="jp-field"><label>FIRMA AUTOMÁTICA EN INFORMES</label><input type="text" class="jp-input" name="signature" value="${esc(prof.signature || "")}" placeholder="Ej: Comisionado A. Vittorio · #255" autocomplete="off" /></div>
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>PANTALLA DE INICIO PREFERIDA</label>
                  ${renderCustomSelect({
                    key: "myProfDefView",
                    value: curDefLabel,
                    options: Object.values(defViewMap),
                    small: true,
                  })}
                </div>
                <div class="jp-field"><label>BIOGRAFÍA / NOTA PERSONAL</label><input type="text" class="jp-input" name="bio" value="${esc(prof.bio || "")}" placeholder="Breve descripción profesional o notas internas..." autocomplete="off" /></div>
              </div>

              <div class="jp-row" style="justify-content:flex-end;gap:6px;margin-top:4px;">
                <button type="submit" class="jp-btn is-primary is-sm">${ico("check")}<span>Guardar cambios del perfil</span></button>
              </div>
            </form>
          `;
        } else {
          tabBody = `
            <div class="jp-two-col" style="align-items:stretch;">
              <form class="jp-panel" id="jp-change-pass-form" style="height:100%;">
                <div class="jp-panel-head"><h3>Cambiar contraseña del terminal</h3></div>
                ${state.authError ? `<div class="jp-alert is-error">${esc(state.authError)}</div>` : ""}
                ${state.authSuccess ? `<div class="jp-boss-banner">${ico("check")}<span>${esc(state.authSuccess)}</span></div>` : ""}
                <input type="hidden" name="displayName" value="${esc(acc.displayName)}" />
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>ID DE PLACA / EMPLEADO</label>
                    <input class="jp-input" value="${esc(acc.badgeId)}" disabled />
                  </div>
                  <div class="jp-field">
                    <label>CONTRASEÑA ACTUAL *</label>
                    <input type="password" class="jp-input" name="currentPassword" placeholder="Tu contraseña actual" required autocomplete="off" />
                  </div>
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>NUEVA CONTRASEÑA *</label>
                    <input type="password" class="jp-input" name="newPassword" placeholder="Mínimo 4 caracteres" required minlength="4" autocomplete="off" />
                  </div>
                  <div class="jp-field">
                    <label>CONFIRMAR NUEVA CONTRASEÑA *</label>
                    <input type="password" class="jp-input" name="confirmPassword" placeholder="Repite la nueva contraseña" required minlength="4" autocomplete="off" />
                  </div>
                </div>
                <div style="margin-top:auto;padding-top:6px;">
                  <button type="submit" class="jp-btn is-primary" style="width:100%;justify-content:center;">${ico("check")}<span>Actualizar contraseña</span></button>
                </div>
              </form>

              <div class="jp-panel" style="height:100%;">
                <div class="jp-panel-head"><h3>Sesión y seguridad anti-robo</h3></div>
                <p style="margin:0;font-size:11.5px;color:rgba(255,255,255,0.62);line-height:1.5;">
                  Tu sesión está vinculada de forma exclusiva a tu identidad (${esc(acc.citizenid)}) en este dispositivo. Si otro jugador intenta abrir el terminal desde tu teléfono o tablet, el sistema le exigirá obligatoriamente tu ID de placa y contraseña personal.
                </p>
                <div class="jp-home-kpis-2" style="margin-top:4px;">
                  <div class="jp-home-kpi"><span>Departamento activo</span><strong>${esc(acc.dept.shortName)}</strong><small>${esc(acc.dept.jurisdiction)}</small></div>
                  <div class="jp-home-kpi"><span>Identidad vinculada</span><strong>${esc(acc.citizenid)}</strong><small>Placa #${esc(acc.badgeId)}</small></div>
                </div>
                <div style="margin-top:auto;padding-top:6px;">
                  <button type="button" class="jp-btn is-danger" id="jp-logout-btn-opt" style="width:100%;justify-content:center;">
                    ${ico("log-out")}<span>Cerrar sesión en este dispositivo</span>
                  </button>
                </div>
              </div>
            </div>
          `;
        }

        return `
          <div class="jp-prof-hero">
            <div class="jp-prof-hero-left">
              <div class="jp-sm-avatar is-lg" style="width:68px;height:68px;font-size:20px;">
                ${myAvatar ? `<img src="${esc(myAvatar)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />` : esc(initialsOf(acc.displayName))}
              </div>
              <div>
                <div class="jp-eyebrow">${esc(acc.dept.fullName.toUpperCase())} · PLACA #${esc(acc.badgeId)}${prof.callsign ? ` · ${esc(prof.callsign)}` : ""}</div>
                <h2 style="margin:2px 0 0;font-size:18px;color:#fff;">${esc(acc.displayName)}</h2>
                <div style="font-size:11px;color:rgba(255,255,255,0.56);margin-top:2px;">${esc(acc.gradeName)} · ${esc(acc.citizenid)} · ${acc.onDuty ? "● En servicio" : "○ Fuera de servicio"}</div>
              </div>
            </div>
            <div class="jp-row" style="gap:6px;flex-wrap:wrap;">
              <button type="button" class="jp-btn is-sm ${tab === "overview" ? "is-primary" : ""}" data-jp-prof-tab="overview">${ico("user")}<span>Mi expediente</span></button>
              <button type="button" class="jp-btn is-sm ${tab === "edit" ? "is-primary" : ""}" data-jp-prof-tab="edit">${ico("edit")}<span>Editar mi perfil</span></button>
              <button type="button" class="jp-btn is-sm ${tab === "security" ? "is-primary" : ""}" data-jp-prof-tab="security">${ico("sliders")}<span>Ajustes y seguridad</span></button>
            </div>
          </div>

          <div class="jp-kpi-grid" style="margin-bottom:10px;">
            <div class="jp-kpi-card">
              <span>Placa / ID</span>
              <strong style="font-size:15px;padding-top:3px;">#${esc(acc.badgeId)}</strong>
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

          ${tabBody}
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
        if (state.activeView === "home") {
          if (portalKey === "mdt" && window.DPMdtHome) {
            if (window.DPMdtCitizens) {
              const cit = window.DPMdtCitizens.ensureState(state);
              if (!cit.loaded && !cit.loading) {
                cit.loading = true;
                jpCall("mdtGetCitizens", {})
                  .then((res) => {
                    window.DPMdtCitizens.mergeData(state, res?.citizens || [], res?.savedProfiles || {});
                    if (state.activeView === "home") render();
                  })
                  .catch(() => {
                    window.DPMdtCitizens.mergeData(state, [], {});
                  });
              }
            }
            return window.DPMdtHome.render({ state, esc, ico, initialsOf });
          }
          return renderHomeView();
        }
        if (state.activeView === "options") {
          state.activeView = "profile";
          state.profileTab = "security";
          return renderProfileView();
        }
        if (state.activeView === "profile") return renderProfileView();
        const cats = getCategoriesMap();
        const meta = cats[state.activeView];
        if (!meta) return renderHomeView();
        if (meta.id === "boss_panel" && window.DPMdtBoss) {
          const boss = window.DPMdtBoss.ensureState(state);
          if (!boss.loaded && !boss.loading) {
            boss.loading = true;
            jpCall("mdtBossBootstrap", {})
              .then((res) => {
                boss.loading = false;
                boss.loaded = true;
                if (res && res.ok) {
                  boss.perms = res.perms || null;
                  boss.grades = Array.isArray(res.grades) ? res.grades : [];
                  boss.balance = Number(res.balance) || 0;
                  state.societyBalance = boss.balance;
                  boss.statements = Array.isArray(res.statements) ? res.statements : [];
                  boss.holds = Array.isArray(res.holds) ? res.holds : [];
                  boss.logs = Array.isArray(res.logs) ? res.logs : [];
                  boss.onlineCandidates = Array.isArray(res.onlineCandidates) ? res.onlineCandidates : [];
                }
                if (state.activeView === "boss_panel") render();
              })
              .catch(() => {
                boss.loading = false;
                boss.loaded = true;
              });
          }
          return window.DPMdtBoss.render({ state, esc, ico, initialsOf, renderCustomSelect });
        }
        if (
          (meta.id === "special_ops" || meta.id === "inspectors" || meta.id === "fib") &&
          window.DPMdtSpecialDivisions
        ) {
          return window.DPMdtSpecialDivisions.render({
            state,
            esc,
            ico,
            renderCustomSelect,
            category: meta.id,
          });
        }
        if (meta.kind === "vehicles" || meta.id === "impound" || state.activeView === "impound") {
          const isImpoundView = meta.id === "impound" || state.activeView === "impound";
          if (window.DPMdtVehicles) {
            const veh = window.DPMdtVehicles.ensureState(state);
            if (!veh.loaded && !veh.loading) {
              veh.loading = true;
              jpCall("mdtGetVehicles", {})
                .then((res) => {
                  window.DPMdtVehicles.mergeData(state, res?.vehicles || [], res?.savedProfiles || {});
                  if (state.activeView === "vehicles" || state.activeView === "impound") render();
                })
                .catch(() => {
                  window.DPMdtVehicles.mergeData(state, [], {});
                  if (state.activeView === "vehicles" || state.activeView === "impound") render();
                });
            }
            return window.DPMdtVehicles.render({ state, esc, ico, initialsOf, renderCustomSelect, onlyImpounded: isImpoundView });
          }
          return renderVehiclesView(meta);
        }
        if (meta.kind === "staff") return renderStaffView(meta, false);
        if (meta.kind === "staff_manage") return renderStaffView(meta, true);
        if (meta.kind === "captures") {
          if (window.DPMdtCaptures) {
            // Cargar Ciudadanos y Vehículos en segundo plano si aún no se cargaron para cruzar actividad personal
            if (window.DPMdtCitizens) {
              const cit = window.DPMdtCitizens.ensureState(state);
              if (!cit.loaded && !cit.loading) {
                cit.loading = true;
                jpCall("mdtGetCitizens", {})
                  .then((res) => {
                    window.DPMdtCitizens.mergeData(state, res?.citizens || [], res?.savedProfiles || {});
                    if (state.activeView === "captures") render();
                  })
                  .catch(() => {
                    window.DPMdtCitizens.mergeData(state, [], {});
                  });
              }
            }
            if (window.DPMdtVehicles) {
              const veh = window.DPMdtVehicles.ensureState(state);
              if (!veh.loaded && !veh.loading) {
                veh.loading = true;
                jpCall("mdtGetVehicles", {})
                  .then((res) => {
                    window.DPMdtVehicles.mergeData(state, res?.vehicles || [], res?.savedProfiles || {});
                    if (state.activeView === "captures") render();
                  })
                  .catch(() => {
                    window.DPMdtVehicles.mergeData(state, [], {});
                  });
              }
            }
            return window.DPMdtCaptures.render({ state, esc, ico, renderCustomSelect });
          }
          return renderCapturesView(meta);
        }
        if (meta.kind === "control_panel") return renderControlPanelView();
        if (meta.id === "radars" || state.activeView === "radars") {
          if (window.DPMdtRadars) {
            return window.DPMdtRadars.render({ state, esc, ico });
          }
        }
        if (meta.id === "armory" || state.activeView === "armory") {
          if (window.DPMdtArmory) {
            const arm = window.DPMdtArmory.ensureState(state);
            if (!arm.loaded && !arm.loading) {
              arm.loading = true;
              jpCall("mdtGetArmory", {})
                .then((res) => {
                  arm.profiles = res?.profiles && typeof res.profiles === "object" ? res.profiles : {};
                  arm.loaded = true;
                  arm.loading = false;
                  if (state.activeView === "armory") render();
                })
                .catch(() => {
                  arm.loaded = true;
                  arm.loading = false;
                });
            }
            return window.DPMdtArmory.render({ state, esc, ico, initialsOf });
          }
        }
        if (meta.kind === "debtors" || meta.id === "fines" || state.activeView === "fines") {
          if (window.DPMdtFines) {
            if (window.DPMdtCitizens) {
              const cit = window.DPMdtCitizens.ensureState(state);
              if (!cit.loaded && !cit.loading) {
                cit.loading = true;
                jpCall("mdtGetCitizens", {})
                  .then((res) => {
                    window.DPMdtCitizens.mergeData(state, res?.citizens || [], res?.savedProfiles || {});
                    if (state.activeView === "fines" || state.activeView === "debtors") render();
                  })
                  .catch(() => {
                    window.DPMdtCitizens.mergeData(state, [], {});
                  });
              }
            }
            if (window.DPMdtVehicles) {
              const veh = window.DPMdtVehicles.ensureState(state);
              if (!veh.loaded && !veh.loading) {
                veh.loading = true;
                jpCall("mdtGetVehicles", {})
                  .then((res) => {
                    window.DPMdtVehicles.mergeData(state, res?.vehicles || [], res?.savedProfiles || {});
                    if (state.activeView === "fines" || state.activeView === "debtors") render();
                  })
                  .catch(() => {
                    window.DPMdtVehicles.mergeData(state, [], {});
                  });
              }
            }
            return window.DPMdtFines.render({
              state,
              esc,
              ico,
              initialsOf,
              renderCustomSelect,
              mode: meta.kind === "debtors" ? "debtors" : "fines",
            });
          }
          if (meta.kind === "debtors") return renderDebtorsView(meta);
        }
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
          if (window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            if (!cit.loaded && !cit.loading) {
              cit.loading = true;
              jpCall("mdtGetCitizens", {})
                .then((res) => {
                  window.DPMdtCitizens.mergeData(state, res?.citizens || [], res?.savedProfiles || {});
                  if (state.activeView === "reports") render();
                })
                .catch(() => {
                  window.DPMdtCitizens.mergeData(state, [], {});
                });
            }
          }
          if (window.DPMdtVehicles) {
            const veh = window.DPMdtVehicles.ensureState(state);
            if (!veh.loaded && !veh.loading) {
              veh.loading = true;
              jpCall("mdtGetVehicles", {})
                .then((res) => {
                  window.DPMdtVehicles.mergeData(state, res?.vehicles || [], res?.savedProfiles || {});
                  if (state.activeView === "reports") render();
                })
                .catch(() => {
                  window.DPMdtVehicles.mergeData(state, [], {});
                });
            }
          }
          return window.DPMdtReports
            ? window.DPMdtReports.render({ state, esc, ico, initialsOf, renderCustomSelect })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "cameras_board") {
          return window.DPMdtCameras
            ? window.DPMdtCameras.render({ state, esc, ico, initialsOf })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "dispatch_board") {
          return window.DPMdtDispatch
            ? window.DPMdtDispatch.render({ state, esc, ico })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "divisions_board") {
          return window.DPMdtDivisions
            ? window.DPMdtDivisions.render({ state, esc, ico, initialsOf, renderCustomSelect })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "decorations_board") {
          return window.DPMdtDecorations
            ? window.DPMdtDecorations.render({ state, esc, ico, initialsOf, renderCustomSelect })
            : renderGenericRecordView(meta);
        }
        if (meta.kind === "citizens") {
      if (window.DPMdtCitizens) {
        const cit = window.DPMdtCitizens.ensureState(state);
        if (!cit.loaded && !cit.loading) {
          cit.loading = true;
          jpCall("mdtGetCitizens", {})
            .then((res) => {
              window.DPMdtCitizens.mergeData(state, res?.citizens || [], res?.savedProfiles || {});
              if (state.activeView === "citizens") render();
            })
            .catch(() => {
              window.DPMdtCitizens.mergeData(state, [], {});
              if (state.activeView === "citizens") render();
            });
        }
        return window.DPMdtCitizens.render({ state, esc, ico, initialsOf, renderCustomSelect });
      }
      return renderGenericRecordView(meta);
    }
    if (meta.kind === "radios_board") {
          return window.DPMdtRadios
            ? window.DPMdtRadios.render({ state, esc, ico, initialsOf })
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

              <div class="jp-head-metric jp-radio-inline" title="Canal de radio (pma-voice / DP-Radio)">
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

              ${(() => {
                const meStaff = (state.staff || []).find((s) => s.citizenid === acc.citizenid);
                const headAv = acc.profile?.avatar || acc.avatar || meStaff?.avatar || "";
                return `
                  <button type="button" class="jp-head-profile-btn ${state.activeView === "profile" ? "is-active" : ""}" data-jp-nav="profile" title="Mi perfil y ajustes · ${esc(acc.displayName)} · Placa #${esc(acc.badgeId)}">
                    ${headAv ? `<img src="${esc(headAv)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />` : esc(initials)}
                  </button>
                `;
              })()}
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
        if (state.openSelectKey) {
          const openSel = root.querySelector(".jp-cselect.is-open");
          const trig = openSel?.querySelector("[data-jp-cselect-toggle]");
          const menu = openSel?.querySelector(".jp-cselect-menu");
          if (trig && menu) {
            const rr = root.getBoundingClientRect();
            const r = trig.getBoundingClientRect();
            const scaleX = root.offsetWidth ? rr.width / root.offsetWidth : 1;
            const scaleY = root.offsetHeight ? rr.height / root.offsetHeight : 1;
            const relLeft = (r.left - rr.left) / scaleX;
            const relTop = (r.top - rr.top) / scaleY;
            const relBottom = (r.bottom - rr.top) / scaleY;
            const relWidth = r.width / scaleX;
            const spaceBelow = (rr.bottom - r.bottom) / scaleY - 10;
            const spaceAbove = (r.top - rr.top) / scaleY - 10;
            const maxH = 220;

            root.appendChild(menu);
            menu.style.position = "absolute";
            menu.style.left = `${Math.max(6, Math.round(relLeft))}px`;
            menu.style.width = `${Math.round(relWidth)}px`;
            menu.style.right = "auto";
            menu.style.zIndex = "99999";
            if (spaceBelow >= 120 || spaceBelow >= spaceAbove) {
              menu.style.top = `${Math.round(relBottom + 4)}px`;
              menu.style.bottom = "auto";
              menu.style.maxHeight = `${Math.max(90, Math.min(maxH, Math.floor(spaceBelow)))}px`;
            } else {
              const effH = Math.max(90, Math.min(maxH, Math.floor(spaceAbove)));
              menu.style.top = "auto";
              menu.style.bottom = `${Math.round((rr.bottom - r.top) / scaleY + 4)}px`;
              menu.style.maxHeight = `${effH}px`;
            }
          }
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
            } else if (k === "citDangerLevel" && window.DPMdtCitizens) {
              const c = window.DPMdtCitizens.getSelected(state);
              if (c) {
                c.dangerLevel = val;
                jpCall("mdtSaveCitizenProfile", c).catch(() => {});
              }
            } else if (k === "citBookPlea" && state.cit?.modal) {
              state.cit.modal.plea = val;
            } else if (k === "citLicLabel" && state.cit?.modal) {
              state.cit.modal.label = val;
            } else if (k === "citWpStatus" && state.cit?.modal) {
              state.cit.modal.status = val;
            } else if (k === "sdivStatus" && state.sdiv?.modal) {
              state.sdiv.modal.status = val;
            } else if (k === "bossGrade" && state.boss?.modal) {
              state.boss.modal.gradeLabel = val;
              const num = parseInt(val, 10);
              if (!Number.isNaN(num)) state.boss.modal.grade = num;
            } else if (k === "myProfDefView") {
              const revMap = {
                "Inicio (Dashboard)": "home",
                "Centro de Mando": "central",
                Informes: "reports",
                Ciudadanos: "citizens",
              };
              state.profileDraftDefaultView = revMap[val] || "home";
            } else if (k === "citTestKind" && state.cit?.modal) {
              state.cit.modal.testKind = val;
            } else if (k === "citTestRes" && state.cit?.modal) {
              state.cit.modal.result = val;
            } else if (k === "citPropType" && state.cit?.modal) {
              state.cit.modal.propType = val;
            } else if (k === "citCustodyCell" && state.cit?.modal) {
              state.cit.modal.cell = val;
            } else if (k === "citDetCell" && state.cit?.modal) {
              state.cit.modal.cell = val;
            } else if (k === "citEditGender" && state.cit?.modal) {
              state.cit.modal.gender = val;
            } else if (k === "citEditBlood" && state.cit?.modal) {
              state.cit.modal.bloodtype = val;
            } else if (k === "citRegGender" && state.cit?.modal) {
              state.cit.modal.gender = val;
            } else if (k === "citRegBlood" && state.cit?.modal) {
              state.cit.modal.bloodtype = val;
            } else if (k === "vehRiskLevel" && window.DPMdtVehicles) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v) {
                v.riskLevel = val;
                jpCall("mdtSaveVehicleProfile", window.DPMdtVehicles.getPayload(v)).catch(() => {});
              }
            } else if (k === "vehInsurance" && state.veh?.modal) {
              state.veh.modal.insuranceStatus = val;
            } else if (k === "vehItv" && state.veh?.modal) {
              state.veh.modal.itvStatus = val;
            } else if (k === "vehInvType" && state.veh?.modal) {
              state.veh.modal.invType = val;
            } else if (k === "capSort" && window.DPMdtCaptures) {
              window.DPMdtCaptures.ensureState(state).sort = val;
            } else if (k === "finSort" && window.DPMdtFines) {
              window.DPMdtFines.ensureState(state).sort = val;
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
            } else if (k === "repStatusFilter") {
              state.repStatusFilter = val || "Cualquier estado";
              state.repPage = 1;
            } else if (k === "repType") {
              const rec = getSelectedReportRecord();
              if (rec) {
                persistReportPatch(rec, { meta: { reportType: val || "Incidente" } }).then((ok) => {
                  if (ok) render();
                });
              }
            } else if (k === "repNewType" && state.repModal) {
              state.repModal.reportType = val || "Incidente";
            } else if (k === "repNewVehColor" && state.repModal) {
              state.repModal.vehColor = val || "Negro";
            } else if (k === "repVehColor" && state.repModal) {
              state.repModal.vehColor = val || "Negro";
            } else if (k === "repChgSuspect" && state.repModal) {
              state.repModal.suspect = val;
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
            } else if (k === "decGrantTarget" && state.decModal) {
              state.decModal.targetLabel = val;
            } else if (k === "decGrantMedal" && state.decModal) {
              state.decModal.medal = val;
            } else if (k === "divAddRole" && state.divModal) {
              state.divModal.role = val || "Miembro";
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
              if (portalKey !== "mdt" && typeof showNotification === "function") {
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

          // ---- EVENTOS DE CIUDADANOS MDT ----
          const saveCitNow = (c) => {
            if (!c) return;
            jpCall("mdtSaveCitizenProfile", c).catch(() => {});
          };
          const citNowStr = () =>
            new Date().toLocaleString("es-ES", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
          const citActorStr = () =>
            `${state.account?.displayName || "Agente"} (#${state.account?.badgeId || state.account?.citizenid || "000"})`;

          const citViewBtn = e.target.closest("[data-jp-cit-view]");
          if (citViewBtn && window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            cit.viewMode = citViewBtn.dataset.jpCitView === "grid" ? "grid" : "list";
            cit.gridModalOpen = false;
            render();
            return;
          }
          const citFilterBtn = e.target.closest("[data-jp-cit-filter]");
          if (citFilterBtn && window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            cit.filterMode = citFilterBtn.dataset.jpCitFilter || "all";
            render();
            return;
          }
          const citSelBtn = e.target.closest("[data-jp-cit-select]");
          if (citSelBtn && window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            cit.selectedCid = citSelBtn.dataset.jpCitSelect;
            render();
            return;
          }
          const citGridOpen = e.target.closest("[data-jp-cit-grid-open]");
          if (citGridOpen && window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            cit.selectedCid = citGridOpen.dataset.jpCitGridOpen;
            cit.gridModalOpen = true;
            render();
            return;
          }
          if (e.target.id === "jp-cit-grid-modal-backdrop" && state.cit) {
            state.cit.gridModalOpen = false;
            render();
            return;
          }
          const citTabBtn = e.target.closest("[data-jp-cit-tab]");
          if (citTabBtn && window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            cit.activeTab = citTabBtn.dataset.jpCitTab || "fines";
            render();
            return;
          }
          const citWantedBtn = e.target.closest("[data-jp-cit-set-wanted]");
          if (citWantedBtn && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.wanted = citWantedBtn.dataset.jpCitSetWanted === "1";
              jpCall("mdtSaveCitizenProfile", c)
                .then(() => refreshPortalData())
                .catch(() => {});
              render();
            }
            return;
          }
          const citDangerBtn = e.target.closest("[data-jp-cit-set-danger]");
          if (citDangerBtn && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.dangerous = citDangerBtn.dataset.jpCitSetDanger === "1";
              if (c.dangerous && c.dangerLevel === "Bajo") c.dangerLevel = "Alto";
              if (!c.dangerous) c.dangerLevel = "Bajo";
              jpCall("mdtSaveCitizenProfile", c)
                .then(() => refreshPortalData())
                .catch(() => {});
              render();
            }
            return;
          }
          const citFpBtn = e.target.closest("[data-jp-cit-toggle-fp]");
          if (citFpBtn && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const idx = Number(citFpBtn.dataset.jpCitToggleFp);
            if (c && c.fingerprints?.[idx]) {
              const fp = c.fingerprints[idx];
              fp.recorded = !fp.recorded;
              fp.code = fp.recorded ? `FP-${String(c.citizenid).slice(0, 4).toUpperCase()}-D${idx + 1}` : "";
              saveCitNow(c);
              render();
            }
            return;
          }
          const citJumpBtn = e.target.closest("[data-jp-cit-jump]");
          if (citJumpBtn) {
            const targetId = citJumpBtn.dataset.jpCitJump;
            const secEl = targetId ? root.querySelector(`#${targetId}`) : null;
            if (secEl) secEl.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
          }
          const isVideoMediaUrl = (u) => {
            const s = String(u || "").trim().toLowerCase();
            if (!s) return false;
            return /\.(mp4|webm|mov|m4v|avi|mkv|ogv)(\?|$|#)/i.test(s) || s.startsWith("data:video/") || s.includes("/video/");
          };
          const syncCitizenPhotoToStaff = (c, slotKey, url) => {
            if (!c || slotKey !== "mugshotFront") return;
            const st = (state.staff || []).find((x) => String(x.citizenid) === String(c.citizenid));
            if (st) st.avatar = url;
            if (state.account && String(state.account.citizenid) === String(c.citizenid)) {
              state.account.avatar = url;
            }
          };
          const citPickPhotoBtn = e.target.closest("[data-jp-cit-pick-photo]");
          if (citPickPhotoBtn && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const slot = citPickPhotoBtn.dataset.jpCitPickPhoto === "side" ? "side" : "front";
            const curUrl = c ? (slot === "side" ? c.mugshotSide : c.mugshotFront) : "";
            if (curUrl) {
              window.DPMdtCitizens.ensureState(state).modal = {
                kind: "photo_viewer",
                slot,
                url: curUrl,
              };
            } else {
              window.DPMdtCitizens.ensureState(state).modal = {
                kind: "photo_source",
                slot,
                error: "",
              };
            }
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-register") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = {
              kind: "register",
              citizenid: "",
              firstName: "",
              lastName: "",
              gender: "Masculino",
              birthdate: "1995-01-01",
              nationality: "Estadounidense",
              phone: "",
              bloodtype: "O+",
              mugshotFront: "",
              initialNote: "",
              error: "",
            };
            render();
            return;
          }
          const syncCitRegDraft = () => {
            const m = state.cit?.modal;
            if (!m || m.kind !== "register") return;
            m.citizenid = root.querySelector("#jp-cit-reg-cid")?.value ?? m.citizenid;
            m.firstName = root.querySelector("#jp-cit-reg-first")?.value ?? m.firstName;
            m.lastName = root.querySelector("#jp-cit-reg-last")?.value ?? m.lastName;
            m.nationality = root.querySelector("#jp-cit-reg-nat")?.value ?? m.nationality;
            m.birthdate = root.querySelector("#jp-cit-reg-birth")?.value ?? m.birthdate;
            m.phone = root.querySelector("#jp-cit-reg-phone")?.value ?? m.phone;
            m.mugshotFront = root.querySelector("#jp-cit-reg-photo")?.value ?? m.mugshotFront;
            m.initialNote = root.querySelector("#jp-cit-reg-note")?.value ?? m.initialNote;
          };
          if (e.target.closest("#jp-cit-reg-photo-cam") && state.cit?.modal?.kind === "register") {
            syncCitRegDraft();
            window.DPPhoneOpenCameraForCallback?.((res) => {
              const url = typeof res === "string" ? res : res?.url || "";
              if (state.cit?.modal?.kind === "register" && url && !isVideoMediaUrl(url)) {
                state.cit.modal.mugshotFront = url;
                render();
              }
            }, { mode: "photo", onlyPhotos: true });
            return;
          }
          if (e.target.closest("#jp-cit-reg-photo-gal") && state.cit?.modal?.kind === "register") {
            syncCitRegDraft();
            window.DPPhoneOpenGalleryPicker?.(
              (url) => {
                if (state.cit?.modal?.kind === "register" && url && !isVideoMediaUrl(url)) {
                  state.cit.modal.mugshotFront = url;
                  render();
                }
              },
              { mediaType: "photo", type: "photo", onlyPhotos: true, allowVideo: false },
            );
            return;
          }
          if (e.target.closest("#jp-cit-reg-photo-clear") && state.cit?.modal?.kind === "register") {
            syncCitRegDraft();
            state.cit.modal.mugshotFront = "";
            render();
            return;
          }
          if (e.target.closest("#jp-cit-reg-save") && state.cit?.modal?.kind === "register" && window.DPMdtCitizens) {
            syncCitRegDraft();
            const m = state.cit.modal;
            const cid = (m.citizenid || "").trim().toUpperCase();
            const firstName = (m.firstName || "").trim();
            const lastName = (m.lastName || "").trim();
            const birthdate = (m.birthdate || "").trim();
            const nationality = (m.nationality || "").trim();
            if (!cid || !firstName || !lastName || !birthdate || !nationality) {
              m.error = "Completa todos los campos obligatorios (*): CitizenID, Nombre, Apellido, Nacimiento y Nacionalidad.";
              render();
              return;
            }
            const photoUrl = (m.mugshotFront || "").trim();
            if (photoUrl && isVideoMediaUrl(photoUrl)) {
              m.error = "No se permiten vídeos en la fotografía del DNI.";
              render();
              return;
            }
            const res = await jpCall("mdtRegisterCitizen", {
              citizenid: cid,
              firstName,
              lastName,
              gender: m.gender || "Masculino",
              birthdate,
              nationality,
              phone: (m.phone || "").trim(),
              bloodtype: m.bloodtype || "O+",
              mugshotFront: photoUrl,
              initialNote: (m.initialNote || "").trim(),
            });
            if (res && res.ok) {
              state.cit.modal = null;
              state.cit.selectedCid = cid;
              const fresh = await jpCall("mdtGetCitizens", {});
              window.DPMdtCitizens.mergeData(state, fresh?.citizens || [], fresh?.savedProfiles || {});
              state.cit.selectedCid = cid;
              render();
            } else {
              m.error = res?.message || "No se pudo completar el alta ciudadana.";
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-open-edit-info") && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              window.DPMdtCitizens.ensureState(state).modal = {
                kind: "edit_info",
                firstName: c.firstName || "",
                lastName: c.lastName || "",
                gender: c.gender || "Masculino",
                nationality: c.nationality || "",
                birthdate: c.birthdate || "",
                phone: c.phone || "",
                bloodtype: c.bloodtype || "O+",
              };
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-edit-info-save") && state.cit?.modal?.kind === "edit_info" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              const firstName = (root.querySelector("#jp-cit-edit-first")?.value || "").trim() || c.firstName;
              const lastName = (root.querySelector("#jp-cit-edit-last")?.value || "").trim();
              const nationality = (root.querySelector("#jp-cit-edit-nat")?.value || "").trim() || c.nationality;
              const birthdate = (root.querySelector("#jp-cit-edit-birth")?.value || "").trim() || c.birthdate;
              const phone = (root.querySelector("#jp-cit-edit-phone")?.value || "").trim() || c.phone;
              c.firstName = firstName;
              c.lastName = lastName;
              c.fullName = `${firstName} ${lastName}`.trim() || c.citizenid;
              c.gender = state.cit.modal.gender || c.gender || "Masculino";
              c.bloodtype = state.cit.modal.bloodtype || c.bloodtype || "O+";
              c.nationality = nationality;
              c.birthdate = birthdate;
              c.phone = phone;
              state.cit.modal = null;
              jpCall("mdtSaveCitizenProfile", { ...c, updatePersonalInfo: true }).catch(() => {});
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-photo-viewer-change") && state.cit?.modal?.kind === "photo_viewer") {
            const slot = state.cit.modal.slot === "side" ? "side" : "front";
            state.cit.modal = { kind: "photo_source", slot, error: "" };
            render();
            return;
          }

          // ---- VEHÍCULOS MDT (LISTA + CUADRÍCULA + EXPEDIENTE COMPLETO) ----
          if (window.DPMdtVehicles) {
            const saveVehNow = (v) => {
              if (!v) return;
              jpCall("mdtSaveVehicleProfile", window.DPMdtVehicles.getPayload(v)).catch(() => {});
            };

            const vehViewBtn = e.target.closest("[data-jp-veh-view]");
            if (vehViewBtn) {
              const veh = window.DPMdtVehicles.ensureState(state);
              veh.viewMode = vehViewBtn.dataset.jpVehView === "grid" ? "grid" : "list";
              veh.modalOpen = false;
              render();
              return;
            }

            const vehSelBtn = e.target.closest("[data-jp-veh-select]");
            if (vehSelBtn) {
              const veh = window.DPMdtVehicles.ensureState(state);
              veh.selectedPlate = vehSelBtn.dataset.jpVehSelect || "";
              render();
              return;
            }

            const vehGridOpen = e.target.closest("[data-jp-veh-grid-open]");
            if (vehGridOpen) {
              const veh = window.DPMdtVehicles.ensureState(state);
              veh.selectedPlate = vehGridOpen.dataset.jpVehGridOpen || "";
              veh.modalOpen = true;
              render();
              return;
            }

            if (e.target.id === "jp-veh-dossier-backdrop" && state.veh) {
              state.veh.modalOpen = false;
              render();
              return;
            }
            if (e.target.id === "jp-veh-photo-viewer-backdrop" && state.veh) {
              state.veh.photoViewer = null;
              render();
              return;
            }
            if ((e.target.id === "jp-veh-submodal-backdrop" || e.target.closest("#jp-veh-submodal-cancel")) && state.veh) {
              state.veh.modal = null;
              render();
              return;
            }

            const vehGotoOwner = e.target.closest("[data-jp-veh-goto-owner]");
            if (vehGotoOwner) {
              const targetCid = vehGotoOwner.dataset.jpVehGotoOwner || "";
              if (targetCid) {
                if (state.veh) state.veh.modalOpen = false;
                if (window.DPMdtCitizens) {
                  const cit = window.DPMdtCitizens.ensureState(state);
                  cit.selectedCid = targetCid;
                  cit.viewMode = "list";
                }
                state.activeView = "citizens";
                render();
              }
              return;
            }

            const vehPhotoClick = e.target.closest("[data-jp-veh-photo-click]");
            if (vehPhotoClick) {
              const v = window.DPMdtVehicles.getSelected(state);
              const side = vehPhotoClick.dataset.jpVehPhotoClick === "rear" ? "rear" : "front";
              if (v) {
                const url = side === "front" ? v.photoFront : v.photoRear;
                const veh = window.DPMdtVehicles.ensureState(state);
                if (url) {
                  veh.photoViewer = { side, url, label: side === "front" ? "Vista Frontal" : "Vista Trasera / Lateral" };
                } else {
                  veh.modal = { kind: "photo_source", side };
                }
                render();
              }
              return;
            }

            if (e.target.closest("#jp-veh-viewer-change") && state.veh?.photoViewer) {
              const side = state.veh.photoViewer.side === "rear" ? "rear" : "front";
              state.veh.photoViewer = null;
              state.veh.modal = { kind: "photo_source", side };
              render();
              return;
            }

            if (e.target.closest("#jp-veh-photo-from-cam") && state.veh?.modal?.kind === "photo_source") {
              const prop = state.veh.modal.side === "rear" ? "photoRear" : "photoFront";
              state.veh.modal = null;
              render();
              window.DPPhoneOpenCameraForCallback?.((res) => {
                const url = typeof res === "string" ? res : res?.url || "";
                const v = window.DPMdtVehicles.getSelected(state);
                if (v && url && !isVideoMediaUrl(url)) {
                  v[prop] = url;
                  saveVehNow(v);
                  render();
                }
              }, { mode: "photo", onlyPhotos: true });
              return;
            }

            if (e.target.closest("#jp-veh-photo-from-gal") && state.veh?.modal?.kind === "photo_source") {
              const side = state.veh.modal.side === "rear" ? "rear" : "front";
              const prop = side === "rear" ? "photoRear" : "photoFront";
              state.veh.modal = null;
              render();
              window.DPPhoneOpenGalleryPicker?.(
                (url) => {
                  const v = window.DPMdtVehicles.getSelected(state);
                  if (v && url && !isVideoMediaUrl(url)) {
                    v[prop] = url;
                    saveVehNow(v);
                    render();
                  }
                },
                { mediaType: "photo", type: "photo", onlyPhotos: true, allowVideo: false },
              );
              return;
            }

            if (e.target.closest("#jp-veh-photo-from-url") && state.veh?.modal?.kind === "photo_source") {
              const v = window.DPMdtVehicles.getSelected(state);
              const side = state.veh.modal.side === "rear" ? "rear" : "front";
              state.veh.modal = {
                kind: "photo_url",
                side,
                currentUrl: v ? (side === "rear" ? v.photoRear : v.photoFront) : "",
              };
              render();
              return;
            }

            const vehStolenBtn = e.target.closest("[data-jp-veh-stolen]");
            if (vehStolenBtn) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v) {
                v.stolen = vehStolenBtn.dataset.jpVehStolen === "1";
                saveVehNow(v);
                render();
              }
              return;
            }

            const vehImpBtn = e.target.closest("[data-jp-veh-impounded]");
            if (vehImpBtn) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v) {
                v.impounded = vehImpBtn.dataset.jpVehImpounded === "1";
                saveVehNow(v);
                render();
              }
              return;
            }

            if (e.target.closest("#jp-veh-open-tags")) {
              window.DPMdtVehicles.ensureState(state).modal = { kind: "tags" };
              render();
              return;
            }

            const vehToggleTag = e.target.closest("[data-jp-veh-toggle-tag]");
            if (vehToggleTag) {
              const v = window.DPMdtVehicles.getSelected(state);
              const tag = vehToggleTag.dataset.jpVehToggleTag || "";
              if (v && tag) {
                v.tags = Array.isArray(v.tags) ? v.tags : [];
                const idx = v.tags.indexOf(tag);
                if (idx >= 0) v.tags.splice(idx, 1);
                else v.tags.push(tag);
                saveVehNow(v);
                render();
              }
              return;
            }

            if (e.target.closest("#jp-veh-edit-loc")) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v) {
                window.DPMdtVehicles.ensureState(state).modal = {
                  kind: "edit_loc",
                  insuranceStatus: v.insuranceStatus || "Vigente",
                  itvStatus: v.itvStatus || "Vigente",
                };
                render();
              }
              return;
            }

            if (e.target.closest("#jp-veh-add-inv")) {
              window.DPMdtVehicles.ensureState(state).modal = {
                kind: "add_inv",
                invType: window.DPMdtVehicles.INVOLVEMENT_TYPES[0],
              };
              render();
              return;
            }
            if (e.target.closest("#jp-veh-add-fine")) {
              window.DPMdtVehicles.ensureState(state).modal = { kind: "add_fine" };
              render();
              return;
            }
            if (e.target.closest("#jp-veh-add-radar")) {
              window.DPMdtVehicles.ensureState(state).modal = { kind: "add_radar" };
              render();
              return;
            }
            if (e.target.closest("#jp-veh-add-impound")) {
              window.DPMdtVehicles.ensureState(state).modal = { kind: "add_impound" };
              render();
              return;
            }
            if (e.target.closest("#jp-veh-add-note")) {
              window.DPMdtVehicles.ensureState(state).modal = { kind: "add_note" };
              render();
              return;
            }

            const vehDelInv = e.target.closest("[data-jp-veh-del-inv]");
            if (vehDelInv) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v && Array.isArray(v.involvements)) {
                v.involvements.splice(Number(vehDelInv.dataset.jpVehDelInv), 1);
                saveVehNow(v);
                render();
              }
              return;
            }
            const vehDelFine = e.target.closest("[data-jp-veh-del-fine]");
            if (vehDelFine) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v && Array.isArray(v.fines)) {
                v.fines.splice(Number(vehDelFine.dataset.jpVehDelFine), 1);
                saveVehNow(v);
                render();
              }
              return;
            }
            const vehDelRadar = e.target.closest("[data-jp-veh-del-radar]");
            if (vehDelRadar) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v && Array.isArray(v.radars)) {
                v.radars.splice(Number(vehDelRadar.dataset.jpVehDelRadar), 1);
                saveVehNow(v);
                render();
              }
              return;
            }
            const vehDelImpound = e.target.closest("[data-jp-veh-del-impound]");
            if (vehDelImpound) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v && Array.isArray(v.impounds)) {
                v.impounds.splice(Number(vehDelImpound.dataset.jpVehDelImpound), 1);
                saveVehNow(v);
                render();
              }
              return;
            }
            const vehDelNote = e.target.closest("[data-jp-veh-del-note]");
            if (vehDelNote) {
              const v = window.DPMdtVehicles.getSelected(state);
              if (v && Array.isArray(v.notes)) {
                v.notes.splice(Number(vehDelNote.dataset.jpVehDelNote), 1);
                saveVehNow(v);
                render();
              }
              return;
            }
          }

          // ---- MIS CAPTURAS MDT (EXPEDIENTE PERSONAL DEL AGENTE) ----
          if (window.DPMdtCaptures) {
            const syncCapDraft = () => {
              const cm = state.cap?.createModal;
              if (!cm) return;
              cm.suspectName = root.querySelector("#jp-cap-suspect")?.value ?? cm.suspectName;
              cm.suspectCid = root.querySelector("#jp-cap-cid")?.value ?? cm.suspectCid;
              cm.months = root.querySelector("#jp-cap-months")?.value ?? cm.months;
              cm.fine = root.querySelector("#jp-cap-fine")?.value ?? cm.fine;
              cm.cell = root.querySelector("#jp-cap-cell")?.value ?? cm.cell;
              cm.plate = root.querySelector("#jp-cap-plate")?.value ?? cm.plate;
              cm.reportId = root.querySelector("#jp-cap-rep")?.value ?? cm.reportId;
              cm.items = root.querySelector("#jp-cap-items")?.value ?? cm.items;
              cm.weapons = root.querySelector("#jp-cap-weapons")?.value ?? cm.weapons;
              cm.notes = root.querySelector("#jp-cap-notes")?.value ?? cm.notes;
              cm.photoUrl = root.querySelector("#jp-cap-photo-url")?.value ?? cm.photoUrl;
            };

            const capTabBtn = e.target.closest("[data-jp-cap-tab]");
            if (capTabBtn) {
              window.DPMdtCaptures.ensureState(state).tab = capTabBtn.dataset.jpCapTab || "all";
              render();
              return;
            }

            if (e.target.closest("#jp-cap-open-create")) {
              window.DPMdtCaptures.ensureState(state).createModal = {
                suspectName: "",
                suspectCid: "",
                months: "",
                fine: "",
                cell: "",
                plate: "",
                reportId: "",
                items: "",
                weapons: "",
                notes: "",
                photoUrl: "",
              };
              render();
              return;
            }

            if (e.target.id === "jp-cap-create-backdrop" || e.target.closest("#jp-cap-create-cancel")) {
              if (state.cap) state.cap.createModal = null;
              render();
              return;
            }

            if (e.target.id === "jp-cap-viewer-backdrop") {
              if (state.cap) state.cap.photoViewer = null;
              render();
              return;
            }

            const capViewPhoto = e.target.closest("[data-jp-cap-view-photo]");
            if (capViewPhoto) {
              const url = capViewPhoto.dataset.jpCapViewPhoto || "";
              if (url) {
                window.DPMdtCaptures.ensureState(state).photoViewer = {
                  url,
                  title: capViewPhoto.dataset.jpCapViewTitle || "Fotografía de captura",
                  sub: capViewPhoto.dataset.jpCapViewSub || "EVIDENCIA FOTOGRÁFICA",
                };
                render();
              }
              return;
            }

            if (e.target.closest("#jp-cap-photo-cam") && state.cap?.createModal) {
              syncCapDraft();
              window.DPPhoneOpenCameraForCallback?.((res) => {
                const url = typeof res === "string" ? res : res?.url || "";
                if (state.cap?.createModal && url && !isVideoMediaUrl(url)) {
                  state.cap.createModal.photoUrl = url;
                  render();
                }
              }, { mode: "photo", onlyPhotos: true });
              return;
            }

            if (e.target.closest("#jp-cap-photo-gal") && state.cap?.createModal) {
              syncCapDraft();
              window.DPPhoneOpenGalleryPicker?.(
                (url) => {
                  if (state.cap?.createModal && url && !isVideoMediaUrl(url)) {
                    state.cap.createModal.photoUrl = url;
                    render();
                  }
                },
                { mediaType: "photo", type: "photo", onlyPhotos: true, allowVideo: false },
              );
              return;
            }

            if (e.target.closest("#jp-cap-photo-clear") && state.cap?.createModal) {
              syncCapDraft();
              state.cap.createModal.photoUrl = "";
              render();
              return;
            }

            const capDelBtn = e.target.closest("[data-jp-cap-del]");
            if (capDelBtn) {
              const id = Number(capDelBtn.dataset.jpCapDel);
              if (id > 0) {
                await jpCall("jobPortalDeleteRecord", { id });
                await refreshPortalData();
              }
              return;
            }

            const capGotoCit = e.target.closest("[data-jp-cap-goto-cit]");
            if (capGotoCit) {
              const targetCid = capGotoCit.dataset.jpCapGotoCit || "";
              if (targetCid && window.DPMdtCitizens) {
                const cit = window.DPMdtCitizens.ensureState(state);
                cit.selectedCid = targetCid;
                cit.viewMode = "list";
                state.activeView = "citizens";
                render();
              }
              return;
            }

            const capGotoVeh = e.target.closest("[data-jp-cap-goto-veh]");
            if (capGotoVeh) {
              const targetPlate = capGotoVeh.dataset.jpCapGotoVeh || "";
              if (targetPlate && window.DPMdtVehicles) {
                const veh = window.DPMdtVehicles.ensureState(state);
                veh.selectedPlate = targetPlate.toUpperCase();
                veh.viewMode = "list";
                state.activeView = "vehicles";
                render();
              }
              return;
            }

            const capGotoRep = e.target.closest("[data-jp-cap-goto-rep]");
            if (capGotoRep) {
              const repId = Number(capGotoRep.dataset.jpCapGotoRep);
              if (repId > 0) {
                state.repSelectedId = repId;
                state.repGridDetailOpen = true;
                state.activeView = "reports";
                render();
              }
              return;
            }
          }

          // ---- MULTAS Y DEUDORES MDT (RANKING AGRUPADO POR PERSONA) ----
          if (window.DPMdtFines) {
            const finFilterBtn = e.target.closest("[data-jp-fin-filter]");
            if (finFilterBtn) {
              window.DPMdtFines.ensureState(state).filter = finFilterBtn.dataset.jpFinFilter || "pending";
              render();
              return;
            }
            const finExpBtn = e.target.closest("[data-jp-fin-expand]");
            if (finExpBtn) {
              const fin = window.DPMdtFines.ensureState(state);
              const cid = finExpBtn.dataset.jpFinExpand || "";
              fin.expandedCid = fin.expandedCid === cid ? "" : cid;
              render();
              return;
            }
            const finGotoCit = e.target.closest("[data-jp-fin-goto-cit]");
            if (finGotoCit) {
              const cid = finGotoCit.dataset.jpFinGotoCit || "";
              if (cid && window.DPMdtCitizens) {
                const cit = window.DPMdtCitizens.ensureState(state);
                cit.selectedCid = cid;
                cit.viewMode = "list";
                state.activeView = "citizens";
                render();
              }
              return;
            }
            const finWantedBtn = e.target.closest("[data-jp-fin-toggle-wanted]");
            if (finWantedBtn) {
              const cid = finWantedBtn.dataset.jpFinToggleWanted || "";
              const c = (state.cit?.list || []).find((x) => x.citizenid === cid);
              if (c) {
                c.wanted = !c.wanted;
                jpCall("mdtSaveCitizenProfile", c).catch(() => {});
                render();
              }
              return;
            }
            if (e.target.closest("#jp-fin-open-emit")) {
              window.DPMdtFines.ensureState(state).modal = { kind: "emit", citQuery: "" };
              render();
              return;
            }
            const finEmitPick = e.target.closest("[data-jp-fin-emit-pick]");
            if (finEmitPick) {
              window.DPMdtFines.ensureState(state).modal = {
                kind: "add",
                cid: finEmitPick.dataset.jpFinEmitPick || "",
                concept: "",
                amount: "",
                months: 0,
                artQuery: "",
              };
              render();
              return;
            }
            const finAddBtn = e.target.closest("[data-jp-fin-add]");
            if (finAddBtn) {
              window.DPMdtFines.ensureState(state).modal = {
                kind: "add",
                cid: finAddBtn.dataset.jpFinAdd || "",
                concept: "",
                amount: "",
                months: 0,
                artQuery: "",
              };
              render();
              return;
            }
            const finFillArt = e.target.closest("[data-jp-fin-fill-art]");
            if (finFillArt && state.fin?.modal?.kind === "add") {
              const art = (window.DP_PENAL_CODE?.articles || []).find((a) => String(a.article) === String(finFillArt.dataset.jpFinFillArt));
              if (art) {
                state.fin.modal.concept = `Art. ${art.article} · ${art.title}`;
                state.fin.modal.amount = Number(art.fine) || 0;
                state.fin.modal.months = Number(art.months) || 0;
                state.fin.modal.artQuery = "";
                render();
              }
              return;
            }
            const finEditBtn = e.target.closest("[data-jp-fin-edit]");
            if (finEditBtn) {
              const cid = finEditBtn.dataset.jpFinEdit || "";
              const fid = finEditBtn.dataset.jpFinId || "";
              const src = finEditBtn.dataset.jpFinSrc || "citizen";
              const plate = finEditBtn.dataset.jpFinPlate || "";
              if (src === "vehicle") {
                const v = (state.veh?.list || []).find((x) => x.plate === plate);
                const f = (v?.fines || []).find((x, i) => String(x.id || `vf-${plate}-${i}`) === String(fid));
                if (f) {
                  window.DPMdtFines.ensureState(state).modal = {
                    kind: "edit",
                    cid,
                    fineId: fid,
                    source: "vehicle",
                    plate,
                    concept: f.reason || "",
                    amount: Number(f.amount) || 0,
                    months: 0,
                  };
                  render();
                }
              } else {
                const c = (state.cit?.list || []).find((x) => x.citizenid === cid);
                const f = (c?.fines || []).find((x, i) => String(x.id || `cf-${i}`) === String(fid));
                if (f) {
                  window.DPMdtFines.ensureState(state).modal = {
                    kind: "edit",
                    cid,
                    fineId: fid,
                    source: "citizen",
                    plate: "",
                    concept: f.concept || "",
                    amount: Number(f.amount) || 0,
                    months: Number(f.months) || 0,
                  };
                  render();
                }
              }
              return;
            }
            const finDelBtn = e.target.closest("[data-jp-fin-del]");
            if (finDelBtn) {
              const cid = finDelBtn.dataset.jpFinDel || "";
              const fid = finDelBtn.dataset.jpFinId || "";
              const src = finDelBtn.dataset.jpFinSrc || "citizen";
              const plate = finDelBtn.dataset.jpFinPlate || "";
              if (src === "vehicle") {
                const v = (state.veh?.list || []).find((x) => x.plate === plate);
                if (v && Array.isArray(v.fines)) {
                  const idx = v.fines.findIndex((x, i) => String(x.id || `vf-${plate}-${i}`) === String(fid));
                  if (idx >= 0) {
                    v.fines.splice(idx, 1);
                    if (window.DPMdtVehicles) jpCall("mdtSaveVehicleProfile", window.DPMdtVehicles.getPayload(v)).catch(() => {});
                    render();
                  }
                }
              } else {
                const c = (state.cit?.list || []).find((x) => x.citizenid === cid);
                if (c && Array.isArray(c.fines)) {
                  const idx = c.fines.findIndex((x, i) => String(x.id || `cf-${i}`) === String(fid));
                  if (idx >= 0) {
                    c.fines.splice(idx, 1);
                    jpCall("mdtSaveCitizenProfile", c).catch(() => {});
                    render();
                  }
                }
              }
              return;
            }
            if ((e.target.id === "jp-fin-modal-backdrop" || e.target.closest("#jp-fin-modal-cancel")) && state.fin) {
              state.fin.modal = null;
              render();
              return;
            }
          }

          // ---- ARMERÍA / EQUIPAMIENTO MDT ----
          if (window.DPMdtArmory) {
            const armSel = e.target.closest("[data-jp-arm-select]");
            if (armSel) {
              window.DPMdtArmory.ensureState(state).selectedCid = armSel.dataset.jpArmSelect || "";
              render();
              return;
            }
            if (e.target.closest("#jp-arm-select-me")) {
              const myCid = state.account?.citizenid || "";
              if (myCid) {
                window.DPMdtArmory.ensureState(state).selectedCid = myCid;
                render();
              }
              return;
            }
            const armOvBtn = e.target.closest("[data-jp-arm-ov]");
            if (armOvBtn) {
              const arm = window.DPMdtArmory.ensureState(state);
              arm.modal = {
                kind: "override",
                cid: arm.selectedCid,
                itemKey: armOvBtn.dataset.jpArmOv || "",
                itemLabel: armOvBtn.dataset.jpArmLbl || "",
                curMax: Number(armOvBtn.dataset.jpArmMax) || 0,
              };
              render();
              return;
            }
            const armMarkBtn = e.target.closest("[data-jp-arm-mark]");
            if (armMarkBtn) {
              const arm = window.DPMdtArmory.ensureState(state);
              arm.modal = {
                kind: "mark",
                cid: arm.selectedCid,
                itemKey: armMarkBtn.dataset.jpArmMark || "",
                itemLabel: armMarkBtn.dataset.jpArmLbl || "",
              };
              render();
              return;
            }
            const armResetBtn = e.target.closest("[data-jp-arm-reset]");
            if (armResetBtn) {
              const arm = window.DPMdtArmory.ensureState(state);
              arm.modal = {
                kind: "reset",
                cid: arm.selectedCid,
                assignedId: armResetBtn.dataset.jpArmReset || "",
                itemLabel: armResetBtn.dataset.jpArmLbl || "",
              };
              render();
              return;
            }
            if ((e.target.id === "jp-arm-modal-backdrop" || e.target.closest("#jp-arm-modal-cancel")) && state.arm) {
              state.arm.modal = null;
              render();
              return;
            }
          }

          // ---- RADARES DE VELOCIDAD MDT ----
          if (window.DPMdtRadars) {
            const rdrGps = e.target.closest("[data-jp-rdr-gps]");
            if (rdrGps) {
              const r = (window.DPMdtRadars.DEMO_RADARS || []).find((x) => x.id === rdrGps.dataset.jpRdrGps);
              if (r && r.coords) {
                jpCall("jobPortalSetBlip", { x: r.coords.x, y: r.coords.y, z: r.coords.z, label: r.name }).catch(() => {});
              }
              return;
            }
            const rdrSel = e.target.closest("[data-jp-rdr-select]");
            if (rdrSel) {
              window.DPMdtRadars.ensureState(state).selectedRadarId = rdrSel.dataset.jpRdrSelect || "ALL";
              render();
              return;
            }
            const rdrFilt = e.target.closest("[data-jp-rdr-filter]");
            if (rdrFilt) {
              window.DPMdtRadars.ensureState(state).filter = rdrFilt.dataset.jpRdrFilter || "all";
              render();
              return;
            }
            const rdrGotoCit = e.target.closest("[data-jp-rdr-goto-cit]");
            if (rdrGotoCit) {
              const cid = rdrGotoCit.dataset.jpRdrGotoCit || "";
              if (cid && window.DPMdtCitizens) {
                const cit = window.DPMdtCitizens.ensureState(state);
                cit.selectedCid = cid;
                cit.viewMode = "list";
                state.activeView = "citizens";
                render();
              }
              return;
            }
            const rdrGotoVeh = e.target.closest("[data-jp-rdr-goto-veh]");
            if (rdrGotoVeh) {
              const plate = rdrGotoVeh.dataset.jpRdrGotoVeh || "";
              if (plate && window.DPMdtVehicles) {
                const veh = window.DPMdtVehicles.ensureState(state);
                veh.selectedPlate = plate.toUpperCase();
                veh.viewMode = "list";
                state.activeView = "vehicles";
                render();
              }
              return;
            }
          }

          // ---- INICIO MDT (DASHBOARD EJECUTIVO) ----
          if (window.DPMdtHome) {
            const homeAct = e.target.closest("[data-jp-home-action]");
            if (homeAct) {
              const act = homeAct.dataset.jpHomeAction;
              if (act === "register_citizen" && window.DPMdtCitizens) {
                const cit = window.DPMdtCitizens.ensureState(state);
                cit.modal = { kind: "register", citizenid: "", fullName: "", phone: "", birthdate: "", nationality: "Estadounidense", gender: "Masculino" };
                state.activeView = "citizens";
                render();
              } else if (act === "new_report") {
                state.activeView = "reports";
                state.repModal = { kind: "create", title: "", location: "", incidentDate: "", summary: "" };
                render();
              } else if (act === "emit_fine" && window.DPMdtFines) {
                window.DPMdtFines.ensureState(state).modal = { kind: "emit", citQuery: "" };
                state.activeView = "fines";
                render();
              } else if (act === "new_capture" && window.DPMdtCaptures) {
                window.DPMdtCaptures.ensureState(state).createModal = {
                  title: "",
                  targetName: "",
                  targetCid: "",
                  location: "",
                  jailMonths: 0,
                  fineAmount: 0,
                  seizedItems: "",
                  notes: "",
                  photoUrl: "",
                };
                state.activeView = "captures";
                render();
              }
              return;
            }
            const revBtn = e.target.closest("[data-jp-home-rev]");
            if (revBtn) {
              window.DPMdtHome.ensureState(state).revPeriod = revBtn.dataset.jpHomeRev || "7d";
              render();
              return;
            }
            const workBtn = e.target.closest("[data-jp-home-work]");
            if (workBtn) {
              window.DPMdtHome.ensureState(state).workPeriod = workBtn.dataset.jpHomeWork || "week";
              render();
              return;
            }
            const homeNav = e.target.closest("[data-jp-home-nav]");
            if (homeNav) {
              state.activeView = homeNav.dataset.jpHomeNav || "home";
              render();
              return;
            }
            const homeCit = e.target.closest("[data-jp-home-goto-cit]");
            if (homeCit) {
              const cid = homeCit.dataset.jpHomeGotoCit || "";
              if (cid && window.DPMdtCitizens) {
                const cit = window.DPMdtCitizens.ensureState(state);
                cit.selectedCid = cid;
                cit.viewMode = "list";
                state.activeView = "citizens";
                render();
              }
              return;
            }
            const homeStaff = e.target.closest("[data-jp-home-goto-staff]");
            if (homeStaff) {
              const cid = homeStaff.dataset.jpHomeGotoStaff || "";
              if (cid) {
                state.selectedStaffCid = cid;
                if (state.home) state.home.modal = null;
                state.activeView = "staff_manage";
                render();
              }
              return;
            }
            if (e.target.closest("#jp-home-open-all-staff")) {
              window.DPMdtHome.ensureState(state).modal = "all_staff";
              render();
              return;
            }
            if (e.target.closest("#jp-home-open-clock-hist")) {
              const hm = window.DPMdtHome.ensureState(state);
              hm.modal = "clock_history";
              hm.clockPage = 1;
              render();
              return;
            }
            if (e.target.closest("#jp-home-clock-prev")) {
              const hm = window.DPMdtHome.ensureState(state);
              hm.clockPage = Math.max(1, (Number(hm.clockPage) || 1) - 1);
              render();
              return;
            }
            if (e.target.closest("#jp-home-clock-next")) {
              const hm = window.DPMdtHome.ensureState(state);
              hm.clockPage = (Number(hm.clockPage) || 1) + 1;
              render();
              return;
            }
            if (e.target.id === "jp-home-modal-backdrop" && state.home) {
              state.home.modal = null;
              render();
              return;
            }
          }

          // ---- DIVISIONES ESPECIALES (METRO / DETECTIVES / FIB) ----
          if (window.DPMdtSpecialDivisions) {
            const sdivSel = e.target.closest("[data-jp-sdiv-select]");
            if (sdivSel) {
              window.DPMdtSpecialDivisions.ensureState(state).selectedId = Number(sdivSel.dataset.jpSdivSelect) || null;
              render();
              return;
            }
            const sdivCreate = e.target.closest("[data-jp-sdiv-open-create]");
            if (sdivCreate) {
              const cat = sdivCreate.dataset.jpSdivOpenCreate || state.activeView;
              const cfg = window.DPMdtSpecialDivisions.DIV_CONFIG[cat] || window.DPMdtSpecialDivisions.DIV_CONFIG.special_ops;
              window.DPMdtSpecialDivisions.ensureState(state).modal = {
                cat,
                title: "",
                status: cfg.statuses[0],
                f1: "",
                f2: "",
                f3: "",
                body: "",
                checks: [],
              };
              render();
              return;
            }
            const sdivCk = e.target.closest("[data-jp-sdiv-toggle-ck]");
            if (sdivCk && state.sdiv?.modal) {
              const ck = sdivCk.dataset.jpSdivToggleCk || "";
              const m = state.sdiv.modal;
              m.title = root.querySelector("#jp-sdiv-title")?.value ?? m.title;
              m.f1 = root.querySelector("#jp-sdiv-f1")?.value ?? m.f1;
              m.f2 = root.querySelector("#jp-sdiv-f2")?.value ?? m.f2;
              m.f3 = root.querySelector("#jp-sdiv-f3")?.value ?? m.f3;
              m.body = root.querySelector("#jp-sdiv-body")?.value ?? m.body;
              m.checks = Array.isArray(m.checks) ? m.checks : [];
              const idx = m.checks.indexOf(ck);
              if (idx >= 0) m.checks.splice(idx, 1);
              else m.checks.push(ck);
              render();
              return;
            }
            const sdivDel = e.target.closest("[data-jp-sdiv-del]");
            if (sdivDel && state.account) {
              const id = Number(sdivDel.dataset.jpSdivDel);
              if (id) {
                const res = await jpCall("jobPortalDeleteRecord", {
                  portal: portalKey,
                  jobName: state.account.jobName,
                  id,
                });
                if (res?.ok) {
                  if (state.sdiv && Number(state.sdiv.selectedId) === id) state.sdiv.selectedId = null;
                  await refreshPortalData();
                }
              }
              return;
            }
            if ((e.target.id === "jp-sdiv-modal-backdrop" || e.target.closest("#jp-sdiv-modal-cancel")) && state.sdiv) {
              state.sdiv.modal = null;
              render();
              return;
            }
          }

          // ---- MI PERFIL (PESTAÑAS, CÁMARA Y GALERÍA SOLO FOTOS) ----
          const profTabBtn = e.target.closest("[data-jp-prof-tab]");
          if (profTabBtn) {
            state.profileTab = profTabBtn.dataset.jpProfTab || "overview";
            state.authError = "";
            state.authSuccess = "";
            render();
            return;
          }
          if (e.target.closest("#jp-myprof-cam")) {
            window.DPPhoneOpenCameraForCallback?.(
              (res) => {
                const url = typeof res === "string" ? res : res?.url || "";
                if (url && !isVideoMediaUrl(url)) {
                  state.profileDraftAvatar = url;
                  render();
                }
              },
              { mode: "photo", onlyPhotos: true },
            );
            return;
          }
          if (e.target.closest("#jp-myprof-gal")) {
            window.DPPhoneOpenGalleryPicker?.(
              (res) => {
                const url = typeof res === "string" ? res : res?.url || "";
                if (url && !isVideoMediaUrl(url)) {
                  state.profileDraftAvatar = url;
                  render();
                }
              },
              { onlyPhotos: true },
            );
            return;
          }

          // ---- JEFATURA Y COMANDANCIA MDT ----
          if (window.DPMdtBoss) {
            const reloadBoss = async (feedbackMsg) => {
              const boss = window.DPMdtBoss.ensureState(state);
              if (feedbackMsg) boss.feedback = feedbackMsg;
              const res = await jpCall("mdtBossBootstrap", {});
              if (res && res.ok) {
                boss.perms = res.perms || null;
                boss.grades = Array.isArray(res.grades) ? res.grades : [];
                boss.balance = Number(res.balance) || 0;
                state.societyBalance = boss.balance;
                boss.statements = Array.isArray(res.statements) ? res.statements : [];
                boss.holds = Array.isArray(res.holds) ? res.holds : [];
                boss.logs = Array.isArray(res.logs) ? res.logs : [];
                boss.onlineCandidates = Array.isArray(res.onlineCandidates) ? res.onlineCandidates : [];
                boss.loaded = true;
              }
              await refreshPortalData();
              render();
            };

            const bossTab = e.target.closest("[data-jp-boss-tab]");
            if (bossTab) {
              const boss = window.DPMdtBoss.ensureState(state);
              boss.tab = bossTab.dataset.jpBossTab || "staff";
              boss.feedback = "";
              render();
              return;
            }
            if (e.target.closest("#jp-boss-refresh")) {
              await reloadBoss("Datos de Jefatura actualizados.");
              return;
            }
            if (e.target.closest("#jp-boss-open-hire")) {
              window.DPMdtBoss.ensureState(state).modal = { kind: "hire", serverId: "", citizenid: "", reason: "" };
              render();
              return;
            }
            const pickHire = e.target.closest("[data-jp-boss-pick-hire]");
            if (pickHire && state.boss?.modal?.kind === "hire") {
              state.boss.modal.serverId = pickHire.dataset.jpBossPickHire || "";
              state.boss.modal.citizenid = pickHire.dataset.jpBossPickCid || "";
              render();
              return;
            }
            const bossOpen = e.target.closest("[data-jp-boss-open]");
            if (bossOpen) {
              const kind = bossOpen.dataset.jpBossOpen;
              const boss = window.DPMdtBoss.ensureState(state);
              boss.modal = {
                kind,
                citizenid: bossOpen.dataset.jpBossCid || "",
                targetName: bossOpen.dataset.jpBossName || "",
                grade: Number(bossOpen.dataset.jpBossGrade || 0),
                amount: bossOpen.dataset.jpBossPay || "",
                cycles: 2,
                onlyOnDuty: true,
                reason: "",
              };
              render();
              return;
            }
            const dutyModeBtn = e.target.closest("[data-jp-boss-duty-mode]");
            if (dutyModeBtn && state.boss?.modal?.kind === "bonus_all") {
              state.boss.modal.onlyOnDuty = dutyModeBtn.dataset.jpBossDutyMode === "1";
              render();
              return;
            }
            const liftBtn = e.target.closest("[data-jp-boss-lift-hold]");
            if (liftBtn) {
              const res = await jpCall("mdtBossAction", {
                action: "lift_hold",
                citizenid: liftBtn.dataset.jpBossLiftHold || "",
                targetName: liftBtn.dataset.jpBossName || "",
              });
              await reloadBoss(res?.message || "Retención actualizada.");
              return;
            }
            if (e.target.closest("#jp-boss-create-grade")) {
              const boss = window.DPMdtBoss.ensureState(state);
              const used = new Set((boss.grades || []).map((g) => Number(g.level)));
              let nextLvl = 1;
              while (used.has(nextLvl) && nextLvl < 50) nextLvl++;
              boss.modal = { kind: "save_grade", isNew: true, grade: nextLvl, gradeName: "", payment: 120, isboss: false };
              render();
              return;
            }
            const editGradeBtn = e.target.closest("[data-jp-boss-edit-grade]");
            if (editGradeBtn) {
              window.DPMdtBoss.ensureState(state).modal = {
                kind: "save_grade",
                isNew: false,
                grade: Number(editGradeBtn.dataset.jpBossEditGrade || 0),
                gradeName: editGradeBtn.dataset.jpBossGname || "",
                payment: Number(editGradeBtn.dataset.jpBossGpay || 0),
                isboss: editGradeBtn.dataset.jpBossGboss === "1",
              };
              render();
              return;
            }
            const bossGradeFlagBtn = e.target.closest("[data-jp-boss-grade-boss]");
            if (bossGradeFlagBtn && state.boss?.modal?.kind === "save_grade") {
              state.boss.modal.gradeName = root.querySelector("#jp-boss-grade-name")?.value ?? state.boss.modal.gradeName;
              state.boss.modal.payment = root.querySelector("#jp-boss-grade-pay")?.value ?? state.boss.modal.payment;
              state.boss.modal.grade = root.querySelector("#jp-boss-grade-lvl")?.value ?? state.boss.modal.grade;
              state.boss.modal.isboss = bossGradeFlagBtn.dataset.jpBossGradeBoss === "1";
              render();
              return;
            }
            const delGradeBtn = e.target.closest("[data-jp-boss-del-grade]");
            if (delGradeBtn) {
              const lvl = Number(delGradeBtn.dataset.jpBossDelGrade);
              const res = await jpCall("mdtBossAction", { action: "delete_grade", grade: lvl });
              await reloadBoss(res?.message || "Rango eliminado.");
              return;
            }
            if (e.target.closest("#jp-boss-reset-armory")) {
              const res = await jpCall("mdtBossAction", {
                action: "reset_armory",
                reason: "Restablecimiento manual desde Jefatura",
              });
              await reloadBoss(res?.message || "Armería restablecida.");
              return;
            }
            if ((e.target.id === "jp-boss-modal-backdrop" || e.target.closest("#jp-boss-modal-cancel")) && state.boss) {
              state.boss.modal = null;
              render();
              return;
            }
          }
          if (e.target.closest("#jp-cit-photo-from-cam") && state.cit?.modal?.kind === "photo_source" && window.DPMdtCitizens) {
            const slot = state.cit.modal.slot === "side" ? "mugshotSide" : "mugshotFront";
            state.cit.modal = null;
            render();
            window.DPPhoneOpenCameraForCallback?.((res) => {
              const url = typeof res === "string" ? res : res?.url || "";
              const c = window.DPMdtCitizens.getSelected(state);
              if (c && url && !isVideoMediaUrl(url)) {
                c[slot] = url;
                syncCitizenPhotoToStaff(c, slot, url);
                saveCitNow(c);
                render();
              }
            }, { mode: "photo", onlyPhotos: true });
            return;
          }
          if (e.target.closest("#jp-cit-photo-from-gal") && state.cit?.modal?.kind === "photo_source" && window.DPMdtCitizens) {
            const slotName = state.cit.modal.slot === "side" ? "side" : "front";
            const slot = slotName === "side" ? "mugshotSide" : "mugshotFront";
            state.cit.modal = null;
            render();
            window.DPPhoneOpenGalleryPicker?.(
              (url) => {
                const c = window.DPMdtCitizens.getSelected(state);
                if (!c || !url) return;
                if (isVideoMediaUrl(url)) {
                  window.DPMdtCitizens.ensureState(state).modal = {
                    kind: "photo_source",
                    slot: slotName,
                    error: "No se permiten vídeos. Selecciona únicamente una fotografía.",
                  };
                  render();
                  return;
                }
                c[slot] = url;
                syncCitizenPhotoToStaff(c, slot, url);
                saveCitNow(c);
                render();
              },
              { mediaType: "photo", type: "photo", onlyPhotos: true, allowVideo: false },
            );
            return;
          }
          if (e.target.closest("#jp-cit-photo-url-save") && state.cit?.modal?.kind === "photo_source" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const url = (root.querySelector("#jp-cit-photo-url-inp")?.value || "").trim();
            const slot = state.cit.modal.slot === "side" ? "mugshotSide" : "mugshotFront";
            if (!url) return;
            if (isVideoMediaUrl(url)) {
              state.cit.modal.error = "No se permiten URLs de vídeo. Introduce únicamente una imagen.";
              render();
              return;
            }
            if (c) {
              c[slot] = url;
              syncCitizenPhotoToStaff(c, slot, url);
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-open-custody") && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            window.DPMdtCitizens.ensureState(state).modal = {
              kind: "custody",
              cell: c?.custody?.cell || window.DPMdtCitizens.CELLS_LIST[0],
            };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-custody-save") && state.cit?.modal?.kind === "custody" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              const rem = Math.max(0, Number(root.querySelector("#jp-cit-cu-rem")?.value) || 0);
              const tot = Math.max(rem, Number(root.querySelector("#jp-cit-cu-tot")?.value) || rem);
              const reason = (root.querySelector("#jp-cit-cu-reason")?.value || "Detención preventiva").trim();
              c.custody = {
                inCustody: true,
                cell: state.cit.modal.cell || window.DPMdtCitizens.CELLS_LIST[0],
                remainingMonths: rem,
                totalMonths: tot,
                reason,
                since: citNowStr(),
                officer: citActorStr(),
              };
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-release-custody") && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.custody = { inCustody: false };
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-open-detention") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = {
              kind: "detention",
              cell: window.DPMdtCitizens.CELLS_LIST[0],
            };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-det-save") && state.cit?.modal?.kind === "detention" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              const months = Math.max(0, Number(root.querySelector("#jp-cit-det-months")?.value) || 0);
              const items = (root.querySelector("#jp-cit-det-items")?.value || "Ninguno").trim();
              const weapons = (root.querySelector("#jp-cit-det-weapons")?.value || "Ninguna").trim();
              const reason = (root.querySelector("#jp-cit-det-reason")?.value || "Detención policial").trim();
              c.detentions.unshift({
                id: `det-${Date.now()}`,
                date: citNowStr(),
                cell: state.cit.modal.cell || window.DPMdtCitizens.CELLS_LIST[0],
                months,
                officer: citActorStr(),
                reason,
                items,
                weapons,
              });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          const citDelDet = e.target.closest("[data-jp-cit-del-det]");
          if (citDelDet && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.detentions = c.detentions.filter((x) => String(x.id) !== String(citDelDet.dataset.jpCitDelDet));
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-open-inv") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "involvement" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-inv-save") && state.cit?.modal?.kind === "involvement" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const incident = (root.querySelector("#jp-cit-inv-inc")?.value || "").trim();
            if (c && incident) {
              c.involvements.unshift({
                id: `inv-${Date.now()}`,
                date: (root.querySelector("#jp-cit-inv-date")?.value || new Date().toISOString().slice(0, 10)).trim(),
                incident,
                role: (root.querySelector("#jp-cit-inv-role")?.value || "Implicado").trim(),
                items: (root.querySelector("#jp-cit-inv-items")?.value || "—").trim(),
                weapons: (root.querySelector("#jp-cit-inv-weapons")?.value || "—").trim(),
              });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          const citDelInv = e.target.closest("[data-jp-cit-del-inv]");
          if (citDelInv && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.involvements = c.involvements.filter((x) => String(x.id) !== String(citDelInv.dataset.jpCitDelInv));
              saveCitNow(c);
              render();
            }
            return;
          }

          if (e.target.closest("#jp-cit-open-charges") && window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            cit.modal = { kind: "charges", query: "", category: "ALL", selected: [] };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-book") && window.DPMdtCitizens) {
            const cit = window.DPMdtCitizens.ensureState(state);
            cit.modal = { kind: "book", plea: "Culpable", lawyer: "", charges: [], timeReduction: 0, fineReduction: 0 };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-note") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "note", title: "", body: "", pinned: false };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-lic") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "license", label: "Licencia de Conducir (B)", expiresAt: "2027-12-31" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-weapon") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "weapon", status: "Registrada" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-test") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "test", testKind: "Alcoholemia", result: "Positivo" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-radar") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "radar" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-prop") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "property", propType: "Vivienda" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-open-tags") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "tags" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-edit-photos") && window.DPMdtCitizens) {
            window.DPMdtCitizens.ensureState(state).modal = { kind: "photos" };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-submodal-cancel") || e.target.id === "jp-cit-submodal-backdrop") {
            if (state.cit) state.cit.modal = null;
            render();
            return;
          }
          const citChCatBtn = e.target.closest("[data-jp-cit-ch-cat]");
          if (citChCatBtn && state.cit?.modal?.kind === "charges") {
            state.cit.modal.category = citChCatBtn.dataset.jpCitChCat || "ALL";
            render();
            return;
          }
          const addPenalChargeToCart = (artCode, mult = 1, mode = "Autor") => {
            if (!state.cit?.modal || state.cit.modal.kind !== "charges" || !window.DPMdtCitizens) return;
            const art = window.DPMdtCitizens.getPenalItems().find((a) => String(a.article) === String(artCode));
            if (!art) return;
            const existing = state.cit.modal.selected.find((x) => String(x.article) === String(art.article) && x.mode === mode);
            if (existing) {
              existing.qty = (Number(existing.qty) || 1) + 1;
            } else {
              state.cit.modal.selected.push({
                article: art.article,
                title: art.title,
                concept: `Art. ${art.article} - ${art.title}${mode !== "Autor" ? ` (${mode})` : ""}`,
                mode,
                type: art.sanctionType || ((Number(art.months) || 0) > 0 ? "Penal" : "Administrativa"),
                fine: Math.round((Number(art.fine) || 0) * mult),
                months: Math.round((Number(art.months) || 0) * mult),
                dangerous: Boolean(art.dangerous),
                licenseImpact: art.licenseImpact || "Ninguna",
                impoundMeasure: art.impoundMeasure || "No aplica",
                qty: 1,
                finePct: 100,
                monthsPct: 100,
              });
            }
          };
          const citQuickAddBtn = e.target.closest("[data-jp-cit-quick-add]");
          if (citQuickAddBtn && state.cit?.modal?.kind === "charges") {
            addPenalChargeToCart(citQuickAddBtn.dataset.jpCitQuickAdd, 1, "Autor");
            render();
            return;
          }
          const citPrevArtEl = e.target.closest("[data-jp-cit-preview-art]");
          if (citPrevArtEl && state.cit?.modal?.kind === "charges") {
            state.cit.modal.previewArticle = citPrevArtEl.dataset.jpCitPreviewArt;
            render();
            return;
          }
          const citAddArtBtn = e.target.closest("[data-jp-cit-add-art]");
          if (citAddArtBtn && state.cit?.modal?.kind === "charges") {
            const artCode = citAddArtBtn.dataset.jpCitAddArt;
            const mult = Number(citAddArtBtn.dataset.jpCitArtMult) || 1;
            const mode = citAddArtBtn.dataset.jpCitArtMode || "Autor";
            addPenalChargeToCart(artCode, mult, mode);
            render();
            return;
          }
          const citQtyInc = e.target.closest("[data-jp-cit-qty-inc]");
          if (citQtyInc && state.cit?.modal?.kind === "charges") {
            const it = state.cit.modal.selected[Number(citQtyInc.dataset.jpCitQtyInc)];
            if (it) it.qty = (Number(it.qty) || 1) + 1;
            render();
            return;
          }
          const citQtyDec = e.target.closest("[data-jp-cit-qty-dec]");
          if (citQtyDec && state.cit?.modal?.kind === "charges") {
            const idx = Number(citQtyDec.dataset.jpCitQtyDec);
            const it = state.cit.modal.selected[idx];
            if (it) {
              it.qty = (Number(it.qty) || 1) - 1;
              if (it.qty <= 0) state.cit.modal.selected.splice(idx, 1);
            }
            render();
            return;
          }
          if (e.target.closest("#jp-cit-ch-clear") && state.cit?.modal?.kind === "charges") {
            state.cit.modal.selected = [];
            render();
            return;
          }
          const citRmChBtn = e.target.closest("[data-jp-cit-rm-charge]");
          if (citRmChBtn && state.cit?.modal?.kind === "charges") {
            state.cit.modal.selected.splice(Number(citRmChBtn.dataset.jpCitRmCharge), 1);
            render();
            return;
          }
          const citSetFinePct = e.target.closest("[data-jp-cit-set-fine-pct]");
          if (citSetFinePct && state.cit?.modal?.kind === "charges") {
            const it = state.cit.modal.selected[Number(citSetFinePct.dataset.jpCitSetFinePct)];
            if (it) it.finePct = Math.max(25, Math.min(100, Number(citSetFinePct.dataset.jpCitPct) || 25));
            render();
            return;
          }
          const citSetMonthsPct = e.target.closest("[data-jp-cit-set-months-pct]");
          if (citSetMonthsPct && state.cit?.modal?.kind === "charges") {
            const it = state.cit.modal.selected[Number(citSetMonthsPct.dataset.jpCitSetMonthsPct)];
            if (it) it.monthsPct = Math.max(25, Math.min(100, Number(citSetMonthsPct.dataset.jpCitPct) || 25));
            render();
            return;
          }
          if (e.target.closest("#jp-cit-charges-to-book") && state.cit?.modal?.kind === "charges") {
            const expanded = [];
            (state.cit.modal.selected || []).forEach((s) => {
              const q = Number(s.qty) || 1;
              const fPct = s.finePct === undefined ? 100 : Number(s.finePct);
              const mPct = s.monthsPct === undefined ? 100 : Number(s.monthsPct);
              const fineFinal = Math.round((Number(s.fine) || 0) * q * (fPct / 100));
              const monthsFinal = Math.round((Number(s.months) || 0) * q * (mPct / 100));
              const tag = fPct !== 100 || mPct !== 100 ? ` [M:${fPct}% / C:${mPct}%]` : "";
              expanded.push({
                concept: `${q > 1 ? `${s.concept} (×${q})` : s.concept}${tag}`,
                fine: fineFinal,
                months: monthsFinal,
              });
            });
            state.cit.modal = { kind: "book", plea: "Culpable", lawyer: "", charges: expanded, timeReduction: 0, fineReduction: 0 };
            render();
            return;
          }
          if (e.target.closest("#jp-cit-charges-save") && state.cit?.modal?.kind === "charges" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              const now = citNowStr();
              const ag = citActorStr();
              let markDanger = false;
              (state.cit.modal.selected || []).forEach((s, idx) => {
                const q = Number(s.qty) || 1;
                const fPct = s.finePct === undefined ? 100 : Number(s.finePct);
                const mPct = s.monthsPct === undefined ? 100 : Number(s.monthsPct);
                const fineFinal = Math.round((Number(s.fine) || 0) * q * (fPct / 100));
                const monthsFinal = Math.round((Number(s.months) || 0) * q * (mPct / 100));
                const tag = fPct !== 100 || mPct !== 100 ? ` [Multa ${fPct}% · Condena ${mPct}%]` : "";
                if (s.dangerous) markDanger = true;
                c.fines.unshift({
                  id: `f-${Date.now()}-${idx}`,
                  concept: `${q > 1 ? `${s.concept} (×${q})` : s.concept}${tag}`,
                  type: s.type || "Penal",
                  amount: fineFinal,
                  months: monthsFinal,
                  agent: ag,
                  date: now,
                  paid: fineFinal <= 0,
                });
              });
              if (markDanger && !c.dangerous) {
                c.dangerous = true;
                if (c.dangerLevel === "Bajo") c.dangerLevel = "Alto";
              }
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-book-confirm") && state.cit?.modal?.kind === "book" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              const m = state.cit.modal;
              const charges = Array.isArray(m.charges) ? m.charges : [];
              const baseFine = charges.reduce((s, x) => s + (Number(x.fine) || 0), 0) || 1500;
              const baseMonths = charges.reduce((s, x) => s + (Number(x.months) || 0), 0) || 15;
              const finalMonths = Math.max(0, Math.round(baseMonths * (1 - (Number(m.timeReduction) || 0) / 100)));
              const finalFine = Math.max(0, Math.round(baseFine * (1 - (Number(m.fineReduction) || 0) / 100)));
              const concept = (root.querySelector("#jp-cit-book-concept")?.value || "Procesamiento penal").trim();
              const lawyer = (root.querySelector("#jp-cit-book-lawyer")?.value || "").trim();
              c.fines.unshift({
                id: `f-${Date.now()}`,
                concept: `${concept} (${m.plea || "Culpable"}${lawyer ? ` · Abog: ${lawyer}` : ""})`,
                type: "Fichaje Penal",
                amount: finalFine,
                months: finalMonths,
                agent: citActorStr(),
                date: citNowStr(),
                paid: false,
              });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          const citDelFine = e.target.closest("[data-jp-cit-del-fine]");
          if (citDelFine && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.fines = c.fines.filter((x) => String(x.id) !== String(citDelFine.dataset.jpCitDelFine));
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-note-save") && state.cit?.modal?.kind === "note" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const title = (root.querySelector("#jp-cit-note-title")?.value || "Nota policial").trim();
            const body = (root.querySelector("#jp-cit-note-body")?.value || "").trim();
            const pinned = Boolean(root.querySelector("#jp-cit-note-pin")?.checked);
            if (c && body) {
              c.notes.unshift({ id: `n-${Date.now()}`, title, body, pinned, author: citActorStr(), date: citNowStr() });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          const citDelNote = e.target.closest("[data-jp-cit-del-note]");
          if (citDelNote && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.notes = c.notes.filter((x) => String(x.id) !== String(citDelNote.dataset.jpCitDelNote));
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-lic-save") && state.cit?.modal?.kind === "license" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const label = state.cit.modal.label || "Licencia";
            const expiresAt = (root.querySelector("#jp-cit-lic-exp")?.value || "").trim();
            if (c) {
              c.licenses.unshift({ key: label.toLowerCase().replace(/\s+/g, "_"), label, status: "active", points: 12, expiresAt });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          const citDelLic = e.target.closest("[data-jp-cit-del-lic]");
          if (citDelLic && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.licenses.splice(Number(citDelLic.dataset.jpCitDelLic), 1);
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-wp-save") && state.cit?.modal?.kind === "weapon" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const model = (root.querySelector("#jp-cit-wp-model")?.value || "").trim();
            const serial = (root.querySelector("#jp-cit-wp-serial")?.value || "SIN-SERIE").trim();
            const caliber = (root.querySelector("#jp-cit-wp-cal")?.value || "9mm").trim();
            if (c && model) {
              c.weapons.unshift({ id: `w-${Date.now()}`, model, serial, caliber, status: state.cit.modal.status || "Registrada", date: citNowStr().slice(0, 10) });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          const citDelWp = e.target.closest("[data-jp-cit-del-weapon]");
          if (citDelWp && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.weapons = c.weapons.filter((x) => String(x.id) !== String(citDelWp.dataset.jpCitDelWeapon));
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-test-save") && state.cit?.modal?.kind === "test" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const value = (root.querySelector("#jp-cit-test-val")?.value || "0.00 g/L").trim();
            if (c) {
              c.tests.unshift({ id: `t-${Date.now()}`, kind: state.cit.modal.testKind || "Alcoholemia", result: state.cit.modal.result || "Positivo", value, agent: citActorStr(), date: citNowStr() });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-rad-save") && state.cit?.modal?.kind === "radar" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const street = (root.querySelector("#jp-cit-rad-street")?.value || "Los Santos").trim();
            const speed = (root.querySelector("#jp-cit-rad-speed")?.value || "140 km/h").trim();
            const limit = (root.querySelector("#jp-cit-rad-limit")?.value || "80 km/h").trim();
            const plate = (root.querySelector("#jp-cit-rad-plate")?.value || "—").trim();
            const amount = Number(root.querySelector("#jp-cit-rad-amt")?.value) || 500;
            if (c) {
              c.radars.unshift({ id: `r-${Date.now()}`, street, speed, limit, plate, amount, date: citNowStr() });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-prop-save") && state.cit?.modal?.kind === "property" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const name = (root.querySelector("#jp-cit-prop-name")?.value || "").trim();
            const address = (root.querySelector("#jp-cit-prop-addr")?.value || "Los Santos").trim();
            if (c && name) {
              c.properties.unshift({ id: `p-${Date.now()}`, name, address, type: state.cit.modal.propType || "Vivienda", status: "Activa" });
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }
          const citToggleTag = e.target.closest("[data-jp-cit-toggle-tag]");
          if (citToggleTag && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const tg = citToggleTag.dataset.jpCitToggleTag;
            if (c && tg) {
              c.tags = c.tags.includes(tg) ? c.tags.filter((x) => x !== tg) : [...c.tags, tg];
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-add-custom-tag") && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            const tg = (root.querySelector("#jp-cit-custom-tag")?.value || "").trim();
            if (c && tg && !c.tags.includes(tg)) {
              c.tags.push(tg);
              saveCitNow(c);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-cit-photos-save") && state.cit?.modal?.kind === "photos" && window.DPMdtCitizens) {
            const c = window.DPMdtCitizens.getSelected(state);
            if (c) {
              c.mugshotFront = (root.querySelector("#jp-cit-photo-front")?.value || "").trim();
              c.mugshotSide = (root.querySelector("#jp-cit-photo-side")?.value || "").trim();
              state.cit.modal = null;
              saveCitNow(c);
              render();
            }
            return;
          }

          // ---- EVENTOS DE RADIO INTERNA (COMPARTIDA LSPD / BCSD / EMS + CONTEXT MENU + TEMPORALES + LOGS) ----
          const emitRadioLog = (payload) => {
            jpCall("radioLogAction", {
              actorCorp: state.rad?.corpKey || "LSPD",
              ...payload,
            }).catch(() => {});
          };
          const findMemberChannel = (radObj, cidStr) => {
            if (!radObj || !cidStr) return null;
            for (const col of radObj.columns || []) {
              for (const c of col.channels || []) {
                if ((c.members || []).some((m) => String(m.cid) === String(cidStr))) return c;
              }
            }
            return null;
          };

          if (state.rad?.ctxMenu && !e.target.closest("#jp-rad-ctx-menu")) {
            state.rad.ctxMenu = null;
            render();
          }
          if (e.target.closest("#jp-rad-open-logs") && window.DPMdtRadios) {
            const rad = window.DPMdtRadios.ensureState(state);
            if (!window.DPMdtRadios.canViewLogs(state.account)) return;
            rad.modal = { kind: "logs", query: "", filter: "all", loading: true, items: [] };
            render();
            const res = await jpCall("radioGetLogs", {});
            if (state.rad?.modal?.kind === "logs") {
              state.rad.modal.loading = false;
              state.rad.modal.items = Array.isArray(res?.logs) ? res.logs : [];
              render();
            }
            return;
          }
          const radLogFilterBtn = e.target.closest("[data-jp-rad-log-filter]");
          if (radLogFilterBtn && state.rad?.modal?.kind === "logs") {
            state.rad.modal.filter = radLogFilterBtn.dataset.jpRadLogFilter || "all";
            render();
            return;
          }
          const radCtxActBtn = e.target.closest("[data-jp-rad-ctx-act]");
          if (radCtxActBtn && state.rad?.ctxMenu && window.DPMdtRadios) {
            const cm = state.rad.ctxMenu;
            const act = radCtxActBtn.dataset.jpRadCtxAct;
            state.rad.ctxMenu = null;
            if (act === "create_temp") {
              state.rad.modal = { kind: "create_temp", colId: cm.colId || state.rad.corpKey, name: "" };
              render();
              setTimeout(() => root.querySelector("#jp-rad-temp-name")?.focus(), 20);
              return;
            }
            if (cm.kind === "member") {
              const ch = cm.chId ? window.DPMdtRadios.findChannel(state.rad, cm.chId) : null;
              const mem = ch?.members?.find((m) => String(m.cid) === String(cm.cid));
              if (ch && mem) {
                const myCid = String(state.account?.citizenid || "ME");
                const isSelf = String(mem.cid) === myCid;
                if (act === "member_kick") {
                  window.DPMdtRadios.kickMember(state, ch.id, mem.cid);
                  if (!state.rad.connectedId) state.radioChannel = "NINGUNO";
                  emitRadioLog({
                    actionType: "leave",
                    isSelf,
                    targetCid: mem.cid,
                    targetName: mem.name,
                    targetBadge: mem.badge || "",
                    targetGrade: mem.grade || "",
                    targetCorp: mem.corp || state.rad.corpKey,
                    fromChannel: ch.name,
                    toChannel: "",
                    toFreq: "",
                    toCorp: "",
                    crossJurisdiction: false,
                  });
                } else if (act === "member_move_to") {
                  state.rad.modal = {
                    kind: "move_member_to",
                    fromChId: ch.id,
                    fromChName: ch.name,
                    member: { ...mem },
                    query: "",
                  };
                  render();
                  setTimeout(() => root.querySelector("#jp-rad-move-ch-q")?.focus(), 20);
                  return;
                } else if (act === "member_toggle_follow") {
                  window.DPMdtRadios.toggleFollow(state, mem);
                  if (state.rad.connectedId) state.radioChannel = state.rad.connectedLabel;
                } else if (act === "member_toggle_mute") {
                  window.DPMdtRadios.toggleMuteMember(state, mem.cid);
                }
              }
              render();
              return;
            }
            const ch = cm.chId ? window.DPMdtRadios.findChannel(state.rad, cm.chId) : null;
            if (ch) {
              if (act === "join") {
                const prevCh = state.rad.connectedId ? window.DPMdtRadios.findChannel(state.rad, state.rad.connectedId) : null;
                if (ch.ownerCorp !== state.rad.corpKey) {
                  state.rad.pendingForeignMove = {
                    chId: ch.id,
                    isSelf: true,
                    fromChId: prevCh?.id || null,
                    fromChName: prevCh?.name || "",
                    target: {
                      cid: state.account?.citizenid || "ME",
                      name: state.account?.displayName || "Agente",
                      badge: state.account?.badgeId || "",
                      grade: state.account?.gradeName || "Agente",
                      corp: state.rad.corpKey,
                    },
                  };
                } else {
                  window.DPMdtRadios.joinChannel(state, ch.id);
                  state.radioChannel = ch.name;
                  emitRadioLog({
                    actionType: "join",
                    isSelf: true,
                    targetCid: state.account?.citizenid || "",
                    targetName: state.account?.displayName || "Agente",
                    targetBadge: state.account?.badgeId || "",
                    targetGrade: state.account?.gradeName || "Agente",
                    targetCorp: state.rad.corpKey,
                    fromChannel: prevCh?.name || "",
                    toChannel: ch.name,
                    toFreq: ch.freq,
                    toCorp: ch.ownerCorp,
                    crossJurisdiction: false,
                  });
                }
              } else if (act === "leave") {
                const prevName = state.rad.connectedLabel || ch.name;
                window.DPMdtRadios.leaveChannel(state);
                state.radioChannel = "NINGUNO";
                emitRadioLog({
                  actionType: "leave",
                  isSelf: true,
                  targetCid: state.account?.citizenid || "",
                  targetName: state.account?.displayName || "Agente",
                  targetBadge: state.account?.badgeId || "",
                  targetGrade: state.account?.gradeName || "Agente",
                  targetCorp: state.rad.corpKey,
                  fromChannel: prevName,
                  toChannel: "",
                  toFreq: "",
                  toCorp: "",
                  crossJurisdiction: false,
                });
              } else if (act === "move_in") {
                state.rad.modal = { kind: "move_in", chId: ch.id, query: "" };
              } else if (act === "kick_out") {
                state.rad.modal = { kind: "kick_out", chId: ch.id };
              } else if (act === "copy_freq") {
                window.dpCopyToClipboard?.(`${ch.freq} MHz (${ch.name})`);
              } else if (act === "toggle_mute") {
                ch.muted = !ch.muted;
              } else if (act === "toggle_collapse") {
                state.rad.collapsed[ch.id] = !state.rad.collapsed[ch.id];
              } else if (act === "clear_ch") {
                window.DPMdtRadios.clearChannel(state, ch.id);
                if (!state.rad.connectedId) state.radioChannel = "NINGUNO";
              }
            }
            render();
            return;
          }
          if (e.target.closest("#jp-rad-temp-save") && state.rad?.modal?.kind === "create_temp" && window.DPMdtRadios) {
            const colId = state.rad.modal.colId || state.rad.corpKey;
            const rawName = (root.querySelector("#jp-rad-temp-name")?.value ?? state.rad.modal.name ?? "").trim();
            if (!rawName) return;
            const finalName = window.DPMdtRadios.resolveUniqueTempName(state.rad, colId, state.rad.corpKey, rawName);
            const freq = window.DPMdtRadios.nextAutoFreq(state.rad, colId, state.rad.corpKey);
            const groupLabel = colId === "SPECIAL" ? `ESPECIALES ${state.rad.corpKey}` : "";
            const res = await jpCall("radioTempCreate", {
              name: finalName,
              colId,
              ownerCorp: state.rad.corpKey,
              freq,
              groupLabel,
            });
            if (res?.ok && res.channel) {
              state.tempRadios = Array.isArray(res.tempRadios) ? res.tempRadios : state.tempRadios;
              state.rad.modal = null;
              window.DPMdtRadios.syncTempChannels(state.rad, state.tempRadios);
              window.DPMdtRadios.joinChannel(state, res.channel.id);
              state.radioChannel = res.channel.name;
              render();
            }
            return;
          }
          const radMoveTargetChBtn = e.target.closest("[data-jp-rad-move-target-ch]");
          if (radMoveTargetChBtn && state.rad?.modal?.kind === "move_member_to" && window.DPMdtRadios) {
            const targetChId = radMoveTargetChBtn.dataset.jpRadMoveTargetCh;
            const targetCh = window.DPMdtRadios.findChannel(state.rad, targetChId);
            const mem = state.rad.modal.member;
            const fromChId = state.rad.modal.fromChId;
            const fromChName = state.rad.modal.fromChName || "";
            if (targetCh && mem) {
              const myCid = String(state.account?.citizenid || "ME");
              const isSelf = String(mem.cid) === myCid;
              const memCorp = String(mem.corp || state.rad.corpKey).toUpperCase();
              const isCross = targetCh.ownerCorp !== memCorp || targetCh.ownerCorp !== state.rad.corpKey;
              state.rad.modal = null;
              if (isCross) {
                state.rad.pendingForeignMove = {
                  chId: targetCh.id,
                  isSelf,
                  fromChId,
                  fromChName,
                  fromDrag: false,
                  target: {
                    cid: mem.cid,
                    name: mem.name || "Agente",
                    badge: mem.badge || "",
                    grade: mem.grade || "Agente",
                    corp: memCorp,
                  },
                };
              } else {
                if (isSelf) {
                  window.DPMdtRadios.joinChannel(state, targetCh.id);
                  state.radioChannel = targetCh.name;
                } else {
                  window.DPMdtRadios.moveAgentToChannel(state, targetCh.id, {
                    citizenid: mem.cid,
                    name: mem.name,
                    badgeId: mem.badge,
                    gradeName: mem.grade,
                    corp: memCorp,
                  });
                  if (state.rad.connectedId) state.radioChannel = state.rad.connectedLabel;
                }
                emitRadioLog({
                  actionType: isSelf ? "join" : "move",
                  isSelf,
                  targetCid: mem.cid,
                  targetName: mem.name || "Agente",
                  targetBadge: mem.badge || "",
                  targetGrade: mem.grade || "",
                  targetCorp: memCorp,
                  fromChannel: fromChName,
                  toChannel: targetCh.name,
                  toFreq: targetCh.freq,
                  toCorp: targetCh.ownerCorp,
                  crossJurisdiction: false,
                });
              }
              render();
            }
            return;
          }
          const radMoveCidBtn = e.target.closest("[data-jp-rad-move-cid]");
          if (radMoveCidBtn && state.rad?.modal?.kind === "move_in" && window.DPMdtRadios) {
            const cid = radMoveCidBtn.dataset.jpRadMoveCid;
            const ag = state.staff.find((s) => String(s.citizenid) === String(cid));
            const targetCh = window.DPMdtRadios.findChannel(state.rad, state.rad.modal.chId);
            if (ag && targetCh) {
              const prevCh = findMemberChannel(state.rad, cid);
              const myCid = String(state.account?.citizenid || "ME");
              const isSelf = String(cid) === myCid;
              const agCorp = state.rad.corpKey;
              state.rad.modal = null;
              if (targetCh.ownerCorp !== agCorp) {
                state.rad.pendingForeignMove = {
                  chId: targetCh.id,
                  isSelf,
                  fromChId: prevCh?.id || null,
                  fromChName: prevCh?.name || "",
                  fromDrag: false,
                  target: {
                    cid: ag.citizenid,
                    name: ag.name || "Agente",
                    badge: ag.badgeId || ag.citizenid,
                    grade: ag.gradeName || "Agente",
                    corp: agCorp,
                  },
                };
              } else {
                window.DPMdtRadios.moveAgentToChannel(state, targetCh.id, ag);
                if (state.rad.connectedId) state.radioChannel = state.rad.connectedLabel;
                emitRadioLog({
                  actionType: isSelf ? "join" : "move",
                  isSelf,
                  targetCid: ag.citizenid,
                  targetName: ag.name || "Agente",
                  targetBadge: ag.badgeId || "",
                  targetGrade: ag.gradeName || "Agente",
                  targetCorp: agCorp,
                  fromChannel: prevCh?.name || "",
                  toChannel: targetCh.name,
                  toFreq: targetCh.freq,
                  toCorp: targetCh.ownerCorp,
                  crossJurisdiction: false,
                });
              }
              render();
            }
            return;
          }
          const radKickCidBtn = e.target.closest("[data-jp-rad-kick-cid]");
          if (radKickCidBtn && state.rad?.modal?.kind === "kick_out" && window.DPMdtRadios) {
            const cid = radKickCidBtn.dataset.jpRadKickCid;
            const ch = window.DPMdtRadios.findChannel(state.rad, state.rad.modal.chId);
            const mem = ch?.members?.find((m) => String(m.cid) === String(cid));
            window.DPMdtRadios.kickMember(state, state.rad.modal.chId, cid);
            if (!state.rad.connectedId) state.radioChannel = "NINGUNO";
            state.rad.modal = null;
            if (mem) {
              emitRadioLog({
                actionType: "leave",
                isSelf: String(cid) === String(state.account?.citizenid || "ME"),
                targetCid: mem.cid,
                targetName: mem.name,
                targetBadge: mem.badge || "",
                targetGrade: mem.grade || "",
                targetCorp: mem.corp || state.rad.corpKey,
                fromChannel: ch?.name || "",
                toChannel: "",
                toFreq: "",
                toCorp: "",
                crossJurisdiction: false,
              });
            }
            render();
            return;
          }
          const radJoinBtn = e.target.closest("[data-jp-rad-join]");
          if (radJoinBtn && window.DPMdtRadios) {
            const rad = window.DPMdtRadios.ensureState(state);
            const chId = radJoinBtn.dataset.jpRadJoin;
            if (rad.connectedId === chId) {
              rad.collapsed[chId] = !rad.collapsed[chId];
              render();
              return;
            }
            const ch = window.DPMdtRadios.findChannel(rad, chId);
            if (ch) {
              const prevCh = rad.connectedId ? window.DPMdtRadios.findChannel(rad, rad.connectedId) : null;
              if (ch.ownerCorp !== rad.corpKey) {
                rad.pendingForeignMove = {
                  chId: ch.id,
                  isSelf: true,
                  fromChId: prevCh?.id || null,
                  fromChName: prevCh?.name || "",
                  fromDrag: false,
                  target: {
                    cid: state.account?.citizenid || "ME",
                    name: state.account?.displayName || "Agente",
                    badge: state.account?.badgeId || "",
                    grade: state.account?.gradeName || "Agente",
                    corp: rad.corpKey,
                  },
                };
                render();
              } else {
                window.DPMdtRadios.joinChannel(state, ch.id);
                state.radioChannel = ch.name;
                emitRadioLog({
                  actionType: "join",
                  isSelf: true,
                  targetCid: state.account?.citizenid || "",
                  targetName: state.account?.displayName || "Agente",
                  targetBadge: state.account?.badgeId || "",
                  targetGrade: state.account?.gradeName || "Agente",
                  targetCorp: rad.corpKey,
                  fromChannel: prevCh?.name || "",
                  toChannel: ch.name,
                  toFreq: ch.freq,
                  toCorp: ch.ownerCorp,
                  crossJurisdiction: false,
                });
                render();
              }
            }
            return;
          }
          if (e.target.closest("#jp-rad-confirm-join") && state.rad?.pendingForeignMove && window.DPMdtRadios) {
            const pending = state.rad.pendingForeignMove;
            const ch = window.DPMdtRadios.findChannel(state.rad, pending.chId);
            if (ch) {
              const tgt = pending.target || {};
              if (pending.isSelf) {
                window.DPMdtRadios.joinChannel(state, ch.id);
                state.radioChannel = ch.name;
              } else {
                window.DPMdtRadios.moveAgentToChannel(state, ch.id, {
                  citizenid: tgt.cid,
                  name: tgt.name,
                  badgeId: tgt.badge,
                  gradeName: tgt.grade,
                  corp: tgt.corp,
                });
              }
              emitRadioLog({
                actionType: pending.isSelf ? "join" : "move",
                isSelf: pending.isSelf === true,
                targetCid: tgt.cid || "",
                targetName: tgt.name || "Agente",
                targetBadge: tgt.badge || "",
                targetGrade: tgt.grade || "",
                targetCorp: tgt.corp || state.rad.corpKey,
                fromChannel: pending.fromChName || "",
                toChannel: ch.name,
                toFreq: ch.freq,
                toCorp: ch.ownerCorp,
                crossJurisdiction: true,
              });
              state.rad.pendingForeignMove = null;
              render();
            }
            return;
          }
          if (
            e.target.closest("#jp-rad-modal-close") ||
            e.target.closest("#jp-rad-modal-close-2") ||
            e.target.id === "jp-rad-modal-backdrop"
          ) {
            if (state.rad) {
              const pending = state.rad.pendingForeignMove;
              // Si se cancela un drag & drop hacia otra jurisdicción, devolver al usuario a su canal anterior
              if (pending?.fromDrag && pending.fromChId && window.DPMdtRadios) {
                const backCh = window.DPMdtRadios.findChannel(state.rad, pending.fromChId);
                if (backCh) {
                  if (pending.isSelf) {
                    window.DPMdtRadios.joinChannel(state, backCh.id);
                    state.radioChannel = backCh.name;
                  } else if (pending.target?.cid) {
                    window.DPMdtRadios.moveAgentToChannel(state, backCh.id, {
                      citizenid: pending.target.cid,
                      name: pending.target.name,
                      badgeId: pending.target.badge,
                      gradeName: pending.target.grade,
                      corp: pending.target.corp,
                    });
                  }
                }
              }
              state.rad.pendingForeignMove = null;
              state.rad.modal = null;
            }
            render();
            return;
          }
          const radToggleBtn = e.target.closest("[data-jp-rad-toggle]");
          if (radToggleBtn && state.rad) {
            const chId = radToggleBtn.dataset.jpRadToggle;
            state.rad.collapsed[chId] = !state.rad.collapsed[chId];
            render();
            return;
          }
          if (e.target.closest("#jp-rad-disconnect") && window.DPMdtRadios) {
            const prevName = state.rad?.connectedLabel || "";
            window.DPMdtRadios.leaveChannel(state);
            state.radioChannel = "NINGUNO";
            if (prevName) {
              emitRadioLog({
                actionType: "leave",
                isSelf: true,
                targetCid: state.account?.citizenid || "",
                targetName: state.account?.displayName || "Agente",
                targetBadge: state.account?.badgeId || "",
                targetGrade: state.account?.gradeName || "Agente",
                targetCorp: state.rad?.corpKey || "LSPD",
                fromChannel: prevName,
                toChannel: "",
                toFreq: "",
                toCorp: "",
                crossJurisdiction: false,
              });
            }
            render();
            return;
          }

          // ---- EVENTOS DE CONDECORACIONES ----
          if (e.target.closest("#jp-dec-open-grant")) {
            if (!window.DPMdtDecorations?.canGrant(state.account)) {
              showToast("Solo los rangos más altos pueden otorgar condecoraciones.");
              return;
            }
            const firstAg = state.staff[0];
            state.decModal = {
              kind: "grant",
              targetLabel: firstAg ? `${firstAg.name} (#${firstAg.badgeId || firstAg.citizenid})` : "",
              medal: window.DPMdtDecorations?.catalog?.[0]?.name || "Medalla al Valor",
              customName: "",
              reason: "",
            };
            render();
            return;
          }
          if (e.target.closest("#jp-dec-grant-save") && state.decModal?.kind === "grant") {
            const targetLabel = state.decModal.targetLabel || "";
            const ag = state.staff.find((s) => `${s.name} (#${s.badgeId || s.citizenid})` === targetLabel) || state.staff[0];
            const medalName =
              state.decModal.medal === "Personalizada"
                ? (root.querySelector("#jp-dec-custom-name")?.value || "").trim()
                : state.decModal.medal;
            const reason = (root.querySelector("#jp-dec-reason")?.value || "").trim();
            if (!ag || !medalName) {
              showToast("Selecciona el oficial y el nombre de la medalla.");
              return;
            }
            const res = await jpCall("jobPortalGrantDecoration", {
              portal: portalKey,
              targetCid: ag.citizenid,
              targetName: ag.name,
              targetBadge: ag.badgeId || ag.citizenid,
              targetGrade: ag.gradeName || "Agente",
              medalName,
              reason,
            });
            if (res?.ok) {
              state.decModal = null;
              showToast(`Condecoración otorgada a ${ag.name}: ${medalName}`);
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo otorgar la condecoración.");
            }
            return;
          }
          const decRevokeBtn = e.target.closest("[data-jp-dec-revoke]");
          if (decRevokeBtn) {
            if (!window.DPMdtDecorations?.canGrant(state.account)) {
              showToast("Solo los rangos más altos pueden revocar condecoraciones.");
              return;
            }
            const id = Number(decRevokeBtn.dataset.jpDecRevoke);
            const res = await jpCall("jobPortalDeleteRecord", { id });
            if (res?.ok) {
              showToast("Condecoración revocada.");
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo revocar.");
            }
            return;
          }
          if (
            e.target.closest("#jp-dec-modal-close") ||
            e.target.closest("#jp-dec-modal-close-2") ||
            e.target.id === "jp-dec-modal-backdrop"
          ) {
            state.decModal = null;
            render();
            return;
          }

          // ---- EVENTOS DE GESTIÓN DE DIVISIONES (TIEMPO REAL) ----
          const divSelBtn = e.target.closest("[data-jp-div-select]");
          if (divSelBtn) {
            state.divSelectedId = Number(divSelBtn.dataset.jpDivSelect);
            state.divDraft = null;
            render();
            return;
          }
          if (e.target.closest("#jp-div-open-create")) {
            state.divModal = { kind: "create", code: "", name: "", description: "" };
            render();
            return;
          }
          if (e.target.closest("#jp-div-create-save")) {
            const code = (root.querySelector("#jp-div-new-code")?.value || "").trim().toUpperCase();
            const name = (root.querySelector("#jp-div-new-name")?.value || "").trim();
            const description = (root.querySelector("#jp-div-new-desc")?.value || "").trim();
            if (!code || !name) {
              showToast("Indica las siglas y el nombre de la división.");
              return;
            }
            const res = await jpCall("jobPortalSaveDivision", {
              portal: portalKey,
              code,
              name,
              description,
              roles: ["Jefe de División", "Supervisor", "Operativo"],
              permissions: [],
              isActive: true,
            });
            if (res?.ok) {
              state.divModal = null;
              state.divSelectedId = Number(res.id) || null;
              state.divDraft = null;
              showToast(`División ${code} creada y sincronizada con Oficiales.`);
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo crear la división.");
            }
            return;
          }
          const divPermBtn = e.target.closest("[data-jp-div-toggle-perm]");
          if (divPermBtn && state.divDraft) {
            const pk = divPermBtn.dataset.jpDivTogglePerm;
            if (pk) {
              const cur = Array.isArray(state.divDraft.permissions) ? state.divDraft.permissions : [];
              state.divDraft.permissions = cur.includes(pk) ? cur.filter((x) => x !== pk) : [...cur, pk];
              render();
            }
            return;
          }
          if (e.target.closest("#jp-div-add-role") && state.divDraft) {
            const inp = root.querySelector("#jp-div-new-role-inp");
            const r = (inp?.value || "").trim().slice(0, 44);
            if (r) {
              const cur = Array.isArray(state.divDraft.roles) ? state.divDraft.roles : [];
              if (!cur.includes(r)) state.divDraft.roles = [...cur, r];
              render();
            }
            return;
          }
          const divDelRoleBtn = e.target.closest("[data-jp-div-del-role]");
          if (divDelRoleBtn && state.divDraft) {
            state.divDraft.roles.splice(Number(divDelRoleBtn.dataset.jpDivDelRole), 1);
            render();
            return;
          }
          if (e.target.closest("#jp-div-toggle-active") && state.divDraft) {
            const nextActive = !state.divDraft.isActive;
            state.divDraft.isActive = nextActive;
            const res = await jpCall("jobPortalSaveDivision", {
              portal: portalKey,
              id: state.divDraft.id,
              code: state.divDraft.code,
              name: state.divDraft.name,
              description: state.divDraft.description,
              roles: state.divDraft.roles,
              permissions: state.divDraft.permissions,
              isActive: nextActive,
            });
            if (res?.ok) {
              state.divDraft = null;
              showToast(nextActive ? "División reactivada en Oficiales." : "División desactivada y retirada de todos los oficiales.");
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo cambiar el estado.");
            }
            return;
          }
          if (e.target.closest("#jp-div-save") && state.divDraft) {
            const code = (root.querySelector("#jp-div-edit-code")?.value ?? state.divDraft.code ?? "").trim().toUpperCase();
            const name = (root.querySelector("#jp-div-edit-name")?.value ?? state.divDraft.name ?? "").trim();
            const description = (root.querySelector("#jp-div-edit-desc")?.value ?? state.divDraft.description ?? "").trim();
            const res = await jpCall("jobPortalSaveDivision", {
              portal: portalKey,
              id: state.divDraft.id,
              code,
              name,
              description,
              roles: state.divDraft.roles,
              permissions: state.divDraft.permissions,
              isActive: state.divDraft.isActive,
            });
            if (res?.ok) {
              state.divDraft = null;
              showToast(`Cambios guardados en ${code} y aplicados en Oficiales.`);
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudieron guardar los cambios.");
            }
            return;
          }
          if (e.target.closest("#jp-div-ask-delete") && state.divDraft) {
            state.divModal = { kind: "confirm_delete" };
            render();
            return;
          }
          if (e.target.closest("#jp-div-confirm-delete") && state.divDraft) {
            const res = await jpCall("jobPortalDeleteDivision", {
              portal: portalKey,
              id: state.divDraft.id,
            });
            if (res?.ok) {
              state.divModal = null;
              state.divSelectedId = null;
              state.divDraft = null;
              showToast("División eliminada y retirada de todos los oficiales.");
              await refreshPortalData();
            } else {
              showToast(res?.message || "No se pudo eliminar la división.");
            }
            return;
          }
          if (e.target.closest("#jp-div-open-add-member") && state.divDraft) {
            const defRole = state.divDraft.roles?.[0] || "Miembro";
            state.divModal = { kind: "add_member", query: "", role: defRole };
            render();
            return;
          }
          const divAssignBtn = e.target.closest("[data-jp-div-assign-cid]");
          if (divAssignBtn && state.divDraft) {
            const cid = divAssignBtn.dataset.jpDivAssignCid;
            const role = state.divModal?.role || state.divDraft.roles?.[0] || "Miembro";
            const res = await jpCall("jobPortalSetDivisionMember", {
              portal: portalKey,
              citizenid: cid,
              code: state.divDraft.code,
              name: state.divDraft.name,
              role,
              assign: true,
            });
            if (res?.ok) {
              state.divModal = null;
              showToast("Oficial asignado a la división.");
              await refreshPortalData();
            }
            return;
          }
          const divRemoveBtn = e.target.closest("[data-jp-div-remove-cid]");
          if (divRemoveBtn && state.divDraft) {
            const cid = divRemoveBtn.dataset.jpDivRemoveCid;
            const res = await jpCall("jobPortalSetDivisionMember", {
              portal: portalKey,
              citizenid: cid,
              code: state.divDraft.code,
              name: state.divDraft.name,
              assign: false,
            });
            if (res?.ok) {
              showToast("Oficial retirado de la división.");
              await refreshPortalData();
            }
            return;
          }
          if (
            e.target.closest("#jp-div-modal-close") ||
            e.target.closest("#jp-div-modal-close-2") ||
            e.target.id === "jp-div-modal-backdrop"
          ) {
            state.divModal = null;
            render();
            return;
          }

          // ---- EVENTOS DE CENTRO DE MANDO / DISPATCH (PREVIEW) ----
          const dspLtab = e.target.closest("[data-jp-dsp-ltab]");
          if (dspLtab && state.dsp) {
            state.dsp.leftTab = dspLtab.dataset.jpDspLtab === "agents" ? "agents" : "calls";
            render();
            return;
          }
          const dspStab = e.target.closest("[data-jp-dsp-status]");
          if (dspStab && state.dsp) {
            state.dsp.statusTab = dspStab.dataset.jpDspStatus || "pending";
            render();
            return;
          }
          const dspCallBtn = e.target.closest("[data-jp-dsp-call]");
          if (dspCallBtn && state.dsp) {
            const cid = Number(dspCallBtn.dataset.jpDspCall);
            state.dsp.selectedCallId = cid;
            state.dsp.selectedUnitCallsign = null;
            const found = state.dsp.calls.find((c) => Number(c.id) === cid);
            if (found) {
              state.dsp.panX = Math.max(-28, Math.min(28, (50 - found.xPct) * 0.65));
              state.dsp.panY = Math.max(-34, Math.min(34, (50 - found.yPct) * 0.65));
            }
            render();
            return;
          }
          const dspUnitBtn = e.target.closest("[data-jp-dsp-unit]");
          if (dspUnitBtn && state.dsp) {
            const cs = dspUnitBtn.dataset.jpDspUnit || "";
            state.dsp.selectedUnitCallsign = cs;
            const u = state.dsp.units.find((x) => x.callsign === cs);
            if (u) {
              state.dsp.panX = Math.max(-28, Math.min(28, (50 - u.xPct) * 0.65));
              state.dsp.panY = Math.max(-34, Math.min(34, (50 - u.yPct) * 0.65));
            }
            render();
            return;
          }
          if (e.target.closest("#jp-dsp-toggle-assign") && state.dsp) {
            const c = state.dsp.calls.find((x) => Number(x.id) === Number(state.dsp.selectedCallId));
            const myCs = state.dsp.corpKey === "BCSD" ? "20-MANDO-00" : "10-MANDO-00";
            if (c) {
              const has = c.assignedUnits.includes(myCs);
              c.assignedUnits = has ? c.assignedUnits.filter((u) => u !== myCs) : [...c.assignedUnits, myCs];
              showToast(has ? `Unidad ${myCs} retirada del aviso #${c.id}` : `Unidad ${myCs} asignada al aviso #${c.id}`);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-dsp-set-gps") && state.dsp) {
            const c = state.dsp.calls.find((x) => Number(x.id) === Number(state.dsp.selectedCallId));
            if (c?.coords) {
              jpCall("jobPortalSetGps", { x: c.coords.x, y: c.coords.y }).catch(() => {});
              showToast(`GPS marcado: ${c.street}`);
            }
            return;
          }
          if (e.target.closest("#jp-dsp-mark-done") && state.dsp) {
            const c = state.dsp.calls.find((x) => Number(x.id) === Number(state.dsp.selectedCallId));
            if (c) {
              c.status = "completed";
              showToast(`Aviso #${c.id} marcado como completado.`);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-dsp-mark-pending") && state.dsp) {
            const c = state.dsp.calls.find((x) => Number(x.id) === Number(state.dsp.selectedCallId));
            if (c) {
              c.status = "pending";
              showToast(`Aviso #${c.id} reabierto.`);
              render();
            }
            return;
          }
          if (e.target.closest("#jp-dsp-mark-omit") && state.dsp) {
            const c = state.dsp.calls.find((x) => Number(x.id) === Number(state.dsp.selectedCallId));
            if (c) {
              c.status = "omitted";
              showToast(`Aviso #${c.id} omitido.`);
              render();
            }
            return;
          }
          const dspLayerBtn = e.target.closest("[data-jp-dsp-layer]");
          if (dspLayerBtn && state.dsp) {
            const ly = dspLayerBtn.dataset.jpDspLayer;
            if (ly === "calls") state.dsp.showCalls = !state.dsp.showCalls;
            else if (ly === "units") state.dsp.showUnits = !state.dsp.showUnits;
            else if (ly === "darkMap") state.dsp.darkMap = !state.dsp.darkMap;
            else if (ly === "heatmap") state.dsp.showHeatmap = !state.dsp.showHeatmap;
            render();
            return;
          }
          if (e.target.closest("#jp-dsp-zoom-in") && state.dsp) {
            state.dsp.zoom = Math.min(2.6, Number((state.dsp.zoom + 0.25).toFixed(2)));
            render();
            return;
          }
          if (e.target.closest("#jp-dsp-zoom-out") && state.dsp) {
            state.dsp.zoom = Math.max(1.0, Number((state.dsp.zoom - 0.25).toFixed(2)));
            render();
            return;
          }
          if (e.target.closest("#jp-dsp-zoom-reset") && state.dsp) {
            state.dsp.zoom = 1.35;
            state.dsp.panX = 0;
            state.dsp.panY = state.dsp.corpKey === "BCSD" ? 24 : -22;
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
          const repViewBtn = e.target.closest("[data-jp-rep-view]");
          if (repViewBtn) {
            state.repViewMode = repViewBtn.dataset.jpRepView === "grid" ? "grid" : "list";
            state.repGridDetailOpen = false;
            render();
            return;
          }
          const repGridOpen = e.target.closest("[data-jp-rep-grid-open]");
          if (repGridOpen) {
            state.repSelectedId = Number(repGridOpen.dataset.jpRepGridOpen);
            state.repGridDetailOpen = true;
            render();
            return;
          }
          if (e.target.closest("#jp-rep-grid-back")) {
            state.repGridDetailOpen = false;
            render();
            return;
          }
          if (e.target.closest("#jp-rep-only-mine")) {
            state.repOnlyMine = !state.repOnlyMine;
            state.repPage = 1;
            render();
            return;
          }
          // ---- EDITOR RICO DE INFORMES (REPLICADO CON ESTADO ACTIVO/DESACTIVO) ----
          const refreshRepToolbar = (targetId) => {
            const tb = root.querySelector(`[data-jp-rep-tb-for="${targetId}"]`);
            if (!tb) return;
            tb.querySelectorAll("[data-jp-rep-cmd]").forEach((btn) => {
              const [cmd] = String(btn.dataset.jpRepCmd || "").split(":");
              if (["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"].includes(cmd)) {
                try {
                  btn.classList.toggle("is-active", Boolean(document.queryCommandState(cmd)));
                } catch {}
              }
            });
          };
          const repCmdBtn = e.target.closest("[data-jp-rep-cmd]");
          if (repCmdBtn) {
            const targetId = repCmdBtn.dataset.jpRepTarget || "jp-rep-body-editor";
            const ed = root.querySelector(`#${targetId}`);
            if (ed && ed.getAttribute("contenteditable") === "true") {
              ed.focus();
              const [cmd, arg] = String(repCmdBtn.dataset.jpRepCmd || "").split(":");
              try {
                document.execCommand(cmd, false, arg || null);
              } catch {}
              refreshRepToolbar(targetId);
            }
            return;
          }

          // ---- PICKERS ECOSISTEMA + CARRITO CÓDIGO PENAL EN INFORMES ----
          const repPickWit = e.target.closest("[data-jp-rep-pick-wit]");
          if (repPickWit) {
            const rec = getSelectedReportRecord();
            const cid = repPickWit.dataset.jpRepPickWit || "";
            const name = repPickWit.dataset.jpRepPickWitName || "";
            const phone = repPickWit.dataset.jpRepPickWitPhone || "";
            if (rec && name) {
              const prev = Array.isArray(rec.meta?.witnesses) ? rec.meta.witnesses.slice() : [];
              if (!prev.some((w) => (cid && w.cid === cid) || w.name === name)) {
                prev.push({ cid, name, phone, role: state.repModal?.role || "Testigo" });
              }
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { witnesses: prev } })) render();
            }
            return;
          }
          const repNewPickWit = e.target.closest("[data-jp-rep-new-pick-wit]");
          if (repNewPickWit && state.repModal?.kind === "create") {
            const cid = repNewPickWit.dataset.jpRepNewPickWit || "";
            const name = repNewPickWit.dataset.jpRepNewPickWitName || "";
            const phone = repNewPickWit.dataset.jpRepNewPickWitPhone || "";
            state.repModal.witnesses = Array.isArray(state.repModal.witnesses) ? state.repModal.witnesses : [];
            if (name && !state.repModal.witnesses.some((w) => (cid && w.cid === cid) || w.name === name)) {
              state.repModal.witnesses.push({ cid, name, phone, role: "Testigo" });
            }
            render();
            return;
          }
          const repPickVeh = e.target.closest("[data-jp-rep-pick-veh]");
          if (repPickVeh) {
            const rec = getSelectedReportRecord();
            const plate = (repPickVeh.dataset.jpRepPickVeh || "").toUpperCase();
            const model = repPickVeh.dataset.jpRepPickVehModel || "";
            const owner = repPickVeh.dataset.jpRepPickVehOwner || "";
            const color = repPickVeh.dataset.jpRepPickVehColor || "";
            if (rec && plate) {
              const prev = Array.isArray(rec.meta?.vehicles) ? rec.meta.vehicles.slice() : [];
              if (!prev.some((v) => String(v.plate || "").toUpperCase() === plate)) {
                prev.push({ plate, model: [model, color].filter(Boolean).join(" · "), owner });
              }
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { vehicles: prev } })) render();
            }
            return;
          }
          const repNewPickVeh = e.target.closest("[data-jp-rep-new-pick-veh]");
          if (repNewPickVeh && state.repModal?.kind === "create") {
            const plate = (repNewPickVeh.dataset.jpRepNewPickVeh || "").toUpperCase();
            const model = repNewPickVeh.dataset.jpRepNewPickVehModel || "";
            const owner = repNewPickVeh.dataset.jpRepNewPickVehOwner || "";
            state.repModal.vehicles = Array.isArray(state.repModal.vehicles) ? state.repModal.vehicles : [];
            if (plate && !state.repModal.vehicles.some((v) => String(v.plate || "").toUpperCase() === plate)) {
              state.repModal.vehicles.push({ plate, model, owner });
            }
            render();
            return;
          }
          const repVehUnregSave = e.target.closest("#jp-rep-veh-unreg-save");
          if (repVehUnregSave) {
            const rec = getSelectedReportRecord();
            const plate = (repVehUnregSave.dataset.plate || "").toUpperCase();
            const owner = repVehUnregSave.dataset.owner || "";
            const model = (root.querySelector("#jp-rep-veh-unreg-model")?.value || "").trim() || "Turismo";
            const color = state.repModal?.vehColor || "Negro";
            if (rec && plate) {
              const prev = Array.isArray(rec.meta?.vehicles) ? rec.meta.vehicles.slice() : [];
              if (!prev.some((v) => String(v.plate || "").toUpperCase() === plate)) {
                prev.push({ plate, model: `${model} (${color})`, owner });
              }
              state.repModal = null;
              if (await persistReportPatch(rec, { meta: { vehicles: prev } })) render();
            }
            return;
          }
          const repNewUnregAdd = e.target.closest("#jp-rep-new-unreg-add");
          if (repNewUnregAdd && state.repModal?.kind === "create") {
            const plate = (repNewUnregAdd.dataset.plate || "").toUpperCase();
            const owner = repNewUnregAdd.dataset.owner || "";
            const model = (root.querySelector("#jp-rep-new-unreg-model")?.value || "").trim() || "Turismo";
            const color = state.repModal?.vehColor || "Negro";
            state.repModal.vehicles = Array.isArray(state.repModal.vehicles) ? state.repModal.vehicles : [];
            if (plate && !state.repModal.vehicles.some((v) => String(v.plate || "").toUpperCase() === plate)) {
              state.repModal.vehicles.push({ plate, model: `${model} (${color})`, owner });
              state.repModal.vehQuery = "";
            }
            render();
            return;
          }

          // ---- CARRITO CÓDIGO PENAL EN INFORMES (IGUAL QUE CIUDADANOS) ----
          if (state.repModal?.kind === "charge" && window.DPMdtReports) {
            const rm = state.repModal;
            rm.selected = Array.isArray(rm.selected) ? rm.selected : [];
            const addArtToRepCart = (artCode, mode = "Autor") => {
              const art = (window.DP_PENAL_CODE?.articles || []).find((a) => String(a.article) === String(artCode));
              if (!art) return;
              const mult = mode === "Cómplice" ? 0.5 : mode === "Agravante" ? 1.5 : 1;
              const f = Math.round((Number(art.fine) || 0) * mult);
              const m = Math.round((Number(art.months) || 0) * mult);
              const existing = rm.selected.find((x) => String(x.article) === String(art.article) && x.mode === mode);
              if (existing) existing.qty = (Number(existing.qty) || 1) + 1;
              else {
                rm.selected.push({
                  article: art.article,
                  title: art.title,
                  mode,
                  fine: f,
                  months: m,
                  qty: 1,
                  finePct: 100,
                  monthsPct: 100,
                  dangerous: !!art.dangerous,
                });
              }
            };
            const chCat = e.target.closest("[data-jp-rep-ch-cat]");
            if (chCat) { rm.cat = chCat.dataset.jpRepChCat || "ALL"; render(); return; }
            const qAdd = e.target.closest("[data-jp-rep-quick-add]");
            if (qAdd) { addArtToRepCart(qAdd.dataset.jpRepQuickAdd, "Autor"); render(); return; }
            const prevArt = e.target.closest("[data-jp-rep-prev-art]");
            if (prevArt) { rm.previewArticle = prevArt.dataset.jpRepPrevArt; render(); return; }
            const addArt = e.target.closest("[data-jp-rep-add-art]");
            if (addArt) { addArtToRepCart(addArt.dataset.jpRepAddArt, addArt.dataset.jpRepAddMode || "Autor"); render(); return; }
            const qInc = e.target.closest("[data-jp-rep-qty-inc]");
            if (qInc) { const it = rm.selected[Number(qInc.dataset.jpRepQtyInc)]; if (it) it.qty = (Number(it.qty) || 1) + 1; render(); return; }
            const qDec = e.target.closest("[data-jp-rep-qty-dec]");
            if (qDec) {
              const i = Number(qDec.dataset.jpRepQtyDec);
              const it = rm.selected[i];
              if (it) { if ((Number(it.qty) || 1) <= 1) rm.selected.splice(i, 1); else it.qty -= 1; }
              render();
              return;
            }
            const rmCh = e.target.closest("[data-jp-rep-rm-ch]");
            if (rmCh) { rm.selected.splice(Number(rmCh.dataset.jpRepRmCh), 1); render(); return; }
            if (e.target.closest("#jp-rep-ch-clear")) { rm.selected = []; render(); return; }
            const setFP = e.target.closest("[data-jp-rep-set-fine-pct]");
            if (setFP) {
              const it = rm.selected[Number(setFP.dataset.jpRepSetFinePct)];
              if (it) it.finePct = Math.max(25, Math.min(100, Number(setFP.dataset.jpRepPctVal) || 100));
              render();
              return;
            }
            const setMP = e.target.closest("[data-jp-rep-set-months-pct]");
            if (setMP) {
              const it = rm.selected[Number(setMP.dataset.jpRepSetMonthsPct)];
              if (it) it.monthsPct = Math.max(25, Math.min(100, Number(setMP.dataset.jpRepPctVal) || 100));
              render();
              return;
            }
            if (e.target.closest("#jp-rep-ch-apply")) {
              const rec = getSelectedReportRecord();
              if (rec && rm.selected.length) {
                const prev = Array.isArray(rec.meta?.charges) ? rec.meta.charges.slice() : [];
                const sus = rm.suspect || "Sujeto principal";
                rm.selected.forEach((s) => {
                  prev.push({
                    suspect: sus,
                    article: s.article,
                    title: `${s.title}${s.qty > 1 ? ` (x${s.qty})` : ""}${s.mode && s.mode !== "Autor" ? ` · ${s.mode}` : ""}`,
                    fine: window.DPMdtReports.calcItemFine(s),
                    months: window.DPMdtReports.calcItemMonths(s),
                  });
                });
                state.repModal = null;
                if (await persistReportPatch(rec, { meta: { charges: prev } })) {
                  render();
                }
              }
              return;
            }
          }

          const repFmtBtn = e.target.closest("[data-jp-rep-fmt]");
          if (repFmtBtn) {
            const ta = root.querySelector("#jp-rep-body-inp");
            if (ta && !ta.readOnly) {
              const mode = repFmtBtn.dataset.jpRepFmt;
              const start = ta.selectionStart ?? ta.value.length;
              const end = ta.selectionEnd ?? ta.value.length;
              const sel = ta.value.slice(start, end);
              const actor = `${state.account?.displayName || "Agente"}${state.account?.badgeId ? ` [${state.account.badgeId}]` : ""}`;
              let ins = "";
              if (mode === "bold") ins = `**${sel || "TEXTO DESTACADO"}**`;
              else if (mode === "italic") ins = `_${sel || "texto en cursiva"}_`;
              else if (mode === "bullet") ins = `\n• ${sel || "Punto de intervención"}`;
              else if (mode === "sep") ins = `\n────────────────────────────────────────\n`;
              else if (mode === "debrief") ins = `Debrief por ${actor} informa:\n\n`;
              else if (mode === "processed") ins = `\n${sel || "Sospechoso"} - PROCESADO POR ${actor}: `;
              ta.value = ta.value.slice(0, start) + ins + ta.value.slice(end);
              ta.focus();
              const pos = start + ins.length;
              try { ta.setSelectionRange(pos, pos); } catch {}
            }
            return;
          }
          const repGotoCit = e.target.closest("[data-jp-rep-goto-cit]");
          if (repGotoCit) {
            const cid = repGotoCit.dataset.jpRepGotoCit || "";
            if (cid && window.DPMdtCitizens) {
              const cit = window.DPMdtCitizens.ensureState(state);
              cit.selectedCid = cid;
              cit.viewMode = "list";
              state.activeView = "citizens";
              render();
            }
            return;
          }
          const repGotoVeh = e.target.closest("[data-jp-rep-goto-veh]");
          if (repGotoVeh) {
            const plate = repGotoVeh.dataset.jpRepGotoVeh || "";
            if (plate && window.DPMdtVehicles) {
              const veh = window.DPMdtVehicles.ensureState(state);
              veh.selectedPlate = plate.toUpperCase();
              veh.viewMode = "list";
              state.activeView = "vehicles";
              render();
            }
            return;
          }
          const repGotoStaff = e.target.closest("[data-jp-rep-goto-staff]");
          if (repGotoStaff) {
            const cid = repGotoStaff.dataset.jpRepGotoStaff || "";
            if (cid) {
              state.staffSelectedCid = cid;
              state.activeView = "staff_manage";
              render();
            }
            return;
          }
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
            const incidentDate = (root.querySelector("#jp-rep-new-date")?.value ?? rm.incidentDate ?? "").trim();
            const incidentTime = (root.querySelector("#jp-rep-new-time")?.value ?? rm.incidentTime ?? "").trim();
            const bodyEd = root.querySelector("#jp-rep-new-body-editor");
            const notesEd = root.querySelector("#jp-rep-new-notes-editor");
            const sanitize = (h) => (window.DPMdtAnnouncements ? window.DPMdtAnnouncements.sanitizeRichHtml(h) : h);
            const body = bodyEd ? sanitize(bodyEd.innerHTML) : (rm.bodyHtml || rm.body || "");
            const notesHtml = notesEd ? sanitize(notesEd.innerHTML) : (rm.notesHtml || "");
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
                reportType: rm.reportType || "Incidente",
                incidentDate,
                incidentTime,
                location,
                notesHtml,
                tags: Array.isArray(rm.tags) ? rm.tags : [],
                suspects: Array.isArray(rm.suspects) ? rm.suspects : [],
                vehicles: Array.isArray(rm.vehicles) ? rm.vehicles : [],
                tacCommander: rm.tacCommander || null,
                officers,
                witnesses: Array.isArray(rm.witnesses) ? rm.witnesses : [],
                charges: Array.isArray(rm.charges) ? rm.charges : [],
                evidences: Array.isArray(rm.evidences) ? rm.evidences : [],
                notes: [],
              },
            });
            if (res && res.ok) {
              state.repModal = null;
              state.repSelectedId = Number(res.id) || null;
              state.repGridDetailOpen = true;
              state.repPage = 1;
              await refreshPortalData();
            }
            return;
          }
          if (e.target.closest("#jp-rep-save-body")) {
            const rec = getSelectedReportRecord();
            if (rec) {
              const sanitize = (h) => (window.DPMdtAnnouncements ? window.DPMdtAnnouncements.sanitizeRichHtml(h) : h);
              const bodyEd = root.querySelector("#jp-rep-body-editor");
              const notesEd = root.querySelector("#jp-rep-notes-editor");
              const body = bodyEd ? sanitize(bodyEd.innerHTML) : rec.body;
              const notesHtml = notesEd ? sanitize(notesEd.innerHTML) : (rec.meta?.notesHtml || "");
              const location = root.querySelector("#jp-rep-loc-inp")?.value.trim() ?? (rec.meta?.location || "");
              const incidentDate = root.querySelector("#jp-rep-date-inp")?.value.trim() ?? (rec.meta?.incidentDate || "");
              const incidentTime = root.querySelector("#jp-rep-time-inp")?.value.trim() ?? (rec.meta?.incidentTime || "");
              if (await persistReportPatch(rec, { body, meta: { location, incidentDate, incidentTime, notesHtml } })) {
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
              if (portalKey !== "mdt" && !state.account.onDuty && Number(res.savedSeconds) > 0 && typeof showNotification === "function") {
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
            if (portalKey !== "mdt" && typeof showNotification === "function") {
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

          // Gestión de Plantilla (Lista / Cuadrícula + Modal)
          const smViewBtn = e.target.closest("[data-jp-sm-view]");
          if (smViewBtn) {
            state.staffViewMode = smViewBtn.dataset.jpSmView === "grid" ? "grid" : "list";
            state.staffGridModalOpen = false;
            render();
            return;
          }
          const smGridOpenBtn = e.target.closest("[data-jp-sm-grid-open]");
          if (smGridOpenBtn) {
            const ag = state.staff.find((s) => s.citizenid === smGridOpenBtn.dataset.jpSmGridOpen);
            if (ag) {
              initStaffDraftFor(ag);
              state.staffGridModalOpen = true;
              render();
            }
            return;
          }
          if (
            e.target.closest("#jp-sm-grid-modal-close") ||
            e.target.id === "jp-sm-grid-modal-backdrop"
          ) {
            state.staffGridModalOpen = false;
            render();
            return;
          }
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
            if (portalKey !== "mdt" && typeof showNotification === "function") {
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

        // ---- TOOLTIP FLOTANTE FUERA DEL CANAL PARA ENLACES (SEGUIR / LE SIGUEN) ----
        let radTipEl = null;
        const hideRadLinkTip = () => {
          if (radTipEl) {
            radTipEl.remove();
            radTipEl = null;
          }
        };
        root.addEventListener("mouseover", (e) => {
          const badge = e.target.closest?.("[data-jp-rad-link-tip]");
          if (!badge) return;
          hideRadLinkTip();
          const title = badge.dataset.jpRadTipTitle || "";
          const rawItems = badge.dataset.jpRadTipItems || "";
          const kind = badge.dataset.jpRadLinkTip || "";
          const prefix = kind === "following" ? "→ " : "· ";
          const items = rawItems ? rawItems.split("||").filter(Boolean) : [];
          const tip = document.createElement("div");
          tip.className = "jp-rad-link-tip-float";
          tip.innerHTML = `
            <div class="jp-rad-link-tip-title">${esc(title)}</div>
            ${items.map((it) => `<div class="jp-rad-link-tip-row">${prefix}${esc(it)}</div>`).join("")}
          `;
          document.body.appendChild(tip);
          radTipEl = tip;
          const bRect = badge.getBoundingClientRect();
          const tRect = tip.getBoundingClientRect();
          const pad = 10;
          let left = bRect.right - tRect.width;
          if (left < pad) left = bRect.left;
          if (left + tRect.width > window.innerWidth - pad) left = window.innerWidth - tRect.width - pad;
          let top = bRect.top - tRect.height - 6;
          if (top < pad) top = bRect.bottom + 6;
          if (top + tRect.height > window.innerHeight - pad) top = window.innerHeight - tRect.height - pad;
          tip.style.left = `${Math.round(left)}px`;
          tip.style.top = `${Math.round(top)}px`;
        });
        root.addEventListener("mouseout", (e) => {
          const badge = e.target.closest?.("[data-jp-rad-link-tip]");
          if (!badge) return;
          if (e.relatedTarget && badge.contains(e.relatedTarget)) return;
          hideRadLinkTip();
        });
        root.addEventListener("mousedown", hideRadLinkTip);

        // ---- DRAG & DROP DE USUARIOS EN RADIO INTERNA ----
        let radDrag = null;
        const removeRadGhost = () => {
          document.querySelectorAll(".jp-rad-drag-ghost").forEach((el) => el.remove());
          root.querySelectorAll(".jp-rad-ch.is-drop-target").forEach((el) => el.classList.remove("is-drop-target"));
        };

        root.addEventListener("mousedown", (e) => {
          if (e.button !== 0 || state.activeView !== "radios" || !window.DPMdtRadios) return;
          const memEl = e.target.closest("[data-jp-rad-mem-cid]");
          if (!memEl) return;
          const rad = window.DPMdtRadios.ensureState(state);
          const cid = memEl.dataset.jpRadMemCid;
          const fromChId = memEl.dataset.jpRadMemCh;
          const fromCh = window.DPMdtRadios.findChannel(rad, fromChId);
          const mem = fromCh?.members?.find((m) => String(m.cid) === String(cid));
          if (!mem) return;
          e.preventDefault();
          radDrag = {
            cid,
            member: { ...mem },
            fromChId: fromCh?.id || null,
            fromChName: fromCh?.name || "",
            startX: e.clientX,
            startY: e.clientY,
            active: false,
            ghost: null,
            hoverChId: null,
          };
        });

        window.addEventListener("mousemove", (e) => {
          if (!radDrag || !window.DPMdtRadios) return;
          if (!radDrag.active) {
            const dist = Math.hypot(e.clientX - radDrag.startX, e.clientY - radDrag.startY);
            if (dist < 5) return;
            radDrag.active = true;
            // Sacarlo inmediatamente del canal de origen ("en limbo" mientras se arrastra, sin propagar seguidores hasta soltar)
            const rad = window.DPMdtRadios.ensureState(state);
            const fromCh = rad.columns.flatMap((c) => c.channels).find((ch) => ch.members.some((m) => String(m.cid) === String(radDrag.cid)));
            if (fromCh) {
              window.DPMdtRadios.kickMember(state, fromCh.id, radDrag.cid, { skipFollowers: true });
              if (!rad.connectedId) state.radioChannel = "NINGUNO";
              render();
            }
            const ghost = document.createElement("div");
            ghost.className = "jp-rad-drag-ghost";
            ghost.innerHTML = `<span class="jp-rad-mem-rank">${esc(radDrag.member.grade || "")}</span><span>${esc(radDrag.member.name || "Agente")} <small>(${esc(radDrag.member.badge || "")})</small></span>`;
            document.body.appendChild(ghost);
            radDrag.ghost = ghost;
          }
          if (radDrag.ghost) {
            radDrag.ghost.style.left = `${e.clientX}px`;
            radDrag.ghost.style.top = `${e.clientY}px`;
          }
          root.querySelectorAll(".jp-rad-ch.is-drop-target").forEach((el) => el.classList.remove("is-drop-target"));
          const under = document.elementFromPoint(e.clientX, e.clientY);
          const chTarget = under?.closest?.("[data-jp-rad-ch]");
          if (chTarget) {
            chTarget.classList.add("is-drop-target");
            radDrag.hoverChId = chTarget.dataset.jpRadCh;
          } else {
            radDrag.hoverChId = null;
          }
        });

        window.addEventListener("mouseup", () => {
          if (!radDrag) return;
          const drag = radDrag;
          radDrag = null;
          removeRadGhost();
          if (!drag.active || !window.DPMdtRadios) return;

          const rad = window.DPMdtRadios.ensureState(state);
          const myCid = String(state.account?.citizenid || "ME");
          const isSelf = String(drag.cid) === myCid;
          const memCorp = String(drag.member.corp || rad.corpKey).toUpperCase();
          if (drag.hoverChId) {
            const targetCh = window.DPMdtRadios.findChannel(rad, drag.hoverChId);
            if (targetCh) {
              const isCross = targetCh.ownerCorp !== memCorp || targetCh.ownerCorp !== rad.corpKey;
              if (isCross) {
                rad.pendingForeignMove = {
                  chId: targetCh.id,
                  isSelf,
                  fromChId: drag.fromChId,
                  fromChName: drag.fromChName,
                  fromDrag: true,
                  target: {
                    cid: drag.cid,
                    name: drag.member.name || "Agente",
                    badge: drag.member.badge || "",
                    grade: drag.member.grade || "Agente",
                    corp: memCorp,
                  },
                };
              } else {
                if (isSelf) {
                  window.DPMdtRadios.joinChannel(state, targetCh.id);
                  state.radioChannel = targetCh.name;
                } else {
                  window.DPMdtRadios.moveAgentToChannel(state, targetCh.id, {
                    citizenid: drag.cid,
                    name: drag.member.name,
                    badgeId: drag.member.badge,
                    gradeName: drag.member.grade,
                    corp: memCorp,
                  });
                }
                if (drag.fromChId !== targetCh.id) {
                  jpCall("radioLogAction", {
                    actorCorp: rad.corpKey,
                    actionType: isSelf ? "join" : "move",
                    isSelf,
                    targetCid: drag.cid,
                    targetName: drag.member.name || "Agente",
                    targetBadge: drag.member.badge || "",
                    targetGrade: drag.member.grade || "",
                    targetCorp: memCorp,
                    fromChannel: drag.fromChName || "",
                    toChannel: targetCh.name,
                    toFreq: targetCh.freq,
                    toCorp: targetCh.ownerCorp,
                    crossJurisdiction: false,
                  }).catch(() => {});
                }
              }
            }
          } else if (drag.fromChName) {
            // Soltado fuera de cualquier canal -> expulsado / salido de la radio (y arrastra seguidores fuera)
            window.DPMdtRadios.propagateFollowers(state, drag.cid, null, new Set([String(drag.cid)]));
            jpCall("radioLogAction", {
              actorCorp: rad.corpKey,
              actionType: "leave",
              isSelf,
              targetCid: drag.cid,
              targetName: drag.member.name || "Agente",
              targetBadge: drag.member.badge || "",
              targetGrade: drag.member.grade || "",
              targetCorp: memCorp,
              fromChannel: drag.fromChName,
              toChannel: "",
              toFreq: "",
              toCorp: "",
              crossJurisdiction: false,
            }).catch(() => {});
          }
          render();
        });

        root.addEventListener("contextmenu", (e) => {
          if (state.activeView !== "radios" || !window.DPMdtRadios) return;
          const rad = window.DPMdtRadios.ensureState(state);
          const memEl = e.target.closest("[data-jp-rad-mem-cid]");
          const chEl = e.target.closest("[data-jp-rad-ch]");
          const colEl = e.target.closest("[data-jp-rad-col]");
          if (!memEl && !chEl && !colEl) return;
          e.preventDefault();
          const rect = root.getBoundingClientRect();
          const w = root.offsetWidth || rect.width || 1000;
          const h = root.offsetHeight || rect.height || 600;
          const scaleX = rect.width / w || 1;
          const scaleY = rect.height / h || 1;
          const rawX = (e.clientX - rect.left) / scaleX;
          const rawY = (e.clientY - rect.top) / scaleY;
          if (memEl) {
            rad.ctxMenu = {
              kind: "member",
              cid: memEl.dataset.jpRadMemCid,
              chId: memEl.dataset.jpRadMemCh,
              x: Math.round(rawX),
              y: Math.round(rawY),
            };
          } else if (chEl) {
            rad.ctxMenu = { kind: "channel", chId: chEl.dataset.jpRadCh, x: Math.round(rawX), y: Math.round(rawY) };
          } else if (colEl && colEl.dataset.jpRadCanCreate === "1") {
            rad.ctxMenu = {
              kind: "empty",
              colId: colEl.dataset.jpRadCol,
              colTitle: colEl.dataset.jpRadColTitle || rad.corpKey,
              x: Math.round(rawX),
              y: Math.round(rawY),
            };
          } else {
            return;
          }
          render();
          const menuEl = root.querySelector("#jp-rad-ctx-menu");
          if (menuEl && rad.ctxMenu) {
            const mw = menuEl.offsetWidth || 200;
            const mh = menuEl.offsetHeight || 200;
            const pad = 12;
            let fx = rawX;
            let fy = rawY;
            if (fx + mw > w - pad) fx = rawX - mw;
            if (fy + mh > h - pad) fy = rawY - mh;
            fx = Math.max(pad, Math.min(fx, w - mw - pad));
            fy = Math.max(pad, Math.min(fy, h - mh - pad));
            rad.ctxMenu.x = Math.round(fx);
            rad.ctxMenu.y = Math.round(fy);
            menuEl.style.left = `${rad.ctxMenu.x}px`;
            menuEl.style.top = `${rad.ctxMenu.y}px`;
          }
        });

        // ---- TECLA ESCAPE: CIERRA CUALQUIER MODAL / CONTEXT MENU ABIERTO SIN CERRAR EL MÓVIL ----
        window.addEventListener(
          "keydown",
          (e) => {
            if (e.key !== "Escape" || root.hidden) return;
            let closed = false;
            if (state.rad?.ctxMenu) {
              state.rad.ctxMenu = null;
              closed = true;
            } else if (state.rad?.pendingForeignMove) {
              const pending = state.rad.pendingForeignMove;
              if (pending.fromDrag && pending.fromChId && window.DPMdtRadios) {
                const backCh = window.DPMdtRadios.findChannel(state.rad, pending.fromChId);
                if (backCh) {
                  if (pending.isSelf) {
                    window.DPMdtRadios.joinChannel(state, backCh.id);
                    state.radioChannel = backCh.name;
                  } else if (pending.target?.cid) {
                    window.DPMdtRadios.moveAgentToChannel(
                      state,
                      backCh.id,
                      {
                        citizenid: pending.target.cid,
                        name: pending.target.name,
                        badgeId: pending.target.badge,
                        gradeName: pending.target.grade,
                        corp: pending.target.corp,
                      },
                      { skipFollowers: true },
                    );
                  }
                }
              }
              state.rad.pendingForeignMove = null;
              closed = true;
            } else if (state.cit?.modal) {
              state.cit.modal = null;
              closed = true;
            } else if (state.cit?.gridModalOpen) {
              state.cit.gridModalOpen = false;
              closed = true;
            } else if (state.veh?.photoViewer) {
              state.veh.photoViewer = null;
              closed = true;
            } else if (state.veh?.modal) {
              state.veh.modal = null;
              closed = true;
            } else if (state.veh?.modalOpen) {
              state.veh.modalOpen = false;
              closed = true;
            } else if (state.cap?.photoViewer) {
              state.cap.photoViewer = null;
              closed = true;
            } else if (state.cap?.createModal) {
              state.cap.createModal = null;
              closed = true;
            } else if (state.fin?.modal) {
              state.fin.modal = null;
              closed = true;
            } else if (state.arm?.modal) {
              state.arm.modal = null;
              closed = true;
            } else if (state.home?.modal) {
              state.home.modal = null;
              closed = true;
            } else if (state.sdiv?.modal) {
              state.sdiv.modal = null;
              closed = true;
            } else if (state.boss?.modal) {
              state.boss.modal = null;
              closed = true;
            } else if (state.rad?.modal) {
              state.rad.modal = null;
              closed = true;
            } else if (state.brZoomImg) {
              state.brZoomImg = null;
              closed = true;
            } else if (state.decModal) {
              state.decModal = null;
              closed = true;
            } else if (state.divModal) {
              state.divModal = null;
              closed = true;
            } else if (state.repModal) {
              state.repModal = null;
              closed = true;
            } else if (state.appReadModal) {
              state.appReadModal = null;
              closed = true;
            } else if (state.appCreateOpen) {
              state.appCreateOpen = false;
              closed = true;
            } else if (state.brModal) {
              state.brModal = null;
              closed = true;
            } else if (state.annModalOpen) {
              state.annModalOpen = false;
              closed = true;
            } else if (state.licCreateOpen) {
              state.licCreateOpen = false;
              closed = true;
            } else if (state.licGrantOpen) {
              state.licGrantOpen = false;
              closed = true;
            } else if (state.licModalOpen) {
              state.licModalOpen = false;
              closed = true;
            } else if (state.staffGridModalOpen) {
              state.staffGridModalOpen = false;
              closed = true;
            } else if (state.calSubModal) {
              state.calSubModal = null;
              closed = true;
            } else if (state.calModalOpen) {
              state.calModalOpen = false;
              closed = true;
            } else if (state.refMenuOpen) {
              state.refMenuOpen = false;
              closed = true;
            }
            if (closed) {
              e.preventDefault();
              e.stopImmediatePropagation();
              render();
            }
          },
          true,
        );

        setInterval(() => {
          if (!state.authenticated || !state.rad || !window.DPMdtRadios) return;
          const { changed, expiredIds } = window.DPMdtRadios.tickTempCountdowns(state);
          if (expiredIds.length) {
            expiredIds.forEach((id) => {
              jpCall("radioTempDelete", { id }).catch(() => {});
            });
            state.tempRadios = (state.tempRadios || []).filter((t) => !expiredIds.includes(t.id));
            window.DPMdtRadios.syncTempChannels(state.rad, state.tempRadios);
            if (!state.rad.connectedId) state.radioChannel = "NINGUNO";
          }
          if ((changed || expiredIds.length) && state.activeView === "radios") {
            render();
          }
        }, 1000);

        const syncRepToolbarActive = (edEl) => {
          if (!edEl || !edEl.id) return;
          const tb = root.querySelector(`[data-jp-rep-tb-for="${edEl.id}"]`);
          if (!tb) return;
          tb.querySelectorAll("[data-jp-rep-cmd]").forEach((btn) => {
            const [cmd] = String(btn.dataset.jpRepCmd || "").split(":");
            if (["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"].includes(cmd)) {
              try {
                btn.classList.toggle("is-active", Boolean(document.queryCommandState(cmd)));
              } catch {}
            }
          });
        };
        root.addEventListener("keyup", (e) => {
          const ed = e.target?.closest?.(".jp-rep-editor-ce");
          if (ed) syncRepToolbarActive(ed);
        });
        root.addEventListener("mouseup", (e) => {
          const ed = e.target?.closest?.(".jp-rep-editor-ce");
          if (ed) syncRepToolbarActive(ed);
        });

        root.addEventListener("change", (e) => {
          if (e.target.dataset?.jpRepItemFinePct !== undefined && state.repModal?.kind === "charge") {
            const it = state.repModal.selected?.[Number(e.target.dataset.jpRepItemFinePct)];
            if (it) it.finePct = Math.max(25, Math.min(100, Math.round(Number(e.target.value) || 25)));
            render();
            return;
          }
          if (e.target.dataset?.jpRepItemMonthsPct !== undefined && state.repModal?.kind === "charge") {
            const it = state.repModal.selected?.[Number(e.target.dataset.jpRepItemMonthsPct)];
            if (it) it.monthsPct = Math.max(25, Math.min(100, Math.round(Number(e.target.value) || 25)));
            render();
            return;
          }
          if (e.target.dataset?.jpCitItemFinePct !== undefined && state.cit?.modal?.kind === "charges") {
            const it = state.cit.modal.selected[Number(e.target.dataset.jpCitItemFinePct)];
            if (it) it.finePct = Math.max(25, Math.min(100, Math.round(Number(e.target.value) || 25)));
            render();
            return;
          }
          if (e.target.dataset?.jpCitItemMonthsPct !== undefined && state.cit?.modal?.kind === "charges") {
            const it = state.cit.modal.selected[Number(e.target.dataset.jpCitItemMonthsPct)];
            if (it) it.monthsPct = Math.max(25, Math.min(100, Math.round(Number(e.target.value) || 25)));
            render();
            return;
          }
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
          if (e.target?.id === "jp-rep-ag-search" || e.target?.id === "jp-rep-cit-search" || e.target?.id === "jp-rep-veh-search" || e.target?.id === "jp-rep-ch-search") {
            if (state.repModal) {
              const id = e.target.id;
              const pos = e.target.selectionStart ?? e.target.value.length;
              state.repModal.query = e.target.value;
              render();
              const el = root.querySelector(`#${id}`);
              if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            }
            return;
          }
          if (e.target?.id === "jp-rep-new-veh-q" && state.repModal?.kind === "create") {
            const pos = e.target.selectionStart ?? e.target.value.length;
            state.repModal.vehQuery = e.target.value;
            render();
            const el = root.querySelector("#jp-rep-new-veh-q");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.matches?.("[data-jp-rep-item-fine-pct]") && state.repModal?.kind === "charge") {
            const idx = Number(e.target.dataset.jpRepItemFinePct);
            const raw = e.target.value.trim();
            const n = Number(raw);
            if (raw !== "" && Number.isFinite(n) && n >= 25 && n <= 100 && state.repModal.selected?.[idx]) {
              state.repModal.selected[idx].finePct = Math.round(n);
              render();
              const el = root.querySelector(`[data-jp-rep-item-fine-pct="${idx}"]`);
              if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch {} }
            }
            return;
          }
          if (e.target?.matches?.("[data-jp-rep-item-months-pct]") && state.repModal?.kind === "charge") {
            const idx = Number(e.target.dataset.jpRepItemMonthsPct);
            const raw = e.target.value.trim();
            const n = Number(raw);
            if (raw !== "" && Number.isFinite(n) && n >= 25 && n <= 100 && state.repModal.selected?.[idx]) {
              state.repModal.selected[idx].monthsPct = Math.round(n);
              render();
              const el = root.querySelector(`[data-jp-rep-item-months-pct="${idx}"]`);
              if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch {} }
            }
            return;
          }
          if (e.target?.id === "jp-rdr-search" && window.DPMdtRadars) {
            const pos = e.target.selectionStart ?? e.target.value.length;
            window.DPMdtRadars.ensureState(state).query = e.target.value;
            render();
            const el = root.querySelector("#jp-rdr-search");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-home-clock-search" && window.DPMdtHome) {
            const pos = e.target.selectionStart ?? e.target.value.length;
            const hm = window.DPMdtHome.ensureState(state);
            hm.clockSearch = e.target.value;
            hm.clockPage = 1;
            render();
            const el = root.querySelector("#jp-home-clock-search");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-sdiv-search" && window.DPMdtSpecialDivisions) {
            const pos = e.target.selectionStart ?? e.target.value.length;
            window.DPMdtSpecialDivisions.ensureState(state).query = e.target.value;
            render();
            const el = root.querySelector("#jp-sdiv-search");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-boss-search" && window.DPMdtBoss) {
            const pos = e.target.selectionStart ?? e.target.value.length;
            window.DPMdtBoss.ensureState(state).query = e.target.value;
            render();
            const el = root.querySelector("#jp-boss-search");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-arm-search" && window.DPMdtArmory) {
            const pos = e.target.selectionStart ?? e.target.value.length;
            window.DPMdtArmory.ensureState(state).query = e.target.value;
            render();
            const el = root.querySelector("#jp-arm-search");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-fin-search" && window.DPMdtFines) {
            const pos = e.target.selectionStart ?? e.target.value.length;
            window.DPMdtFines.ensureState(state).query = e.target.value;
            render();
            const el = root.querySelector("#jp-fin-search");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-fin-emit-search" && state.fin?.modal?.kind === "emit") {
            const pos = e.target.selectionStart ?? e.target.value.length;
            state.fin.modal.citQuery = e.target.value;
            render();
            const el = root.querySelector("#jp-fin-emit-search");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-fin-art-q" && state.fin?.modal?.kind === "add") {
            const pos = e.target.selectionStart ?? e.target.value.length;
            state.fin.modal.artQuery = e.target.value;
            state.fin.modal.concept = root.querySelector("#jp-fin-concept")?.value ?? state.fin.modal.concept;
            state.fin.modal.amount = root.querySelector("#jp-fin-amount")?.value ?? state.fin.modal.amount;
            state.fin.modal.months = root.querySelector("#jp-fin-months")?.value ?? state.fin.modal.months;
            render();
            const el = root.querySelector("#jp-fin-art-q");
            if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
            return;
          }
          if (e.target?.id === "jp-cap-search" && window.DPMdtCaptures) {
            const pos = e.target.selectionStart ?? e.target.value.length;
            window.DPMdtCaptures.ensureState(state).query = e.target.value;
            render();
            const el = root.querySelector("#jp-cap-search");
            if (el) {
              el.focus();
              try { el.setSelectionRange(pos, pos); } catch {}
            }
            return;
          }
          if (e.target?.id === "jp-veh-search-list" || e.target?.id === "jp-veh-search-grid") {
            if (window.DPMdtVehicles) {
              const id = e.target.id;
              const pos = e.target.selectionStart ?? e.target.value.length;
              window.DPMdtVehicles.ensureState(state).query = e.target.value;
              render();
              const el = root.querySelector(`#${id}`);
              if (el) {
                el.focus();
                try { el.setSelectionRange(pos, pos); } catch {}
              }
            }
            return;
          }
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
          if (e.target.id === "jp-rad-temp-name" && state.rad?.modal) {
            state.rad.modal.name = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-rad-temp-name");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-rad-move-q" && state.rad?.modal) {
            state.rad.modal.query = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-rad-move-q");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-rad-logs-q" && state.rad?.modal) {
            state.rad.modal.query = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-rad-logs-q");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-cit-search" && state.cit) {
            state.cit.search = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-cit-search");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-cit-ch-q" && state.cit?.modal) {
            state.cit.modal.query = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-cit-ch-q");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.dataset?.jpCitItemFinePct !== undefined && state.cit?.modal?.kind === "charges") {
            const idx = Number(e.target.dataset.jpCitItemFinePct);
            const it = state.cit.modal.selected[idx];
            if (it) {
              const val = Math.round(Number(e.target.value));
              if (!Number.isNaN(val) && val >= 25 && val <= 100) {
                it.finePct = val;
                const caret = e.target.selectionStart;
                render();
                const next = root.querySelector(`[data-jp-cit-item-fine-pct="${idx}"]`);
                if (next) {
                  next.focus();
                  if (typeof caret === "number") next.setSelectionRange(caret, caret);
                }
              }
            }
            return;
          }
          if (e.target.dataset?.jpCitItemMonthsPct !== undefined && state.cit?.modal?.kind === "charges") {
            const idx = Number(e.target.dataset.jpCitItemMonthsPct);
            const it = state.cit.modal.selected[idx];
            if (it) {
              const val = Math.round(Number(e.target.value));
              if (!Number.isNaN(val) && val >= 25 && val <= 100) {
                it.monthsPct = val;
                const caret = e.target.selectionStart;
                render();
                const next = root.querySelector(`[data-jp-cit-item-months-pct="${idx}"]`);
                if (next) {
                  next.focus();
                  if (typeof caret === "number") next.setSelectionRange(caret, caret);
                }
              }
            }
            return;
          }
          if (e.target.id === "jp-cit-book-time-red" && state.cit?.modal) {
            state.cit.modal.timeReduction = Number(e.target.value) || 0;
            render();
            return;
          }
          if (e.target.id === "jp-cit-book-fine-red" && state.cit?.modal) {
            state.cit.modal.fineReduction = Number(e.target.value) || 0;
            render();
            return;
          }
          if (e.target.id === "jp-rad-move-ch-q" && state.rad?.modal) {
            state.rad.modal.query = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-rad-move-ch-q");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-dec-search-inp") {
            state.decSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-dec-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-dec-custom-name" && state.decModal) {
            state.decModal.customName = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-dec-reason" && state.decModal) {
            state.decModal.reason = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-div-search-inp") {
            state.divSearch = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-div-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-div-edit-code" && state.divDraft) {
            state.divDraft.code = (e.target.value || "").toUpperCase();
            return;
          }
          if (e.target.id === "jp-div-edit-name" && state.divDraft) {
            state.divDraft.name = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-div-edit-desc" && state.divDraft) {
            state.divDraft.description = e.target.value || "";
            return;
          }
          if (e.target.id === "jp-div-mem-q" && state.divModal) {
            state.divModal.query = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-div-mem-q");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
            return;
          }
          if (e.target.id === "jp-dsp-search-inp" && state.dsp) {
            state.dsp.search = e.target.value || "";
            const caret = e.target.selectionStart;
            render();
            const next = root.querySelector("#jp-dsp-search-inp");
            if (next) {
              next.focus();
              if (typeof caret === "number") next.setSelectionRange(caret, caret);
            }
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

          if (form.id === "jp-boss-action-form" && state.boss?.modal && window.DPMdtBoss) {
            const m = state.boss.modal;
            const payload = {
              action: m.kind,
              citizenid: root.querySelector("#jp-boss-hire-cid")?.value?.trim() || m.citizenid || "",
              serverId: root.querySelector("#jp-boss-hire-sid")?.value?.trim() || m.serverId || "",
              targetName: m.targetName || "",
              grade: m.kind === "save_grade" ? Number(root.querySelector("#jp-boss-grade-lvl")?.value) : m.grade,
              gradeName: (root.querySelector("#jp-boss-grade-name")?.value || "").trim(),
              payment: Number(root.querySelector("#jp-boss-grade-pay")?.value) || 0,
              isboss: Boolean(m.isboss),
              amount: Number(root.querySelector("#jp-boss-amount")?.value) || 0,
              cycles: Number(root.querySelector("#jp-boss-cycles")?.value) || 1,
              onlyOnDuty: Boolean(m.onlyOnDuty),
              reason: (root.querySelector("#jp-boss-reason")?.value || "").trim(),
            };
            const res = await jpCall("mdtBossAction", payload);
            state.boss.modal = null;
            state.boss.feedback = res?.message || (res?.ok ? "Acción ejecutada." : "No se pudo completar la acción.");
            const boot = await jpCall("mdtBossBootstrap", {});
            if (boot && boot.ok) {
              state.boss.perms = boot.perms || null;
              state.boss.grades = Array.isArray(boot.grades) ? boot.grades : [];
              state.boss.balance = Number(boot.balance) || 0;
              state.societyBalance = state.boss.balance;
              state.boss.statements = Array.isArray(boot.statements) ? boot.statements : [];
              state.boss.holds = Array.isArray(boot.holds) ? boot.holds : [];
              state.boss.logs = Array.isArray(boot.logs) ? boot.logs : [];
              state.boss.onlineCandidates = Array.isArray(boot.onlineCandidates) ? boot.onlineCandidates : [];
            }
            await refreshPortalData();
            render();
            return;
          }

          if (form.id === "jp-sdiv-create-form" && state.sdiv?.modal && state.account) {
            const m = state.sdiv.modal;
            const title = (root.querySelector("#jp-sdiv-title")?.value || "").trim();
            if (!title) return;
            const f1 = (root.querySelector("#jp-sdiv-f1")?.value || "").trim();
            const f2 = (root.querySelector("#jp-sdiv-f2")?.value || "").trim();
            const f3 = (root.querySelector("#jp-sdiv-f3")?.value || "").trim();
            const body = (root.querySelector("#jp-sdiv-body")?.value || "").trim();
            const res = await jpCall("jobPortalCreateRecord", {
              portal: portalKey,
              jobName: state.account.jobName,
              category: m.cat,
              title,
              subtitle: f1,
              status: m.status || "Activo",
              body,
              authorName: state.account.displayName,
              meta: { f1, f2, f3, checks: Array.isArray(m.checks) ? m.checks : [] },
            });
            if (res?.ok) {
              state.sdiv.modal = null;
              if (res.id) state.sdiv.selectedId = Number(res.id);
              await refreshPortalData();
            }
            return;
          }

          if (window.DPMdtArmory && state.arm?.modal && form.id && form.id.startsWith("jp-arm-")) {
            const m = state.arm.modal;
            const prof = window.DPMdtArmory.getProfile(state, m.cid);
            const now = new Date();
            const pad = (n) => String(n).padStart(2, "0");
            const nowStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}, ${pad(now.getHours())}:${pad(now.getMinutes())}`;
            const actor = state.account?.displayName || "Mando";

            if (form.id === "jp-arm-override-form") {
              const newVal = Math.max(0, Math.min(999, Number(root.querySelector("#jp-arm-ov-val")?.value) || 0));
              const reason = (root.querySelector("#jp-arm-ov-reason")?.value || "").trim() || "Ajuste de mando";
              const oldMax = m.curMax === 0 ? "Sin límite" : String(m.curMax);
              const newMax = newVal === 0 ? "Sin límite" : String(newVal);
              prof.overrides[m.itemKey] = newVal;
              prof.overrideLogs.unshift({
                id: "ov-" + Date.now(),
                key: m.itemKey,
                label: m.itemLabel,
                oldMax,
                newMax,
                author: actor,
                date: nowStr,
                reason,
              });
              if (prof.overrideLogs.length > 30) prof.overrideLogs.length = 30;
            } else if (form.id === "jp-arm-reset-form") {
              const reason = (root.querySelector("#jp-arm-reset-reason")?.value || "").trim() || "Logística";
              const idx = prof.assigned.findIndex((a) => String(a.id) === String(m.assignedId));
              if (idx >= 0) {
                const removed = prof.assigned.splice(idx, 1)[0];
                const histItem = prof.history.find((h) => String(h.id) === String(removed.id) || (removed.serial && h.serial === removed.serial));
                if (histItem) {
                  histItem.resetBy = actor;
                  histItem.resetAt = nowStr;
                  histItem.resetReason = reason;
                } else {
                  prof.history.unshift({
                    ...removed,
                    resetBy: actor,
                    resetAt: nowStr,
                    resetReason: reason,
                  });
                }
              }
            } else if (form.id === "jp-arm-mark-form") {
              const def = (window.DPMdtArmory.CATALOG || []).find((x) => x.key === m.itemKey) || {};
              const qty = Math.max(1, Number(root.querySelector("#jp-arm-mark-qty")?.value) || 1);
              const serial = (root.querySelector("#jp-arm-mark-serial")?.value || "").trim();
              const entry = {
                id: "arm-" + Date.now(),
                key: m.itemKey,
                label: m.itemLabel,
                qty: def.mode === "assigned" ? 1 : qty,
                serial: def.serial ? serial : "",
                date: nowStr,
              };
              if (def.mode === "assigned") prof.assigned.unshift(entry);
              else prof.weekly.unshift(entry);
              prof.history.unshift(entry);
              if (prof.history.length > 60) prof.history.length = 60;
            }

            state.arm.modal = null;
            jpCall("mdtSaveArmory", { citizenid: m.cid, ...prof }).catch(() => {});
            render();
            return;
          }

          if (form.id === "jp-fin-form" && state.fin?.modal) {
            const m = state.fin.modal;
            const concept = (root.querySelector("#jp-fin-concept")?.value || "").trim();
            const amount = Math.max(1, Number(root.querySelector("#jp-fin-amount")?.value) || 0);
            const months = Math.max(0, Number(root.querySelector("#jp-fin-months")?.value) || 0);
            if (!concept || amount <= 0) return;

            const now = new Date();
            const pad = (n) => String(n).padStart(2, "0");
            const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
            const actor = `${state.account?.displayName || "Agente"}${state.account?.badgeId ? ` (#${state.account.badgeId})` : ""}`;

            if (m.kind === "edit") {
              if (m.source === "vehicle") {
                const v = (state.veh?.list || []).find((x) => x.plate === m.plate);
                const f = (v?.fines || []).find((x, i) => String(x.id || `vf-${m.plate}-${i}`) === String(m.fineId));
                if (f) {
                  f.reason = concept;
                  f.amount = amount;
                  if (window.DPMdtVehicles) jpCall("mdtSaveVehicleProfile", window.DPMdtVehicles.getPayload(v)).catch(() => {});
                }
              } else {
                const c = (state.cit?.list || []).find((x) => x.citizenid === m.cid);
                const f = (c?.fines || []).find((x, i) => String(x.id || `cf-${i}`) === String(m.fineId));
                if (f) {
                  f.concept = concept;
                  f.amount = amount;
                  f.months = months;
                  jpCall("mdtSaveCitizenProfile", c).catch(() => {});
                }
              }
            } else if (m.kind === "add") {
              const c = (state.cit?.list || []).find((x) => x.citizenid === m.cid);
              if (c) {
                c.fines = Array.isArray(c.fines) ? c.fines : [];
                c.fines.unshift({
                  id: "f-" + Date.now(),
                  concept,
                  amount,
                  months,
                  agent: actor,
                  date: nowStr,
                  type: "Penal",
                  paid: false,
                });
                jpCall("mdtSaveCitizenProfile", c).catch(() => {});
              }
            }
            state.fin.modal = null;
            render();
            return;
          }

          if (form.id === "jp-cap-create-form" && window.DPMdtCaptures && state.account) {
            const suspectName = (root.querySelector("#jp-cap-suspect")?.value || "").trim();
            if (!suspectName) return;
            const suspectCid = (root.querySelector("#jp-cap-cid")?.value || "").trim();
            const jailMonths = Math.max(0, Number(root.querySelector("#jp-cap-months")?.value) || 0);
            const fineAmount = Math.max(0, Number(root.querySelector("#jp-cap-fine")?.value) || 0);
            const cell = (root.querySelector("#jp-cap-cell")?.value || "").trim();
            const plate = (root.querySelector("#jp-cap-plate")?.value || "").trim().toUpperCase();
            const reportId = (root.querySelector("#jp-cap-rep")?.value || "").trim();
            const seizedItems = (root.querySelector("#jp-cap-items")?.value || "").trim();
            const seizedWeapons = (root.querySelector("#jp-cap-weapons")?.value || "").trim();
            const photoRaw = (root.querySelector("#jp-cap-photo-url")?.value || "").trim();
            const photoUrl = photoRaw && !isVideoMediaUrl(photoRaw) ? photoRaw : "";
            const body = (root.querySelector("#jp-cap-notes")?.value || "").trim();

            await jpCall("jobPortalCreateRecord", {
              portal: portalKey,
              jobName: state.account.jobName,
              category: "captures",
              title: suspectName,
              subtitle: [cell, jailMonths > 0 ? `${jailMonths} meses` : "", fineAmount > 0 ? `$${fineAmount}` : ""].filter(Boolean).join(" · "),
              body,
              targetCid: suspectCid,
              targetName: suspectName,
              authorName: state.account.displayName,
              meta: {
                citizenid: suspectCid,
                jailMonths,
                fineAmount,
                cell,
                plate,
                reportId,
                seizedItems,
                seizedWeapons,
                photoUrl,
              },
            });
            if (state.cap) state.cap.createModal = null;
            await refreshPortalData();
            return;
          }

          if (window.DPMdtVehicles && form.id && form.id.startsWith("jp-veh-")) {
            const v = window.DPMdtVehicles.getSelected(state);
            const veh = window.DPMdtVehicles.ensureState(state);
            const nowStr = () => {
              const d = new Date();
              const pad = (n) => String(n).padStart(2, "0");
              return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
            };
            const actor = `${state.account?.displayName || "Agente"}${state.account?.badgeId ? ` (#${state.account.badgeId})` : ""}`;
            const persistV = () => {
              if (v) jpCall("mdtSaveVehicleProfile", window.DPMdtVehicles.getPayload(v)).catch(() => {});
            };

            if (form.id === "jp-veh-photo-url-form" && v && veh.modal?.kind === "photo_url") {
              const url = (root.querySelector("#jp-veh-photo-url-inp")?.value || "").trim();
              if (url && !isVideoMediaUrl(url)) {
                if (veh.modal.side === "rear") v.photoRear = url;
                else v.photoFront = url;
                persistV();
              }
              veh.modal = null;
              render();
              return;
            }
            if (form.id === "jp-veh-custom-tag-form" && v) {
              const inp = root.querySelector("#jp-veh-custom-tag-inp");
              const t = (inp?.value || "").trim();
              if (t) {
                v.tags = Array.isArray(v.tags) ? v.tags : [];
                if (!v.tags.includes(t)) v.tags.push(t);
                persistV();
              }
              render();
              return;
            }
            if (form.id === "jp-veh-loc-form" && v) {
              v.insuranceStatus = veh.modal?.insuranceStatus || v.insuranceStatus || "Vigente";
              v.itvStatus = veh.modal?.itvStatus || v.itvStatus || "Vigente";
              v.colorPrimary = (root.querySelector("#jp-veh-loc-color")?.value || "").trim() || v.colorPrimary;
              v.locationNote = (root.querySelector("#jp-veh-loc-note")?.value || "").trim();
              veh.modal = null;
              persistV();
              render();
              return;
            }
            if (form.id === "jp-veh-inv-form" && v) {
              const loc = (root.querySelector("#jp-veh-inv-loc")?.value || "").trim() || "San Andreas";
              const desc = (root.querySelector("#jp-veh-inv-desc")?.value || "").trim();
              v.involvements = Array.isArray(v.involvements) ? v.involvements : [];
              v.involvements.unshift({
                id: "vi-" + Date.now(),
                type: veh.modal?.invType || "Robo de vehículo",
                location: loc,
                description: desc,
                officer: actor,
                date: nowStr(),
              });
              veh.modal = null;
              persistV();
              render();
              return;
            }
            if (form.id === "jp-veh-fine-form" && v) {
              const reason = (root.querySelector("#jp-veh-fine-reason")?.value || "").trim();
              const amt = Math.max(1, Number(root.querySelector("#jp-veh-fine-amt")?.value) || 0);
              const loc = (root.querySelector("#jp-veh-fine-loc")?.value || "").trim() || "San Andreas";
              if (reason && amt > 0) {
                v.fines = Array.isArray(v.fines) ? v.fines : [];
                v.fines.unshift({
                  id: "vf-" + Date.now(),
                  reason,
                  amount: amt,
                  location: loc,
                  officer: actor,
                  date: nowStr(),
                  paid: false,
                });
                persistV();
              }
              veh.modal = null;
              render();
              return;
            }
            if (form.id === "jp-veh-radar-form" && v) {
              const loc = (root.querySelector("#jp-veh-radar-loc")?.value || "").trim();
              const speed = Math.max(1, Number(root.querySelector("#jp-veh-radar-spd")?.value) || 0);
              const limit = Math.max(1, Number(root.querySelector("#jp-veh-radar-lim")?.value) || 60);
              const fine = Math.max(0, Number(root.querySelector("#jp-veh-radar-fine")?.value) || 0);
              if (loc && speed > 0) {
                v.radars = Array.isArray(v.radars) ? v.radars : [];
                v.radars.unshift({
                  id: "vr-" + Date.now(),
                  location: loc,
                  speed,
                  limit,
                  fine,
                  date: nowStr(),
                });
                persistV();
              }
              veh.modal = null;
              render();
              return;
            }
            if (form.id === "jp-veh-impound-form" && v) {
              const depot = (root.querySelector("#jp-veh-imp-depot")?.value || "").trim() || "Depósito Policial";
              const fee = Math.max(0, Number(root.querySelector("#jp-veh-imp-fee")?.value) || 0);
              const reason = (root.querySelector("#jp-veh-imp-reason")?.value || "").trim();
              if (reason) {
                v.impounds = Array.isArray(v.impounds) ? v.impounds : [];
                v.impounds.unshift({
                  id: "vimp-" + Date.now(),
                  depot,
                  fee,
                  reason,
                  officer: actor,
                  date: nowStr(),
                  status: "En depósito",
                });
                v.impounded = true;
                persistV();
              }
              veh.modal = null;
              render();
              return;
            }
            if (form.id === "jp-veh-note-form" && v) {
              const text = (root.querySelector("#jp-veh-note-txt")?.value || "").trim();
              if (text) {
                v.notes = Array.isArray(v.notes) ? v.notes : [];
                v.notes.unshift({
                  id: "vn-" + Date.now(),
                  text,
                  author: actor,
                  date: nowStr(),
                });
                persistV();
              }
              veh.modal = null;
              render();
              return;
            }
          }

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
              if (portalKey !== "mdt" && typeof showNotification === "function") {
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
              if (portalKey !== "mdt" && typeof showNotification === "function") {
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

          if (form.id === "jp-my-profile-form" && state.account) {
            const fd = new FormData(form);
            const avatarUrl = String(fd.get("avatar") || "").trim();
            if (avatarUrl && isVideoMediaUrl(avatarUrl)) {
              state.authError = "Solo se permiten fotografías para la foto de perfil.";
              state.authSuccess = "";
              render();
              return;
            }
            const res = await jpCall("jobPortalUpdateMyProfile", {
              accountId: state.account.id,
              displayName: String(fd.get("displayName") || "").trim(),
              avatar: avatarUrl,
              callsign: String(fd.get("callsign") || "").trim(),
              workPhone: String(fd.get("workPhone") || "").trim(),
              email: String(fd.get("email") || "").trim(),
              specialty: String(fd.get("specialty") || "").trim(),
              signature: String(fd.get("signature") || "").trim(),
              bio: String(fd.get("bio") || "").trim(),
              defaultView: state.profileDraftDefaultView || state.account.profile?.defaultView || "home",
            });
            if (res?.ok) {
              state.account.displayName = res.displayName || state.account.displayName;
              state.account.profile = res.profile || state.account.profile;
              state.account.avatar = res.profile?.avatar || avatarUrl;
              state.profileDraftAvatar = undefined;
              const meSt = (state.staff || []).find((s) => s.citizenid === state.account.citizenid);
              if (meSt) {
                meSt.name = state.account.displayName;
                if (avatarUrl) meSt.avatar = avatarUrl;
                meSt.workPhone = res.profile?.workPhone || meSt.workPhone;
              }
              state.authError = "";
              state.authSuccess = res.toast || "Perfil actualizado correctamente.";
              await refreshPortalData();
            } else {
              state.authSuccess = "";
              state.authError = res?.message || "No se pudo actualizar el perfil.";
            }
            render();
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

        if (data.action === "radioTempSync") {
          state.tempRadios = Array.isArray(payload.tempRadios) ? payload.tempRadios : [];
          if (state.rad && window.DPMdtRadios) {
            window.DPMdtRadios.syncTempChannels(state.rad, state.tempRadios);
            if (!state.rad.connectedId) state.radioChannel = "NINGUNO";
            if (state.activeView === "radios") render();
          }
          return;
        }
        if (data.action === "jobAnnouncementNotify") {
          if (typeof showNotification === "function") {
            showNotification({
              appName: payload.corp || state.account?.dept?.shortName || "MDT",
              icon: "bell",
              title: payload.title || "Nuevo comunicado",
              message: payload.author ? `Publicado por ${payload.author}` : "Nuevo anuncio departamental.",
              duration: 4500,
            });
          }
          refreshPortalData();
          return;
        }
        if (data.action === "jobDivisionsSync") {
          state.divDraft = null;
          refreshPortalData();
          return;
        }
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
