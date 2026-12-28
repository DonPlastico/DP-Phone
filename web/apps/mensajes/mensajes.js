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
  const messagesSection = document.getElementById("messages-app");
  const RECENT_EMOJIS_STORAGE_KEY = "dp-phone:mensajes:recent-emojis";
  const MAX_RECENT_EMOJIS = 8;
  const MAX_ATTACH_MEDIA = 1;

  const MAX_MONEY_PER_TX = 2500;
  const DAILY_MONEY_LIMIT = 15000;
  const DAY_WINDOW_MS = 24 * 60 * 60 * 1000;
  const MONEY_LEDGER_STORAGE_KEY = "dp-phone:mensajes:money-ledger-v1";
  const QUICK_MONEY_PRESETS = [100, 250, 500, 1000, 2500];

  function formatMoneyUsd(val) {
    const n = Math.max(0, Math.floor(Number(val) || 0));
    return `$${n.toLocaleString("es-ES")}`;
  }

  function readMoneyLedger() {
    try {
      const raw = localStorage.getItem(MONEY_LEDGER_STORAGE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      const cutoff = Date.now() - DAY_WINDOW_MS;
      return arr.filter((e) => e && Number(e.ts) > cutoff && Number(e.amount) > 0);
    } catch {
      return [];
    }
  }

  function writeMoneyLedger(entries) {
    try {
      localStorage.setItem(MONEY_LEDGER_STORAGE_KEY, JSON.stringify(entries));
    } catch {}
  }

  function getUsed24hMoney() {
    return readMoneyLedger().reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }

  function getRemaining24hMoney() {
    return Math.max(0, DAILY_MONEY_LIMIT - getUsed24hMoney());
  }

  function getNextResetCountdownText() {
    const entries = readMoneyLedger();
    if (!entries.length) return "Disponible";
    const oldest = Math.min(...entries.map((e) => Number(e.ts) || Date.now()));
    const msLeft = Math.max(0, oldest + DAY_WINDOW_MS - Date.now());
    const hrs = Math.floor(msLeft / 3600000);
    const mins = Math.floor((msLeft % 3600000) / 60000);
    return hrs > 0 ? `reinicio en ${hrs}h ${mins}m` : `reinicio en ${mins}m`;
  }

  function recordMoneyUsage(amount) {
    const clean = Math.floor(Number(amount) || 0);
    if (clean <= 0) return;
    const entries = readMoneyLedger();
    entries.push({ ts: Date.now(), amount: clean });
    writeMoneyLedger(entries);
  }

  function formatSpecialPreview(rawText) {
    if (!rawText || typeof rawText !== "string") return "";
    return rawText
      .replace(/\[\[DP_IBAN\|([^|\]]+)\|([^|\]]+)\]\]/g, (_, lbl) => `Cuenta bancaria · ${lbl}`)
      .replace(/\[\[DP_PAY\|[^|\]]+\|(send|request)\|(\d+)\|[01]\]\]/g, (_, mode, amt) =>
        mode === "send"
          ? `Transferencia · ${formatMoneyUsd(amt)}`
          : `Solicitud de pago · ${formatMoneyUsd(amt)}`,
      )
      .replace(/\[\[DP_CONTACT\|([^|\]]+)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\]\]/g, (_, _uid, encName, encNum) => {
        let nm = "";
        try { nm = decodeURIComponent(encName || "") || decodeURIComponent(encNum || ""); } catch { nm = encName || encNum || "Contacto"; }
        return `Tarjeta de contacto · ${nm}`;
      });
  }

  const CONTACT_CARD_STATUS_KEY = "dp-phone:mensajes:contact-cards-v1";
  function readContactCardStatuses() {
    try {
      const raw = localStorage.getItem(CONTACT_CARD_STATUS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  function saveContactCardStatus(uid, status) {
    try {
      const map = readContactCardStatuses();
      map[uid] = status;
      localStorage.setItem(CONTACT_CARD_STATUS_KEY, JSON.stringify(map));
    } catch {}
  }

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
    { id: "take-photo", label: "Cámara", sub: "Foto o vídeo", icon: "camera" },
    { id: "photo", label: "Galería", sub: "Fotos y vídeos", icon: "photo" },
    { id: "media-url", label: "Enlace URL", sub: "Foto o vídeo externo", icon: "link" },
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
    name: "Mi perfil",
    number: "",
    avatarUrl: "",
    email: "",
    address: "",
  };

  function syncMyProfile(profile) {
    if (!profile) return;
    myProfile.name = profile.name || myProfile.name;
    myProfile.number = profile.number || myProfile.number;
    myProfile.avatarUrl = profile.avatarUrl || "";
    myProfile.email = profile.email || "";
    myProfile.address = profile.address || "";
  }

  window.addEventListener("message", ({ data }) => {
    if (data?.action === "bankChatPayUpdate" && data?.data?.paymentUid) {
      const p = data.data;
      window._dpChatPayStatus = window._dpChatPayStatus || {};
      const prev = window._dpChatPayStatus[p.paymentUid] || {};
      window._dpChatPayStatus[p.paymentUid] = {
        ...prev,
        paidCount: Number(p.paidCount ?? prev.paidCount ?? 0),
        rejectedCount: Number(p.rejectedCount ?? prev.rejectedCount ?? 0),
      };
      if (messagesSection && !messagesSection.hidden) {
        renderMessagesApp();
      }
    }
  });

  window.addEventListener("dp-phone-profile-updated", (event) => {
    syncMyProfile(event.detail);
    if (!messagesSection?.hidden) renderMessagesApp();
  });

  window.addEventListener("dp-phone-contact-updated", () => {
    if (!messagesSection?.hidden) loadMessagesFromDatabase();
  });

  window.addEventListener("dp-phone-location-shared", async (event) => {
    const targetNumber = event.detail?.number;
    if (!targetNumber) return;
    const chat = await loadMessagesFromDatabase(targetNumber);
    if (chat && (!messagesSection?.hidden || getActiveChat()?.number === targetNumber)) {
      await loadMessagesForChat(chat, { showProgress: false });
    }
  });

  const VIEWONCE_STORAGE_KEY = "dpPhone.viewOnceOpened.v1";
  const openedViewOnceSet = new Set();
  try {
    const savedVo = JSON.parse(localStorage.getItem(VIEWONCE_STORAGE_KEY) || "[]");
    if (Array.isArray(savedVo)) savedVo.forEach((u) => openedViewOnceSet.add(String(u)));
  } catch {}

  function persistLocalViewOnce(uid) {
    if (!uid) return;
    openedViewOnceSet.add(String(uid));
    try {
      localStorage.setItem(VIEWONCE_STORAGE_KEY, JSON.stringify(Array.from(openedViewOnceSet).slice(-400)));
    } catch {}
  }

  async function syncViewOnceOpenedFromSql() {
    if (typeof window.nui !== "function") return;
    try {
      const res = await window.nui("getViewOnceOpened", {});
      if (Array.isArray(res?.uids)) {
        res.uids.forEach((u) => openedViewOnceSet.add(String(u)));
      }
    } catch {}
  }

  function parseViewOnceToken(text) {
    if (typeof text !== "string") return null;
    const match = text.match(/^\[\[DP_VIEWONCE\|([^|\]]+)\|(image|video)\|([^|\]]*)\]\]$/);
    if (!match) return null;
    let caption = "";
    try {
      caption = decodeURIComponent(match[3] || "");
    } catch {
      caption = match[3] || "";
    }
    return { uid: match[1], mediaKind: match[2], caption };
  }

  function formatCleanPreviewText(text, fallbackType) {
    const vo = parseViewOnceToken(text);
    if (vo) {
      return openedViewOnceSet.has(vo.uid)
        ? (vo.mediaKind === "video" ? "Vídeo · Abierta" : "Foto · Abierta")
        : (vo.mediaKind === "video" ? "① Vídeo (Ver una vez)" : "① Foto (Ver una vez)");
    }
    if (text) return text;
    if (fallbackType === "image") return "Foto";
    if (fallbackType === "video") return "Vídeo";
    if (fallbackType === "audio") return "Nota de voz";
    if (fallbackType === "location") return "Ubicación compartida";
    return "";
  }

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
    viewOnce: false,
    viewOnceModal: null, // { uid, url, isVideo, caption }
    subPicker: null,
    requestAmountInput: "",
    sendAmountInput: "",
    emojiTab: "emoji",
    recentEmojis: null,
    msgContext: null,
    reactionPickerMsgId: null,
    confirmDeleteMsgId: null,
    editingMsgId: null,
    groupModalOpen: false,
    groupModalMode: "details", // "details" | "editor"
    groupDraftName: "",
    groupDraftAvatar: "",
    groupAddNumber: "",
    groupSelectedContact: "",
    groupContactMenuOpen: false,
    typingByChat: {}, // { [chatId]: [{ id, name, avatarUrl, timer }] }
    botTestActiveChatId: null,
    voiceRecording: false,
    voicePaused: false,
    voiceSeconds: 0,
    voiceBars: [],
    liveTracking: false,
    liveTick: 1,
    listScrollTop: 0,
    resetListScroll: false,
    shouldScrollThreadToBottom: false,
    keepDraftFocus: false,
    draftFocused: false,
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
    const unreadChats = CHATS.filter((chat) => Number(chat?.unread) > 0).map((chat) => ({
      id: String(chat.id),
      name: chat.name || chat.phone || "Mensaje",
      preview: chat.preview || "Nuevo mensaje",
      unread: Number(chat.unread) || 1,
      time: chat.time || "Ahora",
    }));
    const totalUnread = unreadChats.reduce((sum, c) => sum + c.unread, 0);
    window.DPPhoneUnreadMessagesCount = totalUnread;
    window.DPPhoneUnreadChatsList = unreadChats;
    if (typeof window.renderDesktopApps === "function") {
      window.renderDesktopApps();
    }
    if (typeof window.renderLockScreenCover === "function") {
      window.renderLockScreenCover();
    }
    if (typeof window.renderNotificationCenter === "function") {
      window.renderNotificationCenter();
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
        window.DPPhoneUnreadChatsList = [];
        if (typeof window.renderDesktopApps === "function") {
          window.renderDesktopApps();
        }
        if (typeof window.renderLockScreenCover === "function") {
          window.renderLockScreenCover();
        }
        if (typeof window.renderNotificationCenter === "function") {
          window.renderNotificationCenter();
        }
        return;
      }
      const contacts = Array.isArray(phoneData.contacts) ? phoneData.contacts : [];
      const unreadChats = conversations
        .filter((row) => Number(row?.unread) > 0)
        .map((row) => {
          const num = String(row.number || row.peer || row.phone || "");
          const isGroup = Boolean(row.isGroup);
          const id = isGroup ? `group:${row.groupId}` : num || String(row.id || "");
          const contact = contacts.find((c) => String(c.number) === num);
          const rawLast = row.last && typeof row.last === "object" ? row.last : null;
          let rawPreview =
            (rawLast && typeof formatCleanPreviewText === "function"
              ? formatCleanPreviewText(rawLast.text, rawLast.type)
              : "") ||
            rawLast?.text ||
            row.preview ||
            row.lastMessage ||
            "Mensaje sin leer";
          const payMatch = String(rawPreview).match(/\[\[DP_PAY\|[^|]*\|(send|request)\|([^|\]]+)/i);
          if (payMatch) {
            const amt = Number(payMatch[2] || 0).toLocaleString("es-ES");
            rawPreview = payMatch[1] === "request" ? `Solicitud de pago · $${amt}` : `Transferencia · $${amt}`;
          } else if (/^\[\[DP_IBAN\|/i.test(String(rawPreview))) {
            rawPreview = "Número de cuenta bancaria";
          } else if (/^\[\[DP_CONTACT\|/i.test(String(rawPreview))) {
            rawPreview = "Tarjeta de contacto";
          }
          const preview = rawPreview;
          return {
            id,
            name: row.groupName || row.name || contact?.name || num || "Mensaje",
            preview,
            unread: Number(row.unread) || 1,
            time: row.time || "Sin leer",
          };
        });
      const totalUnread = unreadChats.reduce((sum, c) => sum + c.unread, 0);
      window.DPPhoneUnreadMessagesCount = totalUnread;
      window.DPPhoneUnreadChatsList = unreadChats;
      if (typeof window.renderDesktopApps === "function") {
        window.renderDesktopApps();
      }
      if (typeof window.renderLockScreenCover === "function") {
        window.renderLockScreenCover();
      }
      if (typeof window.renderNotificationCenter === "function") {
        window.renderNotificationCenter();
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

    const lastPreview = formatCleanPreviewText(last?.text, last?.type);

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
    msgState.shouldScrollThreadToBottom = true;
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

      const [phoneData, conversations, sharedProfile] = await Promise.all([
        window.nui("getCommsData", {}),
        window.nui("getConversations", {}),
        window.DP_PHONE_PROFILE?.load(),
      ]);
      if (loadVersion !== databaseLoadVersion) return;
      syncMyProfile({
        ...sharedProfile,
        number:
          phoneData?.number ||
          sharedProfile?.number ||
          (typeof comms !== "undefined" ? comms.number : "") ||
          window.PhoneData?.sim_number ||
          "",
      });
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
    msgState.shouldScrollThreadToBottom = true;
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
      const previewText = formatCleanPreviewText(savedMessage.text, savedMessage.type);
      bumpChatToTop(chat, previewText, "Ahora");
      msgState.draft = "";
      msgState.selectedMedia = [];
      msgState.viewOnce = false;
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

  const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
  const REACTIONS_STORAGE_KEY = "dp-phone:mensajes:reactions-v1";

  function loadStoredReactionsMap() {
    try {
      const raw = localStorage.getItem(REACTIONS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveStoredReactionsMap(map) {
    try {
      localStorage.setItem(REACTIONS_STORAGE_KEY, JSON.stringify(map));
    } catch {}
  }

  function getMessageReactions(chat, msg) {
    if (!msg) return [];
    const map = loadStoredReactionsMap();
    const key = `${chat?.id || "chat"}::${msg.id}`;
    const stored = Array.isArray(map[key]) ? map[key] : [];
    if (stored.length) return stored;
    if (Array.isArray(msg.reactions)) return msg.reactions;
    if (msg.reaction) {
      return [
        {
          emoji: msg.reaction,
          byId: "peer",
          byName: chat?.name || "Contacto",
          avatarUrl: chat?.avatarUrl || "",
        },
      ];
    }
    return [];
  }

  function toggleMessageReaction(chat, msg, emoji) {
    if (!chat || !msg || !emoji) return;
    const map = loadStoredReactionsMap();
    const key = `${chat.id}::${msg.id}`;
    const list = getMessageReactions(chat, msg).slice();

    const actorId = myProfile.number || "me";
    const actorName = myProfile.name || "Tú";
    const actorAvatar = myProfile.avatarUrl || "";

    const existingIdx = list.findIndex(
      (r) => String(r.emoji) === String(emoji) && String(r.byId) === String(actorId),
    );

    if (existingIdx >= 0) {
      list.splice(existingIdx, 1);
    } else {
      list.push({
        emoji,
        byId: actorId,
        byName: actorName,
        avatarUrl: actorAvatar,
      });
    }

    map[key] = list;
    msg.reactions = list;
    saveStoredReactionsMap(map);

    if (typeof window.nui === "function") {
      window
        .nui("saveMessageReaction", {
          chatId: chat.id,
          groupId: chat.isGroup ? chat.groupId : null,
          number: chat.isGroup ? null : chat.number,
          messageId: msg.id,
          emoji,
          reactions: list,
        })
        .catch(() => {});
    }
  }

  function renderReactionsBar(chat, msg) {
    const reactions = getMessageReactions(chat, msg);
    if (!reactions.length) return "";

    const grouped = new Map();
    reactions.forEach((r) => {
      if (!r?.emoji) return;
      if (!grouped.has(r.emoji)) grouped.set(r.emoji, []);
      grouped.get(r.emoji).push(r);
    });

    return `
      <div class="m2-msg-reactions-row">
        ${Array.from(grouped.entries())
          .map(([emoji, entries]) => {
            const avatarsHtml = chat?.isGroup
              ? entries
                  .map((ent) => {
                    const memberInfo = resolveGroupMemberInfo(chat, ent.byName);
                    const photo =
                      ent.byId === (myProfile.number || "me")
                        ? myProfile.avatarUrl || ""
                        : ent.avatarUrl || memberInfo.avatarUrl || "";
                    const ini = esc(
                      ent.byId === (myProfile.number || "me")
                        ? getInitials(myProfile.name || "Tú")
                        : memberInfo.initials || getInitials(ent.byName || "U"),
                    );
                    return photo
                      ? `<span class="m2-reaction-avatar"><img src="${esc(photo)}" alt="${esc(ent.byName)}" onerror="this.remove()" /></span>`
                      : `<span class="m2-reaction-avatar is-ini">${ini}</span>`;
                  })
                  .join("")
              : "";

            return `
              <button
                type="button"
                class="m2-reaction-pill"
                data-m2-toggle-reaction="${esc(emoji)}"
                data-m2-reaction-msg="${esc(msg.id)}"
                title="${esc(
                  entries
                    .map((x) => x.byName)
                    .filter(Boolean)
                    .join(", "),
                )}"
              >
                <span class="m2-reaction-emoji">${esc(emoji)}</span>
                ${avatarsHtml ? `<span class="m2-reaction-avatars">${avatarsHtml}</span>` : ""}
                ${entries.length > 1 ? `<span class="m2-reaction-count">${entries.length}</span>` : ""}
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function renderQuickReactionPopover(msg) {
    if (!msg || String(msgState.reactionPickerMsgId) !== String(msg.id)) return "";
    return `
      <div class="m2-quick-reaction-bar" role="dialog" aria-label="Reaccionar al mensaje">
        ${QUICK_REACTIONS.map(
          (emo) => `
          <button
            type="button"
            class="m2-quick-reaction-btn"
            data-m2-pick-reaction="${esc(emo)}"
            data-m2-reaction-msg="${esc(msg.id)}"
          >${esc(emo)}</button>
        `,
        ).join("")}
      </div>
    `;
  }

  const HIDDEN_FOR_ME_KEY = "dp-phone:mensajes:hidden-for-me-v1";
  const DELETED_BY_AUTHOR_KEY = "dp-phone:mensajes:deleted-by-author-v1";
  const THIRTY_MIN_MS = 30 * 60 * 1000;

  function loadIdSetMap(storageKey) {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveIdSetMap(storageKey, map) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(map));
    } catch {}
  }

  function isHiddenForMe(chat, msg) {
    if (!chat || !msg) return false;
    const map = loadIdSetMap(HIDDEN_FOR_ME_KEY);
    const arr = Array.isArray(map[chat.id]) ? map[chat.id] : [];
    return arr.includes(String(msg.id));
  }

  function hideMessageForMe(chat, msg) {
    if (!chat || !msg) return;
    const map = loadIdSetMap(HIDDEN_FOR_ME_KEY);
    const set = new Set(Array.isArray(map[chat.id]) ? map[chat.id] : []);
    set.add(String(msg.id));
    map[chat.id] = Array.from(set);
    saveIdSetMap(HIDDEN_FOR_ME_KEY, map);
  }

  function isDeletedByAuthor(chat, msg) {
    if (!chat || !msg) return false;
    if (msg.deletedForEveryone || msg.deletedByAuthor) return true;
    const map = loadIdSetMap(DELETED_BY_AUTHOR_KEY);
    const arr = Array.isArray(map[chat.id]) ? map[chat.id] : [];
    return arr.includes(String(msg.id));
  }

  function deleteMessageForEveryone(chat, msg) {
    if (!chat || !msg) return;
    msg.deletedForEveryone = true;
    msg.text = "";
    msg.mediaUrl = "";
    msg.mediaItems = [];
    const map = loadIdSetMap(DELETED_BY_AUTHOR_KEY);
    const set = new Set(Array.isArray(map[chat.id]) ? map[chat.id] : []);
    set.add(String(msg.id));
    map[chat.id] = Array.from(set);
    saveIdSetMap(DELETED_BY_AUTHOR_KEY, map);

    if (typeof window.nui === "function") {
      window
        .nui("deleteMessageForEveryone", {
          chatId: chat.id,
          groupId: chat.isGroup ? chat.groupId : null,
          number: chat.isGroup ? null : chat.number,
          messageId: msg.id,
        })
        .catch(() => {});
    }
  }

  function canEditOwnMessage(msg) {
    if (!msg || !msg.mine) return false;
    if (isDeletedByAuthor({ id: msgState.activeChatId }, msg)) return false;
    const ts = Number(msg.timestamp || 0);
    if (!ts) return true;
    return Date.now() - ts <= THIRTY_MIN_MS;
  }

  let threadScrollBeforeMenu = null;

  function openMessageMenuAt(sec, msgId, { clientX = null, clientY = null } = {}) {
    const col = sec.querySelector(".m2-thread-col");
    const scrollBox = sec.querySelector("#m2-messages-scroll");
    const colRect = col
      ? col.getBoundingClientRect()
      : { left: 0, top: 0, width: 400, height: 400 };

    const menuWidth = 185;
    const menuHeight = 276;
    const pad = 6;

    const clickX = Number.isFinite(Number(clientX)) ? Number(clientX) : colRect.left + 20;
    const clickY = Number.isFinite(Number(clientY)) ? Number(clientY) : colRect.top + 20;

    let px = clickX - colRect.left;
    let py = clickY - colRect.top;

    if (px + menuWidth > colRect.width - pad) {
      px = px - menuWidth;
    }
    if (px < pad) {
      px = pad;
    }

    if (py + menuHeight > colRect.height - pad) {
      const aboveY = py - menuHeight;
      py = aboveY >= pad ? aboveY : Math.max(pad, colRect.height - menuHeight - pad);
    }
    if (py < pad) {
      py = pad;
    }

    threadScrollBeforeMenu = scrollBox ? scrollBox.scrollTop : null;
    msgState.msgContext = { msgId, x: Math.round(px), y: Math.round(py) };
    msgState.reactionPickerMsgId = null;
    msgState.plusMenuOpen = false;
    msgState.subPicker = null;
    renderMessagesApp();

    if (threadScrollBeforeMenu !== null) {
      const nextScrollBox = document.getElementById("m2-messages-scroll");
      if (nextScrollBox) nextScrollBox.scrollTop = threadScrollBeforeMenu;
      threadScrollBeforeMenu = null;
    }
  }

  function renderBubble(m, chat, isContinued = false, isDirectContinued = false) {
    if (isHiddenForMe(chat, m)) return "";

    const deletedByAuthor = isDeletedByAuthor(chat, m);
    let inner = "";
    let isCardBubble = false;
    if (deletedByAuthor) {
      inner = `
        <div class="m2-deleted-by-author">
          ${icon("info-circle", "ui-icon")}
          <span>Mensaje eliminado por el autor</span>
        </div>
      `;
    } else if (m.type === "live-location") {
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
          <button type="button" class="m2-pay-cta" data-m2-demo="Pagar solicitud de ${esc(m.amount)}">Pagar</button>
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
    } else if (parseViewOnceToken(m.text)) {
      const vo = parseViewOnceToken(m.text);
      const isVid = vo.mediaKind === "video" || m.type === "video";
      const isOpened = openedViewOnceSet.has(vo.uid);
      isCardBubble = true;
      inner = isOpened
        ? `
          <div class="m2-vo-bubble is-opened" aria-disabled="true">
            <span class="m2-vo-badge-ring is-opened" aria-hidden="true"></span>
            <div class="m2-vo-copy">
              <strong>${isVid ? "Vídeo" : "Foto"}</strong>
              <span>Abierta</span>
            </div>
          </div>
        `
        : `
          <button
            type="button"
            class="m2-vo-bubble"
            data-m2-open-viewonce="${esc(vo.uid)}"
            data-m2-vo-url="${esc(m.mediaUrl || "")}"
            data-m2-vo-video="${isVid ? "1" : "0"}"
            data-m2-vo-caption="${esc(vo.caption || "")}"
            data-m2-vo-peer="${esc(getActiveChat()?.number || "")}"
          >
            <span class="m2-vo-badge-ring" aria-hidden="true">1</span>
            <div class="m2-vo-copy">
              <strong>${isVid ? "Vídeo" : "Foto"}</strong>
              <span>Ver una sola vez</span>
            </div>
            <span class="m2-vo-open-ico">${icon(isVid ? "player-play" : "eye", "ui-icon")}</span>
          </button>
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
      const payMatch = typeof m.text === "string" && m.text.match(/^\[\[DP_PAY\|([^|\]]+)\|(send|request)\|(\d+)\|([01])\]\]$/);
      const ibanMatch = typeof m.text === "string" && m.text.match(/^\[\[DP_IBAN\|([^|\]]+)\|([^|\]]+)\]\]$/);
      const contactMatch =
        typeof m.text === "string" &&
        m.text.match(/^\[\[DP_CONTACT\|([^|\]]+)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\|([^|\]]*)\]\]$/);
      if (contactMatch) {
        isCardBubble = true;
        const [, cUid, encName, encNum, encAv, encEmail, encAddr] = contactMatch;
        const dec = (v) => {
          try { return decodeURIComponent(v || ""); } catch { return v || ""; }
        };
        const cName = dec(encName) || dec(encNum) || "Contacto";
        const cNum = dec(encNum);
        const cAv = dec(encAv);
        const cEmail = dec(encEmail);
        const cAddr = dec(encAddr);
        const cInit = cName.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => Array.from(p)[0] || "").join("").toUpperCase() || "C";
        const cardStatuses = readContactCardStatuses();
        const cardSt = cardStatuses[cUid] || "";
        const canAct = !m.mine && !cardSt;
        const statusLabel =
          cardSt === "accepted"
            ? "Contacto guardado ✓"
            : cardSt === "rejected"
              ? "Tarjeta rechazada ✕"
              : m.mine
                ? "Tarjeta compartida"
                : "Te ha compartido su contacto";

        inner = `
          <div class="m2-contact-card" data-dp-contact-uid="${esc(cUid)}">
            <div class="m2-pay-card-top">
              <span class="m2-pay-card-brand">${icon("address-book", "ui-icon")}<span>TARJETA DE CONTACTO</span></span>
              <span class="m2-pay-card-tag">CONTACTO</span>
            </div>
            <div class="m2-contact-card-head">
              <div class="m2-contact-card-avatar">
                ${cAv && /^https?:\/\//i.test(cAv) ? `<img src="${esc(cAv)}" alt="${esc(cName)}" onerror="this.remove()" /><span>${esc(cInit)}</span>` : `<span>${esc(cInit)}</span>`}
              </div>
              <div class="m2-contact-card-main">
                <div class="m2-contact-card-name">${esc(cName)}</div>
                <div class="m2-contact-card-num">${esc(cNum || "Sin número")}</div>
              </div>
            </div>
            ${cEmail || cAddr ? `
              <div class="m2-contact-card-details">
                ${cEmail ? `<div class="m2-contact-card-row">${icon("mail", "ui-icon")}<span>${esc(cEmail)}</span></div>` : ""}
                ${cAddr ? `<div class="m2-contact-card-row">${icon("map-pin", "ui-icon")}<span>${esc(cAddr)}</span></div>` : ""}
              </div>
            ` : ""}
            <div class="m2-pay-status">${esc(statusLabel)}</div>
            ${
              canAct
                ? `<div class="m2-pay-actions">
                    <button type="button" class="m2-pay-btn is-accept"
                      data-m2-contact-decision="accept"
                      data-m2-contact-uid="${esc(cUid)}"
                      data-m2-contact-name="${esc(cName)}"
                      data-m2-contact-number="${esc(cNum)}"
                      data-m2-contact-avatar="${esc(cAv)}"
                      data-m2-contact-email="${esc(cEmail)}"
                      data-m2-contact-address="${esc(cAddr)}">Aceptar</button>
                    <button type="button" class="m2-pay-btn is-reject"
                      data-m2-contact-decision="reject"
                      data-m2-contact-uid="${esc(cUid)}">Rechazar</button>
                  </div>`
                : ""
            }
            <div class="m2-card-foot">
              <time>${esc(m.time)}</time>
              ${renderDeliveryStatusIcon(m)}
            </div>
          </div>
        `;
      } else if (payMatch) {
        isCardBubble = true;
        const [, payUid, payMode, payAmtStr, payIsGroup] = payMatch;
        const payAmt = Number(payAmtStr) || 0;
        const st = (window._dpChatPayStatus && window._dpChatPayStatus[payUid]) || {
          paidCount: 0,
          rejectedCount: 0,
          paidByMe: false,
          rejectedByMe: false,
        };
        const isSend = payMode === "send";
        const isGroupPay = payIsGroup === "1";
        const acceptedDone = st.paidByMe || (!isGroupPay && st.paidCount > 0);
        const rejectedDone = st.rejectedByMe || (!isGroupPay && st.rejectedCount > 0);
        const canAct = !m.mine && !acceptedDone && !rejectedDone;

        let statusText = "";
        if (acceptedDone) {
          statusText = isGroupPay
            ? `Aceptado ✓ (${st.paidCount})`
            : isSend
              ? "Envío aceptado ✓"
              : "Solicitud aceptada ✓";
        } else if (rejectedDone) {
          statusText = isSend ? "Envío rechazado ✕" : "Solicitud rechazada ✕";
        } else if (isGroupPay && st.paidCount > 0) {
          statusText = `Pendiente · ${st.paidCount} aceptaron`;
        } else {
          statusText = isSend
            ? (m.mine ? "Pendiente de aceptación" : "Quiere enviarte dinero")
            : (m.mine ? "Pendiente de aceptación" : "Te solicita dinero");
        }

        inner = `
          <div class="m2-pay-card" data-dp-pay-uid="${esc(payUid)}">
            <div class="m2-pay-card-top">
              <span class="m2-pay-card-brand">${icon("building-bank", "ui-icon")}<span>DP-BANKING</span></span>
              <span class="m2-pay-card-tag">${isSend ? "ENVÍO" : "SOLICITUD"}</span>
            </div>
            <div class="m2-pay-amount">${formatMoneyUsd(payAmt)}</div>
            <div class="m2-pay-status">${esc(statusText)}</div>
            ${
              canAct
                ? `<div class="m2-pay-actions">
                    <button type="button" class="m2-pay-btn is-accept" data-m2-pay-request="${esc(payUid)}" data-m2-pay-decision="accept">Aceptar</button>
                    <button type="button" class="m2-pay-btn is-reject" data-m2-pay-request="${esc(payUid)}" data-m2-pay-decision="reject">Rechazar</button>
                  </div>`
                : ""
            }
            <div class="m2-card-foot">
              <time>${esc(m.time)}</time>
              ${renderDeliveryStatusIcon(m)}
            </div>
          </div>
        `;
      } else if (ibanMatch) {
        isCardBubble = true;
        const [, accLabel, accIban] = ibanMatch;
        inner = `
          <div class="m2-iban-card" data-m2-copy-iban="${esc(accIban)}" title="Toca para copiar el número de cuenta">
            <div class="m2-iban-head">
              <div class="m2-iban-ico">${icon("credit-card", "ui-icon")}</div>
              <div class="m2-iban-meta">
                <div class="m2-iban-kicker">NÚMERO DE CUENTA</div>
                <div class="m2-iban-label">${esc(accLabel)}</div>
              </div>
            </div>
            <div class="m2-iban-num-box">
              <span class="m2-iban-num">${esc(accIban)}</span>
              <span class="m2-iban-copy-ico">${icon("copy", "ui-icon")}</span>
            </div>
            <div class="m2-card-foot">
              <span class="m2-iban-hint">Toca para copiar</span>
              <span class="m2-card-foot-time"><time>${esc(m.time)}</time>${renderDeliveryStatusIcon(m)}</span>
            </div>
          </div>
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

    const hoverControlsHtml = `
      <div class="m2-bubble-hover-actions ${m.mine ? "is-mine" : "is-theirs"}">
        <button
          type="button"
          class="m2-hover-act-btn"
          data-m2-open-reaction="${esc(m.id)}"
          title="Reaccionar"
          aria-label="Reaccionar"
        >
          ${icon("mood-smile", "ui-icon")}
        </button>
      </div>
    `;

    const bubbleHtml = `
      <div class="m2-bubble-wrap ${m.mine ? "is-mine" : "is-theirs"}${!isGroupOther ? burstCls : ""}">
        ${m.mine ? hoverControlsHtml : ""}
        <div class="m2-bubble ${m.mine ? "mine" : "theirs"}${isCardBubble ? " is-card-bubble" : ""}" data-msg-id="${esc(m.id)}" data-msg-mine="${m.mine ? "1" : "0"}">
          ${senderHeaderHtml}
          ${inner}
          ${flags ? `<span class="m2-msg-flags">${esc(flags)}</span>` : ""}
          ${
            isTextBubble || isCardBubble
              ? ""
              : `<div class="m2-bubble-foot"><time>${esc(m.time)}</time>${renderDeliveryStatusIcon(m)}</div>`
          }
          ${renderQuickReactionPopover(m)}
          ${renderReactionsBar(chat, m)}
        </div>
        ${!m.mine ? hoverControlsHtml : ""}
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
                ? `
              <button
                type="button"
                class="m2-btn-chip ${msgState.viewOnce ? "light" : ""}"
                id="m2-toggle-view-once"
                aria-pressed="${msgState.viewOnce ? "true" : "false"}"
                title="Ver una sola vez"
              >${msgState.viewOnce ? "① 1 vez ✓" : "① 1 vez"}</button>
              <button type="button" class="m2-btn-chip light" id="m2-clear-selected-media">Quitar selección</button>
            `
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

          <div class="m2-money-two-cols" ${activeChat?.isGroup ? 'style="grid-template-columns:1fr;"' : ""}>
            <div class="m2-money-col is-request">
              <div class="m2-money-col-title">
                ${icon("coins", "ui-icon")}
                <strong>SOLICITAR DINERO</strong>
              </div>
              <p class="m2-money-col-hint">${activeChat?.isGroup ? "Pide este importe al grupo: cada persona podrá aceptarlo 1 única vez." : `Pide un importe a ${esc(peerName)} (máximo ${formatMoneyUsd(MAX_MONEY_PER_TX)}).`}</p>
              <div class="m2-money-input-row">
                <span class="m2-money-prefix">$</span>
                <input
                  type="number"
                  id="m2-money-req-inp"
                  class="m2-money-input"
                  min="1"
                  max="${MAX_MONEY_PER_TX}"
                  value="${esc(msgState.requestAmountInput)}"
                  placeholder="Cantidad"
                  autocomplete="off"
                />
                <button type="button" class="m2-money-submit-btn is-primary" id="m2-money-req-submit">
                  Solicitar
                </button>
              </div>
              <div class="m2-money-presets" data-m2-money-target="request">
                ${presetsHtml}
              </div>
            </div>

            ${
              activeChat?.isGroup
                ? ""
                : `
            <div class="m2-money-col is-send">
              <div class="m2-money-col-title">
                ${icon("send", "ui-icon")}
                <strong>ENVIAR DINERO</strong>
              </div>
              <p class="m2-money-col-hint">Transfiere directo desde tu cuenta bancaria a ${esc(peerName)}.</p>
              <div class="m2-money-input-row">
                <span class="m2-money-prefix">$</span>
                <input
                  type="number"
                  id="m2-money-send-inp"
                  class="m2-money-input"
                  min="1"
                  max="${MAX_MONEY_PER_TX}"
                  value="${esc(msgState.sendAmountInput)}"
                  placeholder="Cantidad"
                  autocomplete="off"
                />
                <button type="button" class="m2-money-submit-btn is-primary" id="m2-money-send-submit">
                  Enviar
                </button>
              </div>
              <div class="m2-money-presets" data-m2-money-target="send">
                ${presetsHtml}
              </div>
            </div>`
            }
          </div>

          <div class="m2-money-sheet-footer">
            <span>${activeChat?.isGroup ? "EN GRUPOS SOLO SE PERMITE SOLICITAR (1 PAGO POR PERSONA)" : "CONECTADO A TU CUENTA DE DP-BANKING"}</span>
            <span>MÁX. ${formatMoneyUsd(MAX_MONEY_PER_TX)} POR OPERACIÓN</span>
          </div>
        </div>
      `;
    }

    if (msgState.subPicker === "account") {
      const realAccs = Array.isArray(window._dpMyChatBankAccounts) && window._dpMyChatBankAccounts.length
        ? window._dpMyChatBankAccounts
        : BANK_ACCOUNTS_DEMO.map((a) => ({ label: a.alias, iban: a.iban }));
      return `
        <div class="m2-sub-sheet">
          <div class="m2-sub-stack">
            ${realAccs
              .map(
                (acc) => `
              <button type="button" class="m2-sub-row-btn" data-m2-send-iban-label="${esc(acc.label)}" data-m2-send-iban-num="${esc(acc.iban)}">
                <strong>${esc(acc.label)}</strong>
                <span>${esc(acc.iban)}</span>
              </button>
            `,
              )
              .join("")}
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
    if (!msgState.msgContext || !chat) return "";
    const targetMsg = chat.messages.find(
      (x) => String(x.id) === String(msgState.msgContext.msgId),
    );
    if (!targetMsg) return "";

    const group1 = [
      { id: "reply", label: "Responder", icon: "corner-down-right" },
      { id: "react", label: "Reaccionar", icon: "mood-smile" },
      { id: "copy", label: "Copiar", icon: "copy" },
      { id: "forward", label: "Reenviar", icon: "share" },
    ];

    const group2 = [
      { id: "pin", label: targetMsg.pinned ? "Desfijar" : "Fijar", icon: "pin" },
      { id: "star", label: targetMsg.starred ? "Quitar destacado" : "Destacar", icon: "star" },
    ];
    if (canEditOwnMessage(targetMsg)) {
      group2.push({ id: "edit", label: "Editar", icon: "edit" });
    }

    const group3 = [
      {
        id: "delete",
        label: targetMsg.mine ? "Eliminar para todos" : "Eliminar",
        icon: "trash",
        danger: true,
      },
    ];

    const renderGroupButtons = (list) =>
      list
        .map(
          (a) => `
          <button type="button" class="m2-wa-item ${a.danger ? "is-danger" : ""}" data-wa-act="${esc(a.id)}" data-wa-msg="${esc(targetMsg.id)}">
            ${icon(a.icon, "ui-icon")}
            <span>${esc(a.label)}</span>
          </button>
        `,
        )
        .join("");

    return `
      <div class="m2-wa-menu" style="--menu-left:${Math.max(10, msgState.msgContext.x)}px;--menu-top:${Math.max(54, msgState.msgContext.y)}px" role="menu">
        ${renderGroupButtons(group1)}
        <div class="m2-wa-sep" role="separator"></div>
        ${renderGroupButtons(group2)}
        <div class="m2-wa-sep" role="separator"></div>
        ${renderGroupButtons(group3)}
      </div>
    `;
  }

  function renderLeftProfileDock() {
    const initial = esc((myProfile.name[0] || "M").toUpperCase());
    return `
      <div class="m2-my-profile-dock">
        <div class="m2-my-profile-summary" data-open-self-profile role="button" tabindex="0">
          <div class="m2-avatar">
            ${
              myProfile.avatarUrl
                ? `<img src="${esc(myProfile.avatarUrl)}" alt="Avatar" onerror="this.remove()" />`
                : initial
            }
          </div>
          <div class="m2-my-profile-meta">
            <strong>${esc(myProfile.name)}</strong>
            <small>${esc(myProfile.number || "Sin SIM activa")}</small>
          </div>
          <button
            type="button"
            class="m2-icon-sq m2-profile-edit-btn"
            id="m2-toggle-my-profile"
            title="Editar mi perfil"
            aria-label="Editar mi perfil"
          >
            ${icon("edit", "ui-icon")}
          </button>
        </div>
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

  function scrollMessagesToBottom(force = false) {
    const box = document.getElementById("m2-messages-scroll");
    if (!force && box && typeof window.dpIsNearBottom === "function" && !window.dpIsNearBottom(box, 90)) {
      return;
    }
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

  const typingTimersMap = new Map();

  function getTypingListForChat(chatId) {
    if (!chatId) return [];
    const list = msgState.typingByChat?.[chatId];
    return Array.isArray(list) ? list : [];
  }

  function clearTypingEntry(chatId, typistId) {
    const key = `${chatId}::${typistId}`;
    if (typingTimersMap.has(key)) {
      clearTimeout(typingTimersMap.get(key));
      typingTimersMap.delete(key);
    }
    const current = getTypingListForChat(chatId);
    const next = current.filter((item) => String(item.id) !== String(typistId));
    msgState.typingByChat = {
      ...(msgState.typingByChat || {}),
      [chatId]: next,
    };
    renderMessagesApp();
    if (!msgState.msgContext) {
      scrollMessagesToBottom();
    }
  }

  function setTypistActive(chatId, { id, name, avatarUrl = "" }, durationMs = 4500) {
    if (!chatId) return;
    const typistId = String(id || name || "peer");
    const key = `${chatId}::${typistId}`;
    if (typingTimersMap.has(key)) {
      clearTimeout(typingTimersMap.get(key));
      typingTimersMap.delete(key);
    }

    const current = getTypingListForChat(chatId).filter(
      (item) => String(item.id) !== typistId,
    );
    current.push({
      id: typistId,
      name: String(name || "Escribiendo").trim(),
      avatarUrl: String(avatarUrl || "").trim(),
    });

    msgState.typingByChat = {
      ...(msgState.typingByChat || {}),
      [chatId]: current,
    };
    renderMessagesApp();
    scrollMessagesToBottom();

    const timer = setTimeout(() => {
      clearTypingEntry(chatId, typistId);
    }, durationMs);
    typingTimersMap.set(key, timer);
  }

  function renderThreeSquaresLoader() {
    return `
      <span class="m2-typing-squares" aria-hidden="true">
        <span class="m2-typing-sq"></span>
        <span class="m2-typing-sq"></span>
        <span class="m2-typing-sq"></span>
      </span>
    `;
  }

  function renderTypingIndicator(chat) {
    if (!chat || !chat.number) return "";
    const typists = getTypingListForChat(chat.id);
    if (!typists.length) return "";

    if (!chat.isGroup) {
      return `
        <div class="m2-typing-row is-single" aria-label="${esc(chat.name)} está escribiendo">
          <div class="m2-typing-bubble">
            ${renderThreeSquaresLoader()}
          </div>
        </div>
      `;
    }

    return `
      <div class="m2-typing-group-wrap" aria-label="Miembros escribiendo">
        ${typists
          .map((t) => {
            const info = resolveGroupMemberInfo(chat, t.name);
            const photo = t.avatarUrl || info.avatarUrl || "";
            const ini = esc(info.initials || getInitials(t.name));
            const avatarHtml = photo
              ? `<div class="m2-msg-member-avatar"><img src="${esc(photo)}" alt="${esc(t.name)}" onerror="this.remove()" /></div>`
              : `<div class="m2-msg-member-avatar is-initials" style="--member-color:${esc(info.color)}">${ini}</div>`;

            return `
              <div class="m2-typing-group-chip">
                ${avatarHtml}
                <div class="m2-typing-bubble">
                  <small class="m2-typing-name">${esc(t.name)}</small>
                  ${renderThreeSquaresLoader()}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function scheduleBotReply(chat, userText = "") {
    if (!chat || !chat.id) return;
    const botName = chat.isGroup
      ? chat.members?.[0]?.name || "Bot de Pruebas"
      : chat.name || "Bot de Pruebas";
    const botAvatar = chat.isGroup ? chat.members?.[0]?.avatarUrl || "" : chat.avatarUrl || "";

    setTypistActive(
      chat.id,
      { id: `bot-${chat.id}`, name: botName, avatarUrl: botAvatar },
      3200,
    );

    setTimeout(() => {
      clearTypingEntry(chat.id, `bot-${chat.id}`);
      const targetChat = CHATS.find((c) => c.id === chat.id);
      if (!targetChat) return;

      const replyText = userText
        ? `Bot: recibido "${userText}". Todo listo por aquí.`
        : "Bot: ¡Hola! Soy el bot de pruebas, aquí tienes una respuesta con retardo.";

      const now = Date.now();
      targetChat.messages.push({
        id: `bot-msg-${now}`,
        mine: false,
        sender: botName,
        text: replyText,
        type: "text",
        read: true,
        status: "read",
        timestamp: now,
        time: new Date(now).toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      bumpChatToTop(targetChat, replyText, "Ahora", { isUnread: false });
      renderMessagesApp();
      scrollMessagesToBottom();
    }, 2600);
  }

  function renderGroupEditorModal(chat) {
    if (!msgState.groupModalOpen || !chat || !chat.isGroup) return "";

    const isDetails = msgState.groupModalMode !== "editor";
    const draftName = isDetails ? chat.name || "" : msgState.groupDraftName;
    const draftAvatar = isDetails ? chat.avatarUrl || "" : msgState.groupDraftAvatar;
    const initials = esc(getInitials(draftName || chat.name || "G"));
    const members = Array.isArray(chat.members) ? chat.members : [];
    const recentAvatars = loadRecentEmojis
      ? JSON.parse(localStorage.getItem("dpPhone.avatarHistory") || "[]")
      : [];

    if (isDetails) {
      const detailsMembersHtml = members.length
        ? members
            .map((m) => {
              const mNum = String(m.number || "").trim();
              const savedCt = databaseContacts.find((c) => c.number === mNum);
              const mName = savedCt?.name || m.name || mNum || "Integrante";
              const mAvatar = savedCt?.avatarUrl || m.avatarUrl || "";
              const mIni = esc(getInitials(mName));
              const isMe = mNum && mNum === myProfile.number;

              return `
                <div class="m2-group-member-row">
                  <div class="dp-profile-avatar">
                    ${
                      mAvatar
                        ? `<img src="${esc(mAvatar)}" alt="${esc(mName)}" onerror="this.remove()" />`
                        : ""
                    }
                    <span>${mIni}</span>
                  </div>
                  <div class="m2-group-member-copy">
                    <strong>${esc(mName)}${isMe ? " (Tú)" : ""}</strong>
                    <span>${esc(mNum || "Sin número")}</span>
                  </div>
                  ${
                    !isMe && mNum
                      ? `<button type="button" class="m2-icon-sq" data-link-call-num="${esc(mNum)}" data-link-call-name="${esc(mName)}" title="Llamar a ${esc(mName)}">
                          ${icon("phone", "ui-icon")}
                        </button>`
                      : ""
                  }
                </div>
              `;
            })
            .join("")
        : `<p class="m2-media-empty">No hay integrantes registrados en este grupo.</p>`;

      return `
        <div class="dp-profile-overlay active" id="m2-group-modal-overlay">
          <div class="dp-profile-modal-card m2-group-modal-wide" role="dialog" aria-modal="true" aria-label="Detalles del grupo">
            <header class="dp-profile-modal-header">
              <button type="button" class="dp-profile-back" data-m2-group-close>
                ${icon("chevron-left", "ui-icon")}<span>Volver</span>
              </button>
              <h2>Detalles</h2>
              <button type="button" class="dp-profile-edit-top" id="m2-group-switch-edit">Editar</button>
            </header>

            <div class="dp-profile-details">
              <div class="dp-profile-person">
                <div class="dp-profile-avatar is-large">
                  ${
                    draftAvatar
                      ? `<img src="${esc(draftAvatar)}" alt="${esc(draftName)}" onerror="this.remove()" />`
                      : ""
                  }
                  <span>${initials}</span>
                </div>
                <h3>${esc(draftName || "Grupo")}</h3>
                <p>${members.length} ${members.length === 1 ? "integrante" : "integrantes"}</p>
              </div>

              <div class="m2-group-members-section m2-group-details-members">
                <span class="m2-kicker">MIEMBROS DEL GRUPO · ${members.length} ${members.length === 1 ? "INTEGRANTE" : "INTEGRANTES"}</span>
                <div class="m2-group-members-list">
                  ${detailsMembersHtml}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    const membersHtml = members.length
      ? members
          .map((m) => {
            const mNum = String(m.number || "").trim();
            const savedCt = databaseContacts.find((c) => c.number === mNum);
            const mName = savedCt?.name || m.name || mNum || "Integrante";
            const mAvatar = savedCt?.avatarUrl || m.avatarUrl || "";
            const mIni = esc(getInitials(mName));
            const isMe = mNum && mNum === myProfile.number;

            return `
              <div class="m2-group-member-row">
                <div class="dp-profile-avatar">
                  ${
                    mAvatar
                      ? `<img src="${esc(mAvatar)}" alt="${esc(mName)}" onerror="this.remove()" />`
                      : ""
                  }
                  <span>${mIni}</span>
                </div>
                <div class="m2-group-member-copy">
                  <strong>${esc(mName)}${isMe ? " (Tú)" : ""}</strong>
                  <span>${esc(mNum)}</span>
                </div>
                ${
                  isMe
                    ? ""
                    : `<button type="button" class="m2-icon-sq" data-m2-group-remove-member="${esc(mNum)}" title="Expulsar del grupo">
                        ${icon("x", "ui-icon")}
                      </button>`
                }
              </div>
            `;
          })
          .join("")
      : `<p class="m2-media-empty">No hay integrantes registrados en este grupo.</p>`;

    const existingDigits = new Set(
      members.map((m) => String(m.number || "").replace(/\D/g, "")),
    );
    const availableContacts = databaseContacts.filter((c) => {
      const d = String(c.number || "").replace(/\D/g, "");
      return d && !existingDigits.has(d) && c.number !== myProfile.number;
    });

    return `
      <div class="dp-profile-overlay active" id="m2-group-modal-overlay">
        <div class="dp-profile-modal-card m2-group-modal-wide" role="dialog" aria-modal="true" aria-label="Editar grupo">
          <header class="dp-profile-modal-header">
            <button type="button" class="dp-profile-back" id="m2-group-back-details">
              ${icon("chevron-left", "ui-icon")}<span>Detalles</span>
            </button>
            <h2>Editar grupo</h2>
            <span></span>
          </header>

          <form class="dp-profile-editor" id="m2-group-editor-form">
            <div class="dp-profile-editor-avatar">
              <div class="dp-profile-avatar is-large">
                ${
                  draftAvatar
                    ? `<img src="${esc(draftAvatar)}" alt="Foto del grupo" onerror="this.remove()" />`
                    : ""
                }
                <span>${initials}</span>
              </div>
              <label class="dp-profile-avatar-url">
                <span>Foto del grupo (URL, Galería o Cámara)</span>
                <div class="dp-media-src-row">
                  <input type="text" id="m2-group-avatar-inp" value="${esc(draftAvatar)}" placeholder="https://..." autocomplete="off" />
                  <button type="button" class="dp-media-src-btn" id="m2-group-avatar-gal" title="Elegir de Mi Galería">
                    ${icon("photo", "ui-icon")}<span>Galería</span>
                  </button>
                  <button type="button" class="dp-media-src-btn" id="m2-group-avatar-cam" title="Hacer foto con Cámara">
                    ${icon("camera", "ui-icon")}<span>Cámara</span>
                  </button>
                </div>
              </label>
            </div>

            ${
              Array.isArray(recentAvatars) && recentAvatars.length
                ? `<div class="dp-profile-avatar-history">
                    ${recentAvatars
                      .slice(0, 6)
                      .map(
                        (url) => `
                        <button type="button" class="${draftAvatar === url ? "active" : ""}" data-m2-group-pick-avatar="${esc(url)}">
                          <img src="${esc(url)}" alt="Avatar reciente" />
                        </button>
                      `,
                      )
                      .join("")}
                  </div>`
                : ""
            }

            <div class="dp-profile-fields">
              <label class="dp-profile-wide">
                <span>Nombre del grupo</span>
                <input type="text" id="m2-group-name-inp" value="${esc(draftName)}" placeholder="Nombre del grupo..." autocomplete="off" />
              </label>

              <label class="dp-profile-wide">
                <span>Añadir integrante (Número o desde tus contactos)</span>
                <div class="m2-group-add-row">
                  <input type="text" id="m2-group-add-inp" value="${esc(msgState.groupAddNumber)}" placeholder="555-0192-401" autocomplete="off" />
                  <div class="custom-sound-select m2-group-custom-select" data-m2-group-contact-select>
                    <button type="button" class="custom-sound-trigger ${msgState.groupContactMenuOpen ? "is-open" : ""}" id="m2-group-contact-trigger" aria-expanded="${msgState.groupContactMenuOpen ? "true" : "false"}">
                      <span class="custom-sound-placeholder">${
                        msgState.groupSelectedContact
                          ? esc(
                              availableContacts.find(
                                (c) => c.number === msgState.groupSelectedContact,
                              )?.name || msgState.groupSelectedContact,
                            )
                          : `Mis contactos (${availableContacts.length})...`
                      }</span>
                      <span class="custom-sound-chevron">${icon("chevron-down", "ui-icon")}</span>
                    </button>
                    <div class="custom-sound-menu m2-group-contact-menu" role="listbox" ${msgState.groupContactMenuOpen ? "" : "hidden"}>
                      ${
                        availableContacts.length
                          ? availableContacts
                              .map(
                                (c) => `
                            <button
                              type="button"
                              class="custom-sound-option ${msgState.groupSelectedContact === c.number ? "is-selected" : ""}"
                              data-m2-pick-group-contact="${esc(c.number)}"
                              data-m2-pick-group-contact-name="${esc(c.name)}"
                            >
                              <span>${esc(c.name)}</span>
                              <small>${esc(c.number)}</small>
                            </button>
                          `,
                              )
                              .join("")
                          : `<div class="custom-sound-option is-locked"><span>Sin contactos disponibles</span><small>0</small></div>`
                      }
                    </div>
                  </div>
                  <button type="button" class="m2-btn-chip light" id="m2-group-add-btn">
                    ${icon("plus", "ui-icon")}<span>Añadir</span>
                  </button>
                </div>
              </label>
            </div>

            <div class="m2-group-members-section">
              <span class="m2-kicker">${members.length} INTEGRANTES</span>
              <div class="m2-group-members-list">
                ${membersHtml}
              </div>
            </div>

            <footer class="dp-profile-editor-footer">
              <button type="button" class="dp-profile-delete" id="m2-group-leave-btn">Salir del grupo</button>
              <span></span>
              <button type="button" data-m2-group-close>Cancelar</button>
              <button type="submit" class="dp-profile-save">Guardar</button>
            </footer>
          </form>
        </div>
      </div>
    `;
  }

  function renderMessagesApp() {
    const sec = document.getElementById("messages-app");
    if (!sec) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(sec, renderMessagesAppInner, {
        skipIds: msgState.resetListScroll ? ["m2-messages-scroll"] : [],
      });
    } else {
      renderMessagesAppInner();
    }
  }

  function renderMessagesAppInner() {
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

    const domThreadEl = sec.querySelector("#m2-messages-scroll");
    const prevThreadScrollTop =
      typeof domThreadEl?.scrollTop === "number"
        ? domThreadEl.scrollTop
        : (msgState.threadScrollTop ?? null);
    if (typeof domThreadEl?.scrollTop === "number") {
      msgState.threadScrollTop = domThreadEl.scrollTop;
    }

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
                        <span class="m2-conv-last">${esc(formatSpecialPreview(c.preview))}</span>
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
            <button type="button" class="m2-peer-left-group is-clickable" ${activeChat.isGroup ? "data-open-group-details" : "data-open-peer-profile"}>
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
            </button>
            ${
              activeChat.isGroup
                ? `<button type="button" class="m2-btn-chip m2-peer-edit-right" data-open-group-quick-edit title="Editar grupo">
                    ${icon("edit", "ui-icon")}<span>Editar</span>
                  </button>`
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
                : activeChat.messages.filter((msg) => !isHiddenForMe(activeChat, msg)).length
                  ? (() => {
                      let lastDayLabel = "";
                      let prevMsg = null;
                      return activeChat.messages
                        .filter((msg) => !isHiddenForMe(activeChat, msg))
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
            ${renderTypingIndicator(activeChat)}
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

      ${(() => {
        if (!msgState.confirmDeleteMsgId || !activeChat) return "";
        const target = activeChat.messages.find(
          (x) => String(x.id) === String(msgState.confirmDeleteMsgId),
        );
        if (!target) return "";
        return `
          <div class="dp-profile-overlay active" id="m2-confirm-delete-overlay">
            <div class="dp-profile-modal-card" role="dialog" aria-modal="true" aria-label="Eliminar mensaje">
              <header class="dp-profile-modal-header">
                <button type="button" class="dp-profile-back" id="m2-cancel-delete-everyone">
                  ${icon("chevron-left", "ui-icon")}<span>Volver</span>
                </button>
                <h2>Eliminar mensaje</h2>
                <span></span>
              </header>
              <div class="dp-profile-details">
                <p class="m2-confirm-delete-copy">¿Quieres eliminar este mensaje para todo el mundo? Se mostrará como eliminado por el autor.</p>
                <footer class="dp-profile-editor-footer">
                  <span></span>
                  <button type="button" id="m2-cancel-delete-everyone">Cancelar</button>
                  <button type="button" class="dp-profile-save" id="m2-confirm-delete-everyone">Eliminar para todos</button>
                </footer>
              </div>
            </div>
          </div>
        `;
      })()}
      ${renderGroupEditorModal(activeChat)}
      ${
        msgState.viewOnceModal
          ? `
        <div class="m2-vo-modal-overlay" id="m2-viewonce-modal" role="dialog" aria-modal="true" aria-label="Visualización única">
          <div class="m2-vo-modal-topbar">
            <div class="m2-vo-modal-title">
              <span class="m2-vo-badge-ring">1</span>
              <div>
                <strong>${msgState.viewOnceModal.isVideo ? "Vídeo" : "Foto"} de visualización única</strong>
                <span>Solo se puede ver esta vez · Al cerrar desaparecerá</span>
              </div>
            </div>
            <button type="button" class="m2-vo-modal-close" id="m2-close-viewonce" aria-label="Cerrar">
              ${icon("x", "ui-icon")}
            </button>
          </div>
          <div class="m2-vo-modal-stage">
            ${
              msgState.viewOnceModal.isVideo
                ? `<video src="${esc(msgState.viewOnceModal.url)}" autoplay controls playsinline></video>`
                : `<img src="${esc(msgState.viewOnceModal.url)}" alt="Foto de visualización única" draggable="false" />`
            }
          </div>
          ${
            msgState.viewOnceModal.caption
              ? `<div class="m2-vo-modal-caption">${esc(msgState.viewOnceModal.caption)}</div>`
              : ""
          }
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

    const activeEl = document.activeElement;
    if (activeEl && activeEl.id && activeEl.id !== "m2-draft-inp") {
      msgState.draftFocused = false;
    }
    const shouldKeepFocus = Boolean(msgState.keepDraftFocus) || Boolean(msgState.draftFocused);
    msgState.keepDraftFocus = false;

    const shouldForceBottom = Boolean(msgState.shouldScrollThreadToBottom);
    msgState.shouldScrollThreadToBottom = false;

    const syncThreadScrollNow = () => {
      const nextThread = document.getElementById("m2-messages-scroll");
      if (nextThread && !shouldForceBottom && typeof prevThreadScrollTop === "number") {
        nextThread.scrollTop = prevThreadScrollTop;
      }
    };

    syncThreadScrollNow();

    requestAnimationFrame(() => {
      const nextList = sec.querySelector(".m2-conv-stack");
      if (nextList && !msgState.resetListScroll) {
        nextList.scrollTop = msgState.listScrollTop;
      }
      syncThreadScrollNow();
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

    if (shouldForceBottom) {
      scrollMessagesToBottom();
    }
  }

  async function submitMoneyOperation(mode, rawValue) {
    const activeChat = CHATS.find((c) => c.id === msgState.activeChatId);
    if (!activeChat) return;
    const amount = Math.floor(Number(rawValue) || 0);
    if (amount <= 0) {
      msgState.notice = "Introduce una cantidad válida.";
      renderMessagesApp();
      return;
    }
    if (activeChat.isGroup && mode === "send") {
      msgState.notice = "En grupos solo está permitido solicitar dinero.";
      renderMessagesApp();
      return;
    }
    const resName = typeof GetParentResourceName === "function" ? GetParentResourceName() : "DP-Phone";
    try {
      const resp = await fetch(`https://${resName}/bankChatMoneyAction`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify({
          isGroup: Boolean(activeChat.isGroup),
          chatKey: String(activeChat.id || activeChat.number || ""),
          targetSim: activeChat.isGroup ? "" : String(activeChat.number || ""),
          mode,
          amount,
        }),
      });
      const res = await resp.json();
      if (!res || !res.ok) {
        msgState.notice = res?.message || "No se pudo completar la operación bancaria.";
        renderMessagesApp();
        return;
      }
      msgState.subPicker = null;
      if (mode === "send") {
        recordMoneyUsage(amount);
      }
      const token = `[[DP_PAY|${res.paymentUid}|${mode}|${amount}|${activeChat.isGroup ? 1 : 0}]]`;
      sendChatMessage(activeChat, token);
    } catch {
      msgState.notice = "Error de conexión con el banco.";
      renderMessagesApp();
    }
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

    sec.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && e.target.id === "m2-draft-inp") {
        e.preventDefault();
        msgState.draft = e.target.value;
        msgState.draftFocused = true;
        msgState.keepDraftFocus = true;
        sec.querySelector("#m2-send-btn")?.click();
      }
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

    async function copyTextToClipboard(text) {
      const value = String(text ?? "");
      if (!value) return false;
      msgState.copiedText = value;
      if (typeof window.dpCopyToClipboard === "function") {
        return window.dpCopyToClipboard(value);
      }
      return false;
    }

    sec.addEventListener("contextmenu", (e) => {
      const bubble = e.target.closest(".m2-bubble");
      if (!bubble) return;
      e.preventDefault();
      openMessageMenuAt(sec, bubble.dataset.msgId, {
        clientX: e.clientX,
        clientY: e.clientY,
      });
    });

    let dragBubble = null;
    let startX = 0;
    let deltaX = 0;

    sec.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button, input, textarea, select, [data-m2-copy-iban], [data-m2-pay-request], [data-m2-contact-decision]")) return;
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
      if (e.target.id === "m2-group-name-inp") msgState.groupDraftName = e.target.value;
      if (e.target.id === "m2-group-avatar-inp") msgState.groupDraftAvatar = e.target.value;
      if (e.target.id === "m2-group-add-inp") {
        msgState.groupAddNumber = e.target.value;
        msgState.groupSelectedContact = "";
      }
    });

    sec.addEventListener("change", (e) => {
      if (e.target.id === "m2-group-contact-select") {
        msgState.groupSelectedContact = e.target.value || "";
        if (msgState.groupSelectedContact) {
          msgState.groupAddNumber = msgState.groupSelectedContact;
          const inp = sec.querySelector("#m2-group-add-inp");
          if (inp) inp.value = msgState.groupAddNumber;
        }
      }
    });

    sec.addEventListener("submit", async (e) => {
      if (e.target.id === "m2-new-chat-form") {
        e.preventDefault();
        const number = sec.querySelector("#m2-new-chat-number")?.value || "";
        startChatWithNumber(number);
        return;
      }

      if (e.target.id === "m2-group-editor-form") {
        e.preventDefault();
        const activeChat = getActiveChat();
        if (!activeChat || !activeChat.isGroup) return;

        const nextName = (msgState.groupDraftName || "").trim() || activeChat.name;
        const nextAvatar = (msgState.groupDraftAvatar || "").trim();

        activeChat.name = nextName;
        activeChat.avatarUrl = nextAvatar;
        msgState.groupModalOpen = false;
        renderMessagesApp();

        if (typeof window.nui === "function") {
          window
            .nui("updateGroupInfo", {
              groupId: activeChat.groupId,
              name: nextName,
              avatarUrl: nextAvatar,
            })
            .catch(() => {});
        }
      }
    });

    sec.addEventListener(
      "focusin",
      (e) => {
        if (e.target.id === "m2-draft-inp") {
          msgState.draftFocused = true;
          msgState.shouldScrollThreadToBottom = false;
        } else if (e.target.closest("#messages-app")) {
          msgState.draftFocused = false;
        }
      },
      true,
    );

    document.addEventListener(
      "pointerdown",
      (e) => {
        const draftInp = document.getElementById("m2-draft-inp");
        if (!draftInp) return;
        const clickedInsideDraft = Boolean(e.target.closest("#m2-draft-inp"));
        const clickedSendOrMic = Boolean(
          e.target.closest("#m2-send-btn, #m2-mic-btn, #m2-emoji-btn, #m2-plus-btn"),
        );
        if (!clickedInsideDraft && !clickedSendOrMic) {
          msgState.draftFocused = false;
        }
      },
      true,
    );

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
            const text = mObj.text || mObj.place || mObj.amount || "";
            if (!text) {
              msgState.notice = "Este mensaje no tiene texto para copiar.";
              renderMessagesApp();
              return;
            }
            copyTextToClipboard(text).then((copied) => {
              msgState.notice = copied
                ? "Mensaje copiado al portapapeles."
                : "No se pudo copiar al portapapeles.";
              renderMessagesApp();
            });
            return;
          } else if (act === "react") {
            msgState.reactionPickerMsgId = mObj.id;
          } else if (act === "forward") {
            msgState.draft = mObj.text || mObj.place || "Mensaje reenviado";
            msgState.keepDraftFocus = true;
          } else if (act === "pin") {
            mObj.pinned = !mObj.pinned;
          } else if (act === "star") {
            mObj.starred = !mObj.starred;
          } else if (act === "edit") {
            if (canEditOwnMessage(mObj)) {
              msgState.editingMsgId = mObj.id;
              msgState.draft = mObj.text || "";
              msgState.keepDraftFocus = true;
            }
          } else if (act === "delete") {
            if (mObj.mine) {
              msgState.confirmDeleteMsgId = mObj.id;
            } else {
              hideMessageForMe(activeChat, mObj);
            }
          }
        }
        renderMessagesApp();
        return;
      }

      const selfProfile = e.target.closest("[data-open-self-profile]");
      if (selfProfile && !e.target.closest("button")) {
        window.DP_PHONE_PROFILE?.openDetails(null, { isSelf: true });
        return;
      }

      if (e.target.closest("#m2-toggle-my-profile")) {
        window.DP_PHONE_PROFILE?.openEditor(null, { isSelf: true });
        return;
      }

      const peerProfile = e.target.closest("[data-open-peer-profile]");
      if (peerProfile) {
        const chat = getActiveChat();
        if (chat && !chat.isGroup) {
          window.DP_PHONE_PROFILE?.openDetails({
            name: chat.name,
            number: chat.number,
            avatarUrl: chat.avatarUrl,
            ...(databaseContacts.find((contact) => contact.number === chat.number) || {}),
          });
        }
        return;
      }

      if (e.target.closest("[data-open-group-details]")) {
        const chat = getActiveChat();
        if (chat && chat.isGroup) {
          msgState.groupDraftName = chat.name || "";
          msgState.groupDraftAvatar = chat.avatarUrl || "";
          msgState.groupAddNumber = "";
          msgState.groupSelectedContact = "";
          msgState.groupContactMenuOpen = false;
          msgState.groupModalMode = "details";
          msgState.groupModalOpen = true;
          renderMessagesApp();
        }
        return;
      }

      if (e.target.closest("[data-open-group-quick-edit]")) {
        const chat = getActiveChat();
        if (chat && chat.isGroup) {
          msgState.groupDraftName = chat.name || "";
          msgState.groupDraftAvatar = chat.avatarUrl || "";
          msgState.groupAddNumber = "";
          msgState.groupSelectedContact = "";
          msgState.groupContactMenuOpen = false;
          msgState.groupModalMode = "editor";
          msgState.groupModalOpen = true;
          renderMessagesApp();
        }
        return;
      }

      if (e.target.closest("#m2-group-switch-edit")) {
        const chat = getActiveChat();
        if (chat && chat.isGroup) {
          msgState.groupDraftName = chat.name || "";
          msgState.groupDraftAvatar = chat.avatarUrl || "";
          msgState.groupModalMode = "editor";
          renderMessagesApp();
        }
        return;
      }

      if (e.target.closest("#m2-group-back-details")) {
        msgState.groupModalMode = "details";
        msgState.groupContactMenuOpen = false;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-group-contact-trigger")) {
        msgState.groupContactMenuOpen = !msgState.groupContactMenuOpen;
        renderMessagesApp();
        return;
      }

      const pickGroupContactBtn = e.target.closest("[data-m2-pick-group-contact]");
      if (pickGroupContactBtn) {
        const pickedNum = pickGroupContactBtn.dataset.m2PickGroupContact || "";
        msgState.groupSelectedContact = pickedNum;
        msgState.groupAddNumber = pickedNum;
        msgState.groupContactMenuOpen = false;
        renderMessagesApp();
        return;
      }

      if (
        msgState.groupContactMenuOpen &&
        !e.target.closest("[data-m2-group-contact-select]")
      ) {
        msgState.groupContactMenuOpen = false;
        renderMessagesApp();
        return;
      }

      if (
        e.target.closest("[data-m2-group-close]") ||
        e.target.id === "m2-group-modal-overlay"
      ) {
        msgState.groupModalOpen = false;
        renderMessagesApp();
        return;
      }

      const pickGroupAvatar = e.target.closest("[data-m2-group-pick-avatar]");
      if (pickGroupAvatar) {
        msgState.groupDraftAvatar = pickGroupAvatar.dataset.m2GroupPickAvatar || "";
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-group-avatar-gal")) {
        window.DPPhoneOpenGalleryPicker?.(
          (url) => {
            msgState.groupDraftAvatar = url || "";
            renderMessagesApp();
          },
          { title: "Foto del grupo · Mi Galería", imagesOnly: true },
        );
        return;
      }

      if (e.target.closest("#m2-group-avatar-cam")) {
        window.DPPhoneOpenCameraForCallback?.(
          (res) => {
            if (!res?.url) return;
            msgState.groupDraftAvatar = res.url;
            renderMessagesApp();
          },
          { mode: "photo" },
        );
        return;
      }

      if (e.target.closest("#m2-group-add-btn")) {
        const chat = getActiveChat();
        if (!chat || !chat.isGroup) return;
        const rawSource = msgState.groupAddNumber || msgState.groupSelectedContact || "";
        const digits = String(rawSource).replace(/\D/g, "").slice(0, 10);
        if (digits.length !== 10) {
          msgState.notice = "Introduce un número válido de 10 dígitos para añadir al grupo.";
          renderMessagesApp();
          return;
        }
        const formatted = `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
        if (!chat.members.some((m) => String(m.number || "").replace(/\D/g, "") === digits)) {
          const ct = databaseContacts.find((c) => c.number === formatted);
          chat.members.push({
            name: ct?.name || formatted,
            number: formatted,
            avatarUrl: ct?.avatarUrl || "",
          });
          if (typeof window.nui === "function") {
            window
              .nui("addGroupMember", {
                groupId: chat.groupId,
                number: formatted,
              })
              .catch(() => {});
          }
        }
        msgState.groupAddNumber = "";
        msgState.groupSelectedContact = "";
        msgState.groupContactMenuOpen = false;
        renderMessagesApp();
        return;
      }

      const removeMemberBtn = e.target.closest("[data-m2-group-remove-member]");
      if (removeMemberBtn) {
        const chat = getActiveChat();
        const targetNum = removeMemberBtn.dataset.m2GroupRemoveMember || "";
        if (chat && chat.isGroup && targetNum) {
          chat.members = chat.members.filter((m) => m.number !== targetNum);
          if (typeof window.nui === "function") {
            window
              .nui("removeGroupMember", {
                groupId: chat.groupId,
                number: targetNum,
              })
              .catch(() => {});
          }
          renderMessagesApp();
        }
        return;
      }

      if (e.target.closest("#m2-group-leave-btn")) {
        const chat = getActiveChat();
        if (chat && chat.isGroup) {
          const idx = CHATS.findIndex((c) => c.id === chat.id);
          if (idx >= 0) CHATS.splice(idx, 1);
          msgState.activeChatId = null;
          msgState.groupModalOpen = false;
          if (typeof window.nui === "function") {
            window.nui("leaveGroup", { groupId: chat.groupId }).catch(() => {});
          }
          renderMessagesApp();
        }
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
        msgState.shouldScrollThreadToBottom = true;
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
          msgState.mediaPickerOpen = false;
          msgState.msgContext = null;
          msgState.subPicker = "bank";
          renderMessagesApp();
          return;
        }

        if (kind === "account") {
          msgState.subPicker = "account";
          renderMessagesApp();
          const resName = typeof GetParentResourceName === "function" ? GetParentResourceName() : "DP-Phone";
          fetch(`https://${resName}/bankGetMyAccountsForChat`, {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=UTF-8" },
            body: JSON.stringify({}),
          })
            .then((r) => r.json())
            .then((res) => {
              if (res && res.ok && Array.isArray(res.accounts)) {
                window._dpMyChatBankAccounts = res.accounts;
                renderMessagesApp();
              }
            })
            .catch(() => {});
          return;
        }

        if (kind === "docs") {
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
          window.DPPhoneCameraReturnTarget = {
            app: "messages",
            chatId: activeChat?.id || null,
            existingMedia: Array.isArray(msgState.selectedMedia)
              ? msgState.selectedMedia.slice()
              : [],
          };
          renderMessagesApp();
          if (messagesSection) messagesSection.hidden = true;
          if (typeof launchApp === "function") {
            launchApp("camera");
          }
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

        if (kind === "media-url") {
          msgState.plusMenuOpen = false;
          msgState.subPicker = null;
          msgState.msgContext = null;
          renderMessagesApp();
          window.DPPhoneOpenUrlPrompt?.(
            (url, meta) => {
              const targetChat = getActiveChat();
              if (!targetChat || !url) return;
              const isVo = Boolean(meta?.viewOnce);
              const payload = isVo ? buildViewOnceToken(url, meta?.isVideo ? "video" : "image") : "";
              sendChatMessage(targetChat, payload, isVo ? null : url, false);
            },
            {
              title: "Enviar foto o vídeo por enlace URL",
              confirmLabel: "Enviar",
              allowViewOnce: true,
            },
          );
          return;
        }

        if (kind === "contact") {
          const myProf = window.DP_PHONE_PROFILE?.get?.() || {};
          const myNum = myProf.number || comms.number || window.PhoneData?.sim_number || "";
          const myName = myProf.name || [myProf.firstName, myProf.lastName].filter(Boolean).join(" ") || myNum || "Mi perfil";
          const myAv = myProf.avatarUrl || "";
          const myEmail = myProf.email || "";
          const myAddr = myProf.address || "";
          const uid = `ct_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
          const token = `[[DP_CONTACT|${uid}|${encodeURIComponent(myName)}|${encodeURIComponent(myNum)}|${encodeURIComponent(myAv)}|${encodeURIComponent(myEmail)}|${encodeURIComponent(myAddr)}]]`;
          msgState.plusMenuOpen = false;
          sendChatMessage(activeChat, token);
          return;
        }
      }

      const contactDecBtn = e.target.closest("[data-m2-contact-decision]");
      if (contactDecBtn && !contactDecBtn.disabled) {
        const uid = contactDecBtn.dataset.m2ContactUid || "";
        const decision = contactDecBtn.dataset.m2ContactDecision === "reject" ? "reject" : "accept";
        const card = contactDecBtn.closest(".m2-contact-card");
        card?.querySelectorAll("[data-m2-contact-decision]").forEach((b) => {
          b.disabled = true;
        });

        if (decision === "reject") {
          saveContactCardStatus(uid, "rejected");
          renderMessagesApp();
          return;
        }

        commsCall("acceptSharedContact", {
          name: contactDecBtn.dataset.m2ContactName || "",
          number: contactDecBtn.dataset.m2ContactNumber || "",
          avatarUrl: contactDecBtn.dataset.m2ContactAvatar || "",
          email: contactDecBtn.dataset.m2ContactEmail || "",
          address: contactDecBtn.dataset.m2ContactAddress || "",
        })
          .then((res) => {
            if (res && res.ok) {
              saveContactCardStatus(uid, "accepted");
              window.dispatchEvent(
                new CustomEvent("dp-phone-contact-updated", {
                  detail: res.contact || {},
                }),
              );
              if (typeof showNotification === "function") {
                showNotification({
                  appName: "Contactos",
                  icon: "check",
                  title: "Contacto guardado",
                  message: `${contactDecBtn.dataset.m2ContactName || "Contacto"} añadido a tu agenda.`,
                });
              }
            } else {
              msgState.notice = res?.message || "No se pudo guardar el contacto.";
            }
            renderMessagesApp();
          })
          .catch(() => {
            msgState.notice = "Error al guardar el contacto.";
            renderMessagesApp();
          });
        return;
      }

      const sendIbanBtn = e.target.closest("[data-m2-send-iban-num]");
      if (sendIbanBtn && activeChat) {
        const lbl = sendIbanBtn.dataset.m2SendIbanLabel || "Cuenta";
        const num = sendIbanBtn.dataset.m2SendIbanNum || "";
        msgState.subPicker = null;
        sendChatMessage(activeChat, `[[DP_IBAN|${lbl}|${num}]]`);
        return;
      }

      const copyIbanCard = e.target.closest("[data-m2-copy-iban]");
      if (copyIbanCard) {
        const iban = copyIbanCard.dataset.m2CopyIban || "";
        if (typeof window.dpCopyToClipboard === "function") {
          window.dpCopyToClipboard(iban);
        }
        const hintEl = copyIbanCard.querySelector(".m2-iban-hint");
        if (hintEl) {
          hintEl.textContent = "Copiado ✓";
          setTimeout(() => {
            if (hintEl.isConnected) hintEl.textContent = "Toca para copiar";
          }, 1400);
        }
        return;
      }

      const payReqBtn = e.target.closest("[data-m2-pay-request]");
      if (payReqBtn && !payReqBtn.disabled) {
        const uid = payReqBtn.dataset.m2PayRequest;
        const decision = payReqBtn.dataset.m2PayDecision === "reject" ? "reject" : "accept";
        const card = payReqBtn.closest(".m2-pay-card");
        card?.querySelectorAll("[data-m2-pay-request]").forEach((b) => {
          b.disabled = true;
        });
        const resName = typeof GetParentResourceName === "function" ? GetParentResourceName() : "DP-Phone";
        fetch(`https://${resName}/bankChatPayRequest`, {
          method: "POST",
          headers: { "Content-Type": "application/json; charset=UTF-8" },
          body: JSON.stringify({ paymentUid: uid, decision }),
        })
          .then((r) => r.json())
          .then((res) => {
            window._dpChatPayStatus = window._dpChatPayStatus || {};
            if (res && res.ok) {
              window._dpChatPayStatus[uid] = {
                paidByMe: Boolean(res.paidByMe),
                rejectedByMe: Boolean(res.rejectedByMe),
                paidCount: res.paidCount || 0,
                rejectedCount: res.rejectedCount || 0,
              };
            } else {
              if (res?.alreadyPaid || res?.alreadyRejected) {
                window._dpChatPayStatus[uid] = {
                  paidByMe: Boolean(res.alreadyPaid),
                  rejectedByMe: Boolean(res.alreadyRejected),
                  paidCount: res.alreadyPaid ? 1 : 0,
                  rejectedCount: res.alreadyRejected ? 1 : 0,
                };
              }
              msgState.notice = res?.message || "No se pudo completar la operación.";
            }
            renderMessagesApp();
          })
          .catch(() => {
            msgState.notice = "Error al conectar con el banco.";
            renderMessagesApp();
          });
        return;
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

        if (rawDraft.toLowerCase() === "/bot" || rawDraft.toLowerCase() === "/testbot") {
          msgState.draft = "";
          msgState.botTestActiveChatId = activeChat.id;
          renderMessagesApp();
          scheduleBotReply(activeChat, "modo bot activado");
          return;
        }

        if (rawDraft.toLowerCase() === "/typing") {
          msgState.draft = "";
          if (
            activeChat.isGroup &&
            Array.isArray(activeChat.members) &&
            activeChat.members.length
          ) {
            activeChat.members.slice(0, 5).forEach((m, idx) => {
              setTypistActive(
                activeChat.id,
                {
                  id: m.number || idx,
                  name: m.name || `Miembro ${idx + 1}`,
                  avatarUrl: m.avatarUrl || "",
                },
                5500,
              );
            });
          } else {
            setTypistActive(
              activeChat.id,
              {
                id: activeChat.number || "peer",
                name: activeChat.name,
                avatarUrl: activeChat.avatarUrl || "",
              },
              5500,
            );
          }
          renderMessagesApp();
          return;
        }

        if (msgState.editingMsgId) {
          const targetEdit = activeChat.messages.find(
            (x) => String(x.id) === String(msgState.editingMsgId),
          );
          if (targetEdit && canEditOwnMessage(targetEdit) && rawDraft) {
            targetEdit.text = rawDraft;
            targetEdit.edited = true;
          }
          msgState.editingMsgId = null;
          msgState.draft = "";
          renderMessagesApp();
          return;
        }

        const attachment = pickedMedia[0];
        const isVid = Boolean(attachment?.video);
        const finalText =
          attachment && msgState.viewOnce
            ? `[[DP_VIEWONCE|vo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}|${isVid ? "video" : "image"}|${encodeURIComponent(rawDraft)}]]`
            : rawDraft;
        sendChatMessage(
          activeChat,
          finalText,
          attachment?.url || null,
          false,
          isVid ? "video" : "image",
        );

        if (msgState.botTestActiveChatId === activeChat.id && rawDraft) {
          scheduleBotReply(activeChat, rawDraft);
        }
        return;
      }

      if (e.target.closest("#m2-toggle-view-once")) {
        msgState.viewOnce = !msgState.viewOnce;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-send-media-sheet-btn")) {
        if (!activeChat || activeChat.isPlaceholder) return;
        const pickedMedia = Array.isArray(msgState.selectedMedia)
          ? msgState.selectedMedia.slice(0, MAX_ATTACH_MEDIA)
          : [];
        if (!pickedMedia.length) return;
        const inputEl = sec.querySelector("#m2-draft-inp");
        const rawDraft = (inputEl ? inputEl.value : msgState.draft || "").trim();
        const attachment = pickedMedia[0];
        const isVid = Boolean(attachment?.video);
        const finalText = msgState.viewOnce
          ? `[[DP_VIEWONCE|vo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}|${isVid ? "video" : "image"}|${encodeURIComponent(rawDraft)}]]`
          : rawDraft;
        sendChatMessage(
          activeChat,
          finalText,
          attachment?.url || null,
          false,
          isVid ? "video" : "image",
        );
        return;
      }

      const voOpenBtn = e.target.closest("[data-m2-open-viewonce]");
      if (voOpenBtn) {
        const uid = voOpenBtn.dataset.m2OpenViewonce || "";
        const url = voOpenBtn.dataset.m2VoUrl || "";
        const isVideo = voOpenBtn.dataset.m2VoVideo === "1";
        const caption = voOpenBtn.dataset.m2VoCaption || "";
        const peerSim = voOpenBtn.dataset.m2VoPeer || "";
        if (!uid || !url || openedViewOnceSet.has(uid)) return;

        // Marcamos como consumida ANTES de abrir el visor para que no se pueda ver dos veces ni cerrando el móvil
        persistLocalViewOnce(uid);
        if (typeof window.nui === "function") {
          window.nui("markViewOnceOpened", { uid, peerSim }).catch(() => {});
        }
        msgState.viewOnceModal = { uid, url, isVideo, caption };
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-close-viewonce")) {
        msgState.viewOnceModal = null;
        renderMessagesApp();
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

      const openReactionBtn = e.target.closest("[data-m2-open-reaction]");
      if (openReactionBtn) {
        const mId = openReactionBtn.dataset.m2OpenReaction;
        msgState.reactionPickerMsgId =
          String(msgState.reactionPickerMsgId) === String(mId) ? null : mId;
        msgState.msgContext = null;
        renderMessagesApp();
        return;
      }

      const pickReactionBtn = e.target.closest("[data-m2-pick-reaction]");
      if (pickReactionBtn && activeChat) {
        const mId = pickReactionBtn.dataset.m2ReactionMsg;
        const emo = pickReactionBtn.dataset.m2PickReaction;
        const mObj = activeChat.messages.find((x) => String(x.id) === String(mId));
        if (mObj) toggleMessageReaction(activeChat, mObj, emo);
        msgState.reactionPickerMsgId = null;
        renderMessagesApp();
        return;
      }

      const toggleReactionPill = e.target.closest("[data-m2-toggle-reaction]");
      if (toggleReactionPill && activeChat) {
        const mId = toggleReactionPill.dataset.m2ReactionMsg;
        const emo = toggleReactionPill.dataset.m2ToggleReaction;
        const mObj = activeChat.messages.find((x) => String(x.id) === String(mId));
        if (mObj) toggleMessageReaction(activeChat, mObj, emo);
        renderMessagesApp();
        return;
      }

      if (
        e.target.closest("#m2-cancel-delete-everyone") ||
        e.target.id === "m2-confirm-delete-overlay"
      ) {
        msgState.confirmDeleteMsgId = null;
        renderMessagesApp();
        return;
      }

      if (e.target.closest("#m2-confirm-delete-everyone") && activeChat) {
        const targetDel = activeChat.messages.find(
          (x) => String(x.id) === String(msgState.confirmDeleteMsgId),
        );
        if (targetDel) {
          deleteMessageForEveryone(activeChat, targetDel);
        }
        msgState.confirmDeleteMsgId = null;
        renderMessagesApp();
        return;
      }

      if (msgState.reactionPickerMsgId && !e.target.closest(".m2-quick-reaction-bar")) {
        msgState.reactionPickerMsgId = null;
        renderMessagesApp();
      }
    });
  }

  window.addEventListener("message", ({ data }) => {
    if (data?.action === "openPhone") {
      refreshDesktopMessagesBadgeFromDb();
      return;
    }
    if (
      data?.action === "typing" ||
      data?.action === "userTyping" ||
      data?.action === "groupTyping"
    ) {
      const payload = data.data || {};
      const isGrp = Boolean(payload.groupId != null || payload.isGroup);
      const targetId = isGrp
        ? `group:${Number(payload.groupId)}`
        : String(payload.number || payload.from || "");
      const chatObj = CHATS.find((c) => c.id === targetId || c.number === targetId);
      if (!chatObj) return;

      if (payload.typing === false || payload.stopped === true) {
        clearTypingEntry(chatObj.id, payload.senderNumber || payload.sender || chatObj.number);
        return;
      }

      const senderName = payload.senderName || payload.sender || chatObj.name || "Escribiendo";
      const senderId = payload.senderNumber || payload.sender || senderName;
      const senderAvatar = payload.avatarUrl || payload.avatar || "";
      setTypistActive(
        chatObj.id,
        { id: senderId, name: senderName, avatarUrl: senderAvatar },
        Number(payload.durationMs) || 4500,
      );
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

  window.addEventListener("message", (event) => {
    const d = event.data;
    if (d && d.action === "viewOnceOpened" && d.uid) {
      persistLocalViewOnce(d.uid);
      if (!messagesSection?.hidden) renderMessagesApp();
    }
  });

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = () => {
    showSection();
    bindMessages();
    cancelChatHistoryLoad();
    msgState.activeChatId = null;
    msgState.viewOnce = false;
    msgState.viewOnceModal = null;
    renderMessagesApp();
    syncViewOnceOpenedFromSql().then(() => loadMessagesFromDatabase());
  };

  window.DPPhoneReturnFromCameraToMessages = async (retCtx, capturedInfo) => {
    showSection();
    bindMessages();
    if (retCtx?.chatId) {
      const found = CHATS.find((c) => String(c.id) === String(retCtx.chatId));
      if (found) msgState.activeChatId = found.id;
    }
    msgState.plusMenuOpen = false;
    msgState.mediaPickerOpen = true;
    msgState.subPicker = null;
    msgState.msgContext = null;
    const prevSelected = Array.isArray(retCtx?.existingMedia) ? retCtx.existingMedia.slice() : [];
    msgState.selectedMedia = prevSelected;
    renderMessagesApp();

    await refreshGalleryFromDb();

    let pickedUrl = String(capturedInfo?.url || "").trim();
    if (!pickedUrl && Array.isArray(msgState.galleryItems) && msgState.galleryItems.length > 0) {
      pickedUrl = String(msgState.galleryItems[0]?.image_url || "").trim();
    }
    if (pickedUrl) {
      const isVid =
        capturedInfo?.type === "video" ||
        /\.(webm|mp4|mov)(\?.*)?$/i.test(pickedUrl.split("#")[0]);
      const already = prevSelected.some((m) => m.url === pickedUrl);
      if (!already) {
        msgState.selectedMedia = [
          ...prevSelected,
          { url: pickedUrl, type: isVid ? "video" : "image" },
        ].slice(0, MAX_ATTACH_MEDIA);
      }
    }
    renderMessagesApp();
  };

  window.DPPhoneOpenMessageChat = async (targetChatId) => {
    showSection();
    bindMessages();
    cancelChatHistoryLoad();
    msgState.viewOnce = false;
    msgState.viewOnceModal = null;
    renderMessagesApp();
    await syncViewOnceOpenedFromSql();
    await loadMessagesFromDatabase();
    if (targetChatId) {
      const found = CHATS.find(
        (c) => String(c.id) === String(targetChatId) || String(c.phone || "") === String(targetChatId),
      );
      if (found) {
        msgState.activeChatId = found.id;
        markChatAsRead(found);
        renderMessagesApp();
        if (typeof loadChatMessagesFromDatabase === "function") {
          loadChatMessagesFromDatabase(found);
        }
      }
    }
  };
})();
