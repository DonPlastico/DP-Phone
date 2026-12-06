// ==========================================
// LLAMAR (phone) — MAQUETA VISUAL
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "phone",
  cat: "Comunicación",
  name: "Llamar",
  icon: "phone",
  c: ["#5fe08a", "#17883f"],
  desc: "Historial, teclado/contactos, buzón de voz, videollamada y controles",
  size: 150,
});

(() => {
  const APP_ID = "phone";

  const CALL_HISTORY = [
    { name: "Alma", number: "555-0192-401", info: "Saliente · Voz · 02:14", time: "Hoy" },
    { name: "555-0144-820", number: "555-0144-820", info: "Perdida · Voz", time: "Hoy" },
    {
      name: "Grupo · Taller",
      number: "555-0188-100",
      info: "Videollamada · 05:20",
      time: "Ayer",
    },
  ];

  const VOICEMAILS = [
    {
      id: "v1",
      name: "Alma",
      number: "555-0192-401",
      dur: "0:19",
      text: "Buzón de voz: 'Avísame cuando llegues al puente'.",
    },
    {
      id: "v2",
      name: "555-0144-820",
      number: "555-0144-820",
      dur: "0:12",
      text: "Buzón de voz: 'Te llamo luego'.",
    },
  ];

  const callUi = {
    tab: "recent", // "recent" | "keypad" | "voicemail"
    targetNumber: "555-0192-401",
    targetName: "Alma",
    muted: false,
    video: false,
    frontCam: true,
    notice: "",
  };

  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  const icon = (name, cls = "ui-icon") =>
    typeof window.iconifySvg === "function" ? window.iconifySvg(name, cls) : "";

  function showMainView() {
    if (typeof window.hideOverlayApps === "function") window.hideOverlayApps();
    const dScreen = document.getElementById("desktop-screen");
    const dStatus = document.getElementById("desktop-statusbar");
    const hBtn = document.getElementById("home-button");
    const appHost = document.querySelector(".application");
    if (dScreen) dScreen.hidden = true;
    if (dStatus) dStatus.hidden = false;
    if (hBtn) hBtn.hidden = false;
    if (appHost) appHost.hidden = false;

    const sec = document.getElementById("dialer-app");
    if (sec) sec.hidden = false;
    if (typeof state !== "undefined") {
      state.appOpen = true;
      state.screen = APP_ID;
    }
    if (typeof saveUiState === "function") saveUiState();
  }

  function renderPhoneApp() {
    const sec = document.getElementById("dialer-app");
    if (!sec) return;

    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

    sec.innerHTML = `
      <header class="msg-top">
        <div class="msg-title-wrap">
          <span class="hub-kicker">IFRUIT OS · LLAMADAS</span>
          <div class="msg-title-row">
            <h2>Llamadas</h2>
            <span class="hub-tag">MAQUETA</span>
          </div>
        </div>
        <div class="msg-tabs">
          <button type="button" class="hub-chip ${callUi.tab === "recent" ? "active" : ""}" data-call-t="recent">Historial</button>
          <button type="button" class="hub-chip ${callUi.tab === "keypad" ? "active" : ""}" data-call-t="keypad">Teclado / Contactos</button>
          <button type="button" class="hub-chip ${callUi.tab === "voicemail" ? "active" : ""}" data-call-t="voicemail">Buzón de voz</button>
        </div>
      </header>

      ${callUi.notice ? `<div class="hub-notice-bar"><span>${esc(callUi.notice)}</span></div>` : ""}

      <div class="call-layout-grid">
        <section class="call-stage-card">
          <span class="hub-kicker">DESTINO Y CONTROLES EN LLAMADA (MUESTRA)</span>
          <div class="call-target-box">
            <strong>${esc(callUi.targetName || callUi.targetNumber || "Sin número")}</strong>
            <input type="text" id="call-num-inp" value="${esc(callUi.targetNumber)}" placeholder="Número a marcar..." />
          </div>

          <div class="call-controls-grid">
            <button type="button" class="hub-btn-xs light" data-call-demo="Llamando por voz a ${esc(callUi.targetNumber)} (demo)">
              ${icon("phone", "ui-icon")}<span>Llamar</span>
            </button>
            <button type="button" class="hub-btn-xs ${callUi.video ? "active" : ""}" id="call-btn-video">
              ${icon("camera", "ui-icon")}<span>${callUi.video ? "Vídeo ON" : "Videollamada"}</span>
            </button>
            <button type="button" class="hub-btn-xs ${callUi.muted ? "active" : ""}" id="call-btn-mute">
              ${icon("microphone", "ui-icon")}<span>${callUi.muted ? "Silenciado" : "Silenciar"}</span>
            </button>
            <button type="button" class="hub-btn-xs" id="call-btn-cam">
              ${icon("refresh", "ui-icon")}<span>Cámara: ${callUi.frontCam ? "Frontal" : "Trasera"}</span>
            </button>
          </div>

          <div class="call-controls-grid" data-dp-style="dp-llamar-margin-top-6px">
            <button type="button" class="hub-btn-xs" data-jump-msg-num="${esc(callUi.targetNumber)}" data-jump-msg-name="${esc(callUi.targetName)}">
              ${icon("message-circle", "ui-icon")}<span>Ir a Mensajes</span>
            </button>
            <button type="button" class="hub-btn-xs" data-jump-ct-num="${esc(callUi.targetNumber)}" data-jump-ct-name="${esc(callUi.targetName)}">
              ${icon("address-book", "ui-icon")}<span>Ir a Contactos</span>
            </button>
          </div>

          ${
            callUi.tab === "keypad"
              ? `
            <div class="call-pad" data-dp-style="dp-llamar-margin-top-10px">
              ${keys.map((k) => `<button type="button" class="call-pad-key" data-pad-k="${k}">${k}</button>`).join("")}
            </div>
          `
              : ""
          }
        </section>

        <aside class="call-list-card">
          <span class="hub-kicker">${callUi.tab === "voicemail" ? "BUZÓN DE VOZ" : "HISTORIAL DE LLAMADAS"}</span>
          <div class="hub-stack">
            ${
              callUi.tab === "voicemail"
                ? VOICEMAILS.map(
                    (v) => `
                <div class="hub-card-row">
                  <div>
                    <strong>${esc(v.name)} · ${esc(v.dur)}</strong>
                    <span>${esc(v.text)}</span>
                  </div>
                  <button type="button" class="hub-btn-xs" data-pick-call="${esc(v.number)}" data-pick-name="${esc(v.name)}">Marcar</button>
                </div>
              `,
                  ).join("")
                : CALL_HISTORY.map(
                    (h) => `
                <div class="hub-card-row">
                  <div>
                    <strong>${esc(h.name)}</strong>
                    <span>${esc(h.info)} · ${esc(h.time)}</span>
                  </div>
                  <div class="msg-chat-btns">
                    <button type="button" class="hub-btn-xs light" data-pick-call="${esc(h.number)}" data-pick-name="${esc(h.name)}">Llamar</button>
                    <button type="button" class="hub-btn-xs" data-jump-msg-num="${esc(h.number)}" data-jump-msg-name="${esc(h.name)}">Chat</button>
                  </div>
                </div>
              `,
                  ).join("")
            }
          </div>
        </aside>
      </div>
    `;
  }

  function bindPhone() {
    const sec = document.getElementById("dialer-app");
    if (!sec || sec.dataset.bound) return;
    sec.dataset.bound = "1";

    sec.addEventListener("input", (e) => {
      if (e.target.id === "call-num-inp") {
        callUi.targetNumber = e.target.value;
        callUi.targetName = "";
      }
    });

    sec.addEventListener("click", (e) => {
      const goHub = e.target.closest("[data-hub-go]");
      if (goHub) {
        const t = goHub.dataset.hubGo;
        if (t === "messages") window.DP_APP_HANDLERS?.messages?.();
        else if (t === "contacts") window.DP_APP_HANDLERS?.contacts?.();
        else {
          showMainView();
          renderPhoneApp();
        }
        return;
      }

      const tBtn = e.target.closest("[data-call-t]");
      if (tBtn) {
        callUi.tab = tBtn.dataset.callT || "recent";
        renderPhoneApp();
        return;
      }

      const padK = e.target.closest("[data-pad-k]");
      if (padK) {
        callUi.targetNumber = `${callUi.targetNumber || ""}${padK.dataset.padK}`;
        renderPhoneApp();
        return;
      }

      const pickCall = e.target.closest("[data-pick-call]");
      if (pickCall) {
        callUi.targetNumber = pickCall.dataset.pickCall || "";
        callUi.targetName = pickCall.dataset.pickName || "";
        callUi.notice = `Marcando ${callUi.targetName || callUi.targetNumber} (demo)`;
        renderPhoneApp();
        return;
      }

      const jumpMsg = e.target.closest("[data-jump-msg-num]");
      if (jumpMsg) {
        window.DP_HUB_BRIDGE?.openMessageWith?.({
          number: jumpMsg.dataset.jumpMsgNum || callUi.targetNumber,
          name: jumpMsg.dataset.jumpMsgName || callUi.targetName,
        });
        return;
      }

      const jumpCt = e.target.closest("[data-jump-ct-num]");
      if (jumpCt) {
        window.DP_HUB_BRIDGE?.openContactEditor?.({
          number: jumpCt.dataset.jumpCtNum || callUi.targetNumber,
          name: jumpCt.dataset.jumpCtName || callUi.targetName,
        });
        return;
      }

      if (e.target.closest("#call-btn-mute")) {
        callUi.muted = !callUi.muted;
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#call-btn-video")) {
        callUi.video = !callUi.video;
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#call-btn-cam")) {
        callUi.frontCam = !callUi.frontCam;
        renderPhoneApp();
        return;
      }

      const demo = e.target.closest("[data-call-demo]");
      if (demo) {
        callUi.notice = demo.dataset.callDemo;
        renderPhoneApp();
      }
    });
  }

  window.DP_HUB_BRIDGE = Object.assign(window.DP_HUB_BRIDGE || {}, {
    openCallWith({ number, name, video }) {
      if (number) callUi.targetNumber = number;
      if (name !== undefined) callUi.targetName = name;
      if (typeof video === "boolean") callUi.video = video;
      callUi.tab = "keypad";
      callUi.notice = `Llamada preparada para ${callUi.targetName || callUi.targetNumber} (demo)`;
      showMainView();
      bindPhone();
      renderPhoneApp();
    },
  });

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = () => {
    showMainView();
    bindPhone();
    renderPhoneApp();
  };
})();
