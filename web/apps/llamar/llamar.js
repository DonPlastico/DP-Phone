// ==========================================
// TELÉFONO (phone) — INICIO INTEGRADO (FAVORITOS + HISTORIAL + CONTACTOS + BLOQUEADOS) Y TECLADO + SUGERENCIAS
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "phone",
  cat: "Comunicación",
  name: "Teléfono",
  icon: "phone",
  c: ["#e4e4e7", "#3f3f46"],
  desc: "Inicio con favoritos, historial, contactos y bloqueados · Teclado con sugerencias en vivo",
  size: 185,
});

(() => {
  const APP_ID = "phone";
  const BLOCKED_STORAGE_PREFIX = "dpPhone.blockedContacts.";
  const HISTORY_STORAGE_PREFIX = "dpPhone.callHistory.";
  const FAVORITES_STORAGE_PREFIX = "dpPhone.callFavorites.";
  const SPAM_STORAGE_PREFIX = "dpPhone.callSpam.";
  const COLLAPSED_GROUPS_STORAGE_PREFIX = "dpPhone.collapsedContactGroups.";
  const PAGE_SIZE = 25;

  const DEFAULT_HISTORY = [
    {
      id: "call-1",
      name: "Alma",
      number: "555-0192-401",
      kind: "voice",
      group: false,
      dir: "outgoing",
      duration: "02:14",
      time: "Hoy · 14:20",
      avatarUrl: "",
    },
    {
      id: "call-2",
      name: "555-0144-820",
      number: "555-0144-820",
      kind: "voice",
      group: false,
      dir: "missed",
      duration: "00:00",
      time: "Hoy · 11:05",
      avatarUrl: "",
    },
    {
      id: "call-3",
      name: "Grupo · Taller LS",
      number: "555-0188-100",
      kind: "video",
      group: true,
      dir: "incoming",
      duration: "05:20",
      time: "Ayer · 21:40",
      avatarUrl: "",
    },
  ];

  const telState = {
    tab: "home", // "home" | "keypad"
    historyFilter: "all", // "all" | "missed" | "contacts" | "spam" | "not_spam"
    historyLimit: PAGE_SIZE,
    homeSearch: "",
    contactSearch: "",
    dialNumber: "",
    targetNumber: "555-0192-401",
    targetName: "Alma",
    callType: "voice",
    groupCall: false,
    groupMembersText: "",
    muted: false,
    frontCam: true,
    selectedContactId: null,
    editingContact: null,
    blockedInput: "",
    blockedList: [],
    favoriteNumbers: [],
    spamNumbers: [],
    collapsedGroups: {},
    callHistory: [],
    contacts: [],
    ownerProfile: null,
    activeSimNumber: "",
    loadingContacts: false,
  };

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

  function getDeviceKey() {
    return window.PhoneData?.imei ? String(window.PhoneData.imei) : "default";
  }

  function formatPhoneDigits(raw) {
    const d = String(raw ?? "")
      .replace(/\D/g, "")
      .slice(0, 10);
    if (d.length <= 3) return d;
    if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
    return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
  }

  function digitsOnly(num) {
    return String(num ?? "").replace(/\D/g, "");
  }

  function getContactInitials(name, number) {
    const text = String(name || "").trim();
    if (!text) return getContactInitials(number, "#");
    const chars = Array.from(text);
    const first = chars[0] || "#";
    const parts = text.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const a = Array.from(parts[0])[0] || "";
      const b = Array.from(parts[parts.length - 1])[0] || "";
      return `${a}${b}`.toUpperCase();
    }
    return first.toUpperCase();
  }

  function renderAvatar(name, number, avatarUrl = "", sizeClass = "") {
    const cleanUrl = String(avatarUrl || "").trim();
    const ini = esc(getContactInitials(name, number));
    if (cleanUrl) {
      return `
        <span class="tel-avatar ${sizeClass}">
          <img src="${esc(cleanUrl)}" alt="${esc(name || number)}" referrerpolicy="no-referrer" onerror="this.remove()" />
          <span class="tel-avatar-fallback">${ini}</span>
        </span>
      `;
    }
    return `<span class="tel-avatar ${sizeClass}"><span>${ini}</span></span>`;
  }

  function normalizeDbContactRow(row) {
    if (!row || typeof row !== "object") return null;
    return {
      id: row.id,
      name: String(row.name || "").trim() || String(row.number || "").trim(),
      number: formatPhoneDigits(row.number) || String(row.number || "").trim(),
      avatarUrl: String(row.avatar_url ?? row.avatarUrl ?? "").trim(),
      email: String(row.email || "").trim(),
      address: String(row.address || row.address_text || "").trim(),
      note: String(row.note || "").trim(),
    };
  }

  function getAllContacts() {
    if (Array.isArray(telState.contacts) && telState.contacts.length) {
      return telState.contacts;
    }
    if (typeof comms !== "undefined" && Array.isArray(comms.contacts)) {
      return comms.contacts;
    }
    return [];
  }

  function setAllContacts(list) {
    const normalized = Array.isArray(list)
      ? list.map(normalizeDbContactRow).filter(Boolean)
      : [];
    telState.contacts = normalized;
    if (typeof comms !== "undefined") {
      comms.contacts = normalized.slice();
    }
    if (Array.isArray(window.DPPhoneDatabaseContacts)) {
      window.DPPhoneDatabaseContacts.splice(
        0,
        window.DPPhoneDatabaseContacts.length,
        ...normalized,
      );
    }
  }

  async function loadContactsFromDatabase() {
    telState.loadingContacts = true;
    try {
      const [data, profile] = await Promise.all([
        typeof commsCall === "function"
          ? commsCall("getCommsData", {})
          : typeof window.nui === "function"
            ? window.nui("getCommsData", {})
            : null,
        window.DP_PHONE_PROFILE?.load(),
      ]);
      if (profile) telState.ownerProfile = profile;

      if (data && typeof data === "object") {
        if (data.number) {
          telState.activeSimNumber = String(data.number);
          if (typeof comms !== "undefined") comms.number = String(data.number);
        } else if (window.PhoneData?.sim_number) {
          telState.activeSimNumber = String(window.PhoneData.sim_number);
        }

        if (Array.isArray(data.contacts)) {
          setAllContacts(data.contacts);
          if (!telState.selectedContactId && data.contacts[0]?.id != null) {
            telState.selectedContactId = data.contacts[0].id;
          }
        }
      }
    } catch (err) {
      console.error("[Teléfono] Error al leer dp_phone_contacts:", err);
    } finally {
      telState.loadingContacts = false;
    }
  }

  function loadPersistedLists() {
    const devKey = getDeviceKey();
    try {
      const rawHist = localStorage.getItem(`${HISTORY_STORAGE_PREFIX}${devKey}`);
      const parsedHist = rawHist ? JSON.parse(rawHist) : null;
      telState.callHistory =
        Array.isArray(parsedHist) && parsedHist.length ? parsedHist : DEFAULT_HISTORY.slice();
    } catch {
      telState.callHistory = DEFAULT_HISTORY.slice();
    }

    try {
      const rawBlk = localStorage.getItem(`${BLOCKED_STORAGE_PREFIX}${devKey}`);
      const parsedBlk = rawBlk ? JSON.parse(rawBlk) : [];
      telState.blockedList = Array.isArray(parsedBlk) ? parsedBlk : [];
    } catch {
      telState.blockedList = [];
    }

    try {
      const rawFav = localStorage.getItem(`${FAVORITES_STORAGE_PREFIX}${devKey}`);
      const parsedFav = rawFav ? JSON.parse(rawFav) : [];
      telState.favoriteNumbers = Array.isArray(parsedFav) ? parsedFav : [];
    } catch {
      telState.favoriteNumbers = [];
    }

    try {
      const rawSpam = localStorage.getItem(`${SPAM_STORAGE_PREFIX}${devKey}`);
      const parsedSpam = rawSpam ? JSON.parse(rawSpam) : [];
      telState.spamNumbers = Array.isArray(parsedSpam) ? parsedSpam : [];
    } catch {
      telState.spamNumbers = [];
    }

    try {
      const rawGrp = localStorage.getItem(`${COLLAPSED_GROUPS_STORAGE_PREFIX}${devKey}`);
      const parsedGrp = rawGrp ? JSON.parse(rawGrp) : {};
      telState.collapsedGroups =
        parsedGrp && typeof parsedGrp === "object" && !Array.isArray(parsedGrp)
          ? parsedGrp
          : {};
    } catch {
      telState.collapsedGroups = {};
    }
  }

  function savePersistedLists() {
    const devKey = getDeviceKey();
    try {
      localStorage.setItem(
        `${HISTORY_STORAGE_PREFIX}${devKey}`,
        JSON.stringify(telState.callHistory),
      );
      localStorage.setItem(
        `${BLOCKED_STORAGE_PREFIX}${devKey}`,
        JSON.stringify(telState.blockedList),
      );
      localStorage.setItem(
        `${FAVORITES_STORAGE_PREFIX}${devKey}`,
        JSON.stringify(telState.favoriteNumbers),
      );
      localStorage.setItem(
        `${SPAM_STORAGE_PREFIX}${devKey}`,
        JSON.stringify(telState.spamNumbers),
      );
      localStorage.setItem(
        `${COLLAPSED_GROUPS_STORAGE_PREFIX}${devKey}`,
        JSON.stringify(telState.collapsedGroups),
      );
    } catch {}
  }

  function isFavoriteNumber(number) {
    const d = digitsOnly(number);
    return Boolean(d) && telState.favoriteNumbers.some((n) => digitsOnly(n) === d);
  }

  function toggleFavoriteNumber(number) {
    const formatted = formatPhoneDigits(number) || String(number || "").trim();
    const d = digitsOnly(formatted);
    if (!d) return;
    if (isFavoriteNumber(formatted)) {
      telState.favoriteNumbers = telState.favoriteNumbers.filter((n) => digitsOnly(n) !== d);
    } else {
      telState.favoriteNumbers.push(formatted);
    }
    savePersistedLists();
  }

  function isSpamNumber(number) {
    const d = digitsOnly(number);
    return Boolean(d) && telState.spamNumbers.some((n) => digitsOnly(n) === d);
  }

  function toggleSpamNumber(number) {
    const formatted = formatPhoneDigits(number) || String(number || "").trim();
    const d = digitsOnly(formatted);
    if (!d) return;
    if (isSpamNumber(formatted)) {
      telState.spamNumbers = telState.spamNumbers.filter((n) => digitsOnly(n) !== d);
    } else {
      telState.spamNumbers.push(formatted);
    }
    savePersistedLists();
  }

  function isSavedContactNumber(number) {
    const d = digitsOnly(number);
    if (!d) return false;
    return getAllContacts().some((c) => digitsOnly(c.number) === d);
  }

  function getSortBucket(name) {
    const trimmed = String(name || "").trim();
    if (!trimmed) return "#";
    const first = Array.from(trimmed)[0].toUpperCase();
    if (/[0-9]/.test(first)) return "0-9";
    if (/[A-ZÁÉÍÓÚÜÑ]/.test(first)) {
      const normalized = first.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      return /[A-Z]/.test(normalized) ? normalized : "#";
    }
    return "#";
  }

  function getGroupedContacts() {
    const q = (telState.contactSearch || telState.homeSearch).trim().toLowerCase();
    const filtered = getAllContacts().filter((c) => {
      if (!q) return true;
      return (
        String(c.name || "")
          .toLowerCase()
          .includes(q) ||
        String(c.number || "")
          .toLowerCase()
          .includes(q) ||
        String(c.note || "")
          .toLowerCase()
          .includes(q)
      );
    });

    const sorted = filtered.slice().sort((a, b) => {
      const ba = getSortBucket(a.name);
      const bb = getSortBucket(b.name);
      const bucketOrder = (bkt) => (bkt === "#" ? 0 : bkt === "0-9" ? 1 : 2);
      const oa = bucketOrder(ba);
      const ob = bucketOrder(bb);
      if (oa !== ob) return oa - ob;
      if (ba !== bb) return ba.localeCompare(bb, "es");
      return String(a.name || "").localeCompare(String(b.name || ""), "es", {
        sensitivity: "base",
      });
    });

    const groups = new Map();
    for (const c of sorted) {
      const bucket = getSortBucket(c.name);
      if (!groups.has(bucket)) groups.set(bucket, []);
      groups.get(bucket).push(c);
    }
    return groups;
  }

  function isBlocked(number) {
    const digits = digitsOnly(number);
    if (!digits) return false;
    return telState.blockedList.some((b) => digitsOnly(b.number) === digits);
  }

  function toggleBlockNumber(number, name = "") {
    const formatted = formatPhoneDigits(number) || String(number || "").trim();
    if (!formatted) return;
    const d = digitsOnly(formatted);
    const idx = telState.blockedList.findIndex((b) => digitsOnly(b.number) === d);
    if (idx >= 0) {
      telState.blockedList.splice(idx, 1);
    } else {
      telState.blockedList.unshift({
        number: formatted,
        name: name || "",
        since: new Date().toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    }
    savePersistedLists();
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    try {
      textarea.select();
      if (!document.execCommand("copy")) {
        throw new Error("El navegador no permitió copiar al portapapeles.");
      }
    } finally {
      textarea.remove();
    }
  }

  async function sharePhoneEntry(name, number) {
    const formattedNumber = formatPhoneDigits(number) || String(number || "").trim();
    const displayName = String(name || "").trim() || formattedNumber || "Contacto";
    const shareText = [displayName, formattedNumber].filter(Boolean).join("\n");

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: displayName, text: shareText });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
        console.error("[Teléfono] No se pudo abrir el menú para compartir:", err);
      }
    }

    try {
      await copyTextToClipboard(shareText);
    } catch (err) {
      console.error("[Teléfono] No se pudo copiar el contacto:", err);
    }
  }

  async function shareLocationWithEntry(name, number) {
    const formattedNumber = formatPhoneDigits(number) || String(number || "").trim();
    const displayName = String(name || "").trim() || formattedNumber || "Contacto";
    let coordsText = "";

    if (typeof window.nui === "function") {
      try {
        const loc = await window.nui("getCurrentLocation", {});
        if (loc && typeof loc === "object") {
          const place = String(loc.place || loc.zone || "").trim();
          const hasCoords = Number.isFinite(Number(loc.x)) && Number.isFinite(Number(loc.y));
          coordsText = hasCoords
            ? `${place ? `${place} ` : ""}(${Number(loc.x).toFixed(1)}, ${Number(loc.y).toFixed(1)})`
            : place;
        }
      } catch (_) {}
    }

    const messageText = coordsText
      ? `Mi ubicación actual: ${coordsText}`
      : "Mi ubicación actual";

    try {
      await copyTextToClipboard(`${displayName} (${formattedNumber}) · ${messageText}`);
    } catch (_) {}

    if (typeof window.nui === "function" && digitsOnly(formattedNumber).length === 10) {
      try {
        await window.nui("sendMessage", {
          number: formattedNumber,
          text: messageText,
          shareLocation: true,
        });
      } catch (_) {}
    }
  }

  function appendCallHistoryEntry({ name, number, kind, group, dir, duration, avatarUrl }) {
    const nowTime = new Date().toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    });
    telState.callHistory.unshift({
      id: `call-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name || number || "Desconocido",
      number: number || "",
      kind: kind || "voice",
      group: Boolean(group),
      dir: dir || "outgoing",
      duration: duration || "00:00",
      time: `Hoy · ${nowTime}`,
      avatarUrl: avatarUrl || "",
    });
    savePersistedLists();
  }

  async function persistContactChange(contactData, isDelete = false) {
    const list = getAllContacts().slice();
    if (isDelete) {
      const next = list.filter((c) => String(c.id) !== String(contactData.id));
      setAllContacts(next);
      if (telState.selectedContactId === contactData.id) {
        telState.selectedContactId = next[0]?.id || null;
      }
      if (typeof commsCall === "function") {
        await commsCall("deleteContact", { id: contactData.id });
      }
      await loadContactsFromDatabase();
      window.dispatchEvent(
        new CustomEvent("dp-phone-contact-updated", {
          detail: { id: contactData.id, deleted: true },
        }),
      );
      return getAllContacts();
    }

    const formattedNum = formatPhoneDigits(contactData.number) || contactData.number.trim();
    const record = {
      id: contactData.id || null,
      name: String(contactData.name || "").trim() || formattedNum,
      number: formattedNum,
      avatarUrl: String(contactData.avatarUrl || "").trim(),
      avatar_url: String(contactData.avatarUrl || "").trim(),
      email: String(contactData.email || "").trim(),
      address: String(contactData.address || "").trim(),
      note: String(contactData.note || "").trim(),
    };

    let savedRes = null;
    if (typeof commsCall === "function") {
      savedRes = await commsCall("saveContact", record);
    }

    if (savedRes && savedRes.ok && savedRes.contact) {
      const saved = normalizeDbContactRow(savedRes.contact);
      const existingIdx = list.findIndex(
        (c) =>
          String(c.id) === String(saved.id) ||
          digitsOnly(c.number) === digitsOnly(saved.number),
      );
      if (existingIdx >= 0) list[existingIdx] = saved;
      else list.push(saved);
      telState.selectedContactId = saved.id;
    } else {
      record.id = record.id || `ct-${Date.now()}`;
      const existingIdx = list.findIndex((c) => String(c.id) === String(record.id));
      if (existingIdx >= 0) list[existingIdx] = record;
      else list.push(record);
      telState.selectedContactId = record.id;
    }

    setAllContacts(list);
    await loadContactsFromDatabase();
    window.dispatchEvent(
      new CustomEvent("dp-phone-contact-updated", {
        detail: getAllContacts().find(
          (contact) => digitsOnly(contact.number) === digitsOnly(record.number),
        ) || { ...record },
      }),
    );
    return getAllContacts();
  }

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

  function getCallDirectionMeta(dir) {
    if (dir === "missed") {
      return { iconName: "phone-missed", label: "Llamada perdida", cls: "is-missed" };
    }
    if (dir === "incoming") {
      return { iconName: "phone-incoming", label: "Llamada entrante", cls: "is-incoming" };
    }
    return { iconName: "phone-outgoing", label: "Llamada saliente", cls: "is-outgoing" };
  }

  function getFilteredCallHistory() {
    const q = telState.homeSearch.trim().toLowerCase();
    return telState.callHistory.filter((h) => {
      if (telState.historyFilter === "missed" && h.dir !== "missed") return false;
      if (telState.historyFilter === "contacts" && !isSavedContactNumber(h.number))
        return false;
      if (telState.historyFilter === "spam" && !isSpamNumber(h.number)) return false;
      if (telState.historyFilter === "not_spam" && isSpamNumber(h.number)) return false;

      if (!q) return true;
      return (
        String(h.name || "")
          .toLowerCase()
          .includes(q) ||
        String(h.number || "")
          .toLowerCase()
          .includes(q) ||
        String(h.time || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }

  function renderEntryTopEditBtn({ number, name, avatarUrl = "", contactId = null }) {
    const formattedNumber = formatPhoneDigits(number) || String(number || "").trim();
    const contact = getAllContacts().find(
      (item) => digitsOnly(item.number) === digitsOnly(formattedNumber),
    );
    const savedContactId = contactId ?? contact?.id ?? null;
    const hasSavedContact = savedContactId !== null && savedContactId !== undefined;
    const savedContactName = contact?.name || name || formattedNumber;
    const savedAvatar = contact?.avatarUrl || contact?.avatar_url || avatarUrl || "";

    return `
      <button
        type="button"
        class="hub-btn-xs tel-top-edit-btn"
        data-tel-edit-entry
        data-tel-id="${esc(savedContactId ?? "")}"
        data-tel-num="${esc(formattedNumber)}"
        data-tel-name="${esc(savedContactName)}"
        data-tel-av="${esc(savedAvatar)}"
        title="${hasSavedContact ? "Editar contacto" : "Guardar contacto"}"
        aria-label="${hasSavedContact ? "Editar contacto" : "Guardar contacto"}"
      >
        ${icon("edit", "ui-icon")}<span>${hasSavedContact ? "Editar contacto" : "Guardar"}</span>
      </button>
    `;
  }

  function renderEntryActions({
    number,
    name,
    avatarUrl = "",
    contactId = null,
    callKind = "voice",
    starOnly = false,
    compactContact = false,
  }) {
    const formattedNumber = formatPhoneDigits(number) || String(number || "").trim();
    const contact = getAllContacts().find(
      (item) => digitsOnly(item.number) === digitsOnly(formattedNumber),
    );
    const savedContactName = contact?.name || name || formattedNumber;
    const savedAvatar = contact?.avatarUrl || contact?.avatar_url || avatarUrl || "";
    const favorite = isFavoriteNumber(formattedNumber);
    const spam = isSpamNumber(formattedNumber);
    const blocked = isBlocked(formattedNumber);
    const callType = callKind === "video" ? "video" : "voice";
    const favoriteLabel = favorite ? "Quitar de favoritos" : "Añadir a favoritos";

    return `
      <div class="tel-entry-controls">
        <div class="msg-chat-btns tel-entry-actions">
          <button type="button" class="hub-btn-xs tel-entry-icon-action ${favorite ? "active" : ""}" data-tel-toggle-fav="${esc(formattedNumber)}" title="${favoriteLabel}" aria-label="${favoriteLabel}">
            ${icon("star", "ui-icon")}
          </button>
          <button type="button" class="hub-btn-xs tel-entry-icon-action" data-tel-start-call="voice" data-tel-num="${esc(formattedNumber)}" data-tel-name="${esc(savedContactName)}" data-tel-av="${esc(savedAvatar)}" title="Llamar" aria-label="Llamar">
            ${icon("phone", "ui-icon")}
          </button>
          <button type="button" class="hub-btn-xs tel-entry-icon-action" data-tel-start-call="video" data-tel-num="${esc(formattedNumber)}" data-tel-name="${esc(savedContactName)}" data-tel-av="${esc(savedAvatar)}" title="Videollamada" aria-label="Videollamada">
            ${icon("camera", "ui-icon")}
          </button>
          <button type="button" class="hub-btn-xs tel-entry-icon-action" data-jump-msg-num="${esc(formattedNumber)}" data-jump-msg-name="${esc(savedContactName)}" title="Abrir chat" aria-label="Abrir chat">
            ${icon("message-circle", "ui-icon")}
          </button>
          <button type="button" class="hub-btn-xs tel-entry-icon-action" data-tel-share data-tel-num="${esc(formattedNumber)}" data-tel-name="${esc(savedContactName)}" title="Compartir" aria-label="Compartir">
            ${icon("share", "ui-icon")}
          </button>
          ${
            compactContact
              ? ""
              : `
          <button type="button" class="hub-btn-xs tel-entry-icon-action" data-tel-share-loc data-tel-num="${esc(formattedNumber)}" data-tel-name="${esc(savedContactName)}" title="Compartir mi ubicación" aria-label="Compartir mi ubicación">
            ${icon("map-pin", "ui-icon")}
          </button>
          <button type="button" class="hub-btn-xs tel-entry-icon-action ${spam ? "active" : ""}" data-tel-toggle-spam="${esc(formattedNumber)}" title="${spam ? "Marcar como no spam" : "Marcar como spam"}" aria-label="${spam ? "Marcar como no spam" : "Marcar como spam"}">
            ${icon("alert-triangle", "ui-icon")}
          </button>
          <button type="button" class="hub-btn-xs tel-entry-icon-action ${blocked ? "active" : ""}" data-tel-toggle-block-selected="${esc(formattedNumber)}" data-tel-num="${esc(formattedNumber)}" data-tel-name="${esc(savedContactName)}" title="${blocked ? "Desbloquear número" : "Bloquear número"}" aria-label="${blocked ? "Desbloquear número" : "Bloquear número"}">
            ${icon("ban", "ui-icon")}
          </button>
          `
          }
        </div>
      </div>
    `;
  }

  function renderFavoritesBlock() {
    const q = telState.homeSearch.trim().toLowerCase();
    const contacts = getAllContacts();

    const favItems = telState.favoriteNumbers
      .map((num) => {
        const formatted = formatPhoneDigits(num) || num;
        const ct = contacts.find((c) => digitsOnly(c.number) === digitsOnly(formatted));
        return {
          number: formatted,
          name: ct?.name || formatted,
          avatarUrl: ct?.avatarUrl || ct?.avatar_url || "",
          id: ct?.id ?? null,
        };
      })
      .filter((item) => {
        if (!q) return true;
        return (
          String(item.name || "")
            .toLowerCase()
            .includes(q) ||
          String(item.number || "")
            .toLowerCase()
            .includes(q)
        );
      });

    return `
      <div class="tel-favorites-block">
        <div class="tel-pane-head">
          <span class="hub-kicker">FAVORITOS (${favItems.length})</span>
        </div>
        <div class="tel-favorites-list">
          ${
            favItems.length
              ? favItems
                  .map(
                    (f) => `
                <div class="hub-card-row">
                  <div class="tel-row-top-line">
                    <div class="tel-row-main">
                      ${renderAvatar(f.name, f.number, f.avatarUrl)}
                      <div class="tel-row-copy">
                        <strong>${esc(f.name)}</strong>
                        <span class="tel-sub-line">${icon("star", "ui-icon")}<span>${esc(f.number)}</span></span>
                      </div>
                    </div>
                    ${renderEntryTopEditBtn({ number: f.number, name: f.name, avatarUrl: f.avatarUrl, contactId: f.id })}
                  </div>
                  ${renderEntryActions({ number: f.number, name: f.name, avatarUrl: f.avatarUrl, contactId: f.id, starOnly: true })}
                </div>
              `,
                  )
                  .join("")
              : `<div class="tel-empty-note">Sin favoritos todavía.</div>`
          }
        </div>
      </div>
    `;
  }

  function renderHistoryBlock() {
    const filteredHistory = getFilteredCallHistory();
    const visibleHistory = filteredHistory.slice(0, telState.historyLimit);
    const hasMore = filteredHistory.length > telState.historyLimit;

    return `
      <div class="tel-history-block">
        <div class="tel-pane-head tel-history-head">
          <div class="tel-history-title-group">
            <div class="tel-history-title-row">
              <span class="tel-section-heading">${icon("clock", "ui-icon")}<span class="hub-kicker">HISTORIAL DE LLAMADAS (${filteredHistory.length})</span></span>
              <button type="button" class="hub-btn-xs" id="tel-clear-history-btn">${icon("trash", "ui-icon")}<span>Limpiar</span></button>
            </div>
            <div class="tel-history-filters">
              <button type="button" class="tel-filter-btn ${telState.historyFilter === "all" ? "active" : ""}" data-hist-filter="all">Todo</button>
              <button type="button" class="tel-filter-btn ${telState.historyFilter === "missed" ? "active" : ""}" data-hist-filter="missed">Perdidas</button>
              <button type="button" class="tel-filter-btn ${telState.historyFilter === "contacts" ? "active" : ""}" data-hist-filter="contacts">Contactos</button>
              <button type="button" class="tel-filter-btn ${telState.historyFilter === "spam" ? "active" : ""}" data-hist-filter="spam">Spam</button>
              <button type="button" class="tel-filter-btn ${telState.historyFilter === "not_spam" ? "active" : ""}" data-hist-filter="not_spam">No son spam</button>
            </div>
          </div>
        </div>

        <div class="hub-stack">
          ${
            visibleHistory.length
              ? visibleHistory
                  .map((h) => {
                    const dirMeta = getCallDirectionMeta(h.dir);
                    const typeLabel = h.group
                      ? h.kind === "video"
                        ? "Videollamada grupal"
                        : "Llamada grupal"
                      : h.kind === "video"
                        ? "Videollamada"
                        : "Voz";

                    return `
                  <div class="hub-card-row">
                    <div class="tel-row-top-line">
                      <div class="tel-row-main">
                        ${renderAvatar(
                          getAllContacts().find(
                            (c) => digitsOnly(c.number) === digitsOnly(h.number),
                          )?.name || h.name,
                          h.number,
                          getAllContacts().find(
                            (c) => digitsOnly(c.number) === digitsOnly(h.number),
                          )?.avatarUrl ||
                            getAllContacts().find(
                              (c) => digitsOnly(c.number) === digitsOnly(h.number),
                            )?.avatar_url ||
                            h.avatarUrl,
                        )}
                        <div class="tel-row-copy">
                          <strong>${esc(getAllContacts().find((c) => digitsOnly(c.number) === digitsOnly(h.number))?.name || h.name || h.number)}</strong>
                          <div class="tel-call-dir-row ${dirMeta.cls}">
                            ${icon(dirMeta.iconName, "ui-icon")}
                            <span>${esc(dirMeta.label)} · ${esc(typeLabel)} · ${esc(h.duration || "00:00")} · ${esc(h.time || "")}</span>
                          </div>
                        </div>
                      </div>
                      ${renderEntryTopEditBtn({ number: h.number, name: h.name, avatarUrl: h.avatarUrl })}
                    </div>
                    ${renderEntryActions({ number: h.number, name: h.name, avatarUrl: h.avatarUrl, callKind: h.kind })}
                  </div>
                `;
                  })
                  .join("")
              : `<div class="tel-empty-note">Sin llamadas para este filtro.</div>`
          }
          ${
            hasMore
              ? `<button type="button" class="hub-btn-xs" id="tel-load-more-history">Cargar más (${filteredHistory.length - telState.historyLimit} restantes)</button>`
              : ""
          }
        </div>
      </div>
    `;
  }

  function renderContactsBlock() {
    const grouped = getGroupedContacts();
    const contacts = getAllContacts();
    const ownerProfile = telState.ownerProfile || window.DP_PHONE_PROFILE?.get() || {};
    const ownerName = ownerProfile.name || "Mi perfil";
    const ownerNumber =
      telState.activeSimNumber || ownerProfile.number || window.PhoneData?.sim_number || "";
    const ownProfileSectionHtml = `
      <div class="tel-self-section">
        <button type="button" class="hub-card-row tel-contact-row tel-own-profile-row" data-open-self-profile>
          <span class="tel-row-main">
            ${renderAvatar(ownerName, ownerNumber, ownerProfile.avatarUrl)}
            <span class="tel-row-copy">
              <strong>${esc(ownerName)}</strong>
              <span>${esc(ownerNumber || "Perfil del personaje")}</span>
            </span>
          </span>
          <span class="tel-own-profile-tag">${icon("user-filled", "ui-icon")}<span>Mi tarjeta</span></span>
        </button>
      </div>
    `;

    let contactsHtml = "";
    for (const [bucket, items] of grouped.entries()) {
      const isCollapsed = Boolean(telState.collapsedGroups?.[bucket]);
      const itemsHtml = items
        .map(
          (c) => `
          <div class="hub-card-row tel-contact-row" data-tel-pick-ct="${esc(c.id)}">
            <div class="tel-row-top-line">
              <div class="tel-row-main">
                ${renderAvatar(c.name, c.number, c.avatarUrl)}
                <div class="tel-row-copy">
                  <strong>${esc(c.name)}</strong>
                  <span>${esc(c.number)}</span>
                </div>
              </div>
              ${renderEntryTopEditBtn({ number: c.number, name: c.name, avatarUrl: c.avatarUrl || c.avatar_url, contactId: c.id })}
            </div>
            ${renderEntryActions({ number: c.number, name: c.name, avatarUrl: c.avatarUrl || c.avatar_url, contactId: c.id, compactContact: true })}
          </div>
        `,
        )
        .join("");

      contactsHtml += `
        <div class="tel-letter-group ${isCollapsed ? "is-collapsed" : ""}">
          <button type="button" class="tel-group-header" data-tel-toggle-group="${esc(bucket)}" aria-expanded="${!isCollapsed}">
            <span class="tel-group-title">
              <strong class="tel-group-bucket">${esc(bucket)}</strong>
              <span class="tel-group-count">${items.length}</span>
            </span>
            <span class="tel-group-caret" aria-hidden="true">${icon(isCollapsed ? "chevron-down" : "chevron-up", "ui-icon")}</span>
          </button>
          <div class="tel-group-items" ${isCollapsed ? "hidden" : ""}>
            ${itemsHtml}
          </div>
        </div>
      `;
    }

    if (!contactsHtml) {
      const simInfo = telState.activeSimNumber
        ? `SIM ${esc(telState.activeSimNumber)} · Sin contactos en dp_phone_contacts`
        : "Sin contactos en dp_phone_contacts";
      contactsHtml = `<div class="tel-empty-note">${telState.loadingContacts ? "Cargando contactos..." : simInfo}</div>`;
    }

    const contactSearchHtml = `
      <div class="tel-search-wrap tel-after-self-search">
        ${icon("search", "ui-icon")}
        <input type="text" id="tel-search-inp" value="${esc(telState.contactSearch)}" placeholder="Buscar contacto..." autocomplete="off" />
      </div>
    `;

    const listHtml = `${ownProfileSectionHtml}${contactSearchHtml}<div class="tel-contacts-groups-wrap">${contactsHtml}</div>`;

    let editorHtml = "";
    if (telState.editingContact) {
      const ed = telState.editingContact;
      editorHtml = `
        <form class="tel-editor-card" id="tel-contact-form">
          <div class="tel-editor-head">
            <span class="hub-kicker">${ed.id ? "EDITAR CONTACTO" : "NUEVO CONTACTO"}</span>
            <button type="button" class="hub-btn-xs" id="tel-cancel-edit">${icon("x", "ui-icon")}<span>Cancelar</span></button>
          </div>
          <div class="tel-editor-avatar-preview">
            ${renderAvatar(ed.name, ed.number, ed.avatarUrl, "lg")}
            <div class="tel-editor-preview-meta">
              <strong>${esc(ed.name || "Sin nombre")}</strong>
              <span>${esc(ed.number || "Sin número")}</span>
            </div>
          </div>
          <div class="tel-editor-grid">
            <label class="tel-field">
              <span>Nombre</span>
              <input type="text" id="tel-ct-name" value="${esc(ed.name)}" placeholder="Nombre, símbolos o emojis" autocomplete="off" />
            </label>
            <label class="tel-field">
              <span>Número</span>
              <input type="text" id="tel-ct-number" value="${esc(ed.number)}" placeholder="555-0192-401" autocomplete="off" />
            </label>
            <label class="tel-field">
              <span>Foto de perfil (URL)</span>
              <input type="text" id="tel-ct-avatar" value="${esc(ed.avatarUrl)}" placeholder="https://..." autocomplete="off" />
            </label>
            <label class="tel-field">
              <span>Nota</span>
              <input type="text" id="tel-ct-note" value="${esc(ed.note)}" placeholder="Nota" autocomplete="off" />
            </label>
            <label class="tel-field">
              <span>Email</span>
              <input type="email" id="tel-ct-email" value="${esc(ed.email || "")}" placeholder="correo@ejemplo.com" autocomplete="off" />
            </label>
            <label class="tel-field">
              <span>Dirección</span>
              <input type="text" id="tel-ct-address" value="${esc(ed.address || "")}" placeholder="Dirección" autocomplete="off" />
            </label>
          </div>
          <div class="tel-editor-actions">
            ${
              ed.id
                ? `<button type="button" class="hub-btn-xs danger" id="tel-delete-contact" data-ct-id="${esc(ed.id)}">${icon("trash", "ui-icon")}<span>Eliminar</span></button>`
                : ""
            }
            <button type="submit" class="hub-btn-xs light">${icon("check", "ui-icon")}<span>Guardar contacto</span></button>
          </div>
        </form>
      `;
    }

    return `
      <div class="tel-contacts-block">
        <div class="tel-pane-head">
          <span class="tel-section-heading">${icon("address-book", "ui-icon")}<span class="hub-kicker">CONTACTOS (A-Z · 0-9 · #) · ${contacts.length}</span></span>
        </div>
        ${editorHtml}
        <div class="hub-stack">${listHtml}</div>
      </div>
    `;
  }

  function renderBlockedBlock() {
    const q = telState.homeSearch.trim().toLowerCase();
    const visibleBlocked = telState.blockedList.filter((b) => {
      if (!q) return true;
      return (
        String(b.name || "")
          .toLowerCase()
          .includes(q) ||
        String(b.number || "")
          .toLowerCase()
          .includes(q)
      );
    });

    const cardsHtml = visibleBlocked.length
      ? visibleBlocked
          .map((b) => {
            const formattedNum = formatPhoneDigits(b.number) || String(b.number || "").trim();
            const savedContact = getAllContacts().find(
              (c) => digitsOnly(c.number) === digitsOnly(formattedNum),
            );
            const displayName = savedContact?.name || b.name || null;
            const avatarUrl =
              savedContact?.avatarUrl || savedContact?.avatar_url || b.avatarUrl || null;
            const primaryLabel = displayName || formattedNum;
            const secondaryLabel = displayName
              ? `${formattedNum} · Contacto guardado`
              : b.since
                ? `Número no guardado · ${b.since}`
                : "Número no guardado";
            const initials = getContactInitials(displayName || "", formattedNum);

            const photoBoxHtml = avatarUrl
              ? `<div class="blocked-v18-photo-box"><img src="${esc(avatarUrl)}" alt="${esc(primaryLabel)}" referrerpolicy="no-referrer" onerror="this.remove()" /></div>`
              : `<div class="blocked-v18-photo-box is-placeholder"><span>${esc(initials)}</span></div>`;

            return `
              <div class="blocked-v18-card">
                ${photoBoxHtml}
                <div class="blocked-v18-info">
                  <strong>${esc(primaryLabel)}</strong>
                  <span>${esc(secondaryLabel)}</span>
                </div>
                <button type="button" class="blocked-v18-unblock-btn" data-tel-unblock="${esc(formattedNum)}">
                  ${icon("x", "ui-icon")}
                  <span>Desbloquear</span>
                </button>
              </div>
            `;
          })
          .join("")
      : `
        <div class="blocked-v18-empty">
          <div class="blocked-v18-empty-icon">
            ${icon("shield-x", "ui-icon")}
          </div>
          <strong>No tienes números bloqueados</strong>
          <span>Los números que añadas aquí no podrán llamarte ni enviarte mensajes.</span>
        </div>
      `;

    return `
      <div class="tel-blocked-block blocked-v18-wrapper">
        <div class="tel-pane-head">
          <span class="hub-kicker">BLOQUEADOS (${telState.blockedList.length})</span>
        </div>
        <div class="blocked-v18-add-card">
          <div class="tel-block-form">
            ${icon("shield-x", "ui-icon")}
            <input type="text" id="tel-block-inp" value="${esc(telState.blockedInput)}" placeholder="Bloquear número o nombre (XXX-XXXX-XXX)..." autocomplete="off" />
            <button type="button" class="hub-btn-xs light" id="tel-block-add-btn" title="Bloquear número">${icon("plus", "ui-icon")}<span>Bloquear</span></button>
          </div>
        </div>
        <div class="hub-stack blocked-v18-list">${cardsHtml}</div>
      </div>
    `;
  }

  function getKeypadSuggestions() {
    const rawDial = String(telState.dialNumber || "").trim();
    const queryDigits = digitsOnly(rawDial);
    const pool = new Map();

    const addEntry = ({ name, number, avatarUrl = "", source = "Contacto" }) => {
      const formatted = formatPhoneDigits(number) || String(number || "").trim();
      const d = digitsOnly(formatted);
      if (!d) return;
      const ct = getAllContacts().find((c) => digitsOnly(c.number) === d);
      const resolvedName = ct?.name || String(name || "").trim() || formatted;
      const resolvedAvatar =
        ct?.avatarUrl || ct?.avatar_url || String(avatarUrl || "").trim() || "";

      if (pool.has(d)) {
        const existing = pool.get(d);
        if (!existing.avatarUrl && resolvedAvatar) existing.avatarUrl = resolvedAvatar;
        if (existing.name === existing.number && resolvedName !== formatted)
          existing.name = resolvedName;
        return;
      }

      pool.set(d, {
        name: resolvedName,
        number: formatted,
        avatarUrl: resolvedAvatar,
        source: ct ? "Contacto" : source,
      });
    };

    // 1. Historial de llamadas
    telState.callHistory.forEach((h) => {
      addEntry({
        name: h.name,
        number: h.number,
        avatarUrl: h.avatarUrl,
        source: "Historial",
      });
    });

    // 2. Recientes (si existen en comms o estado global)
    const rawRecents =
      (typeof comms !== "undefined" &&
        Array.isArray(comms.recentCalls) &&
        comms.recentCalls) ||
      (Array.isArray(window.DPPhoneRecentCalls) && window.DPPhoneRecentCalls) ||
      [];
    rawRecents.forEach((r) => {
      addEntry({
        name: r.name,
        number: r.number,
        avatarUrl: r.avatarUrl || r.avatar_url,
        source: "Reciente",
      });
    });

    // 3. Todos tus contactos guardados
    getAllContacts().forEach((c) => {
      addEntry({
        name: c.name,
        number: c.number,
        avatarUrl: c.avatarUrl || c.avatar_url,
        source: "Contacto",
      });
    });

    const allItems = Array.from(pool.values());
    if (!queryDigits) {
      return allItems;
    }

    return allItems.filter((item) => digitsOnly(item.number).includes(queryDigits));
  }

  function renderKeypadWithSuggestions() {
    const keys = [
      { digit: "1", letters: "" },
      { digit: "2", letters: "ABC" },
      { digit: "3", letters: "DEF" },
      { digit: "4", letters: "GHI" },
      { digit: "5", letters: "JKL" },
      { digit: "6", letters: "MNO" },
      { digit: "7", letters: "PQRS" },
      { digit: "8", letters: "TUV" },
      { digit: "9", letters: "WXYZ" },
      { digit: "*", letters: "" },
      { digit: "0", letters: "+" },
      { digit: "#", letters: "" },
    ];
    const suggestions = getKeypadSuggestions();

    return `
      <div class="tel-keypad-split">
        <section class="tel-keypad-main">
          <div class="tel-keypad-screen-box">
            <input type="tel" inputmode="tel" aria-label="Número de teléfono" id="tel-dial-inp" class="tel-keypad-display-input" value="${esc(telState.dialNumber)}" placeholder="Escribe o marca un número..." autocomplete="off" />
            <button type="button" class="hub-btn-xs" id="tel-dial-back-btn" title="Borrar dígito">${icon("backspace", "ui-icon")}</button>
          </div>

          <div class="tel-keypad-grid-full">
            ${keys.map((key) => `<button type="button" class="call-pad-key tel-keypad-key-lg" data-pad-k="${key.digit}" aria-label="Marcar ${key.digit}"><span>${key.digit}</span>${key.letters ? `<small>${key.letters}</small>` : ""}</button>`).join("")}
          </div>

          ${(() => {
            const latestFour = telState.callHistory.slice(0, 4);

            return `
              <div class="tel-pad-separator">
                <span>4 LLAMADOS MÁS RECIENTES</span>
              </div>

              <div class="tel-pad-recent-four-wrap">
                ${
                  latestFour.length
                    ? latestFour
                        .map((item) => {
                          const matchedCt = getAllContacts().find(
                            (c) => digitsOnly(c.number) === digitsOnly(item.number),
                          );
                          const resolvedName = matchedCt?.name || item.name || item.number;
                          const resolvedAvatar =
                            matchedCt?.avatarUrl ||
                            matchedCt?.avatar_url ||
                            item.avatarUrl ||
                            "";
                          const dirMeta = getCallDirectionMeta(item.dir);
                          const typeLabel = item.group
                            ? item.kind === "video"
                              ? "Videollamada grupal"
                              : "Llamada grupal"
                            : item.kind === "video"
                              ? "Videollamada"
                              : "Voz";

                          return `
                      <button type="button" class="tel-pad-recent-four-card" data-tel-pick-suggestion="${esc(item.number)}" data-tel-pick-name="${esc(resolvedName)}">
                        ${renderAvatar(resolvedName, item.number, resolvedAvatar)}
                        <div class="tel-pad-recent-four-main">
                          <strong>${esc(resolvedName)}</strong>
                          <span>${esc(item.number)}</span>
                        </div>
                        <div class="tel-pad-recent-four-meta">
                          <span class="tel-call-dir-row ${dirMeta.cls}">${icon(dirMeta.iconName, "ui-icon")}<span>${esc(typeLabel)}</span></span>
                          <small>${esc(item.time || "Reciente")}</small>
                        </div>
                      </button>
                    `;
                        })
                        .join("")
                    : `<div class="tel-empty-note">Sin llamados recientes.</div>`
                }
              </div>
            `;
          })()}
        </section>

        <aside class="tel-keypad-suggestions">
          <div class="tel-pane-head">
            <span class="hub-kicker">SUGERENCIAS (${suggestions.length})</span>
          </div>
          <div class="hub-stack">
            ${
              suggestions.length
                ? suggestions
                    .map(
                      (s) => `
                  <div class="hub-card-row tel-suggestion-row" data-tel-pick-suggestion="${esc(s.number)}" data-tel-pick-name="${esc(s.name)}">
                    <div class="tel-row-top-line">
                      <div class="tel-row-main">
                        ${renderAvatar(s.name, s.number, s.avatarUrl)}
                        <div class="tel-row-copy">
                          <strong>${esc(s.name)}</strong>
                          <span>${esc(s.number)} · ${esc(s.source)}</span>
                        </div>
                      </div>
                      ${renderEntryTopEditBtn({ number: s.number, name: s.name, avatarUrl: s.avatarUrl })}
                    </div>
                    ${renderEntryActions({ number: s.number, name: s.name, avatarUrl: s.avatarUrl })}
                  </div>
                `,
                    )
                    .join("")
                : `<div class="tel-empty-note">Sin coincidencias para "${esc(telState.dialNumber)}".</div>`
            }
          </div>
        </aside>
      </div>
    `;
  }

  function renderPhoneApp() {
    const sec = document.getElementById("dialer-app");
    if (!sec) return;

    const activeSim =
      telState.activeSimNumber || comms?.number || window.PhoneData?.sim_number || "SIN SIM";

    sec.innerHTML = `
      <header class="msg-top tel-topbar-3col ${telState.tab === "keypad" ? "tel-keypad-active" : ""}">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="dp-app-brand-badge">${icon("phone", "ui-icon")}</div>
          <div class="msg-title-wrap">
            <span class="hub-kicker">IFRUIT OS · TELÉFONO</span>
            <div class="msg-title-row">
              <h2>Teléfono</h2>
              <span class="hub-tag">${esc(activeSim)}</span>
            </div>
          </div>
        </div>

        <div class="msg-tabs tel-center-tabs">
          <button type="button" class="hub-chip ${telState.tab === "home" ? "active" : ""}" data-tel-t="home">
            ${icon("home", "ui-icon")}<span>Inicio</span>
          </button>
          <button type="button" class="hub-chip ${telState.tab === "keypad" ? "active" : ""}" data-tel-t="keypad">
            ${icon("dialpad", "ui-icon")}<span>Teclado</span>
          </button>
          <button type="button" class="hub-chip ${telState.tab === "voicemail" ? "active" : ""}" data-tel-t="voicemail">
            ${icon("microphone", "ui-icon")}<span>Buzón${(telState.voicemails || []).filter((v) => !v.is_listened).length ? ` (${(telState.voicemails || []).filter((v) => !v.is_listened).length})` : ""}</span>
          </button>
        </div>
      </header>

      ${
        telState.tab === "keypad"
          ? `<div class="tel-fullpage-wrap">${renderKeypadWithSuggestions()}</div>`
          : telState.tab === "voicemail"
            ? `<div class="tel-fullpage-wrap">${renderVoicemailPanel()}</div>`
            : `
          <div class="tel-home-3sections">
            <section class="call-stage-card tel-home-col">
              ${renderFavoritesBlock()}
              ${renderHistoryBlock()}
            </section>
            <section class="call-stage-card tel-home-col">
              ${renderContactsBlock()}
            </section>
            <section class="call-stage-card tel-home-col">
              ${renderBlockedBlock()}
            </section>
          </div>
        `
      }
    `;
  }

  function renderVoicemailPanel() {
    const list = Array.isArray(telState.voicemails) ? telState.voicemails : [];
    const itemsHtml = list.length
      ? list
          .map(
            (v) => `
        <div class="tel-vm-card ${v.is_listened ? "is-read" : "is-unread"}" data-vm-id="${esc(v.id)}">
          <div class="tel-vm-top">
            <div>
              <strong>${esc(v.display_name || v.from_number || "Desconocido")}</strong>
              <span class="tel-vm-num">${esc(v.from_number || "")}</span>
            </div>
            <div class="tel-vm-meta">
              <span>${v.duration ? `${v.duration}s` : "Buzón"}</span>
              <span class="tel-vm-badge">${v.is_listened ? "ESCUCHADO" : "NUEVO"}</span>
            </div>
          </div>
          ${v.message_text ? `<p class="tel-vm-text">${esc(v.message_text)}</p>` : ""}
          ${v.audio_url ? `<audio class="tel-vm-audio" controls preload="metadata" src="${esc(v.audio_url)}"></audio>` : ""}
          <div class="tel-vm-actions">
            ${!v.is_listened ? `<button type="button" class="tel-vm-btn" data-vm-listen="${esc(v.id)}">Marcar escuchado</button>` : ""}
            <button type="button" class="tel-vm-btn" data-tel-start-call="voice" data-tel-num="${esc(v.from_number || "")}" data-tel-name="${esc(v.display_name || v.from_number || "")}">Devolver llamada</button>
            <button type="button" class="tel-vm-btn" data-jump-msg-num="${esc(v.from_number || "")}" data-jump-msg-name="${esc(v.display_name || v.from_number || "")}">Mensaje</button>
            <button type="button" class="tel-vm-btn is-del" data-vm-del="${esc(v.id)}">Eliminar</button>
          </div>
        </div>`,
          )
          .join("")
      : `<div class="tel-vm-empty">No tienes mensajes en el buzón de voz.</div>`;

    return `
      <div class="tel-vm-wrap">
        <div class="tel-vm-compose">
          <div class="tel-vm-head">
            <strong>DEJAR MENSAJE EN BUZÓN DE VOZ</strong>
            <span>Se entrega aunque el contacto esté desconectado o sin respuesta</span>
          </div>
          <div class="tel-vm-form">
            <input type="text" id="tel-vm-to" class="tel-vm-inp" placeholder="Número destino (ej. 555-0190-210)" value="${esc(telState.vmTargetNumber || telState.targetNumber || "")}" autocomplete="off" />
            <input type="text" id="tel-vm-msg" class="tel-vm-inp" placeholder="Escribe tu mensaje de buzón de voz..." maxlength="380" autocomplete="off" />
            <button type="button" id="tel-vm-send" class="tel-vm-send-btn">Enviar buzón</button>
          </div>
        </div>
        <div class="tel-vm-list">${itemsHtml}</div>
      </div>
    `;
  }

  async function loadVoicemailsFromDatabase() {
    if (typeof commsCall !== "function") return;
    try {
      const res = await commsCall("getVoicemails", {});
      if (Array.isArray(res)) {
        telState.voicemails = res;
        const sec = document.getElementById("dialer-app");
        if (sec && !sec.hidden && telState.tab === "voicemail") {
          renderPhoneApp();
        }
      }
    } catch {}
  }

  function triggerCallSession({
    number,
    name,
    kind = "voice",
    group = false,
    avatarUrl = "",
  }) {
    const cleanNum = formatPhoneDigits(number) || String(number || "").trim();
    if (!cleanNum && !group) {
      renderPhoneApp();
      return;
    }

    if (!group && isBlocked(cleanNum)) {
      renderPhoneApp();
      return;
    }

    telState.targetNumber = cleanNum || telState.targetNumber;
    telState.targetName = name || cleanNum || "Grupo";
    telState.callType = kind === "video" ? "video" : "voice";
    telState.groupCall = Boolean(group);

    appendCallHistoryEntry({
      name: telState.targetName,
      number: telState.targetNumber,
      kind: telState.callType,
      group: telState.groupCall,
      dir: "outgoing",
      duration: "00:45",
      avatarUrl,
    });

    if (typeof comms !== "undefined" && typeof renderCallScreen === "function") {
      comms.call = {
        id: Date.now(),
        number: telState.targetNumber,
        name: telState.targetName,
        kind: telState.callType,
        group: telState.groupCall,
        state: "calling",
        since: Date.now(),
      };
      comms.callMinimized = false;
      renderCallScreen();
    }

    if (telState.callType === "video" && typeof nui === "function") {
      nui("cameraMode", { active: true }).catch(() => {});
    }

    if (typeof commsCall === "function") {
      commsCall("startCall", {
        number: telState.targetNumber,
        video: telState.callType === "video",
        group: telState.groupCall,
        participants: telState.groupMembersText,
      }).then((res) => {
        if (res && res.ok === false && (res.reason === "offline" || res.reason === "busy" || res.reason === "noanswer")) {
          telState.vmTargetNumber = telState.targetNumber;
          if (typeof showNotification === "function") {
            showNotification({
              appName: "Teléfono",
              icon: "microphone",
              title: "Sin respuesta · Buzón de voz",
              message: `${telState.targetName || telState.targetNumber} no está disponible. Puedes dejar un mensaje en Buzón.`,
            });
          }
        }
      }).catch(() => {});
    }

    const modeText = telState.groupCall
      ? telState.callType === "video"
        ? "Videollamada grupal iniciada"
        : "Llamada grupal iniciada"
      : telState.callType === "video"
        ? "Videollamada iniciada"
        : "Llamada iniciada";

    renderPhoneApp();
  }

  function appendDialChar(ch) {
    const cur = telState.dialNumber || "";
    telState.dialNumber = `${cur}${ch}`;
    telState.targetNumber = telState.dialNumber;
    telState.targetName = "";
    renderPhoneApp();
    const dialInp = document.getElementById("tel-dial-inp");
    if (dialInp) {
      dialInp.focus();
      dialInp.setSelectionRange(dialInp.value.length, dialInp.value.length);
    }
  }

  function bindPhone() {
    const sec = document.getElementById("dialer-app");
    if (!sec || sec.dataset.bound) return;
    sec.dataset.bound = "1";

    window.addEventListener("message", ({ data }) => {
      if (data?.action === "newVoicemail" && data?.data) {
        telState.voicemails = [data.data, ...(telState.voicemails || [])];
        if (!sec.hidden) renderPhoneApp();
      }
      if (data?.action === "callUpdate" && data?.data?.state === "ended") {
        telState.muted = false;
        loadVoicemailsFromDatabase();
        if (!sec.hidden) renderPhoneApp();
      }
    });

    loadVoicemailsFromDatabase();

    window.addEventListener("dp-phone-profile-updated", (event) => {
      telState.ownerProfile = event.detail || window.DP_PHONE_PROFILE?.get();
      if (!sec.hidden) renderPhoneApp();
    });

    window.addEventListener("dp-phone-contact-updated", (event) => {
      const contact = event.detail;
      if (contact?.deleted) {
        setAllContacts(
          getAllContacts().filter((item) => String(item.id) !== String(contact.id)),
        );
      } else if (contact?.number) {
        const normalized = normalizeDbContactRow(contact);
        const contacts = getAllContacts().filter(
          (item) =>
            String(item.id) !== String(normalized.id) &&
            digitsOnly(item.number) !== digitsOnly(normalized.number),
        );
        contacts.push(normalized);
        setAllContacts(contacts);
      }
      if (!sec.hidden) renderPhoneApp();
    });

    window.addEventListener("keydown", (e) => {
      if (sec.hidden || telState.tab !== "keypad") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isOtherInput =
        (activeTag === "input" || activeTag === "textarea") &&
        document.activeElement?.id !== "tel-dial-inp";
      if (isOtherInput) return;

      if (/^[0-9*#]$/.test(e.key)) {
        if (document.activeElement?.id !== "tel-dial-inp") {
          e.preventDefault();
          appendDialChar(e.key);
        }
      } else if (e.key === "Backspace" && document.activeElement?.id !== "tel-dial-inp") {
        e.preventDefault();
        const cur = telState.dialNumber || "";
        telState.dialNumber = cur.slice(0, -1);
        telState.targetNumber = telState.dialNumber;
        renderPhoneApp();
      } else if (e.key === "Enter" && document.activeElement?.id === "tel-dial-inp") {
        e.preventDefault();
        triggerCallSession({
          number: telState.dialNumber || telState.targetNumber,
          name: telState.targetName,
          kind: telState.callType,
          group: telState.groupCall,
        });
      }
    });

    window.addEventListener("message", async (event) => {
      const { action, data } = event.data || {};
      if (action === "simChanged" || action === "openPhone") {
        if (action === "simChanged") {
          telState.activeSimNumber = data?.sim_number || "";
          if (typeof comms !== "undefined") {
            comms.number = data?.sim_number || null;
          }
        }
        await loadContactsFromDatabase();
        if (!sec.hidden) {
          renderPhoneApp();
        }
      }
    });

    sec.addEventListener("input", (e) => {
      if (e.target.id === "tel-home-search-inp") {
        telState.homeSearch = e.target.value;
        renderPhoneApp();
        const reinp = sec.querySelector("#tel-home-search-inp");
        if (reinp) {
          reinp.focus();
          reinp.setSelectionRange(reinp.value.length, reinp.value.length);
        }
      } else if (e.target.id === "tel-dial-inp") {
        telState.dialNumber = e.target.value;
        telState.targetNumber = e.target.value;
        telState.targetName = "";
        renderPhoneApp();
        const reinp = sec.querySelector("#tel-dial-inp");
        if (reinp) {
          reinp.focus();
          reinp.setSelectionRange(reinp.value.length, reinp.value.length);
        }
      } else if (e.target.id === "tel-search-inp") {
        telState.contactSearch = e.target.value;
        renderPhoneApp();
        const reinp = sec.querySelector("#tel-search-inp");
        if (reinp) {
          reinp.focus();
          reinp.setSelectionRange(reinp.value.length, reinp.value.length);
        }
      } else if (e.target.id === "tel-block-inp") {
        telState.blockedInput = e.target.value;
      } else if (e.target.id === "tel-group-members-inp") {
        telState.groupMembersText = e.target.value;
        if (e.target.value.trim()) telState.groupCall = true;
      } else if (telState.editingContact) {
        if (e.target.id === "tel-ct-name") telState.editingContact.name = e.target.value;
        if (e.target.id === "tel-ct-number") telState.editingContact.number = e.target.value;
        if (e.target.id === "tel-ct-avatar")
          telState.editingContact.avatarUrl = e.target.value;
        if (e.target.id === "tel-ct-note") telState.editingContact.note = e.target.value;
        if (e.target.id === "tel-ct-email") telState.editingContact.email = e.target.value;
        if (e.target.id === "tel-ct-address") telState.editingContact.address = e.target.value;
      }
    });

    sec.addEventListener("submit", async (e) => {
      if (e.target.id !== "tel-contact-form") return;
      e.preventDefault();
      const ed = telState.editingContact;
      if (!ed) return;
      const nameVal = (sec.querySelector("#tel-ct-name")?.value ?? ed.name).trim();
      const numVal = formatPhoneDigits(
        sec.querySelector("#tel-ct-number")?.value ?? ed.number,
      );
      const avVal = (sec.querySelector("#tel-ct-avatar")?.value ?? ed.avatarUrl).trim();
      const noteVal = (sec.querySelector("#tel-ct-note")?.value ?? ed.note).trim();
      const emailVal = (sec.querySelector("#tel-ct-email")?.value ?? ed.email ?? "").trim();
      const addressVal = (
        sec.querySelector("#tel-ct-address")?.value ??
        ed.address ??
        ""
      ).trim();

      if (!numVal) {
        renderPhoneApp();
        return;
      }

      await persistContactChange({
        id: ed.id,
        name: nameVal || numVal,
        number: numVal,
        avatarUrl: avVal,
        note: noteVal,
        email: emailVal,
        address: addressVal,
      });
      telState.editingContact = null;
      telState.targetNumber = numVal;
      telState.targetName = nameVal || numVal;
      renderPhoneApp();
    });

    sec.addEventListener("click", async (e) => {
      const tabBtn = e.target.closest("[data-tel-t]");
      if (tabBtn) {
        telState.tab = tabBtn.dataset.telT || "home";
        if (telState.tab === "home") {
          await loadContactsFromDatabase();
        }
        renderPhoneApp();
        if (telState.tab === "keypad") {
          setTimeout(() => document.getElementById("tel-dial-inp")?.focus(), 10);
        }
        return;
      }

      const actionsToggle = e.target.closest("[data-tel-actions-toggle]");
      if (actionsToggle) {
        const controls = actionsToggle.closest(".tel-entry-controls");
        const menu = controls?.querySelector(".tel-actions-menu");
        if (!menu) return;
        const shouldOpen = menu.hidden;
        sec.querySelectorAll(".tel-actions-menu").forEach((item) => {
          item.hidden = true;
        });
        sec.querySelectorAll("[data-tel-actions-toggle]").forEach((button) => {
          button.setAttribute("aria-expanded", "false");
        });
        menu.hidden = !shouldOpen;
        actionsToggle.setAttribute("aria-expanded", String(!shouldOpen));
        return;
      }

      if (!e.target.closest(".tel-entry-controls")) {
        sec.querySelectorAll(".tel-actions-menu").forEach((item) => {
          item.hidden = true;
        });
        sec.querySelectorAll("[data-tel-actions-toggle]").forEach((button) => {
          button.setAttribute("aria-expanded", "false");
        });
      }

      const toggleGroupBtn = e.target.closest("[data-tel-toggle-group]");
      if (toggleGroupBtn) {
        const bucket = toggleGroupBtn.dataset.telToggleGroup;
        if (bucket) {
          const nextCollapsed = !Boolean(telState.collapsedGroups?.[bucket]);
          telState.collapsedGroups = {
            ...(telState.collapsedGroups || {}),
            [bucket]: nextCollapsed,
          };
          savePersistedLists();
          renderPhoneApp();
        }
        return;
      }

      const histFilterBtn = e.target.closest("[data-hist-filter]");
      if (histFilterBtn) {
        telState.historyFilter = histFilterBtn.dataset.histFilter || "all";
        telState.historyLimit = PAGE_SIZE;
        renderPhoneApp();
        return;
      }

      const shareLocBtn = e.target.closest("[data-tel-share-loc]");
      if (shareLocBtn) {
        await shareLocationWithEntry(shareLocBtn.dataset.telName, shareLocBtn.dataset.telNum);
        renderPhoneApp();
        return;
      }

      const shareBtn = e.target.closest("[data-tel-share]");
      if (shareBtn) {
        await sharePhoneEntry(shareBtn.dataset.telName, shareBtn.dataset.telNum);
        renderPhoneApp();
        return;
      }

      const favToggle = e.target.closest("[data-tel-toggle-fav]");
      if (favToggle) {
        toggleFavoriteNumber(favToggle.dataset.telToggleFav);
        renderPhoneApp();
        return;
      }

      const spamToggle = e.target.closest("[data-tel-toggle-spam]");
      if (spamToggle) {
        toggleSpamNumber(spamToggle.dataset.telToggleSpam);
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-clear-history-btn")) {
        telState.callHistory = [];
        savePersistedLists();
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-load-more-history")) {
        telState.historyLimit += PAGE_SIZE;
        renderPhoneApp();
        return;
      }

      const padK = e.target.closest("[data-pad-k]");
      if (padK) {
        appendDialChar(padK.dataset.padK);
        return;
      }

      if (e.target.closest("#tel-dial-back-btn")) {
        const cur = telState.dialNumber || "";
        telState.dialNumber = cur.slice(0, -1);
        telState.targetNumber = telState.dialNumber;
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-clear-dial-btn")) {
        telState.dialNumber = "";
        telState.targetNumber = "";
        telState.targetName = "";
        renderPhoneApp();
        return;
      }

      const sugRow = e.target.closest("[data-tel-pick-suggestion]");
      if (sugRow && !e.target.closest("button")) {
        const sugNum = sugRow.dataset.telPickSuggestion || "";
        const sugName = sugRow.dataset.telPickName || "";
        telState.dialNumber = sugNum;
        telState.targetNumber = sugNum;
        telState.targetName = sugName;
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-dial-call-btn")) {
        triggerCallSession({
          number: telState.dialNumber || telState.targetNumber,
          name: telState.targetName,
          kind: "voice",
          group: telState.groupCall,
        });
        return;
      }

      if (e.target.closest("#tel-dial-video-btn")) {
        triggerCallSession({
          number: telState.dialNumber || telState.targetNumber,
          name: telState.targetName,
          kind: "video",
          group: telState.groupCall,
        });
        return;
      }

      if (e.target.closest("#tel-dial-msg-btn")) {
        window.DP_HUB_BRIDGE?.openMessageWith?.({
          number: telState.dialNumber || telState.targetNumber,
          name: telState.targetName,
        });
        return;
      }

      if (e.target.closest("#tel-save-dialed-btn")) {
        telState.tab = "home";
        telState.editingContact = {
          id: null,
          name: "",
          number: formatPhoneDigits(telState.dialNumber || telState.targetNumber),
          avatarUrl: "",
          note: "",
        };
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-cancel-edit")) {
        telState.editingContact = null;
        renderPhoneApp();
        return;
      }

      const delBtn = e.target.closest("#tel-delete-contact");
      if (delBtn) {
        const ctId = delBtn.dataset.ctId;
        await persistContactChange({ id: ctId }, true);
        telState.editingContact = null;
        renderPhoneApp();
        return;
      }

      const editBtn = e.target.closest("[data-tel-edit-entry]");
      if (editBtn) {
        const number =
          formatPhoneDigits(editBtn.dataset.telNum) || editBtn.dataset.telNum || "";
        const contact = getAllContacts().find(
          (item) =>
            (editBtn.dataset.telId && String(item.id) === editBtn.dataset.telId) ||
            digitsOnly(item.number) === digitsOnly(number),
        );
        const fallbackName = editBtn.dataset.telName || "";
        await window.DP_PHONE_PROFILE?.openEditor(
          {
            ...(contact || {}),
            id: contact?.id ?? (editBtn.dataset.telId || null),
            name: contact?.name || fallbackName,
            number: contact?.number || number,
            avatarUrl:
              contact?.avatarUrl || contact?.avatar_url || editBtn.dataset.telAv || "",
            email: contact?.email || "",
            address: contact?.address || "",
          },
          { isSelf: false },
        );
        return;
      }

      if (e.target.closest("[data-open-self-profile]")) {
        window.DP_PHONE_PROFILE?.openDetails(null, { isSelf: true });
        return;
      }

      const pickCtRow = e.target.closest("[data-tel-pick-ct]");
      if (pickCtRow && !e.target.closest("button")) {
        const ct = getAllContacts().find(
          (c) => String(c.id) === String(pickCtRow.dataset.telPickCt),
        );
        if (ct) {
          telState.selectedContactId = ct.id;
          telState.targetNumber = ct.number || "";
          telState.targetName = ct.name || "";
          window.DP_PHONE_PROFILE?.openDetails(ct, { isSelf: false });
        }
        return;
      }

      const startCallBtn = e.target.closest("[data-tel-start-call]");
      if (startCallBtn) {
        triggerCallSession({
          number: startCallBtn.dataset.telNum || "",
          name: startCallBtn.dataset.telName || "",
          kind: startCallBtn.dataset.telStartCall || "voice",
          group: false,
          avatarUrl: startCallBtn.dataset.telAv || "",
        });
        return;
      }

      const toggleBlkSel = e.target.closest("[data-tel-toggle-block-selected]");
      if (toggleBlkSel) {
        toggleBlockNumber(toggleBlkSel.dataset.telNum, toggleBlkSel.dataset.telName);
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-block-add-btn")) {
        const inputEl = sec.querySelector("#tel-block-inp");
        const raw =
          (inputEl ? inputEl.value : telState.blockedInput) || telState.targetNumber || "";
        const trimmed = raw.trim();
        if (!trimmed) {
          renderPhoneApp();
          return;
        }
        const matchedContact = getAllContacts().find(
          (c) =>
            digitsOnly(c.number) === digitsOnly(trimmed) ||
            String(c.name || "")
              .trim()
              .toLowerCase() === trimmed.toLowerCase(),
        );
        const targetNum = matchedContact?.number || trimmed;
        const targetName = matchedContact?.name || "";
        toggleBlockNumber(targetNum, targetName);
        telState.blockedInput = "";
        renderPhoneApp();
        return;
      }

      const unblockBtn = e.target.closest("[data-tel-unblock]");
      if (unblockBtn) {
        toggleBlockNumber(unblockBtn.dataset.telUnblock);
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-btn-toggle-group")) {
        telState.groupCall = !telState.groupCall;
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#call-btn-mute")) {
        telState.muted = !telState.muted;
        if (typeof nui === "function") {
          nui("callSetMute", { muted: telState.muted }).catch(() => {});
        }
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#call-btn-cam")) {
        telState.frontCam = !telState.frontCam;
        if (typeof nui === "function") {
          nui("cameraFacing", { facing: telState.frontCam ? "front" : "back" }).catch(() => {});
        }
        renderPhoneApp();
        return;
      }

      const vmListen = e.target.closest("[data-vm-listen]");
      if (vmListen) {
        const vmId = Number(vmListen.dataset.vmListen);
        commsCall("markVoicemailListened", { id: vmId }).catch(() => {});
        const item = (telState.voicemails || []).find((v) => Number(v.id) === vmId);
        if (item) item.is_listened = true;
        renderPhoneApp();
        return;
      }

      const vmDel = e.target.closest("[data-vm-del]");
      if (vmDel) {
        const vmId = Number(vmDel.dataset.vmDel);
        commsCall("deleteVoicemail", { id: vmId }).catch(() => {});
        telState.voicemails = (telState.voicemails || []).filter((v) => Number(v.id) !== vmId);
        renderPhoneApp();
        return;
      }

      if (e.target.closest("#tel-vm-send")) {
        const toNum = sec.querySelector("#tel-vm-to")?.value.trim() || "";
        const msgTxt = sec.querySelector("#tel-vm-msg")?.value.trim() || "";
        if (!toNum || !msgTxt) return;
        commsCall("saveVoicemail", { toNumber: toNum, text: msgTxt, duration: Math.max(4, Math.ceil(msgTxt.length / 10)) })
          .then((res) => {
            if (res && res.ok) {
              const inp = sec.querySelector("#tel-vm-msg");
              if (inp) inp.value = "";
              if (typeof showNotification === "function") {
                showNotification({ appName: "Buzón de voz", icon: "check", title: "Buzón enviado", message: `Mensaje guardado en el buzón de ${toNum}.` });
              }
            }
          })
          .catch(() => {});
        return;
      }

      const jumpMsg = e.target.closest("[data-jump-msg-num]");
      if (jumpMsg) {
        window.DP_HUB_BRIDGE?.openMessageWith?.({
          number: jumpMsg.dataset.jumpMsgNum || telState.targetNumber,
          name: jumpMsg.dataset.jumpMsgName || telState.targetName,
        });
      }
    });
  }

  window.DP_HUB_BRIDGE = Object.assign(window.DP_HUB_BRIDGE || {}, {
    isProfileFavorite(number) {
      return isFavoriteNumber(number);
    },
    isProfileBlocked(number) {
      return isBlocked(number);
    },
    toggleProfileFavorite(number) {
      toggleFavoriteNumber(number);
      renderPhoneApp();
      return isFavoriteNumber(number);
    },
    toggleProfileBlock(number, name) {
      toggleBlockNumber(number, name);
      renderPhoneApp();
      return isBlocked(number);
    },
    openCallWith({ number, name, video }) {
      loadPersistedLists();
      loadContactsFromDatabase();
      if (number) {
        telState.targetNumber = formatPhoneDigits(number) || number;
        telState.dialNumber = telState.targetNumber;
      }
      if (name !== undefined) telState.targetName = name;
      if (typeof video === "boolean") {
        telState.callType = video ? "video" : "voice";
      }
      telState.tab = "keypad";
      showMainView();
      bindPhone();
      renderPhoneApp();
    },
    async openContactEditor({ number, name }) {
      await loadContactsFromDatabase();
      const formattedNum = formatPhoneDigits(number) || String(number || "").trim();
      const existing = getAllContacts().find(
        (c) => digitsOnly(c.number) === digitsOnly(formattedNum),
      );
      await window.DP_PHONE_PROFILE?.openEditor(
        existing || {
          name: name && name !== formattedNum ? name : "",
          number: formattedNum,
        },
        { isSelf: false },
      );
    },
  });

  const openPhoneApp = async () => {
    loadPersistedLists();
    showMainView();
    bindPhone();
    renderPhoneApp();
    await loadContactsFromDatabase();
    renderPhoneApp();
  };

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = openPhoneApp;
  window.DP_APP_HANDLERS.contacts = async () => {
    loadPersistedLists();
    telState.tab = "home";
    showMainView();
    bindPhone();
    renderPhoneApp();
    await loadContactsFromDatabase();
    renderPhoneApp();
  };
})();
