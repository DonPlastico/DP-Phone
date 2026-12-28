// ==========================================
// DARKCHAT - Red cifrada anónima sin vinculación a IMEI ni SIM
// TODO se guarda en la BASE DE DATOS (dp_phone_darkchat_*): perfiles, chats, integrantes,
// roles/permisos y mensajes. Este archivo ya no contiene ningún chat ni dato de ejemplo.
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "darkchat",
  cat: "Comunicación",
  name: "DarkChat",
  icon: "ghost-2",
  c: ["#3b3b44", "#0c0c10"],
  desc: "Red anónima cifrada, chats y canales de difusión",
  size: 120,
});

(function initDarkChat() {
  const appEl = document.getElementById("darkchat-app");
  if (!appEl) return;

  const escHtml = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );

  const ROLE_PRESETS = {
    owner: {
      id: "owner",
      label: "Dueño",
      canInvite: true,
      canAdd: true,
      canKick: true,
      canModify: true,
      canPost: true,
    },
    warden: {
      id: "warden",
      label: "Capo / Mod",
      canInvite: true,
      canAdd: true,
      canKick: true,
      canModify: true,
      canPost: true,
    },
    courier: {
      id: "courier",
      label: "Enlace",
      canInvite: true,
      canAdd: true,
      canKick: false,
      canModify: false,
      canPost: true,
    },
    member: {
      id: "member",
      label: "Miembro",
      canInvite: false,
      canAdd: false,
      canKick: false,
      canModify: false,
      canPost: true,
    },
    observer: {
      id: "observer",
      label: "Espectador",
      canInvite: false,
      canAdd: false,
      canKick: false,
      canModify: false,
      canPost: false,
    },
  };

  const ROLE_OPTIONS = [
    { value: "owner", label: "Dueño" },
    { value: "warden", label: "Capo / Mod" },
    { value: "courier", label: "Enlace" },
    { value: "member", label: "Miembro" },
    { value: "observer", label: "Espectador" },
  ];

  const GROUP_COLORS = [
    "#e4e4e7",
    "#a1a1aa",
    "#d4d4d8",
    "#9ca3af",
    "#f4f4f5",
    "#71717a",
    "#52525b",
  ];

  // ------------------------------------------------------------
  // ESTADO: solo lo que se ve en pantalla. Los chats, perfiles, mensajes, roles y
  // permisos viven en la BASE DE DATOS: aquí no se guarda nada (ni localStorage).
  // ------------------------------------------------------------
  const state = {
    profile: {
      id: 0,
      alias: "…",
      bio: "",
      stealthBadge: "MODO FANTASMA ACTIVO",
      ephemeralHours: 24,
    },
    chats: [], // salas en las que estoy (las manda el servidor)
    broadcasts: [], // directorio público de difusión
    loading: true,
    loadError: "",
    activePage: "chats",
    activeChatId: null,
    rightInspectorTab: "chat",
    chatFilterType: "all",
    exploreQuery: "",
    exploreFilter: "all",
  };
  let chatSearchQuery = "";
  let modalMode = null;
  let modalTargetChatId = null;
  let modalTargetMemberId = null;
  let openCustomDropdownId = null;
  let modalBusy = false;
  let sending = false;
  let modalColor = GROUP_COLORS[0];
  let modalSelects = {};
  let modalCreateType = "group"; // "direct" | "group" | "broadcast"
  let modalAccessType = "invite"; // "invite" | "open" | "pin"
  let modalInitialAliases = [];
  let revealProfileId = false;
  let authScreen = "welcome"; // "welcome" | "register" | "login"
  let requiresAliasSetup = false;
  let profileDraft = {
    stealthBadge: "MODO FANTASMA ACTIVO",
    ephemeralHours: 24,
    allowInvites: true,
    showOnline: true,
    notifications: true,
  };

  // Limpia restos de la versión antigua que guardaba chats en el navegador
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("dpPhone.DarkChat."))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}

  const RANDOM_PREFIXES = ["GHOST", "WRAITH", "CIPHER", "NULL", "NOVA", "SHADE", "ZERO"];

  // Llamada al servidor (cl_main.lua -> sv_main.lua -> base de datos)
  async function dc(name, payload) {
    if (typeof devMode !== "undefined" && devMode) {
      if (name === "dcBootstrap") {
        return {
          ok: true,
          profile: {
            id: 1,
            alias: "DEV_0000",
            bio: "",
            stealthBadge: "MODO FANTASMA ACTIVO",
            ephemeralHours: 24,
          },
          chats: [],
          broadcasts: [],
        };
      }
      return { ok: false, message: "Modo desarrollo: sin base de datos." };
    }
    try {
      const res = await nui(name, payload || {});
      return res && typeof res === "object"
        ? res
        : { ok: false, message: "Sin respuesta del servidor." };
    } catch {
      return { ok: false, message: "No se pudo conectar con el servidor." };
    }
  }

  function notify(icon, title, message, duration = 2600) {
    if (typeof showNotification === "function") {
      showNotification({ appName: "DarkChat", icon, title, message, duration });
    }
  }

  const sameId = (a, b) => String(a) === String(b);
  const findChat = (id) =>
    state.chats.find((c) => sameId(c.id, id)) ||
    state.broadcasts.find((c) => sameId(c.id, id));

  function formatTs(ts) {
    if (!ts) return "";
    const d = new Date(ts * 1000);
    const hm = new Intl.DateTimeFormat("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
    if (d.toDateString() === new Date().toDateString()) return hm;
    const dm = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit" }).format(
      d,
    );
    return `${dm} ${hm}`;
  }

  function normMsg(m) {
    return {
      ...m,
      time: formatTs(m.ts),
      mine: Number(m.senderId) === Number(state.profile.id),
    };
  }

  function normChat(c) {
    const ch = { ...c };
    if (ch.lastMessage)
      ch.lastMessage = { ...ch.lastMessage, time: formatTs(ch.lastMessage.ts) };
    if (Array.isArray(ch.messages)) ch.messages = ch.messages.map(normMsg);
    return ch;
  }

  // Conserva lo escrito en los campos al repintar (p. ej. al llegar un mensaje en directo)
  const DRAFT_SELECTOR = '[id^="gn-m-"], [id^="gn-p-"], [id^="gn-edit-"], #gn-msg-input';
  function captureDraft() {
    const out = { fields: {}, focus: null, pos: 0 };
    appEl.querySelectorAll(DRAFT_SELECTOR).forEach((el) => {
      if (el.id && "value" in el) out.fields[el.id] = el.value;
    });
    const active = document.activeElement;
    if (active && appEl.contains(active) && active.id) {
      out.focus = active.id;
      out.pos = active.selectionStart ?? 0;
    }
    return out;
  }
  function restoreDraft(draft) {
    Object.entries(draft.fields).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el && "value" in el) el.value = value;
    });
    if (draft.focus) {
      const el = document.getElementById(draft.focus);
      if (el) {
        el.focus();
        try {
          el.setSelectionRange(draft.pos, draft.pos);
        } catch {}
      }
    }
  }

  function renderStatusScreen() {
    return `
      <header class="gn-topbar">
        <div class="gn-brand">
          <div class="gn-brand-badge">${window.iconifySvg("ghost-2", "ui-icon")}</div>
          <div class="gn-brand-copy"><div class="gn-title-line"><h2>DarkChat</h2></div></div>
        </div>
      </header>
      <div class="gn-empty-stage">
        ${window.iconifySvg("ghost-2", "ui-icon")}
        <strong>${state.loading ? "Conectando con la red cifrada…" : escHtml(state.loadError)}</strong>
        ${state.loadError ? '<div class="gn-empty-actions"><button type="button" class="gn-top-btn primary" data-gn-retry>Reintentar</button></div>' : ""}
      </div>`;
  }

  // ------------------------------------------------------------
  // CARGA DESDE LA BASE DE DATOS
  // ------------------------------------------------------------
  let loadAllPromise = null;
  let lastBootstrapAt = 0;

  async function loadAll(force = false) {
    const now = Date.now();
    if (loadAllPromise) return loadAllPromise;
    if (!force && !state.loadError && state.chats.length > 0 && now - lastBootstrapAt < 2500) {
      state.loading = false;
      render();
      return true;
    }

    loadAllPromise = (async () => {
      try {
        const res = await dc("dcBootstrap");
        if (!res.ok) {
          state.loading = false;
          state.loadError = res.message || "No se pudo conectar con DarkChat.";
          render();
          return false;
        }
        lastBootstrapAt = Date.now();
        state.profile = res.profile || {
          id: 0,
          alias: "",
          bio: "",
          stealthBadge: "MODO FANTASMA ACTIVO",
          ephemeralHours: 24,
        };
        requiresAliasSetup = Boolean(
          res.needsAlias ||
          res.requiresAlias ||
          !state.profile?.alias ||
          state.profile.alias === "…",
        );
        state.chats = (res.chats || []).map((c) => {
          const fresh = normChat(c);
          const prev = state.chats.find((p) => sameId(p.id, c.id));
          if (prev) {
            fresh.members = prev.members;
            fresh.messages = prev.messages;
          }
          return fresh;
        });
        state.broadcasts = (res.broadcasts || []).map(normChat);
        state.loading = false;
        state.loadError = "";
        if (!state.chats.some((c) => sameId(c.id, state.activeChatId))) {
          state.activeChatId = state.chats[0]?.id ?? null;
        }
        render();
        await new Promise((r) => setTimeout(r, 350));
        await loadActiveChat();
        return true;
      } finally {
        loadAllPromise = null;
      }
    })();

    return loadAllPromise;
  }

  async function loadActiveChat() {
    const chat = getActiveChat();
    if (!chat) return;
    const res = await dc("dcGetChat", { chatId: chat.id });
    if (!res.ok) {
      if (res.gone) {
        state.chats = state.chats.filter((c) => !sameId(c.id, chat.id));
        state.activeChatId = state.chats[0]?.id ?? null;
        render();
      }
      return;
    }
    const idx = state.chats.findIndex((c) => sameId(c.id, res.chat.id));
    if (idx >= 0) state.chats[idx] = normChat(res.chat);
    render();
  }

  async function refreshBroadcasts() {
    const res = await dc("dcGetBroadcasts");
    if (res.ok) {
      state.broadcasts = (res.broadcasts || []).map(normChat);
      render();
    }
  }

  function replaceChat(chat) {
    const fresh = normChat(chat);
    const idx = state.chats.findIndex((c) => sameId(c.id, fresh.id));
    if (idx >= 0) state.chats[idx] = fresh;
    else state.chats.unshift(fresh);
    return fresh;
  }

  // ------------------------------------------------------------
  // EVENTOS EN TIEMPO REAL (otros jugadores)
  // ------------------------------------------------------------
  let refreshTimer = null;
  function refreshSoon() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      loadAll();
    }, 250);
  }

  function handleLiveEvent(ev) {
    if (!ev || state.loading) return;
    const visible = !appEl.hidden;
    if (ev.type === "message") {
      const chat = state.chats.find((c) => sameId(c.id, ev.chatId));
      if (!chat) return refreshSoon();
      const msg = normMsg(ev.message);
      chat.lastMessage = { text: msg.text, ts: msg.ts, time: msg.time };
      chat.messageCount = (chat.messageCount || 0) + 1;
      if (Array.isArray(chat.messages)) chat.messages.push(msg);
      const viewing =
        visible &&
        state.activePage === "chats" &&
        sameId(state.activeChatId, chat.id) &&
        state.rightInspectorTab === "chat";
      if (viewing) {
        chat.unread = 0;
        dc("dcMarkRead", { chatId: chat.id });
      } else {
        chat.unread = (chat.unread || 0) + 1;
        notify("message", chat.name, `${msg.senderAlias}: ${msg.text}`);
      }
      if (visible) render();
    } else if (ev.type === "removed") {
      state.chats = state.chats.filter((c) => !sameId(c.id, ev.chatId));
      if (sameId(state.activeChatId, ev.chatId))
        state.activeChatId = state.chats[0]?.id ?? null;
      if (visible) render();
      refreshSoon();
    } else if (ev.type === "refresh") {
      refreshSoon();
    }
  }

  async function joinBroadcast(chatId, pin, { goToChat = false } = {}) {
    const res = await dc("dcJoinBroadcast", { chatId: Number(chatId), pin: pin || "" });
    if (!res.ok) {
      notify("lock", "No se pudo unir", res.message || "PIN incorrecto.");
      return false;
    }
    await loadAll();
    state.activeChatId = res.chat.id;
    if (goToChat) {
      state.activePage = "chats";
      state.rightInspectorTab = "chat";
    }
    render();
    loadActiveChat();
    notify(
      "broadcast",
      "Unido a difusión",
      `Ahora sigues ${res.chat.name} en Mis Chats.`,
      2400,
    );
    return true;
  }

  function openModal(mode, targetChatId = null, targetMemberId = null) {
    openCustomDropdownId = null;
    if (mode === "create-direct" || mode === "create-group" || mode === "create-broadcast") {
      modalMode = "new-chat";
      modalCreateType =
        mode === "create-direct"
          ? "direct"
          : mode === "create-broadcast"
            ? "broadcast"
            : "group";
    } else {
      modalMode = mode;
    }
    modalTargetChatId = targetChatId;
    modalTargetMemberId = targetMemberId;
    modalSelects = {};
    modalInitialAliases = [];
    modalAccessType = modalCreateType === "broadcast" ? "open" : "invite";
    modalColor = GROUP_COLORS[0];
    if (mode === "profile") {
      revealProfileId = false;
      profileDraft = {
        stealthBadge: state.profile.stealthBadge || "MODO FANTASMA ACTIVO",
        ephemeralHours: Number(state.profile.ephemeralHours) || 24,
        allowInvites: state.profile.allowInvites !== false,
        showOnline: state.profile.showOnline !== false,
        notifications: state.profile.notifications !== false,
      };
    }
    render();
  }

  function getJoinedChats() {
    return state.chats;
  }

  function getActiveChat() {
    const joined = getJoinedChats();
    if (!joined.length) return null;
    return joined.find((c) => String(c.id) === String(state.activeChatId)) || joined[0];
  }

  function getMyMemberInChat(chat) {
    return chat
      ? (chat.members || []).find((m) => Number(m.id) === Number(state.profile.id)) || null
      : null;
  }

  function canUser(chat, permKey) {
    if (!chat) return false;
    if (chat.isOwner || chat.myRole === "owner") return true;
    return Boolean(chat.myPerms && chat.myPerms[permKey]);
  }

  function getInitials(label) {
    const clean = String(label || "GN").trim();
    const parts = clean.split(/[\s_·-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  function renderAvatarBadge(chat, sizeClass = "md") {
    const bg = chat.color || "#e4e4e7";
    if (chat.photoUrl) {
      return `<div class="gn-avatar ${sizeClass} has-image" style="--avatar-color:${escHtml(bg)}"><img src="${escHtml(chat.photoUrl)}" alt="${escHtml(chat.name)}" onerror="this.remove()" /></div>`;
    }
    return `<div class="gn-avatar ${sizeClass} has-color" style="--avatar-color:${escHtml(bg)}"><span>${escHtml(getInitials(chat.name))}</span></div>`;
  }

  function getAccessBadgeText(access) {
    if (access === "open") return "PÚBLICO · SIN CLAVE";
    if (access === "pin") return "PRIVADO · PIN";
    return "SOLO INVITACIÓN";
  }

  function renderCustomSelect({ id, value, options, disabled = false, compact = false }) {
    const selectedOpt = options.find((o) => o.value === value) || options[0];
    const isOpen = !disabled && openCustomDropdownId === id;
    const labelText = selectedOpt ? selectedOpt.label : String(value ?? "");
    return `
      <div class="custom-sound-select gn-custom-select ${compact ? "is-compact" : ""}" data-gn-select-wrap="${escHtml(id)}">
        <button type="button" class="custom-sound-trigger ${isOpen ? "is-open" : ""}" data-gn-select-trigger="${escHtml(id)}" ${disabled ? "disabled" : ""}>
          <span class="gn-select-value">${escHtml(labelText)}</span>
          <span class="custom-sound-chevron">${window.iconifySvg("chevron-down", "ui-icon")}</span>
        </button>
        ${
          isOpen
            ? `<div class="custom-sound-menu" role="listbox">${options
                .map((opt) => {
                  const isSel = opt.value === value;
                  return `<button type="button" class="custom-sound-option ${isSel ? "active" : ""}" data-gn-select-id="${escHtml(id)}" data-gn-select-val="${escHtml(opt.value)}"><span>${escHtml(opt.label)}</span>${isSel ? `<strong>✓</strong>` : ""}</button>`;
                })
                .join("")}</div>`
            : ""
        }
      </div>
    `;
  }

  function renderOnboardingScreen() {
    const imeiLabel = window.PhoneData?.imei
      ? `IMEI · ${String(window.PhoneData.imei).slice(-6)}`
      : "SIN RASTRO DE SIM";

    return `
      <header class="gn-topbar">
        <div class="gn-brand">
          <div class="gn-brand-badge">${window.iconifySvg("ghost-2", "ui-icon")}</div>
          <div class="gn-brand-copy">
            <div class="gn-title-line">
              <h2>DarkChat</h2>
              <span class="gn-alias-chip">${escHtml(imeiLabel)}</span>
            </div>
          </div>
        </div>
      </header>

      <div class="gn-auth-stage">
        <div class="gn-auth-card">
          <div class="gn-auth-icon-box">
            ${window.iconifySvg("ghost-2", "ui-icon")}
          </div>
          <h3>Dark Chat</h3>
          <p class="gn-auth-lead">
            Canales, grupos y chats bajo un alias. Sin número de teléfono, sin nombre real.
          </p>

          ${
            authScreen === "welcome"
              ? `
            <div class="gn-auth-actions-stack">
              <button type="button" class="gn-auth-btn primary" id="gn-go-register">
                Crear un alias
              </button>
              <button type="button" class="gn-auth-btn secondary" id="gn-go-login">
                Iniciar sesión con un alias
              </button>
            </div>
          `
              : authScreen === "register"
                ? `
            <form class="gn-auth-form" id="gn-register-form">
              <label class="gn-field">
                <span>Nuevo alias</span>
                <div class="gn-inline-input-row">
                  <input type="text" id="gn-reg-alias" maxlength="20" placeholder="Ej: CIPHER_4092" required />
                  <button type="button" class="gn-top-btn" id="gn-reg-random">Aleatorio</button>
                </div>
              </label>
              <label class="gn-field">
                <span>Nuevo alias</span>
                <div class="gn-inline-input-row">
                  <input type="text" id="gn-reg-alias" maxlength="20" placeholder="Ej: CIPHER_4092" autocomplete="off" required />
                  <button type="button" class="gn-top-btn" id="gn-reg-random">Aleatorio</button>
                </div>
              </label>
              <label class="gn-field">
                <span>Contraseña</span>
                <input type="password" id="gn-reg-pass" maxlength="32" placeholder="Crea una contraseña" autocomplete="new-password" required />
              </label>
              <label class="gn-field">
                <span>Confirmar contraseña</span>
                <input type="password" id="gn-reg-pass-confirm" maxlength="32" placeholder="Repite la contraseña" autocomplete="new-password" required />
              </label>
              <div class="gn-auth-form-foot">
                <button type="button" class="gn-btn-cancel" id="gn-back-welcome">Volver</button>
                <button type="submit" class="gn-top-btn primary">Crear cuenta</button>
              </div>
            </form>
          `
                : `
            <form class="gn-auth-form" id="gn-login-form">
              <label class="gn-field">
                <span>Alias</span>
                <input type="text" id="gn-login-alias" maxlength="20" placeholder="Tu alias" autocomplete="username" required />
              </label>
              <label class="gn-field">
                <span>Contraseña</span>
                <input type="password" id="gn-login-pass" maxlength="32" placeholder="Tu contraseña" autocomplete="current-password" required />
              </label>
              <div class="gn-auth-form-foot">
                <button type="button" class="gn-btn-cancel" id="gn-back-welcome">Volver</button>
                <button type="submit" class="gn-top-btn primary">Iniciar sesión</button>
              </div>
            </form>
          `
          }

          <div class="gn-auth-footer-note">
            ${window.iconifySvg("lock", "ui-icon")}
            <span>Solo alias. Sin números, sin nombres.</span>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    const draft = captureDraft();
    if (state.loading || state.loadError) {
      appEl.innerHTML = renderStatusScreen();
      appEl.querySelector("[data-gn-retry]")?.addEventListener("click", () => {
        state.loading = true;
        state.loadError = "";
        render();
        loadAll();
      });
      return;
    }

    if (requiresAliasSetup) {
      appEl.innerHTML = renderOnboardingScreen();
      bindEvents();
      return;
    }
    const joinedChats = getJoinedChats();
    const filteredJoinedChats = joinedChats.filter((c) => {
      if (state.chatFilterType !== "all" && c.type !== state.chatFilterType) return false;
      if (!chatSearchQuery.trim()) return true;
      const q = chatSearchQuery.trim().toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.inviteCode || "").toLowerCase().includes(q)
      );
    });
    const broadcastList = state.broadcasts;
    const filteredBroadcasts = broadcastList.filter((c) => {
      const q = state.exploreQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.description || "").toLowerCase().includes(q) ||
        (c.inviteCode || "").toLowerCase().includes(q);
      const matchFilter =
        state.exploreFilter === "all" ||
        (state.exploreFilter === "open" && c.access === "open") ||
        (state.exploreFilter === "pin" && c.access === "pin");
      return matchQuery && matchFilter;
    });
    const activeChat = getActiveChat();
    if (activeChat) {
      state.activeChatId = activeChat.id;
      activeChat.unread = 0;
    }

    const prevFeedEl = document.getElementById("gn-messages-feed");
    const prevChatId = appEl.dataset.gnRenderedChatId || "";
    const nextChatId = activeChat ? String(activeChat.id) : "";
    const switchedChat = prevChatId !== nextChatId;
    const wasAtBottom = !prevFeedEl || switchedChat || (window.dpIsNearBottom ? window.dpIsNearBottom(prevFeedEl, 75) : true);
    appEl.dataset.gnRenderedChatId = nextChatId;

    const doDarkRender = () => {
      appEl.innerHTML = `
      <header class="gn-topbar">
        <div class="gn-brand">
          <div class="gn-brand-badge">${window.iconifySvg("ghost-2", "ui-icon")}</div>
          <div class="gn-brand-copy">
            <div class="gn-title-line">
              <h2>DarkChat</h2>
              <span class="gn-alias-chip" title="Tu alias anónimo actual">
                ${window.iconifySvg("shield-lock", "ui-icon")}
                <span>${escHtml(state.profile.alias)}</span>
              </span>
            </div>
          </div>
        </div>
        <nav class="gn-main-tabs" role="tablist" aria-label="Secciones de DarkChat">
          <button type="button" class="gn-main-tab ${state.activePage === "chats" ? "active" : ""}" data-gn-page="chats">
            ${window.iconifySvg("message", "ui-icon")}<span>Mis Chats (${joinedChats.length})</span>
          </button>
          <button type="button" class="gn-main-tab ${state.activePage === "explore" ? "active" : ""}" data-gn-page="explore">
            ${window.iconifySvg("broadcast", "ui-icon")}<span>Explorar Difusión (${broadcastList.length})</span>
          </button>
        </nav>
        <div class="gn-topbar-actions">
          <button type="button" class="gn-top-btn" data-gn-modal="profile" title="Perfil, borrar chats y borrar historial">
            ${window.iconifySvg("shield-lock", "ui-icon")}<span>Perfil</span>
          </button>
          <button type="button" class="gn-top-btn" data-gn-modal="join-code" title="Entrar por código cifrado">
            ${window.iconifySvg("key", "ui-icon")}<span>Código</span>
          </button>
        </div>
      </header>
      ${state.activePage === "chats" ? renderMyChatsPage(filteredJoinedChats, activeChat) : renderExploreBroadcastPage(filteredBroadcasts, broadcastList)}
      ${renderModalOverlay()}
    `;
    };

    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(appEl, doDarkRender, { skipIds: wasAtBottom ? ["gn-messages-feed"] : [] });
    } else {
      doDarkRender();
    }

    const feedEl = document.getElementById("gn-messages-feed");
    if (feedEl && wasAtBottom) feedEl.scrollTop = feedEl.scrollHeight;
    restoreDraft(draft);
    bindEvents();
  }

  function renderMyChatsPage(filteredJoinedChats, activeChat) {
    return `
      <div class="gn-workspace-chats">
        <aside class="gn-col-chats">
          <div class="gn-pane-head">
            <div><span class="gn-pane-eyebrow">SALAS EN LAS QUE ESTÁS</span><h3>Mis Chats (${filteredJoinedChats.length})</h3></div>
            <div class="gn-head-mini-btns">
              <button type="button" class="gn-icon-action" data-gn-modal="create-direct" title="Nuevo chat directo 1 a 1">${window.iconifySvg("user-plus", "ui-icon")}</button>
              <button type="button" class="gn-icon-action" data-gn-modal="create-group" title="Crear grupo cifrado">${window.iconifySvg("plus", "ui-icon")}</button>
            </div>
          </div>
          <div class="gn-search-box">
            ${window.iconifySvg("search", "ui-icon")}
            <input type="search" id="gn-chat-search" value="${escHtml(chatSearchQuery)}" placeholder="Buscar por nombre, alias o código..." autocomplete="off" />
          </div>
          <div class="gn-type-filters">
            <button type="button" class="gn-filter-chip ${state.chatFilterType === "all" ? "active" : ""}" data-chat-type="all">Todos</button>
            <button type="button" class="gn-filter-chip ${state.chatFilterType === "group" ? "active" : ""}" data-chat-type="group">Grupos</button>
            <button type="button" class="gn-filter-chip ${state.chatFilterType === "direct" ? "active" : ""}" data-chat-type="direct">Directos</button>
            <button type="button" class="gn-filter-chip ${state.chatFilterType === "broadcast" ? "active" : ""}" data-chat-type="broadcast">Difusión</button>
          </div>
          <div class="gn-chat-list">
            ${
              filteredJoinedChats.length === 0
                ? `<div class="gn-empty-small">No estás unido a ningún chat con este filtro. Ve a <strong>Explorar Difusión</strong> o crea uno nuevo.</div>`
                : filteredJoinedChats
                    .map((ch) => {
                      const lastMsg = ch.lastMessage;
                      const isSelected = activeChat && activeChat.id === ch.id;
                      return `<button type="button" class="gn-chat-item ${isSelected ? "active" : ""}" data-select-chat="${escHtml(ch.id)}">${renderAvatarBadge(ch, "sm")}<div class="gn-chat-item-body"><div class="gn-chat-item-top"><strong>${escHtml(ch.name)}</strong><span>${lastMsg ? escHtml(lastMsg.time) : ""}</span></div><div class="gn-chat-item-sub"><small>${lastMsg ? escHtml(lastMsg.text) : escHtml(ch.description || "Historial vacío")}</small><span class="gn-mini-tag">${ch.type === "broadcast" ? "DIFUSIÓN" : ch.type === "direct" ? "DIRECTO" : `${ch.memberCount || 0} MIEMBROS`}</span></div></div></button>`;
                    })
                    .join("")
            }
          </div>
        </aside>
        <main class="gn-col-stage">
          ${
            !activeChat
              ? `<div class="gn-empty-stage">${window.iconifySvg("ghost-2", "ui-icon")}<strong>No tienes chats activos</strong><p>Crea un nuevo grupo, entra mediante código cifrado o únete a un canal público en Explorar Difusión.</p><div class="gn-empty-actions"><button type="button" class="gn-top-btn primary" data-gn-page="explore">Explorar Difusión</button><button type="button" class="gn-top-btn" data-gn-modal="create-group">Crear grupo</button></div></div>`
              : (() => {
                  const canEditGroup = Boolean(
                    activeChat.isOwner || canUser(activeChat, "canModify"),
                  );
                  const currentTab =
                    !canEditGroup && state.rightInspectorTab === "settings"
                      ? "chat"
                      : state.rightInspectorTab;

                  return `
                <header class="gn-stage-header">
                  <div class="gn-stage-title-wrap">
                    ${renderAvatarBadge(activeChat, "md")}
                    <div class="gn-stage-title-copy">
                      <div class="gn-stage-name-line">
                        <h3>${escHtml(activeChat.name)}</h3>
                        <span class="gn-access-pill">${getAccessBadgeText(activeChat.access)}</span>
                        ${activeChat.isOwner ? `<span class="gn-owner-pill">${window.iconifySvg("crown", "ui-icon")}<span>DUEÑO</span></span>` : ""}
                      </div>
                      <p>${escHtml(activeChat.description || "Canal cifrado sin descripción.")}</p>
                    </div>
                  </div>
                  <div class="gn-stage-header-tabs" role="tablist" aria-label="Secciones de la sala">
                    <button type="button" class="gn-subtab ${currentTab === "chat" ? "active" : ""}" data-gn-inspector="chat">
                      ${window.iconifySvg("message", "ui-icon")}<span>Chat (${activeChat.messageCount ?? (activeChat.messages || []).length})</span>
                    </button>
                    <button type="button" class="gn-subtab ${currentTab === "members" ? "active" : ""}" data-gn-inspector="members">
                      ${window.iconifySvg("users", "ui-icon")}<span>Integrantes (${activeChat.memberCount ?? (activeChat.members || []).length})</span>
                    </button>
                    ${
                      canEditGroup
                        ? `<button type="button" class="gn-subtab ${currentTab === "settings" ? "active" : ""}" data-gn-inspector="settings">
                            ${window.iconifySvg("settings", "ui-icon")}<span>Ajustes del grupo</span>
                          </button>`
                        : ""
                    }
                  </div>
                </header>
                ${
                  currentTab === "chat"
                    ? `
                      <div class="gn-messages-feed" id="gn-messages-feed">
                        ${
                          !(activeChat.messages || []).length
                            ? `<div class="gn-empty-small">${activeChat.messages || (activeChat.messageCount || 0) === 0 ? "Historial vacío en este chat cifrado." : "Cargando mensajes…"}</div>`
                            : (activeChat.messages || [])
                                .map(
                                  (m) =>
                                    `<article class="gn-msg-row ${m.mine ? "is-mine" : "is-theirs"}"><div class="gn-msg-meta"><strong>${escHtml(m.senderAlias)}</strong><span>${escHtml(m.senderRole || "Miembro")}</span><time>${escHtml(m.time)}</time></div><div class="gn-msg-bubble">${escHtml(m.text)}</div></article>`,
                                )
                                .join("")
                        }
                      </div>
                      ${
                        canUser(activeChat, "canPost")
                          ? `<form class="gn-composer" id="gn-composer-form"><input type="text" id="gn-msg-input" placeholder="Ej: Punto de reunión en muelle norte a las 02:30..." autocomplete="off" /><button type="submit" class="gn-send-btn">${window.iconifySvg("send", "ui-icon")}<span>Enviar</span></button></form>`
                          : `<div class="gn-readonly-bar">${window.iconifySvg("lock", "ui-icon")}<span>Modo solo lectura: tu rol actual no permite enviar mensajes.</span></div>`
                      }
                    `
                    : currentTab === "members"
                      ? renderMembersPanel(activeChat)
                      : renderGroupSettingsPanel(activeChat)
                }
              `;
                })()
          }
        </main>
      </div>
    `;
  }

  function renderExploreBroadcastPage(filteredBroadcasts, allBroadcasts) {
    const joinedCount = allBroadcasts.filter((c) => c.joined || c.isOwner).length;
    return `
      <div class="gn-explore-page">
        <div class="gn-explore-banner">
          <div class="gn-explore-banner-copy">
            <span class="gn-pane-eyebrow">DIRECTORIO PÚBLICO DE DIFUSIÓN · SIN VINCULAR A SIM NI IMEI</span>
            <h3>Explorar canales públicos y de difusión</h3>
            <p>Únete a emisoras públicas o canales con PIN de San Andreas, previsualiza mensajes o crea tu propio canal de difusión.</p>
          </div>
          <div class="gn-explore-banner-right">
            <span class="gn-meta-chip">${joinedCount}/${allBroadcasts.length} UNIDOS</span>
            <button type="button" class="gn-top-btn primary" data-gn-modal="create-broadcast">${window.iconifySvg("broadcast", "ui-icon")}<span>Crear difusión</span></button>
          </div>
        </div>
        <div class="gn-explore-controls-bar">
          <div class="gn-search-box gn-explore-search-wide">
            ${window.iconifySvg("search", "ui-icon")}
            <input type="search" id="gn-explore-search" value="${escHtml(state.exploreQuery)}" placeholder="Buscar canales de difusión..." autocomplete="off" />
          </div>
          <div class="gn-explore-filters">
            <button type="button" class="gn-filter-chip ${state.exploreFilter === "all" ? "active" : ""}" data-explore-filter="all">Todos (${allBroadcasts.length})</button>
            <button type="button" class="gn-filter-chip ${state.exploreFilter === "open" ? "active" : ""}" data-explore-filter="open">Públicos</button>
            <button type="button" class="gn-filter-chip ${state.exploreFilter === "pin" ? "active" : ""}" data-explore-filter="pin">Con PIN</button>
          </div>
        </div>
        <div class="gn-explore-grid">
          ${
            filteredBroadcasts.length === 0
              ? `<div class="gn-empty-small">No se encontraron canales de difusión con ese criterio.</div>`
              : filteredBroadcasts
                  .map((bc) => {
                    const isJoined = Boolean(bc.joined || bc.isOwner);
                    const lastMsg = bc.lastMessage;
                    return `<article class="gn-broadcast-card"><div class="gn-broadcast-top">${renderAvatarBadge(bc, "md")}<div class="gn-broadcast-titles"><strong>${escHtml(bc.name)}</strong><span>${getAccessBadgeText(bc.access)} · ${bc.memberCount || 0} nodos · ${bc.messageCount || 0} avisos</span></div></div><p class="gn-broadcast-desc">${escHtml(bc.description || "Canal de difusión sin descripción.")}</p>${lastMsg ? `<div class="gn-broadcast-preview">“${escHtml(lastMsg.text)}”</div>` : ""}<div class="gn-broadcast-foot"><button type="button" class="gn-ghost-mini" data-open-broadcast-chat="${escHtml(bc.id)}">Abrir en Mis Chats</button>${isJoined ? `<button type="button" class="gn-join-btn muted-leave" data-leave-broadcast="${escHtml(bc.id)}">Abandonar</button>` : `<button type="button" class="gn-join-btn" data-join-broadcast="${escHtml(bc.id)}">${bc.access === "pin" ? "Entrar con PIN" : "Unirse"}</button>`}</div></article>`;
                  })
                  .join("")
          }
        </div>
      </div>
    `;
  }

  function renderMembersPanel(chat) {
    const canManageRoles = Boolean(chat.isOwner || canUser(chat, "canModify"));
    const canKick = Boolean(chat.isOwner || canUser(chat, "canKick"));
    const canInviteOrAdd = Boolean(
      chat.type !== "direct" &&
      (chat.isOwner || canUser(chat, "canInvite") || canUser(chat, "canAdd")),
    );
    const canRegenCode = Boolean(chat.isOwner || canUser(chat, "canModify"));
    return `
      <div class="gn-panel-scroll">
        <div class="gn-panel-top-row">
          <div><span class="gn-pane-eyebrow">INVITACIÓN, ACCESO E INTEGRANTES</span><h4>Código cifrado, miembros y roles</h4></div>
          ${canInviteOrAdd ? `<button type="button" class="gn-top-btn primary" data-gn-modal="invite-user" data-target-chat="${escHtml(chat.id)}">${window.iconifySvg("user-plus", "ui-icon")}<span>Invitar / Añadir</span></button>` : ""}
        </div>

        ${
          chat.type === "direct"
            ? ""
            : `<div class="gn-code-box">
          <div>
            <span class="gn-pane-eyebrow">CÓDIGO DE INVITACIÓN DE ESTA SALA</span>
            <strong id="gn-current-cipher-code">${escHtml(chat.inviteCode)}</strong>
          </div>
          <div class="gn-code-btns">
            <button type="button" class="gn-top-btn" id="gn-btn-copy-cipher">${window.iconifySvg("copy", "ui-icon")}<span>Copiar código</span></button>
            ${canRegenCode ? `<button type="button" class="gn-top-btn" id="gn-btn-regen-cipher">${window.iconifySvg("refresh", "ui-icon")}<span>Renovar código</span></button>` : ""}
          </div>
        </div>`
        }

        <div class="gn-members-list">
          ${(chat.members || [])
            .map((m) => {
              const p = m.permissions || ROLE_PRESETS[m.role] || ROLE_PRESETS.member;
              const isSelf = Number(m.id) === Number(state.profile.id);
              const isTargetOwner = m.role === "owner";
              const roleDisabled = !canManageRoles || isTargetOwner;
              return `<div class="gn-member-card"><div class="gn-member-head"><div class="gn-member-identity"><span class="gn-dot ${m.online ? "online" : ""}"></span><div><strong>${escHtml(m.alias)} ${isSelf ? "(Tú)" : ""}</strong><span>${escHtml(m.tag || "Perfil cifrado")}</span></div></div><div class="gn-member-controls">${renderCustomSelect({ id: `role_${m.id}`, value: m.role, options: ROLE_OPTIONS, disabled: roleDisabled, compact: true })}${canKick && !isSelf && !isTargetOwner ? `<button type="button" class="gn-kick-btn" data-confirm-kick="${escHtml(m.id)}" title="Expulsar integrante">${window.iconifySvg("trash", "ui-icon")}</button>` : ""}</div></div><div class="gn-perms-grid">${[
                ["canInvite", "Invitar"],
                ["canAdd", "Añadir"],
                ["canKick", "Expulsar"],
                ["canModify", "Modificar"],
                ["canPost", "Escribir"],
              ]
                .map(([permKey, permLabel]) => {
                  const activePerm = Boolean(p[permKey]);
                  return `<button type="button" class="gn-perm-toggle ${activePerm ? "on" : "off"}" data-perm-member="${escHtml(m.id)}" data-perm-key="${permKey}" ${!canManageRoles || isTargetOwner ? "disabled" : ""}><span>${permLabel}</span><strong>${activePerm ? "ON" : "OFF"}</strong></button>`;
                })
                .join("")}</div></div>`;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function renderGroupSettingsPanel(chat) {
    const canEdit = Boolean(chat.isOwner || canUser(chat, "canModify"));
    const accessOptions = [
      { value: "open", label: "Público (sin clave)" },
      { value: "pin", label: "Privado con PIN" },
      { value: "invite", label: "Solo por invitación / código" },
    ];
    return `
      <div class="gn-panel-scroll">
        <div class="gn-panel-top-row">
          <div><span class="gn-pane-eyebrow">CONFIGURACIÓN Y ACCIONES DE LA SALA</span><h4>Ajustes del grupo</h4></div>
          <span class="gn-access-pill">${getAccessBadgeText(chat.access)}</span>
        </div>
        <div class="gn-settings-card">
          <div class="gn-field-grid">
            <label class="gn-field">
              <span>Nombre del chat o grupo</span>
              <input type="text" id="gn-edit-name" value="${escHtml(chat.name)}" maxlength="42" placeholder="Ej: Celda Norte · Enlace" ${!canEdit ? "disabled" : ""} />
            </label>
            <div class="gn-field">
              <span>Tipo de acceso</span>
              ${renderCustomSelect({ id: "gn-edit-access", value: chat.access, options: accessOptions, disabled: !canEdit })}
            </div>
          </div>
          <label class="gn-field">
            <span>Descripción (opcional)</span>
            <textarea id="gn-edit-desc" rows="2" maxlength="160" placeholder="Ej: Canal para rutas discretas en Blaine County y entregas nocturnas." ${!canEdit ? "disabled" : ""}>${escHtml(chat.description || "")}</textarea>
          </label>
          <div class="gn-field-grid">
            <label class="gn-field">
              <span>Foto del grupo (URL, Galería o Cámara)</span>
              <div class="dp-media-src-row">
                <input type="text" id="gn-edit-photo" value="${escHtml(chat.photoUrl || "")}" placeholder="Ej: https://i.imgur.com/sala.png" ${!canEdit ? "disabled" : ""} />
                <button type="button" class="dp-media-src-btn" id="gn-edit-photo-gal" ${!canEdit ? "disabled" : ""}>Galería</button>
                <button type="button" class="dp-media-src-btn" id="gn-edit-photo-cam" ${!canEdit ? "disabled" : ""}>Cámara</button>
              </div>
            </label>
            <label class="gn-field">
              <span>PIN de acceso (si aplica)</span>
              <input type="text" id="gn-edit-pin" value="${escHtml(chat.pin || "")}" maxlength="12" placeholder="Ej: 4829 o 1337" ${!canEdit ? "disabled" : ""} />
            </label>
          </div>
          <div class="gn-field">
            <span>Color distintivo</span>
            <div class="gn-color-swatches">
              ${GROUP_COLORS.map((hex) => `<button type="button" class="gn-color-swatch ${(chat.color || "#e4e4e7") === hex ? "active" : ""}" data-group-color="${hex}" style="--swatch-color:${hex}" ${!canEdit ? "disabled" : ""}></button>`).join("")}
            </div>
          </div>

          <div class="gn-group-danger-actions">
            <button type="button" class="gn-tool-btn muted-action" id="gn-clear-current-history">
              ${window.iconifySvg("trash", "ui-icon")}<span>Limpiar chat</span>
            </button>
            <button type="button" class="gn-tool-btn muted-action" id="gn-leave-current-chat">
              ${window.iconifySvg("log-out", "ui-icon")}<span>Abandonar sala</span>
            </button>
          </div>

          ${
            canEdit
              ? `<div class="gn-settings-foot"><button type="button" class="gn-top-btn primary" id="gn-btn-save-group">${window.iconifySvg("check", "ui-icon")}<span>Guardar cambios del grupo</span></button></div>`
              : `<p class="gn-hint-muted">Solo el dueño o miembros con permiso de modificar pueden editar los ajustes de la sala.</p>`
          }
        </div>
      </div>
    `;
  }

  function renderModalOverlay() {
    if (!modalMode) return "";
    let title = "";
    let bodyHtml = "";
    let submitLabel = "Confirmar";
    let isConfirmAction = false;

    const badgeOptions = [
      { value: "MODO FANTASMA ACTIVO", label: "Modo fantasma activo" },
      { value: "CERO RASTRO · NO SIM", label: "Cero rastro · No SIM" },
      { value: "ENLACE ENCUBIERTO", label: "Enlace encubierto" },
    ];
    const ttlOptions = [
      { value: "24", label: "Cada 24h" },
      { value: "6", label: "Cada 6h" },
      { value: "1", label: "Cada 1h" },
    ];
    const inviteRoleOptions = ROLE_OPTIONS.filter((r) => r.value !== "owner");

    if (modalMode === "profile") {
      const joinedCount = getJoinedChats().length;
      const ownedCount = state.chats.filter((c) => c.isOwner).length;
      const msgCount = state.chats.reduce((a, c) => a + (c.messageCount || 0), 0);
      const cleanAlias = String(state.profile.alias || "GHOST").toLowerCase();
      const shareUrl = `dark.chat/@${cleanAlias}`;
      const maskedId = revealProfileId
        ? `DC-${String(state.profile.id || 1).padStart(6, "0")}.id`
        : "••••••.id";

      title = "Mi Perfil · Red Cifrada";
      submitLabel = "Guardar perfil";
      bodyHtml = `
        <div class="gn-profile-hero-card is-full">
          <div class="gn-profile-hero-top">
            <div class="gn-profile-avatar-matrix" aria-hidden="true">
              ${window.iconifySvg("ghost-2", "ui-icon")}
            </div>
            <div class="gn-profile-hero-id">
              <strong>@${escHtml(cleanAlias)}</strong>
              <span class="gn-online-pill"><i class="gn-dot online"></i> Conectado · Canal seguro</span>
            </div>
            <button type="button" class="gn-top-btn" id="gn-p-toggle-edit-alias">
              ${window.iconifySvg("edit", "ui-icon")}<span>Alias</span>
            </button>
          </div>

          <div class="gn-profile-link-grid">
            <div class="gn-profile-link-cell">
              <span class="gn-pane-eyebrow">MI ENLACE</span>
              <strong>${escHtml(shareUrl)}</strong>
            </div>
            <div class="gn-profile-link-cell is-right">
              <span class="gn-pane-eyebrow">IDENTIFICADOR</span>
              <button type="button" class="gn-id-reveal-btn" id="gn-p-reveal-id" title="Mostrar / ocultar identificador">
                <strong>${escHtml(maskedId)}</strong>
                ${window.iconifySvg(revealProfileId ? "eye-off" : "eye", "ui-icon")}
              </button>
            </div>
          </div>

          <div class="gn-profile-hero-actions">
            <button type="button" class="gn-top-btn primary" id="gn-p-copy-link" data-share-link="${escHtml(shareUrl)}">
              ${window.iconifySvg("link", "ui-icon")}<span>Compartir enlace</span>
            </button>
            <button type="button" class="gn-top-btn" id="gn-p-rotate">
              ${window.iconifySvg("refresh", "ui-icon")}<span>Rotar alias</span>
            </button>
          </div>
        </div>

        <div class="gn-profile-two-col">
          <div class="gn-profile-col-left">
            <div class="gn-zero-knowledge-banner">
              <strong>Todo lo que sabemos de ti — <span>es nada</span></strong>
              <small>Solo alias. Sin número de teléfono, sin nombre real, sin SIM ni IMEI.</small>
            </div>

            <div class="gn-profile-stats-row">
              <div class="gn-stat-box"><span>SALAS UNIDAS</span><strong>${joinedCount}</strong></div>
              <div class="gn-stat-box"><span>CREACIONES</span><strong>${ownedCount}</strong></div>
              <div class="gn-stat-box"><span>MENSAJES</span><strong>${msgCount}</strong></div>
            </div>

            <div class="gn-privacy-switches">
              <span class="gn-pane-eyebrow">PRIVACIDAD DEL NODO</span>
              <button type="button" class="gn-switch-row ${profileDraft.allowInvites ? "is-on" : ""}" data-gn-p-switch="allowInvites">
                <span>Permitir invitaciones a grupos</span>
                <span class="gn-switch-pill"><i></i></span>
              </button>
              <button type="button" class="gn-switch-row ${profileDraft.showOnline ? "is-on" : ""}" data-gn-p-switch="showOnline">
                <span>Mostrar estado en línea</span>
                <span class="gn-switch-pill"><i></i></span>
              </button>
              <button type="button" class="gn-switch-row ${profileDraft.notifications ? "is-on" : ""}" data-gn-p-switch="notifications">
                <span>Notificaciones cifradas</span>
                <span class="gn-switch-pill"><i></i></span>
              </button>
            </div>
          </div>

          <div class="gn-profile-col-right">
            <label class="gn-field">
              <span>Alias anónimo</span>
              <input type="text" id="gn-p-alias" maxlength="20" value="${escHtml(state.profile.alias)}" placeholder="Ej: CIPHER_4092" required />
            </label>

            <label class="gn-field">
              <span>Firma cifrada (opcional)</span>
              <textarea id="gn-p-bio" rows="2" maxlength="140" placeholder="Ej: Solo contacto cifrado · Sin rastros">${escHtml(state.profile.bio || "")}</textarea>
            </label>

            <div class="gn-field-grid">
              <div class="gn-field">
                <span>Etiqueta de red</span>
                ${renderCustomSelect({ id: "gn-p-badge", value: profileDraft.stealthBadge, options: badgeOptions })}
              </div>
              <div class="gn-field">
                <span>Rotación de clave</span>
                ${renderCustomSelect({ id: "gn-p-ttl", value: String(Number(profileDraft.ephemeralHours) || 24), options: ttlOptions })}
              </div>
            </div>

            <div class="gn-profile-danger-section">
              <span class="gn-pane-eyebrow">SESIÓN Y LIMPIEZA DEL NODO EN ESTE IMEI</span>
              <div class="gn-global-danger-bar">
                <button type="button" class="gn-muted-sm-btn" id="gn-profile-clear-history">
                  ${window.iconifySvg("trash", "ui-icon")}<span>Borrar historial (${msgCount})</span>
                </button>
                <button type="button" class="gn-muted-sm-btn" id="gn-profile-delete-chats">
                  ${window.iconifySvg("log-out", "ui-icon")}<span>Borrar chats (${joinedCount})</span>
                </button>
              </div>
              <button type="button" class="gn-top-btn" id="gn-p-logout">
                ${window.iconifySvg("log-out", "ui-icon")}<span>Cerrar sesión de alias</span>
              </button>
            </div>
          </div>
        </div>
      `;
    } else if (modalMode === "new-chat") {
      const isDirect = modalCreateType === "direct";
      const isGroup = modalCreateType === "group";
      const isBroadcast = modalCreateType === "broadcast";

      title = "Nuevo Chat";
      submitLabel = isDirect ? "Iniciar" : "Crear";

      const helperCopy = isDirect
        ? "Escribe el alias de la persona con la que quieres hablar. Solo verá tu alias."
        : isGroup
          ? "Crea una sala cifrada. Se generará un código de 8 caracteres para compartir solo con gente de confianza."
          : "Crea un canal cifrado. Solo tú y los administradores que añadas podréis publicar; los suscriptores permanecen anónimos.";

      const chipsHtml = modalInitialAliases.length
        ? `<div class="gn-added-aliases-list">
            ${modalInitialAliases
              .map(
                (al) => `
              <span class="gn-added-alias-chip">
                <span>@${escHtml(al)}</span>
                <button type="button" data-gn-remove-init-alias="${escHtml(al)}">×</button>
              </span>
            `,
              )
              .join("")}
          </div>`
        : "";

      bodyHtml = `
        <div class="gn-newchat-type-grid">
          <button type="button" class="gn-type-card ${isDirect ? "active" : ""}" data-gn-create-type="direct">
            ${window.iconifySvg("user-filled", "ui-icon")}
            <strong>Privado</strong>
          </button>
          <button type="button" class="gn-type-card ${isGroup ? "active" : ""}" data-gn-create-type="group">
            ${window.iconifySvg("users-group", "ui-icon")}
            <strong>Grupo</strong>
          </button>
          <button type="button" class="gn-type-card ${isBroadcast ? "active" : ""}" data-gn-create-type="broadcast">
            ${window.iconifySvg("broadcast", "ui-icon")}
            <strong>Difusión</strong>
          </button>
        </div>

        <p class="gn-modal-desc">${helperCopy}</p>

        ${
          isDirect
            ? `
          <label class="gn-field">
            <span>Alias del destinatario</span>
            <div class="gn-at-input-wrap">
              <span class="gn-at-prefix">@</span>
              <input type="text" id="gn-m-dm-alias" maxlength="20" placeholder="alias" required />
            </div>
          </label>
          <label class="gn-field">
            <span>Nota (opcional)</span>
            <input type="text" id="gn-m-dm-desc" maxlength="120" placeholder="Ej: Contacto directo en el puerto" />
          </label>
        `
            : `
          <label class="gn-field">
            <span>${isBroadcast ? "Nombre del canal" : "Nombre del grupo"}</span>
            <div class="gn-named-icon-row">
              <span class="gn-room-badge-preview" style="--swatch-color:${escHtml(modalColor)}">?</span>
              <input type="text" id="gn-m-name" maxlength="40" placeholder="${isBroadcast ? "Nombre del canal" : "Nombre del grupo"}" required />
            </div>
          </label>

          <label class="gn-field">
            <span>Descripción</span>
            <textarea id="gn-m-desc" rows="2" maxlength="150" placeholder="Descripción (opcional)"></textarea>
          </label>

          <div class="gn-privacy-radio-card">
            <button type="button" class="gn-radio-option ${modalAccessType !== "open" ? "active" : ""}" data-gn-access-opt="invite">
              <div>
                <strong>Privado</strong>
                <small>Solo las personas que invites o con código/PIN pueden unirse.</small>
              </div>
              <span class="gn-radio-dot"></span>
            </button>
            <button type="button" class="gn-radio-option ${modalAccessType === "open" ? "active" : ""}" data-gn-access-opt="open">
              <div>
                <strong>Público</strong>
                <small>Cualquiera puede encontrarlo en Explorar y unirse con enlace.</small>
              </div>
              <span class="gn-radio-dot"></span>
            </button>
          </div>

          <div class="gn-field-grid">
            <label class="gn-field">
              <span>PIN (opcional)</span>
              <input type="text" id="gn-m-pin" maxlength="12" placeholder="Ej: 1337" />
            </label>
            <label class="gn-field">
              <span>Foto (URL, Galería o Cámara)</span>
              <div class="dp-media-src-row">
                <input type="text" id="gn-m-photo" placeholder="https://..." />
                <button type="button" class="dp-media-src-btn" id="gn-m-photo-gal">Galería</button>
                <button type="button" class="dp-media-src-btn" id="gn-m-photo-cam">Cámara</button>
              </div>
            </label>
          </div>

          <div class="gn-field">
            <span>Color</span>
            <div class="gn-color-swatches">
              ${GROUP_COLORS.map((hex) => `<button type="button" class="gn-color-swatch ${hex === modalColor ? "active" : ""}" data-modal-color="${hex}" style="--swatch-color:${hex}"></button>`).join("")}
            </div>
          </div>

          <div class="gn-field">
            <span>${isBroadcast ? "Administradores" : "Invitar miembros"}</span>
            <div class="gn-at-add-row">
              <div class="gn-at-input-wrap">
                <span class="gn-at-prefix">@</span>
                <input type="text" id="gn-m-init-alias" maxlength="20" placeholder="alias" />
              </div>
              <button type="button" class="gn-top-btn primary" id="gn-m-add-init-alias">Añadir</button>
            </div>
            ${chipsHtml}
          </div>
        `
        }
      `;
    } else if (modalMode === "create-direct") {
      title = "Nuevo chat directo cifrado";
      submitLabel = "Iniciar chat";
      bodyHtml = `
        <label class="gn-field">
          <span>Alias del destinatario</span>
          <input type="text" id="gn-m-dm-alias" maxlength="20" placeholder="Ej: SHADOW_1234" required />
        </label>
        <label class="gn-field">
          <span>Nota o descripción (opcional)</span>
          <input type="text" id="gn-m-dm-desc" maxlength="120" placeholder="Ej: Canal directo para entregas en Rockford" />
        </label>
      `;
    } else if (modalMode === "join-code") {
      title = "Acceder mediante link / código cifrado";
      submitLabel = "Conectar";
      bodyHtml = `
        <p class="gn-modal-desc">Introduce el código cifrado de un chat o canal (ejemplo: <strong>GNX-XXXX-0000-XXX</strong>).</p>
        <label class="gn-field">
          <span>Código cifrado</span>
          <input type="text" id="gn-m-code" maxlength="32" placeholder="Ej: GNX-XXXX-0000-XXX" required />
        </label>
        <label class="gn-field">
          <span>PIN / Contraseña (opcional)</span>
          <input type="text" id="gn-m-join-pin" maxlength="12" placeholder="Ej: 1337" />
        </label>
      `;
    } else if (modalMode === "invite-user") {
      title = "Invitar o añadir usuario al grupo";
      submitLabel = "Añadir a la sala";
      bodyHtml = `
        <p class="gn-modal-desc">Añade un alias anónimo a este grupo sin exponer tu SIM ni IMEI.</p>
        <label class="gn-field">
          <span>Alias del usuario a añadir</span>
          <input type="text" id="gn-m-user-alias" maxlength="20" placeholder="Ej: NIGHT_OWL_21" required />
        </label>
        <div class="gn-field">
          <span>Rol inicial</span>
          ${renderCustomSelect({ id: "gn-m-user-role", value: modalSelects["gn-m-user-role"] ?? "member", options: inviteRoleOptions })}
        </div>
      `;
    } else if (modalMode === "unlock-pin") {
      const target = findChat(modalTargetChatId);
      title = `PIN requerido · ${target ? target.name : "Sala"}`;
      submitLabel = "Desbloquear y unirse";
      bodyHtml = `
        <p class="gn-modal-desc">Esta sala está protegida con PIN.</p>
        <label class="gn-field">
          <span>Introduce el PIN</span>
          <input type="password" id="gn-m-unlock-pin" maxlength="12" placeholder="Ej: 1337" autocomplete="new-password" required />
        </label>
      `;
    } else if (modalMode === "confirm-clear-chat") {
      isConfirmAction = true;
      const target = findChat(modalTargetChatId) || getActiveChat();
      title = "Confirmar limpieza de chat";
      submitLabel = "Limpiar chat";
      bodyHtml = `<p class="gn-modal-desc">¿Seguro que deseas eliminar todos los mensajes del historial de <strong>${escHtml(target ? target.name : "esta sala")}</strong>? Esta acción no se puede deshacer.</p>`;
    } else if (modalMode === "confirm-leave-chat") {
      isConfirmAction = true;
      const target = findChat(modalTargetChatId) || getActiveChat();
      title = "Confirmar abandono de sala";
      submitLabel = "Abandonar sala";
      bodyHtml = `<p class="gn-modal-desc">¿Seguro que deseas abandonar <strong>${escHtml(target ? target.name : "esta sala")}</strong> y quitarla de tus chats activos?</p>`;
    } else if (modalMode === "confirm-kick-member") {
      isConfirmAction = true;
      const targetChat = findChat(modalTargetChatId) || getActiveChat();
      const targetMember = (targetChat?.members || []).find(
        (m) => m.id === modalTargetMemberId,
      );
      title = "Confirmar expulsión de integrante";
      submitLabel = "Expulsar";
      bodyHtml = `<p class="gn-modal-desc">¿Seguro que deseas expulsar a <strong>${escHtml(targetMember ? targetMember.alias : "este usuario")}</strong> de <strong>${escHtml(targetChat ? targetChat.name : "la sala")}</strong>?</p>`;
    } else if (modalMode === "clear-all-history") {
      isConfirmAction = true;
      title = "Confirmar borrado de historial";
      submitLabel = "Borrar todo el historial";
      bodyHtml = `<p class="gn-modal-desc">¿Seguro que deseas eliminar todos los mensajes guardados en todas tus salas y canales de DarkChat?</p>`;
    } else if (modalMode === "leave-all-chats") {
      isConfirmAction = true;
      title = "Confirmar borrado de chats";
      submitLabel = "Borrar todos los chats";
      bodyHtml = `<p class="gn-modal-desc">¿Seguro que deseas salir y borrar de tu lista todos los chats, grupos y canales de difusión en los que participas?</p>`;
    }

    return `<div class="gn-modal-backdrop" id="gn-modal-backdrop"><form class="gn-modal-card ${modalMode === "profile" ? "is-wide" : ""}" id="gn-modal-form"><header class="gn-modal-head"><h3>${escHtml(title)}</h3><button type="button" class="gn-modal-close" id="gn-modal-close">${window.iconifySvg("x", "ui-icon")}</button></header><div class="gn-modal-body">${bodyHtml}</div><footer class="gn-modal-foot"><button type="button" class="gn-btn-cancel" id="gn-modal-cancel">Cancelar</button><button type="submit" class="gn-top-btn ${isConfirmAction ? "confirm-mono" : "primary"}">${escHtml(submitLabel)}</button></footer></form></div>`;
  }

  function closeModal() {
    modalMode = null;
    modalTargetChatId = null;
    modalTargetMemberId = null;
    openCustomDropdownId = null;
    render();
  }

  function copyTextToClipboard(text, label) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(text).catch(() => {});
    if (typeof showNotification === "function") {
      showNotification({
        appName: "DarkChat",
        icon: "copy",
        title: label || "Código copiado",
        message: text,
        duration: 2400,
      });
    }
  }

  function bindEvents() {
    const activeChat = getActiveChat();

    appEl.querySelectorAll("[data-gn-select-trigger]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const sid = btn.dataset.gnSelectTrigger;
        openCustomDropdownId = openCustomDropdownId === sid ? null : sid;
        render();
      });
    });

    appEl.querySelectorAll("[data-gn-select-id]").forEach((optBtn) => {
      optBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const sid = optBtn.dataset.gnSelectId || "";
        const val = optBtn.dataset.gnSelectVal || "";
        openCustomDropdownId = null;
        if (sid.startsWith("role_") && activeChat) {
          const res = await dc("dcSetRole", {
            chatId: activeChat.id,
            profileId: Number(sid.slice(5)),
            role: val,
          });
          if (!res.ok) notify("lock", "No permitido", res.message);
          await loadActiveChat();
          return;
        }
        if (sid === "gn-edit-access" && activeChat)
          activeChat.access = val; // se guarda con "Guardar cambios"
        else if (sid === "gn-p-badge") profileDraft.stealthBadge = val;
        else if (sid === "gn-p-ttl") profileDraft.ephemeralHours = Number(val) || 24;
        else if (sid.startsWith("gn-m-")) modalSelects[sid] = val;
        render();
      });
    });

    appEl.querySelectorAll("[data-gn-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openCustomDropdownId = null;
        state.activePage = btn.dataset.gnPage === "explore" ? "explore" : "chats";
        render();
        if (state.activePage === "explore") refreshBroadcasts();
      });
    });

    const searchChatInp = document.getElementById("gn-chat-search");
    if (searchChatInp) {
      searchChatInp.addEventListener("input", () => {
        chatSearchQuery = searchChatInp.value;
        const pos = searchChatInp.selectionStart;
        render();
        const nextInp = document.getElementById("gn-chat-search");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    appEl.querySelectorAll("[data-chat-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.chatFilterType = btn.dataset.chatType || "all";
        render();
      });
    });

    const searchExploreInp = document.getElementById("gn-explore-search");
    if (searchExploreInp) {
      searchExploreInp.addEventListener("input", () => {
        state.exploreQuery = searchExploreInp.value;
        const pos = searchExploreInp.selectionStart;
        render();
        const nextInp = document.getElementById("gn-explore-search");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    appEl.querySelectorAll("[data-select-chat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openCustomDropdownId = null;
        state.activeChatId = btn.dataset.selectChat;
        state.rightInspectorTab = "chat";
        render();
        loadActiveChat();
      });
    });

    appEl.querySelectorAll("[data-open-broadcast-chat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.openBroadcastChat;
        const mine = state.chats.find((c) => sameId(c.id, id));
        if (mine) {
          state.activeChatId = mine.id;
          state.activePage = "chats";
          state.rightInspectorTab = "chat";
          render();
          loadActiveChat();
          return;
        }
        const dir = state.broadcasts.find((c) => sameId(c.id, id));
        if (!dir) return;
        if (dir.access === "pin") return openModal("unlock-pin", dir.id);
        joinBroadcast(dir.id, "", { goToChat: true });
      });
    });

    appEl.querySelectorAll("[data-join-broadcast]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = state.broadcasts.find((c) => sameId(c.id, btn.dataset.joinBroadcast));
        if (!ch) return;
        if (ch.access === "pin") return openModal("unlock-pin", ch.id);
        joinBroadcast(ch.id, "");
      });
    });

    appEl.querySelectorAll("[data-leave-broadcast]").forEach((btn) => {
      btn.addEventListener("click", () =>
        openModal("confirm-leave-chat", btn.dataset.leaveBroadcast),
      );
    });

    appEl.querySelectorAll("[data-explore-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.exploreFilter = btn.dataset.exploreFilter || "all";
        render();
      });
    });

    appEl.querySelectorAll("[data-gn-inspector]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openCustomDropdownId = null;
        state.rightInspectorTab = btn.dataset.gnInspector || "chat";
        render();
      });
    });

    const composerForm = document.getElementById("gn-composer-form");
    if (composerForm) {
      composerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (sending) return;
        const inp = document.getElementById("gn-msg-input");
        const text = (inp?.value || "").trim();
        if (!text || !activeChat || !canUser(activeChat, "canPost")) return;

        // Comando /bot para simular respuesta remota guardada en BD
        if (text.toLowerCase() === "/bot" || text.toLowerCase().startsWith("/bot ")) {
          const customPrompt = text.slice(4).trim();
          const chatId = activeChat.id;
          if (inp) inp.value = "";
          notify("ghost-2", "Bot DarkChat", "Simulando nodo remoto cifrado...", 1800);

          setTimeout(async () => {
            const replyText = customPrompt
              ? `Nodo remoto: recibido "${customPrompt}". Canal cifrado operativo.`
              : "Nodo remoto: conexión cifrada verificada sin rastro de SIM ni IMEI.";
            const res = await dc("dcBotReply", { chatId, text: replyText });
            if (res?.ok && res.message) {
              const chat = findChat(chatId);
              if (chat) {
                const msg = normMsg(res.message);
                chat.messages = [...(chat.messages || []), msg];
                chat.lastMessage = { text: msg.text, ts: msg.ts, time: msg.time };
                chat.messageCount = (chat.messageCount || 0) + 1;
                render();
              }
            } else {
              // Fallback local en memoria si aún no has añadido el callback Lua dcBotReply
              const chat = findChat(chatId);
              if (chat) {
                const nowTs = Math.floor(Date.now() / 1000);
                const botMember = (chat.members || []).find(
                  (m) => Number(m.id) !== Number(state.profile.id),
                );
                const fakeMsg = normMsg({
                  id: `bot-${Date.now()}`,
                  senderId: botMember?.id || 999999,
                  senderAlias: botMember?.alias || "CIPHER_BOT",
                  senderRole: botMember?.role || "Enlace",
                  text: replyText,
                  ts: nowTs,
                });
                chat.messages = [...(chat.messages || []), fakeMsg];
                chat.lastMessage = { text: fakeMsg.text, ts: fakeMsg.ts, time: fakeMsg.time };
                chat.messageCount = (chat.messageCount || 0) + 1;
                render();
              }
            }
          }, 1400);
          return;
        }

        const chatId = activeChat.id;
        sending = true;
        if (inp) inp.value = "";
        const res = await dc("dcSendMessage", { chatId, text });
        sending = false;
        const chat = findChat(chatId);
        if (!res.ok || !chat) {
          notify("lock", "No enviado", res.message || "No se pudo enviar el mensaje.");
          const back = document.getElementById("gn-msg-input");
          if (back && !back.value) back.value = text;
          return;
        }
        const msg = normMsg(res.message);
        chat.messages = [...(chat.messages || []), msg];
        chat.lastMessage = { text: msg.text, ts: msg.ts, time: msg.time };
        chat.messageCount = (chat.messageCount || 0) + 1;
        render();
        document.getElementById("gn-msg-input")?.focus();
      });
    }

    document.getElementById("gn-clear-current-history")?.addEventListener("click", () => {
      if (activeChat) openModal("confirm-clear-chat", activeChat.id);
    });

    document.getElementById("gn-leave-current-chat")?.addEventListener("click", () => {
      if (activeChat) openModal("confirm-leave-chat", activeChat.id);
    });

    document.getElementById("gn-btn-copy-cipher")?.addEventListener("click", () => {
      if (activeChat) copyTextToClipboard(activeChat.inviteCode, "Código cifrado copiado");
    });

    document.getElementById("gn-btn-regen-cipher")?.addEventListener("click", async () => {
      if (!activeChat) return;
      const res = await dc("dcRegenCode", { chatId: activeChat.id });
      if (!res.ok) return notify("lock", "No permitido", res.message);
      const chat = findChat(activeChat.id);
      if (chat) chat.inviteCode = res.inviteCode;
      render();
      notify("key", "Nuevo código cifrado", res.inviteCode);
    });

    appEl.querySelectorAll("[data-group-color]").forEach((sw) => {
      sw.addEventListener("click", () => {
        if (!activeChat) return;
        activeChat.color = sw.dataset.groupColor; // se guarda con "Guardar cambios"
        appEl
          .querySelectorAll("[data-group-color]")
          .forEach((s) => s.classList.remove("active"));
        sw.classList.add("active");
      });
    });

    document.getElementById("gn-edit-photo-gal")?.addEventListener("click", () => {
      window.DPPhoneOpenGalleryPicker?.(
        (url) => {
          const inp = document.getElementById("gn-edit-photo");
          if (inp && url) inp.value = url;
        },
        { title: "Foto de sala · Mi Galería", imagesOnly: true },
      );
    });
    document.getElementById("gn-edit-photo-cam")?.addEventListener("click", () => {
      window.DPPhoneOpenCameraForCallback?.(
        (res) => {
          const inp = document.getElementById("gn-edit-photo");
          if (inp && res?.url) inp.value = res.url;
        },
        { mode: "photo" },
      );
    });
    document.getElementById("gn-m-photo-gal")?.addEventListener("click", () => {
      window.DPPhoneOpenGalleryPicker?.(
        (url) => {
          const inp = document.getElementById("gn-m-photo");
          if (inp && url) inp.value = url;
        },
        { title: "Foto de sala · Mi Galería", imagesOnly: true },
      );
    });
    document.getElementById("gn-m-photo-cam")?.addEventListener("click", () => {
      window.DPPhoneOpenCameraForCallback?.(
        (res) => {
          const inp = document.getElementById("gn-m-photo");
          if (inp && res?.url) inp.value = res.url;
        },
        { mode: "photo" },
      );
    });

    document.getElementById("gn-btn-save-group")?.addEventListener("click", async () => {
      if (!activeChat) return;
      const val = (id) => (document.getElementById(id)?.value || "").trim();
      const res = await dc("dcUpdateChat", {
        chatId: activeChat.id,
        name: val("gn-edit-name"),
        description: val("gn-edit-desc"),
        photoUrl: val("gn-edit-photo"),
        pin: val("gn-edit-pin"),
        access: activeChat.access,
        color: activeChat.color,
      });
      if (!res.ok) return notify("lock", "No se pudo guardar", res.message);
      const fresh = replaceChat(res.chat);
      render();
      notify("check", "Sala actualizada", `Cambios guardados en ${fresh.name}.`, 2400);
    });

    appEl.querySelectorAll("[data-perm-member]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!activeChat) return;
        const member = (activeChat.members || []).find((m) =>
          sameId(m.id, btn.dataset.permMember),
        );
        const key = btn.dataset.permKey;
        if (!member || !key) return;
        const current = Boolean((member.permissions || ROLE_PRESETS[member.role] || {})[key]);
        const res = await dc("dcSetPerm", {
          chatId: activeChat.id,
          profileId: Number(member.id),
          perm: key,
          value: !current,
        });
        if (!res.ok) notify("lock", "No permitido", res.message);
        await loadActiveChat();
      });
    });

    appEl.querySelectorAll("[data-confirm-kick]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (activeChat)
          openModal("confirm-kick-member", activeChat.id, btn.dataset.confirmKick);
      });
    });

    appEl.querySelectorAll("[data-gn-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openModal(btn.dataset.gnModal, btn.dataset.targetChat || activeChat?.id || null);
      });
    });

    document
      .getElementById("gn-profile-clear-history")
      ?.addEventListener("click", () => openModal("clear-all-history"));
    document
      .getElementById("gn-profile-delete-chats")
      ?.addEventListener("click", () => openModal("leave-all-chats"));

    document.getElementById("gn-p-rotate")?.addEventListener("click", () => {
      const inp = document.getElementById("gn-p-alias");
      if (inp)
        inp.value = `${RANDOM_PREFIXES[Math.floor(Math.random() * RANDOM_PREFIXES.length)]}_${Math.floor(1000 + Math.random() * 8999)}`;
    });

    document.getElementById("gn-go-register")?.addEventListener("click", () => {
      authScreen = "register";
      render();
    });

    document.getElementById("gn-go-login")?.addEventListener("click", () => {
      authScreen = "login";
      render();
    });

    document.getElementById("gn-back-welcome")?.addEventListener("click", () => {
      authScreen = "welcome";
      render();
    });

    document.getElementById("gn-reg-random")?.addEventListener("click", () => {
      const inp = document.getElementById("gn-reg-alias");
      if (inp)
        inp.value = `${RANDOM_PREFIXES[Math.floor(Math.random() * RANDOM_PREFIXES.length)]}_${Math.floor(1000 + Math.random() * 8999)}`;
    });

    document.getElementById("gn-register-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (modalBusy) return;
      const alias = cleanAliasInput("gn-reg-alias");
      const password = fieldValue("gn-reg-pass");
      const confirmPassword = fieldValue("gn-reg-pass-confirm");

      if (password !== confirmPassword) {
        notify("lock", "Contraseñas distintas", "Las dos contraseñas deben coincidir.");
        return;
      }

      modalBusy = true;
      try {
        const res = await dc("dcRegisterAlias", {
          alias,
          password,
          confirmPassword,
          imei: window.PhoneData?.imei || "",
        });
        if (!res.ok) {
          notify("lock", "No se pudo crear", res.message || "Revisa el alias o contraseña.");
          return;
        }
        requiresAliasSetup = false;
        authScreen = "welcome";
        await loadAll(true);
      } finally {
        modalBusy = false;
      }
    });

    document.getElementById("gn-login-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (modalBusy) return;
      modalBusy = true;
      const alias = cleanAliasInput("gn-login-alias");
      const password = fieldValue("gn-login-pass");
      try {
        const res = await dc("dcLoginAlias", {
          alias,
          password,
          imei: window.PhoneData?.imei || "",
        });
        if (!res.ok) {
          notify("lock", "Acceso denegado", res.message || "Alias o contraseña incorrectos.");
          return;
        }
        requiresAliasSetup = false;
        authScreen = "welcome";
        await loadAll(true);
      } finally {
        modalBusy = false;
      }
    });

    document.getElementById("gn-p-logout")?.addEventListener("click", async () => {
      await dc("dcLogoutAlias", { imei: window.PhoneData?.imei || "" });
      modalMode = null;
      requiresAliasSetup = true;
      authScreen = "welcome";
      state.chats = [];
      state.activeChatId = null;
      render();
    });

    document.getElementById("gn-modal-close")?.addEventListener("click", closeModal);
    document.getElementById("gn-modal-cancel")?.addEventListener("click", closeModal);

    appEl.querySelectorAll("[data-modal-color]").forEach((sw) => {
      sw.addEventListener("click", () => {
        modalColor = sw.dataset.modalColor;
        appEl
          .querySelectorAll("[data-modal-color]")
          .forEach((s) => s.classList.remove("active"));
        sw.classList.add("active");
      });
    });

    const modalForm = document.getElementById("gn-modal-form");
    if (modalForm) {
      modalForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (modalBusy) return;
        modalBusy = true;
        const submitBtn = modalForm.querySelector('button[type="submit"]');
        if (submitBtn) submitBtn.disabled = true;
        let done = false;
        try {
          done = await submitModal();
        } finally {
          modalBusy = false;
          if (!done && submitBtn) submitBtn.disabled = false;
        }
        if (done) closeModal();
      });
    }
  }

  const cleanAliasInput = (id) =>
    (document.getElementById(id)?.value || "").trim().toUpperCase().replace(/\s+/g, "_");
  const fieldValue = (id) => (document.getElementById(id)?.value || "").trim();

  // Devuelve true si todo fue bien (y se cierra el modal)
  async function submitModal() {
    const fail = (res, title = "No se pudo completar") => {
      notify("lock", title, res?.message || "Inténtalo de nuevo.");
      return false;
    };
    const target = findChat(modalTargetChatId) || getActiveChat();

    if (modalMode === "profile") {
      const alias = cleanAliasInput("gn-p-alias");
      if (!alias) return false;
      const res = await dc("dcUpdateProfile", {
        alias,
        bio: fieldValue("gn-p-bio"),
        stealthBadge: profileDraft.stealthBadge,
        ephemeralHours: profileDraft.ephemeralHours,
      });
      if (!res.ok) return fail(res, "Perfil no guardado");
      state.profile = res.profile;
      modalMode = null;
      await loadAll();
      return false;
    }

    if (modalMode === "create-group" || modalMode === "create-broadcast") {
      const isBroadcast = modalMode === "create-broadcast";
      const name = fieldValue("gn-m-name");
      if (!name) return false;
      const access = modalSelects["gn-m-access"] ?? (isBroadcast ? "open" : "invite");
      const res = await dc("dcCreateChat", {
        type: isBroadcast ? "broadcast" : "group",
        name,
        description: fieldValue("gn-m-desc"),
        photoUrl: fieldValue("gn-m-photo"),
        color: modalColor,
        access,
        pin: fieldValue("gn-m-pin"),
      });
      if (!res.ok) return fail(res, isBroadcast ? "Difusión no creada" : "Grupo no creado");
      replaceChat(res.chat);
      state.activeChatId = res.chat.id;
      state.activePage = isBroadcast && access !== "invite" ? "explore" : "chats";
      state.rightInspectorTab = "chat";
      modalMode = null;
      await loadAll();
      return false;
    }

    if (modalMode === "create-direct") {
      const alias = cleanAliasInput("gn-m-dm-alias");
      if (!alias) return false;
      const res = await dc("dcCreateDirect", {
        alias,
        description: fieldValue("gn-m-dm-desc"),
      });
      if (!res.ok) return fail(res, "Chat no creado");
      replaceChat(res.chat);
      state.activeChatId = res.chat.id;
      state.activePage = "chats";
      state.rightInspectorTab = "chat";
      modalMode = null;
      await loadAll();
      return false;
    }

    if (modalMode === "join-code") {
      const code = fieldValue("gn-m-code").toUpperCase();
      if (!code) return false;
      const res = await dc("dcJoinByCode", { code, pin: fieldValue("gn-m-join-pin") });
      if (!res.ok) return fail(res, "No se pudo conectar");
      replaceChat(res.chat);
      state.activeChatId = res.chat.id;
      state.activePage = "chats";
      state.rightInspectorTab = "chat";
      modalMode = null;
      await loadAll();
      return false;
    }

    if (modalMode === "invite-user") {
      const alias = cleanAliasInput("gn-m-user-alias");
      if (!alias || !target) return false;
      const res = await dc("dcAddMember", {
        chatId: target.id,
        alias,
        role: modalSelects["gn-m-user-role"] ?? "member",
      });
      if (!res.ok) return fail(res, "No se pudo añadir");
      const chat = findChat(target.id);
      if (chat) {
        chat.members = res.chat.members;
        chat.memberCount = res.chat.memberCount;
      }
      return true;
    }

    if (modalMode === "unlock-pin") {
      const ok = await joinBroadcast(modalTargetChatId, fieldValue("gn-m-unlock-pin"));
      if (!ok) return false;
      modalMode = null;
      return true;
    }

    if (modalMode === "confirm-clear-chat") {
      if (!target) return true;
      const res = await dc("dcClearChat", { chatId: target.id });
      if (!res.ok) return fail(res);
      const chat = findChat(target.id);
      if (chat) {
        chat.messages = [];
        chat.messageCount = 0;
        chat.unread = 0;
        chat.lastMessage = null;
      }
      return true;
    }

    if (modalMode === "confirm-leave-chat") {
      if (!target) return true;
      const res = await dc("dcLeaveChat", { chatId: target.id });
      if (!res.ok) return fail(res);
      state.chats = state.chats.filter((c) => !sameId(c.id, target.id));
      if (sameId(state.activeChatId, target.id))
        state.activeChatId = state.chats[0]?.id ?? null;
      modalMode = null;
      await loadAll();
      return false;
    }

    if (modalMode === "confirm-kick-member") {
      if (!target || !modalTargetMemberId) return true;
      const res = await dc("dcKick", {
        chatId: target.id,
        profileId: Number(modalTargetMemberId),
      });
      if (!res.ok) return fail(res, "No permitido");
      modalMode = null;
      await loadActiveChat();
      return false;
    }

    if (modalMode === "clear-all-history") {
      const res = await dc("dcClearAll");
      if (!res.ok) return fail(res);
      modalMode = null;
      await loadAll();
      return false;
    }

    if (modalMode === "leave-all-chats") {
      const res = await dc("dcLeaveAll");
      if (!res.ok) return fail(res);
      state.activeChatId = null;
      modalMode = null;
      await loadAll();
      return false;
    }
    return true;
  }

  function openDarkChat() {
    if (typeof hideOverlayApps === "function") hideOverlayApps();
    if (typeof desktopScreen !== "undefined") desktopScreen.hidden = true;
    if (typeof desktopStatusbar !== "undefined") desktopStatusbar.hidden = false;
    if (typeof homeButton !== "undefined") homeButton.hidden = false;
    if (typeof application !== "undefined") application.hidden = true;
    appEl.style.display = "";
    appEl.hidden = false;
    if (typeof saveUiState === "function") saveUiState();
    if (state.chats.length === 0) {
      state.loading = true;
      state.loadError = "";
      render();
      loadAll(true);
    } else {
      state.loading = false;
      state.loadError = "";
      render();
      setTimeout(() => loadActiveChat(), 200);
    }
  }

  window.DP_APP_HANDLERS = window.DP_APP_HANDLERS || {};
  window.DP_APP_HANDLERS.darkchat = openDarkChat;
  (window.DP_APP_LIFECYCLE_HANDLERS ||= {}).darkchat = {
    preserveOnReopen: true,
    restoreScreen() {
      if (!appEl) return;
      desktopScreen.hidden = true;
      desktopStatusbar.hidden = false;
      homeButton.hidden = false;
      appEl.style.display = "";
      appEl.hidden = false;
      state.screen = "darkchat";
      state.appOpen = true;
    },
  };

  window.addEventListener("message", ({ data }) => {
    if (data?.action === "darkchatEvent") {
      handleLiveEvent(data.data);
    } else if (data?.action === "openPhone" && !appEl.hidden) {
      setTimeout(() => loadAll(false), 300);
    }
  });
})();
