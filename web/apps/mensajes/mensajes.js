// ==========================================
// MENSAJES (messages)
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "messages",
  cat: "Comunicación",
  name: "Mensajes",
  icon: "message-circle",
  c: ["#e4e4e7", "#52525b"],
  desc: "SMS, contactos, fotos, vídeos, audios y ubicaciones",
  size: 350,
});

(() => {
  const APP_ID = "messages";
  const RECENT_EMOJIS_STORAGE_KEY = "dp-phone:mensajes:recent-emojis";
  const MAX_RECENT_EMOJIS = 8;
  const MAX_ATTACH_MEDIA = 1;

  const MAX_MONEY_PER_TX = 2500;
  const DAILY_MONEY_LIMIT = 15000;
  const DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
  const MONEY_LEDGER_STORAGE_KEY = "dp-phone:mensajes:money-ledger-v1";
  const QUICK_MONEY_PRESETS = [100, 250, 500, 1000, 2500];

  // Asegura que el icono de carita de emoji exista en DPPhoneIconify desde este JS
  if (window.DPPhoneIconify && !window.DPPhoneIconify["mood-smile"]) {
    window.DPPhoneIconify["mood-smile"] = {
      body: '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/></g>',
      width: 24,
      height: 24,
    };
  }

  const EMOTICON_GROUPS = [
    {
      label: "Alegres",
      items: ["(＾▽＾)", "(｡◕‿◕｡)", "(≧▽≦)", "ヽ(・∀・)ﾉ", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧"],
    },
    {
      label: "Reacciones",
      items: ["(¬‿¬)", "(￣ヘ￣)", "(╯°□°）╯︵ ┻━┻", "¯\\_(ツ)_/¯", "(ง'̀-'́)ง"],
    },
    {
      label: "Cariño",
      items: ["(づ｡◕‿‿◕｡)づ", "(♡˙︶˙♡)", "( ˘ ³˘)♥", "(っ˘з(˘⌣˘ )"],
    },
    { label: "Animales", items: ["／(=･ x ･=)＼", "ฅ^•ﻌ•^ฅ", "(=^･ω･^=)", "ʕ•ᴥ•ʔ"] },
    {
      label: "ASCII",
      items: [":-)", ":-(", ";-)", ":-D", ":-P", "<3", "</3", "¯\\_(ツ)_/¯", "(ง'̀-'́)ง"],
    },
  ];

  const SYMBOL_GROUPS = [
    {
      label: "Comunes",
      items: ["✓", "✔", "✕", "✖", "•", "…", "∞", "№", "©", "®", "™", "§", "¶"],
    },
    {
      label: "Flechas",
      items: ["←", "↑", "→", "↓", "↔", "↕", "↖", "↗", "↘", "↙", "⇐", "⇒", "⇧", "⇩"],
    },
    {
      label: "Estrellas y formas",
      items: ["★", "☆", "✦", "✧", "◆", "◇", "■", "□", "●", "○", "▲", "△", "♥", "♡"],
    },
    {
      label: "Matemáticas",
      items: ["+", "−", "×", "÷", "=", "≠", "≈", "≤", "≥", "√", "∑", "π", "％", "±"],
    },
    { label: "Monedas", items: ["$", "€", "£", "¥", "₽", "₩", "¢", "₹"] },
  ];

  const PLUS_MENU_ITEMS = [
    { id: "take-photo", label: "Sacar foto", sub: "Abrir cámara", icon: "camera" },
    { id: "photo", label: "Galería", sub: "Fotos y vídeos", icon: "photo" },
    { id: "location", label: "Ubicación", sub: "Punto actual en mapa", icon: "map-pin" },
    {
      id: "live-location",
      label: "Ubicación en vivo",
      sub: "Actualiza el punto al moverte",
      icon: "radar-2",
    },
    {
      id: "contact",
      label: "Contacto",
      sub: "Compartir ficha de contacto",
      icon: "address-book",
    },
    { id: "bank", label: "Dinero", sub: "Solicitar o enviar (1 a 1)", icon: "coins" },
    {
      id: "account",
      label: "Número de cuenta",
      sub: "Cuentas bancarias del usuario",
      icon: "building-bank",
    },
    {
      id: "docs",
      label: "Mis Documentos",
      sub: "DNI, licencias, docs, contratos",
      icon: "file-text",
    },
  ];

  const BANK_ACCOUNTS_DEMO = [
    { alias: "Cuenta Corriente", iban: "LS40-0019-8842-10" },
    { alias: "Ahorros / Negocio", iban: "LS40-0019-8842-99" },
  ];

  const MY_DOCS_DEMO = [
    { type: "DNI", title: "Documento Nacional de Identidad · LS-90412" },
    { type: "Licencia", title: "Permiso de Conducir Clase B · Vigente" },
    { type: "Documento", title: "Certificado de Residencia Municipal" },
    { type: "Contrato", title: "Contrato de Arrendamiento · Vespucci 14" },
  ];

  function formatDayKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatMessageDayLabel(msg) {
    const now = new Date();
    const todayKey = formatDayKey(now);
    const yesterday = new Date(now.getTime() - DAY_WINDOW_MS);
    const yesterdayKey = formatDayKey(yesterday);

    let msgDate = null;
    if (typeof msg.timestamp === "number") {
      msgDate = new Date(msg.timestamp);
    } else if (msg.date) {
      msgDate = new Date(msg.date);
    }

    if (!msgDate || Number.isNaN(msgDate.getTime())) {
      return todayKey;
    }

    const msgKey = formatDayKey(msgDate);
    if (msgKey === todayKey) return "Hoy";
    if (msgKey === yesterdayKey) return "Ayer";
    return msgKey;
  }

  const CHATS = [];
  let databaseContacts = [];

  const myProfile = {
    name: "Mi línea",
    number: "",
    avatarUrl: "",
  };

  const msgState = {
    activeChatId: null,
    search: "",
    draft: "",
    replyTo: null,
    plusMenuOpen: false,
    mediaPickerOpen: false,
    galleryItems: [],
    galleryLoading: false,
    selectedMedia: [],
    subPicker: null,
    requestAmountInput: "",
    sendAmountInput: "",
    emojiTab: "emoji",
    recentEmojis: null,
    msgContext: null,
    editingMsgId: null,
    editingProfile: false,
    voiceRecording: false,
    voicePaused: false,
    voiceSeconds: 0,
    voiceBars: [],
    liveTracking: false,
    liveTick: 1,
    listScrollTop: 0,
    resetListScroll: false,
    keepDraftFocus: false,
    notice: "",
    newChatOpen: false,
    conversationsReady: false,
    loading: false,
    loadingProgress: 0,
    sending: false,
  };

  let databaseLoadVersion = 0;
  let historyLoadVersion = 0;
  let loadingProgressTimer = null;
  let nextTs = 5000;

  function touchChat(chat, previewText, timeStr = "Ahora") {
    nextTs += 1;
    chat.lastTs = nextTs;
    chat.time = timeStr;
    if (previewText) chat.preview = previewText;
  }

  function getEffectiveChatTimestamp(chat) {
    const nowLimit = Date.now() + 60000;
    const ts = Number(chat?.lastTs ?? 0);
    return ts > nowLimit ? 0 : ts;
  }

  function sortChatsWhatsAppStyle(chatsArray) {
    return chatsArray.sort((a, b) => {
      const unreadA = Number(a?.unread ?? 0) > 0 ? 1 : 0;
      const unreadB = Number(b?.unread ?? 0) > 0 ? 1 : 0;
      if (unreadA !== unreadB) {
        return unreadB - unreadA;
      }

      const tsA = getEffectiveChatTimestamp(a);
      const tsB = getEffectiveChatTimestamp(b);
      if (tsA !== tsB) {
        return tsB - tsA;
      }

      const idA = Number(a?.lastMsgId ?? 0);
      const idB = Number(b?.lastMsgId ?? 0);
      if (idA !== idB) {
        return idB - idA;
      }

      return Number(b?.lastTs ?? 0) - Number(a?.lastTs ?? 0);
    });
  }

  function syncDesktopMessagesBadge() {
    const totalUnread = CHATS.reduce(
      (sum, chat) => sum + (Number(chat?.unread) > 0 ? Number(chat.unread) : 0),
      0,
    );
    window.DPPhoneUnreadMessagesCount = totalUnread;
    if (typeof window.renderDesktopApps === "function") {
      window.renderDesktopApps();
    }
  }

  async function refreshDesktopMessagesBadgeFromDb() {
    try {
      if (typeof window.nui !== "function") return;
      const [phoneData, conversations] = await Promise.all([
        window.nui("getCommsData", {}),
        window.nui("getConversations", {}),
      ]);
      if (
        !phoneData ||
        phoneData.locked ||
        !phoneData.number ||
        !Array.isArray(conversations)
      ) {
        window.DPPhoneUnreadMessagesCount = 0;
        if (typeof window.renderDesktopApps === "function") {
          window.renderDesktopApps();
        }
        return;
      }
      const totalUnread = conversations.reduce(
        (sum, row) => sum + (Number(row?.unread) > 0 ? Number(row.unread) : 0),
        0,
      );
      window.DPPhoneUnreadMessagesCount = totalUnread;
      if (typeof window.renderDesktopApps === "function") {
        window.renderDesktopApps();
      }
    } catch (_) {}
  }

  window.DPPhoneRefreshUnreadBadge = refreshDesktopMessagesBadgeFromDb;

  function bumpChatToTop(chat, previewText, timeStr = "Ahora", { isUnread = false } = {}) {
    if (!chat) return;
    const maxTs = CHATS.reduce(
      (max, entry) => Math.max(max, getEffectiveChatTimestamp(entry)),
      Date.now(),
    );
    chat.lastTs = maxTs + 1;
    chat.time = timeStr;
    if (isUnread) {
      chat.unread = (Number(chat.unread) || 0) + 1;
    } else {
      chat.unread = 0;
    }
    if (previewText) {
      chat.preview = chat.isGroup && !isUnread ? `Tú: ${previewText}` : previewText;
    }
    sortChatsWhatsAppStyle(CHATS);
  }

  function promoteReadChatToTopOfRecent(chat) {
    if (!chat) return;
    const wasUnread = Number(chat.unread) > 0;
    chat.unread = 0;
    if (wasUnread) {
      const maxTs = CHATS.reduce(
        (max, entry) => Math.max(max, getEffectiveChatTimestamp(entry)),
        Date.now(),
      );
      chat.lastTs = maxTs + 1;
      sortChatsWhatsAppStyle(CHATS);
    }
  }

  const EMPTY_CHAT = {
    id: null,
    name: "Selecciona un chat",
    number: "",
    preview: "",
    time: "",
    messages: [],
    isPlaceholder: true,
  };

  function parseMessageTime(value) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (!value) return 0;
    const raw = String(value).trim();
    if (/^\d+$/.test(raw)) {
      const num = Number(raw);
      return num < 1e12 ? num * 1000 : num;
    }
    const parsed = new Date(raw.replace(" ", "T")).getTime();
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function formatConversationTime(timestamp, fallback = "") {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return fallback;
    const today = new Date();
    if (formatDayKey(date) === formatDayKey(today)) {
      return date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    }
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (formatDayKey(date) === formatDayKey(yesterday)) return "Ayer";
    return date.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" });
  }

  function databaseList(value, label) {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object" && Object.keys(value).length === 0) return [];
    throw new Error(`El servidor devolvió una lista de ${label} no válida.`);
  }

  function mapDatabaseMessage(row, chat) {
    const timestamp = parseMessageTime(row.time);
    const location = typeof row.location === "string" ? row.location.split(",") : [];
    const x = location.length === 2 ? Number(location[0]) : NaN;
    const y = location.length === 2 ? Number(location[1]) : NaN;
    const image = typeof row.image === "string" ? row.image : "";
    const mediaType = row.mediaType || (image ? "image" : "");
    const mediaDuration = Number(row.mediaDuration) || 0;
    const hasLocation = Number.isFinite(x) && Number.isFinite(y);
    const date = new Date(timestamp);

    return {
      id: row.id,
      mine: row.mine === true || row.mine === 1,
      sender: row.sender || (row.mine ? "Tú" : chat.name),
      text: row.text || "",
      type: mediaType || (hasLocation ? "location" : "text"),
      mediaUrl: image,
      audioUrl: mediaType === "audio" ? image : "",
      audioDuration: mediaDuration ? formatVoiceClock(mediaDuration) : "00:00",
      x,
      y,
      place: hasLocation ? `${x.toFixed(2)}, ${y.toFixed(2)}` : "",
      zone: "Los Santos",
      read: row.read === true || row.read === 1,
      status:
        row.status ||
        (row.read ? "read" : row.delivered ? "delivered" : row.mine ? "sent" : undefined),
      timestamp,
      time: date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
    };
  }

  function mapDatabaseConversation(row, previousChats, contacts) {
    const number = String(row.number || "");
    const isGroup = Boolean(row.isGroup);
    const groupId = isGroup ? Number(row.groupId) : null;
    const id = isGroup ? `group:${groupId}` : number;
    const previous = previousChats.find((chat) => chat.id === id);
    const contact = contacts.find((entry) => entry.number === number);
    const rawLast = row.last && typeof row.last === "object" ? row.last : null;
    const last = rawLast
      ? mapDatabaseMessage(
          {
            ...rawLast,
            time: rawLast.timestamp ?? rawLast.time ?? rawLast.created_at,
          },
          { name: contact?.name || number },
        )
      : null;

    const lastPreview =
      last?.text ||
      (last?.type === "image"
        ? "Foto"
        : last?.type === "video"
          ? "Vídeo"
          : last?.type === "audio"
            ? "Nota de voz"
            : last?.type === "location"
              ? "Ubicación compartida"
              : "");

    const serverMsgId = Number(rawLast?.id) || 0;
    const prevMsgId = Number(previous?.lastMsgId) || 0;
    const serverTs = last?.timestamp || 0;
    const prevTs = Number(previous?.lastTs) || 0;

    const resolvedLastTs =
      serverMsgId >= prevMsgId ? Math.max(serverTs, prevTs) : Math.max(prevTs, serverTs);

    return {
      id,
      number,
      groupId,
      isGroup,
      name: row.name || contact?.name || number,
      avatarUrl: row.avatarUrl || contact?.avatarUrl || "",
      members: Array.isArray(row.members) ? row.members : [],
      saved: isGroup || Boolean(contact),
      unread: Number(row.unread) || 0,
      lastTs: resolvedLastTs,
      lastMsgId: Math.max(serverMsgId, prevMsgId),
      time: last ? formatConversationTime(last.timestamp, last.time) : previous?.time || "",
      preview:
        isGroup && last
          ? `${last.mine ? "Tú" : last.sender}: ${lastPreview}`
          : lastPreview || previous?.preview || "",
      historyLoaded: Boolean(previous?.historyLoaded),
      messages: previous?.messages?.length ? previous.messages : last ? [last] : [],
    };
  }

  function getActiveChat() {
    return CHATS.find((chat) => chat.id === msgState.activeChatId) || null;
  }

  async function loadMessagesForChat(chat, { showProgress = false } = {}) {
    if (!chat || chat.pending) return;
    const loadVersion = ++historyLoadVersion;
    if (loadingProgressTimer) {
      clearInterval(loadingProgressTimer);
      loadingProgressTimer = null;
    }

    msgState.activeChatId = chat.id;
    msgState.notice = "";
    msgState.loading = false;
    msgState.loadingProgress = 0;
    renderMessagesApp();
    scrollMessagesToBottom();

    let loadingSucceeded = false;
    try {
      if (typeof window.nui !== "function") {
        throw new Error("La conexión con la base de datos del teléfono no está disponible.");
      }
      const rows = chat.isGroup
        ? await window.nui("getGroupMessages", { groupId: chat.groupId })
        : await window.nui("getMessages", { number: chat.number });
      if (loadVersion !== historyLoadVersion) return;
      const activeChat = CHATS.find((entry) => entry.id === chat.id);
      if (activeChat) {
        const mappedMessages = databaseList(rows, "mensajes").map((row) =>
          mapDatabaseMessage(row, activeChat),
        );
        const firstUnreadIdx = mappedMessages.findIndex(
          (msg) => !msg.mine && !msg.read && msg.status !== "read",
        );
        activeChat.messages = mappedMessages;
        activeChat.pendingUnreadScrollIdx = firstUnreadIdx >= 0 ? firstUnreadIdx : -1;
        activeChat.historyLoaded = true;
        if (Number(activeChat.unread) > 0) {
          promoteReadChatToTopOfRecent(activeChat);
        } else {
          activeChat.unread = 0;
        }
      }
      loadingSucceeded = true;
    } catch (error) {
      console.error("[Mensajes] No se pudo cargar el historial de la conversación.", error);
      if (loadVersion === historyLoadVersion) {
        msgState.notice = error.message || "No se pudo cargar el historial.";
      }
    } finally {
      if (loadingProgressTimer) {
        clearInterval(loadingProgressTimer);
        loadingProgressTimer = null;
      }
      if (loadVersion === historyLoadVersion) {
        msgState.loading = false;
        msgState.loadingProgress = 0;
        if (loadingSucceeded) {
          renderMessagesApp();
          scrollMessagesToBottom();
          syncDesktopMessagesBadge();
        }
      }
    }
  }

  function updateLoadingProgress() {
    const progress = msgState.loadingProgress;
    document.querySelectorAll(".m2-loading-state").forEach((state) => {
      const bar = state.querySelector(".m2-loading-bar");
      const fill = bar?.querySelector("span");
      const label = state.querySelector(".m2-loading-percent");
      if (bar) bar.setAttribute("aria-valuenow", String(progress));
      if (fill) fill.style.width = `${progress}%`;
      if (label) label.textContent = `${progress}%`;
    });
  }

  function cancelChatHistoryLoad() {
    historyLoadVersion += 1;
    if (loadingProgressTimer) {
      clearInterval(loadingProgressTimer);
      loadingProgressTimer = null;
    }
    msgState.loading = false;
    msgState.loadingProgress = 0;
  }

  async function loadMessagesFromDatabase(selectNumber) {
    const loadVersion = ++databaseLoadVersion;
    renderMessagesApp();
    syncDesktopMessagesBadge();
    try {
      if (typeof window.nui !== "function") {
        throw new Error("La conexión con la base de datos del teléfono no está disponible.");
      }

      const [phoneData, conversations] = await Promise.all([
        window.nui("getCommsData", {}),
        window.nui("getConversations", {}),
      ]);
      if (loadVersion !== databaseLoadVersion) return;
      if (!phoneData || typeof phoneData !== "object") {
        throw new Error("No se pudieron cargar los datos de la SIM.");
      }
      myProfile.number = phoneData.number || "";
      if (phoneData.locked) {
        cancelChatHistoryLoad();
        databaseContacts = [];
        CHATS.splice(0, CHATS.length);
        msgState.activeChatId = null;
        msgState.conversationsReady = true;
        msgState.notice = "Desbloquea el teléfono para ver tus mensajes.";
        renderMessagesApp();
        return;
      }
      if (!phoneData.number) {
        cancelChatHistoryLoad();
        databaseContacts = [];
        CHATS.splice(0, CHATS.length);
        msgState.activeChatId = null;
        msgState.conversationsReady = true;
        msgState.notice = "Inserta una SIM para ver tus mensajes y contactos.";
        renderMessagesApp();
        return;
      }

      const conversationRows = databaseList(conversations, "conversaciones");
      databaseContacts = databaseList(phoneData.contacts, "contactos").map((contact) => ({
        ...contact,
        avatarUrl: contact.avatarUrl || contact.avatar_url || "",
      }));
      msgState.conversationsReady = true;
      const oldChats = CHATS.slice();
      const loadedChats = conversationRows.map((row) =>
        mapDatabaseConversation(row, oldChats, databaseContacts),
      );
      const pendingChats = oldChats.filter(
        (chat) => chat.pending && !loadedChats.some((loaded) => loaded.number === chat.number),
      );
      CHATS.splice(0, CHATS.length, ...loadedChats, ...pendingChats);

      const activeChat =
        (selectNumber != null
          ? CHATS.find((chat) => chat.id === selectNumber || chat.number === selectNumber)
          : null) ||
        (selectNumber == null
          ? CHATS.find((chat) => chat.id === msgState.activeChatId)
          : null) ||
        null;
      if (activeChat?.pending) {
        const contact = databaseContacts.find((entry) => entry.number === activeChat.number);
        if (contact) {
          activeChat.name = contact.name;
          activeChat.saved = true;
        }
      }
      msgState.activeChatId = activeChat?.id || null;
      msgState.notice = "";
      renderMessagesApp();
      syncDesktopMessagesBadge();
      return activeChat;
    } catch (error) {
      console.error("[Mensajes] No se pudieron sincronizar chats y mensajes con SQL.", error);
      if (loadVersion === databaseLoadVersion) {
        msgState.notice = error.message || "No se pudieron cargar los mensajes.";
        renderMessagesApp();
      }
    }
  }

  function startChatWithNumber(rawNumber, rawName = "") {
    if (!myProfile.number) {
      msgState.notice = "Necesitas una SIM activa para iniciar una conversación.";
      msgState.newChatOpen = false;
      renderMessagesApp();
      return;
    }
    const digits = String(rawNumber || "").replace(/\D/g, "");
    if (digits.length !== 10) {
      msgState.notice = "Escribe un número válido de 10 cifras.";
      renderMessagesApp();
      return;
    }

    const number = `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
    const contact = databaseContacts.find((entry) => entry.number === number);
    let chat = CHATS.find((entry) => entry.number === number);
    if (!chat) {
      chat = {
        id: number,
        number,
        name: contact?.name || String(rawName || "").trim() || number,
        saved: Boolean(contact),
        pending: true,
        unread: 0,
        lastTs: Date.now(),
        time: "",
        preview: "Inicia una conversación",
        messages: [],
      };
      CHATS.unshift(chat);
    } else if (contact) {
      chat.name = contact.name;
      chat.saved = true;
    } else if (rawName.trim()) {
      chat.name = rawName.trim();
    }

    msgState.activeChatId = chat.id;
    msgState.newChatOpen = false;
    msgState.notice = "";
    msgState.draft = "";
    renderMessagesApp();
  }

  async function sendChatMessage(
    chat,
    text,
    image,
    shareLocation = false,
    mediaType = "image",
    mediaDuration = null,
  ) {
    if (!chat || !chat.number || msgState.sending) return;
    msgState.sending = true;
    const now = Date.now();
    const optimisticMessage = {
      id: `pending-${now}-${Math.random().toString(36).slice(2, 8)}`,
      mine: true,
      sender: "Tú",
      text: text || (shareLocation ? "Ubicación compartida" : ""),
      type: image ? mediaType : "text",
      mediaUrl: image || "",
      audioUrl: image && mediaType === "audio" ? image : "",
      audioDuration: mediaDuration ? formatVoiceClock(mediaDuration) : "00:00",
      read: false,
      status: "sending",
      timestamp: now,
      time: new Date(now).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
    };
    chat.messages.push(optimisticMessage);
    const optimisticPreview =
      text ||
      (image
        ? mediaType === "video"
          ? "Vídeo"
          : mediaType === "audio"
            ? "Nota de voz"
            : "Foto"
        : "Ubicación compartida");
    bumpChatToTop(chat, optimisticPreview, "Ahora", { isUnread: false });
    msgState.resetListScroll = true;
    renderMessagesApp();
    const activeChatRef = getActiveChat();
    if (activeChatRef) activeChatRef.pendingUnreadScrollIdx = -1;
    positionThreadScroll(true);
    try {
      const payload = {
        text: text || "",
        image: image || null,
        mediaType: image ? mediaType : null,
        mediaDuration: image && mediaType === "audio" ? mediaDuration : null,
        shareLocation,
      };
      if (chat.isGroup) {
        payload.groupId = chat.groupId;
      } else {
        payload.number = chat.number;
      }
      const result = await window.nui(
        chat.isGroup ? "sendGroupMessage" : "sendMessage",
        payload,
      );
      if (!result?.ok || !result.message) {
        throw new Error(result?.message || "No se pudo enviar el mensaje.");
      }

      const savedMessage = mapDatabaseMessage(result.message, chat);
      const pendingIndex = chat.messages.findIndex(
        (message) => message.id === optimisticMessage.id,
      );
      if (pendingIndex >= 0) chat.messages[pendingIndex] = savedMessage;
      const previewText =
        savedMessage.text ||
        (savedMessage.type === "image"
          ? "Foto"
          : savedMessage.type === "video"
            ? "Vídeo"
            : savedMessage.type === "audio"
              ? "Nota de voz"
              : savedMessage.type === "location"
                ? "Ubicación compartida"
                : "");
      bumpChatToTop(chat, previewText, "Ahora");
      msgState.draft = "";
      msgState.selectedMedia = [];
      msgState.mediaPickerOpen = false;
      msgState.replyTo = null;
      msgState.subPicker = null;
      msgState.resetListScroll = true;
      msgState.notice = "";
      await loadMessagesFromDatabase(chat.id);
      const refreshedChat = CHATS.find((entry) => entry.id === chat.id);
      if (refreshedChat) {
        bumpChatToTop(refreshedChat, previewText, "Ahora");
        renderMessagesApp();
      }
      scrollMessagesToBottom();
    } catch (error) {
      const pendingIndex = chat.messages.findIndex(
        (message) => message.id === optimisticMessage.id,
      );
      if (pendingIndex >= 0) chat.messages[pendingIndex].status = "failed";
      console.error("[Mensajes] No se pudo guardar el mensaje en SQL.", error);
      msgState.notice = error.message || "No se pudo enviar el mensaje.";
      renderMessagesApp();
      scrollMessagesToBottom();
    } finally {
      msgState.sending = false;
      renderMessagesApp();
    }
  }

  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  const icon = (name, cls = "ui-icon") =>
    typeof window.iconifySvg === "function" ? window.iconifySvg(name, cls) : "";

  function loadRecentEmojis() {
    if (Array.isArray(msgState.recentEmojis)) return msgState.recentEmojis;

    try {
      const stored = window.localStorage.getItem(RECENT_EMOJIS_STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(parsed)) {
        throw new TypeError("El historial de emojis recientes no es una lista.");
      }
      msgState.recentEmojis = [
        ...new Set(parsed.filter((emoji) => typeof emoji === "string" && emoji.length > 0)),
      ].slice(0, MAX_RECENT_EMOJIS);
    } catch (error) {
      console.warn("[DP-Phone] No se pudieron cargar los emojis recientes.", error);
      msgState.recentEmojis = [];
    }

    return msgState.recentEmojis;
  }

  function rememberRecentEmoji(emoji) {
    const recentEmojis = [
      emoji,
      ...loadRecentEmojis().filter((recentEmoji) => recentEmoji !== emoji),
    ].slice(0, MAX_RECENT_EMOJIS);
    msgState.recentEmojis = recentEmojis;

    try {
      window.localStorage.setItem(RECENT_EMOJIS_STORAGE_KEY, JSON.stringify(recentEmojis));
    } catch (error) {
      console.warn("[DP-Phone] No se pudieron guardar los emojis recientes.", error);
    }

    return recentEmojis;
  }

  function renderRecentEmojiButtons(recentEmojis) {
    return recentEmojis
      .map(
        (emoji, index) => `
          <button
            type="button"
            class="m2-picker-item m2-emoji-recent"
            data-m2-recent-emoji="${esc(emoji)}"
            title="Insertar emoji reciente"
            aria-label="Emoji reciente ${index + 1}">${esc(emoji)}</button>
        `,
      )
      .join("");
  }

  function updateRecentEmojiButtons(container, recentEmojis) {
    if (!container) return;
    const recentList = container.querySelector("[data-m2-recent-list]");
    if (!recentList) return;

    recentList.innerHTML = renderRecentEmojiButtons(recentEmojis);
    recentList.hidden = recentEmojis.length === 0;
  }

  function insertDraftText(text) {
    const input = document.getElementById("m2-draft-inp");
    const draft = msgState.draft || "";
    const start = input ? input.selectionStart : draft.length;
    const end = input ? input.selectionEnd : start;
    const nextDraft = `${draft.slice(0, start)}${text}${draft.slice(end)}`;

    msgState.draft = nextDraft;
    if (!input) return;

    input.value = nextDraft;
    input.focus();
    input.setSelectionRange(start + text.length, start + text.length);
  }

  function showSection() {
    if (typeof window.hideOverlayApps === "function") window.hideOverlayApps();
    const dScreen = document.getElementById("desktop-screen");
    const dStatus = document.getElementById("desktop-statusbar");
    const hBtn = document.getElementById("home-button");
    const appHost = document.querySelector(".application");
    if (dScreen) dScreen.hidden = true;
    if (dStatus) dStatus.hidden = false;
    if (hBtn) hBtn.hidden = false;
    if (appHost) appHost.hidden = false;

    const sec = document.getElementById("messages-app");
    if (sec) sec.hidden = false;
    if (typeof state !== "undefined") {
      state.appOpen = true;
      state.screen = APP_ID;
    }
    if (typeof saveUiState === "function") saveUiState();
    scrollMessagesToBottom();
  }

  const GROUP_MEMBER_COLORS = [
    "#f4f4f5",
    "#e4e4e7",
    "#d4d4d8",
    "#a1a1aa",
    "#71717a",
    "#52525b",
    "#c7c7cc",
    "#99999f",
    "#ececef",
    "#b5b5bb",
    "#82828a",
    "#dadade",
    "#66666d",
    "#f8f8f8",
  ];

  const groupMemberColorRegistry = new Map();

  function getGroupMemberPalette(chat, memberName, memberNumber = "") {
    const groupKey = chat?.id || "default-group";
    if (!groupMemberColorRegistry.has(groupKey)) {
      groupMemberColorRegistry.set(groupKey, new Map());
    }
    const mapForGroup = groupMemberColorRegistry.get(groupKey);
    const lookupKey = `${memberName || ""}||${memberNumber || ""}`;

    if (mapForGroup.has(lookupKey)) {
      return mapForGroup.get(lookupKey);
    }

    const usedColors = new Set(Array.from(mapForGroup.values()).map((entry) => entry.color));
    const availableColor =
      GROUP_MEMBER_COLORS.find((c) => !usedColors.has(c)) ||
      GROUP_MEMBER_COLORS[mapForGroup.size % GROUP_MEMBER_COLORS.length];

    const idx = GROUP_MEMBER_COLORS.indexOf(availableColor);
    const secondaryColor =
      GROUP_MEMBER_COLORS[(idx + 5) % GROUP_MEMBER_COLORS.length] || "#9ca3af";

    const assigned = { color: availableColor, secondaryColor };
    mapForGroup.set(lookupKey, assigned);
    return assigned;
  }

  function getInitials(fullName) {
    const parts = String(fullName || "U")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (parts[0] || "U").slice(0, 2).toUpperCase();
  }

  function renderChatListAvatar(chat) {
    const initials = esc(getInitials(chat?.name || "#"));
    const hasPhoto = Boolean(chat?.avatarUrl);
    if (hasPhoto) {
      return `
        <div class="m2-avatar m2-avatar-lg">
          <img src="${esc(chat.avatarUrl)}" alt="${esc(chat.name)}" onerror="this.parentElement.textContent='${initials}'" />
        </div>
      `;
    }
    return `
      <div class="m2-avatar m2-avatar-lg is-initials">${initials}</div>
    `;
  }

  function resolveGroupMemberInfo(chat, senderName) {
    const members = Array.isArray(chat?.members) ? chat.members : [];
    const foundMember = members.find((m) => m.name === senderName);
    const profileName = foundMember?.name || senderName || "Usuario";
    const contactNumber = foundMember?.number || "555-0100-000";
    const isSavedContact =
      typeof foundMember?.savedInContacts === "boolean"
        ? foundMember.savedInContacts
        : members.findIndex((m) => m.name === senderName) >= 0 &&
          members.findIndex((m) => m.name === senderName) < 4;

    const palette = getGroupMemberPalette(chat, profileName, contactNumber);
    const avatarUrl = isSavedContact
      ? foundMember?.avatarUrl ||
        `https://i.pravatar.cc/80?u=${encodeURIComponent(contactNumber)}`
      : "";

    return {
      profileName,
      contactNumber,
      isSavedContact,
      avatarUrl,
      initials: getInitials(profileName),
      color: palette.color,
    };
  }

  function renderDeliveryStatusIcon(msg) {
    if (!msg?.mine) return "";
    const status = msg.status || "read";

    if (status === "sending") {
      return `<span class="m2-msg-status is-sending" title="Enviando">${icon("clock", "ui-icon")}</span>`;
    }
    if (status === "failed") {
      return `<span class="m2-msg-status is-failed" title="No se pudo enviar">${icon("x", "ui-icon")}</span>`;
    }
    if (status === "sent") {
      return `<span class="m2-msg-status is-sent" title="Enviado">${icon("check", "ui-icon")}</span>`;
    }
    if (status === "delivered") {
      return `<span class="m2-msg-status is-delivered" title="Recibido (no leído)">${icon("checks", "ui-icon")}</span>`;
    }
    return `<span class="m2-msg-status is-read" title="Leído">${icon("checks", "ui-icon")}</span>`;
  }

  const GROUP_BURST_MAX_MINUTES = 5;

  function parseMsgMinutes(msg) {
    if (typeof msg?.timestamp === "number" && !Number.isNaN(msg.timestamp)) {
      return Math.floor(msg.timestamp / 60000);
    }
    if (typeof msg?.time === "string") {
      const m = msg.time.match(/^(\d{1,2}):(\d{2})$/);
      if (m) return Number(m[1]) * 60 + Number(m[2]);
    }
    return null;
  }

  function isWithinBurstWindow(prevMsg, currMsg, currDayLabel) {
    if (!prevMsg || !currMsg) return false;
    const prevDay = formatMessageDayLabel(prevMsg);
    if (prevDay !== currDayLabel) return false;

    if (prevMsg.time === "Ahora" && currMsg.time === "Ahora") return true;

    const prevMin = parseMsgMinutes(prevMsg);
    const currMin = parseMsgMinutes(currMsg);
    if (prevMin !== null && currMin !== null) {
      return Math.abs(currMin - prevMin) <= GROUP_BURST_MAX_MINUTES;
    }
    return prevMsg.time === currMsg.time;
  }

  function isGroupBurstContinuation(prevMsg, currMsg, currDayLabel) {
    if (!prevMsg || !currMsg) return false;
    if (prevMsg.mine || currMsg.mine) return false;
    if (!prevMsg.sender || prevMsg.sender !== currMsg.sender) return false;
    return isWithinBurstWindow(prevMsg, currMsg, currDayLabel);
  }

  function isDirectBurstContinuation(prevMsg, currMsg, currDayLabel) {
    if (!prevMsg || !currMsg) return false;
    if (Boolean(prevMsg.mine) !== Boolean(currMsg.mine)) return false;
    return isWithinBurstWindow(prevMsg, currMsg, currDayLabel);
  }

  function renderBubble(m, chat, isContinued = false, isDirectContinued = false) {
    let inner = "";
    if (m.type === "live-location") {
      inner = `
        <div class="m2-loc-box is-live">
          <div class="m2-loc-map-mock">
            ${icon("radar-2", "ui-icon")}
            <span>UBICACIÓN EN VIVO · PUNTO ACTUALIZADO</span>
          </div>
          <div class="m2-loc-meta">
            <strong>LOCALIZACIÓN EN TIEMPO REAL</strong>
            <span>${esc(m.place || "En movimiento")}</span>
          </div>
        </div>
      `;
    } else if (m.type === "location") {
      const placeLabel = m.place || "Vespucci Blvd / Prosperity St";
      const zoneLabel = m.zone || "Vespucci · Los Santos";
      inner = `
        <div class="m2-loc-box">
          <div class="m2-loc-inner-card">
            <div class="m2-loc-top-strip">
              <span class="m2-loc-pin-circle">${icon("map-pin", "ui-icon")}</span>
              <div class="m2-loc-top-titles">
                <span class="m2-loc-kicker">UBICACIÓN COMPARTIDA</span>
                <small class="m2-loc-zone">${esc(zoneLabel)}</small>
              </div>
            </div>

            <div class="m2-loc-place-panel">
              <strong>${esc(placeLabel)}</strong>
              <span>Marcador listo para ruta en el mapa</span>
            </div>

            <button
              type="button"
              class="m2-loc-route-btn"
              data-m2-set-gps="1"
              data-m2-gps-place="${esc(placeLabel)}"
              data-m2-gps-x="${esc(m.x ?? 195.5)}"
              data-m2-gps-y="${esc(m.y ?? -933.7)}"
            >
              ${icon("map-2", "ui-icon")}<span>Poner rumbo</span>
            </button>
          </div>
        </div>
      `;
    } else if (m.type === "payment") {
      inner = `
        <div class="m2-pay-card">
          <span class="m2-kicker">${esc(m.label || "PAGO ENVIADO")}</span>
          <strong>${esc(m.amount || "$0")}</strong>
        </div>
      `;
    } else if (m.type === "payment-request") {
      inner = `
        <div class="m2-pay-card">
          <span class="m2-kicker">${esc(m.label || "SOLICITADO")}</span>
          <strong>${esc(m.amount || "$0")}</strong>
          <button type="button" class="m2-pay-cta" data-m2-demo="Pagar solicitud de ${esc(m.amount)} (demo)">Pagar</button>
        </div>
      `;
    } else if (m.type === "audio") {
      const durLabel = m.audioDuration || "00:05";
      const waveBarsHtml = Array.from({ length: 24 }, (_, idx) => {
        const h = 28 + ((idx * 19) % 68);
        return `<span class="m2-audio-wave-bar" style="height:${h}%"></span>`;
      }).join("");

      inner = `
        <div class="m2-audio-card" data-m2-audio-msg="${esc(m.id)}" data-m2-audio-src="${esc(m.audioUrl || "")}" data-m2-audio-dur="${esc(durLabel)}">
          <div class="m2-audio-card-head">
            <span class="m2-audio-tag">
              ${icon("microphone", "ui-icon")}
              <span>NOTA DE VOZ</span>
            </span>
            <button
              type="button"
              class="m2-audio-save-btn"
              data-m2-audio-save="1"
              title="Guardar en tu equipo (próximamente)"
            >
              ${icon("download", "ui-icon")}
              <span>Guardar</span>
            </button>
          </div>

          <div class="m2-audio-main-row">
            <button
              type="button"
              class="m2-audio-play-btn"
              data-m2-audio-toggle="1"
              title="Reproducir / Pausar"
            >
              ${icon("player-play", "ui-icon")}
            </button>

            <div class="m2-audio-timeline-col">
              <div class="m2-audio-wave-strip" aria-hidden="true">
                ${waveBarsHtml}
              </div>
              <div class="m2-audio-track" data-m2-audio-seek="1" title="Buscar posición">
                <div class="m2-audio-fill" style="width:0%"></div>
              </div>
              <div class="m2-audio-times">
                <span class="m2-audio-cur">0:00</span>
                <span class="m2-audio-tot">${esc(durLabel)}</span>
              </div>
            </div>
          </div>

          <div class="m2-audio-vol-row">
            <button
              type="button"
              class="m2-audio-vol-btn"
              data-m2-audio-mute="1"
              title="Silenciar / Activar volumen"
            >
              ${icon("volume", "ui-icon")}
            </button>
            <input
              type="range"
              class="m2-audio-vol-slider"
              data-m2-audio-vol="1"
              min="0"
              max="100"
              value="85"
              aria-label="Volumen del audio"
            />
            <span class="m2-audio-vol-pct">85%</span>
          </div>

          <audio class="m2-audio-hidden-el" preload="auto" src="${esc(m.audioUrl || "")}"></audio>
        </div>
      `;
    } else if (Array.isArray(m.mediaItems) && m.mediaItems.length) {
      const countCls = `count-${Math.min(5, Math.max(1, m.mediaItems.length))}`;
      const mediaCells = m.mediaItems
        .slice(0, MAX_ATTACH_MEDIA)
        .map((item) =>
          item.video
            ? `<div class="m2-media-bundle-cell is-video">
                 <video src="${esc(item.url || "")}" controls preload="metadata" playsinline></video>
               </div>`
            : `<div class="m2-media-bundle-cell">
                 <img src="${esc(item.url || "")}" alt="Foto enviada" loading="lazy" referrerpolicy="no-referrer" />
               </div>`,
        )
        .join("");

      const hasCaption = Boolean(m.text && String(m.text).trim().length > 0);
      inner = `
        <div class="m2-media-bundle-grid ${countCls}">
          ${mediaCells}
        </div>
        ${m.quote ? `<div class="m2-quote-line"><small>${esc(m.quote)}</small></div>` : ""}
        ${
          hasCaption
            ? `<p class="m2-msg-flow m2-bundle-caption">
                 <span>${esc(m.text)}</span>
                 <span class="m2-msg-meta-inline">
                   <time class="m2-inline-time">${esc(m.time)}</time>
                   ${renderDeliveryStatusIcon(m)}
                 </span>
               </p>`
            : ""
        }
      `;
    } else if (m.type === "video") {
      inner = `
        <div class="m2-media-msg-box">
          <video src="${esc(m.mediaUrl || "")}" controls preload="metadata" playsinline></video>
        </div>
      `;
    } else if (m.type === "image") {
      inner = `
        <div class="m2-media-msg-box">
          <img src="${esc(m.mediaUrl || "")}" alt="Foto enviada" loading="lazy" referrerpolicy="no-referrer" />
        </div>
        ${m.text ? `<p class="m2-msg-flow">${esc(m.text)}</p>` : ""}
      `;
    } else {
      inner = `
        ${m.quote ? `<div class="m2-quote-line"><small>${esc(m.quote)}</small></div>` : ""}
        <p class="m2-msg-flow">
          <span>${esc(m.text)}</span>
          <span class="m2-msg-meta-inline">
            <time class="m2-inline-time">${esc(m.time)}</time>
            ${renderDeliveryStatusIcon(m)}
          </span>
        </p>
      `;
    }

    const flags = [
      m.pinned ? "Fijado" : "",
      m.starred ? "Destacado" : "",
      m.edited ? "Editado" : "",
      m.reaction ? m.reaction : "",
    ]
      .filter(Boolean)
      .join(" · ");

    const hasBundleCaption =
      Array.isArray(m.mediaItems) &&
      m.mediaItems.length > 0 &&
      Boolean(m.text && String(m.text).trim().length > 0);
    const isTextBubble = !m.type || m.type === "text" || hasBundleCaption;

    let senderHeaderHtml = "";
    let groupAvatarHtml = "";
    const isGroupOther = Boolean(chat?.isGroup && !m.mine && m.sender);

    if (isGroupOther && !isContinued) {
      const info = resolveGroupMemberInfo(chat, m.sender);
      groupAvatarHtml =
        info.isSavedContact && info.avatarUrl
          ? `<div class="m2-msg-member-avatar"><img src="${esc(info.avatarUrl)}" alt="${esc(info.profileName)}" onerror="this.parentElement.textContent='${esc(info.initials)}'" /></div>`
          : `<div class="m2-msg-member-avatar is-initials" style="--member-color:${esc(info.color)}">${esc(info.initials)}</div>`;

      if (info.isSavedContact) {
        senderHeaderHtml = `
          <div class="m2-group-sender-row">
            <span class="m2-sender" style="--sender-color:${esc(info.color)}">${esc(info.profileName)}</span>
          </div>
        `;
      } else {
        senderHeaderHtml = `
          <div class="m2-group-sender-row">
            <span class="m2-sender" style="--sender-color:${esc(info.color)}">~ ${esc(info.profileName)}</span>
            <span class="m2-sender-num">${esc(info.contactNumber)}</span>
          </div>
        `;
      }
    } else if (isGroupOther && isContinued) {
      groupAvatarHtml = `<div class="m2-msg-member-spacer" aria-hidden="true"></div>`;
    }

    const isSameAuthorBurst = isContinued || isDirectContinued;
    const burstCls = isSameAuthorBurst ? " is-burst-next" : "";

    const bubbleHtml = `
      <div class="m2-bubble ${m.mine ? "mine" : "theirs"}${!isGroupOther ? burstCls : ""}" data-msg-id="${esc(m.id)}" data-msg-mine="${m.mine ? "1" : "0"}">
        ${senderHeaderHtml}
        ${inner}
        ${flags ? `<span class="m2-msg-flags">${esc(flags)}</span>` : ""}
        ${
          isTextBubble
            ? ""
            : `<div class="m2-bubble-foot"><time>${esc(m.time)}</time>${renderDeliveryStatusIcon(m)}</div>`
        }
      </div>
    `;

    if (isGroupOther) {
      return `
        <div class="m2-group-msg-row${burstCls}">
          ${groupAvatarHtml}
          ${bubbleHtml}
        </div>
      `;
    }

    return bubbleHtml;
  }

  function renderPlusContextMenu() {
    if (!msgState.plusMenuOpen) return "";
    return `
      <div class="m2-context-menu" role="menu" aria-label="Opciones">
        <div class="m2-ctx-list">
          ${PLUS_MENU_ITEMS.map(
            (it) => `
            <button type="button" class="m2-ctx-item" role="menuitem" data-m2-ctx="${esc(it.id)}">
              <span class="m2-ctx-icon">${icon(it.icon, "ui-icon")}</span>
              <span class="m2-ctx-copy">
                <strong>${esc(it.label)}</strong>
                <small>${esc(it.sub)}</small>
              </span>
            </button>
          `,
          ).join("")}
        </div>
      </div>
    `;
  }

  function isMessageVideoUrl(url) {
    return /\.(webm|mp4|mov)(\?.*)?$/i.test(String(url || "").trim());
  }

  function renderMediaPicker() {
    if (!msgState.mediaPickerOpen) return "";

    const selectedUrls = new Set(
      Array.isArray(msgState.selectedMedia)
        ? msgState.selectedMedia.map((media) => media.url)
        : [],
    );
    const galleryItems = (
      Array.isArray(msgState.galleryItems) ? msgState.galleryItems : []
    ).filter((item) => typeof item?.image_url === "string" && item.image_url.trim());
    const mediaGrid = msgState.galleryLoading
      ? `<p class="m2-media-empty">Cargando galería…</p>`
      : galleryItems.length
        ? galleryItems
            .map((item) => {
              const url = String(item?.image_url || "").trim();
              if (!url) return "";
              const video = isMessageVideoUrl(url);
              const selected = selectedUrls.has(url);
              return `
                <button
                  type="button"
                  class="m2-media-thumb${selected ? " is-selected" : ""}"
                  data-m2-toggle-media-url="${esc(url)}"
                  data-m2-toggle-media-video="${video ? "1" : "0"}"
                  aria-pressed="${selected}"
                  title="${video ? "Seleccionar vídeo" : "Seleccionar foto"}"
                >
                  ${
                    video
                      ? `<video src="${esc(url)}" muted preload="metadata" playsinline></video>`
                      : `<img src="${esc(url)}" alt="Foto de la galería" loading="lazy" referrerpolicy="no-referrer" />`
                  }
                  ${selected ? `<span class="m2-media-selected-mark">✓</span>` : ""}
                </button>
              `;
            })
            .join("")
        : `<p class="m2-media-empty">No hay fotos ni vídeos en la galería.</p>`;

    return `
      <div class="m2-media-sheet" role="dialog" aria-label="Seleccionar multimedia">
        <div class="m2-media-sheet-head">
          <span class="m2-media-gal-label">GALERÍA · FOTOS Y VÍDEOS</span>
          <div class="m2-media-sheet-actions">
            ${
              selectedUrls.size
                ? `<button type="button" class="m2-btn-chip light" id="m2-clear-selected-media">Quitar selección</button>`
                : ""
            }
            <button type="button" class="m2-btn-chip light" id="m2-close-media-picker">Cerrar</button>
          </div>
        </div>
        <div class="m2-media-grid">${mediaGrid}</div>
      </div>
    `;
  }

  async function refreshGalleryFromDb() {
    if (msgState.galleryLoading) return;

    if (Array.isArray(window.DPPhoneGalleryDbCache)) {
      msgState.galleryItems = window.DPPhoneGalleryDbCache;
    }
    if (typeof window.nui !== "function") {
      msgState.notice = "No se puede cargar la galería fuera del teléfono del juego.";
      renderMessagesApp();
      return;
    }

    msgState.galleryLoading = true;
    renderMessagesApp();
    try {
      const rows = await window.nui("getGalleryPhotos", { imei: window.PhoneData?.imei });
      if (!Array.isArray(rows)) {
        throw new Error("El servidor devolvió una respuesta de galería no válida.");
      }
      msgState.galleryItems = rows;
    } catch (error) {
      console.error("[Mensajes] No se pudo cargar la galería.", error);
      msgState.notice = error.message || "No se pudo cargar la galería.";
    } finally {
      msgState.galleryLoading = false;
      renderMessagesApp();
    }
  }

  function renderSubPicker() {
    if (!msgState.subPicker) return "";

    if (msgState.subPicker === "emoji") {
      const recentEmojis = loadRecentEmojis();
      const renderItemGroup = (groups, attribute) =>
        groups
          .map(
            (group) => `
              <section class="m2-picker-group">
                <h3>${esc(group.label)}</h3>
                <div class="m2-picker-grid">
                  ${group.items
                    .map(
                      (item) => `
                        <button type="button" class="m2-picker-item" ${attribute}="${esc(item)}" title="${esc(item)}">
                          ${esc(item)}
                        </button>
                      `,
                    )
                    .join("")}
                </div>
              </section>
            `,
          )
          .join("");

      return `
        <div class="m2-sub-sheet m2-emoji-sheet" data-m2-emoji-picker>
          <div class="m2-picker-tabs" role="tablist" aria-label="Tipo de contenido">
            <button
              type="button"
              class="m2-picker-tab ${msgState.emojiTab === "emoji" ? "active" : ""}"
              role="tab"
              aria-selected="${msgState.emojiTab === "emoji"}"
              data-m2-picker-tab="emoji">${icon("mood-smile", "ui-icon")}<span>Emojis</span></button>
            <button
              type="button"
              class="m2-picker-tab ${msgState.emojiTab === "ascii" ? "active" : ""}"
              role="tab"
              aria-selected="${msgState.emojiTab === "ascii"}"
              data-m2-picker-tab="ascii">${icon("hash", "ui-icon")}<span>ASCII</span></button>
            <button
              type="button"
              class="m2-picker-tab ${msgState.emojiTab === "symbols" ? "active" : ""}"
              role="tab"
              aria-selected="${msgState.emojiTab === "symbols"}"
              data-m2-picker-tab="symbols">${icon("sparkles", "ui-icon")}<span>Símbolos</span></button>
          </div>
          <div class="m2-picker-panel m2-emoji-panel" role="tabpanel" data-m2-picker-panel="emoji" ${msgState.emojiTab === "emoji" ? "" : "hidden"}>
            <emoji-picker
              class="dark m2-native-emoji-picker"
              data-source="apps/mensajes/vendor/emoji-picker-element/emoji-data-es.json"
              locale="es"
              aria-label="Selector de emojis"></emoji-picker>
            <div
              class="m2-emoji-recents"
              data-m2-recent-list
              role="group"
              aria-label="Emojis recientes"
              ${recentEmojis.length ? "" : "hidden"}>${renderRecentEmojiButtons(recentEmojis)}</div>
          </div>
          <div class="m2-picker-panel m2-picker-content" role="tabpanel" data-m2-picker-panel="ascii" ${msgState.emojiTab === "ascii" ? "" : "hidden"}>
            ${renderItemGroup(EMOTICON_GROUPS, "data-m2-picker-insert")}
          </div>
          <div class="m2-picker-panel m2-picker-content" role="tabpanel" data-m2-picker-panel="symbols" ${msgState.emojiTab === "symbols" ? "" : "hidden"}>
            ${renderItemGroup(SYMBOL_GROUPS, "data-m2-picker-insert")}
          </div>
        </div>
      `;
    }

    if (msgState.subPicker === "bank") {
      const activeChat = CHATS.find((c) => c.id === msgState.activeChatId);
      const peerName = activeChat?.name || "Contacto";
      const peerNumber = activeChat?.number || "";
      const used24h = getUsed24hMoney();
      const remaining24h = getRemaining24hMoney();
      const resetInText = getNextResetCountdownText();
      const usedPct = Math.min(
        100,
        Math.max(0, Math.round((used24h / DAILY_MONEY_LIMIT) * 100)),
      );

      const presetsHtml = QUICK_MONEY_PRESETS.map(
        (amt) => `
          <button
            type="button"
            class="m2-money-preset-btn"
            data-m2-money-preset="${amt}"
          >${formatMoneyUsd(amt)}</button>
        `,
      ).join("");

      return `
        <div class="m2-money-sheet" role="dialog" aria-label="Solicitar o enviar dinero">
          <div class="m2-money-sheet-head">
            <div class="m2-money-head-left">
              <span>DINERO · ${esc(peerName)}</span>
              <small class="m2-money-peer-sub">${esc(peerNumber)} · MÁX. ${formatMoneyUsd(MAX_MONEY_PER_TX)}/OP</small>
            </div>
            <div class="m2-money-head-right">
              <span class="m2-money-quota-pill">
                CUPO 24H: ${formatMoneyUsd(used24h)} / ${formatMoneyUsd(DAILY_MONEY_LIMIT)} (RESTAN ${formatMoneyUsd(remaining24h)} · ${esc(resetInText)})
              </span>
              <button type="button" class="m2-icon-sq" id="m2-close-money-picker" title="Cerrar">
                ${icon("x", "ui-icon")}
              </button>
            </div>
          </div>

          <div class="m2-money-quota-bar-wrap">
            <div class="m2-money-quota-track">
              <div class="m2-money-quota-fill" style="width:${usedPct}%"></div>
            </div>
            <div class="m2-money-quota-legend">
              <span>Consumido 24h: ${usedPct}%</span>
              <span>Reinicio en ventana móvil de 24h reales</span>
            </div>
          </div>

          <div class="m2-money-two-cols">
            <div class="m2-money-col is-request">
              <div class="m2-money-col-title">
                ${icon("coins", "ui-icon")}
                <strong>SOLICITAR DINERO</strong>
              </div>
              <p class="m2-money-col-hint">Pide un importe a ${esc(peerName)} (máximo ${formatMoneyUsd(MAX_MONEY_PER_TX)}).</p>
              <div class="m2-money-input-row">
                <span class="m2-money-prefix">$</span>
                <input
                  type="number"
                  id="m2-money-req-inp"
                  class="m2-money-input"
                  min="1"
                  max="${MAX_MONEY_PER_TX}"
                  value="${esc(msgState.requestAmountInput)}"
                  placeholder="Cantidad (máx. 2500)"
                  autocomplete="off"
                />
                <button type="button" class="m2-money-submit-btn" id="m2-money-req-submit">
                  Solicitar
                </button>
              </div>
              <div class="m2-money-presets" data-m2-money-target="request">
                ${presetsHtml}
              </div>
              <div class="m2-money-col-foot">
                <span>Disponible hoy: ${formatMoneyUsd(remaining24h)}</span>
                <span>Tope: ${formatMoneyUsd(MAX_MONEY_PER_TX)}</span>
              </div>
            </div>

            <div class="m2-money-col is-send">
              <div class="m2-money-col-title">
                ${icon("send", "ui-icon")}
                <strong>ENVIAR DINERO</strong>
              </div>
              <p class="m2-money-col-hint">Manda un importe directo a ${esc(peerName)} (máximo ${formatMoneyUsd(MAX_MONEY_PER_TX)}).</p>
              <div class="m2-money-input-row">
                <span class="m2-money-prefix">$</span>
                <input
                  type="number"
                  id="m2-money-send-inp"
                  class="m2-money-input"
                  min="1"
                  max="${MAX_MONEY_PER_TX}"
                  value="${esc(msgState.sendAmountInput)}"
                  placeholder="Cantidad (máx. 2500)"
                  autocomplete="off"
                />
                <button type="button" class="m2-money-submit-btn is-primary" id="m2-money-send-submit">
                  Enviar
                </button>
              </div>
              <div class="m2-money-presets" data-m2-money-target="send">
                ${presetsHtml}
              </div>
              <div class="m2-money-col-foot">
                <span>Disponible hoy: ${formatMoneyUsd(remaining24h)}</span>
                <span>Tope: ${formatMoneyUsd(MAX_MONEY_PER_TX)}</span>
              </div>
            </div>
          </div>

          <div class="m2-money-sheet-footer">
            <span>SOLO CHATS 1 A 1 · LÍMITE DIARIO DE ${formatMoneyUsd(DAILY_MONEY_LIMIT)} CADA 24H REALES</span>
            <span>VISTA PREVIA DE CHAT (SIN BANCO REAL AÚN)</span>
          </div>
        </div>
      `;
    }

    if (msgState.subPicker === "account") {
      return `
        <div class="m2-sub-sheet">
          <div class="m2-sub-stack">
            ${BANK_ACCOUNTS_DEMO.map(
              (acc) => `
              <button type="button" class="m2-sub-row-btn" data-m2-insert-text="Cuenta (${acc.alias}): ${acc.iban}">
                <strong>${esc(acc.alias)}</strong>
                <span>${esc(acc.iban)}</span>
              </button>
            `,
            ).join("")}
          </div>
        </div>
      `;
    }

    if (msgState.subPicker === "docs") {
      return `
        <div class="m2-sub-sheet">
          <div class="m2-sub-stack">
            ${MY_DOCS_DEMO.map(
              (d) => `
              <button type="button" class="m2-sub-row-btn" data-m2-insert-text="[${d.type}] ${d.title}">
                <strong>${esc(d.type)}</strong>
                <span>${esc(d.title)}</span>
              </button>
            `,
            ).join("")}
          </div>
        </div>
      `;
    }

    return "";
  }

  function renderOwnMessageContextMenu(chat) {
    if (!msgState.msgContext) return "";
    const targetMsg = chat.messages.find(
      (x) => String(x.id) === String(msgState.msgContext.msgId) && x.mine,
    );
    if (!targetMsg) return "";

    const actions = [
      { id: "reply", label: "Responder", icon: "corner-down-right" },
      { id: "copy", label: "Copiar", icon: "copy" },
    ];

    return `
      <div class="m2-wa-menu" style="--menu-left:${Math.max(10, msgState.msgContext.x)}px;--menu-top:${Math.max(54, msgState.msgContext.y)}px" role="menu">
        ${actions
          .map(
            (a) => `
          <button type="button" class="m2-wa-item ${a.danger ? "is-danger" : ""}" data-wa-act="${esc(a.id)}" data-wa-msg="${esc(targetMsg.id)}">
            ${icon(a.icon, "ui-icon")}
            <span>${esc(a.label)}</span>
          </button>
        `,
          )
          .join("")}
      </div>
    `;
  }

  function renderLeftProfileDock() {
    const initial = esc((myProfile.name[0] || "M").toUpperCase());
    return `
      <div class="m2-my-profile-dock">
        <div class="m2-my-profile-summary">
          <div class="m2-avatar">
            ${
              myProfile.avatarUrl
                ? `<img src="${esc(myProfile.avatarUrl)}" alt="Avatar" />`
                : initial
            }
          </div>
          <div class="m2-my-profile-meta">
            <strong>${esc(myProfile.name)}</strong>
            <small>${esc(myProfile.number)}</small>
          </div>
          <button
            type="button"
            class="m2-icon-sq m2-profile-edit-btn"
            id="m2-toggle-my-profile"
            title="Editar mi perfil"
            aria-label="Editar mi perfil"
          >
            ${icon(msgState.editingProfile ? "x" : "edit", "ui-icon")}
          </button>
        </div>
        ${
          msgState.editingProfile
            ? `
          <div class="m2-my-profile-form">
            <input id="m2-my-name-inp" type="text" maxlength="50" value="${esc(myProfile.name)}" placeholder="Nombre visible" aria-label="Nombre visible" />
            <input id="m2-my-num-inp" type="text" value="${esc(myProfile.number)}" readonly aria-label="Número de la SIM activa" />
            <input id="m2-my-av-inp" type="url" maxlength="255" value="${esc(myProfile.avatarUrl)}" placeholder="URL del avatar (opcional)" aria-label="URL del avatar" />
            <div class="m2-my-profile-actions">
              <button type="button" class="m2-btn-chip light" id="m2-cancel-my-profile">Cancelar</button>
              <button type="button" class="m2-btn-chip" id="m2-save-my-profile">Guardar</button>
            </div>
          </div>
        `
            : ""
        }
      </div>
    `;
  }

  function positionThreadScroll(forceBottom = false) {
    const applyPosition = () => {
      const box = document.getElementById("m2-messages-scroll");
      if (!box) return;

      const activeChat = getActiveChat();
      const unreadIdx = Number(activeChat?.pendingUnreadScrollIdx ?? -1);

      if (
        !forceBottom &&
        activeChat &&
        unreadIdx >= 0 &&
        unreadIdx < activeChat.messages.length
      ) {
        const anchorMsg =
          unreadIdx > 0 ? activeChat.messages[unreadIdx - 1] : activeChat.messages[unreadIdx];
        if (anchorMsg) {
          const targetEl = box.querySelector(
            `[data-msg-id="${CSS.escape(String(anchorMsg.id))}"]`,
          );
          const targetRow = targetEl?.closest(".m2-group-msg-row") || targetEl;
          if (targetRow) {
            const boxRect = box.getBoundingClientRect();
            const rowRect = targetRow.getBoundingClientRect();
            const desiredTop = box.scrollTop + (rowRect.top - boxRect.top) - 12;
            box.scrollTop = Math.max(0, desiredTop);
            return;
          }
        }
      }

      box.scrollTop = box.scrollHeight;
    };

    requestAnimationFrame(() => {
      applyPosition();
      setTimeout(applyPosition, 40);
    });
  }

  function scrollMessagesToBottom() {
    positionThreadScroll(false);
  }

  let voiceMediaRecorder = null;
  let voiceAudioCtx = null;
  let voiceAnalyser = null;
  let voiceMicStream = null;
  let voiceTimerInterval = null;
  let voiceWaveInterval = null;
  let voiceChunks = [];
  let voiceUploadQueue = Promise.resolve();
  let queuedVoiceUploads = 0;
  let voiceFinalizing = false;

  function formatVoiceClock(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const mins = String(Math.floor(s / 60)).padStart(2, "0");
    const secs = String(s % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function updateVoiceVisualsDom() {
    const sec = document.getElementById("m2-messages-scroll")?.closest("#messages-app");
    if (!sec) return;
    const timerEl = sec.querySelector("#m2-voice-timer");
    if (timerEl) timerEl.textContent = formatVoiceClock(msgState.voiceSeconds);

    const barsEl = sec.querySelector("#m2-voice-bars");
    if (barsEl) {
      const bars = Array.isArray(msgState.voiceBars) ? msgState.voiceBars : [];
      barsEl.innerHTML = bars
        .map((amp) => {
          const pct = amp > 0 ? Math.max(20, Math.min(100, Math.round(amp * 100))) : 8;
          const activeCls = amp > 0 ? "is-voice" : "is-quiet";
          return `<span class="m2-voice-bar ${activeCls}" style="height:${pct}%"></span>`;
        })
        .join("");
    }
  }

  function stopVoiceLoopsAndStreams() {
    if (voiceTimerInterval) {
      clearInterval(voiceTimerInterval);
      voiceTimerInterval = null;
    }
    if (voiceWaveInterval) {
      clearInterval(voiceWaveInterval);
      voiceWaveInterval = null;
    }
    if (voiceMediaRecorder && voiceMediaRecorder.state !== "inactive") {
      try {
        voiceMediaRecorder.stop();
      } catch (_) {}
    }
    voiceMediaRecorder = null;

    if (voiceMicStream) {
      voiceMicStream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (_) {}
      });
      voiceMicStream = null;
    }
    if (voiceAudioCtx) {
      try {
        voiceAudioCtx.close();
      } catch (_) {}
      voiceAudioCtx = null;
    }
    voiceAnalyser = null;
    voiceChunks = [];
  }

  function startVoiceLoops() {
    if (voiceTimerInterval) clearInterval(voiceTimerInterval);
    if (voiceWaveInterval) clearInterval(voiceWaveInterval);

    voiceTimerInterval = setInterval(() => {
      if (!msgState.voiceRecording || msgState.voicePaused) return;
      msgState.voiceSeconds += 1;
      const timerEl = document.querySelector("#m2-voice-timer");
      if (timerEl) timerEl.textContent = formatVoiceClock(msgState.voiceSeconds);
    }, 1000);

    const freqData = voiceAnalyser ? new Uint8Array(voiceAnalyser.frequencyBinCount) : null;

    voiceWaveInterval = setInterval(() => {
      if (!msgState.voiceRecording || msgState.voicePaused) return;

      let voiceLevel = 0;
      if (voiceAnalyser && freqData) {
        voiceAnalyser.getByteFrequencyData(freqData);
        let sum = 0;
        const startBin = 3;
        const endBin = Math.max(startBin + 1, Math.min(freqData.length, 48));
        for (let i = startBin; i < endBin; i++) {
          sum += freqData[i];
        }
        const avg = sum / (endBin - startBin);
        if (avg > 22) {
          voiceLevel = Math.min(1, Math.max(0.22, (avg - 22) / 72));
        }
      } else {
        const r = Math.random();
        if (r > 0.35) {
          voiceLevel = 0.25 + Math.random() * 0.75;
        }
      }

      const waveEl = document.querySelector("#m2-voice-bars");
      const maxSlots = waveEl ? Math.max(12, Math.floor((waveEl.clientWidth || 180) / 6)) : 28;
      const nextBars = Array.isArray(msgState.voiceBars) ? msgState.voiceBars.slice() : [];
      nextBars.push(voiceLevel > 0 ? voiceLevel : 0);
      msgState.voiceBars = nextBars.slice(-maxSlots);
      updateVoiceVisualsDom();
    }, 90);
  }

  async function startVoiceRecording() {
    if (voiceFinalizing) return;
    stopVoiceLoopsAndStreams();
    msgState.voiceRecording = true;
    msgState.voicePaused = false;
    msgState.voiceSeconds = 0;
    msgState.voiceBars = [];
    msgState.plusMenuOpen = false;
    msgState.subPicker = null;
    msgState.msgContext = null;

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        voiceMicStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          voiceAudioCtx = new AudioCtx();
          const srcNode = voiceAudioCtx.createMediaStreamSource(voiceMicStream);
          voiceAnalyser = voiceAudioCtx.createAnalyser();
          voiceAnalyser.fftSize = 256;
          srcNode.connect(voiceAnalyser);
        }
        if (typeof MediaRecorder !== "undefined") {
          voiceMediaRecorder = new MediaRecorder(voiceMicStream);
          voiceChunks = [];
          voiceMediaRecorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) voiceChunks.push(ev.data);
          };
          voiceMediaRecorder.start(150);
        }
      }
    } catch (_) {}

    renderMessagesApp();
    startVoiceLoops();
  }

  function togglePauseVoiceRecording() {
    if (!msgState.voiceRecording) return;
    msgState.voicePaused = !msgState.voicePaused;
    if (
      msgState.voicePaused &&
      voiceMediaRecorder &&
      voiceMediaRecorder.state === "recording"
    ) {
      try {
        voiceMediaRecorder.pause();
      } catch (_) {}
    } else if (
      !msgState.voicePaused &&
      voiceMediaRecorder &&
      voiceMediaRecorder.state === "paused"
    ) {
      try {
        voiceMediaRecorder.resume();
      } catch (_) {}
    }
    renderMessagesApp();
    updateVoiceVisualsDom();
  }
  function sendVoiceRecording() {
    if (!msgState.voiceRecording || voiceFinalizing) return false;
    voiceFinalizing = true;
    const activeChat = CHATS.find((c) => c.id === msgState.activeChatId);
    const durationSec = Math.max(1, Number(msgState.voiceSeconds) || 1);

    const resetVoiceRecording = () => {
      stopVoiceLoopsAndStreams();
      voiceFinalizing = false;
      msgState.voiceRecording = false;
      msgState.voicePaused = false;
      msgState.voiceSeconds = 0;
      msgState.voiceBars = [];
    };

    const finalizeMessage = (audioUrl) => {
      if (!activeChat || !audioUrl) {
        msgState.notice = "No se pudo obtener el audio para enviarlo.";
        renderMessagesApp();
        return;
      }
      return sendChatMessage(activeChat, "", audioUrl, false, "audio", durationSec);
    };

    const uploadBlob = async (blob, mimeType) => {
      if (!blob) {
        throw new Error("No se generó el archivo de audio.");
      }

      if (typeof window.nui !== "function") {
        throw new Error("Las notas de voz solo se pueden enviar desde el teléfono del juego.");
      }

      const uploadUrlRes = await window.nui("getVoiceUploadUrl", {});
      if (uploadUrlRes === true) {
        throw new Error("El audio de prueba no se puede guardar en la base de datos.");
      }
      if (!uploadUrlRes?.success || !uploadUrlRes.url) {
        throw new Error(uploadUrlRes?.error || "No se pudo obtener la URL de subida.");
      }

      const normalizedMimeType = String(mimeType || blob.type || "audio/webm")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const extensionsByMime = {
        "audio/webm": "weba",
        "audio/ogg": "ogg",
        "audio/mp4": "m4a",
        "audio/mpeg": "mp3",
        "audio/wav": "wav",
        "audio/x-wav": "wav",
        "audio/aac": "aac",
        "audio/flac": "flac",
        "audio/3gpp": "3gp",
      };
      const extension = extensionsByMime[normalizedMimeType];
      if (!extension) {
        throw new Error(`Formato de audio no compatible: ${normalizedMimeType}.`);
      }

      const filename = `voice_${Date.now()}.${extension}`;
      const formData = new FormData();
      formData.append("file", blob, filename);
      formData.append("filename", filename);

      const response = await fetch(uploadUrlRes.url, {
        method: "POST",
        body: formData,
      });
      const responseText = await response.text();
      let uploadResult;
      try {
        uploadResult = responseText ? JSON.parse(responseText) : null;
      } catch {
        throw new Error(
          `Fivemanage devolvió una respuesta no válida (HTTP ${response.status}).`,
        );
      }
      if (!response.ok) {
        throw new Error(
          `Fivemanage respondió HTTP ${response.status}: ${responseText.slice(0, 300)}`,
        );
      }

      const uploadedUrl = uploadResult?.data?.url || uploadResult?.url;
      if (typeof uploadedUrl !== "string" || !uploadedUrl) {
        throw new Error("Fivemanage no devolvió la URL del audio.");
      }

      const validatedUrl = await window.nui("validateVoiceUploadUrl", { url: uploadedUrl });
      if (!validatedUrl?.success || !validatedUrl.url) {
        throw new Error(validatedUrl?.error || "El servidor rechazó la URL devuelta.");
      }
      await finalizeMessage(validatedUrl.url);
    };

    const enqueueBlob = (blob, mimeType) => {
      resetVoiceRecording();
      if (!blob) {
        msgState.notice = "No se generó el archivo de audio.";
        renderMessagesApp();
        return;
      }

      queuedVoiceUploads += 1;
      msgState.notice =
        queuedVoiceUploads > 1
          ? `Nota de voz añadida a la cola; ${queuedVoiceUploads - 1} por delante.`
          : "Subiendo nota de voz...";
      renderMessagesApp();

      const uploadTask = voiceUploadQueue.then(async () => {
        try {
          await uploadBlob(blob, mimeType);
        } catch (error) {
          console.error("[Mensajes] No se pudo subir la nota de voz:", error);
          msgState.notice = `No se pudo subir la nota de voz: ${error.message || error}`;
        } finally {
          queuedVoiceUploads -= 1;
          if (queuedVoiceUploads > 0) {
            msgState.notice = `Subiendo nota de voz; ${queuedVoiceUploads - 1} en cola.`;
          } else if (
            msgState.notice.startsWith("Subiendo nota de voz") ||
            msgState.notice.startsWith("Nota de voz añadida a la cola")
          ) {
            msgState.notice = "";
          }
          renderMessagesApp();
        }
      });
      voiceUploadQueue = uploadTask.catch((error) => {
        console.error("[Mensajes] Error interno en la cola de notas de voz:", error);
      });
    };

    if (voiceMediaRecorder && voiceMediaRecorder.state !== "inactive") {
      const mimeType = voiceMediaRecorder.mimeType || "audio/webm";
      const recorder = voiceMediaRecorder;
      recorder.onstop = () => {
        const blob = voiceChunks.length
          ? new Blob(voiceChunks.slice(), { type: mimeType })
          : null;
        enqueueBlob(blob, mimeType);
      };
      try {
        recorder.stop();
        return true;
      } catch (error) {
        recorder.onstop = null;
        console.warn(
          "[Mensajes] No se pudo detener MediaRecorder; se usarán los fragmentos disponibles.",
          error,
        );
        const blob = voiceChunks.length
          ? new Blob(voiceChunks.slice(), { type: mimeType })
          : null;
        enqueueBlob(blob, mimeType);
        return true;
      }
    }

    const mimeType = voiceMediaRecorder?.mimeType || "audio/webm";
    const fallbackBlob = voiceChunks.length
      ? new Blob(voiceChunks.slice(), { type: mimeType })
      : null;
    enqueueBlob(fallbackBlob, mimeType);
    return true;
  }

  function cancelVoiceRecording() {
    if (voiceMediaRecorder) voiceMediaRecorder.onstop = null;
    voiceFinalizing = false;
    stopVoiceLoopsAndStreams();
    msgState.voiceRecording = false;
    msgState.voicePaused = false;
    msgState.voiceSeconds = 0;
    msgState.voiceBars = [];
    renderMessagesApp();
  }

  function renderMessagesApp() {
    const sec = document.getElementById("messages-app");
    if (!sec) return;

    const shouldResetList = Boolean(msgState.resetListScroll);
    const domScrollTop = sec.querySelector(".m2-conv-stack")?.scrollTop;
    if (!shouldResetList && typeof domScrollTop === "number") {
      msgState.listScrollTop = domScrollTop;
    }
    if (shouldResetList) {
      msgState.listScrollTop = 0;
      msgState.resetListScroll = false;
    }
    const prevListScrollTop = msgState.listScrollTop;
    const q = msgState.search.trim().toLowerCase();
    const sortedChats = sortChatsWhatsAppStyle(CHATS.slice()).filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.number.toLowerCase().includes(q),
    );

    const activeChat = CHATS.find((c) => c.id === msgState.activeChatId) || EMPTY_CHAT;
    const renderLoadingState = (title, description) => `
      <div class="m2-loading-state" role="status" aria-live="polite">
        <div class="m2-loading-bar" role="progressbar" aria-label="Progreso de carga" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${msgState.loadingProgress}">
          <span style="width: ${msgState.loadingProgress}%"></span>
        </div>
        <strong>${esc(title)}</strong>
        <small>${esc(description)} · <span class="m2-loading-percent">${msgState.loadingProgress}%</span></small>
      </div>
    `;
    const emptyChatList = msgState.loading
      ? `<div class="m2-empty-state is-compact"><div class="m2-empty-state-icon">${icon("message-circle", "ui-icon")}</div><strong>Cargando conversaciones</strong></div>`
      : !msgState.conversationsReady
        ? ""
        : CHATS.length && q
          ? `
          <div class="m2-empty-state is-compact">
            <div class="m2-empty-state-icon">${icon("search", "ui-icon")}</div>
            <strong>No encontramos ese chat</strong>
            <p>Prueba con otro nombre o número.</p>
            <button type="button" class="m2-btn-chip light" data-m2-clear-search="1">Limpiar búsqueda</button>
          </div>
        `
          : `
          <div class="m2-empty-state">
            <div class="m2-empty-state-icon">${icon("message-circle", "ui-icon")}</div>
            <strong>Tu bandeja está vacía</strong>
            <p>Cuando empieces una conversación, tus mensajes aparecerán aquí.</p>
            <button type="button" class="m2-empty-state-action" data-m2-new-chat="1">
              ${icon("plus", "ui-icon")}<span>Crear conversación</span>
            </button>
          </div>
        `;

    sec.innerHTML = `
      <header class="m2-header">
        <div class="m2-brand">
          <div class="m2-brand-icon">${icon("message-circle", "ui-icon")}</div>
          <div>
            <span class="m2-kicker">IFRUIT OS · MENSAJERÍA</span>
            <div class="m2-title-line">
              <h2>Mensajes</h2>
            </div>
          </div>
        </div>
      </header>

      ${
        msgState.notice
          ? `
        <div class="m2-notice">
          <span>${esc(msgState.notice)}</span>
          <button type="button" id="m2-clear-notice">Ocultar</button>
        </div>
      `
          : ""
      }

      <div class="m2-workspace">
        <aside class="m2-list-col">
          <div class="m2-left-top-row">
            <div class="m2-search">
              ${icon("search", "ui-icon")}
              <input type="text" id="m2-search-inp" value="${esc(msgState.search)}" placeholder="Buscar chat o número..." autocomplete="off" />
            </div>
            <button type="button" class="m2-btn-chip light" data-m2-new-chat="1" title="Nuevo mensaje">
              ${icon("plus", "ui-icon")}<span>Nuevo</span>
            </button>
          </div>

          <div class="m2-conv-stack">
            ${
              sortedChats.length
                ? sortedChats
                    .map(
                      (c) => `
                  <div class="m2-conv-card ${c.id === activeChat.id ? "is-active" : ""}" data-m2-pick="${esc(c.id)}">
                    ${renderChatListAvatar(c)}
                    <div class="m2-conv-text">
                      <strong>${esc(c.name)}</strong>
                      <div class="m2-conv-subline">
                        <span class="m2-conv-last">${esc(c.preview)}</span>
                        <span class="m2-conv-sep">|</span>
                        <time class="m2-conv-when">${esc(c.time)}</time>
                      </div>
                    </div>
                    ${c.unread ? `<span class="m2-unread-count">${esc(c.unread)}</span>` : ""}
                    <div class="m2-conv-row-actions">
                      ${
                        c.isGroup
                          ? `<button type="button" class="m2-icon-sq" disabled aria-label="Llamada grupal no disponible" title="Llamada grupal no disponible">
                              ${icon("phone", "ui-icon")}
                            </button>
                            <button type="button" class="m2-icon-sq" disabled aria-label="Videollamada grupal no disponible" title="Videollamada grupal no disponible">
                              ${icon("camera", "ui-icon")}
                            </button>`
                          : `<button type="button" class="m2-icon-sq" data-link-call-num="${esc(c.number)}" data-link-call-name="${esc(c.name)}" title="Llamar a ${esc(c.name)}">
                              ${icon("phone", "ui-icon")}
                            </button>
                            <button type="button" class="m2-icon-sq" data-link-call-num="${esc(c.number)}" data-link-call-name="${esc(c.name)}" data-link-video="1" title="Videollamada a ${esc(c.name)}">
                              ${icon("camera", "ui-icon")}
                            </button>`
                      }
                    </div>
                  </div>
                  `,
                    )
                    .join("")
                : emptyChatList
            }
          </div>

          ${renderLeftProfileDock()}
        </aside>

        <section class="m2-thread-col${activeChat.number ? "" : " is-empty"}">
          ${
            activeChat.number
              ? `<div class="m2-peer-bar">
            <div class="m2-peer-left-group">
              <div class="m2-avatar">
                ${
                  activeChat.avatarUrl
                    ? `<img src="${esc(activeChat.avatarUrl)}" alt="${esc(activeChat.name)}" onerror="this.parentElement.textContent='${esc((activeChat.name[0] || "#").toUpperCase())}'" />`
                    : esc((activeChat.name[0] || "#").toUpperCase())
                }
              </div>
              <div class="m2-peer-names">
                <strong>${esc(activeChat.name)}</strong>
                <small>${activeChat.isGroup ? `${activeChat.members.length} integrantes` : esc(activeChat.number)}</small>
              </div>
            </div>
            ${
              activeChat.isGroup
                ? ""
                : `<button type="button" class="m2-btn-chip m2-peer-edit-right" data-link-contact-num="${esc(activeChat.number)}" data-link-contact-name="${esc(activeChat.name)}" title="Editar perfil">
                    ${icon("edit", "ui-icon")}<span>Editar</span>
                  </button>`
            }
          </div>`
              : ""
          }

          ${
            activeChat.number
              ? `<div class="m2-messages-scroll ${activeChat.messages.length ? "" : "is-empty"}" id="m2-messages-scroll">
            ${
              msgState.loading
                ? renderLoadingState(
                    "CARGANDO MENSAJES",
                    "Sincronizando el historial de esta conversación…",
                  )
                : activeChat.messages.length
                  ? (() => {
                      let lastDayLabel = "";
                      let prevMsg = null;
                      return activeChat.messages
                        .map((msg) => {
                          const dayLabel = formatMessageDayLabel(msg);
                          const sepHtml =
                            dayLabel !== lastDayLabel
                              ? `<div class="m2-date-chip"><span>${esc(dayLabel)}</span></div>`
                              : "";
                          const isContinued = activeChat.isGroup
                            ? isGroupBurstContinuation(prevMsg, msg, dayLabel)
                            : false;
                          const isDirectContinued =
                            !activeChat.isGroup || msg.mine
                              ? isDirectBurstContinuation(prevMsg, msg, dayLabel)
                              : false;
                          lastDayLabel = dayLabel;
                          prevMsg = msg;
                          return (
                            sepHtml +
                            renderBubble(msg, activeChat, isContinued, isDirectContinued)
                          );
                        })
                        .join("");
                    })()
                  : activeChat.historyLoaded || activeChat.pending
                    ? `
              <div class="m2-empty-messages">
                <div class="m2-empty-state-icon">${icon("message-circle", "ui-icon")}</div>
                <strong>Aún no hay mensajes</strong>
                <p>Envía el primer mensaje para iniciar la conversación.</p>
              </div>
            `
                    : ""
            }
          </div>`
              : `
            <div class="m2-thread-empty">
              ${
                msgState.loading
                  ? renderLoadingState(
                      "CARGANDO DATOS",
                      "Obteniendo conversaciones y mensajes…",
                    )
                  : `
                    <div class="m2-empty-state-icon">${icon("message-circle", "ui-icon")}</div>
                    <span class="m2-empty-eyebrow">TU ESPACIO DE CONVERSACIONES</span>
                    <strong>Un mensaje puede ser el comienzo</strong>
                    <p>Elige una conversación de la lista o escribe a alguien nuevo.</p>
                    <button type="button" class="m2-empty-state-action" data-m2-new-chat="1">
                      ${icon("plus", "ui-icon")}<span>Nuevo mensaje</span>
                    </button>
                  `
              }
            </div>
          `
          }

          ${renderOwnMessageContextMenu(activeChat)}
          ${renderPlusContextMenu()}
          ${renderMediaPicker()}
          ${renderSubPicker()}

          ${
            msgState.replyTo
              ? `
            <div class="m2-reply-card">
              <div class="m2-reply-accent"></div>
              <div class="m2-reply-content">
                <span class="m2-reply-label">Respondiendo a ${esc(msgState.replyTo.sender)}</span>
                <p class="m2-reply-snippet">${esc(msgState.replyTo.text)}</p>
              </div>
              <button type="button" class="m2-reply-close" id="m2-cancel-reply" title="Cancelar respuesta">
                ${icon("x", "ui-icon")}
              </button>
            </div>
          `
              : ""
          }

          ${
            msgState.editingMsgId
              ? `<div class="m2-reply-bar"><small>Editando mensaje propio · Pulsa Enviar para guardar</small></div>`
              : ""
          }

          ${
            activeChat.number
              ? `
          <div class="m2-single-bar">
            ${
              msgState.voiceRecording
                ? `
              <button
                type="button"
                class="m2-sq-btn ${msgState.voicePaused ? "active" : ""}"
                id="m2-voice-pause-btn"
                title="${msgState.voicePaused ? "Reanudar grabación" : "Pausar grabación"}"
              >
                ${icon(msgState.voicePaused ? "player-play" : "player-pause", "ui-icon")}
              </button>
              <button
                type="button"
                class="m2-sq-btn is-voice-trash"
                id="m2-voice-cancel-btn"
                title="Cancelar grabación"
              >
                ${icon("trash", "ui-icon")}
              </button>
              <div class="m2-voice-recorder ${msgState.voicePaused ? "is-paused" : ""}" role="status" aria-label="Grabando audio">
                <span class="m2-voice-timer" id="m2-voice-timer">${esc(formatVoiceClock(msgState.voiceSeconds))}</span>
                <div class="m2-voice-wave-slot">
                  <span class="m2-voice-center-line"></span>
                  <div class="m2-voice-bars" id="m2-voice-bars"></div>
                </div>
              </div>
            `
                : `
              <button type="button" class="m2-sq-btn ${msgState.plusMenuOpen ? "active" : ""}" id="m2-plus-btn" title="Más opciones">
                ${icon("plus", "ui-icon")}
              </button>
              <button type="button" class="m2-sq-btn ${msgState.subPicker === "emoji" ? "active" : ""}" id="m2-emoji-btn" title="Emojis">
                ${icon("mood-smile", "ui-icon")}
              </button>
              <input type="text" id="m2-draft-inp" class="m2-msg-input" value="${esc(msgState.draft)}" placeholder="Mensaje de texto..." autocomplete="off" />
            `
            }

            <button
              type="button"
              class="m2-sq-btn ${msgState.voiceRecording ? "active" : ""}"
              id="m2-mic-btn"
              title="Grabar audio"
            >
              ${icon("microphone", "ui-icon")}
            </button>
            <button type="button" class="m2-send-sq-btn" id="m2-send-btn" ${!activeChat.number || msgState.sending ? "disabled" : ""}>
              ${icon("send", "ui-icon")}<span>Enviar</span>
            </button>
          </div>
          `
              : ""
          }
        </section>
      </div>
      ${
        msgState.newChatOpen
          ? `
        <div class="m2-new-chat-backdrop">
          <form class="m2-new-chat-dialog" id="m2-new-chat-form">
            <h3>Nuevo mensaje</h3>
            <label for="m2-new-chat-number">Número de teléfono</label>
            <input id="m2-new-chat-number" type="tel" inputmode="numeric" maxlength="14" placeholder="XXX-XXXX-XXX" list="m2-contact-options" autocomplete="off" />
            ${
              databaseContacts.length
                ? ""
                : `<div class="m2-empty-contacts">${icon("address-book", "ui-icon")}<span><strong>Sin contactos guardados</strong><small>Escribe un número para empezar; podrás guardar el contacto después.</small></span></div>`
            }
            <datalist id="m2-contact-options">
              ${databaseContacts.map((contact) => `<option value="${esc(contact.number)}">${esc(contact.name)}</option>`).join("")}
            </datalist>
            <div class="m2-new-chat-actions">
              <button type="button" class="m2-btn-chip light" data-m2-cancel-new-chat="1">Cancelar</button>
              <button type="submit" class="m2-btn-chip">Abrir chat</button>
            </div>
          </form>
        </div>
      `
          : ""
      }
    `;

    const immediateList = sec.querySelector(".m2-conv-stack");
    if (immediateList && !shouldResetList) {
      immediateList.scrollTop = prevListScrollTop;
    }

    const emojiPicker = sec.querySelector("emoji-picker");
    if (emojiPicker) {
      if (window.DPPhoneEmojiPickerI18n) {
        emojiPicker.i18n = window.DPPhoneEmojiPickerI18n;
      }
      emojiPicker.addEventListener("emoji-click", (e) => {
        const emoji = e.detail?.unicode;
        if (typeof emoji === "string" && emoji) {
          updateRecentEmojiButtons(sec, rememberRecentEmoji(emoji));
          insertDraftText(emoji);
        }
      });
    }

    const shouldKeepFocus = Boolean(msgState.keepDraftFocus);
    msgState.keepDraftFocus = false;

    requestAnimationFrame(() => {
      const nextList = sec.querySelector(".m2-conv-stack");
      if (nextList && !msgState.resetListScroll) {
        nextList.scrollTop = msgState.listScrollTop;
      }
      if (shouldKeepFocus) {
        const draftEl = sec.querySelector("#m2-draft-inp");
        if (draftEl) {
          draftEl.focus();
          const end = draftEl.value.length;
          try {
            draftEl.setSelectionRange(end, end);
          } catch {}
        }
      }
    });

    scrollMessagesToBottom();
  }

  function submitMoneyOperation(mode, rawValue) {
    msgState.subPicker = null;
    msgState.notice = "Los pagos todavía no están conectados a la base de datos de mensajes.";
    renderMessagesApp();
  }

  let activeAudioCardEl = null;

  function parseDurToSeconds(label) {
    if (!label || typeof label !== "string") return 5;
    const parts = label.split(":");
    if (parts.length === 2) {
      const m = Number(parts[0]) || 0;
      const s = Number(parts[1]) || 0;
      return Math.max(1, m * 60 + s);
    }
    const n = Number(label);
    return Number.isFinite(n) && n > 0 ? n : 5;
  }

  function formatPlayerSec(secVal) {
    const clean = Math.max(0, Math.floor(Number(secVal) || 0));
    const m = Math.floor(clean / 60);
    const s = String(clean % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function syncAudioCardDom(cardEl) {
    if (!cardEl) return;
    const audioEl = cardEl.querySelector("audio.m2-audio-hidden-el");
    const playBtn = cardEl.querySelector('[data-m2-audio-toggle="1"]');
    const fillEl = cardEl.querySelector(".m2-audio-fill");
    const curEl = cardEl.querySelector(".m2-audio-cur");
    const totEl = cardEl.querySelector(".m2-audio-tot");
    const volSlider = cardEl.querySelector('[data-m2-audio-vol="1"]');
    const volPctEl = cardEl.querySelector(".m2-audio-vol-pct");
    const muteBtn = cardEl.querySelector('[data-m2-audio-mute="1"]');
    const waveBars = cardEl.querySelectorAll(".m2-audio-wave-bar");

    const hasRealAudio = Boolean(
      audioEl &&
      audioEl.getAttribute("src") &&
      Number.isFinite(audioEl.duration) &&
      audioEl.duration > 0,
    );

    const dur = hasRealAudio
      ? audioEl.duration
      : parseDurToSeconds(cardEl.dataset.m2AudioDur || "00:05");
    const cur = hasRealAudio ? audioEl.currentTime || 0 : 0;
    const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
    const isPlaying = Boolean(audioEl && audioEl.getAttribute("src") && !audioEl.paused);

    if (fillEl) fillEl.style.width = `${pct}%`;
    if (curEl) curEl.textContent = formatPlayerSec(cur);
    if (totEl && hasRealAudio) totEl.textContent = formatPlayerSec(dur);
    if (playBtn) {
      playBtn.innerHTML = icon(isPlaying ? "player-pause" : "player-play", "ui-icon");
      playBtn.classList.toggle("is-playing", isPlaying);
    }
    cardEl.classList.toggle("is-playing", isPlaying);

    if (waveBars.length) {
      const litCount = Math.round((pct / 100) * waveBars.length);
      waveBars.forEach((bar, i) => {
        bar.classList.toggle("is-played", i < litCount);
      });
    }

    if (audioEl && volSlider) {
      const effectiveVol = audioEl.muted ? 0 : Math.round((audioEl.volume ?? 0.85) * 100);
      volSlider.value = String(effectiveVol);
      if (volPctEl) volPctEl.textContent = `${effectiveVol}%`;
      if (muteBtn) {
        muteBtn.innerHTML = icon(effectiveVol === 0 ? "volume-off" : "volume", "ui-icon");
      }
    }
  }

  function bindAudioCardsInMessages(sec) {
    if (!sec || sec.dataset.audioBound) return;
    sec.dataset.audioBound = "1";

    const reportPlaybackFailure = (cardEl, playBtn, error, src) => {
      console.error("[Mensajes] No se pudo reproducir la nota de voz:", { error, src });
      cardEl.classList.add("is-audio-error");
      playBtn.title = "No se pudo reproducir el audio.";
      msgState.notice =
        "No se pudo reproducir la nota de voz; el archivo puede no estar disponible.";
      activeAudioCardEl = null;
      renderMessagesApp();
    };

    sec.addEventListener("input", (e) => {
      const volSlider = e.target.closest('[data-m2-audio-vol="1"]');
      if (!volSlider) return;
      const cardEl = volSlider.closest(".m2-audio-card");
      const audioEl = cardEl?.querySelector("audio.m2-audio-hidden-el");
      const pct = Math.min(100, Math.max(0, Number(volSlider.value) || 0));
      if (audioEl) {
        audioEl.volume = pct / 100;
        audioEl.muted = pct === 0;
      }
      syncAudioCardDom(cardEl);
    });

    sec.addEventListener("click", (e) => {
      const saveBtn = e.target.closest('[data-m2-audio-save="1"]');
      if (saveBtn) {
        msgState.notice = "Guardar audio en tu equipo estará disponible próximamente.";
        renderMessagesApp();
        return;
      }

      const muteBtn = e.target.closest('[data-m2-audio-mute="1"]');
      if (muteBtn) {
        const cardEl = muteBtn.closest(".m2-audio-card");
        const audioEl = cardEl?.querySelector("audio.m2-audio-hidden-el");
        const volSlider = cardEl?.querySelector('[data-m2-audio-vol="1"]');
        if (audioEl) {
          if (audioEl.muted || audioEl.volume === 0) {
            audioEl.muted = false;
            audioEl.volume = 0.85;
            if (volSlider) volSlider.value = "85";
          } else {
            audioEl.muted = true;
            if (volSlider) volSlider.value = "0";
          }
        }
        syncAudioCardDom(cardEl);
        return;
      }

      const seekEl = e.target.closest('[data-m2-audio-seek="1"]');
      if (seekEl) {
        const cardEl = seekEl.closest(".m2-audio-card");
        const audioEl = cardEl?.querySelector("audio.m2-audio-hidden-el");
        const rect = seekEl.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / (rect.width || 1)));
        if (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
          audioEl.currentTime = ratio * audioEl.duration;
        }
        syncAudioCardDom(cardEl);
        return;
      }

      const toggleBtn = e.target.closest('[data-m2-audio-toggle="1"]');
      if (toggleBtn) {
        const cardEl = toggleBtn.closest(".m2-audio-card");
        const audioEl = cardEl?.querySelector("audio.m2-audio-hidden-el");
        if (!cardEl || !audioEl) return;

        if (activeAudioCardEl && activeAudioCardEl !== cardEl) {
          const prevAudio = activeAudioCardEl.querySelector("audio.m2-audio-hidden-el");
          if (prevAudio && !prevAudio.paused) {
            try {
              prevAudio.pause();
            } catch (error) {
              console.error("[Mensajes] No se pudo pausar la nota de voz anterior:", error);
            }
          }
          syncAudioCardDom(activeAudioCardEl);
        }

        activeAudioCardEl = cardEl;
        const srcAttr = (audioEl.getAttribute("src") || "").trim();

        if (!srcAttr) {
          console.error("[Mensajes] No hay una URL de audio para reproducir.", {
            messageId: cardEl.dataset.m2AudioMsg,
          });
          msgState.notice = "Esta nota de voz no tiene un archivo de audio disponible.";
          activeAudioCardEl = null;
          renderMessagesApp();
          return;
        }

        if (!audioEl.paused) {
          audioEl.pause();
          syncAudioCardDom(cardEl);
          return;
        }

        try {
          const volSlider = cardEl.querySelector('[data-m2-audio-vol="1"]');
          const volPct = Math.min(100, Math.max(0, Number(volSlider?.value) || 85));
          audioEl.volume = volPct / 100;
          const playRes = audioEl.play();
          if (playRes && typeof playRes.catch === "function") {
            playRes.catch((error) =>
              reportPlaybackFailure(
                cardEl,
                toggleBtn,
                error,
                audioEl.currentSrc || audioEl.src,
              ),
            );
          }
        } catch (error) {
          reportPlaybackFailure(cardEl, toggleBtn, error, audioEl.currentSrc || audioEl.src);
        }
      }
    });

    sec.addEventListener(
      "timeupdate",
      (e) => {
        const audioEl = e.target.closest("audio.m2-audio-hidden-el");
        if (audioEl) syncAudioCardDom(audioEl.closest(".m2-audio-card"));
      },
      true,
    );

    sec.addEventListener(
      "ended",
      (e) => {
        const audioEl = e.target.closest("audio.m2-audio-hidden-el");
        if (audioEl) {
          syncAudioCardDom(audioEl.closest(".m2-audio-card"));
        }
      },
      true,
    );

    sec.addEventListener(
      "loadedmetadata",
      (e) => {
        const audioEl = e.target.closest("audio.m2-audio-hidden-el");
        if (audioEl) syncAudioCardDom(audioEl.closest(".m2-audio-card"));
      },
      true,
    );

    sec.addEventListener(
      "error",
      (e) => {
        const audioEl = e.target.closest("audio.m2-audio-hidden-el");
        if (!audioEl) return;
        const cardEl = audioEl.closest(".m2-audio-card");
        const playBtn = cardEl?.querySelector('[data-m2-audio-toggle="1"]');
        console.error("[Mensajes] No se pudo cargar la nota de voz:", {
          code: audioEl.error?.code,
          src: audioEl.currentSrc || audioEl.src,
        });
        cardEl?.classList.add("is-audio-error");
        if (playBtn) playBtn.title = "No se pudo cargar el audio.";
      },
      true,
    );

    sec.addEventListener(
      "canplay",
      (e) => {
        const audioEl = e.target.closest("audio.m2-audio-hidden-el");
        if (!audioEl) return;
        const cardEl = audioEl.closest(".m2-audio-card");
        const playBtn = cardEl?.querySelector('[data-m2-audio-toggle="1"]');
        cardEl?.classList.remove("is-audio-error");
        if (playBtn) playBtn.title = "Reproducir / Pausar";
      },
      true,
    );
  }

  function bindMessages() {
    const sec = document.getElementById("messages-app");
    if (!sec) return;
    bindAudioCardsInMessages(sec);
    if (sec.dataset.bound) return;
    sec.dataset.bound = "1";

    sec.addEventListener(
      "scroll",
      (e) => {
        const listEl = e.target.closest?.(".m2-conv-stack");
        if (listEl) {
          msgState.listScrollTop = listEl.scrollTop;
        }
      },
      true,
    );

    sec.addEventListener("contextmenu", (e) => {
      const bubble = e.target.closest('.m2-bubble[data-msg-mine="1"]');
      if (!bubble) return;
      e.preventDefault();
      const col = sec.querySelector(".m2-thread-col");
      const rect = col
        ? col.getBoundingClientRect()
        : { left: 0, top: 0, width: 400, height: 400 };
      const relX = Math.min(e.clientX - rect.left, Math.max(10, rect.width - 190));
      const relY = Math.min(e.clientY - rect.top, Math.max(54, rect.height - 290));
      msgState.msgContext = {
        msgId: bubble.dataset.msgId,
        x: relX,
        y: relY,
      };
      msgState.plusMenuOpen = false;
      msgState.subPicker = null;
      renderMessagesApp();
    });

    let dragBubble = null;
    let startX = 0;
    let deltaX = 0;

    sec.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button, input, textarea, select")) return;
      const b = e.target.closest(".m2-bubble");
      if (!b) return;
      dragBubble = b;
      startX = e.clientX;
      deltaX = 0;
      b.classList.add("is-swiping");
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
    });

    sec.addEventListener("pointermove", (e) => {
      if (!dragBubble) return;
      deltaX = e.clientX - startX;
      const clamped = Math.max(-75, Math.min(75, deltaX));
      dragBubble.style.transform = `translateX(${clamped}px)`;
    });

    const finishSwipe = (e) => {
      if (!dragBubble) return;
      const b = dragBubble;
      const dist = deltaX;
      dragBubble = null;
      deltaX = 0;
      b.classList.remove("is-swiping");
      b.style.transform = "";
      try {
        b.releasePointerCapture(e.pointerId);
      } catch {}

      if (Math.abs(dist) >= 18) {
        const activeChat = getActiveChat();
        const msgObj = activeChat?.messages.find((x) => String(x.id) === b.dataset.msgId);
        if (msgObj) {
          msgState.replyTo = {
            sender: msgObj.sender || (msgObj.mine ? "Tú" : activeChat.name),
            text: msgObj.text || msgObj.place || msgObj.amount || "Adjunto",
          };
          renderMessagesApp();
        }
      }
    };

    sec.addEventListener("pointerup", finishSwipe);
    sec.addEventListener("pointercancel", finishSwipe);

    sec.addEventListener("input", (e) => {
      if (e.target.id === "m2-search-inp") msgState.search = e.target.value;
      if (e.target.id === "m2-draft-inp") msgState.draft = e.target.value;
      if (e.target.id === "m2-money-req-inp") msgState.requestAmountInput = e.target.value;
      if (e.target.id === "m2-money-send-inp") msgState.sendAmountInput = e.target.value;
    });

    sec.addEventListener("submit", (e) => {
      if (e.target.id !== "m2-new-chat-form") return;
      e.preventDefault();
      const number = sec.querySelector("#m2-new-chat-number")?.value || "";
      startChatWithNumber(number);
    });

    sec.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && e.target.id === "m2-draft-inp") {
        e.preventDefault();
        msgState.draft = e.target.value;
        msgState.keepDraftFocus = true;
        sec.querySelector("#m2-send-btn")?.click();
      }
    });

    sec.addEventListener("click", (e) => {
      if (msgState.msgContext && !e.target.closest(".m2-wa-menu")) {
        msgState.msgContext = null;
        renderMessagesApp();
      }

      const activeChat = getActiveChat();

      const waBtn = e.target.closest("[data-wa-act]");
      if (waBtn && activeChat) {
        const act = waBtn.dataset.waAct;
        const mId = waBtn.dataset.waMsg;
        const mIdx = activeChat.messages.findIndex((x) => String(x.id) === mId);
        const mObj = mIdx !== -1 ? activeChat.messages[mIdx] : null;
        msgState.msgContext = null;

        if (mObj) {
          if (act === "reply") {
            msgState.replyTo = {
              sender: mObj.sender || "Tú",
              text: mObj.text || mObj.place || mObj.amount || "Adjunto",
            };
          } else if (act === "copy") {
            const text = mObj.text || mObj.place || "Mensaje";
            if (navigator.clipboard?.writeText) {
              navigator.clipboard
                .writeText(text)
                .catch((error) =>
                  console.error("[Mensajes] No se pudo copiar el mensaje.", error),
                );
            }
          }
        }
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-toggle-my-profile")) {
        msgState.editingProfile = !msgState.editingProfile;
        renderMessagesApp();
        if (msgState.editingProfile) sec.querySelector("#m2-my-name-inp")?.focus();
        return;
      }

      if (e.target.closest("#m2-cancel-my-profile")) {
        msgState.editingProfile = false;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-save-my-profile")) {
        const nVal = sec.querySelector("#m2-my-name-inp")?.value.trim();
        const avVal = sec.querySelector("#m2-my-av-inp")?.value.trim();
        if (nVal) myProfile.name = nVal;
        myProfile.avatarUrl = avVal || "";
        msgState.editingProfile = false;
        msgState.notice = "Perfil actualizado en esta sesión.";
        renderMessagesApp();
        return;
      }

      const jumpCall = e.target.closest("[data-link-call-num]");
      if (jumpCall) {
        window.DP_HUB_BRIDGE?.openCallWith?.({
          number: jumpCall.dataset.linkCallNum || "",
          name: jumpCall.dataset.linkCallName || "",
          video: jumpCall.dataset.linkVideo === "1",
        });
        return;
      }

      const jumpCt = e.target.closest("[data-link-contact-num]");
      if (jumpCt) {
        window.DP_HUB_BRIDGE?.openContactEditor?.({
          number: jumpCt.dataset.linkContactNum || "",
          name: jumpCt.dataset.linkContactName || "",
        });
        return;
      }

      if (e.target.closest("[data-m2-new-chat]")) {
        msgState.newChatOpen = true;
        msgState.notice = "";
        renderMessagesApp();
        sec.querySelector("#m2-new-chat-number")?.focus();
        return;
      }

      if (e.target.closest("[data-m2-clear-search]")) {
        msgState.search = "";
        renderMessagesApp();
        sec.querySelector("#m2-search-inp")?.focus();
        return;
      }

      if (e.target.closest("[data-m2-cancel-new-chat]")) {
        msgState.newChatOpen = false;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-clear-notice")) {
        msgState.notice = "";
        renderMessagesApp();
        return;
      }

      const pick = e.target.closest("[data-m2-pick]");
      if (pick) {
        const chat = CHATS.find((entry) => entry.id === pick.dataset.m2Pick);
        if (!chat) return;
        const listEl = sec.querySelector(".m2-conv-stack");
        if (listEl) {
          msgState.listScrollTop = listEl.scrollTop;
        }
        const wasUnreadOnClick = Number(chat.unread) > 0;
        if (wasUnreadOnClick) {
          promoteReadChatToTopOfRecent(chat);
        }
        msgState.activeChatId = chat.id;
        msgState.plusMenuOpen = false;
        msgState.subPicker = null;
        msgState.resetListScroll = false;
        renderMessagesApp();
        const afterPickList = sec.querySelector(".m2-conv-stack");
        if (afterPickList) {
          afterPickList.scrollTop = msgState.listScrollTop;
        }
        scrollMessagesToBottom();
        loadMessagesForChat(chat, { showProgress: false });
        return;
      }

      if (e.target.closest("#m2-plus-btn")) {
        msgState.plusMenuOpen = !msgState.plusMenuOpen;
        if (msgState.plusMenuOpen) msgState.subPicker = null;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-emoji-btn")) {
        msgState.subPicker = msgState.subPicker === "emoji" ? null : "emoji";
        msgState.plusMenuOpen = false;
        renderMessagesApp();
        return;
      }

      const pickerTab = e.target.closest("[data-m2-picker-tab]");
      if (pickerTab) {
        msgState.emojiTab = pickerTab.dataset.m2PickerTab;
        const picker = sec.querySelector("[data-m2-emoji-picker]");
        picker?.querySelectorAll("[data-m2-picker-tab]").forEach((tab) => {
          const isActive = tab === pickerTab;
          tab.classList.toggle("active", isActive);
          tab.setAttribute("aria-selected", String(isActive));
        });
        picker?.querySelectorAll("[data-m2-picker-panel]").forEach((panel) => {
          panel.hidden = panel.dataset.m2PickerPanel !== msgState.emojiTab;
        });
        return;
      }

      const recentEmojiButton = e.target.closest("[data-m2-recent-emoji]");
      if (recentEmojiButton) {
        const emoji = recentEmojiButton.dataset.m2RecentEmoji || "";
        if (emoji) {
          updateRecentEmojiButtons(sec, rememberRecentEmoji(emoji));
          insertDraftText(emoji);
        }
        return;
      }

      const pickerItem = e.target.closest("[data-m2-picker-insert]");
      if (pickerItem) {
        insertDraftText(pickerItem.dataset.m2PickerInsert || "");
        return;
      }

      if (e.target.closest("#m2-cancel-reply")) {
        msgState.replyTo = null;
        renderMessagesApp();
        return;
      }

      const ctxBtn = e.target.closest("[data-m2-ctx]");
      if (ctxBtn) {
        if (!activeChat || activeChat.isPlaceholder) return;
        const kind = ctxBtn.dataset.m2Ctx;
        msgState.plusMenuOpen = false;

        if (kind === "bank") {
          if (activeChat.isGroup) {
            msgState.subPicker = null;
            msgState.notice =
              "La opción de dinero solo está disponible en chats de 1 a 1 (no en grupos).";
            renderMessagesApp();
            return;
          }
          msgState.mediaPickerOpen = false;
          msgState.msgContext = null;
          msgState.subPicker = "bank";
          renderMessagesApp();
          return;
        }

        if (kind === "account" || kind === "docs") {
          msgState.subPicker = kind;
          renderMessagesApp();
          return;
        }

        if (kind === "location") {
          sendChatMessage(activeChat, "", null, true);
          return;
        }

        if (kind === "live-location") {
          msgState.notice = "La ubicación en vivo todavía no está conectada al servidor.";
          renderMessagesApp();
          return;
        }

        if (kind === "take-photo") {
          msgState.plusMenuOpen = false;
          renderMessagesApp();
          return;
        }

        if (kind === "photo") {
          msgState.mediaPickerOpen = true;
          msgState.subPicker = null;
          msgState.msgContext = null;
          renderMessagesApp();
          refreshGalleryFromDb();
          return;
        }

        if (kind === "contact") {
          msgState.draft = `${msgState.draft || ""} [Contacto · ${activeChat.number}]`.trim();
          msgState.notice = "La ficha se enviará como texto en el mensaje.";
          renderMessagesApp();
          return;
        }
      }

      const insBtn = e.target.closest("[data-m2-insert-text]");
      if (insBtn) {
        const val = insBtn.dataset.m2InsertText || "";
        msgState.draft = msgState.draft ? `${msgState.draft} · ${val}` : val;
        msgState.subPicker = null;
        msgState.notice = `Insertado: ${val}`;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-send-btn")) {
        if (!activeChat || activeChat.isPlaceholder) return;
        const inputEl = sec.querySelector("#m2-draft-inp");
        const rawDraft = (inputEl ? inputEl.value : msgState.draft || "").trim();
        const pickedMedia = Array.isArray(msgState.selectedMedia)
          ? msgState.selectedMedia.slice(0, MAX_ATTACH_MEDIA)
          : [];
        const hasMedia = pickedMedia.length > 0;
        if (!rawDraft && !hasMedia) {
          return;
        }
        const attachment = pickedMedia[0];
        sendChatMessage(
          activeChat,
          rawDraft,
          attachment?.url || null,
          false,
          attachment?.video ? "video" : "image",
        );
        return;
      }

      const demo = e.target.closest("[data-m2-demo]");
      if (demo) {
        msgState.notice = demo.dataset.m2Demo;
        renderMessagesApp();
      }

      if (e.target.closest("#m2-close-media-picker")) {
        msgState.mediaPickerOpen = false;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-clear-selected-media")) {
        msgState.selectedMedia = [];
        renderMessagesApp();
        return;
      }

      const mediaThumb = e.target.closest("[data-m2-toggle-media-url]");
      if (mediaThumb) {
        const mediaUrl =
          mediaThumb.dataset.m2toggleMediaUrl || mediaThumb.dataset.m2ToggleMediaUrl || "";
        const isVid =
          mediaThumb.dataset.m2toggleMediaVideo === "1" ||
          mediaThumb.dataset.m2ToggleMediaVideo === "1";
        if (mediaUrl) {
          const list = Array.isArray(msgState.selectedMedia)
            ? msgState.selectedMedia.slice()
            : [];
          const existingIdx = list.findIndex((x) => x.url === mediaUrl);
          if (existingIdx !== -1) {
            list.splice(existingIdx, 1);
            msgState.selectedMedia = list;
          } else if (list.length >= MAX_ATTACH_MEDIA) {
            msgState.notice = `Máximo ${MAX_ATTACH_MEDIA} fotos o vídeos por mensaje.`;
          } else {
            list.push({ url: mediaUrl, video: isVid });
            msgState.selectedMedia = list;
          }
          renderMessagesApp();
        }
        return;
      }

      const gpsBtn = e.target.closest("[data-m2-set-gps]");
      if (gpsBtn) {
        const place = gpsBtn.dataset.m2GpsPlace || "Ubicación";
        const x = Number(gpsBtn.dataset.m2GpsX);
        const y = Number(gpsBtn.dataset.m2GpsY);
        if (typeof window.nui === "function" && Number.isFinite(x) && Number.isFinite(y)) {
          window.nui("setGps", { x, y, place }).catch(() => {});
        }
        msgState.notice = `Rumbo marcado en el GPS: ${place}`;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-close-money-picker")) {
        msgState.subPicker = null;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-money-req-submit")) {
        const inpVal =
          sec.querySelector("#m2-money-req-inp")?.value ?? msgState.requestAmountInput;
        submitMoneyOperation("request", inpVal);
        return;
      }

      if (e.target.closest("#m2-money-send-submit")) {
        const inpVal =
          sec.querySelector("#m2-money-send-inp")?.value ?? msgState.sendAmountInput;
        submitMoneyOperation("send", inpVal);
        return;
      }

      const presetBtn = e.target.closest("[data-m2-money-preset]");
      if (presetBtn) {
        const presetAmt = Number(presetBtn.dataset.m2MoneyPreset) || 0;
        const targetCol = presetBtn.closest("[data-m2-money-target]")?.dataset.m2MoneyTarget;
        const mode = targetCol === "request" ? "request" : "send";
        if (mode === "request") {
          msgState.requestAmountInput = String(presetAmt);
        } else {
          msgState.sendAmountInput = String(presetAmt);
        }
        submitMoneyOperation(mode, presetAmt);
        return;
      }

      if (e.target.closest("#m2-mic-btn")) {
        if (msgState.voiceRecording) {
          sendVoiceRecording();
        } else {
          startVoiceRecording();
        }
        return;
      }

      if (e.target.closest("#m2-voice-pause-btn")) {
        togglePauseVoiceRecording();
        return;
      }

      if (e.target.closest("#m2-voice-cancel-btn")) {
        cancelVoiceRecording();
        return;
      }
    });
  }

  window.addEventListener("message", ({ data }) => {
    if (data?.action === "openPhone") {
      refreshDesktopMessagesBadgeFromDb();
      return;
    }
    if (data?.action === "simChanged") {
      cancelChatHistoryLoad();
      databaseContacts = [];
      CHATS.splice(0, CHATS.length);
      msgState.activeChatId = null;
      msgState.conversationsReady = false;
      renderMessagesApp();
      refreshDesktopMessagesBadgeFromDb();
      if (!document.getElementById("messages-app")?.hidden) {
        loadMessagesFromDatabase();
      }
      return;
    }
    if (data?.action === "simChanged") {
      cancelChatHistoryLoad();
      databaseContacts = [];
      CHATS.splice(0, CHATS.length);
      msgState.activeChatId = null;
      msgState.conversationsReady = false;
      renderMessagesApp();
      if (!document.getElementById("messages-app")?.hidden) {
        loadMessagesFromDatabase();
      }
      return;
    }
    if (document.getElementById("messages-app")?.hidden) return;
    if (data?.action === "messageStatus") {
      const update = data.data;
      const status = update?.status;
      if (!["sent", "delivered", "read", "failed"].includes(status)) return;
      const chat =
        update.groupId != null
          ? CHATS.find((entry) => entry.isGroup && entry.groupId === Number(update.groupId))
          : CHATS.find((entry) => !entry.isGroup && entry.number === update.number);
      const message = chat?.messages.find(
        (entry) => String(entry.id) === String(update.messageId),
      );
      if (message) {
        message.status = status;
        renderMessagesApp();
      }
      return;
    }
    if (data?.action === "newGroupMessage") {
      const groupId = Number(data.data?.groupId);
      const targetGroup = CHATS.find((entry) => entry.isGroup && entry.groupId === groupId);
      const isCurrentlyOpen = getActiveChat()?.isGroup && getActiveChat()?.groupId === groupId;
      if (targetGroup) {
        bumpChatToTop(targetGroup, data.data?.text || "Nuevo mensaje", "Ahora", {
          isUnread: !isCurrentlyOpen,
        });
        renderMessagesApp();
        syncDesktopMessagesBadge();
      }
      loadMessagesFromDatabase().then(() => {
        const activeChat = getActiveChat();
        if (activeChat?.isGroup && activeChat.groupId === groupId) {
          loadMessagesForChat(activeChat, { showProgress: false });
        }
      });
      return;
    }
    if (data?.action !== "newMessage") return;
    const number = data.data?.from;
    const targetDirect = CHATS.find((entry) => !entry.isGroup && entry.number === number);
    const isDirectOpen = !getActiveChat()?.isGroup && getActiveChat()?.number === number;
    if (targetDirect) {
      bumpChatToTop(targetDirect, data.data?.text || "Nuevo mensaje", "Ahora", {
        isUnread: !isDirectOpen,
      });
      renderMessagesApp();
      syncDesktopMessagesBadge();
    }
    loadMessagesFromDatabase().then(() => {
      const activeChat = getActiveChat();
      if (!activeChat?.isGroup && activeChat?.number === number) {
        loadMessagesForChat(activeChat, { showProgress: false });
      }
    });
  });

  window.DP_HUB_BRIDGE = Object.assign(window.DP_HUB_BRIDGE || {}, {
    async openMessageWith({ number, name }) {
      showSection();
      bindMessages();
      const digits = String(number || "").replace(/\D/g, "");
      const targetNumber =
        digits.length === 10
          ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
          : number;
      const chat = await loadMessagesFromDatabase(targetNumber);
      if (chat) {
        await loadMessagesForChat(chat);
      }
      if (targetNumber && !CHATS.some((chat) => chat.number === targetNumber)) {
        startChatWithNumber(targetNumber, name);
      }
    },
  });

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = () => {
    showSection();
    bindMessages();
    cancelChatHistoryLoad();
    msgState.activeChatId = null;
    renderMessagesApp();
    loadMessagesFromDatabase();
  };
})();
