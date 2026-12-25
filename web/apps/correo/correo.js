// ==========================================================================
// DP-PHONE · APP CORREO (DP-MAIL · ASOCIADO AL IMEI, MULTICUENTA, PLANTILLAS)
// ==========================================================================
(window.DESKTOP_APPS ||= []).push({
  id: "mail",
  cat: "Comunicación",
  name: "Correo",
  icon: "mail",
  c: ["#6cc0ff", "#2563d6"],
  desc: "Buzón @dpmail.com multicuenta con adjuntos de Archivos y Galería",
  size: 250,
});

(() => {
  const DOMAIN = "@dpmail.com";
  const FILES_STORAGE_PREFIX = "dpPhone.filesApp.v2.";
  const BANNED_TERMS = [
    "puta","puto","puton","putita","hijoep","hijodeputa","hdp","gilipollas","cabron","cabrona",
    "maricon","marica","subnormal","retrasado","imbecil","idiota","estupido","pendejo","pendeja",
    "chinga","chingar","verga","polla","cono","joder","follar","zorra","perra","malparido",
    "gonorrea","culero","boludo","pelotudo","forro","mierda","carajo","bastardo","tarado","baboso",
    "capullo","mamaguevo","mamon","ojete","chupapollas","comepinga","pinga","pichula","weon","conchetumare",
    "fuck","fucker","fucking","shit","bitch","asshole","bastard","dick","cock","pussy","cunt",
    "whore","slut","faggot","fag","nigger","nigga","retard","motherfucker","bullshit","wanker",
    "twat","prick","bollocks","douche","crap","kys","nazi","hitler",
    "putain","merde","salope","connard","encule","fdp","porra","caralho","fodase","buceta","viado",
    "vaffanculo","stronzo","cazzo","puttana","coglione","scheisse","arschloch","hurensohn","fotze","wichser",
  ];

  function containsProfanity(str) {
    const clean = String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/0/g, "o")
      .replace(/1/g, "i")
      .replace(/3/g, "e")
      .replace(/4/g, "a")
      .replace(/5/g, "s")
      .replace(/7/g, "t")
      .replace(/[^a-z]/g, "");
    if (!clean) return false;
    return BANNED_TERMS.some((term) => clean.includes(term));
  }

  const BUILTIN_TEMPLATES = [
    {
      id: "builtin_blank",
      name: "En blanco",
      subject: "",
      body: "",
      builtin: true,
    },
    {
      id: "builtin_letter",
      name: "Carta",
      subject: "Comunicación formal",
      body: "Estimado/a [Nombre],\n\nMe pongo en contacto con usted para informarle sobre el siguiente asunto:\n\n[Escribe aquí el desarrollo de la carta]\n\nQuedo a su entera disposición para cualquier aclaración.\n\nAtentamente,\n[Tu Nombre]",
      builtin: true,
    },
    {
      id: "builtin_report",
      name: "Informe",
      subject: "Informe de situación · [Fecha]",
      body: "INFORME OFICIAL\n==============================\nFecha: [Fecha]\nResponsable: [Tu Nombre]\nAsunto: [Resumen]\n\n1. ANTECEDENTES\n[Detalle inicial]\n\n2. HALLAZGOS / ACTUACIÓN\n[Detalle de hechos]\n\n3. CONCLUSIONES Y SIGUIENTES PASOS\n[Acciones recomendadas]",
      builtin: true,
    },
    {
      id: "builtin_contract",
      name: "Contrato",
      subject: "Propuesta de contrato · [Servicio/Bien]",
      body: "ACUERDO / CONTRATO PRIVADO\n==============================\nEntre [Parte A] y [Parte B], en la ciudad de Los Santos.\n\nCLÁUSULAS:\n1. Objeto del acuerdo: [Descripción]\n2. Importe y forma de pago: $[Cantidad]\n3. Duración y condiciones: [Plazo]\n\nAl responder a este correo confirmando conformidad, ambas partes aceptan los términos descritos.",
      builtin: true,
    },
    {
      id: "builtin_minutes",
      name: "Acta de reunión",
      subject: "Acta de reunión · [Equipo/Empresa]",
      body: "ACTA DE REUNIÓN\n==============================\nFecha y hora: [Fecha]\nAsistentes: [Lista de asistentes]\n\nORDEN DEL DÍA:\n- Punto 1: [Tema]\n- Punto 2: [Tema]\n\nACUERDOS TOMADOS:\n1. [Acuerdo y responsable]\n2. [Acuerdo y responsable]\n\nPróxima reunión: [Fecha]",
      builtin: true,
    },
  ];

  const TYPE_LABELS = {
    personal: "Personal",
    company: "Empresa",
  };

  const mailState = {
    bootstrapped: false,
    bootstrappedImei: null,
    loading: false,
    authenticated: false,
    authMode: "register", // 'register' | 'login'
    addingAccount: false,
    authError: "",
    registerType: "personal",
    sessions: [],
    activeAccount: null,
    messages: [],
    contacts: [],
    gallery: [],
    templates: [],
    folder: "inbox", // 'inbox' | 'sent' | 'drafts' | 'starred' | 'trash' | 'contacts' | 'templates'
    search: "",
    selectedBoxId: null,
    selectedTemplateId: null,
    replyOpenForBoxId: null,
    replyBody: "",
    replyAttachments: [],
    attachTarget: "compose", // 'compose' | 'reply'
    composeOpen: false,
    compose: {
      draftBoxId: null,
      recipients: [],
      subject: "",
      body: "",
      attachments: [],
      templateLabel: "Plantillas",
    },
    modal: null, // null | 'accounts' | 'pick_contacts' | 'pick_gallery' | 'pick_files' | 'view_doc' | 'save_tpl' | 'lightbox'
    modalData: null,
  };

  function getImei() {
    return window.PhoneData?.imei ? String(window.PhoneData.imei) : "DEV_IMEI_001";
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDateShort(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${dd}/${mm} ${hh}:${mi}`;
  }

  function getArchivosDocuments() {
    try {
      const raw = localStorage.getItem(`${FILES_STORAGE_PREFIX}${getImei()}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.files)) return parsed.files;
      }
    } catch {}
    return [
      {
        id: "doc_demo_1",
        title: "Contrato de Arrendamiento Vinewood",
        code: "CNT-2026-01",
        type: "contract",
        content: "Contrato oficial de arrendamiento de vivienda en Vinewood Hills.",
      },
      {
        id: "doc_demo_2",
        title: "Informe Técnico Taller Benny's",
        code: "INF-884",
        type: "pdf",
        content: "Revisión completa de frenos, turbo y suspensión deportiva.",
      },
    ];
  }

  function saveDocumentToArchivos(att) {
    try {
      const key = `${FILES_STORAGE_PREFIX}${getImei()}`;
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : { folders: [{ id: "general", name: "General" }], files: [], printedHistory: [] };
      parsed.files = Array.isArray(parsed.files) ? parsed.files : [];
      parsed.files.unshift({
        id: "doc_mail_" + Date.now(),
        folderId: "general",
        title: att.title || "Documento recibido por Correo",
        code: att.code || "MAIL-DOC",
        type: att.docType || "doc",
        status: "final",
        archived: false,
        updatedAt: new Date().toISOString(),
        content: att.content || "(Sin contenido de texto)",
      });
      localStorage.setItem(key, JSON.stringify(parsed));
      if (typeof showNotification === "function") {
        showNotification({
          appName: "Archivos",
          icon: "folder",
          title: "Documento guardado",
          message: `"${att.title}" se guardó en tu app Archivos.`,
          duration: 3000,
        });
      }
    } catch {}
  }

  function buildWebPreviewDemoState() {
    return {
      ok: true,
      authenticated: true,
      sessions: [
        {
          sessionId: 1,
          accountId: 101,
          email: "alex.vance@dpmail.com",
          displayName: "Alex Vance",
          accountType: "personal",
          isActive: true,
        },
        {
          sessionId: 2,
          accountId: 102,
          email: "direccion.lspd@dpmail.com",
          displayName: "Dirección LSPD",
          accountType: "company",
          isActive: false,
        },
      ],
      activeAccount: {
        accountId: 101,
        email: "alex.vance@dpmail.com",
        displayName: "Alex Vance",
        accountType: "personal",
      },
      messages: [
        {
          boxId: 1,
          messageId: 1,
          folder: "inbox",
          isRead: false,
          isStarred: true,
          senderEmail: "ayuntamiento@dpmail.com",
          senderName: "Ayuntamiento de Los Santos",
          senderType: "company",
          recipients: ["alex.vance@dpmail.com"],
          subject: "Adjunto · Resolución de licencia comercial aprobada",
          body: "Estimado Alex Vance,\n\nAdjuntamos el documento oficial con la resolución favorable de su solicitud comercial en Los Santos.\n\nPuede guardar el documento directamente en su app de Archivos para imprimirlo cuando lo necesite.\n\nAtentamente,\nAyuntamiento de Los Santos",
          attachments: [
            {
              kind: "document",
              title: "Resolución Licencia Comercial #2026-88",
              code: "AYTO-2026-88",
              docType: "pdf",
              content: "RESOLUCIÓN FAVORABLE\nTitular: Alex Vance\nEstado: Aprobada y vigente.",
            },
            {
              kind: "media",
              title: "Sede Ayuntamiento LS",
              url: "images/backgrounds/bg_0.webp",
            },
          ],
          isDraft: false,
          createdAt: new Date(Date.now() - 1200000).toISOString(),
        },
        {
          boxId: 2,
          messageId: 2,
          folder: "inbox",
          isRead: true,
          isStarred: false,
          senderEmail: "elena.morales@dpmail.com",
          senderName: "Elena Morales",
          senderType: "personal",
          recipients: ["alex.vance@dpmail.com"],
          subject: "Fotos de la reunión en Vinewood",
          body: "¡Hola Alex!\n\nTe paso las capturas de ayer y el acta resumida para que la revises antes del viernes.\n\nUn saludo,\nElena",
          attachments: [
            {
              kind: "media",
              title: "Atardecer Vinewood",
              url: "images/backgrounds/bg_2.webp",
            },
          ],
          isDraft: false,
          createdAt: new Date(Date.now() - 7200000).toISOString(),
        },
        {
          boxId: 3,
          messageId: 3,
          folder: "sent",
          isRead: true,
          isStarred: false,
          senderEmail: "alex.vance@dpmail.com",
          senderName: "Alex Vance",
          senderType: "personal",
          recipients: ["soporte@dpmail.com"],
          subject: "Confirmación de alta de cuenta corporativa",
          body: "Hola equipo de soporte,\n\nConfirmo que la cuenta corporativa ha quedado vinculada correctamente al dispositivo.",
          attachments: [],
          isDraft: false,
          createdAt: new Date(Date.now() - 18000000).toISOString(),
        },
        {
          boxId: 4,
          messageId: 4,
          folder: "drafts",
          isRead: true,
          isStarred: false,
          senderEmail: "alex.vance@dpmail.com",
          senderName: "Alex Vance",
          senderType: "personal",
          recipients: ["elena.morales@dpmail.com"],
          subject: "Borrador · Propuesta de colaboración",
          body: "Hola Elena, te dejo el borrador pendiente de adjuntar el contrato definitivo...",
          attachments: [],
          isDraft: true,
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
      ],
      contacts: [
        { id: 1, name: "Elena Morales", number: "555-0142", email: "elena.morales@dpmail.com" },
        { id: 2, name: "Ayuntamiento LS", number: "555-0100", email: "ayuntamiento@dpmail.com" },
        { id: 3, name: "Soporte iFruit", number: "555-0999", email: "soporte@dpmail.com" },
      ],
      gallery: [
        { id: 1, image_url: "images/backgrounds/bg_0.webp", date_label: "Hoy 20:15" },
        { id: 2, image_url: "images/backgrounds/bg_2.webp", date_label: "Hoy 18:40" },
        { id: 3, image_url: "images/backgrounds/bg_5.webp", date_label: "Ayer 22:10" },
      ],
      templates: [
        {
          id: 901,
          name: "Confirmación de turno",
          subject: "Confirmación de asistencia · Turno",
          body: "Hola equipo,\n\nConfirmo mi disponibilidad para el turno programado.\n\nUn saludo.",
        },
      ],
    };
  }

  async function mailNui(action, payload = {}) {
    const resName = typeof GetParentResourceName === "function" ? GetParentResourceName() : "DP-Phone";
    try {
      const resp = await fetch(`https://${resName}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify({ imei: getImei(), ...payload }),
      });
      const json = await resp.json();
      if (json && typeof json === "object" && "authenticated" in json) {
        return json;
      }
      if (action === "mailBootstrap" && window.DP_MAIL_PREVIEW_MODE) {
        if (window.DP_MAIL_PREVIEW_MODE === "auth") {
          return { ok: true, authenticated: false, sessions: [], messages: [], contacts: [], gallery: [], templates: [] };
        }
        return buildWebPreviewDemoState();
      }
      return json || { ok: false, message: "Sin respuesta del servidor." };
    } catch {
      if (action === "mailBootstrap") {
        return buildWebPreviewDemoState();
      }
      return { ok: false, message: "No se pudo conectar con el servidor." };
    }
  }

  function applyServerPayload(res) {
    if (!res || !res.ok) return;
    mailState.authenticated = Boolean(res.authenticated);
    mailState.sessions = Array.isArray(res.sessions) ? res.sessions : [];
    mailState.activeAccount = res.activeAccount || null;
    mailState.messages = Array.isArray(res.messages) ? res.messages : [];
    mailState.contacts = Array.isArray(res.contacts) ? res.contacts : [];
    mailState.gallery = Array.isArray(res.gallery) ? res.gallery : [];
    mailState.templates = Array.isArray(res.templates) ? res.templates : [];
    if (mailState.authenticated) {
      mailState.addingAccount = false;
    }
    if (mailState.selectedBoxId && !mailState.messages.some((m) => m.boxId === mailState.selectedBoxId)) {
      mailState.selectedBoxId = null;
    }
    const unread = mailState.messages.filter((m) => m.folder === "inbox" && !m.isRead).length;
    window.DPPhoneUnreadMailCount = unread;
  }

  function getFilteredMessages() {
    const q = mailState.search.trim().toLowerCase();
    return mailState.messages.filter((m) => {
      if (mailState.folder === "starred") {
        if (!m.isStarred || m.folder === "trash") return false;
      } else if (m.folder !== mailState.folder) {
        return false;
      }
      if (!q) return true;
      const hay = `${m.subject} ${m.senderEmail} ${m.senderName} ${(m.recipients || []).join(" ")} ${m.body}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function getAllTemplates() {
    return [
      ...BUILTIN_TEMPLATES,
      ...mailState.templates.map((t) => ({ ...t, builtin: false })),
    ];
  }

  function renderAuthView() {
    const isRegister = mailState.authMode === "register";
    return `
      <header class="mail-topbar">
        <div class="mail-brand">
          <div class="mail-brand-badge" data-iconify="mail"></div>
          <div class="mail-brand-copy">
            <span class="mail-eyebrow">IFRUIT OS · DP-MAIL</span>
            <div class="mail-title-row">
              <h2>Correo Electrónico</h2>
            </div>
          </div>
        </div>
        ${
          mailState.authenticated && mailState.addingAccount
            ? `<div class="mail-topbar-actions">
                <button type="button" class="mail-btn" data-mail-action="cancel-add-account">
                  <span data-iconify="arrow-left"></span> Volver al buzón
                </button>
              </div>`
            : ""
        }
      </header>
      <div class="mail-auth-wrap">
        <form class="mail-auth-card" id="mail-auth-form" autocomplete="off">
          <div class="mail-auth-head">
            <div class="mail-brand-badge" data-iconify="${isRegister ? "user-plus" : "log-in"}"></div>
            <div>
              <h3>${isRegister ? "Crear cuenta @dpmail.com" : "Iniciar sesión en Correo"}</h3>
              <p>${
                isRegister
                  ? "Crea tu buzón personal, de empresa o grupal vinculado a este dispositivo."
                  : "Accede con tu dirección @dpmail.com y contraseña."
              }</p>
            </div>
          </div>

          ${mailState.authError ? `<div class="mail-auth-error">${esc(mailState.authError)}</div>` : ""}

          ${
            isRegister
              ? `
            <div class="mail-field">
              <label>Dirección de correo</label>
              <div class="mail-email-group" id="mail-reg-user-group">
                <input type="text" id="mail-reg-user" placeholder="tunombrecompleto (mín. 10)" maxlength="36" autocomplete="username" required />
                <span class="mail-email-suffix">${DOMAIN}</span>
              </div>
              <div class="mail-field-error" id="mail-err-reg-user"></div>
            </div>

            <div class="mail-field">
              <label>Tipo de cuenta</label>
              <div class="mail-type-selector">
                ${["personal", "company"]
                  .map(
                    (t) => `<button type="button" class="mail-type-opt ${mailState.registerType === t ? "is-active" : ""}" data-mail-reg-type="${t}">${TYPE_LABELS[t]}</button>`
                  )
                  .join("")}
              </div>
            </div>

            <div class="mail-field">
              <label>Nombre visible (opcional)</label>
              <input type="text" class="mail-input" id="mail-reg-display" placeholder="Ej. Alex Vance / Dirección LSPD" maxlength="60" />
              <div class="mail-field-error" id="mail-err-reg-display"></div>
            </div>

            <div class="mail-auth-grid">
              <div class="mail-field">
                <label>Contraseña</label>
                <div class="mail-pass-group" id="mail-reg-pass-group">
                  <input type="password" id="mail-reg-pass" placeholder="Mín. 4 caracteres" autocomplete="new-password" required />
                  <button type="button" class="mail-pass-eye" data-mail-toggle-eye="mail-reg-pass" title="Mostrar / ocultar contraseña" aria-label="Mostrar contraseña">
                    <span data-iconify="eye"></span>
                  </button>
                </div>
                <div class="mail-field-error" id="mail-err-reg-pass"></div>
              </div>
              <div class="mail-field">
                <label>Confirmar contraseña</label>
                <div class="mail-pass-group" id="mail-reg-confirm-group">
                  <input type="password" id="mail-reg-confirm" placeholder="Repite la contraseña" autocomplete="new-password" required />
                  <button type="button" class="mail-pass-eye" data-mail-toggle-eye="mail-reg-confirm" title="Mostrar / ocultar contraseña" aria-label="Mostrar contraseña">
                    <span data-iconify="eye"></span>
                  </button>
                </div>
                <div class="mail-field-error" id="mail-err-reg-confirm"></div>
              </div>
            </div>

            <button type="submit" class="mail-btn mail-btn-primary" style="height:40px;">
              <span data-iconify="check"></span> Crear cuenta y entrar
            </button>
          `
              : `
            <div class="mail-field">
              <label>Correo electrónico</label>
              <div class="mail-email-group" id="mail-login-user-group">
                <input type="text" id="mail-login-user" placeholder="nombreusuario" autocomplete="username" required />
                <span class="mail-email-suffix">${DOMAIN}</span>
              </div>
              <div class="mail-field-error" id="mail-err-login-user"></div>
            </div>

            <div class="mail-field">
              <label>Contraseña</label>
              <div class="mail-pass-group" id="mail-login-pass-group">
                <input type="password" id="mail-login-pass" placeholder="Tu contraseña" autocomplete="current-password" required />
                <button type="button" class="mail-pass-eye" data-mail-toggle-eye="mail-login-pass" title="Mostrar / ocultar contraseña" aria-label="Mostrar contraseña">
                  <span data-iconify="eye"></span>
                </button>
              </div>
              <div class="mail-field-error" id="mail-err-login-pass"></div>
            </div>

            <button type="submit" class="mail-btn mail-btn-primary" style="height:40px;">
              <span data-iconify="log-in"></span> Iniciar sesión
            </button>
          `
          }

          <div class="mail-auth-note">
            <strong>Vinculación por IMEI:</strong> esta sesión se guarda en tu dispositivo físico (independiente de la SIM) hasta que cierres sesión manualmente. Puedes tener varias cuentas simultáneas.
          </div>

          <div class="mail-auth-footer">
            <span style="font-size:12px; color:rgba(255,255,255,0.56);">
              ${isRegister ? "¿Ya tienes una cuenta?" : "¿Necesitas crear un correo?"}
            </span>
            <button type="button" class="mail-btn mail-btn-sm" data-mail-action="toggle-auth-mode">
              ${isRegister ? "Iniciar sesión" : "Crear cuenta nueva"}
            </button>
          </div>
        </form>
      </div>
    `;
  }

  function renderMiddleColumn() {
    if (mailState.folder === "contacts") {
      const q = mailState.search.trim().toLowerCase();
      const list = mailState.contacts.filter((c) =>
        !q || `${c.name} ${c.email} ${c.number}`.toLowerCase().includes(q)
      );
      return `
        <div class="mail-search-bar">
          <input type="text" class="mail-input" id="mail-search-input" placeholder="Buscar contacto con correo..." value="${esc(mailState.search)}" />
        </div>
        <div class="mail-list-header">
          <span>Contactos con correo</span>
          <span>${list.length}</span>
        </div>
        <div class="mail-list-scroll">
          ${
            list.length
              ? list
                  .map(
                    (c) => `
                  <div class="mail-row" data-mail-write-to="${esc(c.email)}">
                    <div class="mail-row-top">
                      <span class="mail-row-sender">${esc(c.name)}</span>
                      <span class="mail-row-date">${esc(c.number || "")}</span>
                    </div>
                    <div class="mail-row-snippet">${esc(c.email)}</div>
                  </div>`
                  )
                  .join("")
              : `<div class="mail-empty-state"><p>Ningún contacto de tu agenda tiene correo electrónico configurado.</p></div>`
          }
        </div>
      `;
    }

    if (mailState.folder === "templates") {
      const tpls = getAllTemplates();
      return `
        <div class="mail-search-bar">
          <button type="button" class="mail-btn mail-btn-primary" style="width:100%;" data-mail-action="new-template">
            <span data-iconify="plus"></span> Nueva plantilla propia
          </button>
        </div>
        <div class="mail-list-header">
          <span>Plantillas disponibles</span>
          <span>${tpls.length}</span>
        </div>
        <div class="mail-list-scroll">
          ${tpls
            .map(
              (t) => `
            <div class="mail-row ${String(mailState.selectedTemplateId) === String(t.id) ? "is-selected" : ""}" data-mail-select-tpl="${esc(t.id)}">
              <div class="mail-row-top">
                <span class="mail-row-sender">${esc(t.name)}</span>
                <span class="mail-mini-chip">${t.builtin ? "Sistema" : "Propia"}</span>
              </div>
              <div class="mail-row-snippet">${esc(t.subject || "(Sin asunto predeterminado)")}</div>
            </div>`
            )
            .join("")}
        </div>
      `;
    }

    const folderLabels = {
      inbox: "Recibidos",
      sent: "Enviados",
      drafts: "Borradores",
      starred: "Destacados",
      trash: "Papelera",
    };
    const items = getFilteredMessages();
    return `
      <div class="mail-search-bar">
        <input type="text" class="mail-input" id="mail-search-input" placeholder="Buscar asunto, correo o texto..." value="${esc(mailState.search)}" />
      </div>
      <div class="mail-list-header">
        <span>${folderLabels[mailState.folder] || "Correos"}</span>
        <span>${items.length}</span>
      </div>
      <div class="mail-list-scroll">
        ${
          items.length
            ? items
                .map((m) => {
                  const who =
                    m.folder === "sent" || m.folder === "drafts"
                      ? `Para: ${(m.recipients || []).join(", ") || "(Sin destinatario)"}`
                      : m.senderName || m.senderEmail;
                  const attCount = (m.attachments || []).length;
                  return `
                    <div class="mail-row ${m.boxId === mailState.selectedBoxId ? "is-selected" : ""} ${!m.isRead && m.folder === "inbox" ? "is-unread" : ""}" data-mail-select-box="${m.boxId}">
                      <div class="mail-row-top">
                        <span class="mail-row-sender">${esc(who)}</span>
                        <span class="mail-row-date">${esc(formatDateShort(m.createdAt))}</span>
                      </div>
                      <div class="mail-row-subject">${esc(m.subject)}</div>
                      <div class="mail-row-snippet">${esc((m.body || "").replace(/\s+/g, " ").slice(0, 90) || "(Sin contenido)")}</div>
                      ${
                        attCount > 0 || m.isStarred || m.isDraft
                          ? `<div class="mail-row-meta">
                              ${m.isDraft ? `<span class="mail-mini-chip">Borrador</span>` : ""}
                              ${attCount > 0 ? `<span class="mail-mini-chip"><span data-iconify="paperclip"></span> ${attCount} adjunto${attCount > 1 ? "s" : ""}</span>` : ""}
                              ${m.isStarred ? `<span class="mail-mini-chip">★ Destacado</span>` : ""}
                            </div>`
                          : ""
                      }
                    </div>
                  `;
                })
                .join("")
            : `<div class="mail-empty-state"><p>No hay correos en esta carpeta.</p></div>`
        }
      </div>
    `;
  }

  function renderReaderColumn() {
    if (mailState.folder === "templates") {
      const tpl = getAllTemplates().find((t) => String(t.id) === String(mailState.selectedTemplateId));
      if (!tpl) {
        return `
          <div class="mail-empty-state">
            <div class="mail-empty-icon" data-iconify="file-text"></div>
            <h3>Gestor de Plantillas</h3>
            <p>Selecciona una plantilla para previsualizarla, usarla en un correo nuevo o crea tus propias plantillas reutilizables.</p>
          </div>
        `;
      }
      return `
        <article class="mail-reader-card">
          <div class="mail-reader-banner">
            <div class="mail-reader-subject-wrap">
              <span class="mail-eyebrow">PLANTILLA DE CORREO</span>
              <h3 class="mail-reader-subject">${esc(tpl.name)}</h3>
            </div>
            <span class="mail-date-badge">
              <span data-iconify="layers"></span>
              <span>${tpl.builtin ? "Sistema" : "Personalizada"}</span>
            </span>
          </div>

          <div class="mail-reader-subbar">
            <div class="mail-reader-meta">
              <span><strong>Asunto predeterminado:</strong> ${esc(tpl.subject || "(Sin asunto)")}</span>
            </div>
            <div class="mail-reader-actions">
              <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-use-tpl="${esc(tpl.id)}">
                <span data-iconify="send"></span> Usar plantilla
              </button>
              ${
                !tpl.builtin
                  ? `<button type="button" class="mail-btn mail-btn-danger mail-btn-sm" data-mail-del-tpl="${esc(tpl.id)}">
                      <span data-iconify="trash"></span> Eliminar
                    </button>`
                  : ""
              }
            </div>
          </div>

          <div class="mail-reader-body">${esc(tpl.body || "(Plantilla vacía)")}</div>
        </article>
      `;
    }

    const msg = mailState.messages.find((m) => m.boxId === mailState.selectedBoxId);
    if (!msg) {
      return `
        <div class="mail-empty-state">
          <div class="mail-empty-icon" data-iconify="mail"></div>
          <h3>Todo empieza con un mensaje</h3>
          <p>Selecciona un correo de la lista para leerlo o pulsa <strong>Nuevo correo</strong> para redactar uno.</p>
        </div>
      `;
    }

    const atts = Array.isArray(msg.attachments) ? msg.attachments : [];
    const initial = (msg.senderName || msg.senderEmail || "?").trim().charAt(0).toUpperCase();
    return `
      <article class="mail-reader-card">
        <div class="mail-reader-banner">
          <div class="mail-reader-subject-wrap">
            <span class="mail-eyebrow">ASUNTO DEL CORREO</span>
            <h3 class="mail-reader-subject">${esc(msg.subject)}</h3>
          </div>
          <span class="mail-date-badge">
            <span data-iconify="clock"></span>
            <span>${esc(formatDateShort(msg.createdAt))}</span>
          </span>
        </div>

        <div class="mail-reader-subbar">
          <div class="mail-sender-block">
            <div class="mail-sender-avatar">${esc(initial)}</div>
            <div class="mail-reader-meta">
              <span><strong>${esc(msg.senderName)}</strong> &lt;${esc(msg.senderEmail)}&gt;</span>
              <span><strong>Para:</strong> ${esc((msg.recipients || []).join(", ") || "—")}</span>
            </div>
          </div>
          <div class="mail-reader-actions">
            <button type="button" class="mail-icon-btn ${msg.isStarred ? "is-starred" : ""}" data-mail-star="${msg.boxId}" title="${msg.isStarred ? "Quitar destacado" : "Destacar"}">
              <span data-iconify="star"></span>
            </button>
            ${
              msg.isDraft
                ? `<button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-edit-draft="${msg.boxId}">
                    <span data-iconify="edit-3"></span> Continuar borrador
                  </button>`
                : `<button type="button" class="mail-btn mail-btn-sm" data-mail-reply="${msg.boxId}">
                    <span data-iconify="corner-up-left"></span> Responder
                  </button>
                  <button type="button" class="mail-btn mail-btn-sm" data-mail-forward="${msg.boxId}">
                    <span data-iconify="corner-up-right"></span> Reenviar
                  </button>`
            }
            ${
              msg.folder === "trash"
                ? `<button type="button" class="mail-btn mail-btn-sm" data-mail-restore="${msg.boxId}">Restaurar</button>
                   <button type="button" class="mail-btn mail-btn-danger mail-btn-sm" data-mail-purge="${msg.boxId}">Eliminar</button>`
                : `<button type="button" class="mail-btn mail-btn-danger mail-btn-sm" data-mail-trash="${msg.boxId}" title="Mover a papelera">
                    <span data-iconify="trash"></span>
                  </button>`
            }
          </div>
        </div>

        <div class="mail-reader-body">${esc(msg.body)}</div>

        ${
          atts.length
            ? `
          <div class="mail-reader-attachments">
            <span class="mail-eyebrow">Archivos adjuntos (${atts.length})</span>
            <div class="mail-attach-grid">
              ${atts
                .map((att, idx) =>
                  att.kind === "media" && att.url
                    ? `
                    <div class="mail-attach-card">
                      <img src="${esc(att.url)}" class="mail-attach-thumb" alt="${esc(att.title)}" data-mail-lightbox="${esc(att.url)}" />
                      <span class="mail-attach-title">${esc(att.title || "Foto / Vídeo")}</span>
                    </div>`
                    : `
                    <div class="mail-attach-card">
                      <span class="mail-mini-chip">${esc(att.code || "DOC")}</span>
                      <span class="mail-attach-title">${esc(att.title || "Documento")}</span>
                      <div style="display:flex; gap:6px; margin-top:auto;">
                        <button type="button" class="mail-btn mail-btn-sm" style="flex:1;" data-mail-view-att="${idx}">Ver</button>
                        <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" style="flex:1;" data-mail-save-att="${idx}">Guardar</button>
                      </div>
                    </div>`
                )
                .join("")}
            </div>
          </div>
        `
            : ""
        }
      </article>
      ${
        mailState.replyOpenForBoxId === msg.boxId
          ? `
        <div class="mail-inline-reply" id="mail-inline-reply-box">
          <div class="mail-inline-reply-head">
            <span class="mail-inline-reply-head-left">
              <span data-iconify="corner-up-left"></span>
              <span><strong>${esc(msg.senderName)}</strong> &lt;${esc(msg.senderEmail)}&gt;</span>
            </span>
            <button type="button" class="mail-icon-btn" data-mail-action="close-reply" title="Cerrar respuesta">✕</button>
          </div>
          <textarea class="mail-inline-reply-textarea" id="mail-inline-reply-text" placeholder="Escribe tu respuesta...">${esc(mailState.replyBody)}</textarea>
          ${
            mailState.replyAttachments.length
              ? `<div class="mail-chips" style="padding:0 16px 10px;">
                  ${mailState.replyAttachments
                    .map(
                      (a, i) => `<span class="mail-chip">${a.kind === "media" ? "🖼️" : "📄"} ${esc(a.title)} <button type="button" data-mail-rm-reply-att="${i}">×</button></span>`
                    )
                    .join("")}
                </div>`
              : ""
          }
          <div class="mail-inline-reply-foot">
            <div class="mail-inline-reply-tools">
              <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-action="send-inline-reply">
                <span data-iconify="send"></span> Enviar
              </button>
              <button type="button" class="mail-btn mail-btn-sm" data-mail-action="reply-pick-gallery" title="Adjuntar de Galería">
                <span data-iconify="image"></span> Galería
              </button>
              <button type="button" class="mail-btn mail-btn-sm" data-mail-action="reply-pick-files" title="Adjuntar de Archivos">
                <span data-iconify="folder"></span> Archivos
              </button>
            </div>
            <button type="button" class="mail-icon-btn mail-btn-danger" data-mail-action="close-reply" title="Descartar borrador">
              <span data-iconify="trash"></span>
            </button>
          </div>
        </div>
      `
          : ""
      }
    `;
  }

  function renderComposeModal() {
    if (!mailState.composeOpen) return "";
    const c = mailState.compose;
    const tpls = getAllTemplates();
    return `
      <div class="mail-modal-backdrop" id="mail-compose-backdrop">
        <div class="mail-modal">
          <div class="mail-modal-head">
            <h3>Nuevo correo</h3>
            <button type="button" class="mail-icon-btn" data-mail-action="close-compose">✕</button>
          </div>
          <div class="mail-modal-body">
            <div class="mail-inline-from">
              <label>De</label>
              <div class="mail-chip">${esc(mailState.activeAccount?.email || "")}</div>
            </div>

            <div class="mail-field">
              <label>Para (${c.recipients.length}/25)</label>
              ${
                c.recipients.length
                  ? `<div class="mail-chips">
                      ${c.recipients
                        .map(
                          (r, i) => `<span class="mail-chip">${esc(r)} <button type="button" data-mail-rm-rec="${i}">×</button></span>`
                        )
                        .join("")}
                    </div>`
                  : ""
              }
              <div class="mail-to-row">
                <input type="text" class="mail-input" id="mail-compose-to-input" placeholder="nombre@dpmail.com (puedes pegar varias separadas por coma)" />
                <button type="button" class="mail-btn" data-mail-action="add-recipient">Añadir</button>
                <button type="button" class="mail-btn" data-mail-action="open-pick-contacts">
                  <span data-iconify="users"></span> Contactos
                </button>
              </div>
            </div>

            <div class="mail-to-row" style="justify-content:space-between;">
              <div class="mail-field" style="flex:1;">
                <label>Asunto</label>
                <input type="text" class="mail-input" id="mail-compose-subject" placeholder="Asunto del correo..." value="${esc(c.subject)}" />
              </div>
              <div class="mail-field">
                <label>Plantillas</label>
                <div class="mail-custom-select" id="mail-tpl-select">
                  <button type="button" class="mail-custom-select-trigger" data-mail-action="toggle-tpl-select">
                    <span>${esc(c.templateLabel || "Plantillas")}</span>
                    <span>▾</span>
                  </button>
                  <div class="mail-custom-select-menu">
                    ${tpls
                      .map(
                        (t) => `<button type="button" class="mail-custom-select-opt" data-mail-apply-tpl="${esc(t.id)}">${esc(t.name)}${t.builtin ? "" : " ★"}</button>`
                      )
                      .join("")}
                  </div>
                </div>
              </div>
            </div>

            <div class="mail-field">
              <label>Mensaje</label>
              <textarea class="mail-textarea" id="mail-compose-body" placeholder="Escribe tu mensaje...">${esc(c.body)}</textarea>
            </div>

            <div class="mail-field">
              <label>Archivos adjuntos (${c.attachments.length} de 5)</label>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="mail-btn mail-btn-sm" data-mail-action="open-pick-gallery">
                  <span data-iconify="image"></span> Galería (Fotos/Vídeos)
                </button>
                <button type="button" class="mail-btn mail-btn-sm" data-mail-action="open-pick-files">
                  <span data-iconify="folder"></span> Mis documentos (Archivos)
                </button>
              </div>
              ${
                c.attachments.length
                  ? `<div class="mail-chips" style="margin-top:6px;">
                      ${c.attachments
                        .map(
                          (a, i) => `<span class="mail-chip">${a.kind === "media" ? "🖼️" : "📄"} ${esc(a.title)} <button type="button" data-mail-rm-att="${i}">×</button></span>`
                        )
                        .join("")}
                    </div>`
                  : ""
              }
            </div>
          </div>
          <div class="mail-modal-foot">
            <div style="display:flex; gap:8px;">
              <button type="button" class="mail-btn mail-btn-sm" data-mail-action="save-draft">Guardar borrador</button>
              <button type="button" class="mail-btn mail-btn-sm" data-mail-action="open-save-tpl">Guardar como plantilla</button>
            </div>
            <button type="button" class="mail-btn mail-btn-primary" data-mail-action="send-mail">
              <span data-iconify="send"></span> Enviar correo
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderSecondaryModal() {
    if (!mailState.modal) return "";

    if (mailState.modal === "accounts") {
      return `
        <div class="mail-modal-backdrop">
          <div class="mail-modal mail-modal-sm">
            <div class="mail-modal-head">
              <h3>Cuentas vinculadas a este móvil (IMEI)</h3>
              <button type="button" class="mail-icon-btn" data-mail-action="close-modal">✕</button>
            </div>
            <div class="mail-modal-body">
              <div class="mail-picker-list">
                ${mailState.sessions
                  .map(
                    (s) => `
                  <div class="mail-picker-item ${s.isActive ? "is-active" : ""}">
                    <div>
                      <div style="font-weight:700; color:#fff;">${esc(s.displayName)} <span class="mail-type-pill">${esc(TYPE_LABELS[s.accountType] || s.accountType)}</span></div>
                      <div style="font-size:12px; color:rgba(255,255,255,0.62);">${esc(s.email)}</div>
                    </div>
                    <div style="display:flex; gap:6px;">
                      ${
                        s.isActive
                          ? `<span class="mail-mini-chip" style="background:#fff;color:#0b0c10;font-weight:700;">Activa</span>`
                          : `<button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-switch="${s.accountId}">Usar</button>`
                      }
                      <button type="button" class="mail-btn mail-btn-danger mail-btn-sm" data-mail-logout-one="${s.accountId}">Salir</button>
                    </div>
                  </div>`
                  )
                  .join("")}
              </div>
            </div>
            <div class="mail-modal-foot">
              <button type="button" class="mail-btn mail-btn-danger mail-btn-sm" data-mail-action="logout-all">Cerrar todas</button>
              <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-action="add-another-account">
                <span data-iconify="plus"></span> Añadir otra cuenta
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (mailState.modal === "pick_contacts") {
      return `
        <div class="mail-modal-backdrop">
          <div class="mail-modal mail-modal-sm">
            <div class="mail-modal-head">
              <h3>Seleccionar contacto con correo</h3>
              <button type="button" class="mail-icon-btn" data-mail-action="close-modal">✕</button>
            </div>
            <div class="mail-modal-body">
              <div class="mail-picker-list">
                ${
                  mailState.contacts.length
                    ? mailState.contacts
                        .map(
                          (c) => `
                        <div class="mail-picker-item">
                          <div>
                            <div style="font-weight:700; color:#fff;">${esc(c.name)}</div>
                            <div style="font-size:12px; color:rgba(255,255,255,0.62);">${esc(c.email)}</div>
                          </div>
                          <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-pick-contact="${esc(c.email)}">Añadir</button>
                        </div>`
                        )
                        .join("")
                    : `<p style="color:rgba(255,255,255,0.58); font-size:12.5px;">Ningún contacto de tu teléfono tiene correo electrónico asignado.</p>`
                }
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (mailState.modal === "pick_gallery") {
      return `
        <div class="mail-modal-backdrop">
          <div class="mail-modal mail-modal-sm">
            <div class="mail-modal-head">
              <h3>Adjuntar desde Galería</h3>
              <button type="button" class="mail-icon-btn" data-mail-action="close-modal">✕</button>
            </div>
            <div class="mail-modal-body">
              ${
                mailState.gallery.length
                  ? `<div class="mail-gallery-picker-grid">
                      ${mailState.gallery
                        .map(
                          (g, idx) => `
                        <div class="mail-gallery-pick" data-mail-pick-media="${idx}" title="${esc(g.date_label || "Foto")}">
                          <img src="${esc(g.image_url)}" alt="Galería" />
                        </div>`
                        )
                        .join("")}
                    </div>`
                  : `<p style="color:rgba(255,255,255,0.58); font-size:12.5px;">No tienes fotos ni vídeos guardados en la Galería de este móvil.</p>`
              }
            </div>
          </div>
        </div>
      `;
    }

    if (mailState.modal === "pick_files") {
      const docs = getArchivosDocuments();
      return `
        <div class="mail-modal-backdrop">
          <div class="mail-modal mail-modal-sm">
            <div class="mail-modal-head">
              <h3>Adjuntar documento de Archivos</h3>
              <button type="button" class="mail-icon-btn" data-mail-action="close-modal">✕</button>
            </div>
            <div class="mail-modal-body">
              <div class="mail-picker-list">
                ${
                  docs.length
                    ? docs
                        .map(
                          (d, idx) => `
                        <div class="mail-picker-item">
                          <div>
                            <div style="font-weight:700; color:#fff;">${esc(d.title)}</div>
                            <div style="font-size:11.5px; color:rgba(255,255,255,0.55);">${esc(d.code || "DOC")} · ${esc(d.type || "doc")}</div>
                          </div>
                          <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-pick-doc="${idx}">Adjuntar</button>
                        </div>`
                        )
                        .join("")
                    : `<p style="color:rgba(255,255,255,0.58); font-size:12.5px;">No tienes documentos guardados en la app de Archivos.</p>`
                }
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (mailState.modal === "save_tpl") {
      const d = mailState.modalData || {};
      return `
        <div class="mail-modal-backdrop">
          <div class="mail-modal mail-modal-sm">
            <div class="mail-modal-head">
              <h3>Guardar plantilla personalizada</h3>
              <button type="button" class="mail-icon-btn" data-mail-action="close-modal">✕</button>
            </div>
            <div class="mail-modal-body">
              <div class="mail-field">
                <label>Nombre de la plantilla</label>
                <input type="text" class="mail-input" id="mail-tpl-name" placeholder="Ej. Presupuesto taller" value="${esc(d.name || "")}" />
              </div>
              <div class="mail-field">
                <label>Asunto</label>
                <input type="text" class="mail-input" id="mail-tpl-subject" value="${esc(d.subject || "")}" />
              </div>
              <div class="mail-field">
                <label>Contenido</label>
                <textarea class="mail-textarea" id="mail-tpl-body">${esc(d.body || "")}</textarea>
              </div>
            </div>
            <div class="mail-modal-foot">
              <button type="button" class="mail-btn mail-btn-sm" data-mail-action="close-modal">Cancelar</button>
              <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-action="confirm-save-tpl">Guardar plantilla</button>
            </div>
          </div>
        </div>
      `;
    }

    if (mailState.modal === "view_doc" && mailState.modalData) {
      const doc = mailState.modalData;
      return `
        <div class="mail-modal-backdrop">
          <div class="mail-modal mail-modal-sm">
            <div class="mail-modal-head">
              <h3>${esc(doc.title || "Documento adjunto")}</h3>
              <button type="button" class="mail-icon-btn" data-mail-action="close-modal">✕</button>
            </div>
            <div class="mail-modal-body">
              <span class="mail-mini-chip" style="width:fit-content;">${esc(doc.code || "DOC")}</span>
              <div class="mail-reader-body" style="padding:8px 0;">${esc(doc.content || "(Sin texto)")}</div>
            </div>
            <div class="mail-modal-foot">
              <button type="button" class="mail-btn mail-btn-sm" data-mail-action="close-modal">Cerrar</button>
              <button type="button" class="mail-btn mail-btn-primary mail-btn-sm" data-mail-action="save-viewed-doc">Guardar en Archivos</button>
            </div>
          </div>
        </div>
      `;
    }

    if (mailState.modal === "lightbox" && mailState.modalData) {
      return `
        <div class="mail-modal-backdrop" data-mail-action="close-modal">
          <img src="${esc(mailState.modalData)}" style="max-width:86%; max-height:86%; border-radius:10px; border:1px solid rgba(255,255,255,0.2);" />
        </div>
      `;
    }

    return "";
  }

  function renderMailApp() {
    const root = document.getElementById("mail-app");
    if (!root) return;

    if (!mailState.bootstrapped && mailState.loading) {
      root.innerHTML = `
        <header class="mail-topbar">
          <div class="mail-brand">
            <div class="mail-brand-badge" data-iconify="mail"></div>
            <div class="mail-brand-copy">
              <span class="mail-eyebrow">IFRUIT OS · DP-MAIL</span>
              <div class="mail-title-row"><h2>Correo Electrónico</h2></div>
            </div>
          </div>
        </header>
        <div class="mail-empty-state">
          <div class="mail-empty-icon" data-iconify="mail"></div>
          <h3>Cargando buzón...</h3>
          <p>Comprobando sesión vinculada a este dispositivo.</p>
        </div>
      `;
      if (typeof renderIconifyIcons === "function") renderIconifyIcons(root);
      return;
    }

    if (!mailState.authenticated || mailState.addingAccount) {
      root.innerHTML = renderAuthView();
      if (typeof renderIconifyIcons === "function") renderIconifyIcons(root);
      return;
    }

    const unreadCount = mailState.messages.filter((m) => m.folder === "inbox" && !m.isRead).length;
    const draftsCount = mailState.messages.filter((m) => m.folder === "drafts").length;
    const starredCount = mailState.messages.filter((m) => m.isStarred && m.folder !== "trash").length;
    const trashCount = mailState.messages.filter((m) => m.folder === "trash").length;
    const acc = mailState.activeAccount || {};

    root.innerHTML = `
      <header class="mail-topbar">
        <div class="mail-brand">
          <div class="mail-brand-badge" data-iconify="mail"></div>
          <div class="mail-brand-copy">
            <span class="mail-eyebrow">IFRUIT OS · CORREO</span>
            <div class="mail-title-row">
              <h2>${esc(acc.displayName || "Correo")}</h2>
              <span class="mail-active-email">${esc(acc.email || "")}</span>
              <span class="mail-type-pill">${esc(TYPE_LABELS[acc.accountType] || "Personal")}</span>
            </div>
          </div>
        </div>

        <div class="mail-topbar-actions">
          <button type="button" class="mail-btn" data-mail-action="open-accounts">
            <span data-iconify="users"></span> Cambiar de cuenta (${mailState.sessions.length})
          </button>
          <button type="button" class="mail-btn mail-btn-danger" data-mail-action="logout-current">
            <span data-iconify="log-out"></span> Cerrar sesión
          </button>
        </div>
      </header>

      <div class="mail-workspace">
        <aside class="mail-sidebar">
          <div>
            <button type="button" class="mail-btn mail-btn-primary mail-sidebar-compose" data-mail-action="open-compose">
              <span data-iconify="plus"></span> Nuevo correo
            </button>
            <nav class="mail-nav-group">
            <button type="button" class="mail-nav-btn ${mailState.folder === "inbox" ? "is-active" : ""}" data-mail-folder="inbox">
              <span class="mail-nav-left"><span data-iconify="inbox"></span> Recibidos</span>
              ${unreadCount ? `<span class="mail-nav-badge is-unread">${unreadCount}</span>` : ""}
            </button>
            <button type="button" class="mail-nav-btn ${mailState.folder === "sent" ? "is-active" : ""}" data-mail-folder="sent">
              <span class="mail-nav-left"><span data-iconify="send"></span> Enviados</span>
            </button>
            <button type="button" class="mail-nav-btn ${mailState.folder === "drafts" ? "is-active" : ""}" data-mail-folder="drafts">
              <span class="mail-nav-left"><span data-iconify="file-text"></span> Borradores</span>
              ${draftsCount ? `<span class="mail-nav-badge">${draftsCount}</span>` : ""}
            </button>
            <button type="button" class="mail-nav-btn ${mailState.folder === "starred" ? "is-active" : ""}" data-mail-folder="starred">
              <span class="mail-nav-left"><span data-iconify="star"></span> Destacados</span>
              ${starredCount ? `<span class="mail-nav-badge">${starredCount}</span>` : ""}
            </button>
            <button type="button" class="mail-nav-btn ${mailState.folder === "trash" ? "is-active" : ""}" data-mail-folder="trash">
              <span class="mail-nav-left"><span data-iconify="trash"></span> Papelera</span>
              ${trashCount ? `<span class="mail-nav-badge">${trashCount}</span>` : ""}
            </button>

            <div class="mail-nav-divider"></div>

            <button type="button" class="mail-nav-btn ${mailState.folder === "contacts" ? "is-active" : ""}" data-mail-folder="contacts">
              <span class="mail-nav-left"><span data-iconify="users"></span> Contactos</span>
              <span class="mail-nav-badge">${mailState.contacts.length}</span>
            </button>
            <button type="button" class="mail-nav-btn ${mailState.folder === "templates" ? "is-active" : ""}" data-mail-folder="templates">
              <span class="mail-nav-left"><span data-iconify="layers"></span> Plantillas</span>
              <span class="mail-nav-badge">${getAllTemplates().length}</span>
            </button>
          </nav>
          </div>

          <div class="mail-sidebar-foot">
            <div><strong>Sesión por IMEI</strong></div>
            <div>Permanece activa aunque cambies de tarjeta SIM.</div>
          </div>
        </aside>

        <section class="mail-list-col">${renderMiddleColumn()}</section>
        <section class="mail-reader-col">${renderReaderColumn()}</section>
      </div>

      ${renderComposeModal()}
      ${renderSecondaryModal()}
    `;

    if (typeof renderIconifyIcons === "function") renderIconifyIcons(root);
  }

  function syncComposeInputsFromDom() {
    const subj = document.getElementById("mail-compose-subject");
    const body = document.getElementById("mail-compose-body");
    if (subj) mailState.compose.subject = subj.value;
    if (body) mailState.compose.body = body.value;
  }

  function addRecipientsFromText(rawText) {
    const parts = String(rawText || "")
      .split(/[,;\s]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    for (const part of parts) {
      if (mailState.compose.recipients.length >= 25) break;
      const email = part.includes("@") ? part : `${part}${DOMAIN}`;
      if (!mailState.compose.recipients.includes(email)) {
        mailState.compose.recipients.push(email);
      }
    }
  }

  async function openMailApp() {
    if (typeof hideOverlayApps === "function") hideOverlayApps();
    if (typeof application !== "undefined" && application) application.hidden = true;
    if (typeof desktopScreen !== "undefined" && desktopScreen) desktopScreen.hidden = true;
    if (typeof desktopStatusbar !== "undefined" && desktopStatusbar) desktopStatusbar.hidden = false;
    if (typeof homeButton !== "undefined" && homeButton) homeButton.hidden = false;

    const appEl = document.getElementById("mail-app");
    if (!appEl) return;
    appEl.hidden = false;
    state.appOpen = true;
    state.screen = "mail";
    if (typeof saveUiState === "function") saveUiState();

    mailState.authError = "";
    const curImei = getImei();
    if (mailState.bootstrappedImei !== curImei) {
      mailState.bootstrapped = false;
      mailState.authenticated = false;
      mailState.selectedBoxId = null;
      mailState.replyOpenForBoxId = null;
    }
    mailState.loading = true;
    renderMailApp();
    const res = await mailNui("mailBootstrap");
    mailState.loading = false;
    mailState.bootstrapped = true;
    mailState.bootstrappedImei = curImei;
    applyServerPayload(res);
    renderMailApp();
  }

  function setFieldError(errId, groupId, msg) {
    const errEl = document.getElementById(errId);
    const grpEl = document.getElementById(groupId);
    if (errEl) errEl.textContent = msg || "";
    if (grpEl) grpEl.classList.toggle("is-invalid", Boolean(msg));
  }

  function validateRegUserLive() {
    const val = document.getElementById("mail-reg-user")?.value || "";
    if (!val) {
      setFieldError("mail-err-reg-user", "mail-reg-user-group", "");
      return true;
    }
    if (/[^a-zA-Z0-9]/.test(val)) {
      setFieldError(
        "mail-err-reg-user",
        "mail-reg-user-group",
        "No puede contener espacios ni símbolos (solo letras y números)."
      );
      return false;
    }
    if (/^[0-9]/.test(val)) {
      setFieldError(
        "mail-err-reg-user",
        "mail-reg-user-group",
        "El correo no puede empezar por un número."
      );
      return false;
    }
    if (val.length < 10) {
      setFieldError("mail-err-reg-user", "mail-reg-user-group", "Usa al menos 10 caracteres.");
      return false;
    }
    if (containsProfanity(val)) {
      setFieldError(
        "mail-err-reg-user",
        "mail-reg-user-group",
        "No se permiten insultos ni lenguaje ofensivo."
      );
      return false;
    }
    setFieldError("mail-err-reg-user", "mail-reg-user-group", "");
    return true;
  }

  function validateRegDisplayLive() {
    const val = document.getElementById("mail-reg-display")?.value || "";
    if (val && containsProfanity(val)) {
      setFieldError(
        "mail-err-reg-display",
        "mail-reg-display",
        "No se permiten insultos ni lenguaje ofensivo."
      );
      return false;
    }
    setFieldError("mail-err-reg-display", "mail-reg-display", "");
    return true;
  }

  function validateRegPasswordsLive() {
    const pass = document.getElementById("mail-reg-pass")?.value || "";
    const confirm = document.getElementById("mail-reg-confirm")?.value || "";
    let ok = true;
    if (pass && pass.length < 4) {
      setFieldError("mail-err-reg-pass", "mail-reg-pass-group", "Mínimo 4 caracteres.");
      ok = false;
    } else {
      setFieldError("mail-err-reg-pass", "mail-reg-pass-group", "");
    }
    if (confirm && pass !== confirm) {
      setFieldError("mail-err-reg-confirm", "mail-reg-confirm-group", "Las contraseñas no coinciden.");
      ok = false;
    } else {
      setFieldError("mail-err-reg-confirm", "mail-reg-confirm-group", "");
    }
    return ok;
  }

  // Event delegation on #mail-app
  document.addEventListener("submit", async (e) => {
    if (e.target?.id !== "mail-auth-form") return;
    e.preventDefault();
    mailState.authError = "";

    if (mailState.authMode === "register") {
      const username = document.getElementById("mail-reg-user")?.value || "";
      const displayName = document.getElementById("mail-reg-display")?.value || "";
      const password = document.getElementById("mail-reg-pass")?.value || "";
      const confirmPassword = document.getElementById("mail-reg-confirm")?.value || "";

      const userOk = validateRegUserLive() && username.length >= 10;
      const displayOk = validateRegDisplayLive();
      let passOk = true;
      if (password.length < 4) {
        setFieldError("mail-err-reg-pass", "mail-reg-pass-group", "Mínimo 4 caracteres.");
        passOk = false;
      } else {
        setFieldError("mail-err-reg-pass", "mail-reg-pass-group", "");
      }
      if (password !== confirmPassword) {
        setFieldError("mail-err-reg-confirm", "mail-reg-confirm-group", "Las contraseñas no coinciden.");
        passOk = false;
      } else {
        setFieldError("mail-err-reg-confirm", "mail-reg-confirm-group", "");
      }
      if (!userOk || !displayOk || !passOk) return;

      const res = await mailNui("mailRegister", {
        username,
        displayName,
        accountType: mailState.registerType,
        password,
        confirmPassword,
      });
      if (!res.ok) {
        const msg = res.message || "Error al crear la cuenta.";
        if (res.field === "user") setFieldError("mail-err-reg-user", "mail-reg-user-group", msg);
        else if (res.field === "display") setFieldError("mail-err-reg-display", "mail-reg-display", msg);
        else if (res.field === "pass") setFieldError("mail-err-reg-pass", "mail-reg-pass-group", msg);
        else if (res.field === "confirm") setFieldError("mail-err-reg-confirm", "mail-reg-confirm-group", msg);
        else {
          mailState.authError = msg;
          renderMailApp();
        }
        return;
      }
      applyServerPayload(res);
      renderMailApp();
    } else {
      setFieldError("mail-err-login-user", "mail-login-user-group", "");
      setFieldError("mail-err-login-pass", "mail-login-pass-group", "");
      const rawUser = (document.getElementById("mail-login-user")?.value || "").trim();
      const email = rawUser.includes("@") ? rawUser : `${rawUser}${DOMAIN}`;
      const password = document.getElementById("mail-login-pass")?.value || "";
      const res = await mailNui("mailLogin", { email, password });
      if (!res.ok) {
        const msg = res.message || "Credenciales inválidas.";
        if (res.field === "email") setFieldError("mail-err-login-user", "mail-login-user-group", msg);
        else if (res.field === "password") setFieldError("mail-err-login-pass", "mail-login-pass-group", msg);
        else {
          mailState.authError = msg;
          renderMailApp();
        }
        return;
      }
      applyServerPayload(res);
      renderMailApp();
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target?.id === "mail-reg-user") {
      validateRegUserLive();
      return;
    }
    if (e.target?.id === "mail-reg-display") {
      validateRegDisplayLive();
      return;
    }
    if (e.target?.id === "mail-reg-pass" || e.target?.id === "mail-reg-confirm") {
      validateRegPasswordsLive();
      return;
    }
    if (e.target?.id === "mail-login-user") {
      setFieldError("mail-err-login-user", "mail-login-user-group", "");
      return;
    }
    if (e.target?.id === "mail-login-pass") {
      setFieldError("mail-err-login-pass", "mail-login-pass-group", "");
      return;
    }
    if (e.target?.id === "mail-search-input") {
      mailState.search = e.target.value || "";
      const listCol = document.querySelector("#mail-app .mail-list-col");
      if (listCol) {
        const pos = e.target.selectionStart;
        listCol.innerHTML = renderMiddleColumn();
        const nextInp = document.getElementById("mail-search-input");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
        if (typeof renderIconifyIcons === "function") renderIconifyIcons(listCol);
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target?.id === "mail-compose-to-input" && (e.key === "Enter" || e.key === ",")) {
      e.preventDefault();
      syncComposeInputsFromDom();
      addRecipientsFromText(e.target.value);
      e.target.value = "";
      renderMailApp();
    }
  });

  document.addEventListener("click", async (e) => {
    const root = document.getElementById("mail-app");
    if (!root || root.hidden) return;

    const eyeBtn = e.target.closest("[data-mail-toggle-eye]");
    if (eyeBtn) {
      const targetId = eyeBtn.dataset.mailToggleEye;
      const inp = document.getElementById(targetId);
      if (inp) {
        const show = inp.type === "password";
        inp.type = show ? "text" : "password";
        eyeBtn.innerHTML =
          typeof window.iconifySvg === "function"
            ? window.iconifySvg(show ? "eye-off" : "eye", "iconify-svg")
            : show ? "🙈" : "👁";
        eyeBtn.setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña");
      }
      return;
    }

    const regType = e.target.closest("[data-mail-reg-type]");
    if (regType) {
      mailState.registerType = regType.dataset.mailRegType;
      root.querySelectorAll("[data-mail-reg-type]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.mailRegType === mailState.registerType);
      });
      return;
    }

    const folderBtn = e.target.closest("[data-mail-folder]");
    if (folderBtn) {
      mailState.folder = folderBtn.dataset.mailFolder;
      mailState.selectedBoxId = null;
      renderMailApp();
      return;
    }

    const boxRow = e.target.closest("[data-mail-select-box]");
    if (boxRow) {
      const boxId = Number(boxRow.dataset.mailSelectBox);
      mailState.selectedBoxId = boxId;
      const msg = mailState.messages.find((m) => m.boxId === boxId);
      if (msg && !msg.isRead && msg.folder === "inbox") {
        msg.isRead = true;
        mailNui("mailMarkRead", { boxId, isRead: true });
      }
      renderMailApp();
      return;
    }

    const writeTo = e.target.closest("[data-mail-write-to]");
    if (writeTo) {
      mailState.compose = {
        draftBoxId: null,
        recipients: [writeTo.dataset.mailWriteTo],
        subject: "",
        body: "",
        attachments: [],
        templateLabel: "Plantillas",
      };
      mailState.composeOpen = true;
      renderMailApp();
      return;
    }

    const tplRow = e.target.closest("[data-mail-select-tpl]");
    if (tplRow) {
      mailState.selectedTemplateId = tplRow.dataset.mailSelectTpl;
      renderMailApp();
      return;
    }

    const useTpl = e.target.closest("[data-mail-use-tpl]");
    if (useTpl) {
      const tpl = getAllTemplates().find((t) => String(t.id) === String(useTpl.dataset.mailUseTpl));
      if (tpl) {
        mailState.compose = {
          draftBoxId: null,
          recipients: [],
          subject: tpl.subject || "",
          body: tpl.body || "",
          attachments: [],
          templateLabel: tpl.name,
        };
        mailState.composeOpen = true;
        renderMailApp();
      }
      return;
    }

    const delTpl = e.target.closest("[data-mail-del-tpl]");
    if (delTpl) {
      const res = await mailNui("mailDeleteTemplate", { id: Number(delTpl.dataset.mailDelTpl) });
      applyServerPayload(res);
      mailState.selectedTemplateId = null;
      renderMailApp();
      return;
    }

    const applyTpl = e.target.closest("[data-mail-apply-tpl]");
    if (applyTpl) {
      syncComposeInputsFromDom();
      const tpl = getAllTemplates().find((t) => String(t.id) === String(applyTpl.dataset.mailApplyTpl));
      if (tpl) {
        mailState.compose.subject = tpl.subject || "";
        mailState.compose.body = tpl.body || "";
        mailState.compose.templateLabel = tpl.name;
      }
      renderMailApp();
      return;
    }

    const starBtn = e.target.closest("[data-mail-star]");
    if (starBtn) {
      const boxId = Number(starBtn.dataset.mailStar);
      const msg = mailState.messages.find((m) => m.boxId === boxId);
      if (msg) msg.isStarred = !msg.isStarred;
      mailNui("mailToggleStar", { boxId });
      renderMailApp();
      return;
    }

    const replyBtn = e.target.closest("[data-mail-reply]");
    if (replyBtn) {
      const boxId = Number(replyBtn.dataset.mailReply);
      mailState.replyOpenForBoxId = boxId;
      mailState.replyBody = "";
      mailState.replyAttachments = [];
      renderMailApp();
      setTimeout(() => {
        const ta = document.getElementById("mail-inline-reply-text");
        if (ta) {
          ta.focus();
          ta.scrollIntoView({ behavior: "smooth", block: "end" });
        }
      }, 30);
      return;
    }

    const fwdBtn = e.target.closest("[data-mail-forward]");
    if (fwdBtn) {
      const msg = mailState.messages.find((m) => m.boxId === Number(fwdBtn.dataset.mailForward));
      if (msg) {
        mailState.compose = {
          draftBoxId: null,
          recipients: [],
          subject: msg.subject.startsWith("Rv:") ? msg.subject : `Rv: ${msg.subject}`,
          body: `\n\n--- Mensaje reenviado de ${msg.senderEmail} ---\n${msg.body}`,
          attachments: [...(msg.attachments || [])].slice(0, 5),
          templateLabel: "Plantillas",
        };
        mailState.composeOpen = true;
        renderMailApp();
      }
      return;
    }

    const editDraft = e.target.closest("[data-mail-edit-draft]");
    if (editDraft) {
      const msg = mailState.messages.find((m) => m.boxId === Number(editDraft.dataset.mailEditDraft));
      if (msg) {
        mailState.compose = {
          draftBoxId: msg.boxId,
          recipients: [...(msg.recipients || [])],
          subject: msg.subject === "(Sin asunto)" ? "" : msg.subject,
          body: msg.body || "",
          attachments: [...(msg.attachments || [])],
          templateLabel: "Plantillas",
        };
        mailState.composeOpen = true;
        renderMailApp();
      }
      return;
    }

    const trashBtn = e.target.closest("[data-mail-trash]");
    if (trashBtn) {
      const res = await mailNui("mailMoveToTrash", { boxId: Number(trashBtn.dataset.mailTrash) });
      applyServerPayload(res);
      renderMailApp();
      return;
    }

    const restoreBtn = e.target.closest("[data-mail-restore]");
    if (restoreBtn) {
      const res = await mailNui("mailRestore", { boxId: Number(restoreBtn.dataset.mailRestore) });
      applyServerPayload(res);
      renderMailApp();
      return;
    }

    const purgeBtn = e.target.closest("[data-mail-purge]");
    if (purgeBtn) {
      const res = await mailNui("mailDeletePermanent", { boxId: Number(purgeBtn.dataset.mailPurge) });
      applyServerPayload(res);
      renderMailApp();
      return;
    }

    const switchBtn = e.target.closest("[data-mail-switch]");
    if (switchBtn) {
      const res = await mailNui("mailSwitchAccount", { accountId: Number(switchBtn.dataset.mailSwitch) });
      applyServerPayload(res);
      mailState.modal = null;
      mailState.selectedBoxId = null;
      renderMailApp();
      return;
    }

    const logoutOne = e.target.closest("[data-mail-logout-one]");
    if (logoutOne) {
      const res = await mailNui("mailLogout", { accountId: Number(logoutOne.dataset.mailLogoutOne) });
      applyServerPayload(res);
      mailState.modal = null;
      renderMailApp();
      return;
    }

    const rmRec = e.target.closest("[data-mail-rm-rec]");
    if (rmRec) {
      syncComposeInputsFromDom();
      mailState.compose.recipients.splice(Number(rmRec.dataset.mailRmRec), 1);
      renderMailApp();
      return;
    }

    const rmAtt = e.target.closest("[data-mail-rm-att]");
    if (rmAtt) {
      syncComposeInputsFromDom();
      mailState.compose.attachments.splice(Number(rmAtt.dataset.mailRmAtt), 1);
      renderMailApp();
      return;
    }

    const rmReplyAtt = e.target.closest("[data-mail-rm-reply-att]");
    if (rmReplyAtt) {
      const ta = document.getElementById("mail-inline-reply-text");
      if (ta) mailState.replyBody = ta.value;
      mailState.replyAttachments.splice(Number(rmReplyAtt.dataset.mailRmReplyAtt), 1);
      renderMailApp();
      return;
    }

    const pickContact = e.target.closest("[data-mail-pick-contact]");
    if (pickContact) {
      addRecipientsFromText(pickContact.dataset.mailPickContact);
      mailState.modal = null;
      renderMailApp();
      return;
    }

    const pickMedia = e.target.closest("[data-mail-pick-media]");
    if (pickMedia) {
      const g = mailState.gallery[Number(pickMedia.dataset.mailPickMedia)];
      const targetArr = mailState.attachTarget === "reply" ? mailState.replyAttachments : mailState.compose.attachments;
      if (g && targetArr.length < 5) {
        targetArr.push({
          kind: "media",
          title: `Galería (${g.date_label || "Foto"})`,
          url: g.image_url,
        });
      }
      mailState.modal = null;
      renderMailApp();
      return;
    }

    const pickDoc = e.target.closest("[data-mail-pick-doc]");
    if (pickDoc) {
      const docs = getArchivosDocuments();
      const d = docs[Number(pickDoc.dataset.mailPickDoc)];
      const targetArr = mailState.attachTarget === "reply" ? mailState.replyAttachments : mailState.compose.attachments;
      if (d && targetArr.length < 5) {
        targetArr.push({
          kind: "document",
          title: d.title,
          code: d.code || "DOC",
          docType: d.type || "doc",
          content: d.content || "",
        });
      }
      mailState.modal = null;
      renderMailApp();
      return;
    }

    const viewAtt = e.target.closest("[data-mail-view-att]");
    if (viewAtt) {
      const msg = mailState.messages.find((m) => m.boxId === mailState.selectedBoxId);
      const att = msg?.attachments?.[Number(viewAtt.dataset.mailViewAtt)];
      if (att) {
        mailState.modal = "view_doc";
        mailState.modalData = att;
        renderMailApp();
      }
      return;
    }

    const saveAtt = e.target.closest("[data-mail-save-att]");
    if (saveAtt) {
      const msg = mailState.messages.find((m) => m.boxId === mailState.selectedBoxId);
      const att = msg?.attachments?.[Number(saveAtt.dataset.mailSaveAtt)];
      if (att) saveDocumentToArchivos(att);
      return;
    }

    const lb = e.target.closest("[data-mail-lightbox]");
    if (lb) {
      mailState.modal = "lightbox";
      mailState.modalData = lb.dataset.mailLightbox;
      renderMailApp();
      return;
    }

    const actBtn = e.target.closest("[data-mail-action]");
    if (actBtn) {
      const act = actBtn.dataset.mailAction;
      if (act === "toggle-auth-mode") {
        mailState.authMode = mailState.authMode === "register" ? "login" : "register";
        mailState.authError = "";
        renderMailApp();
      } else if (act === "cancel-add-account") {
        mailState.addingAccount = false;
        renderMailApp();
      } else if (act === "open-accounts") {
        mailState.modal = "accounts";
        renderMailApp();
      } else if (act === "add-another-account") {
        mailState.modal = null;
        mailState.addingAccount = true;
        mailState.authMode = "register";
        mailState.authError = "";
        renderMailApp();
      } else if (act === "logout-current") {
        const res = await mailNui("mailLogout", { accountId: mailState.activeAccount?.accountId });
        applyServerPayload(res);
        renderMailApp();
      } else if (act === "logout-all") {
        const res = await mailNui("mailLogout", { logoutAll: true });
        applyServerPayload(res);
        mailState.modal = null;
        renderMailApp();
      } else if (act === "open-compose") {
        mailState.compose = {
          draftBoxId: null,
          recipients: [],
          subject: "",
          body: "",
          attachments: [],
          templateLabel: "Plantillas",
        };
        mailState.composeOpen = true;
        renderMailApp();
      } else if (act === "close-compose") {
        mailState.composeOpen = false;
        renderMailApp();
      } else if (act === "close-modal") {
        mailState.modal = null;
        mailState.modalData = null;
        renderMailApp();
      } else if (act === "add-recipient") {
        syncComposeInputsFromDom();
        const inp = document.getElementById("mail-compose-to-input");
        if (inp) addRecipientsFromText(inp.value);
        renderMailApp();
      } else if (act === "open-pick-contacts") {
        syncComposeInputsFromDom();
        mailState.modal = "pick_contacts";
        renderMailApp();
      } else if (act === "open-pick-gallery") {
        syncComposeInputsFromDom();
        mailState.attachTarget = "compose";
        mailState.modal = "pick_gallery";
        renderMailApp();
      } else if (act === "open-pick-files") {
        syncComposeInputsFromDom();
        mailState.attachTarget = "compose";
        mailState.modal = "pick_files";
        renderMailApp();
      } else if (act === "reply-pick-gallery") {
        const ta = document.getElementById("mail-inline-reply-text");
        if (ta) mailState.replyBody = ta.value;
        mailState.attachTarget = "reply";
        mailState.modal = "pick_gallery";
        renderMailApp();
      } else if (act === "reply-pick-files") {
        const ta = document.getElementById("mail-inline-reply-text");
        if (ta) mailState.replyBody = ta.value;
        mailState.attachTarget = "reply";
        mailState.modal = "pick_files";
        renderMailApp();
      } else if (act === "close-reply") {
        mailState.replyOpenForBoxId = null;
        mailState.replyBody = "";
        mailState.replyAttachments = [];
        renderMailApp();
      } else if (act === "send-inline-reply") {
        const ta = document.getElementById("mail-inline-reply-text");
        const body = (ta ? ta.value : mailState.replyBody || "").trim();
        const orig = mailState.messages.find((m) => m.boxId === mailState.replyOpenForBoxId);
        if (!orig) return;
        if (!body && !mailState.replyAttachments.length) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Correo", icon: "alert-circle", title: "Respuesta vacía", message: "Escribe un mensaje antes de enviar.", duration: 2800 });
          }
          return;
        }
        const subject = orig.subject.startsWith("Re:") ? orig.subject : `Re: ${orig.subject}`;
        const res = await mailNui("mailSend", {
          recipients: [orig.senderEmail],
          subject,
          body,
          attachments: mailState.replyAttachments,
        });
        if (!res.ok) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Correo", icon: "alert-circle", title: "No enviado", message: res.message || "Error al responder.", duration: 3200 });
          }
          return;
        }
        applyServerPayload(res);
        mailState.replyOpenForBoxId = null;
        mailState.replyBody = "";
        mailState.replyAttachments = [];
        renderMailApp();
        if (typeof showNotification === "function") {
          showNotification({ appName: "Correo", icon: "send", title: "Respuesta enviada", message: `Enviado a ${orig.senderEmail}.`, duration: 2800 });
        }
      } else if (act === "toggle-tpl-select") {
        document.getElementById("mail-tpl-select")?.classList.toggle("is-open");
      } else if (act === "save-draft") {
        syncComposeInputsFromDom();
        const inp = document.getElementById("mail-compose-to-input");
        if (inp && inp.value.trim()) addRecipientsFromText(inp.value);
        const res = await mailNui("mailSaveDraft", mailState.compose);
        applyServerPayload(res);
        mailState.composeOpen = false;
        mailState.folder = "drafts";
        renderMailApp();
      } else if (act === "open-save-tpl") {
        syncComposeInputsFromDom();
        mailState.modal = "save_tpl";
        mailState.modalData = { name: "", subject: mailState.compose.subject, body: mailState.compose.body };
        renderMailApp();
      } else if (act === "new-template") {
        mailState.modal = "save_tpl";
        mailState.modalData = { name: "", subject: "", body: "" };
        renderMailApp();
      } else if (act === "confirm-save-tpl") {
        const name = document.getElementById("mail-tpl-name")?.value || "";
        const subject = document.getElementById("mail-tpl-subject")?.value || "";
        const body = document.getElementById("mail-tpl-body")?.value || "";
        const res = await mailNui("mailSaveTemplate", { name, subject, body });
        if (res.ok) {
          applyServerPayload(res);
          mailState.modal = null;
          renderMailApp();
        }
      } else if (act === "save-viewed-doc") {
        if (mailState.modalData) saveDocumentToArchivos(mailState.modalData);
        mailState.modal = null;
        renderMailApp();
      } else if (act === "send-mail") {
        syncComposeInputsFromDom();
        const inp = document.getElementById("mail-compose-to-input");
        if (inp && inp.value.trim()) addRecipientsFromText(inp.value);
        if (!mailState.compose.recipients.length) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Correo", icon: "alert-circle", title: "Falta destinatario", message: "Añade al menos un correo @dpmail.com.", duration: 3000 });
          }
          return;
        }
        const res = await mailNui("mailSend", mailState.compose);
        if (!res.ok) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Correo", icon: "alert-circle", title: "No enviado", message: res.message || "Error al enviar.", duration: 3500 });
          }
          return;
        }
        applyServerPayload(res);
        mailState.composeOpen = false;
        mailState.folder = "sent";
        renderMailApp();
        if (typeof showNotification === "function") {
          showNotification({ appName: "Correo", icon: "send", title: "Correo enviado", message: "Tu mensaje se ha entregado correctamente.", duration: 2800 });
        }
      }
      return;
    }

    if (!e.target.closest("#mail-tpl-select")) {
      document.getElementById("mail-tpl-select")?.classList.remove("is-open");
    }
  });

  // Live incoming mail push from FiveM server
  window.addEventListener("message", async ({ data }) => {
    if (data?.action === "newMail") {
      const root = document.getElementById("mail-app");
      if (root && !root.hidden) {
        const res = await mailNui("mailBootstrap");
        applyServerPayload(res);
        renderMailApp();
      }
    }
  });

  (window.DP_APP_HANDLERS ||= {}).mail = openMailApp;
  window.DP_MAIL_DEBUG = {
    openCompose() {
      mailState.composeOpen = true;
      renderMailApp();
    },
    openAccounts() {
      mailState.modal = "accounts";
      renderMailApp();
    },
    selectFirst() {
      if (mailState.messages[0]) {
        mailState.selectedBoxId = mailState.messages[0].boxId;
        renderMailApp();
      }
    },
  };
})();
