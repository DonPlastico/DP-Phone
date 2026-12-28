// ============================================================================
// DP-PHONE · APP SOCIAL v2 (3 COLS EDITORIAL, BUSCAR LIMPIO, SCROLL UP ANIMADO, PERFIL RP)
// ============================================================================
(window.DESKTOP_APPS ||= []).push({
  id: "social",
  cat: "Comunicación",
  name: "Social",
  icon: "heart",
  c: ["#ff7aa8", "#d42a6b"],
  desc: "Red social de la ciudad: perfiles, fotos, historias y Reels",
  size: 400,
});

(function initSocialApp() {
  const rootEl = document.getElementById("social-app");
  if (!rootEl) return;

  const ACHIEVEMENTS_CATALOG = [
    { id: "first_post", title: "Primera publicación", desc: "Publica tu primer post en Social", icon: "edit" },
    { id: "photographer", title: "Fotógrafo urbano", desc: "Sube 3 o más fotos o vídeos", icon: "camera" },
    { id: "influencer", title: "Influencer LS", desc: "Consigue 5 o más seguidores", icon: "users" },
    { id: "viral", title: "Tendencia viral", desc: "Recibe 10 o más me gusta", icon: "heart" },
    { id: "storyteller", title: "Creador de historias", desc: "Publica tu primera historia de 24h", icon: "sparkles" },
    { id: "conversationalist", title: "Voz de la ciudad", desc: "Comenta en 3 o más publicaciones", icon: "message-circle" },
  ];

  const RP_STATUS_PRESETS = [
    "En servicio",
    "De ruta por Los Santos",
    "En el taller",
    "Disponible para eventos",
    "Buscando socios",
    "Fuera de servicio",
  ];

  const LS_LOCATIONS_PRESETS = [
    "Legion Square",
    "Vinewood Hills",
    "Del Perro Pier",
    "Mirror Park",
    "Strawberry",
    "Burton",
    "Vespucci Beach",
    "Rockford Hills",
    "Sandy Shores",
    "Paleto Bay",
  ];

  const COMPOSE_CATEGORIES = ["General", "Foto del día", "Motor", "Evento", "Negocio", "Aviso"];

  const QUICK_HASHTAGS = ["#LosSantos", "#TuningLS", "#Eventos", "#LSPD", "#WeazelNews", "#Vinewood"];

  const state = {
    bootstrapped: false,
    bootstrappedImei: null,
    loading: false,
    activeAccount: null,
    sessions: [],
    posts: [],
    stories: [],
    drafts: [],
    users: [],
    availableEmails: [],
    tab: "home", // "home" | "search" | "compose" | "scrollup" | "profile"
    feedMode: "for_you", // "for_you" | "following"
    searchQuery: "",
    searchCategory: "all", // "all" | "people" | "posts" | "comments"
    profileTab: "posts", // "posts" | "photos" | "text" | "replies" | "saved" | "achievements"
    viewingProfileId: null,
    hasNewPostsBanner: false,
    authMode: "local", // "local" | "email" | "login"
    showPass: false,
    authError: "",
    authForceOpen: false,
    // Compose
    composeDraftId: 0,
    composeContent: "",
    composeCategory: "General",
    composeMentions: "",
    composeLocation: "",
    composeMediaUrl: "",
    composeMediaType: "image",
    composeQuotePostId: null,
    galleryPickerTarget: null, // null | "compose" | "story" | "avatar" | "banner"
    galleryPhotos: [],
    // Interacción
    openCommentsPostId: null,
    reelIndex: 0,
    reelMenuPostId: null,
    reelWheelLock: 0,
    activeStory: null,
    storyViewer: null, // { groups, groupIdx, itemIdx }
    storyModalOpen: false,
    storyUrl: "",
    editProfileOpen: false,
    accountsModalOpen: false,
    linkEmailModalOpen: false,
  };

  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  const ico = (name, cls = "ui-icon") =>
    typeof window.iconifySvg === "function" ? window.iconifySvg(name, cls) : "";

  const currentImei = () => String(window.PhoneData?.imei || "IMEI-WEB-PREVIEW");

  function avatarHtml(name, url, sizeCls = "") {
    const initials =
      String(name || "?")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0] || "")
        .join("")
        .toUpperCase() || "S";
    if (url) {
      return `<span class="soc-avatar ${sizeCls}"><img src="${esc(url)}" alt="${esc(name)}" onerror="this.remove()" /></span>`;
    }
    return `<span class="soc-avatar ${sizeCls}">${esc(initials)}</span>`;
  }

  function verifiedStarHtml() {
    return `<span class="soc-verified-star" data-tooltip="Cuenta verificada">${ico("star")}</span>`;
  }

  function formatPostRichText(text) {
    return esc(text)
      .replace(/(#[a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ]+)/g, '<span class="soc-hashtag">$1</span>')
      .replace(/(@[a-zA-Z0-9_]+)/g, '<span class="soc-mention">$1</span>');
  }

  function formatDateShort(raw) {
    if (!raw) return "Hoy";
    const s = String(raw).trim();
    const num = Number(s);
    if (!Number.isNaN(num) && num > 1000000000) {
      const ms = num > 1e11 ? num : num * 1000;
      const d = new Date(ms);
      if (!Number.isNaN(d.getTime())) {
        const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
        const dd = String(d.getDate()).padStart(2, "0");
        const hh = String(d.getHours()).padStart(2, "0");
        const mi = String(d.getMinutes()).padStart(2, "0");
        return `${dd} ${months[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mi}`;
      }
    }
    const m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return `${m[3]}/${m[2]}/${m[1]}`;
    return s.slice(0, 16);
  }

  function extractTrends() {
    const counts = new Map();
    state.posts.forEach((p) => {
      const matches = String(p.content || "").match(/#[a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ]+/g) || [];
      matches.forEach((tag) => {
        const key = tag.toLowerCase();
        const prev = counts.get(key) || { tag, count: 0 };
        prev.count += 1;
        counts.set(key, prev);
      });
    });
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }

  async function socialNui(action, payload = {}) {
    if (typeof window.nui !== "function") {
      return { ok: false, webPreview: true };
    }
    try {
      const res = await window.nui(action, { imei: currentImei(), ...payload });
      return res || { ok: false };
    } catch {
      return { ok: false, message: "Error de conexión con el servidor." };
    }
  }

  function applyBootstrap(res) {
    if (!res || !res.ok) return;
    state.activeAccount = res.activeAccount || null;
    state.sessions = Array.isArray(res.sessions) ? res.sessions : [];
    state.posts = Array.isArray(res.posts) ? res.posts : [];
    state.stories = Array.isArray(res.stories) ? res.stories : [];
    state.drafts = Array.isArray(res.drafts) ? res.drafts : [];
    state.users = Array.isArray(res.users) ? res.users : [];
    state.availableEmails = Array.isArray(res.availableEmails) ? res.availableEmails : [];
    state.hasNewPostsBanner = false;
    if (res.toast && typeof window.showNotification === "function") {
      window.showNotification({
        appName: "Social",
        icon: "heart",
        title: "Social",
        message: res.toast,
      });
    }
  }

  async function refreshSocial({ silent = false } = {}) {
    const imei = currentImei();
    if (state.bootstrappedImei && state.bootstrappedImei !== imei) {
      state.bootstrapped = false;
      state.activeAccount = null;
    }
    state.loading = true;
    const res = await socialNui("socialBootstrap", {});
    state.loading = false;
    state.bootstrapped = true;
    state.bootstrappedImei = imei;
    if (res?.ok) {
      applyBootstrap(res);
    } else if (res?.webPreview && !state.posts.length) {
      // Solo para capturas fuera de FiveM (navegador local)
      state.activeAccount = {
        id: 999,
        handle: "alex_ls",
        displayName: "Alex LS",
        bio: "Ciudadano de Los Santos · Fotografía urbana y motor.",
        avatarUrl: "",
        bannerUrl: "",
        affiliation: "Benny's Motorworks",
        rpStatus: "De ruta por Los Santos",
        rpLocation: "Mirror Park",
        accountMode: "local",
        hasEmail: false,
        email: "",
        jobBadge: "Organismo público · LSPD",
        isVerified: true,
        isPrivate: false,
        followersCount: 12,
        followingCount: 4,
        postsCount: 2,
        likesReceived: 36,
        unlockedAchievements: ["first_post", "influencer", "storyteller"],
        pinnedAchievements: ["first_post", "influencer"],
        createdAt: "2026-12-25",
      };
      state.sessions = [state.activeAccount];
      state.users = [
        { id: 1, handle: "lspd_oficial", displayName: "LSPD Oficial", avatarUrl: "https://docs.fivem.net/vehicles/police3.webp", jobBadge: "Organismo público · LSPD", isVerified: true, isFollowing: true, followersCount: 48, followingCount: 3, postsCount: 12, createdAt: "2026-12-01" },
        { id: 2, handle: "bennys_ls", displayName: "Benny's Motorworks", avatarUrl: "https://docs.fivem.net/vehicles/elegy.webp", affiliation: "Benny's", isVerified: true, isFollowing: true, followersCount: 34, followingCount: 6, postsCount: 9, createdAt: "2026-12-05" },
      ];
      state.posts = [
        {
          id: 1,
          accountId: 1,
          authorHandle: "lspd_oficial",
          authorName: "LSPD Oficial",
          authorAvatar: "https://docs.fivem.net/vehicles/police3.webp",
          authorVerified: true,
          authorJobBadge: "Organismo público · LSPD",
          isFollowingAuthor: true,
          title: "Operativo de seguridad en Legion Square",
          content: "Reforzamos la vigilancia nocturna en el centro de Los Santos. #LSPD #LosSantos",
          mentions: "@weazel_news",
          rpLocation: "Legion Square",
          mediaUrl: "https://docs.fivem.net/vehicles/police3.webp",
          mediaType: "image",
          likesCount: 14,
          commentsCount: 1,
          repostsCount: 3,
          createdAt: "2026-12-25",
          comments: [{ id: 1, authorHandle: "bennys_ls", authorName: "Benny's", content: "Todo despejado por Strawberry!" }],
        },
        {
          id: 2,
          accountId: 2,
          authorHandle: "bennys_ls",
          authorName: "Benny's Motorworks",
          authorAvatar: "https://docs.fivem.net/vehicles/elegy.webp",
          authorVerified: true,
          authorJobBadge: "",
          isFollowingAuthor: true,
          title: "Concentración Tuning · Viernes 22:00",
          content: "Parte 1 del encuentro Benny's x Mirror Park. #TuningLS #LosSantos",
          mentions: "",
          rpLocation: "Mirror Park",
          mediaUrl: "https://docs.fivem.net/vehicles/elegy.webp",
          mediaType: "image",
          likesCount: 22,
          commentsCount: 0,
          repostsCount: 5,
          createdAt: "2026-12-25",
          comments: [],
        },
      ];
      state.stories = [
        { id: 1, accountId: 1, authorHandle: "lspd_oficial", authorName: "LSPD Oficial", authorAvatar: "https://docs.fivem.net/vehicles/police3.webp", isFollowing: true, mediaUrl: "https://docs.fivem.net/vehicles/police2.webp", mediaType: "image", caption: "Patrulla nocturna activa" },
      ];
    }
    if (!silent || !rootEl.hidden) {
      render();
    }
  }

  async function loadGalleryForPicker(target) {
    state.galleryPickerTarget = target;
    let rows = [];
    if (Array.isArray(window.DPPhoneGalleryDbCache) && window.DPPhoneGalleryDbCache.length) {
      rows = window.DPPhoneGalleryDbCache;
    } else if (typeof window.nui === "function") {
      try {
        const res = await window.nui("getGalleryPhotos", { imei: currentImei() });
        if (Array.isArray(res)) rows = res;
      } catch {}
    }
    state.galleryPhotos = rows.filter((r) => String(r?.image_url || "").trim().length > 0);
    render();
  }

  function renderAuthScreen() {
    const canCancel = state.authForceOpen && state.activeAccount;
    const isEmailReg = state.authMode === "email";
    const isLogin = state.authMode === "login";
    const passType = state.showPass ? "text" : "password";

    return `
      <header class="soc-topbar">
        <div class="soc-brand">
          <span class="dp-app-brand-badge">${ico("heart")}</span>
          <div>
            <span class="soc-eyebrow">IFRUIT OS · RED SOCIAL</span>
            <div class="soc-title-row">
              <h2>Social</h2>
              <span class="soc-pill">ACCESO</span>
            </div>
          </div>
        </div>
        ${canCancel ? `<button type="button" class="soc-btn is-sm" id="soc-cancel-add-acc">Volver</button>` : ""}
      </header>

      <div class="soc-auth-shell">
        <form class="soc-auth-card" id="soc-auth-form" autocomplete="off">
          <div class="soc-auth-head">
            <h3>${isLogin ? "Iniciar sesión con correo" : isEmailReg ? "Crear cuenta con correo" : "Crear cuenta local (IMEI)"}</h3>
            <p>${
              isLogin
                ? "Accede a tu cuenta desde cualquier móvil usando tu correo y contraseña."
                : isEmailReg
                  ? "Vinculada a tu correo: podrás abrirla y usarla en otros móviles."
                  : "Se guarda únicamente en este móvil (IMEI). Podrás vincular un correo más adelante."
            }</p>
          </div>

          <div class="soc-mode-tabs">
            <button type="button" class="soc-mode-tab ${state.authMode === "local" ? "active" : ""}" data-soc-auth-mode="local">Local (IMEI)</button>
            <button type="button" class="soc-mode-tab ${state.authMode === "email" ? "active" : ""}" data-soc-auth-mode="email">Con correo</button>
            <button type="button" class="soc-mode-tab ${state.authMode === "login" ? "active" : ""}" data-soc-auth-mode="login">Iniciar sesión</button>
          </div>

          ${
            !isLogin
              ? `
            <div class="soc-field">
              <label>Nombre de usuario (@handle)</label>
              <input class="soc-input" type="text" id="soc-auth-handle" placeholder="ej. alex_ls (sin espacios)" autocomplete="username" />
            </div>
            <div class="soc-field">
              <label>Nombre visible</label>
              <input class="soc-input" type="text" id="soc-auth-name" placeholder="Tu nombre en el perfil" />
            </div>
          `
              : ""
          }

          ${
            isEmailReg || isLogin
              ? `
            <div class="soc-field">
              <label>Correo electrónico</label>
              <input class="soc-input" type="text" id="soc-auth-email" list="soc-imei-emails" placeholder="tu_correo@dpmail.com" autocomplete="username" />
              <datalist id="soc-imei-emails">
                ${state.availableEmails.map((em) => `<option value="${esc(em)}"></option>`).join("")}
              </datalist>
            </div>
            <div class="soc-field">
              <label>Contraseña</label>
              <div class="soc-pass-wrap">
                <input class="soc-input" type="${passType}" id="soc-auth-pass" placeholder="Mínimo 4 caracteres" autocomplete="${isLogin ? "current-password" : "new-password"}" />
                <button type="button" class="soc-pass-eye" id="soc-toggle-pass" title="Mostrar/ocultar">
                  ${ico(state.showPass ? "eye-off" : "eye")}
                </button>
              </div>
            </div>
          `
              : ""
          }

          ${
            isEmailReg
              ? `
            <div class="soc-field">
              <label>Confirmar contraseña</label>
              <input class="soc-input" type="${passType}" id="soc-auth-pass2" placeholder="Repite tu contraseña" autocomplete="new-password" />
            </div>
          `
              : ""
          }

          ${state.authError ? `<div class="soc-err-line">${esc(state.authError)}</div>` : ""}

          <button type="submit" class="soc-btn primary">
            ${isLogin ? "Entrar a mi cuenta" : "Crear cuenta y entrar"}
          </button>
        </form>
      </div>
    `;
  }

  function renderPostCard(p) {
    const isLiked = Boolean(p.myReaction);
    const isOpenComments = state.openCommentsPostId === p.id;
    const isVideo = p.mediaType === "video" || /\.(webm|mp4|mov)(\?|$)/i.test(p.mediaUrl || "");
    const quoteTarget = p.quotePostId ? state.posts.find((x) => x.id === p.quotePostId) : null;

    return `
      <article class="soc-post-card" data-soc-post-id="${p.id}">
        <div class="soc-post-head">
          <div class="soc-post-author" data-soc-open-profile="${p.accountId}">
            ${avatarHtml(p.authorName, p.authorAvatar)}
            <div class="soc-author-lines">
              <div class="soc-author-top">
                <strong>${esc(p.authorName)}</strong>
                ${p.authorVerified ? verifiedStarHtml() : ""}
                ${p.authorJobBadge ? `<span class="soc-job-badge">${esc(p.authorJobBadge)}</span>` : ""}
              </div>
              <span class="soc-author-handle">@${esc(p.authorHandle)}</span>
            </div>
          </div>
          <span class="soc-post-date">${esc(formatDateShort(p.createdAt))}</span>
        </div>

        ${p.content ? `<p class="soc-post-text">${formatPostRichText(p.content)}</p>` : ""}

        ${
          p.mentions || p.rpLocation
            ? `
          <div class="soc-post-meta-tags">
            ${p.rpLocation ? `<span class="soc-pill">${ico("map-pin")} ${esc(p.rpLocation)}</span>` : ""}
            ${p.mentions ? `<span class="soc-pill">Con ${esc(p.mentions)}</span>` : ""}
          </div>
        `
            : ""
        }

        ${
          quoteTarget
            ? `
          <div class="soc-quote-box">
            <strong>@${esc(quoteTarget.authorHandle)}</strong> · ${esc(quoteTarget.title || quoteTarget.content).slice(0, 110)}
          </div>
        `
            : ""
        }

        ${
          p.mediaUrl
            ? `
          <div class="soc-post-media">
            ${
              isVideo
                ? `<video src="${esc(p.mediaUrl)}" controls preload="metadata" playsinline></video>`
                : `<img src="${esc(p.mediaUrl)}" alt="Publicación" loading="lazy" />`
            }
          </div>
        `
            : ""
        }

        <div class="soc-post-actions">
          <div class="soc-act-group">
            <button type="button" class="soc-act-btn ${isLiked ? "is-active" : ""}" data-soc-like="${p.id}">
              ${ico("heart")}<span>${p.likesCount || 0}</span>
            </button>
            <button type="button" class="soc-act-btn ${isOpenComments ? "is-active" : ""}" data-soc-toggle-comments="${p.id}">
              ${ico("message-circle")}<span>${p.commentsCount || (p.comments?.length || 0)}</span>
            </button>
            <button type="button" class="soc-act-btn" data-soc-repost="${p.id}" title="Repostear">
              ${ico("repeat")}<span>${p.repostsCount || 0}</span>
            </button>
            <button type="button" class="soc-act-btn" data-soc-quote="${p.id}" title="Citar">
              ${ico("edit")}<span>Citar</span>
            </button>
          </div>
          <div class="soc-act-group">
            <button type="button" class="soc-act-btn ${p.isBookmarked ? "is-active" : ""}" data-soc-bookmark="${p.id}" title="Guardar en marcadores">
              ${ico("bookmark")}
            </button>
            <button type="button" class="soc-act-btn" data-soc-report="${p.id}" title="Denunciar">
              ${ico("flag")}
            </button>
          </div>
        </div>

        ${
          isOpenComments
            ? `
          <div class="soc-comments-box">
            ${
              (p.comments || []).length
                ? p.comments
                    .map(
                      (c) => `
                <div class="soc-comment-row">
                  ${avatarHtml(c.authorName, c.authorAvatar, "is-xs")}
                  <div class="soc-comment-body">
                    <strong>@${esc(c.authorHandle)}</strong>
                    <span>${esc(c.content)}</span>
                  </div>
                </div>
              `,
                    )
                    .join("")
                : `<div class="soc-author-handle">Sé el primero en responder este hilo.</div>`
            }
            <form class="soc-comment-form" data-soc-comment-form="${p.id}">
              <input class="soc-input" type="text" placeholder="Escribe una respuesta..." autocomplete="off" />
              <button type="submit" class="soc-btn primary is-sm">Responder</button>
            </form>
          </div>
        `
            : ""
        }
      </article>
    `;
  }

  const STORY_DURATION_MS = 4000;
  let storyTimerId = null;
  let storyStartedAt = 0;

  function stopStoryPlayback() {
    if (storyTimerId) {
      clearInterval(storyTimerId);
      storyTimerId = null;
    }
    const vid = document.getElementById("soc-story-active-video");
    if (vid && typeof vid.pause === "function") {
      try { vid.pause(); } catch {}
    }
  }

  function parseClipMetaFromUrl(url) {
    const str = String(url || "");
    const m = str.match(/#dp_clip=([^&]+)/);
    if (!m) return { baseUrl: str, start: 0, end: 4, rot: 0, flipH: 0, flipV: 0, filter: "" };
    const baseUrl = str.split("#dp_clip=")[0];
    try {
      const parsed = JSON.parse(decodeURIComponent(m[1]));
      return {
        baseUrl,
        start: Math.max(0, Number(parsed.start) || 0),
        end: Math.max(0.2, Number(parsed.end) || 4),
        rot: Number(parsed.rot) || 0,
        flipH: parsed.flipH ? 1 : 0,
        flipV: parsed.flipV ? 1 : 0,
        filter: String(parsed.filter || ""),
      };
    } catch {
      return { baseUrl, start: 0, end: 4, rot: 0, flipH: 0, flipV: 0, filter: "" };
    }
  }

  function buildStoryGroups() {
    const me = state.activeAccount;
    const followedStories = state.stories.filter(
      (s) => s.isFollowing || s.accountId === me?.id,
    );
    const map = new Map();
    followedStories.forEach((st) => {
      const aid = Number(st.accountId);
      if (!map.has(aid)) {
        map.set(aid, {
          accountId: aid,
          authorHandle: st.authorHandle,
          authorName: st.authorName,
          authorAvatar: st.authorAvatar,
          authorVerified: Boolean(st.authorVerified),
          items: [],
          hasUnseen: false,
          firstUnseenIdx: -1,
        });
      }
      const g = map.get(aid);
      if (!st.isViewed && g.firstUnseenIdx === -1) {
        g.firstUnseenIdx = g.items.length;
      }
      if (!st.isViewed) g.hasUnseen = true;
      g.items.push(st);
    });
    const groups = Array.from(map.values());
    // Primero no vistas (con las más recientes arriba), al final las vistas por completo (apagadas)
    groups.sort((a, b) => {
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      const lastA = a.items[a.items.length - 1]?.id || 0;
      const lastB = b.items[b.items.length - 1]?.id || 0;
      return lastB - lastA;
    });
    return groups;
  }

  function markCurrentStoryViewed() {
    const sv = state.storyViewer;
    if (!sv || !state.activeAccount) return;
    const grp = sv.groups[sv.groupIdx];
    const st = grp?.items[sv.itemIdx];
    if (!st || st.isViewed) return;
    st.isViewed = true;
    const raw = state.stories.find((x) => x.id === st.id);
    if (raw) raw.isViewed = true;
    grp.hasUnseen = grp.items.some((x) => !x.isViewed);
    socialNui("socialMarkStoryViewed", {
      storyId: st.id,
      accountId: state.activeAccount.id,
    });
  }

  function advanceStoryViewer(delta) {
    stopStoryPlayback();
    const sv = state.storyViewer;
    if (!sv) return;
    const grp = sv.groups[sv.groupIdx];
    if (!grp) {
      state.storyViewer = null;
      render();
      return;
    }
    const nextItem = sv.itemIdx + delta;
    if (nextItem >= 0 && nextItem < grp.items.length) {
      sv.itemIdx = nextItem;
      render();
      return;
    }
    const nextGroup = sv.groupIdx + (delta > 0 ? 1 : -1);
    if (nextGroup >= 0 && nextGroup < sv.groups.length) {
      sv.groupIdx = nextGroup;
      const ng = sv.groups[nextGroup];
      if (delta > 0) {
        const firstUnseen = ng.items.findIndex((x) => !x.isViewed);
        sv.itemIdx = firstUnseen >= 0 ? firstUnseen : 0;
      } else {
        sv.itemIdx = ng.items.length - 1;
      }
      render();
      return;
    }
    state.storyViewer = null;
    render();
  }

  function startStoryTimerAndVideo() {
    stopStoryPlayback();
    const sv = state.storyViewer;
    if (!sv) return;
    const grp = sv.groups[sv.groupIdx];
    const st = grp?.items[sv.itemIdx];
    if (!st) return;

    markCurrentStoryViewed();

    const clip = parseClipMetaFromUrl(st.mediaUrl);
    const maxDurMs = Math.min(STORY_DURATION_MS, Math.max(500, Math.round((clip.end - clip.start) * 1000) || STORY_DURATION_MS));
    const effectiveDurMs = st.mediaType === "video" || /\.(webm|mp4|mov)(\?|$)/i.test(clip.baseUrl)
      ? Math.min(STORY_DURATION_MS, maxDurMs)
      : STORY_DURATION_MS;

    const vid = document.getElementById("soc-story-active-video");
    if (vid) {
      const seekToStart = () => {
        try {
          if (clip.start > 0 && Number.isFinite(vid.duration)) {
            vid.currentTime = Math.min(clip.start, Math.max(0, vid.duration - 0.1));
          } else {
            vid.currentTime = 0;
          }
          vid.play().catch(() => {});
        } catch {}
      };
      if (vid.readyState >= 1) seekToStart();
      else vid.addEventListener("loadedmetadata", seekToStart, { once: true });
    }

    storyStartedAt = Date.now();
    const fillEl = document.getElementById("soc-story-active-fill");
    storyTimerId = setInterval(() => {
      if (!state.storyViewer) {
        stopStoryPlayback();
        return;
      }
      const elapsed = Date.now() - storyStartedAt;
      const pct = Math.min(100, (elapsed / effectiveDurMs) * 100);
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (elapsed >= effectiveDurMs) {
        if (vid) {
          try { vid.pause(); } catch {}
        }
        advanceStoryViewer(1);
      }
    }, 45);
  }

  function renderHomeTab() {
    const me = state.activeAccount;
    const storyGroups = buildStoryGroups();
    const visiblePosts =
      state.feedMode === "following"
        ? state.posts.filter((p) => p.isFollowingAuthor || p.accountId === me?.id)
        : state.posts;
    const savedCount = state.posts.filter((p) => p.isBookmarked).length;
    const trends = extractTrends();
    const officialUsers = state.users.filter((u) => u.id !== me?.id && u.isVerified).slice(0, 7);
    const suggestions = officialUsers.length ? officialUsers : state.users.filter((u) => u.id !== me?.id).slice(0, 6);
    const latestBulletin = state.posts.find((p) => p.authorVerified && /organismo|prensa|gobierno|lspd|ems/i.test(p.authorJobBadge || "")) || state.posts.find((p) => p.authorVerified);

    return `
      <div class="soc-feed-3col">
        <!-- COLUMNA IZQUIERDA: MINI PERFIL + ACCESOS RP -->
        <aside class="soc-col-left">
          <div class="soc-panel soc-mini-me-card">
            <div class="soc-mini-me-banner" data-soc-tab="profile" style="cursor:pointer;${me?.bannerUrl ? `background-image:linear-gradient(180deg, rgba(12,12,16,0.45) 0%, rgba(12,12,16,0.88) 100%), url('${esc(me.bannerUrl)}')` : ""}">
              <div class="soc-mini-me-head">
                ${avatarHtml(me?.displayName, me?.avatarUrl, "is-md")}
                <div class="soc-mini-me-names">
                  <div class="soc-author-top">
                    <strong style="font-size:13px;">${esc(me?.displayName)}</strong>
                    ${me?.isVerified ? verifiedStarHtml() : ""}
                  </div>
                  <span class="soc-author-handle">@${esc(me?.handle)}</span>
                </div>
              </div>
            </div>
            <div class="soc-mini-me-body">
              ${me?.rpStatus ? `<span class="soc-pill" style="align-self:flex-start;">${esc(me.rpStatus)}</span>` : ""}
              <div class="soc-mini-me-stats">
                <div><strong>${me?.followersCount || 0}</strong><span>Seguidores</span></div>
                <div><strong>${me?.followingCount || 0}</strong><span>Siguiendo</span></div>
                <div><strong>${me?.postsCount || 0}</strong><span>Posts</span></div>
              </div>
              <button type="button" class="soc-btn primary is-block" data-soc-tab="compose">
                ${ico("plus")}<span>Nueva publicación</span>
              </button>
            </div>
          </div>

          <div class="soc-panel">
            <span class="soc-panel-title">Accesos rápidos</span>
            <button type="button" class="soc-quick-link" id="soc-go-saved">
              <span>Guardados</span><span class="soc-pill">${savedCount}</span>
            </button>
            <button type="button" class="soc-quick-link" data-soc-tab="compose">
              <span>Borradores</span><span class="soc-pill">${state.drafts.length}</span>
            </button>
            <button type="button" class="soc-quick-link" id="soc-go-achievements">
              <span>Logros RP</span><span class="soc-pill">${(me?.unlockedAchievements || []).length}/${ACHIEVEMENTS_CATALOG.length}</span>
            </button>
          </div>
        </aside>

        <!-- COLUMNA CENTRAL: HISTORIAS + MURO -->
        <main class="soc-col-center" id="soc-feed-scroll">
          <div class="soc-stories-strip">
            <button type="button" class="soc-story-tile is-add" id="soc-open-add-story">
              <span class="soc-story-ring">${ico("plus")}</span>
              <span class="soc-story-name">Tu historia</span>
            </button>
            ${storyGroups
              .map((g) => {
                const thumbItem = g.hasUnseen && g.firstUnseenIdx >= 0 ? g.items[g.firstUnseenIdx] : g.items[g.items.length - 1];
                const clip = parseClipMetaFromUrl(thumbItem?.mediaUrl || "");
                const isVid = thumbItem?.mediaType === "video" || /\.(webm|mp4|mov)(\?|$)/i.test(clip.baseUrl);
                return `
              <button type="button" class="soc-story-tile ${g.hasUnseen ? "" : "is-seen"}" data-soc-open-story-acc="${g.accountId}">
                ${
                  isVid
                    ? `<video class="soc-story-bg" src="${esc(clip.baseUrl)}" muted playsinline preload="metadata"></video>`
                    : `<img class="soc-story-bg" src="${esc(clip.baseUrl || g.authorAvatar)}" alt="${esc(g.authorHandle)}" onerror="this.src='${esc(g.authorAvatar)}'" />`
                }
                <span class="soc-story-shade"></span>
                ${g.items.length > 1 ? `<span class="soc-story-count-tag">${g.items.length}</span>` : ""}
                <span class="soc-story-name">@${esc(g.authorHandle)}</span>
              </button>
            `;
              })
              .join("")}
          </div>

          <div class="soc-feed-bar">
            <div class="soc-subtabs">
              <button type="button" class="soc-subtab ${state.feedMode === "for_you" ? "active" : ""}" data-soc-feed="for_you">Para ti (Global)</button>
              <button type="button" class="soc-subtab ${state.feedMode === "following" ? "active" : ""}" data-soc-feed="following">Siguiendo</button>
            </div>
            <span class="soc-pill">${visiblePosts.length} POSTS</span>
          </div>

          ${
            state.hasNewPostsBanner
              ? `<button type="button" class="soc-new-posts-banner" id="soc-load-new-posts">Nuevas publicaciones disponibles · Pulsa para cargar</button>`
              : ""
          }

          ${
            visiblePosts.length
              ? visiblePosts.map(renderPostCard).join("")
              : `<div class="soc-empty">${
                  state.feedMode === "following"
                    ? "No sigues a ninguna cuenta con publicaciones aún. Explora 'Para ti' o usa Buscar."
                    : "Aún no hay publicaciones. ¡Publica la primera!"
                }</div>`
          }
        </main>

        <!-- COLUMNA DERECHA: BOLETÍN OFICIAL, TENDENCIAS, CUENTAS OFICIALES Y PULSO -->
        <aside class="soc-col-right">
          ${
            latestBulletin
              ? `
            <div class="soc-panel">
              <span class="soc-panel-title">Boletín oficial · Los Santos</span>
              <div class="soc-bulletin-card" data-soc-open-profile="${latestBulletin.accountId}">
                <div class="soc-author-top">
                  <strong style="font-size:11px;">${esc(latestBulletin.authorName)}</strong>
                  ${verifiedStarHtml()}
                </div>
                <p>${esc((latestBulletin.content || "").slice(0, 125))}${(latestBulletin.content || "").length > 125 ? "…" : ""}</p>
                <span class="soc-author-handle">${esc(latestBulletin.rpLocation || "Los Santos")} · ${esc(formatDateShort(latestBulletin.createdAt))}</span>
              </div>
            </div>
          `
              : ""
          }

          <div class="soc-panel">
            <span class="soc-panel-title">Tendencias en Los Santos</span>
            ${
              trends.length
                ? trends
                    .map(
                      (t) => `
                <button type="button" class="soc-trend-item" data-soc-search-trend="${esc(t.tag)}">
                  <strong>${esc(t.tag)}</strong>
                  <span>${t.count} posts</span>
                </button>
              `,
                    )
                    .join("")
                : `<span class="soc-author-handle">Usa #hashtags en tus posts.</span>`
            }
          </div>

          <div class="soc-panel">
            <span class="soc-panel-title">Cuentas oficiales de LS</span>
            ${
              suggestions.length
                ? suggestions
                    .map(
                      (u) => `
                <div class="soc-user-mini">
                  <div class="soc-user-mini-left" data-soc-open-profile="${u.id}">
                    ${avatarHtml(u.displayName, u.avatarUrl, "is-xs")}
                    <div>
                      <div class="soc-author-top">
                        <strong>${esc(u.displayName)}</strong>
                        ${u.isVerified ? verifiedStarHtml() : ""}
                      </div>
                      <small>@${esc(u.handle)}</small>
                    </div>
                  </div>
                  <button type="button" class="soc-btn is-sm ${u.isFollowing ? "" : "primary"}" data-soc-follow="${u.id}">
                    ${u.isFollowing ? "Siguiendo" : "Seguir"}
                  </button>
                </div>
              `,
                    )
                    .join("")
                : `<span class="soc-author-handle">Sin sugerencias disponibles.</span>`
            }
          </div>

          <div class="soc-panel">
            <span class="soc-panel-title">Pulso de la ciudad</span>
            <div class="soc-pulse-grid">
              <div class="soc-pulse-box"><strong>${state.posts.length}</strong><span>Posts</span></div>
              <div class="soc-pulse-box"><strong>${state.stories.length}</strong><span>Historias</span></div>
              <div class="soc-pulse-box"><strong>${state.users.filter((u) => u.isVerified).length}</strong><span>Oficiales</span></div>
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  function renderSearchTab() {
    const q = state.searchQuery.trim().toLowerCase();
    const hasQuery = q.length > 0;
    const cat = state.searchCategory;

    if (!hasQuery) {
      return `
        <div class="soc-search-page">
          <div class="soc-search-bar">
            <div class="soc-search-input-wrap">
              ${ico("search")}
              <input type="text" id="soc-search-input" value="" placeholder="Escribe un @usuario, #tendencia, título o comentario..." autocomplete="off" />
            </div>
          </div>

          <div class="soc-search-idle">
            <span class="soc-search-idle-ico">${ico("search")}</span>
            <h3>Buscar en Social</h3>
            <p>Escribe arriba para buscar personas, publicaciones, ubicaciones o comentarios en tiempo real.</p>
          </div>
        </div>
      `;
    }

    const people = state.users.filter(
      (u) =>
        u.handle.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.bio || "").toLowerCase().includes(q) ||
        (u.affiliation || "").toLowerCase().includes(q),
    );
    const posts = state.posts.filter(
      (p) =>
        (p.title || "").toLowerCase().includes(q) ||
        (p.content || "").toLowerCase().includes(q) ||
        (p.authorHandle || "").toLowerCase().includes(q) ||
        (p.mentions || "").toLowerCase().includes(q) ||
        (p.rpLocation || "").toLowerCase().includes(q),
    );
    const comments = [];
    state.posts.forEach((p) => {
      (p.comments || []).forEach((c) => {
        if ((c.content || "").toLowerCase().includes(q) || (c.authorHandle || "").toLowerCase().includes(q)) {
          comments.push({ ...c, postTitle: p.title || (p.content || "").slice(0, 48) });
        }
      });
    });

    return `
      <div class="soc-search-page">
        <div class="soc-search-bar">
          <div class="soc-search-input-wrap">
            ${ico("search")}
            <input type="text" id="soc-search-input" value="${esc(state.searchQuery)}" placeholder="Buscar personas, publicaciones, #tendencias o comentarios..." autocomplete="off" />
          </div>
          <div class="soc-subtabs">
            <button type="button" class="soc-subtab ${cat === "all" ? "active" : ""}" data-soc-scat="all">Todo</button>
            <button type="button" class="soc-subtab ${cat === "people" ? "active" : ""}" data-soc-scat="people">Personas (${people.length})</button>
            <button type="button" class="soc-subtab ${cat === "posts" ? "active" : ""}" data-soc-scat="posts">Posts (${posts.length})</button>
            <button type="button" class="soc-subtab ${cat === "comments" ? "active" : ""}" data-soc-scat="comments">Comentarios (${comments.length})</button>
          </div>
        </div>

        ${
          cat === "all" || cat === "people"
            ? `
          <span class="soc-panel-title">Personas (${people.length})</span>
          <div class="soc-search-grid">
            ${
              people.length
                ? people
                    .slice(0, 12)
                    .map(
                      (u) => `
                <div class="soc-panel">
                  <div class="soc-user-mini">
                    <div class="soc-user-mini-left" data-soc-open-profile="${u.id}">
                      ${avatarHtml(u.displayName, u.avatarUrl)}
                      <div>
                        <div class="soc-author-top"><strong>${esc(u.displayName)}</strong>${u.isVerified ? verifiedStarHtml() : ""}</div>
                        <small>@${esc(u.handle)} · ${u.followersCount} seguidores</small>
                      </div>
                    </div>
                    ${
                      u.id !== state.activeAccount?.id
                        ? `<button type="button" class="soc-btn is-sm ${u.isFollowing ? "" : "primary"}" data-soc-follow="${u.id}">${u.isFollowing ? "Siguiendo" : "Seguir"}</button>`
                        : ""
                    }
                  </div>
                </div>
              `,
                    )
                    .join("")
                : `<div class="soc-empty">Sin personas para "${esc(state.searchQuery)}".</div>`
            }
          </div>
        `
            : ""
        }

        ${
          cat === "all" || cat === "posts"
            ? `
          <span class="soc-panel-title">Publicaciones (${posts.length})</span>
          ${posts.length ? posts.slice(0, 20).map(renderPostCard).join("") : `<div class="soc-empty">Sin publicaciones para "${esc(state.searchQuery)}".</div>`}
        `
            : ""
        }

        ${
          cat === "all" || cat === "comments"
            ? `
          <span class="soc-panel-title">Comentarios (${comments.length})</span>
          ${
            comments.length
              ? comments
                  .slice(0, 20)
                  .map(
                    (c) => `
              <div class="soc-panel" data-soc-jump-post="${c.postId}" style="cursor:pointer;">
                <div class="soc-author-top"><strong>@${esc(c.authorHandle)}</strong><span class="soc-author-handle">en "${esc(c.postTitle)}"</span></div>
                <p class="soc-post-text">${esc(c.content)}</p>
              </div>
            `,
                  )
                  .join("")
              : `<div class="soc-empty">Sin comentarios para "${esc(state.searchQuery)}".</div>`
          }
        `
            : ""
        }
      </div>
    `;
  }

  function renderComposePreviewInner() {
    const me = state.activeAccount;
    const isVid = state.composeMediaType === "video" || /\.(webm|mp4|mov)(\?|$)/i.test(state.composeMediaUrl || "");
    const locLabel = state.composeLocation || "";
    const catLabel = state.composeCategory && state.composeCategory !== "General" ? state.composeCategory : "";
    return `
      <article class="soc-post-card" style="margin:0;">
        <div class="soc-post-head">
          <div class="soc-post-author">
            ${avatarHtml(me?.displayName, me?.avatarUrl)}
            <div class="soc-author-lines">
              <div class="soc-author-top">
                <strong>${esc(me?.displayName || "Tu perfil")}</strong>
                ${me?.isVerified ? verifiedStarHtml() : ""}
                ${me?.jobBadge ? `<span class="soc-job-badge">${esc(me.jobBadge)}</span>` : ""}
              </div>
              <span class="soc-author-handle">@${esc(me?.handle || "usuario")}</span>
            </div>
          </div>
          <span class="soc-post-date">Ahora mismo</span>
        </div>

        <p class="soc-post-text">${
          state.composeContent.trim()
            ? formatPostRichText(state.composeContent)
            : '<span style="color:rgba(255,255,255,0.35);">Tu publicación aparecerá aquí en tiempo real mientras escribes...</span>'
        }</p>

        ${
          locLabel || catLabel || state.composeMentions
            ? `
          <div class="soc-post-meta-tags">
            ${catLabel ? `<span class="soc-pill">${esc(catLabel)}</span>` : ""}
            ${locLabel ? `<span class="soc-pill">${ico("map-pin")} ${esc(locLabel)}</span>` : ""}
            ${state.composeMentions ? `<span class="soc-pill">Con ${esc(state.composeMentions)}</span>` : ""}
          </div>
        `
            : ""
        }

        ${
          state.composeMediaUrl
            ? `
          <div class="soc-post-media" style="max-height:190px;">
            ${isVid ? `<video src="${esc(state.composeMediaUrl)}" controls playsinline></video>` : `<img src="${esc(state.composeMediaUrl)}" alt="Vista previa" />`}
          </div>
        `
            : ""
        }

        <div class="soc-post-actions">
          <div class="soc-act-group">
            <span class="soc-act-btn">${ico("heart")}<span>0</span></span>
            <span class="soc-act-btn">${ico("message-circle")}<span>0</span></span>
            <span class="soc-act-btn">${ico("repeat")}<span>0</span></span>
          </div>
          <span class="soc-act-btn">${ico("bookmark")}</span>
        </div>
      </article>
    `;
  }

  function updateComposePreviewLive() {
    const previewBox = document.getElementById("soc-live-preview-box");
    if (previewBox) previewBox.innerHTML = renderComposePreviewInner();
    const counter = document.getElementById("soc-comp-charcount");
    if (counter) counter.textContent = `${state.composeContent.length} / 500`;
  }

  function renderComposeTab() {
    const officialMentions = state.users.filter((u) => u.isVerified).slice(0, 6);
    return `
      <div class="soc-compose-page">
        <div class="soc-panel" style="padding:16px 18px;gap:12px;">
          <div class="soc-modal-head">
            <h3>${state.composeDraftId ? "Editar borrador" : state.composeQuotePostId ? "Citar publicación" : "Nueva publicación"}</h3>
            ${state.composeDraftId ? `<span class="soc-pill">BORRADOR</span>` : `<span class="soc-pill">VISTA PREVIA EN VIVO</span>`}
          </div>

          <div class="soc-field">
            <label>Descripción</label>
            <textarea class="soc-textarea" id="soc-comp-content" maxlength="500" style="min-height:105px;" placeholder="¿Qué está pasando en Los Santos? Usa #hashtags y @menciones...">${esc(state.composeContent)}</textarea>
            <div class="soc-char-row">
              <span>Soporta #tendencias y @menciones resaltadas</span>
              <strong id="soc-comp-charcount">${state.composeContent.length} / 500</strong>
            </div>
          </div>

          <div class="soc-field">
            <label>Hashtags rápidos</label>
            <div class="soc-compose-chips">
              ${QUICK_HASHTAGS.map((tag) => `<button type="button" class="soc-chip-btn" data-soc-add-tag="${esc(tag)}">${esc(tag)}</button>`).join("")}
            </div>
          </div>

          <div class="soc-field">
            <label>Categoría</label>
            <div class="soc-compose-chips">
              ${COMPOSE_CATEGORIES.map((c) => `<button type="button" class="soc-chip-btn ${state.composeCategory === c ? "active" : ""}" data-soc-comp-cat="${esc(c)}">${esc(c)}</button>`).join("")}
            </div>
          </div>

          <div class="soc-compose-row2">
            <div class="soc-field">
              <label>Mencionar cuentas</label>
              <input class="soc-input" type="text" id="soc-comp-mentions" value="${esc(state.composeMentions)}" placeholder="ej. @lspd_oficial @bennys_ls" />
            </div>
            <div class="soc-field">
              <label>Ubicación en Los Santos</label>
              <input class="soc-input" type="text" id="soc-comp-location" list="soc-ls-locs" value="${esc(state.composeLocation)}" placeholder="ej. Vinewood Hills, Mirror Park" />
              <datalist id="soc-ls-locs">${LS_LOCATIONS_PRESETS.map((loc) => `<option value="${esc(loc)}"></option>`).join("")}</datalist>
            </div>
          </div>

          ${
            officialMentions.length
              ? `
            <div class="soc-compose-chips">
              ${officialMentions.map((u) => `<button type="button" class="soc-chip-btn" data-soc-add-mention="@${esc(u.handle)}">@${esc(u.handle)}</button>`).join("")}
            </div>
          `
              : ""
          }

          <div class="soc-field">
            <label>Foto o Vídeo (URL, Mi Galería o Cámara)</label>
            <div style="display:flex;gap:6px;">
              <input class="soc-input" type="text" id="soc-comp-media" value="${esc(state.composeMediaUrl)}" placeholder="https://... (PNG/JPG/WEBP/MP4/WEBM)" />
              <button type="button" class="soc-btn" id="soc-comp-pick-gallery">${ico("photo")}<span>Galería</span></button>
              <button type="button" class="soc-btn" id="soc-comp-pick-camera">${ico("camera")}<span>Cámara</span></button>
              ${state.composeMediaUrl ? `<button type="button" class="soc-btn" id="soc-comp-clear-media">Quitar</button>` : ""}
            </div>
          </div>

          ${
            state.galleryPickerTarget === "compose"
              ? `
            <div class="soc-gallery-inline">
              ${
                state.galleryPhotos.length
                  ? state.galleryPhotos
                      .map((g) => {
                        const u = String(g.image_url || "").trim();
                        const vid = /\.(webm|mp4|mov)(\?|$)/i.test(u);
                        return `<button type="button" class="soc-gal-thumb" data-soc-pick-gal-url="${esc(u)}" data-soc-pick-gal-vid="${vid ? 1 : 0}">
                          ${vid ? `<video src="${esc(u)}" muted playsinline></video>` : `<img src="${esc(u)}" alt="Galería" />`}
                        </button>`;
                      })
                      .join("")
                  : `<div class="soc-empty" style="grid-column:1/-1;padding:12px;">Sin fotos en tu Galería.</div>`
              }
            </div>
          `
              : ""
          }

          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:auto;">
            <button type="button" class="soc-btn" id="soc-comp-cancel">Cancelar</button>
            <button type="button" class="soc-btn" id="soc-comp-save-draft">${ico("file-text")}<span>Guardar borrador</span></button>
            <button type="button" class="soc-btn primary" id="soc-comp-publish">${ico("send")}<span>Publicar</span></button>
          </div>
        </div>

        <aside class="soc-compose-right">
          <div class="soc-panel">
            <span class="soc-panel-title">Vista previa en vivo</span>
            <div class="soc-preview-shell" id="soc-live-preview-box">
              ${renderComposePreviewInner()}
            </div>
          </div>

          <div class="soc-panel">
            <span class="soc-panel-title">Mis borradores (${state.drafts.length})</span>
            ${
              state.drafts.length
                ? state.drafts
                    .map(
                      (d) => `
                <div class="soc-comment-row" style="flex-direction:column;gap:6px;">
                  <span class="soc-post-text" style="font-size:11px;">${esc((d.content || "Borrador vacío").slice(0, 90))}</span>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="soc-btn is-sm primary" data-soc-load-draft="${d.id}">Editar</button>
                    <button type="button" class="soc-btn is-sm" data-soc-del-draft="${d.id}">Borrar</button>
                  </div>
                </div>
              `,
                    )
                    .join("")
                : `<span class="soc-author-handle">No tienes borradores guardados.</span>`
            }
          </div>
        </aside>
      </div>
    `;
  }

  function renderScrollUpTab() {
    const mediaPosts = state.posts.filter((p) => p.mediaUrl);
    if (!mediaPosts.length) {
      return `<div class="soc-search-page"><div class="soc-empty">Aún no hay fotos ni vídeos publicados en Snapmatic.</div></div>`;
    }

    const slidesHtml = mediaPosts
      .map((p, idx) => {
        const isVideo = p.mediaType === "video" || /\.(webm|mp4|mov)(\?|$)/i.test(p.mediaUrl || "");
        const isLiked = Boolean(p.myReaction);
        const isOwn = p.accountId === state.activeAccount?.id;
        const menuOpen = state.reelMenuPostId === p.id;

        return `
          <section class="soc-reel-slide" data-soc-reel-idx="${idx}">
            ${!isVideo ? `<div class="soc-reel-bg-blur" style="background-image:url('${esc(p.mediaUrl)}')"></div>` : ""}
            ${
              isVideo
                ? `<video class="soc-reel-media" src="${esc(p.mediaUrl)}" loop controls playsinline></video>`
                : `<img class="soc-reel-media" src="${esc(p.mediaUrl)}" alt="Snapmatic" />`
            }
            <div class="soc-reel-gradient"></div>

            <div class="soc-reel-info">
              <div class="soc-reel-author" data-soc-open-profile="${p.accountId}" style="cursor:pointer;">
                ${avatarHtml(p.authorName, p.authorAvatar)}
                <div>
                  <div class="soc-author-top">
                    <strong>@${esc(p.authorHandle)}</strong>
                    ${p.authorVerified ? verifiedStarHtml() : ""}
                  </div>
                  ${p.authorJobBadge ? `<span class="soc-job-badge">${esc(p.authorJobBadge)}</span>` : ""}
                </div>
                ${
                  !isOwn
                    ? `<button type="button" class="soc-btn is-sm ${p.isFollowingAuthor ? "" : "primary"}" data-soc-follow="${p.accountId}">${p.isFollowingAuthor ? "Siguiendo" : "Seguir"}</button>`
                    : ""
                }
              </div>
              ${p.content ? `<p class="soc-post-text">${formatPostRichText(p.content)}</p>` : ""}
              ${p.rpLocation ? `<span class="soc-pill" style="align-self:flex-start;">${ico("map-pin")} ${esc(p.rpLocation)}</span>` : ""}
            </div>

            <div class="soc-reel-rail">
              <button type="button" class="soc-reel-btn ${isLiked ? "is-active" : ""}" data-soc-like="${p.id}" title="Me gusta">
                ${ico("heart")}<span>${p.likesCount || 0}</span>
              </button>
              <button type="button" class="soc-reel-btn" data-soc-reel-comments="${p.id}" title="Comentar">
                ${ico("message-circle")}<span>${p.commentsCount || 0}</span>
              </button>
              <button type="button" class="soc-reel-btn" data-soc-repost="${p.id}" title="Repostear">
                ${ico("repeat")}<span>${p.repostsCount || 0}</span>
              </button>
              <button type="button" class="soc-reel-btn ${p.isBookmarked ? "is-active" : ""}" data-soc-bookmark="${p.id}" title="Guardar">
                ${ico("bookmark")}
              </button>
              <button type="button" class="soc-reel-btn ${menuOpen ? "is-active" : ""}" data-soc-reel-more="${p.id}" title="Más opciones">
                <span>···</span>
              </button>
            </div>

            ${
              menuOpen
                ? `
              <div class="soc-reel-menu">
                <button type="button" data-soc-save-gallery="${esc(p.mediaUrl)}">${ico("download")}<span>Guardar en Galería</span></button>
                <button type="button" data-soc-open-profile="${p.accountId}">${ico("user")}<span>Ver perfil</span></button>
                <button type="button" data-soc-report="${p.id}">${ico("flag")}<span>Denunciar contenido</span></button>
              </div>
            `
                : ""
            }
          </section>
        `;
      })
      .join("");

    return `
      <div class="soc-scrollup-wrap">
        <div class="soc-scrollup-scroller" id="soc-scrollup-scroller">
          ${slidesHtml}
        </div>
      </div>
    `;
  }

  function scrollReelTo(targetIndex, smooth = true) {
    const scroller = document.getElementById("soc-scrollup-scroller");
    if (!scroller) return;
    const total = scroller.querySelectorAll(".soc-reel-slide").length;
    if (!total) return;
    const clamped = Math.max(0, Math.min(total - 1, targetIndex));
    state.reelIndex = clamped;
    scroller.scrollTo({
      top: clamped * scroller.clientHeight,
      behavior: smooth ? "smooth" : "auto",
    });
    const counter = document.getElementById("soc-reel-counter");
    if (counter) counter.textContent = `${clamped + 1} / ${total}`;
  }

  function renderProfileTab() {
    const isOwn = !state.viewingProfileId || state.viewingProfileId === state.activeAccount?.id;
    const profile = isOwn
      ? state.activeAccount
      : state.users.find((u) => u.id === state.viewingProfileId) || state.activeAccount;

    if (!profile) return "";
    const isBlockedPrivate = !isOwn && profile.isPrivate && !profile.isFollowing;
    const userPosts = state.posts.filter((p) => p.accountId === profile.id);
    const mediaPosts = userPosts.filter((p) => p.mediaUrl);
    const textPosts = userPosts.filter((p) => !p.mediaUrl);
    const savedPosts = isOwn ? state.posts.filter((p) => p.isBookmarked) : [];
    const userReplies = [];
    state.posts.forEach((p) => {
      (p.comments || []).forEach((c) => {
        if (c.accountId === profile.id) userReplies.push({ ...c, postTitle: p.title || (p.content || "").slice(0, 48) });
      });
    });

    const unlocked = Array.isArray(profile.unlockedAchievements) ? profile.unlockedAchievements : [];
    const pinned = Array.isArray(profile.pinnedAchievements) ? profile.pinnedAchievements : [];
    const folPct = Math.min(100, Math.round(((profile.followersCount || 0) / 10) * 100));
    const postPct = Math.min(100, Math.round(((profile.postsCount || userPosts.length) / 5) * 100));
    const verifyPct = Math.round((folPct + postPct) / 2);

    return `
      <div class="soc-profile-page">
        <div class="soc-profile-hero">
          <div class="soc-profile-banner" ${profile.bannerUrl ? `style="background-image:linear-gradient(180deg, rgba(12,12,16,0.42) 0%, rgba(12,12,16,0.9) 100%), url('${esc(profile.bannerUrl)}')"` : ""}>
            <div class="soc-profile-top">
              <div class="soc-profile-id">
                ${avatarHtml(profile.displayName, profile.avatarUrl, "is-xl")}
                <div style="display:flex;flex-direction:column;gap:4px;">
                  <div class="soc-author-top">
                    <strong style="font-size:18px;">${esc(profile.displayName)}</strong>
                    ${profile.isVerified ? verifiedStarHtml() : ""}
                  </div>
                  <span class="soc-author-handle">@${esc(profile.handle)} · Se unió el ${esc(formatDateShort(profile.createdAt))}</span>
                  <div class="soc-profile-banner-badges">
                    ${profile.jobBadge ? `<span class="soc-job-badge">${esc(profile.jobBadge)}</span>` : ""}
                    <span class="soc-pill">${profile.isPrivate ? "PRIVADO" : "PÚBLICO"}</span>
                    ${isOwn ? `<span class="soc-pill">${profile.hasEmail ? "CORREO VINCULADO" : "LOCAL (IMEI)"}</span>` : ""}
                  </div>
                </div>
              </div>

              <div class="soc-profile-actions">
                ${
                  isOwn
                    ? `
                  <button type="button" class="soc-btn is-sm primary" id="soc-open-edit-profile">${ico("edit")}<span>Editar perfil</span></button>
                  <button type="button" class="soc-btn is-sm" id="soc-open-accounts">${ico("users")}<span>Cuentas (${state.sessions.length})</span></button>
                  <button type="button" class="soc-btn is-sm" id="soc-open-link-email">${ico("mail")}<span>${profile.hasEmail ? "Gestionar correo" : "Vincular correo"}</span></button>
                `
                    : `
                  <button type="button" class="soc-btn is-sm" id="soc-back-my-profile">Mi perfil</button>
                  <button type="button" class="soc-btn is-sm ${profile.isFollowing ? "" : "primary"}" data-soc-follow="${profile.id}">${profile.isFollowing ? "Siguiendo" : "Seguir"}</button>
                `
                }
              </div>
            </div>
          </div>

          <div class="soc-profile-body">

            ${profile.bio ? `<p class="soc-post-text">${esc(profile.bio)}</p>` : ""}

            <!-- FICHA DE IDENTIDAD ROLEPLAY -->
            <div class="soc-profile-rp-strip">
              <div class="soc-rp-chip-card">
                <span>Forma parte de</span>
                <strong>${esc(profile.affiliation || "Independiente")}</strong>
              </div>
              <div class="soc-rp-chip-card">
                <span>Estado actual</span>
                <strong>${esc(profile.rpStatus || "Disponible")}</strong>
              </div>
              <div class="soc-rp-chip-card">
                <span>Zona habitual</span>
                <strong>${esc(profile.rpLocation || "Los Santos")}</strong>
              </div>
              <div class="soc-rp-chip-card">
                <span>Verificación</span>
                <strong style="display:inline-flex;align-items:center;gap:5px;">${profile.isVerified ? `Cuenta verificada ${verifiedStarHtml()}` : "Ciudadano"}</strong>
              </div>
            </div>

            <div class="soc-profile-kpis">
              <div class="soc-profile-stats">
                <div class="soc-stat-box"><strong>${profile.followersCount || 0}</strong><span>Seguidores</span></div>
                <div class="soc-stat-box"><strong>${profile.followingCount || 0}</strong><span>Siguiendo</span></div>
                <div class="soc-stat-box"><strong>${profile.postsCount || userPosts.length}</strong><span>Posts</span></div>
                ${isOwn ? `<div class="soc-stat-box"><strong>${profile.likesReceived || 0}</strong><span>Likes</span></div>` : ""}
              </div>

              ${
                isOwn && !profile.isVerified
                  ? `
                <div class="soc-verify-progress">
                  <div class="soc-verify-progress-head">
                    <span>Progreso a Verificado</span>
                    <span>${profile.followersCount || 0}/10 seg · ${profile.postsCount || userPosts.length}/5 posts</span>
                  </div>
                  <div class="soc-progress-track"><div class="soc-progress-fill" style="width:${verifyPct}%"></div></div>
                </div>
              `
                  : ""
              }
            </div>

            ${
              pinned.length
                ? `
              <div class="soc-achievements-row">
                ${pinned
                  .map((aid) => {
                    const a = ACHIEVEMENTS_CATALOG.find((x) => x.id === aid);
                    if (!a) return "";
                    return `<span class="soc-ach-pill">${ico(a.icon)}<span>${esc(a.title)}</span></span>`;
                  })
                  .join("")}
              </div>
            `
                : ""
            }
          </div>
        </div>

        ${
          isBlockedPrivate
            ? `<div class="soc-empty">Esta cuenta es privada. Nadie puede ver sus publicaciones.</div>`
            : `
          <div class="soc-subtabs">
            <button type="button" class="soc-subtab ${state.profileTab === "posts" ? "active" : ""}" data-soc-ptab="posts">Posts (${userPosts.length})</button>
            <button type="button" class="soc-subtab ${state.profileTab === "photos" ? "active" : ""}" data-soc-ptab="photos">Fotos/Vídeos (${mediaPosts.length})</button>
            <button type="button" class="soc-subtab ${state.profileTab === "text" ? "active" : ""}" data-soc-ptab="text">Texto (${textPosts.length})</button>
            <button type="button" class="soc-subtab ${state.profileTab === "replies" ? "active" : ""}" data-soc-ptab="replies">Respuestas (${userReplies.length})</button>
            ${isOwn ? `<button type="button" class="soc-subtab ${state.profileTab === "saved" ? "active" : ""}" data-soc-ptab="saved">Guardados (${savedPosts.length})</button>` : ""}
            ${isOwn ? `<button type="button" class="soc-subtab ${state.profileTab === "achievements" ? "active" : ""}" data-soc-ptab="achievements">Logros (${unlocked.length}/${ACHIEVEMENTS_CATALOG.length})</button>` : ""}
          </div>

          ${
            state.profileTab === "photos"
              ? mediaPosts.length
                ? `<div class="soc-photo-grid">${mediaPosts
                    .map((p) => {
                      const vid = p.mediaType === "video" || /\.(webm|mp4|mov)(\?|$)/i.test(p.mediaUrl || "");
                      return `<div class="soc-photo-cell" data-soc-jump-reel="${p.id}">
                        ${vid ? `<video src="${esc(p.mediaUrl)}" muted playsinline></video>` : `<img src="${esc(p.mediaUrl)}" alt="Foto" />`}
                        <span class="soc-photo-cell-meta">♥ ${p.likesCount || 0}</span>
                      </div>`;
                    })
                    .join("")}</div>`
                : `<div class="soc-empty">Sin fotos ni vídeos publicados.</div>`
              : state.profileTab === "text"
                ? textPosts.length
                  ? textPosts.map(renderPostCard).join("")
                  : `<div class="soc-empty">Sin publicaciones de solo texto.</div>`
                : state.profileTab === "replies"
                  ? userReplies.length
                    ? userReplies
                        .map(
                          (r) => `
                        <div class="soc-panel" data-soc-jump-post="${r.postId}" style="cursor:pointer;">
                          <span class="soc-author-handle">Respuesta en "${esc(r.postTitle)}"</span>
                          <p class="soc-post-text">${esc(r.content)}</p>
                        </div>
                      `,
                        )
                        .join("")
                    : `<div class="soc-empty">Sin respuestas todavía.</div>`
                  : state.profileTab === "saved"
                    ? savedPosts.length
                      ? savedPosts.map(renderPostCard).join("")
                      : `<div class="soc-empty">No tienes publicaciones guardadas en marcadores.</div>`
                    : state.profileTab === "achievements"
                      ? `<div class="soc-search-grid">${ACHIEVEMENTS_CATALOG.map((a) => {
                          const isUnlocked = unlocked.includes(a.id);
                          const isPinned = pinned.includes(a.id);
                          return `
                            <div class="soc-panel" style="opacity:${isUnlocked ? "1" : "0.45"};">
                              <div class="soc-author-top"><strong>${esc(a.title)}</strong><span class="soc-pill">${isUnlocked ? "DESBLOQUEADO" : "BLOQUEADO"}</span></div>
                              <span class="soc-author-handle">${esc(a.desc)}</span>
                              ${
                                isUnlocked
                                  ? `<button type="button" class="soc-btn is-sm ${isPinned ? "primary" : ""}" data-soc-pin-ach="${a.id}">${isPinned ? "Fijado en perfil ✓" : "Mostrar en perfil"}</button>`
                                  : ""
                              }
                            </div>
                          `;
                        }).join("")}</div>`
                      : userPosts.length
                        ? userPosts.map(renderPostCard).join("")
                        : `<div class="soc-empty">Sin publicaciones todavía.</div>`
          }
        `
        }
      </div>
    `;
  }

  function renderModals() {
    let html = "";

    if (state.storyViewer) {
      const sv = state.storyViewer;
      const grp = sv.groups[sv.groupIdx];
      const st = grp?.items[sv.itemIdx];
      if (grp && st) {
        const clip = parseClipMetaFromUrl(st.mediaUrl);
        const vid = st.mediaType === "video" || /\.(webm|mp4|mov)(\?|$)/i.test(clip.baseUrl);
        const transforms = [];
        if (clip.rot) transforms.push(`rotate(${clip.rot}deg)`);
        if (clip.flipH) transforms.push("scaleX(-1)");
        if (clip.flipV) transforms.push("scaleY(-1)");
        const mediaStyle = `${transforms.length ? `transform:${transforms.join(" ")};` : ""}${clip.filter ? `filter:${esc(clip.filter)};` : ""}`;
        const hasPrev = sv.itemIdx > 0 || sv.groupIdx > 0;
        const hasNext = sv.itemIdx < grp.items.length - 1 || sv.groupIdx < sv.groups.length - 1;
        html += `
          <div class="soc-story-viewer-overlay" id="soc-story-viewer-overlay">
            <button type="button" class="soc-story-nav-btn" id="soc-story-prev" title="Historia anterior" ${hasPrev ? "" : "disabled"}>
              ${ico("chevron-left")}
            </button>
            <div class="soc-story-stage" id="soc-story-stage">
              ${!vid ? `<div class="soc-story-stage-bg" style="background-image:url('${esc(clip.baseUrl)}')"></div>` : ""}
              ${
                vid
                  ? `<video class="soc-story-stage-media" id="soc-story-active-video" src="${esc(clip.baseUrl)}" style="${mediaStyle}" playsinline autoplay></video>`
                  : `<img class="soc-story-stage-media" src="${esc(clip.baseUrl)}" style="${mediaStyle}" alt="Historia" />`
              }
              <div class="soc-story-stage-top">
                <div class="soc-story-stage-head">
                  <div class="soc-author-top" data-soc-open-profile="${grp.accountId}" style="cursor:pointer;">
                    ${avatarHtml(grp.authorName, grp.authorAvatar, "is-xs")}
                    <strong style="font-size:12px;">@${esc(grp.authorHandle)}</strong>
                    ${grp.authorVerified ? verifiedStarHtml() : ""}
                  </div>
                  <button type="button" class="soc-btn is-sm" id="soc-close-modals">Cerrar</button>
                </div>
                <div class="soc-story-bars">
                  ${grp.items
                    .map((_, i) => {
                      const initW = i < sv.itemIdx ? "100%" : "0%";
                      const fillId = i === sv.itemIdx ? 'id="soc-story-active-fill"' : "";
                      return `<div class="soc-story-bar-seg"><div class="soc-story-bar-fill" ${fillId} style="width:${initW}"></div></div>`;
                    })
                    .join("")}
                </div>
              </div>
              <div class="soc-story-tap-zones">
                <div class="soc-story-tap-prev" data-soc-story-step="-1" title="Historia anterior"></div>
                <div class="soc-story-tap-next" data-soc-story-step="1" title="Siguiente historia"></div>
              </div>
            </div>
            <button type="button" class="soc-story-nav-btn" id="soc-story-next" title="Siguiente historia" ${hasNext ? "" : "disabled"}>
              ${ico("chevron-right")}
            </button>
          </div>
        `;
      }
    }

    if (state.storyModalOpen) {
      html += `
        <div class="soc-modal-overlay">
          <div class="soc-modal-card">
            <div class="soc-modal-head">
              <h3>Subir historia (24h · 4s máx)</h3>
              <button type="button" class="soc-btn is-sm" id="soc-close-modals">Cerrar</button>
            </div>
            <div class="soc-field">
              <label>Foto o vídeo (URL, Mi Galería o Cámara)</label>
              <div style="display:flex;gap:6px;">
                <input class="soc-input" id="soc-story-url" value="${esc(state.storyUrl)}" placeholder="https://..." />
                <button type="button" class="soc-btn is-sm" id="soc-story-pick-gal">Galería</button>
                <button type="button" class="soc-btn is-sm" id="soc-story-pick-cam">Cámara</button>
              </div>
              <span class="soc-author-handle">Cada historia dura exactamente 4 segundos. Puedes cortar vídeos largos en fragmentos en Galería.</span>
            </div>
            ${
              state.galleryPickerTarget === "story"
                ? `<div class="soc-gallery-inline">${state.galleryPhotos
                    .map((g) => {
                      const u = String(g.image_url || "").trim();
                      const base = u.split("#dp_clip=")[0];
                      const isV = /\.(webm|mp4|mov)(\?|$)/i.test(base);
                      return `<button type="button" class="soc-gal-thumb" data-soc-pick-gal-url="${esc(u)}" data-soc-pick-gal-vid="${isV ? 1 : 0}">
                        ${isV ? `<video src="${esc(base)}" muted playsinline></video>` : `<img src="${esc(base)}" alt="" />`}
                      </button>`;
                    })
                    .join("")}</div>`
                : ""
            }
            <button type="button" class="soc-btn primary" id="soc-publish-story">Publicar historia</button>
          </div>
        </div>
      `;
    }

    if (state.editProfileOpen && state.activeAccount) {
      const a = state.activeAccount;
      html += `
        <div class="soc-modal-overlay">
          <form class="soc-modal-card" id="soc-edit-profile-form">
            <div class="soc-modal-head">
              <h3>Editar perfil e identidad RP</h3>
              <button type="button" class="soc-btn is-sm" id="soc-close-modals">Cerrar</button>
            </div>
            <div class="soc-compose-row2">
              <div class="soc-field">
                <label>Nombre visible</label>
                <input class="soc-input" id="soc-ep-name" value="${esc(a.displayName)}" />
              </div>
              <div class="soc-field">
                <label>Afiliación / Empresa</label>
                <input class="soc-input" id="soc-ep-aff" value="${esc(a.affiliation || "")}" placeholder="ej. Burger Shot, Benny's" />
              </div>
            </div>
            <div class="soc-compose-row2">
              <div class="soc-field">
                <label>Estado RP actual</label>
                <input class="soc-input" id="soc-ep-status" list="soc-rp-statuses" value="${esc(a.rpStatus || "")}" placeholder="ej. En servicio" />
                <datalist id="soc-rp-statuses">${RP_STATUS_PRESETS.map((s) => `<option value="${esc(s)}"></option>`).join("")}</datalist>
              </div>
              <div class="soc-field">
                <label>Zona / Barrio habitual</label>
                <input class="soc-input" id="soc-ep-loc" value="${esc(a.rpLocation || "")}" placeholder="ej. Mirror Park" />
              </div>
            </div>
            <div class="soc-field">
              <label>Biografía</label>
              <textarea class="soc-textarea" id="soc-ep-bio">${esc(a.bio)}</textarea>
            </div>
            <div class="soc-field">
              <label>Foto de perfil (URL, Galería o Cámara)</label>
              <div style="display:flex;gap:6px;">
                <input class="soc-input" id="soc-ep-avatar" value="${esc(a.avatarUrl)}" placeholder="https://..." />
                <button type="button" class="soc-btn is-sm" id="soc-avatar-pick-gal">Galería</button>
                <button type="button" class="soc-btn is-sm" id="soc-avatar-pick-cam">Cámara</button>
              </div>
            </div>
            <div class="soc-field">
              <label>Portada / Banner (URL, Galería o Cámara)</label>
              <div style="display:flex;gap:6px;">
                <input class="soc-input" id="soc-ep-banner" value="${esc(a.bannerUrl || "")}" placeholder="https://..." />
                <button type="button" class="soc-btn is-sm" id="soc-banner-pick-gal">Galería</button>
                <button type="button" class="soc-btn is-sm" id="soc-banner-pick-cam">Cámara</button>
              </div>
            </div>
            ${
              state.galleryPickerTarget === "avatar" || state.galleryPickerTarget === "banner"
                ? `<div class="soc-gallery-inline">${state.galleryPhotos
                    .map((g) => `<button type="button" class="soc-gal-thumb" data-soc-pick-gal-url="${esc(g.image_url)}"><img src="${esc(g.image_url)}" alt="" /></button>`)
                    .join("")}</div>`
                : ""
            }
            <label style="display:flex;align-items:center;gap:8px;font-size:11.5px;cursor:pointer;">
              <input type="checkbox" id="soc-ep-private" ${a.isPrivate ? "checked" : ""} />
              <span>Perfil privado (nadie podrá ver mis publicaciones)</span>
            </label>
            <button type="submit" class="soc-btn primary">Guardar cambios</button>
          </form>
        </div>
      `;
    }

    if (state.accountsModalOpen) {
      html += `
        <div class="soc-modal-overlay">
          <div class="soc-modal-card">
            <div class="soc-modal-head">
              <h3>Cuentas en este dispositivo</h3>
              <button type="button" class="soc-btn is-sm" id="soc-close-modals">Cerrar</button>
            </div>
            ${state.sessions
              .map(
                (s) => `
              <div class="soc-user-mini" style="padding:8px;border:1px solid rgba(255,255,255,0.1);border-radius:3px;">
                <div class="soc-user-mini-left">
                  ${avatarHtml(s.displayName, s.avatarUrl, "is-xs")}
                  <div>
                    <strong>@${esc(s.handle)} ${s.id === state.activeAccount?.id ? "(Activa)" : ""}</strong>
                    <small>${s.hasEmail ? esc(s.email) : "Cuenta local (IMEI)"}</small>
                  </div>
                </div>
                <div style="display:flex;gap:6px;">
                  ${s.id !== state.activeAccount?.id ? `<button type="button" class="soc-btn is-sm primary" data-soc-switch-acc="${s.id}">Usar</button>` : ""}
                  <button type="button" class="soc-btn is-sm" data-soc-logout-acc="${s.id}">Salir</button>
                </div>
              </div>
            `,
              )
              .join("")}
            <button type="button" class="soc-btn primary" id="soc-add-another-acc">+ Añadir o iniciar otra cuenta</button>
          </div>
        </div>
      `;
    }

    if (state.linkEmailModalOpen && state.activeAccount) {
      const a = state.activeAccount;
      html += `
        <div class="soc-modal-overlay">
          <div class="soc-modal-card">
            <div class="soc-modal-head">
              <h3>${a.hasEmail ? "Correo vinculado" : "Vincular correo a tu cuenta"}</h3>
              <button type="button" class="soc-btn is-sm" id="soc-close-modals">Cerrar</button>
            </div>
            ${
              a.hasEmail
                ? `
              <p class="soc-post-text">Vinculada a <strong>${esc(a.email)}</strong>. Puedes abrir esta cuenta en cualquier otro móvil o desvincularla para volver a modo local (IMEI).</p>
              <button type="button" class="soc-btn" id="soc-unlink-email-btn">Desvincular correo (pasar a local)</button>
            `
                : `
              <div class="soc-field">
                <label>Correo electrónico</label>
                <input class="soc-input" id="soc-link-email-inp" list="soc-imei-emails-2" placeholder="tu_correo@dpmail.com" />
                <datalist id="soc-imei-emails-2">${state.availableEmails.map((em) => `<option value="${esc(em)}"></option>`).join("")}</datalist>
              </div>
              <div class="soc-field">
                <label>Contraseña</label>
                <input class="soc-input" type="password" id="soc-link-pass-inp" placeholder="Mínimo 4 caracteres" />
              </div>
              <button type="button" class="soc-btn primary" id="soc-link-email-btn">Vincular correo</button>
            `
            }
          </div>
        </div>
      `;
    }

    return html;
  }

  function render() {
    if (!rootEl) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(rootEl, renderInner);
    } else {
      renderInner();
    }
  }

  function renderInner() {
    if (!rootEl) return;
    if (!state.bootstrapped && !state.activeAccount && !state.authForceOpen) {
      rootEl.innerHTML = `
        <header class="soc-topbar">
          <div class="soc-brand">
            <span class="dp-app-brand-badge">${ico("heart")}</span>
            <div>
              <span class="soc-eyebrow">IFRUIT OS · RED SOCIAL</span>
              <div class="soc-title-row"><h2>Social</h2></div>
            </div>
          </div>
        </header>
        <div class="soc-auth-shell">
          <span class="soc-author-handle">Cargando perfil…</span>
        </div>
      `;
      return;
    }
    if (!state.activeAccount || state.authForceOpen) {
      rootEl.innerHTML = renderAuthScreen();
      return;
    }

    let bodyHtml = "";
    if (state.tab === "search") bodyHtml = renderSearchTab();
    else if (state.tab === "compose") bodyHtml = renderComposeTab();
    else if (state.tab === "scrollup") bodyHtml = renderScrollUpTab();
    else if (state.tab === "profile") bodyHtml = renderProfileTab();
    else bodyHtml = renderHomeTab();

    rootEl.innerHTML = `
      <header class="soc-topbar">
        <div class="soc-brand">
          <span class="dp-app-brand-badge">${ico("heart")}</span>
          <div>
            <span class="soc-eyebrow">IFRUIT OS · RED SOCIAL</span>
            <div class="soc-title-row">
              <h2>Social</h2>
              <span class="soc-pill">@${esc(state.activeAccount.handle)}</span>
            </div>
          </div>
        </div>

        <nav class="soc-nav" role="tablist">
          <button type="button" class="soc-nav-btn ${state.tab === "home" ? "active" : ""}" data-soc-tab="home">${ico("home")}<span>Inicio</span></button>
          <button type="button" class="soc-nav-btn ${state.tab === "search" ? "active" : ""}" data-soc-tab="search">${ico("search")}<span>Buscar</span></button>
          <button type="button" class="soc-nav-btn is-compose ${state.tab === "compose" ? "active" : ""}" data-soc-tab="compose">${ico("plus")}<span>Publicar</span></button>
          <button type="button" class="soc-nav-btn ${state.tab === "scrollup" ? "active" : ""}" data-soc-tab="scrollup">${ico("camera")}<span>Snapmatic</span></button>
          <button type="button" class="soc-nav-btn ${state.tab === "profile" ? "active" : ""}" data-soc-tab="profile">${ico("user")}<span>Perfil</span></button>
        </nav>

        <button type="button" class="soc-account-chip" id="soc-open-accounts" title="Cambiar de cuenta">
          ${avatarHtml(state.activeAccount.displayName, state.activeAccount.avatarUrl, "is-xs")}
          <span>Cuentas</span>
        </button>
      </header>

      <div class="soc-body">
        ${bodyHtml}
      </div>
      ${renderModals()}
    `;

    if (state.storyViewer) {
      startStoryTimerAndVideo();
    } else {
      stopStoryPlayback();
    }

    if (state.tab === "scrollup") {
      const scroller = document.getElementById("soc-scrollup-scroller");
      if (scroller) {
        if (state.reelIndex > 0) scrollReelTo(state.reelIndex, false);
        scroller.addEventListener("scroll", () => {
          const h = scroller.clientHeight || 1;
          const idx = Math.round(scroller.scrollTop / h);
          if (idx !== state.reelIndex) {
            state.reelIndex = idx;
            const total = scroller.querySelectorAll(".soc-reel-slide").length;
            const counter = document.getElementById("soc-reel-counter");
            if (counter) counter.textContent = `${idx + 1} / ${total}`;
          }
        });
      }
    }
  }

  // ==================== EVENTOS DELEGADOS ====================
  rootEl.addEventListener("input", (e) => {
    if (e.target.id === "soc-search-input") {
      state.searchQuery = e.target.value || "";
      render();
      const inp = document.getElementById("soc-search-input");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
      return;
    }
    if (e.target.id === "soc-comp-content") {
      state.composeContent = e.target.value;
      updateComposePreviewLive();
    }
    if (e.target.id === "soc-comp-mentions") {
      state.composeMentions = e.target.value;
      updateComposePreviewLive();
    }
    if (e.target.id === "soc-comp-location") {
      state.composeLocation = e.target.value;
      updateComposePreviewLive();
    }
    if (e.target.id === "soc-comp-media") {
      state.composeMediaUrl = e.target.value.trim();
      state.composeMediaType = /\.(webm|mp4|mov)(\?|$)/i.test(state.composeMediaUrl) ? "video" : "image";
      updateComposePreviewLive();
    }
    if (e.target.id === "soc-story-url") state.storyUrl = e.target.value.trim();
    if (e.target.id === "soc-story-caption") state.storyCaption = e.target.value;
  });

  // Deslizamiento animado suave de 1 en 1 con la rueda del ratón en Scroll Up
  rootEl.addEventListener(
    "wheel",
    (e) => {
      if (state.tab !== "scrollup" || !e.target.closest("#soc-scrollup-scroller")) return;
      if (Math.abs(e.deltaY) < 12) return;
      e.preventDefault();
      const now = Date.now();
      if (now < state.reelWheelLock) return;
      state.reelWheelLock = now + 340;
      state.reelMenuPostId = null;
      scrollReelTo(state.reelIndex + (e.deltaY > 0 ? 1 : -1), true);
    },
    { passive: false },
  );

  rootEl.addEventListener("submit", async (e) => {
    if (e.target.id === "soc-auth-form") {
      e.preventDefault();
      state.authError = "";
      if (state.authMode === "login") {
        const email = document.getElementById("soc-auth-email")?.value.trim() || "";
        const password = document.getElementById("soc-auth-pass")?.value || "";
        const res = await socialNui("socialLogin", { email, password });
        if (!res.ok) {
          state.authError = res.message || "Error al iniciar sesión.";
          render();
          return;
        }
        state.authForceOpen = false;
        applyBootstrap(res);
        render();
        return;
      }

      const handle = document.getElementById("soc-auth-handle")?.value.trim() || "";
      const displayName = document.getElementById("soc-auth-name")?.value.trim() || handle;
      const email = document.getElementById("soc-auth-email")?.value.trim() || "";
      const password = document.getElementById("soc-auth-pass")?.value || "";
      const password2 = document.getElementById("soc-auth-pass2")?.value || "";

      if (state.authMode === "email" && password !== password2) {
        state.authError = "Las contraseñas no coinciden.";
        render();
        return;
      }

      const res = await socialNui("socialRegister", {
        mode: state.authMode,
        handle,
        displayName,
        email,
        password,
      });
      if (!res.ok) {
        state.authError = res.message || "No se pudo crear la cuenta.";
        render();
        return;
      }
      state.authForceOpen = false;
      applyBootstrap(res);
      render();
      return;
    }

    const commForm = e.target.closest("[data-soc-comment-form]");
    if (commForm) {
      e.preventDefault();
      const postId = Number(commForm.dataset.socCommentForm);
      const inp = commForm.querySelector("input");
      const content = inp?.value.trim() || "";
      if (!content || !state.activeAccount) return;
      const res = await socialNui("socialAddComment", {
        postId,
        accountId: state.activeAccount.id,
        content,
      });
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }

    if (e.target.id === "soc-edit-profile-form" && state.activeAccount) {
      e.preventDefault();
      const res = await socialNui("socialUpdateProfile", {
        accountId: state.activeAccount.id,
        displayName: document.getElementById("soc-ep-name")?.value.trim() || "",
        affiliation: document.getElementById("soc-ep-aff")?.value.trim() || "",
        rpStatus: document.getElementById("soc-ep-status")?.value.trim() || "",
        rpLocation: document.getElementById("soc-ep-loc")?.value.trim() || "",
        bio: document.getElementById("soc-ep-bio")?.value.trim() || "",
        avatarUrl: document.getElementById("soc-ep-avatar")?.value.trim() || "",
        bannerUrl: document.getElementById("soc-ep-banner")?.value.trim() || "",
        isPrivate: Boolean(document.getElementById("soc-ep-private")?.checked),
      });
      state.editProfileOpen = false;
      state.galleryPickerTarget = null;
      if (res.ok) applyBootstrap(res);
      render();
    }
  });

  rootEl.addEventListener("click", async (e) => {
    const authModeBtn = e.target.closest("[data-soc-auth-mode]");
    if (authModeBtn) {
      state.authMode = authModeBtn.dataset.socAuthMode;
      state.authError = "";
      render();
      return;
    }
    if (e.target.closest("#soc-toggle-pass")) {
      state.showPass = !state.showPass;
      render();
      return;
    }
    if (e.target.closest("#soc-cancel-add-acc")) {
      state.authForceOpen = false;
      render();
      return;
    }

    const tabBtn = e.target.closest("[data-soc-tab]");
    if (tabBtn) {
      state.tab = tabBtn.dataset.socTab;
      if (state.tab === "profile") state.viewingProfileId = null;
      state.reelMenuPostId = null;
      state.galleryPickerTarget = null;
      render();
      return;
    }

    if (e.target.closest("#soc-go-saved")) {
      state.tab = "profile";
      state.viewingProfileId = null;
      state.profileTab = "saved";
      render();
      return;
    }

    if (e.target.closest("#soc-go-achievements")) {
      state.tab = "profile";
      state.viewingProfileId = null;
      state.profileTab = "achievements";
      render();
      return;
    }

    const feedBtn = e.target.closest("[data-soc-feed]");
    if (feedBtn) {
      state.feedMode = feedBtn.dataset.socFeed;
      render();
      return;
    }

    if (e.target.closest("#soc-load-new-posts")) {
      await refreshSocial();
      return;
    }

    const sCatBtn = e.target.closest("[data-soc-scat]");
    if (sCatBtn) {
      state.searchCategory = sCatBtn.dataset.socScat;
      render();
      return;
    }

    const trendBtn = e.target.closest("[data-soc-search-trend]");
    if (trendBtn) {
      state.tab = "search";
      state.searchQuery = trendBtn.dataset.socSearchTrend;
      state.searchCategory = "posts";
      render();
      return;
    }

    const profBtn = e.target.closest("[data-soc-open-profile]");
    if (profBtn) {
      state.viewingProfileId = Number(profBtn.dataset.socOpenProfile);
      state.tab = "profile";
      state.profileTab = "posts";
      state.reelMenuPostId = null;
      render();
      return;
    }

    if (e.target.closest("#soc-back-my-profile")) {
      state.viewingProfileId = null;
      render();
      return;
    }

    const pTabBtn = e.target.closest("[data-soc-ptab]");
    if (pTabBtn) {
      state.profileTab = pTabBtn.dataset.socPtab;
      render();
      return;
    }

    const followBtn = e.target.closest("[data-soc-follow]");
    if (followBtn && state.activeAccount) {
      const res = await socialNui("socialToggleFollow", {
        accountId: state.activeAccount.id,
        targetAccountId: Number(followBtn.dataset.socFollow),
      });
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }

    const likeBtn = e.target.closest("[data-soc-like]");
    if (likeBtn && state.activeAccount) {
      const res = await socialNui("socialToggleLike", {
        accountId: state.activeAccount.id,
        postId: Number(likeBtn.dataset.socLike),
        reaction: "like",
      });
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }

    const bmBtn = e.target.closest("[data-soc-bookmark]");
    if (bmBtn && state.activeAccount) {
      const res = await socialNui("socialToggleBookmark", {
        accountId: state.activeAccount.id,
        postId: Number(bmBtn.dataset.socBookmark),
      });
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }

    const commToggle = e.target.closest("[data-soc-toggle-comments]");
    if (commToggle) {
      const pid = Number(commToggle.dataset.socToggleComments);
      state.openCommentsPostId = state.openCommentsPostId === pid ? null : pid;
      render();
      return;
    }

    const reelCommBtn = e.target.closest("[data-soc-reel-comments]");
    if (reelCommBtn) {
      state.openCommentsPostId = Number(reelCommBtn.dataset.socReelComments);
      state.tab = "home";
      render();
      return;
    }

    const repostBtn = e.target.closest("[data-soc-repost]");
    if (repostBtn && state.activeAccount) {
      const res = await socialNui("socialRepost", {
        accountId: state.activeAccount.id,
        postId: Number(repostBtn.dataset.socRepost),
      });
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }

    const quoteBtn = e.target.closest("[data-soc-quote]");
    if (quoteBtn) {
      state.composeQuotePostId = Number(quoteBtn.dataset.socQuote);
      state.tab = "compose";
      render();
      return;
    }

    const reportBtn = e.target.closest("[data-soc-report]");
    if (reportBtn && state.activeAccount) {
      const res = await socialNui("socialReportPost", {
        accountId: state.activeAccount.id,
        postId: Number(reportBtn.dataset.socReport),
      });
      state.reelMenuPostId = null;
      if (res.toast && typeof window.showNotification === "function") {
        window.showNotification({ appName: "Social", icon: "flag", title: "Denuncia", message: res.toast });
      }
      render();
      return;
    }

    const saveGalBtn = e.target.closest("[data-soc-save-gallery]");
    if (saveGalBtn) {
      const res = await socialNui("socialSaveToGallery", { mediaUrl: saveGalBtn.dataset.socSaveGallery });
      state.reelMenuPostId = null;
      if (res.toast && typeof window.showNotification === "function") {
        window.showNotification({ appName: "Social", icon: "download", title: "Galería", message: res.toast });
      }
      render();
      return;
    }

    // Galería pickers
    if (e.target.closest("#soc-comp-pick-gallery")) {
      await loadGalleryForPicker("compose");
      return;
    }
    if (e.target.closest("#soc-story-pick-gal")) {
      await loadGalleryForPicker("story");
      return;
    }
    if (e.target.closest("#soc-avatar-pick-gal")) {
      await loadGalleryForPicker("avatar");
      return;
    }
    if (e.target.closest("#soc-banner-pick-gal")) {
      await loadGalleryForPicker("banner");
      return;
    }

    // Cámara pickers (puente universal)
    if (e.target.closest("#soc-comp-pick-camera")) {
      window.DPPhoneOpenCameraForCallback?.((res) => {
        if (!res?.url) return;
        state.composeMediaUrl = res.url;
        state.composeMediaType = res.type === "video" ? "video" : "image";
        render();
      });
      return;
    }
    if (e.target.closest("#soc-story-pick-cam")) {
      window.DPPhoneOpenCameraForCallback?.((res) => {
        if (!res?.url) return;
        state.storyUrl = res.url;
        render();
      });
      return;
    }
    if (e.target.closest("#soc-avatar-pick-cam")) {
      window.DPPhoneOpenCameraForCallback?.(
        (res) => {
          if (!res?.url) return;
          const avInp = document.getElementById("soc-ep-avatar");
          if (avInp) avInp.value = res.url;
        },
        { mode: "photo" },
      );
      return;
    }
    if (e.target.closest("#soc-banner-pick-cam")) {
      window.DPPhoneOpenCameraForCallback?.(
        (res) => {
          if (!res?.url) return;
          const bnInp = document.getElementById("soc-ep-banner");
          if (bnInp) bnInp.value = res.url;
        },
        { mode: "photo" },
      );
      return;
    }

    const galPick = e.target.closest("[data-soc-pick-gal-url]");
    if (galPick) {
      const url = galPick.dataset.socPickGalUrl || "";
      const isVid = galPick.dataset.socPickGalVid === "1";
      if (state.galleryPickerTarget === "compose") {
        state.composeMediaUrl = url;
        state.composeMediaType = isVid ? "video" : "image";
      } else if (state.galleryPickerTarget === "story") {
        state.storyUrl = url;
      } else if (state.galleryPickerTarget === "avatar") {
        const avInp = document.getElementById("soc-ep-avatar");
        if (avInp) avInp.value = url;
      } else if (state.galleryPickerTarget === "banner") {
        const bnInp = document.getElementById("soc-ep-banner");
        if (bnInp) bnInp.value = url;
      }
      state.galleryPickerTarget = null;
      render();
      return;
    }

    const addTagBtn = e.target.closest("[data-soc-add-tag]");
    if (addTagBtn) {
      const tag = addTagBtn.dataset.socAddTag || "";
      if (tag && !state.composeContent.includes(tag)) {
        state.composeContent = (state.composeContent.trim() ? state.composeContent.trim() + " " : "") + tag;
        render();
      }
      return;
    }

    const compCatBtn = e.target.closest("[data-soc-comp-cat]");
    if (compCatBtn) {
      state.composeCategory = compCatBtn.dataset.socCompCat || "General";
      render();
      return;
    }

    const addMentionBtn = e.target.closest("[data-soc-add-mention]");
    if (addMentionBtn) {
      const m = addMentionBtn.dataset.socAddMention || "";
      if (m && !state.composeMentions.includes(m)) {
        state.composeMentions = (state.composeMentions.trim() ? state.composeMentions.trim() + " " : "") + m;
        render();
      }
      return;
    }

    if (e.target.closest("#soc-comp-clear-media")) {
      state.composeMediaUrl = "";
      state.composeMediaType = "image";
      render();
      return;
    }

    if (e.target.closest("#soc-comp-cancel")) {
      state.composeDraftId = 0;
      state.composeContent = "";
      state.composeCategory = "General";
      state.composeMentions = "";
      state.composeLocation = "";
      state.composeMediaUrl = "";
      state.composeQuotePostId = null;
      state.tab = "home";
      render();
      return;
    }

    if (e.target.closest("#soc-comp-publish") || e.target.closest("#soc-comp-save-draft")) {
      if (!state.activeAccount) return;
      const isDraft = Boolean(e.target.closest("#soc-comp-save-draft"));
      const res = await socialNui("socialCreatePost", {
        accountId: state.activeAccount.id,
        draftId: state.composeDraftId,
        title: "",
        content: state.composeContent,
        mentions: state.composeMentions,
        rpLocation: state.composeLocation,
        mediaUrl: state.composeMediaUrl,
        mediaType: state.composeMediaType,
        quotePostId: state.composeQuotePostId,
        isDraft,
      });
      if (res.ok) {
        state.composeDraftId = 0;
        state.composeContent = "";
        state.composeCategory = "General";
        state.composeMentions = "";
        state.composeLocation = "";
        state.composeMediaUrl = "";
        state.composeQuotePostId = null;
        if (!isDraft) state.tab = "home";
        applyBootstrap(res);
        render();
      }
      return;
    }

    const loadDraftBtn = e.target.closest("[data-soc-load-draft]");
    if (loadDraftBtn) {
      const d = state.drafts.find((x) => x.id === Number(loadDraftBtn.dataset.socLoadDraft));
      if (d) {
        state.composeDraftId = d.id;
        state.composeContent = d.content || "";
        state.composeMentions = d.mentions || "";
        state.composeMediaUrl = d.mediaUrl || "";
        state.composeMediaType = d.mediaType || "image";
        render();
      }
      return;
    }

    const delDraftBtn = e.target.closest("[data-soc-del-draft]");
    if (delDraftBtn && state.activeAccount) {
      const res = await socialNui("socialDeleteDraft", {
        accountId: state.activeAccount.id,
        draftId: Number(delDraftBtn.dataset.socDelDraft),
      });
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }

    // Stories
    if (e.target.closest("#soc-open-add-story")) {
      state.storyModalOpen = true;
      state.storyUrl = "";
      render();
      return;
    }
    if (e.target.closest("#soc-publish-story") && state.activeAccount) {
      const base = String(state.storyUrl || "").split("#dp_clip=")[0];
      const res = await socialNui("socialAddStory", {
        accountId: state.activeAccount.id,
        mediaUrl: state.storyUrl,
        mediaType: /\.(webm|mp4|mov)(\?|$)/i.test(base) ? "video" : "image",
      });
      state.storyModalOpen = false;
      state.galleryPickerTarget = null;
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }
    const openStoryAccBtn = e.target.closest("[data-soc-open-story-acc]");
    if (openStoryAccBtn) {
      const accId = Number(openStoryAccBtn.dataset.socOpenStoryAcc);
      const groups = buildStoryGroups();
      const gIdx = groups.findIndex((g) => g.accountId === accId);
      if (gIdx >= 0) {
        const g = groups[gIdx];
        const startIdx = g.hasUnseen && g.firstUnseenIdx >= 0 ? g.firstUnseenIdx : 0;
        state.storyViewer = { groups, groupIdx: gIdx, itemIdx: startIdx };
        render();
      }
      return;
    }
    const storyStepEl = e.target.closest("[data-soc-story-step]");
    if (storyStepEl) {
      advanceStoryViewer(Number(storyStepEl.dataset.socStoryStep) || 1);
      return;
    }
    if (e.target.closest("#soc-story-prev")) {
      advanceStoryViewer(-1);
      return;
    }
    if (e.target.closest("#soc-story-next")) {
      advanceStoryViewer(1);
      return;
    }

    // Scroll Up animado
    if (e.target.closest("#soc-reel-prev")) {
      state.reelMenuPostId = null;
      scrollReelTo(state.reelIndex - 1, true);
      return;
    }
    if (e.target.closest("#soc-reel-next")) {
      state.reelMenuPostId = null;
      scrollReelTo(state.reelIndex + 1, true);
      return;
    }
    const reelMore = e.target.closest("[data-soc-reel-more]");
    if (reelMore) {
      const pid = Number(reelMore.dataset.socReelMore);
      state.reelMenuPostId = state.reelMenuPostId === pid ? null : pid;
      render();
      return;
    }
    const jumpReel = e.target.closest("[data-soc-jump-reel]");
    if (jumpReel) {
      const mediaPosts = state.posts.filter((p) => p.mediaUrl);
      const found = mediaPosts.findIndex((p) => p.id === Number(jumpReel.dataset.socJumpReel));
      state.reelIndex = found >= 0 ? found : 0;
      state.tab = "scrollup";
      render();
      return;
    }
    const jumpPost = e.target.closest("[data-soc-jump-post]");
    if (jumpPost) {
      state.openCommentsPostId = Number(jumpPost.dataset.socJumpPost);
      state.tab = "home";
      render();
      return;
    }

    // Modales perfil y cuentas
    if (e.target.closest("#soc-open-edit-profile")) {
      state.editProfileOpen = true;
      render();
      return;
    }
    if (e.target.closest("#soc-open-accounts")) {
      state.accountsModalOpen = true;
      render();
      return;
    }
    if (e.target.closest("#soc-open-link-email")) {
      state.linkEmailModalOpen = true;
      render();
      return;
    }
    if (e.target.closest("#soc-add-another-acc")) {
      state.accountsModalOpen = false;
      state.authForceOpen = true;
      state.authMode = "login";
      render();
      return;
    }
    const switchBtn = e.target.closest("[data-soc-switch-acc]");
    if (switchBtn) {
      const res = await socialNui("socialSwitchAccount", { accountId: Number(switchBtn.dataset.socSwitchAcc) });
      state.accountsModalOpen = false;
      state.viewingProfileId = null;
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }
    const logoutBtn = e.target.closest("[data-soc-logout-acc]");
    if (logoutBtn) {
      const res = await socialNui("socialLogout", { accountId: Number(logoutBtn.dataset.socLogoutAcc) });
      state.accountsModalOpen = false;
      state.viewingProfileId = null;
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }
    if (e.target.closest("#soc-link-email-btn") && state.activeAccount) {
      const email = document.getElementById("soc-link-email-inp")?.value.trim() || "";
      const password = document.getElementById("soc-link-pass-inp")?.value || "";
      const res = await socialNui("socialUpdateProfile", {
        accountId: state.activeAccount.id,
        linkEmailAction: "link",
        email,
        password,
      });
      if (res.ok) {
        state.linkEmailModalOpen = false;
        applyBootstrap(res);
      } else if (res.message && typeof window.showNotification === "function") {
        window.showNotification({ appName: "Social", icon: "alert-triangle", title: "Error", message: res.message });
      }
      render();
      return;
    }
    if (e.target.closest("#soc-unlink-email-btn") && state.activeAccount) {
      const res = await socialNui("socialUpdateProfile", {
        accountId: state.activeAccount.id,
        linkEmailAction: "unlink",
      });
      state.linkEmailModalOpen = false;
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }
    const pinAchBtn = e.target.closest("[data-soc-pin-ach]");
    if (pinAchBtn && state.activeAccount) {
      const aid = pinAchBtn.dataset.socPinAch;
      let next = Array.isArray(state.activeAccount.pinnedAchievements)
        ? state.activeAccount.pinnedAchievements.slice()
        : [];
      if (next.includes(aid)) next = next.filter((x) => x !== aid);
      else next = [aid, ...next].slice(0, 3);
      const res = await socialNui("socialUpdateProfile", {
        accountId: state.activeAccount.id,
        pinnedOnly: true,
        pinnedAchievements: next,
      });
      if (res.ok) applyBootstrap(res);
      render();
      return;
    }
    if (e.target.closest("#soc-close-modals")) {
      stopStoryPlayback();
      state.activeStory = null;
      state.storyViewer = null;
      state.storyModalOpen = false;
      state.editProfileOpen = false;
      state.accountsModalOpen = false;
      state.linkEmailModalOpen = false;
      state.galleryPickerTarget = null;
      render();
    }
  });

  window.addEventListener("message", (event) => {
    const d = event.data;
    if (d && d.action === "openPhone") {
      setTimeout(() => refreshSocial({ silent: true }), 400);
      return;
    }
    if (d && d.action === "socialNewPost") {
      if (!rootEl.hidden) {
        state.hasNewPostsBanner = true;
        render();
      }
    }
  });

  function openSocialApp() {
    if (typeof hideOverlayApps === "function") hideOverlayApps();
    if (typeof setAppShellVisible === "function") setAppShellVisible("social");
    else rootEl.hidden = false;
    state.authForceOpen = false;
    render();
    refreshSocial();
  }

  (window.DP_APP_HANDLERS ||= {}).social = openSocialApp;
})();
