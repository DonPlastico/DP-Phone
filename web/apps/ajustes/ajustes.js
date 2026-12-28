/* HTML templates moved from index.html. */
(() => {
  const settings_app_root = document.getElementById("settings-app");
  if (!settings_app_root) throw new Error("Missing HTML root #settings-app");
  settings_app_root.innerHTML = [
    '          <header class="settings-topbar">',
    '            <div class="settings-topbar-brand">',
    "              <div",
    '                class="settings-brand-badge"',
    '                data-iconify="sliders"',
    '                aria-hidden="true"></div>',
    '              <div class="settings-brand-copy">',
    '                <span class="settings-eyebrow">IFRUIT OS · SISTEMA</span>',
    '                <div class="settings-title-line">',
    "                  <h2>Ajustes</h2>",
    '                  <span class="settings-active-pill" id="settings-current-category"',
    "                    >Inicio</span",
    "                  >",
    "                </div>",
    "              </div>",
    "            </div>",
    "",
    '            <div class="settings-topbar-right">',
    '              <div class="settings-telemetry-strip" aria-hidden="true">',
    '                <div class="settings-telemetry-cell">',
    '                  <span class="ui-icon" data-iconify="device-tablet"></span>',
    "                  <span>2SE TRI-FOLD</span>",
    "                </div>",
    '                <div class="settings-telemetry-divider"></div>',
    '                <div class="settings-telemetry-cell">',
    '                  <span class="ui-icon" data-iconify="database"></span>',
    '                  <span id="settings-topbar-storage">512 GB</span>',
    "                </div>",
    "              </div>",
    "",
    "              <div",
    '                class="expandable-search settings-search-box"',
    '                id="settings-search-container">',
    '                <span class="ui-icon search-icon" data-iconify="search"></span>',
    "                <input",
    '                  id="settings-search"',
    '                  type="text"',
    '                  placeholder="Buscar en ajustes…"',
    '                  autocomplete="off" />',
    "                <button",
    '                  type="button"',
    '                  class="clear-search-btn"',
    '                  tabindex="-1"',
    '                  title="Borrar"',
    '                  aria-label="Borrar búsqueda">',
    '                  <span class="ui-icon" data-iconify="x"></span>',
    "                </button>",
    "              </div>",
    "            </div>",
    "          </header>",
    "",
    '          <div class="settings-workspace">',
    '            <aside class="settings-nav-rail">',
    "              <article",
    '                class="settings-identity-card"',
    '                role="button"',
    '                tabindex="0"',
    '                aria-label="Ver detalles de mi perfil"',
    '                data-keywords="perfil usuario cuenta nombre id ciudadano citizen telefono sim">',
    '                <div class="settings-identity-top">',
    "                  <div",
    '                    class="settings-avatar"',
    '                    data-iconify="user-filled"',
    '                    aria-hidden="true"></div>',
    '                  <div class="settings-user-info">',
    '                    <span class="settings-identity-tag">CUENTA &amp; LÍNEA</span>',
    '                    <div class="settings-name-row">',
    '                      <strong class="settings-name" id="settings-username-display"',
    "                        >Usuario próximamente</strong",
    "                      >",
    "                    </div>",
    '                    <div class="settings-user-details">',
    '                      <span class="settings-detail-item">',
    '                        <span class="ui-icon" data-iconify="sim-card"></span> Sin SIM activa',
    "                      </span>",
    '                      <span class="settings-detail-separator">·</span>',
    '                      <span class="settings-detail-item">',
    '                        <span class="ui-icon" data-iconify="hash"></span>',
    '                        <span id="settings-citizen">—</span>',
    "                      </span>",
    "                    </div>",
    "                  </div>",
    "                  <button",
    '                    class="settings-edit-btn"',
    '                    id="settings-edit-name-btn"',
    '                    title="Editar perfil y avatar">',
    '                    <span class="ui-icon" data-iconify="edit"></span>',
    "                  </button>",
    "                </div>",
    "              </article>",
    "",
    '              <div id="settings-list" class="settings-nav-groups">',
    '                <div class="settings-nav-group">',
    '                  <span class="settings-group-label">ESTILO Y PANTALLA</span>',
    "",
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="wallpaper"',
    '                    data-keywords="apariencia fondos pantalla personalizacion fundas carcasa">',
    '                    <span class="setting-icon" data-iconify="palette"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Apariencia y Fundas</strong>",
    "                      <span>Carcasa, bordes y fondo de escritorio</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "",
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="display"',
    '                    data-keywords="pantalla brillo escala texto interfaz">',
    '                    <span class="setting-icon" data-iconify="brightness-up"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Pantalla y Brillo</strong>",
    "                      <span>Brillo, escala de pantalla y texto</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "                </div>",
    "",
    '                <div class="settings-nav-group">',
    '                  <span class="settings-group-label">AUDIO, ALERTAS Y ACCESO</span>',
    "",
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="sounds"',
    '                    data-keywords="sonidos volumen multimedia llamadas tonos silencio">',
    '                    <span class="setting-icon" data-iconify="volume"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Sonido y Vibración</strong>",
    "                      <span>Volúmenes, modo silencio y tonos</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "",
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="notifications"',
    '                    data-keywords="notificaciones alertas no molestar bloqueo">',
    '                    <span class="setting-icon" data-iconify="bell-ringing"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Notificaciones</strong>",
    "                      <span>No molestar, bloqueo y apps</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "",
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="security"',
    '                    data-keywords="contraseña huella face id seguridad pin biometria">',
    '                    <span class="setting-icon" data-iconify="shield-lock"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Contraseña, Huella, Face ID</strong>",
    "                      <span>PIN, contraseña y biometría</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "",
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="privacy"',
    '                    data-keywords="privacidad formatear reset zona peligro lectura numero">',
    '                    <span class="setting-icon" data-iconify="eye-off"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Privacidad y Datos</strong>",
    "                      <span>Identidad, lectura y borrado</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "                </div>",
    "",
    '                <div class="settings-nav-group">',
    '                  <span class="settings-group-label">SISTEMA</span>',
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="pet"',
    '                    data-keywords="mascota virtual monedas tienda hambre cuidar">',
    '                    <span class="setting-icon" data-iconify="heart"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Mascota Virtual</strong>",
    "                      <span>Nombre, alertas, monedas y tienda</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "",
    "                  <button",
    '                    class="setting-item"',
    '                    data-settings-tab="phone"',
    '                    data-keywords="telefono informacion dispositivo almacenamiento imei hardware">',
    '                    <span class="setting-icon" data-iconify="cpu"></span>',
    '                    <div class="setting-text">',
    "                      <strong>Información del Dispositivo</strong>",
    "                      <span>Hardware, serie y almacenamiento</span>",
    "                    </div>",
    '                    <span class="setting-arrow" data-iconify="corner-down-right"></span>',
    "                  </button>",
    "                </div>",
    "              </div>",
    "            </aside>",
    "",
    '            <main class="settings-stage" id="settings-content-panel">',
    '              <div class="settings-placeholder" id="settings-default-placeholder">',
    '                <div class="settings-home-banner">',
    '                  <div class="settings-home-banner-badge">',
    '                    <span class="ui-icon" data-iconify="device-mobile-cog"></span>',
    "                  </div>",
    '                  <div class="settings-home-banner-copy">',
    '                    <span class="settings-eyebrow">RESUMEN DEL SISTEMA</span>',
    "                    <h3>iFruit 2SE · iFruit OS v1.7</h3>",
    "                    <p>",
    "                      Selecciona un apartado en la columna izquierda o abre un acceso directo.",
    "                    </p>",
    "                  </div>",
    "                </div>",
    "",
    '                <div class="settings-home-cards">',
    '                  <button class="settings-quick-card" type="button" data-quick-tab="wallpaper">',
    '                    <div class="settings-quick-card-top">',
    '                      <span class="ui-icon" data-iconify="palette"></span>',
    '                      <span class="settings-quick-tag">VISUAL</span>',
    "                    </div>",
    "                    <strong>Fundas y Fondo</strong>",
    "                    <span>Cambia la carcasa o el fondo del escritorio</span>",
    "                  </button>",
    "",
    '                  <button class="settings-quick-card" type="button" data-quick-tab="sounds">',
    '                    <div class="settings-quick-card-top">',
    '                      <span class="ui-icon" data-iconify="volume"></span>',
    '                      <span class="settings-quick-tag">AUDIO</span>',
    "                    </div>",
    "                    <strong>Niveles de Sonido</strong>",
    "                    <span>Ajusta multimedia, llamadas y alertas</span>",
    "                  </button>",
    "",
    '                  <button class="settings-quick-card" type="button" data-quick-tab="security">',
    '                    <div class="settings-quick-card-top">',
    '                      <span class="ui-icon" data-iconify="shield-lock"></span>',
    '                      <span class="settings-quick-tag">ACCESO</span>',
    "                    </div>",
    "                    <strong>Seguridad y PIN</strong>",
    "                    <span>Gestiona el bloqueo y la biometría</span>",
    "                  </button>",
    "",
    '                  <button class="settings-quick-card" type="button" data-quick-tab="phone">',
    '                    <div class="settings-quick-card-top">',
    '                      <span class="ui-icon" data-iconify="hard-drive"></span>',
    '                      <span class="settings-quick-tag">HARDWARE</span>',
    "                    </div>",
    "                    <strong>Almacenamiento</strong>",
    "                    <span>Revisa el espacio usado y libera caché</span>",
    "                  </button>",
    "                </div>",
    "              </div>",
    "            </main>",
    "          </div>",
    '          <p id="settings-empty" class="store-empty" hidden>No se han encontrado ajustes.</p>',
    "        ",
  ].join("\n");
})();

// ==========================================
// AJUSTES (settings)
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "settings",
  name: "Ajustes",
  icon: "settings",
  c: ["#9aa9c0", "#44536c"],
  default: true,
  size: 180, // 180 MB
});

// ---- Ajustes ----
const settingsScreen = document.querySelector("#settings-app");
const settingsSearch = document.querySelector("#settings-search");
const settingsCitizen = document.querySelector("#settings-citizen");
const settingsEmpty = document.querySelector("#settings-empty");
const settingsContentPanel = document.querySelector("#settings-content-panel");
const settingsList = document.querySelector("#settings-list");
const settingsDefaultPlaceholder = document.getElementById("settings-default-placeholder");
const settingsUsernameDisplay = document.getElementById("settings-username-display");
const settingsEditBtn = document.getElementById("settings-edit-name-btn");
const settingsIdentityCard = document.querySelector(".settings-identity-card");

function hydrateSettingsIcons(root = settingsScreen) {
  if (!root || typeof window.iconifySvg !== "function") return;
  root.querySelectorAll("[data-iconify]").forEach((el) => {
    const iconName = el.dataset.iconify;
    if (!iconName) return;
    const svg = window.iconifySvg(iconName, "iconify-svg");
    if (svg) {
      el.innerHTML = svg;
    }
  });
}

hydrateSettingsIcons(settingsScreen);
window.addEventListener("DOMContentLoaded", () => hydrateSettingsIcons(settingsScreen), {
  once: true,
});
window.addEventListener("load", () => hydrateSettingsIcons(settingsScreen), { once: true });

function syncSettingsProfile(profile = window.DP_PHONE_PROFILE?.get()) {
  if (!profile) return;
  if (settingsUsernameDisplay) {
    settingsUsernameDisplay.textContent = profile.name || "Mi perfil";
  }
  const phoneNumber =
    profile.number ||
    window.PhoneData?.sim_number ||
    (typeof comms !== "undefined" ? comms.number : "");
  const userDetails = settingsScreen?.querySelector(".settings-user-details");
  if (phoneNumber && userDetails) {
    const item = document.createElement("span");
    item.className = "settings-detail-item";
    const icon = document.createElement("span");
    icon.className = "ui-icon";
    icon.dataset.iconify = "sim-card";
    item.append(icon, document.createTextNode(` ${phoneNumber}`));
    userDetails.replaceChildren(item);
    hydrateSettingsIcons(userDetails);
  }
  const avatar = settingsScreen?.querySelector(".settings-avatar");
  if (!avatar) return;
  avatar.replaceChildren();
  if (profile.avatarUrl && /^https?:\/\//i.test(profile.avatarUrl)) {
    const image = document.createElement("img");
    image.src = profile.avatarUrl;
    image.alt = "Avatar";
    image.onerror = () => image.remove();
    avatar.append(image);
  } else {
    avatar.innerHTML = window.iconifySvg?.("user-filled", "ui-icon") || "M";
  }
}

window.addEventListener("dp-phone-profile-updated", (event) => {
  syncSettingsProfile(event.detail);
});

settingsIdentityCard?.addEventListener("click", (event) => {
  if (event.target.closest("button")) return;
  window.DP_PHONE_PROFILE?.openDetails(null, { isSelf: true });
});

settingsIdentityCard?.addEventListener("keydown", (event) => {
  if ((event.key === "Enter" || event.key === " ") && !event.target.closest("button")) {
    event.preventDefault();
    window.DP_PHONE_PROFILE?.openDetails(null, { isSelf: true });
  }
});

// ==========================================
// DEFINICIÓN DE FUNDAS / DISEÑOS DE DISPOSITIVO
// ==========================================
const PHONE_CASES = [
  // --- SIN FUNDA ---
  { id: "none", name: "Chasis Desnudo", color: "#77797c", type: "none" },

  // --- COLORES SÓLIDOS (MISMOS TONOS EXACTOS, NOMBRES LLAMATIVOS) ---
  { id: "white", name: "Polar Nieve", color: "#FFFFFF", type: "solid" },
  { id: "black", name: "Obsidiana Pura", color: "#000000", type: "solid" },
  { id: "silver", name: "Cromo Brillo", color: "#C0C0C0", type: "solid" },
  { id: "red", name: "Carmesí Turbo", color: "#FF0000", type: "solid" },
  { id: "dark_red", name: "Granate Sangre", color: "#8B0000", type: "solid" },
  { id: "coral", name: "Atardecer Coral", color: "#FF7F50", type: "solid" },
  { id: "orange", name: "Ámbar Cobrizo", color: "#CD7F32", type: "solid" },
  { id: "yellow", name: "Voltio Solar", color: "#FFFF00", type: "solid" },
  { id: "lime", name: "Ácido Lima", color: "#32CD32", type: "solid" },
  { id: "green", name: "Bosque Esmeralda", color: "#008000", type: "solid" },
  { id: "olive", name: "Militar Oliva", color: "#808000", type: "solid" },
  { id: "teal", name: "Abismo Azulado", color: "#008080", type: "solid" },
  { id: "cyan", name: "Neón Cian", color: "#00FFFF", type: "solid" },
  { id: "light_blue", name: "Cielo Glacial", color: "#ADD8E6", type: "solid" },
  { id: "blue", name: "Cobalto Eléctrico", color: "#0000FF", type: "solid" },
  { id: "dark_blue", name: "Medianoche Naval", color: "#00008B", type: "solid" },
  { id: "purple", name: "Amatista Real", color: "#800080", type: "solid" },
  { id: "fuchsia", name: "Fucsia Láser", color: "#FF00FF", type: "solid" },
  { id: "pink", name: "Sakura Dulce", color: "#FFC0CB", type: "solid" },
];

const SETTINGS_TABS = {
  wallpaper: {
    title: "Apariencia y Fundas",
    content: `
        <div class="appearance-sections-wrapper">
          <!-- BLOQUE 1 (ARRIBA): FONDOS UNIFICADOS (BLOQUEO + PRINCIPAL) -->
          <div class="appearance-section-group appearance-wallpapers-group" id="appearance-wallpapers-group">
            <div class="appearance-group-title-bar">
              <div class="settings-section-banner-left">
                <span class="settings-section-banner-icon" data-iconify="photo"></span>
                <div>
                  <h3 class="settings-submenu-title">Fondos de Pantalla y Bloqueo</h3>
                  <p class="settings-submenu-desc">Previsualiza tu pantalla bloqueada y tu escritorio real y personaliza ambos con los mismos fondos, galería o enlace.</p>
                </div>
              </div>
              <span class="appearance-block-badge">PANTALLAS</span>
            </div>

            <!-- VISTA RESUMEN: 2 PANTALLAS REALES COMPACTAS + BOTÓN CAMBIAR -->
            <div class="wp-overview-stage" id="wp-overview-stage">
              <div class="wp-stage-tray">
                <div class="wp-dual-showcase" id="wp-overview-previews">
                  <button type="button" class="wp-screen-card" data-wp-quick-target="lock" title="Personalizar pantalla de bloqueo">
                    <div class="wp-screen-bezel">
                      <div class="wp-screen-canvas" id="wp-preview-lock-bg">
                        <div class="wp-real-lock" id="wp-preview-lock-ui"></div>
                      </div>
                    </div>
                    <div class="wp-screen-meta">
                      <span class="wp-screen-name">Pantalla de bloqueo</span>
                      <span class="wp-screen-tag" id="wp-preview-lock-label">Fondo 0</span>
                    </div>
                  </button>

                  <button type="button" class="wp-screen-card" data-wp-quick-target="home" title="Personalizar pantalla principal">
                    <div class="wp-screen-bezel">
                      <div class="wp-screen-canvas" id="wp-preview-home-bg">
                        <div class="wp-real-home" id="wp-preview-home-ui"></div>
                      </div>
                    </div>
                    <div class="wp-screen-meta">
                      <span class="wp-screen-name">Pantalla principal</span>
                      <span class="wp-screen-tag" id="wp-preview-home-label">Fondo 0</span>
                    </div>
                  </button>
                </div>

                <div class="wp-overview-cta-row">
                  <button type="button" class="wp-primary-cta" id="btn-open-wallpaper-studio">
                    <span class="ui-icon" data-iconify="photo"></span>
                    <span>Cambiar fondo de pantalla</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- VISTA ESTUDIO: PREVIEWS COMPACTAS + 3 PESTAÑAS SEPARADAS (FONDOS / MI GALERÍA / ENLACE URL) + BUSCADOR -->
            <div class="wp-studio-stage" id="wp-studio-stage" hidden>
              <div class="wp-studio-topbar">
                <button type="button" class="wp-ghost-btn" id="btn-close-wallpaper-studio">
                  <span class="ui-icon" data-iconify="chevron-left"></span>
                  <span>Volver</span>
                </button>

                <div class="wp-target-segmented" id="wp-target-segmented" role="tablist">
                  <button type="button" class="wp-seg-btn" data-wp-target="lock">Bloqueo</button>
                  <button type="button" class="wp-seg-btn" data-wp-target="home">Principal</button>
                  <button type="button" class="wp-seg-btn active" data-wp-target="both">Ambas</button>
                </div>

                <button type="button" class="wp-apply-btn" id="btn-apply-wallpaper-studio" disabled>
                  Aplicar fondo
                </button>
              </div>

              <div class="wp-stage-tray is-studio">
                <div class="wp-dual-showcase is-studio" id="wp-studio-previews">
                  <div class="wp-screen-card is-selectable" data-wp-target-pick="lock">
                    <div class="wp-screen-card-head">
                      <span>Bloqueo</span>
                      <span class="wp-edit-pill">ACTIVO</span>
                    </div>
                    <div class="wp-screen-bezel">
                      <div class="wp-screen-canvas" id="wp-studio-lock-bg">
                        <div class="wp-real-lock" id="wp-studio-lock-ui"></div>
                      </div>
                    </div>
                  </div>

                  <div class="wp-screen-card is-selectable" data-wp-target-pick="home">
                    <div class="wp-screen-card-head">
                      <span>Principal</span>
                      <span class="wp-edit-pill">ACTIVO</span>
                    </div>
                    <div class="wp-screen-bezel">
                      <div class="wp-screen-canvas" id="wp-studio-home-bg">
                        <div class="wp-real-home" id="wp-studio-home-ui"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- BARRA DE FUENTES SEPARADAS + BUSCADOR -->
              <div class="wp-source-bar">
                <div class="wp-source-tabs" role="tablist">
                  <button type="button" class="wp-source-tab active" data-wp-source="system">
                    <span class="ui-icon" data-iconify="layout-grid"></span>
                    <span>Fondos del sistema</span>
                  </button>
                  <button type="button" class="wp-source-tab" data-wp-source="gallery">
                    <span class="ui-icon" data-iconify="photo"></span>
                    <span>Mi Galería</span>
                    <span class="wp-source-count" id="wp-gallery-count">0</span>
                  </button>
                  <button type="button" class="wp-source-tab" data-wp-source="url">
                    <span class="ui-icon" data-iconify="link"></span>
                    <span>Desde enlace URL</span>
                  </button>
                  <button type="button" class="wp-source-tab" id="btn-wallpaper-camera" title="Hacer foto con Cámara">
                    <span class="ui-icon" data-iconify="camera"></span>
                    <span>Cámara</span>
                  </button>
                </div>

                <div class="wp-search-box" id="wp-search-box">
                  <span class="ui-icon" data-iconify="search"></span>
                  <input type="text" id="wp-search-input" placeholder="Buscar fondo o foto..." autocomplete="off" />
                </div>
              </div>

              <!-- PANEL 1: FONDOS DEL SISTEMA -->
              <div class="wp-source-panel" id="wp-panel-system">
                <div class="wallpaper-grid" id="wallpaper-grid"></div>
              </div>

              <!-- PANEL 2: MI GALERÍA -->
              <div class="wp-source-panel" id="wp-panel-gallery" hidden>
                <div class="wallpaper-grid" id="wp-gallery-grid"></div>
              </div>

              <!-- PANEL 3: DESDE ENLACE URL (SEPARADO) -->
              <div class="wp-source-panel" id="wp-panel-url" hidden>
                <div class="wp-url-composer">
                  <div class="wp-url-composer-copy">
                    <strong>Añadir imagen mediante enlace directo</strong>
                    <span>Pega una URL directa (PNG, JPG o WEBP) para previsualizarla y aplicarla en bloqueo, principal o ambas.</span>
                  </div>
                  <div class="wp-url-composer-row">
                    <div class="custom-wallpaper-input-wrapper wp-url-box">
                      <span class="ui-icon" data-iconify="link"></span>
                      <input type="text" id="custom-wallpaper-url" placeholder="https://ejemplo.com/mi-fondo.jpg" autocomplete="off" />
                    </div>
                    <button type="button" class="wp-url-submit-btn" id="btn-apply-custom-wallpaper">
                      <span class="ui-icon" data-iconify="plus"></span>
                      <span>Cargar enlace</span>
                    </button>
                  </div>
                </div>
                <div class="wp-url-saved-head">ENLACES GUARDADOS</div>
                <div class="wallpaper-grid" id="wp-url-grid"></div>
              </div>
            </div>
          </div>

          <!-- BLOQUE 2: ATAJOS DE PANTALLA DE BLOQUEO -->
          <div class="appearance-section-group appearance-lockscreen-group" id="appearance-lockscreen-group">
            <div class="appearance-group-title-bar">
              <div class="settings-section-banner-left">
                <span class="settings-section-banner-icon" data-iconify="lock"></span>
                <div>
                  <h3 class="settings-submenu-title">Atajos de Pantalla de Bloqueo</h3>
                  <p class="settings-submenu-desc">Configura los 2 accesos rápidos inferiores izquierdo y derecho del Lock Screen.</p>
                </div>
              </div>
              <span class="appearance-block-badge">LOCK SCREEN</span>
            </div>

            <div class="lock-shortcuts-cfg-grid">
              <div class="lock-shortcut-col">
                <div class="lock-cfg-col-title">ATAJO INFERIOR IZQUIERDO</div>
                <div class="lock-shortcut-options" id="lock-shortcut-left-list"></div>
              </div>
              <div class="lock-shortcut-col">
                <div class="lock-cfg-col-title">ATAJO INFERIOR DERECHO</div>
                <div class="lock-shortcut-options" id="lock-shortcut-right-list"></div>
              </div>
            </div>
          </div>

          <!-- BLOQUE 3 (ABAJO): FUNDAS / MARCO DEL DISPOSITIVO -->
          <div class="appearance-section-group appearance-cases-group" id="appearance-cases-group">
            <div class="appearance-group-title-bar">
              <div class="settings-section-banner-left">
                <span class="settings-section-banner-icon" data-iconify="palette"></span>
                <div>
                  <h3 class="settings-submenu-title">Fundas y Marco del Dispositivo</h3>
                  <p class="settings-submenu-desc">El diseño exterior del dispositivo, el borde frontal y las teclas laterales.</p>
                </div>
              </div>
              <span class="appearance-block-badge">CARCASA</span>
            </div>
            <div class="case-grid" id="case-grid"></div>
          </div>
        </div>
      `,
  },
  display: {
    title: "Pantalla y Brillo",
    content: `
        <div class="display-redesign-wrapper">
          <div class="settings-section-banner" data-dp-style="dp-ajustes-margin-bottom-0">
            <div class="settings-section-banner-left">
              <span class="settings-section-banner-icon" data-iconify="brightness-up"></span>
              <div>
                <h3 class="settings-submenu-title">Pantalla y Brillo</h3>
                <p class="settings-submenu-desc">Calibración de panel OLED, proporciones de interfaz y tipografía.</p>
              </div>
            </div>
            <span class="appearance-block-badge">PANEL OLED</span>
          </div>

          <div class="display-card-module">
            <div class="display-card-header">
              <div class="display-card-title-group">
                <span class="ui-icon" data-iconify="sun"></span>
                <div>
                  <strong>Luminosidad del Panel</strong>
                  <span>Intensidad de retroiluminación sincronizada con los ajustes rápidos.</span>
                </div>
              </div>
              <div class="display-brightness-readout">
                <span id="brightness-percent-badge">70%</span>
              </div>
            </div>

            <div class="display-brightness-control-bar">
              <button type="button" class="display-brightness-step-btn" data-brightness-preset="15" title="Brillo bajo (15%)">
                <span class="ui-icon brightness-icon-low" data-iconify="sun-low"></span>
              </button>

              <div class="display-brightness-track-wrap">
                <input type="range" min="0" max="100" value="70" class="brightness-slider" id="brightness-slider" aria-label="Brillo">
              </div>

              <button type="button" class="display-brightness-step-btn" data-brightness-preset="100" title="Brillo máximo (100%)">
                <span class="ui-icon brightness-icon-high" data-iconify="sun-high"></span>
              </button>
            </div>

            <div class="display-brightness-presets">
              <button type="button" class="display-preset-chip" data-brightness-preset="25">25% Nocturno</button>
              <button type="button" class="display-preset-chip" data-brightness-preset="50">50% Interior</button>
              <button type="button" class="display-preset-chip" data-brightness-preset="75">75% Estándar</button>
              <button type="button" class="display-preset-chip" data-brightness-preset="100">100% Exterior</button>
            </div>
          </div>

          <div class="display-scale-grid">
            <div class="display-card-module">
              <div class="display-card-header">
                <div class="display-card-title-group">
                  <span class="ui-icon" data-iconify="device-mobile"></span>
                  <div>
                    <strong>Modo Compacto (Móvil)</strong>
                    <span>Proporción de elementos en vista vertical.</span>
                  </div>
                </div>
                <span class="display-form-badge">VERTICAL</span>
              </div>

              <div class="display-button-group display-scale-group" id="mobile-size-group">
                <button type="button" class="display-option-btn" data-value="small">
                  <strong>Pequeño</strong>
                  <span>85%</span>
                </button>
                <button type="button" class="display-option-btn active" data-value="normal">
                  <strong>Normal</strong>
                  <span>100%</span>
                </button>
                <button type="button" class="display-option-btn" data-value="large">
                  <strong>Grande</strong>
                  <span>115%</span>
                </button>
              </div>
            </div>

            <div class="display-card-module">
              <div class="display-card-header">
                <div class="display-card-title-group">
                  <span class="ui-icon" data-iconify="maximize"></span>
                  <div>
                    <strong>Modo Expandido (Tri-Fold)</strong>
                    <span>Proporción de elementos en vista panorámica.</span>
                  </div>
                </div>
                <span class="display-form-badge">3 PANELES</span>
              </div>

              <div class="display-button-group display-scale-group" id="expanded-size-group">
                <button type="button" class="display-option-btn" data-value="small">
                  <strong>Pequeño</strong>
                  <span>85%</span>
                </button>
                <button type="button" class="display-option-btn active" data-value="normal">
                  <strong>Normal</strong>
                  <span>100%</span>
                </button>
                <button type="button" class="display-option-btn" data-value="large">
                  <strong>Grande</strong>
                  <span>115%</span>
                </button>
              </div>
            </div>
          </div>

          <div class="display-card-module">
            <div class="display-card-header">
              <div class="display-card-title-group">
                <span class="ui-icon" data-iconify="typography"></span>
                <div>
                  <strong>Escalado Tipográfico</strong>
                  <span>Ajusta el tamaño de lectura en menús, mensajes y notificaciones.</span>
                </div>
              </div>
              <div class="display-button-group display-text-group" id="text-size-group">
                <button type="button" class="display-option-btn" data-value="small">A-</button>
                <button type="button" class="display-option-btn active" data-value="normal">A</button>
                <button type="button" class="display-option-btn" data-value="large">A+</button>
              </div>
            </div>

            <div class="display-typography-preview">
              <div class="display-preview-meta">
                <span>VISTA PREVIA EN VIVO</span>
                <span>IFRUIT SANS · RENDERIZADO NÍTIDO</span>
              </div>
              <p class="display-preview-sample">
                Así se verán los títulos, mensajes y notificaciones del sistema con el tamaño seleccionado.
              </p>
            </div>
          </div>
        </div>
      `,
  },
  security: {
    title: "Seguridad",
    content: `
        <div class="sec-v22-wrapper">
          <div class="settings-section-banner" data-dp-style="dp-ajustes-margin-bottom-0">
            <div class="settings-section-banner-left">
              <span class="settings-section-banner-icon" data-iconify="shield-lock"></span>
              <div>
                <h3 class="settings-submenu-title">Contraseña, Huella y Face ID</h3>
                <p class="settings-submenu-desc">Protege el acceso físico a tu dispositivo, credenciales y biometría.</p>
              </div>
            </div>
            <span class="appearance-block-badge" id="security-status-badge">PROTEGIDO</span>
          </div>

          <div class="sec-v22-top-grid">
            <div class="sec-v22-card">
              <div class="sec-v22-card-head">
                <div class="sound-v2-heading">
                  <span class="sound-v2-box-icon sm" data-iconify="key"></span>
                  <div>
                    <strong>PIN actual</strong>
                    <span>Código o clave de desbloqueo</span>
                  </div>
                </div>
                <div class="pin-blur-box">
                  <span class="pin-hidden-text">••••</span>
                  <button type="button" class="eye-btn" id="toggle-pin-visibility" title="Mostrar u ocultar PIN">
                    <span class="ui-icon" data-iconify="eye"></span>
                  </button>
                </div>
              </div>

              <p class="sec-v22-copy">
                Se solicita al encender o desbloquear el terminal cuando no se usa biometría.
              </p>

              <button type="button" class="sec-v22-action-btn" id="btn-change-pin">
                <span class="ui-icon" data-iconify="lock"></span>
                <span>Cambiar PIN</span>
                <span class="ui-icon" data-iconify="chevron-right" data-dp-style="dp-ajustes-margin-left-auto"></span>
              </button>
            </div>

            <div class="sec-v22-card">
              <div class="sec-v22-card-head">
                <div class="sound-v2-heading">
                  <span class="sound-v2-box-icon sm" data-iconify="shield-check"></span>
                  <div>
                    <strong>Control de Acceso</strong>
                    <span>Estado del hardware y titularidad</span>
                  </div>
                </div>
              </div>

              <p class="sec-v22-copy" id="security-owner-summary">
                El bloqueo biométrico requiere PIN configurado y titularidad del dispositivo.
              </p>

              <div class="sec-v22-meta-list">
                <div class="sec-v22-meta-row">
                  <span>Bloqueo en pantalla</span>
                  <strong>Activo</strong>
                </div>
                <div class="sec-v22-meta-row">
                  <span>Titularidad del SIM/IMEI</span>
                  <strong id="security-owner-state">Verificada</strong>
                </div>
              </div>
            </div>
          </div>

          <div class="sec-v22-card">
            <div class="sec-v22-card-head">
              <div class="sound-v2-heading">
                <span class="sound-v2-box-icon" data-iconify="fingerprint"></span>
                <div>
                  <strong>Biometría del Dispositivo</strong>
                  <span>Métodos rápidos de desbloqueo vinculados a tu cuenta.</span>
                </div>
              </div>
            </div>

            <div class="sec-v22-biometric-grid">
              <div class="sec-v22-bio-tile">
                <div class="sec-v22-bio-top">
                  <span class="sound-v2-box-icon sm" data-iconify="fingerprint"></span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="toggle-fingerprint">
                    <span class="slider"></span>
                  </label>
                </div>
                <div class="sec-v22-bio-copy">
                  <strong>Utilizar Huella</strong>
                  <span>Desbloqueo rápido mediante lector dactilar.</span>
                </div>
                <span class="sec-v22-bio-tag" id="fingerprint-status-tag">DISPONIBLE</span>
              </div>

              <div class="sec-v22-bio-tile">
                <div class="sec-v22-bio-top">
                  <span class="sound-v2-box-icon sm" data-iconify="face-id"></span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="toggle-faceid">
                    <span class="slider"></span>
                  </label>
                </div>
                <div class="sec-v22-bio-copy">
                  <strong>Utilizar Face ID</strong>
                  <span>Reconocimiento facial al encender pantalla.</span>
                </div>
                <span class="sec-v22-bio-tag" id="faceid-status-tag">DISPONIBLE</span>
              </div>
            </div>
          </div>
        </div>
      `,
  },
  privacy: {
    title: "Privacidad y Datos",
    content: `
        <div class="priv-v23-wrapper">
          <div class="settings-section-banner" data-dp-style="dp-ajustes-margin-bottom-0">
            <div class="settings-section-banner-left">
              <span class="settings-section-banner-icon" data-iconify="eye-off"></span>
              <div>
                <h3 class="settings-submenu-title">Privacidad y Restablecimiento</h3>
                <p class="settings-submenu-desc">Gestiona la visibilidad de tu identidad, lectura y borrado del terminal.</p>
              </div>
            </div>
            <span class="appearance-block-badge">PRIVACIDAD</span>
          </div>

          <div class="priv-v23-grid">
            <div class="priv-v23-card">
              <div class="priv-v23-card-top">
                <span class="sound-v2-box-icon sm" data-iconify="phone"></span>
                <label class="toggle-switch">
                  <input type="checkbox" id="toggle-number-visible" checked />
                  <span class="slider"></span>
                </label>
              </div>
              <div class="priv-v23-copy">
                <strong>Número visible</strong>
                <span>Si está desactivado, saldrás como número privado o desconocido.</span>
              </div>
            </div>

            <div class="priv-v23-card">
              <div class="priv-v23-card-top">
                <span class="sound-v2-box-icon sm" data-iconify="checks"></span>
                <label class="toggle-switch">
                  <input type="checkbox" id="toggle-read-receipts" checked />
                  <span class="slider"></span>
                </label>
              </div>
              <div class="priv-v23-copy">
                <strong>Confirmación de lectura</strong>
                <span>Muestra el doble check cuando lean tus mensajes enviados.</span>
              </div>
            </div>

            <div class="priv-v23-card">
              <div class="priv-v23-card-top">
                <span class="sound-v2-box-icon sm" data-iconify="shield-check"></span>
                <label class="toggle-switch">
                  <input type="checkbox" id="toggle-privacy-mode" checked />
                  <span class="slider"></span>
                </label>
              </div>
              <div class="priv-v23-copy">
                <strong>Modo Privacidad</strong>
                <span>Desenfoca contenido sensible en pantalla en entornos públicos.</span>
              </div>
            </div>

            <div class="priv-v23-card">
              <div class="priv-v23-card-top">
                <span class="sound-v2-box-icon sm" data-iconify="eye-off"></span>
                <span class="display-form-badge">DATOS LOCALES</span>
              </div>
              <div class="priv-v23-copy">
                <strong>Control del Terminal</strong>
                <span>Los ajustes de identidad aplican al instante en llamadas y chats.</span>
              </div>
            </div>
          </div>

          <div class="priv-v23-danger-grid">
            <div class="danger-zone">
              <div class="danger-zone-header">
                <span class="ui-icon" data-iconify="trash"></span>
                <span>Limpiar Historial</span>
              </div>
              <p class="danger-zone-desc">Elimina de forma permanente todas tus llamadas, mensajes y fotos guardadas en este terminal.</p>
              <button type="button" class="danger-btn" id="btn-wipe-terminal">
                <span class="ui-icon" data-iconify="trash"></span>
                <span>BORRAR HISTORIAL</span>
              </button>
              <p class="settings-warning-text"><strong>ACCIÓN IRREVERSIBLE:</strong> Esta acción no se puede deshacer.</p>
            </div>

            <div class="danger-zone">
              <div class="danger-zone-header">
                <span class="ui-icon" data-iconify="alert-triangle"></span>
                <span>Formatear Dispositivo</span>
              </div>
              <p class="danger-zone-desc">Restablece el sistema operativo iFruit OS a sus valores de fábrica y elimina todo el contenido.</p>
              <button type="button" class="danger-btn" id="btn-format-device">
                <span class="ui-icon" data-iconify="alert-triangle"></span>
                <span>FORMATEAR MÓVIL</span>
              </button>
              <p class="settings-warning-text"><strong>ADVERTENCIA CRÍTICA:</strong> Perderás <strong>absolutamente todos</strong> tus datos.</p>
            </div>
          </div>
        </div>
      `,
  },
  sounds: {
    title: "Sonidos y Vibración",
    content: `
        <div class="sound-v2-wrapper">
          <div class="settings-section-banner" data-dp-style="dp-ajustes-margin-bottom-0">
            <div class="settings-section-banner-left">
              <span class="settings-section-banner-icon" data-iconify="volume"></span>
              <div>
                <h3 class="settings-submenu-title">Sonidos y Vibración</h3>
                <p class="settings-submenu-desc">Perfil acústico, niveles de salida y melodías del terminal.</p>
              </div>
            </div>
            <button type="button" class="sound-v2-reset-btn" id="btn-reset-volumes" title="Restaurar niveles al 100%">
              <span class="ui-icon" data-iconify="refresh"></span>
              <span>Restaurar</span>
            </button>
          </div>

          <div class="sound-v2-card">
            <div class="sound-v2-card-top">
              <div class="sound-v2-heading">
                <span class="sound-v2-box-icon" data-iconify="volume"></span>
                <div>
                  <strong>Perfil de Audio</strong>
                  <span>Cambia al instante entre sonido activo, solo vibración o silencio total.</span>
                </div>
              </div>

              <div class="sound-v2-mode-switch" role="group" aria-label="Perfil de audio">
                <button type="button" class="sound-v2-mode-btn active" data-sound-profile="sound">
                  <span class="ui-icon" data-iconify="volume"></span>
                  <span>Sonido</span>
                </button>
                <button type="button" class="sound-v2-mode-btn" data-sound-profile="vibrate">
                  <span class="ui-icon" data-iconify="activity"></span>
                  <span>Vibración</span>
                </button>
                <button type="button" class="sound-v2-mode-btn" data-sound-profile="silent">
                  <span class="ui-icon" data-iconify="bell-off"></span>
                  <span>Silencio</span>
                </button>
                <button type="button" class="sound-v2-mode-btn" data-sound-profile="dnd">
                  <span class="ui-icon" data-iconify="moon"></span>
                  <span>No molestar</span>
                </button>
              </div>
            </div>

            <input type="checkbox" id="toggle-silence" hidden />

            <div class="sound-v2-haptic-row">
              <div class="sound-v2-haptic-info">
                <span class="sound-v2-box-icon sm" data-iconify="activity"></span>
                <div>
                  <strong>Vibrar al recibir llamadas y avisos</strong>
                  <span>Pulso háptico incluso cuando el volumen esté bajo.</span>
                </div>
              </div>
              <label class="toggle-switch">
                <input type="checkbox" id="toggle-vibrate-calls" checked />
                <span class="slider"></span>
              </label>
            </div>
          </div>

          <div class="sound-v2-card">
            <div class="sound-v2-heading">
              <span class="sound-v2-box-icon" data-iconify="sliders"></span>
              <div>
                <strong>Niveles de Volumen</strong>
                <span>Sincronizados en tiempo real con las teclas laterales y el panel superior.</span>
              </div>
            </div>

            <div class="sound-v2-sliders-list">
              <div class="sound-v2-track-row">
                <span class="sound-v2-box-icon" data-iconify="volume-2"></span>
                <div class="sound-v2-track-body">
                  <div class="sound-v2-track-meta">
                    <div>
                      <strong>Multimedia</strong>
                      <span>Música, vídeos y juegos</span>
                    </div>
                    <span class="sound-v2-value-pill" id="val-multimedia">100%</span>
                  </div>
                  <input type="range" class="sound-range sound-v2-range" id="range-multimedia" min="0" max="200" value="100" aria-label="Multimedia" data-dp-style="dp-ajustes-p-0-5">
                </div>
              </div>

              <div class="sound-v2-track-row">
                <span class="sound-v2-box-icon" data-iconify="phone-incoming"></span>
                <div class="sound-v2-track-body">
                  <div class="sound-v2-track-meta">
                    <div>
                      <strong>Llamadas</strong>
                      <span>Tono entrante y auricular</span>
                    </div>
                    <span class="sound-v2-value-pill" id="val-llamadas">100%</span>
                  </div>
                  <input type="range" class="sound-range sound-v2-range" id="range-llamadas" min="0" max="200" value="100" aria-label="Llamadas" data-dp-style="dp-ajustes-p-0-5">
                </div>
              </div>

              <div class="sound-v2-track-row">
                <span class="sound-v2-box-icon" data-iconify="bell-z"></span>
                <div class="sound-v2-track-body">
                  <div class="sound-v2-track-meta">
                    <div>
                      <strong>Notificaciones</strong>
                      <span>Mensajes, alertas y sistema</span>
                    </div>
                    <span class="sound-v2-value-pill" id="val-notificaciones">100%</span>
                  </div>
                  <input type="range" class="sound-range sound-v2-range" id="range-notificaciones" min="0" max="200" value="100" aria-label="Notificaciones" data-dp-style="dp-ajustes-p-0-5">
                </div>
              </div>
            </div>
          </div>

          <div class="sound-v2-tones-grid">
            <div class="sound-v2-tone-box">
              <div class="sound-v2-tone-top">
                <span class="sound-v2-box-icon sm" data-iconify="phone"></span>
                <div>
                  <strong>Tono de llamada</strong>
                  <span>Melodía al recibir llamada</span>
                </div>
              </div>

              <div class="custom-sound-select" data-custom-sound-select="ringtone">
                <button type="button" class="custom-sound-trigger" aria-expanded="false">
                  <span class="custom-sound-placeholder">Seleccionar melodía...</span>
                  <span class="custom-sound-chevron" data-iconify="chevron-down"></span>
                </button>
                <div class="custom-sound-menu" role="listbox" hidden>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>iFruit Marimba</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Vinewood Pulse</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Del Perro Breeze</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>LSFD Dispatch</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Retro Synth 88</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Midnight Bell</span>
                    <small>EJEMPLO</small>
                  </div>
                </div>
              </div>
            </div>

            <div class="sound-v2-tone-box">
              <div class="sound-v2-tone-top">
                <span class="sound-v2-box-icon sm" data-iconify="bell"></span>
                <div>
                  <strong>Tono de notificación</strong>
                  <span>Aviso corto de mensajes</span>
                </div>
              </div>

              <div class="custom-sound-select" data-custom-sound-select="notif">
                <button type="button" class="custom-sound-trigger" aria-expanded="false">
                  <span class="custom-sound-placeholder">Seleccionar aviso...</span>
                  <span class="custom-sound-chevron" data-iconify="chevron-down"></span>
                </button>
                <div class="custom-sound-menu" role="listbox" hidden>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Chime Ping</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Glass Drop</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Radar Tick</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Soft Pop</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Pager Chirp</span>
                    <small>EJEMPLO</small>
                  </div>
                  <div class="custom-sound-option is-locked" aria-disabled="true" title="Tono de ejemplo no seleccionable">
                    <span>Subtle Tap</span>
                    <small>EJEMPLO</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `,
  },
  notifications: {
    title: "Notificaciones",
    content: `
        <div class="notif-v12-wrapper">
          <div class="settings-section-banner" data-dp-style="dp-ajustes-margin-bottom-0">
            <div class="settings-section-banner-left">
              <span class="settings-section-banner-icon" data-iconify="bell-ringing"></span>
              <div>
                <h3 class="settings-submenu-title">Notificaciones</h3>
                <p class="settings-submenu-desc">Controla el estado global de alertas, vista previa y permisos por app.</p>
              </div>
            </div>
            <span class="appearance-block-badge" id="notif-master-status">${notificationSettings.doNotDisturb ? "NO MOLESTAR" : "ALERTAS ACTIVAS"}</span>
          </div>

          <div class="notif-v12-global-grid">
            <div class="notif-v12-rule-card">
              <div class="notif-v12-rule-top">
                <span class="sound-v2-box-icon sm" data-iconify="moon"></span>
                <label class="toggle-switch">
                  <input type="checkbox" id="toggle-do-not-disturb" ${notificationSettings.doNotDisturb ? "checked" : ""}>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="notif-v12-rule-copy">
                <strong>No Molestar</strong>
                <span>Silencia y bloquea todas las notificaciones entrantes del dispositivo.</span>
              </div>
            </div>

            <div class="notif-v12-rule-card">
              <div class="notif-v12-rule-top">
                <span class="sound-v2-box-icon sm" data-iconify="lock"></span>
                <label class="toggle-switch">
                  <input type="checkbox" id="toggle-lock-preview" ${notificationSettings.lockPreview ? "checked" : ""}>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="notif-v12-rule-copy">
                <strong>Vista previa en bloqueo</strong>
                <span>Muestra el contenido de las notificaciones en la pantalla de bloqueo.</span>
              </div>
            </div>
          </div>

          <div class="notif-v12-apps-module">
            <div class="notif-v12-apps-head">
              <div class="sound-v2-heading">
                <span class="sound-v2-box-icon" data-iconify="layout-dashboard"></span>
                <div>
                  <strong>Por aplicación</strong>
                  <span>Activa o silencia las alertas de cada aplicación instalada.</span>
                </div>
              </div>

              <div class="notif-v12-apps-actions">
                <span class="notif-v12-counter-pill" id="app-notif-counter">0/0</span>
                <button type="button" class="notif-v12-bulk-btn" data-notif-bulk="all" title="Activar notificaciones en todas las apps">Todas</button>
                <button type="button" class="notif-v12-bulk-btn" data-notif-bulk="none" title="Desactivar notificaciones en todas las apps">Ninguna</button>
              </div>
            </div>

            <div class="notif-v12-filter-bar">
              <span class="ui-icon" data-iconify="search"></span>
              <input type="text" id="notif-app-filter" placeholder="Filtrar aplicación o categoría..." autocomplete="off" />
            </div>

            <div class="notif-v12-apps-grid" id="app-notification-list"></div>
          </div>
        </div>
      `,
  },
  pet: {
    title: "Mascota Virtual",
    content: `
        <div class="pet-set-wrapper" id="pet-settings-view">
          <div class="settings-section-banner" data-dp-style="dp-ajustes-margin-bottom-0">
            <div class="settings-section-banner-left">
              <span class="settings-section-banner-icon" data-iconify="heart"></span>
              <div>
                <h3 class="settings-submenu-title" id="pet-set-header-title">Mascota Virtual · PEPE</h3>
                <p class="settings-submenu-desc">Cuidado vital, cama de descanso, minijuego arcade y catálogo de 56 objetos.</p>
              </div>
            </div>
            <span class="appearance-block-badge" id="pet-set-status-badge">ACTIVO EN PANEL</span>
          </div>

          <div class="pet-set-hero-card">
            <div class="pet-set-avatar-frame" id="pet-set-avatar-frame"></div>
            <div class="pet-set-hero-info">
              <span class="settings-eyebrow">IFRUIT PET · NIVEL <span id="pet-set-level">1</span> · FASE ARCADE <span id="pet-set-arcade-lvl">1</span></span>
              <h4 id="pet-set-hero-name">PEPE</h4>
              <p id="pet-set-hero-mood">Estado actual: Activo</p>
              <div class="pet-set-mini-metrics">
                <span>Vida <strong id="pet-set-m-health">100%</strong></span>
                <span>·</span>
                <span>Energía <strong id="pet-set-m-energy">85%</strong></span>
                <span>·</span>
                <span>Comida <strong id="pet-set-m-hunger">80%</strong></span>
                <span>·</span>
                <span>Agua <strong id="pet-set-m-water">80%</strong></span>
                <span>·</span>
                <span>Ánimo <strong id="pet-set-m-fun">85%</strong></span>
              </div>
            </div>
            <div class="pet-set-coins-box">
              <span class="settings-eyebrow">MONEDAS</span>
              <strong id="pet-set-coins-val">60</strong>
              <small id="pet-set-bed-info">Cama Básica (1.0x)</small>
            </div>
          </div>

          <div class="pet-set-grid">
            <div class="pet-set-card">
              <div class="pet-set-card-top">
                <div class="sound-v2-heading">
                  <span class="sound-v2-box-icon sm" data-iconify="layout-dashboard"></span>
                  <div>
                    <strong>Siempre activo en el panel superior</strong>
                    <span>Si está desactivado, descansará fuera cuando tenga poca energía.</span>
                  </div>
                </div>
                <label class="toggle-switch">
                  <input type="checkbox" id="pet-toggle-always-active" checked />
                  <span class="slider"></span>
                </label>
              </div>
            </div>

            <div class="pet-set-card">
              <div class="pet-set-card-top">
                <div class="sound-v2-heading">
                  <span class="sound-v2-box-icon sm" data-iconify="bell-ringing"></span>
                  <div>
                    <strong>Alertas de hambre, sed y salud</strong>
                    <span>Recibe avisos cuando tu compañero necesite comida, agua o descanso.</span>
                  </div>
                </div>
                <label class="toggle-switch">
                  <input type="checkbox" id="pet-toggle-hunger-alerts" checked />
                  <span class="slider"></span>
                </label>
              </div>
            </div>

            <div class="pet-set-card">
              <div class="sound-v2-heading">
                <span class="sound-v2-box-icon sm" data-iconify="edit"></span>
                <div>
                  <strong>Nombre de la mascota</strong>
                  <span>Cambia el nombre visible en el panel y las notificaciones.</span>
                </div>
              </div>
              <div class="custom-wallpaper-input-wrapper" data-dp-style="dp-ajustes-width-100-max-width-none-margin-top-auto">
                <span class="ui-icon" data-iconify="edit"></span>
                <input type="text" id="pet-input-name" maxlength="16" placeholder="Nombre de tu mascota..." autocomplete="off" />
                <button type="button" id="pet-btn-save-name" title="Guardar nombre">
                  <span class="ui-icon" data-iconify="check"></span>
                </button>
              </div>
            </div>

            <div class="pet-set-card">
              <div class="sound-v2-heading">
                <span class="sound-v2-box-icon sm" data-iconify="refresh"></span>
                <div>
                  <strong>Cambiar mascota o revivir</strong>
                  <span>Usa un Desfibrilador para revivir o adopta un compañero nuevo.</span>
                </div>
              </div>
              <div class="pet-set-dual-btns">
                <button type="button" class="sec-v22-action-btn" id="pet-btn-revive-settings">
                  <span class="ui-icon" data-iconify="heart"></span>
                  <span>Revivir (Desfibrilador)</span>
                </button>
                <button type="button" class="sec-v22-action-btn" id="pet-btn-adopt-new">
                  <span class="ui-icon" data-iconify="sparkles"></span>
                  <span>Adoptar Nueva</span>
                </button>
              </div>
            </div>
          </div>

          <div class="pet-set-shop-inline" id="pet-set-shop-inline">
            <div class="pet-set-shop-inline-head">
              <div>
                <span class="settings-eyebrow">CATÁLOGO COMPLETO · 56 ARTÍCULOS DISPONIBLES</span>
                <div class="pet-set-inv-strip" id="pet-set-inv-strip">
                  Comida: 3 · Agua: 3 · Botiquines: 1 · Desfibriladores: 0
                </div>
              </div>
              <div class="pet-set-shop-filters" id="pet-set-shop-filters">
                <button type="button" class="nc-pet-cat-pill active" data-pet-set-cat="all">Todos (56)</button>
                <button type="button" class="nc-pet-cat-pill" data-pet-set-cat="food">Comida (14)</button>
                <button type="button" class="nc-pet-cat-pill" data-pet-set-cat="drink">Bebidas (10)</button>
                <button type="button" class="nc-pet-cat-pill" data-pet-set-cat="med">Salud y Revivir (8)</button>
                <button type="button" class="nc-pet-cat-pill" data-pet-set-cat="bed">Camas (10)</button>
                <button type="button" class="nc-pet-cat-pill" data-pet-set-cat="skin">Aspectos (14)</button>
              </div>
            </div>
            <div class="pet-set-shop-grid" id="pet-set-shop-grid"></div>
          </div>

          <div class="pet-set-footer-bar">
            <button type="button" class="pet-set-away-btn" id="pet-btn-toggle-away">
              <span class="ui-icon" data-iconify="moon"></span>
              <span id="pet-btn-toggle-away-label">Mandar a PEPE a descansar</span>
            </button>
            <span class="pet-set-footer-hint">Si juegas sin energía o con poca salud, tu mascota puede caer KO y necesitará un Desfibrilador.</span>
          </div>
        </div>
      `,
  },
  phone: {
    title: "Información del Dispositivo",
    content: `
        <div class="devinfo-v24-wrapper">
          <div class="settings-section-banner" data-dp-style="dp-ajustes-margin-bottom-0">
            <div class="settings-section-banner-left">
              <span class="settings-section-banner-icon" data-iconify="cpu"></span>
              <div>
                <h3 class="settings-submenu-title">Información del Dispositivo</h3>
                <p class="settings-submenu-desc">Especificaciones técnicas, identidad de serie y reparto de almacenamiento.</p>
              </div>
            </div>
            <span class="appearance-block-badge">2SE TRI-FOLD</span>
          </div>

          <div class="settings-grid-2col" data-dp-style="dp-ajustes-gap-14px">
            <div class="settings-col" data-dp-style="dp-ajustes-gap-12px">
              <div class="devinfo-v24-hero">
                <div class="devinfo-v24-logo-frame">
                  <img src="images/ifruit-logo.webp" alt="iFruit Logo" class="device-info-logo" data-dp-style="dp-ajustes-margin-bottom-0" />
                </div>
                <div class="devinfo-v24-hero-copy">
                  <span class="device-version-label">VERSIÓN DEL SISTEMA</span>
                  <h4 class="device-version-title">iFruit OS v1.7</h4>
                  <span class="devinfo-v24-build-chip">BUILD 2026.11 · TRI-FOLD CORE</span>
                </div>
              </div>

              <div class="device-info-stats" data-dp-style="dp-ajustes-gap-10px">
                <div class="device-stat-box devinfo-v24-stat">
                  <div class="device-stat-header">
                    <span class="ui-icon" data-iconify="device-tablet"></span>
                    <span>DISPOSITIVO</span>
                  </div>
                  <strong>iFruit 2SE TRI-FOLD</strong>
                </div>
                <div class="device-stat-box devinfo-v24-stat">
                  <div class="device-stat-header">
                    <span class="ui-icon" data-iconify="database"></span>
                    <span>ALMACENAMIENTO</span>
                  </div>
                  <strong id="device-total-storage-text">— GB / 512 GB</strong>
                  <div class="device-progress-bar"><span id="device-total-storage-bar" data-dp-style="dp-ajustes-width-0"></span></div>
                </div>
              </div>

              <div class="device-info-list devinfo-v24-spec-list">
                <div class="device-info-row">
                  <span class="device-info-row-label"><span class="ui-icon" data-iconify="hash"></span><span>NÚMERO DE SERIE</span></span>
                  <strong id="device-imei-display">—</strong>
                </div>
                <div class="device-info-row">
                  <span class="device-info-row-label"><span class="ui-icon" data-iconify="sim-card"></span><span>ESTADO DE LA SIM</span></span>
                  <strong id="device-sim-status-display">—</strong>
                </div>
                <div class="device-info-row">
                  <span class="device-info-row-label"><span class="ui-icon" data-iconify="cpu"></span><span>PROCESADOR</span></span>
                  <strong>PROLABS G-Octa Bionic</strong>
                </div>
                <div class="device-info-row">
                  <span class="device-info-row-label"><span class="ui-icon" data-iconify="database"></span><span>ALMACENAMIENTO</span></span>
                  <strong>512 GB (UFS 4.1)</strong>
                </div>
                <div class="device-info-row">
                  <span class="device-info-row-label"><span class="ui-icon" data-iconify="layers"></span><span>MEMORIA RAM</span></span>
                  <strong>16 GB + 4 GB</strong>
                </div>
                <div class="device-info-row">
                  <span class="device-info-row-label"><span class="ui-icon" data-iconify="battery-charging"></span><span>BATERÍA</span></span>
                  <strong>4800 mAh Li-Polymer</strong>
                </div>
                <div class="device-info-row">
                  <span class="device-info-row-label"><span class="ui-icon" data-iconify="info-circle"></span><span>HARDWARE ID</span></span>
                  <strong>iFruit-2SE</strong>
                </div>
              </div>
            </div>

            <div class="settings-col">
              <div class="storage-panel-card devinfo-v24-storage">
                <div>
                  <div class="storage-header">
                    <span>ESPACIO TOTAL</span>
                    <span id="storage-total-gb">— GB</span>
                  </div>
                  <div class="storage-main">
                    <h2 id="storage-used-gb">— GB</h2>
                    <span id="storage-free-gb">— GB libres</span>
                  </div>
                  <div class="storage-multi-bar">
                    <div class="storage-segment system" id="storage-seg-system" data-dp-style="dp-ajustes-width-0"></div>
                    <div class="storage-segment photos" id="storage-seg-photos" data-dp-style="dp-ajustes-width-0"></div>
                    <div class="storage-segment messages" id="storage-seg-messages" data-dp-style="dp-ajustes-width-0"></div>
                    <div class="storage-segment apps" id="storage-seg-apps" data-dp-style="dp-ajustes-width-0"></div>
                  </div>
                  <div class="storage-category-header">DESGLOSE POR CATEGORÍA</div>
                  <div class="storage-list">
                    <div class="storage-list-item devinfo-v24-cat-row">
                      <span class="devinfo-v24-dot d-sys"></span>
                      <span class="ui-icon" data-iconify="device-desktop"></span>
                      <span class="storage-list-label">Sistema</span>
                      <span class="storage-list-value" id="storage-val-system">— GB</span>
                    </div>
                    <div class="storage-list-item devinfo-v24-cat-row">
                      <span class="devinfo-v24-dot d-pho"></span>
                      <span class="ui-icon" data-iconify="photo"></span>
                      <span class="storage-list-label">Fotos</span>
                      <span class="storage-list-value" id="storage-val-photos">— GB</span>
                    </div>
                    <div class="storage-list-item devinfo-v24-cat-row">
                      <span class="devinfo-v24-dot d-msg"></span>
                      <span class="ui-icon" data-iconify="message"></span>
                      <span class="storage-list-label">Mensajes</span>
                      <span class="storage-list-value" id="storage-val-messages">— GB</span>
                    </div>
                    <div class="storage-list-item devinfo-v24-cat-row">
                      <span class="devinfo-v24-dot d-app"></span>
                      <span class="ui-icon" data-iconify="layout-dashboard"></span>
                      <span class="storage-list-label">Apps</span>
                      <span class="storage-list-value" id="storage-val-apps">— GB</span>
                    </div>
                  </div>
                </div>
                <button class="storage-free-btn devinfo-v24-free-btn" id="btn-free-space">
                  <span class="ui-icon" data-iconify="trash"></span>
                  LIBERAR ESPACIO
                </button>
              </div>
            </div>
          </div>
        </div>
      `,
  },
};

function renderAppNotificationList() {
  const list = document.getElementById("app-notification-list");
  const counter = document.getElementById("app-notif-counter");
  if (!list || !counter) return;

  if (!notificationSettings.appSettings) {
    notificationSettings.appSettings = {};
  }

  const filterQuery = normalizeText(document.getElementById("notif-app-filter")?.value || "");
  const allAppsList = allApps().filter((app) => app.id !== "settings" && app.id !== "store");

  const total = allAppsList.length;
  let active = 0;
  allAppsList.forEach((app) => {
    if (notificationSettings.appSettings[app.id] !== false) active++;
  });

  const visibleApps = allAppsList.filter((app) => {
    if (!filterQuery) return true;
    return (
      normalizeText(app.name).includes(filterQuery) ||
      normalizeText(app.cat || "").includes(filterQuery)
    );
  });

  if (!visibleApps.length) {
    list.innerHTML = `<div class="notif-v12-empty">No hay aplicaciones que coincidan con el filtro.</div>`;
  } else {
    list.innerHTML = visibleApps
      .map((app) => {
        const isReallyActive = notificationSettings.appSettings[app.id] !== false;
        const isVisuallyChecked = notificationSettings.doNotDisturb ? false : isReallyActive;

        return `
        <div class="notif-v12-app-tile${notificationSettings.doNotDisturb ? " is-dnd-locked" : ""}">
            <span class="app-icon notif-v12-app-icon" style="--a1:${app.c[0]}; --a2:${app.c[1]};">
                ${iconifySvg(app.icon)}
            </span>
            <div class="notif-v12-app-info">
                <strong>${esc(app.name)}</strong>
                <span>${esc(app.cat || "Aplicación")}</span>
            </div>
            <label class="toggle-switch">
                <input type="checkbox" class="app-notif-toggle" data-app-id="${app.id}" ${isVisuallyChecked ? "checked" : ""} ${notificationSettings.doNotDisturb ? "disabled" : ""}>
                <span class="slider"></span>
            </label>
        </div>
      `;
      })
      .join("");
  }

  counter.textContent = `${active}/${total}`;
  const masterBadge = document.getElementById("notif-master-status");
  if (masterBadge) {
    masterBadge.textContent = notificationSettings.doNotDisturb
      ? "NO MOLESTAR"
      : "ALERTAS ACTIVAS";
  }
}

function renderSettings() {
  const data = state.personalData || {};
  settingsCitizen.textContent =
    data.citizenid || data.citizenId || (devMode ? "HPO28805" : "—");

  // --- LÓGICA DEL NÚMERO DE TELÉFONO Y SIM ---
  const userDetailsContainer = document.querySelector(".settings-user-details");

  if (userDetailsContainer) {
    const phoneNumber =
      window.DP_PHONE_PROFILE?.get()?.number ||
      window.PhoneData?.sim_number ||
      (typeof comms !== "undefined" ? comms.number : null);

    // Si NO tiene SIM
    if (!phoneNumber) {
      userDetailsContainer.innerHTML = `
          <span class="settings-detail-item" data-dp-style="dp-ajustes-color-rgba-255-255-255-0-4-font-weight-600">
            <span class="ui-icon" data-iconify="bi:sim-slash-fill" data-dp-style="dp-ajustes-color-rgba-255-255-255-0-4"></span> 
            NO TIENE SIM PUESTA
          </span>
        `;
    } else {
      // Si tiene SIM, mostramos el número una sola vez (usando el color muted por defecto)
      userDetailsContainer.innerHTML = `
          <span class="settings-detail-item" data-dp-style="dp-ajustes-color-var-muted">
            <span class="ui-icon" data-iconify="sim-card"></span> ${phoneNumber}
          </span>
        `;
    }
  }

  hydrateSettingsIcons(settingsScreen);

  const sharedProfile = window.DP_PHONE_PROFILE?.get();
  if (sharedProfile?.firstName || sharedProfile?.lastName) {
    syncSettingsProfile(sharedProfile);
  } else if (data.firstname || data.lastname) {
    settingsUsernameDisplay.textContent =
      `${data.firstname || ""} ${data.lastname || ""}`.trim();
  }
}

function setActiveSettingsTab(tabId) {
  settingsList.querySelectorAll(".setting-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.settingsTab === tabId);
  });

  const categoryBadge = document.getElementById("settings-current-category");
  const tab = SETTINGS_TABS[tabId];
  if (categoryBadge) {
    categoryBadge.textContent = tab ? tab.title : "Inicio";
  }
  if (tab) {
    if (settingsDefaultPlaceholder) settingsDefaultPlaceholder.hidden = true;
    settingsContentPanel.innerHTML = tab.content;

    hydrateSettingsIcons(settingsContentPanel);

    if (tabId === "display") {
      // Leer de la base de datos, si no existe, por defecto "normal"
      const savedSettings =
        window.PhoneData && window.PhoneData.hardware && window.PhoneData.hardware.settings
          ? window.PhoneData.hardware.settings
          : {};

      const mobileSize = savedSettings.mobileScreenSize || "normal";
      const expandedSize = savedSettings.expandedScreenSize || "normal";
      const textSize = savedSettings.textSize || "normal";

      // Aplicar visualmente
      applyScreenSizes(mobileSize, expandedSize);

      const textGroup = document.getElementById("text-size-group");
      if (textGroup) {
        textGroup.querySelectorAll(".display-option-btn").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.value === textSize);
        });
      }

      const savedBrightness =
        savedSettings.brightness !== undefined ? savedSettings.brightness : 70;
      applyBrightness(savedBrightness);
    }

    if (tabId === "phone") {
      let appsMB = 0;
      desktopApps().forEach((app) => {
        appsMB += app.size || 45;
      });
      const appsGB = appsMB / 1024;
      const systemGB = 28.22;
      const photosGB = 0;
      const messagesGB = 0;

      const totalCapacityGB = 512;
      const usedGB = systemGB + photosGB + messagesGB + appsGB;
      const freeGB = totalCapacityGB - usedGB;
      const usedPercent = (usedGB / totalCapacityGB) * 100;

      const leftTotalText = document.getElementById("device-total-storage-text");
      const leftTotalBar = document.getElementById("device-total-storage-bar");
      if (leftTotalText)
        leftTotalText.textContent = `${usedGB.toFixed(2)} GB / ${totalCapacityGB} GB`;
      if (leftTotalBar) leftTotalBar.style.width = `${usedPercent}%`;

      const rTotal = document.getElementById("storage-total-gb");
      const rUsed = document.getElementById("storage-used-gb");
      const rFree = document.getElementById("storage-free-gb");

      if (rTotal) rTotal.textContent = `${totalCapacityGB} GB`;
      if (rUsed) rUsed.textContent = `${usedGB.toFixed(2)} GB`;
      if (rFree) rFree.textContent = `${freeGB.toFixed(2)} GB libres`;

      const setSeg = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        const pct = (val / totalCapacityGB) * 100;
        el.style.display = val > 0 ? "block" : "none";
        el.style.width = `${pct}%`;
      };
      setSeg("storage-seg-system", systemGB);
      setSeg("storage-seg-photos", photosGB);
      setSeg("storage-seg-messages", messagesGB);
      setSeg("storage-seg-apps", appsGB);

      const setVal = (id, val) => {
        const el = document.getElementById(id);
        if (el) {
          if (val === 0) el.textContent = "0 MB";
          else if (val < 1) el.textContent = `${(val * 1024).toFixed(1)} MB`;
          else el.textContent = `${val.toFixed(2)} GB`;
        }
      };
      setVal("storage-val-system", systemGB);
      setVal("storage-val-photos", photosGB);
      setVal("storage-val-messages", messagesGB);
      setVal("storage-val-apps", appsGB);

      // Mostrar el IMEI real en la pestaña de Información
      const imeiEl = document.getElementById("device-imei-display");
      if (imeiEl && window.PhoneData && window.PhoneData.imei) {
        imeiEl.textContent = window.PhoneData.imei;
      }

      // Mostrar el estado de la SIM
      const simStatusEl = document.getElementById("device-sim-status-display");
      if (simStatusEl) {
        if (window.PhoneData?.sim_number) {
          simStatusEl.textContent = "Instalada";
          simStatusEl.style.color = "#fff"; // Blanco normal
        } else {
          simStatusEl.textContent = "No Instalada";
          simStatusEl.style.color = "rgba(255, 255, 255, 0.2)"; // Gris oscuro
        }
      }
    }

    hydrateSettingsIcons(settingsContentPanel);

    const formatBtn = document.getElementById("btn-format-device");
    if (formatBtn) {
      formatBtn.addEventListener("click", () => {
        showNotification({
          appName: "Ajustes",
          icon: "settings",
          title: "Formateando dispositivo",
          message: "Esta acción puede tardar unos segundos...",
        });
      });
    }

    if (tabId === "sounds") {
      const hwSettings = window.PhoneData?.hardware?.settings || {};
      const hwAudio = hwSettings.audio || {
        multimedia: 100,
        llamadas: 100,
        notificaciones: 100,
      };
      applyAudioSettings(hwAudio.multimedia, hwAudio.llamadas, hwAudio.notificaciones);
      const vibCheckbox = document.getElementById("toggle-vibrate-calls");
      if (vibCheckbox) vibCheckbox.checked = hwSettings.vibrate !== false;
      const currentProfile =
        typeof getCurrentSoundProfile === "function"
          ? getCurrentSoundProfile()
          : notificationSettings.doNotDisturb
            ? "dnd"
            : hwSettings.silentMode
              ? hwSettings.vibrate !== false
                ? "vibrate"
                : "silent"
              : "sound";
      if (typeof syncSoundProfileUI === "function") {
        syncSoundProfileUI(currentProfile);
      }
    }

    if (tabId === "notifications") {
      const isDndActive = Boolean(
        notificationSettings?.doNotDisturb ||
        window.PhoneData?.hardware?.settings?.notifications?.doNotDisturb ||
        window.PhoneData?.hardware?.settings?.doNotDisturb ||
        window.PhoneData?.hardware?.settings?.soundProfile === "dnd",
      );
      notificationSettings.doNotDisturb = isDndActive;
      const dndEl = document.getElementById("toggle-do-not-disturb");
      if (dndEl) dndEl.checked = isDndActive;
      const statusBadge = document.getElementById("notif-master-status");
      if (statusBadge)
        statusBadge.textContent = isDndActive ? "NO MOLESTAR" : "ALERTAS ACTIVAS";
      renderAppNotificationList();
    }

    if (tabId === "sim") {
      const numEl = document.getElementById("sim-current-number");
      if (numEl) numEl.textContent = window.PhoneData?.sim_number || "Sin SIM insertada";
    }
  } else {
    settingsContentPanel.innerHTML = `
        <div class="settings-placeholder" id="settings-default-placeholder">
          <div class="settings-home-banner">
            <div class="settings-home-banner-badge">
              <span class="ui-icon" data-iconify="device-mobile-cog"></span>
            </div>
            <div class="settings-home-banner-copy">
              <span class="settings-eyebrow">RESUMEN DEL SISTEMA</span>
              <h3>iFruit 2SE · iFruit OS v1.7</h3>
              <p>Selecciona un apartado en la columna izquierda o abre un acceso directo.</p>
            </div>
          </div>

          <div class="settings-home-cards">
            <button class="settings-quick-card" type="button" data-quick-tab="wallpaper">
              <div class="settings-quick-card-top">
                <span class="ui-icon" data-iconify="palette"></span>
                <span class="settings-quick-tag">VISUAL</span>
              </div>
              <strong>Fundas y Fondo</strong>
              <span>Cambia la carcasa o el fondo del escritorio</span>
            </button>

            <button class="settings-quick-card" type="button" data-quick-tab="sounds">
              <div class="settings-quick-card-top">
                <span class="ui-icon" data-iconify="volume"></span>
                <span class="settings-quick-tag">AUDIO</span>
              </div>
              <strong>Niveles de Sonido</strong>
              <span>Ajusta multimedia, llamadas y alertas</span>
            </button>

            <button class="settings-quick-card" type="button" data-quick-tab="security">
              <div class="settings-quick-card-top">
                <span class="ui-icon" data-iconify="shield-lock"></span>
                <span class="settings-quick-tag">ACCESO</span>
              </div>
              <strong>Seguridad y PIN</strong>
              <span>Gestiona el bloqueo y la biometría</span>
            </button>

            <button class="settings-quick-card" type="button" data-quick-tab="phone">
              <div class="settings-quick-card-top">
                <span class="ui-icon" data-iconify="hard-drive"></span>
                <span class="settings-quick-tag">HARDWARE</span>
              </div>
              <strong>Almacenamiento</strong>
              <span>Revisa el espacio usado y libera caché</span>
            </button>
          </div>
        </div>
      `;
    hydrateSettingsIcons(settingsContentPanel);
  }
}

function filterSettings() {
  const query = normalizeText(settingsSearch.value.trim());
  let visible = 0;
  settingsList.querySelectorAll(".setting-item").forEach((item) => {
    const show =
      !query ||
      normalizeText(item.dataset.keywords).includes(query) ||
      normalizeText(item.textContent).includes(query);
    item.style.display = show ? "" : "none";
    if (show) visible += 1;
  });
  settingsList.querySelectorAll(".settings-nav-group").forEach((group) => {
    const hasVisible = Array.from(group.querySelectorAll(".setting-item")).some(
      (btn) => btn.style.display !== "none",
    );
    group.style.display = hasVisible ? "" : "none";
  });
  settingsEmpty.hidden = visible > 0;
}

function openSettings() {
  if (!state.hasBooted || state.booting || phone.hidden) return;
  hideOverlayApps();
  state.screen = "settings";
  state.settingsOpen = true;
  desktopScreen.hidden = true;
  settingsScreen.hidden = false;
  homeButton.hidden = false;

  settingsSearch.value = "";
  filterSettings();
  renderSettings();
  saveUiState();
  setActiveSettingsTab(null);
  window.DP_PHONE_PROFILE?.load()
    .then(syncSettingsProfile)
    .catch((error) => {
      console.error("[Ajustes] No se pudo cargar el perfil compartido.", error);
    });
}

settingsList.addEventListener("click", (event) => {
  const item = event.target.closest(".setting-item");
  if (event.target.closest(".toggle-switch")) return;
  if (item && item.querySelector(".toggle-switch")) return;
  if (item && item.dataset.settingsTab) {
    setActiveSettingsTab(item.dataset.settingsTab);
  }
});

settingsSearch.addEventListener("input", filterSettings);

settingsContentPanel.addEventListener("input", (event) => {
  if (event.target.id === "notif-app-filter") {
    renderAppNotificationList();
    return;
  }
  const liveBrightness = event.target.closest("#brightness-slider");
  if (liveBrightness) {
    applyBrightness(parseInt(liveBrightness.value, 10));
    return;
  }
  if (event.target.closest(".sound-range")) {
    const multi = parseInt(document.getElementById("range-multimedia")?.value || 100, 10);
    const llam = parseInt(document.getElementById("range-llamadas")?.value || 100, 10);
    const notif = parseInt(document.getElementById("range-notificaciones")?.value || 100, 10);
    applyAudioSettings(multi, llam, notif);
    if (typeof syncAudioLevelsWithProfile === "function") {
      syncAudioLevelsWithProfile(multi, llam, notif);
    }
  }
});

if (settingsEditBtn) {
  settingsEditBtn.addEventListener("click", () => {
    window.DP_PHONE_PROFILE?.openEditor(null, { isSelf: true });
  });
}

settingsContentPanel.addEventListener("click", (event) => {
  const quickCard = event.target.closest("[data-quick-tab]");
  if (quickCard) {
    setActiveSettingsTab(quickCard.dataset.quickTab);
    return;
  }

  const toggleBtn = event.target.closest("#screen-size-selector-btn");
  const dropdown = document.getElementById("screen-size-dropdown");

  if (toggleBtn && dropdown) {
    dropdown.hidden = !dropdown.hidden;
    return;
  }

  if (event.target.closest("#btn-free-space")) {
    showNotification({
      appName: "Ajustes",
      icon: "trash",
      title: "Limpiando espacio",
      message: "Se han eliminado archivos temporales y caché de aplicaciones.",
      duration: 4000,
    });
    return;
  }

  const option = event.target.closest(".custom-option");
  if (option) {
    const value = parseFloat(option.dataset.value);
    const label = option.textContent.trim();

    document
      .querySelectorAll(".custom-option")
      .forEach((opt) => opt.classList.remove("active"));
    option.classList.add("active");
    document.getElementById("current-screen-size").innerHTML =
      `${label} <span class="ui-icon chevron" data-iconify="chevron-right"></span>`;

    dropdown.hidden = true;

    const phoneElement = document.getElementById("phone");
    if (phoneElement) {
      phoneElement.style.transform = `scale(${value})`;
      phoneElement.style.transformOrigin = "bottom right";
    }

    const newIcon = document.querySelector("#current-screen-size [data-iconify]");
    if (newIcon) newIcon.innerHTML = window.iconifySvg("chevron-right", "iconify-svg");
  } else if (!event.target.closest(".display-size-wrapper")) {
    if (dropdown) dropdown.hidden = true;
  }

  if (event.target.id === "toggle-do-not-disturb") {
    const isDND = event.target.checked;
    if (typeof setDoNotDisturb === "function") {
      setDoNotDisturb(isDND, { persist: true, syncAudio: false });
    } else {
      notificationSettings.doNotDisturb = isDND;
      if (window.PhoneData?.imei) {
        if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
        if (!window.PhoneData.hardware.settings.notifications)
          window.PhoneData.hardware.settings.notifications = {};
        window.PhoneData.hardware.settings.notifications.doNotDisturb = isDND;
        persistHardware();
      }
      renderAppNotificationList();
    }
    return;
  }

  if (event.target.id === "toggle-lock-preview") {
    const isLockPreview = event.target.checked;
    notificationSettings.lockPreview = isLockPreview;

    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      if (!window.PhoneData.hardware.settings.notifications)
        window.PhoneData.hardware.settings.notifications = {};
      window.PhoneData.hardware.settings.notifications.lockPreview = isLockPreview;
      persistHardware();
    }
    return;
  }

  // Toggle individual de una app
  if (event.target.classList.contains("app-notif-toggle")) {
    if (notificationSettings.doNotDisturb) {
      event.preventDefault();
      return;
    }

    if (!notificationSettings.appSettings) {
      notificationSettings.appSettings = {};
    }

    const appId = event.target.dataset.appId;
    const isActive = event.target.checked;

    notificationSettings.appSettings[appId] = isActive;

    // Guardar en DB
    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      if (!window.PhoneData.hardware.settings.notifications)
        window.PhoneData.hardware.settings.notifications = {};
      window.PhoneData.hardware.settings.notifications.appSettings =
        notificationSettings.appSettings;

      persistHardware();
    }

    // Actualizar contador sobre el total real de aplicaciones (no solo claves en appSettings)
    const counter = document.getElementById("app-notif-counter");
    if (counter) {
      const allAppsList =
        typeof allApps === "function"
          ? allApps().filter((app) => app.id !== "settings" && app.id !== "store")
          : [];
      const total =
        allAppsList.length || document.querySelectorAll(".app-notif-toggle").length;
      let active = 0;
      if (allAppsList.length > 0) {
        allAppsList.forEach((app) => {
          if (notificationSettings.appSettings[app.id] !== false) active++;
        });
      } else {
        document.querySelectorAll(".app-notif-toggle").forEach((inp) => {
          if (inp.checked) active++;
        });
      }
      counter.textContent = `${active}/${total}`;
    }

    return;
  }

  if (event.target.id === "toggle-silence") {
    const isSilent = event.target.checked;
    if (typeof applySoundProfile === "function") {
      if (isSilent) {
        const vibOn = window.PhoneData?.hardware?.settings?.vibrate !== false;
        applySoundProfile(vibOn ? "vibrate" : "silent");
      } else {
        applySoundProfile(notificationSettings.doNotDisturb ? "dnd" : "sound");
      }
    }
    return;
  }

  if (event.target.id === "toggle-vibrate-calls") {
    const isVib = event.target.checked;
    if (!window.PhoneData) window.PhoneData = { hardware: { settings: {} } };
    if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
    if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
    window.PhoneData.hardware.settings.vibrate = isVib;

    if (
      typeof getCurrentSoundProfile === "function" &&
      typeof syncSoundProfileUI === "function"
    ) {
      const nextProfile = getCurrentSoundProfile();
      window.PhoneData.hardware.settings.soundProfile = nextProfile;
      syncSoundProfileUI(nextProfile);
    }
    if (window.PhoneData.imei) persistHardware();
    return;
  }

  // ==========================================
  // LÓGICA DE BRILLO (Unificada)
  // ==========================================
  const customLockedOption = event.target.closest(".custom-sound-option.is-locked");
  if (customLockedOption) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  const customTrigger = event.target.closest(".custom-sound-trigger");
  if (customTrigger) {
    const parentSelect = customTrigger.closest(".custom-sound-select");
    const menu = parentSelect?.querySelector(".custom-sound-menu");
    const willOpen = menu ? menu.hidden : false;

    document.querySelectorAll(".custom-sound-menu").forEach((m) => {
      m.hidden = true;
    });
    document.querySelectorAll(".custom-sound-trigger").forEach((t) => {
      t.setAttribute("aria-expanded", "false");
      t.classList.remove("is-open");
    });

    if (menu && willOpen) {
      menu.hidden = false;
      customTrigger.setAttribute("aria-expanded", "true");
      customTrigger.classList.add("is-open");
    }
    return;
  }

  if (!event.target.closest(".custom-sound-select")) {
    document.querySelectorAll(".custom-sound-menu").forEach((m) => {
      m.hidden = true;
    });
    document.querySelectorAll(".custom-sound-trigger").forEach((t) => {
      t.setAttribute("aria-expanded", "false");
      t.classList.remove("is-open");
    });
  }

  const profileBtn = event.target.closest("[data-sound-profile]");
  if (profileBtn) {
    const profile = profileBtn.dataset.soundProfile;
    if (typeof applySoundProfile === "function") {
      applySoundProfile(profile);
    }
    return;
  }

  if (event.target.closest("#btn-reset-volumes")) {
    savedPrevAudioLevels = { multimedia: 100, llamadas: 100, notificaciones: 100 };
    if (typeof applySoundProfile === "function") {
      applySoundProfile("sound");
    } else {
      applyAudioSettings(100, 100, 100);
    }
    applyAudioSettings(100, 100, 100);
    if (window.PhoneData?.hardware?.settings) {
      window.PhoneData.hardware.settings.audio = {
        multimedia: 100,
        llamadas: 100,
        notificaciones: 100,
      };
      window.PhoneData.hardware.settings.vibrate = true;
      const vibCb = document.getElementById("toggle-vibrate-calls");
      if (vibCb) vibCb.checked = true;
      if (window.PhoneData.imei) persistHardware();
    }
    return;
  }

  const bulkBtn = event.target.closest("[data-notif-bulk]");
  if (bulkBtn) {
    if (notificationSettings.doNotDisturb) return;
    const enableAll = bulkBtn.dataset.notifBulk === "all";
    if (!notificationSettings.appSettings) notificationSettings.appSettings = {};
    allApps()
      .filter((app) => app.id !== "settings" && app.id !== "store")
      .forEach((app) => {
        notificationSettings.appSettings[app.id] = enableAll;
      });

    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      if (!window.PhoneData.hardware.settings.notifications)
        window.PhoneData.hardware.settings.notifications = {};
      window.PhoneData.hardware.settings.notifications.appSettings =
        notificationSettings.appSettings;

      persistHardware();
    }
    renderAppNotificationList();
    return;
  }

  const brightnessPresetBtn = event.target.closest("[data-brightness-preset]");
  if (brightnessPresetBtn) {
    const val = parseInt(brightnessPresetBtn.dataset.brightnessPreset, 10);
    applyBrightness(val);

    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      window.PhoneData.hardware.settings.brightness = val;

      persistHardware();
    }
    return;
  }

  const brightnessSlider = event.target.closest("#brightness-slider");
  if (brightnessSlider) {
    const val = parseInt(brightnessSlider.value, 10);
    applyBrightness(val);

    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      window.PhoneData.hardware.settings.brightness = val;

      persistHardware();
    }
    return;
  }

  // ==========================================
  // LÓGICA DE SONIDOS (Ajustes)
  // ==========================================
  const soundRange = event.target.closest(".sound-range");
  if (soundRange) {
    const multi = parseInt(document.getElementById("range-multimedia").value, 10);
    const llam = parseInt(document.getElementById("range-llamadas").value, 10);
    const notif = parseInt(document.getElementById("range-notificaciones").value, 10);

    applyAudioSettings(multi, llam, notif);
    if (typeof syncAudioLevelsWithProfile === "function") {
      syncAudioLevelsWithProfile(multi, llam, notif);
    }
    scheduleAudioSave();
    return;
  }

  // ==========================================
  // BOTONES DE TAMAÑO (Pantalla y Texto)
  // ==========================================
  const buttonGroup = event.target.closest(
    ".display-button-group, .display-scale-group, .display-text-group",
  );
  if (buttonGroup) {
    const clickedBtn = event.target.closest(".display-option-btn");
    if (!clickedBtn) return;

    buttonGroup.querySelectorAll(".display-option-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    clickedBtn.classList.add("active");
    const groupId = buttonGroup.id;
    const value = clickedBtn.dataset.value;

    localStorage.setItem(`dpPhone.display.${groupId}`, value);

    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};

      // Guardar Tamaños de Pantalla
      if (groupId === "mobile-size-group" || groupId === "expanded-size-group") {
        if (groupId === "mobile-size-group") {
          window.PhoneData.hardware.settings.mobileScreenSize = value;
        } else {
          window.PhoneData.hardware.settings.expandedScreenSize = value;
        }
      }

      // Guardar Tamaño de Texto
      if (groupId === "text-size-group") {
        window.PhoneData.hardware.settings.textSize = value;
        applyTextSize(value);
      }

      persistHardware();
    }
    return;
  }

  if (event.target.id === "toggle-fingerprint" || event.target.id === "toggle-faceid") {
    const hw = phoneHw();
    if (hw.has_pin !== true || hw.is_owner !== true) {
      event.target.checked = false;
      showNotification({
        appName: "Seguridad",
        icon: "alert-triangle",
        title: "No disponible",
        message:
          "Solo el dueño del móvil puede usar huella o Face ID, y el móvil necesita un PIN.",
      });
      return;
    }
    const key = event.target.id === "toggle-fingerprint" ? "fingerprint" : "faceid";
    hw[key] = event.target.checked;
    nui("saveBiometrics", {
      fingerprint: hw.fingerprint === true,
      faceid: hw.faceid === true,
    }).catch(() => {});
    return;
  }

  // --- PRIVACIDAD: GUARDAR EN BASE DE DATOS ---
  if (
    event.target.id === "toggle-number-visible" ||
    event.target.id === "toggle-read-receipts" ||
    event.target.id === "toggle-privacy-mode"
  ) {
    const isChecked = event.target.checked;
    // Convierte "toggle-number-visible" en "numbervisible"
    const settingKey = event.target.id.replace("toggle-", "").replace(/-/g, "");

    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      if (!window.PhoneData.hardware.settings.phoneSettings)
        window.PhoneData.hardware.settings.phoneSettings = {};

      window.PhoneData.hardware.settings.phoneSettings[settingKey] = isChecked;

      persistHardware();
    }
    return;
  }

  if (event.target.closest("#toggle-pin-visibility")) {
    const box = document.querySelector(".pin-blur-box");
    const text = box.querySelector(".pin-hidden-text");
    if (text.textContent === "••••") {
      text.textContent = "…";
      nui("getPin")
        .then((pin) => {
          text.textContent = typeof pin === "string" && pin ? pin : devMode ? "1234" : "----";
        })
        .catch(() => {
          text.textContent = "----";
        });
    } else {
      text.textContent = "••••";
    }
    return;
  }

  if (event.target.id === "toggle-caller-id") {
    phoneSettings.callerId = event.target.checked;
    savePhoneSettings();
    return;
  }
});

let wpStudioOpen = false;
let wpTargetMode = "both"; // "lock" | "home" | "both"
let wpSourceTab = "system"; // "system" | "gallery" | "url"
let wpSearchQuery = "";
let wpPendingCandidate = null; // { type: "default", index } | { type: "custom", url }
let wpGalleryPhotosCache = [];
let wpGalleryLoadedOnce = false;

function getHomeWallpaperData() {
  if (activeCustomUrl) return { type: "custom", url: activeCustomUrl };
  return { type: "default", index: Number(activeWallpaperIndex) >= 0 ? Number(activeWallpaperIndex) : 0 };
}

function getLockWallpaperData() {
  const cfg =
    typeof window.getLockScreenSettings === "function"
      ? window.getLockScreenSettings()
      : { wallpaper: { type: "default", index: 0 } };
  if (cfg?.wallpaper?.type === "custom" && cfg.wallpaper.url) {
    return { type: "custom", url: cfg.wallpaper.url };
  }
  return { type: "default", index: Number(cfg?.wallpaper?.index ?? 0) };
}

function wallpaperDataToCssUrl(wp) {
  if (!wp) return 'url("images/backgrounds/bg_0.webp")';
  if (wp.type === "custom" && wp.url) return `url("${wp.url}")`;
  return `url("images/backgrounds/bg_${Number(wp.index) || 0}.webp")`;
}

function isSameWallpaperData(a, b) {
  if (!a || !b) return false;
  if (a.type === "custom" && b.type === "custom") return a.url === b.url;
  if (a.type !== "custom" && b.type !== "custom") return Number(a.index || 0) === Number(b.index || 0);
  return false;
}

function describeWallpaperLabel(wp) {
  if (!wp) return "Fondo 0";
  if (wp.type === "custom") {
    const idx = customUrls.indexOf(wp.url);
    return idx >= 0 ? `Personalizado #${idx + 1}` : "Imagen personalizada";
  }
  return `Fondo ${Number(wp.index) || 0}`;
}

function buildRealLockPreviewHtml(hh, mm, dateStr) {
  const cfg =
    typeof window.getLockScreenSettings === "function"
      ? window.getLockScreenSettings()
      : { left: "flashlight", right: "camera" };
  const catalog = Array.isArray(window.DP_LOCK_SHORTCUTS_CATALOG) ? window.DP_LOCK_SHORTCUTS_CATALOG : [];
  const leftItem = catalog.find((c) => c.id === cfg.left) || { icon: "sun" };
  const rightItem = catalog.find((c) => c.id === cfg.right) || { icon: "camera" };
  const ico = (name) => (typeof window.iconifySvg === "function" ? window.iconifySvg(name) : "");

  return `
    <div class="wp-rl-topbar">
      <span>IFRUIT OS · BLOQUEADO</span>
      <span class="wp-rl-top-icons">${ico("lock")}${ico("signal")}${ico("akar-icons:battery-full")}</span>
    </div>
    <div class="wp-rl-center">
      <strong class="wp-rl-clock">${hh}:${mm}</strong>
      <span class="wp-rl-date">${dateStr}</span>
      <span class="wp-rl-empty-pill">Sin notificaciones pendientes</span>
    </div>
    <div class="wp-rl-bottom">
      <span class="wp-rl-sc">${cfg.left && cfg.left !== "none" ? ico(leftItem.icon) : ""}</span>
      <span class="wp-rl-homebar"></span>
      <span class="wp-rl-sc">${cfg.right && cfg.right !== "none" ? ico(rightItem.icon) : ""}</span>
    </div>
  `;
}

function buildRealHomePreviewHtml(hh, mm, shortDate) {
  const appsList =
    typeof desktopApps === "function"
      ? desktopApps()
      : Array.isArray(window.DESKTOP_APPS)
        ? window.DESKTOP_APPS
        : [];
  const ico = (name) => (typeof window.iconifySvg === "function" ? window.iconifySvg(name) : "");

  const appTiles = appsList
    .map((app) => {
      const safeName = String(app.name || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return `
        <div class="wp-rh-app">
          <span class="wp-rh-ico">${ico(app.icon)}</span>
          <span class="wp-rh-name">${safeName}</span>
        </div>`;
    })
    .join("");

  return `
    <div class="wp-rh-statusbar">
      <span>${hh}:${mm} · ${shortDate}</span>
      <span class="wp-rh-sb-right">
        <span class="wp-rh-os">IFRUIT OS</span>
        ${ico("signal")}${ico("akar-icons:battery-full")}
      </span>
    </div>
    <div class="wp-rh-grid">${appTiles}</div>
    <div class="wp-rh-footer">
      <span class="wp-rl-homebar"></span>
    </div>
  `;
}

function updateWallpaperPreviewsUI() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const days = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
  const shortDays = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const months = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  const shortMonths = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const dateStr = `${days[now.getDay()]} ${now.getDate()} · ${months[now.getMonth()]}`;
  const shortDate = `${shortDays[now.getDay()]}, ${now.getDate()} ${shortMonths[now.getMonth()]}`;

  const lockHtml = buildRealLockPreviewHtml(hh, mm, dateStr);
  const homeHtml = buildRealHomePreviewHtml(hh, mm, shortDate);

  ["wp-preview-lock-ui", "wp-studio-lock-ui"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = lockHtml;
  });
  ["wp-preview-home-ui", "wp-studio-home-ui"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = homeHtml;
  });

  const currentHome = getHomeWallpaperData();
  const currentLock = getLockWallpaperData();

  const ovLock = document.getElementById("wp-preview-lock-bg");
  const ovHome = document.getElementById("wp-preview-home-bg");
  if (ovLock) ovLock.style.backgroundImage = wallpaperDataToCssUrl(currentLock);
  if (ovHome) ovHome.style.backgroundImage = wallpaperDataToCssUrl(currentHome);

  const lockLbl = document.getElementById("wp-preview-lock-label");
  const homeLbl = document.getElementById("wp-preview-home-label");
  if (lockLbl) lockLbl.textContent = describeWallpaperLabel(currentLock);
  if (homeLbl) homeLbl.textContent = describeWallpaperLabel(currentHome);

  const previewLock =
    wpPendingCandidate && (wpTargetMode === "lock" || wpTargetMode === "both")
      ? wpPendingCandidate
      : currentLock;
  const previewHome =
    wpPendingCandidate && (wpTargetMode === "home" || wpTargetMode === "both")
      ? wpPendingCandidate
      : currentHome;

  const stLock = document.getElementById("wp-studio-lock-bg");
  const stHome = document.getElementById("wp-studio-home-bg");
  if (stLock) stLock.style.backgroundImage = wallpaperDataToCssUrl(previewLock);
  if (stHome) stHome.style.backgroundImage = wallpaperDataToCssUrl(previewHome);

  document.querySelectorAll("[data-wp-target-pick]").forEach((card) => {
    const side = card.dataset.wpTargetPick;
    const targeted = wpTargetMode === "both" || wpTargetMode === side;
    card.classList.toggle("is-targeted", targeted);
    card.classList.toggle("is-dimmed", !targeted);
  });

  document.querySelectorAll("[data-wp-target]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.wpTarget === wpTargetMode);
  });

  const applyBtn = document.getElementById("btn-apply-wallpaper-studio");
  if (applyBtn) {
    applyBtn.disabled = !wpPendingCandidate;
    const targetLabel =
      wpTargetMode === "lock"
        ? "Aplicar en bloqueo"
        : wpTargetMode === "home"
          ? "Aplicar en principal"
          : "Aplicar en ambas";
    applyBtn.textContent = targetLabel;
  }
}

function setWallpaperStudioVisible(open, preferredTarget) {
  wpStudioOpen = Boolean(open);
  if (preferredTarget) wpTargetMode = preferredTarget;
  if (!wpStudioOpen) {
    wpPendingCandidate = null;
  } else {
    loadWallpaperGalleryPhotos(false);
  }
  const ov = document.getElementById("wp-overview-stage");
  const st = document.getElementById("wp-studio-stage");
  if (ov) ov.hidden = wpStudioOpen;
  if (st) st.hidden = !wpStudioOpen;
  syncWallpaperSourceTabsUI();
  updateWallpaperPreviewsUI();
  if (wpStudioOpen) renderWallpaperGrid();
}

function syncWallpaperSourceTabsUI() {
  document.querySelectorAll("[data-wp-source]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.wpSource === wpSourceTab);
  });
  const pSys = document.getElementById("wp-panel-system");
  const pGal = document.getElementById("wp-panel-gallery");
  const pUrl = document.getElementById("wp-panel-url");
  if (pSys) pSys.hidden = wpSourceTab !== "system";
  if (pGal) pGal.hidden = wpSourceTab !== "gallery";
  if (pUrl) pUrl.hidden = wpSourceTab !== "url";
}

function extractPhotoUrl(p) {
  return String(p?.image_url || p?.url || p?.image || p?.src || "").trim();
}

function isPhotoVideoItem(p, url) {
  return Boolean(
    p?.isVideo ||
      p?.type === "video" ||
      /\.(webm|mp4|mov|mkv)(\?|$)/i.test(url) ||
      /^data:video\//i.test(url),
  );
}

async function loadWallpaperGalleryPhotos(forceRefresh = false) {
  let raw = [];
  if (!forceRefresh && typeof cameraPhotos !== "undefined" && Array.isArray(cameraPhotos) && cameraPhotos.length) {
    raw = cameraPhotos;
  } else if (!forceRefresh && Array.isArray(window.DPPhoneGalleryDbCache) && window.DPPhoneGalleryDbCache.length) {
    raw = window.DPPhoneGalleryDbCache;
  }

  if (!raw.length || forceRefresh || !wpGalleryLoadedOnce) {
    if (typeof nui === "function") {
      try {
        const res = await nui("getGalleryPhotos", { imei: window.PhoneData?.imei });
        if (Array.isArray(res)) {
          raw = res;
          window.DPPhoneGalleryDbCache = res;
        } else if (Array.isArray(res?.photos)) {
          raw = res.photos;
          window.DPPhoneGalleryDbCache = res.photos;
        }
      } catch {}
    }
    wpGalleryLoadedOnce = true;
  }

  wpGalleryPhotosCache = raw.filter((p) => {
    const u = extractPhotoUrl(p);
    return Boolean(u) && !isPhotoVideoItem(p, u);
  });

  const countEl = document.getElementById("wp-gallery-count");
  if (countEl) countEl.textContent = String(wpGalleryPhotosCache.length);

  if (wpStudioOpen && wpSourceTab === "gallery") {
    renderWallpaperGalleryGrid();
  }
}

function buildRoleBadgesHtml(wpObj, currentHome, currentLock) {
  const isHome = isSameWallpaperData(currentHome, wpObj);
  const isLock = isSameWallpaperData(currentLock, wpObj);
  if (isHome && isLock) return '<div class="wp-role-badges"><span class="wp-role-pill">AMBAS</span></div>';
  if (!isHome && !isLock) return "";
  return `<div class="wp-role-badges">${isLock ? '<span class="wp-role-pill">BLOQUEO</span>' : ""}${isHome ? '<span class="wp-role-pill">INICIO</span>' : ""}</div>`;
}

function renderWallpaperGalleryGrid() {
  const grid = document.getElementById("wp-gallery-grid");
  if (!grid) return;

  const currentHome = getHomeWallpaperData();
  const currentLock = getLockWallpaperData();
  const q = wpSearchQuery.trim().toLowerCase();

  const filtered = wpGalleryPhotosCache.filter((p, idx) => {
    const label = String(p.title || p.created_at || p.date || `Foto #${idx + 1}`).toLowerCase();
    const u = extractPhotoUrl(p).toLowerCase();
    return !q || label.includes(q) || u.includes(q);
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="wp-gallery-empty">${
      wpGalleryPhotosCache.length
        ? "Ninguna foto de tu galería coincide con esa búsqueda."
        : "No se encontraron fotos en tu Galería. Haz una foto con la cámara primero."
    }</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((p, idx) => {
      const url = extractPhotoUrl(p);
      const safeUrl = url.replace(/"/g, "&quot;");
      const rawLabel = p.title || (p.created_at ? String(p.created_at).slice(0, 10) : `Foto #${idx + 1}`);
      const label = String(rawLabel).replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const wpObj = { type: "custom", url };
      const isHome = isSameWallpaperData(currentHome, wpObj);
      const isLock = isSameWallpaperData(currentLock, wpObj);
      const isSelected = wpPendingCandidate && isSameWallpaperData(wpPendingCandidate, wpObj);

      return `
        <div class="wallpaper-item ${isHome || isLock ? "active" : ""} ${isSelected ? "selected" : ""}" data-wp-type="custom" data-wp-url="${safeUrl}">
          <img src="${safeUrl}" alt="${label}" draggable="false" />
          ${buildRoleBadgesHtml(wpObj, currentHome, currentLock)}
          <span class="wallpaper-label">${label}</span>
          ${isSelected ? '<span class="wallpaper-check">✓</span>' : ""}
        </div>`;
    })
    .join("");
}

function renderWallpaperUrlGrid() {
  const grid = document.getElementById("wp-url-grid");
  if (!grid) return;

  const currentHome = getHomeWallpaperData();
  const currentLock = getLockWallpaperData();
  const q = wpSearchQuery.trim().toLowerCase();

  const mergedCustoms = [...customUrls];
  if (currentLock.type === "custom" && currentLock.url && !mergedCustoms.includes(currentLock.url)) {
    mergedCustoms.unshift(currentLock.url);
  }
  if (currentHome.type === "custom" && currentHome.url && !mergedCustoms.includes(currentHome.url)) {
    mergedCustoms.unshift(currentHome.url);
  }

  const filtered = mergedCustoms.filter((url, idx) => {
    const label = `Enlace #${idx + 1}`.toLowerCase();
    return !q || label.includes(q) || url.toLowerCase().includes(q);
  });

  if (!filtered.length) {
    grid.innerHTML = '<div class="wp-gallery-empty">Aún no has guardado ningún enlace personalizado.</div>';
    return;
  }

  grid.innerHTML = filtered
    .map((url, idx) => {
      const label = `Enlace #${idx + 1}`;
      const wpObj = { type: "custom", url };
      const isHome = isSameWallpaperData(currentHome, wpObj);
      const isLock = isSameWallpaperData(currentLock, wpObj);
      const isSelected = wpPendingCandidate && isSameWallpaperData(wpPendingCandidate, wpObj);
      const safeUrl = url.replace(/"/g, "&quot;");

      return `
        <div class="wallpaper-item ${isHome || isLock ? "active" : ""} ${isSelected ? "selected" : ""}" data-wp-type="custom" data-wp-url="${safeUrl}">
          <img src="${safeUrl}" alt="${label}" draggable="false" onerror="this.src='images/backgrounds/bg_0.webp'" />
          ${buildRoleBadgesHtml(wpObj, currentHome, currentLock)}
          <span class="wallpaper-label">${label}</span>
          ${isSelected ? '<span class="wallpaper-check">✓</span>' : ""}
        </div>`;
    })
    .join("");
}

function applyWallpaperSelection(wpData, targetMode) {
  if (!wpData) return;
  const applyHome = targetMode === "home" || targetMode === "both";
  const applyLock = targetMode === "lock" || targetMode === "both";

  if (applyHome) {
    const desktopScreen = document.getElementById("desktop-screen");
    if (wpData.type === "custom") {
      if (desktopScreen) desktopScreen.style.backgroundImage = `url("${wpData.url}")`;
      activeCustomUrl = wpData.url;
      activeWallpaperIndex = -1;
      selectedWallpaperIndex = -1;
    } else {
      const idx = Number(wpData.index) || 0;
      if (desktopScreen) desktopScreen.style.backgroundImage = `url("images/backgrounds/bg_${idx}.webp")`;
      activeCustomUrl = null;
      activeWallpaperIndex = idx;
      selectedWallpaperIndex = idx;
    }
    try {
      localStorage.setItem("dpPhone.activeWallpaper", JSON.stringify(wpData));
    } catch {}
    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
      window.PhoneData.hardware.settings.wallpaper = wpData;
      persistHardware();
    }
  }

  if (applyLock) {
    saveLockScreenSetting({ lockWallpaper: wpData });
  }

  wpPendingCandidate = null;
  setWallpaperStudioVisible(false);
  renderWallpaperGrid();

  const destTxt =
    targetMode === "lock"
      ? "la pantalla de bloqueo"
      : targetMode === "home"
        ? "la pantalla principal"
        : "ambas pantallas";
  showNotification({
    appName: "Ajustes",
    icon: "photo",
    title: "Fondo actualizado",
    message: `Se aplicó correctamente en ${destTxt}.`,
  });
}

function renderWallpaperGrid() {
  updateWallpaperPreviewsUI();
  const grid = document.getElementById("wallpaper-grid");
  if (grid) {
    const currentHome = getHomeWallpaperData();
    const currentLock = getLockWallpaperData();
    const q = wpSearchQuery.trim().toLowerCase();

    let html = "";
    for (let i = 0; i < TOTAL_WALLPAPERS; i++) {
      const label = `Fondo ${i}`;
      if (q && !label.toLowerCase().includes(q) && !String(i).includes(q)) continue;
      const wpObj = { type: "default", index: i };
      const isHome = isSameWallpaperData(currentHome, wpObj);
      const isLock = isSameWallpaperData(currentLock, wpObj);
      const isSelected = wpPendingCandidate && isSameWallpaperData(wpPendingCandidate, wpObj);

      html += `
        <div class="wallpaper-item ${isHome || isLock ? "active" : ""} ${isSelected ? "selected" : ""}" data-wp-type="default" data-wp-index="${i}">
          <img src="images/backgrounds/bg_${i}.webp" alt="${label}" draggable="false" />
          ${buildRoleBadgesHtml(wpObj, currentHome, currentLock)}
          <span class="wallpaper-label">${label}</span>
          ${isSelected ? '<span class="wallpaper-check">✓</span>' : ""}
        </div>`;
    }
    grid.innerHTML = html || '<div class="wp-gallery-empty">No se encontraron fondos del sistema con ese filtro.</div>';
  }
  renderWallpaperGalleryGrid();
  renderWallpaperUrlGrid();
  renderLockScreenConfigPanel();
}

function saveLockScreenSetting(patch) {
  if (window.PhoneData && window.PhoneData.imei) {
    if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
    if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
    Object.assign(window.PhoneData.hardware.settings, patch);
    if (typeof persistHardware === "function") persistHardware();
  }
  try {
    if (patch.lockShortcutLeft) localStorage.setItem("dpPhone.lockShortcutLeft", patch.lockShortcutLeft);
    if (patch.lockShortcutRight) localStorage.setItem("dpPhone.lockShortcutRight", patch.lockShortcutRight);
    if (patch.lockWallpaper) localStorage.setItem("dpPhone.lockWallpaper", JSON.stringify(patch.lockWallpaper));
  } catch {}
  if (typeof window.applyLockScreenWallpaper === "function") window.applyLockScreenWallpaper();
  if (typeof window.renderLockScreenCover === "function") window.renderLockScreenCover();
}

function renderLockScreenConfigPanel() {
  const leftList = document.getElementById("lock-shortcut-left-list");
  const rightList = document.getElementById("lock-shortcut-right-list");
  if (!leftList && !rightList) return;

  const cfg =
    typeof window.getLockScreenSettings === "function"
      ? window.getLockScreenSettings()
      : { left: "flashlight", right: "camera", wallpaper: { type: "default", index: 0 } };

  const catalog = Array.isArray(window.DP_LOCK_SHORTCUTS_CATALOG) ? window.DP_LOCK_SHORTCUTS_CATALOG : [];
  const renderSideList = (el, side, currentId) => {
    if (!el) return;
    el.innerHTML = catalog
      .map(
        (item) => `
          <button type="button" class="lock-shortcut-opt ${currentId === item.id ? "active" : ""}" data-lock-cfg-side="${side}" data-lock-cfg-id="${item.id}">
            <span class="ui-icon" data-iconify="${item.icon}"></span>
            <span class="lock-shortcut-opt-label">${item.label}</span>
            ${currentId === item.id ? '<span class="lock-shortcut-opt-check">✓</span>' : ""}
          </button>`,
      )
      .join("");
    if (typeof window.renderIconifyIcons === "function") window.renderIconifyIcons(el);
  };

  renderSideList(leftList, "left", cfg.left);
  renderSideList(rightList, "right", cfg.right);
}

function renderCaseGrid() {
  const grid = document.getElementById("case-grid");
  if (!grid) return;

  const savedCase = window.PhoneData?.hardware?.settings?.phoneCase || "none";

  grid.innerHTML = PHONE_CASES.map((c) => {
    const isActive = savedCase === c.id;

    // Añadimos la clase 'epic' para el CSS de la previsualización
    const epicClass = c.epic ? "epic" : "";

    return `
        <div class="case-item ${isActive ? "active" : ""} ${epicClass}" data-case-id="${c.id}">
            <div class="case-preview" style="--case-preview-color: ${c.color};" data-type="${c.type}">
                <div class="case-preview-inner ${c.type}"></div>
                <span class="case-preview-bar" aria-hidden="true"></span>
            </div>
            <span class="case-label">${c.name}</span>
            ${isActive ? '<span class="case-check">✓</span>' : ""}
        </div>
      `;
  }).join("");

  // Añadir listeners de clic
  grid.querySelectorAll(".case-item").forEach((item) => {
    item.addEventListener("click", () => {
      applyPhoneCase(item.dataset.caseId);
    });
  });
}

function applyPhoneCase(caseId) {
  const selectedCase = PHONE_CASES.find((c) => c.id === caseId);
  if (!selectedCase) return;

  if (window.PhoneData && window.PhoneData.imei) {
    if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
    if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};

    window.PhoneData.hardware.settings.phoneCase = caseId;

    persistHardware();

    // Avisar a LUA para que cambie el modelo físico de la mano
    nui("updatePhoneProp", { caseId: caseId });
  }

  const phoneElement = document.getElementById("phone");
  if (phoneElement) {
    // Quitamos todas las clases anteriores
    phoneElement.className = phoneElement.className.replace(/\bcase-\S+/g, "").trim();
    phoneElement.classList.add(`case-${caseId}`);
  }

  renderCaseGrid();
}

settingsContentPanel.addEventListener("input", (event) => {
  if (event.target.id === "wp-search-input") {
    wpSearchQuery = event.target.value || "";
    renderWallpaperGrid();
  }
});

settingsContentPanel.addEventListener("click", (event) => {
  // Abrir estudio desde el botón principal o tocando cualquiera de las 2 previews activas
  if (event.target.closest("#btn-open-wallpaper-studio")) {
    setWallpaperStudioVisible(true, "both");
    return;
  }
  const quickCard = event.target.closest("[data-wp-quick-target]");
  if (quickCard) {
    setWallpaperStudioVisible(true, quickCard.dataset.wpQuickTarget || "both");
    return;
  }
  if (event.target.closest("#btn-close-wallpaper-studio")) {
    setWallpaperStudioVisible(false);
    return;
  }

  // Selector de destino: Pantalla de bloqueo / Pantalla principal / Ambas pantallas
  const segBtn = event.target.closest("[data-wp-target]");
  if (segBtn) {
    wpTargetMode = segBtn.dataset.wpTarget || "both";
    updateWallpaperPreviewsUI();
    return;
  }
  const pickCard = event.target.closest("[data-wp-target-pick]");
  if (pickCard) {
    wpTargetMode = pickCard.dataset.wpTargetPick || "both";
    updateWallpaperPreviewsUI();
    return;
  }

  // Hacer foto con Cámara para usarla como fondo de pantalla / bloqueo
  if (event.target.closest("#btn-wallpaper-camera")) {
    window.DPPhoneOpenCameraForCallback?.(
      (res) => {
        if (!res?.url) return;
        wpPendingCandidate = { type: "custom", url: res.url };
        wpSourceTab = "gallery";
        syncWallpaperSourceTabsUI();
        loadWallpaperGalleryPhotos(true);
        renderWallpaperGrid();
        showNotification({
          appName: "Ajustes",
          icon: "camera",
          title: "Foto lista",
          message: "Vista previa actualizada. Pulsa Aplicar fondo para confirmar.",
        });
      },
      { mode: "photo" },
    );
    return;
  }

  // Cambiar entre las 3 pestañas de origen: Fondos del sistema / Mi Galería / Desde enlace URL
  const srcTab = event.target.closest("[data-wp-source]");
  if (srcTab) {
    wpSourceTab = srcTab.dataset.wpSource || "system";
    syncWallpaperSourceTabsUI();
    if (wpSourceTab === "gallery") {
      loadWallpaperGalleryPhotos(true);
    }
    renderWallpaperGrid();
    return;
  }

  // Seleccionar un fondo de cualquiera de los 3 grids (Sistema, Mi Galería, Enlaces URL)
  const wpItem = event.target.closest("#wallpaper-grid .wallpaper-item, #wp-gallery-grid .wallpaper-item, #wp-url-grid .wallpaper-item");
  if (wpItem) {
    if (wpItem.dataset.wpType === "custom" && wpItem.dataset.wpUrl) {
      wpPendingCandidate = { type: "custom", url: wpItem.dataset.wpUrl };
    } else {
      wpPendingCandidate = { type: "default", index: Number(wpItem.dataset.wpIndex) || 0 };
    }
    renderWallpaperGrid();
    return;
  }

  // Aplicar fondo seleccionado al destino elegido (bloqueo / principal / ambas)
  if (event.target.closest("#btn-apply-wallpaper-studio")) {
    if (!wpPendingCandidate) return;
    applyWallpaperSelection(wpPendingCandidate, wpTargetMode);
    return;
  }

  // Añadir fondo desde enlace URL (se aplica/preselecciona para el destino elegido)
  if (event.target.closest("#btn-apply-custom-wallpaper")) {
    const input = document.getElementById("custom-wallpaper-url");
    if (!input) return;
    const url = input.value.trim();
    if (!url) {
      showNotification({
        appName: "Ajustes",
        icon: "alert-triangle",
        title: "URL inválida",
        message: "Por favor, introduce una URL de imagen válida.",
      });
      return;
    }

    customUrls = customUrls.filter((u) => u !== url);
    customUrls.unshift(url);
    if (customUrls.length > 8) customUrls.pop();
    saveCustomUrls();

    wpPendingCandidate = { type: "custom", url };
    input.value = "";
    renderWallpaperGrid();
    showNotification({
      appName: "Ajustes",
      icon: "link",
      title: "Enlace cargado",
      message: "Vista previa actualizada. Pulsa Aplicar para confirmar.",
    });
    return;
  }

  // Atajos de pantalla de bloqueo (izquierdo / derecho)
  const scOpt = event.target.closest("[data-lock-cfg-side]");
  if (scOpt) {
    const side = scOpt.dataset.lockCfgSide;
    const id = scOpt.dataset.lockCfgId;
    if (side === "left") saveLockScreenSetting({ lockShortcutLeft: id });
    else saveLockScreenSetting({ lockShortcutRight: id });
    renderLockScreenConfigPanel();
    updateWallpaperPreviewsUI();
    return;
  }
});

const originalSetActiveSettingsTab = setActiveSettingsTab;
setActiveSettingsTab = function (tabId) {
  originalSetActiveSettingsTab(tabId);
  if (tabId === "security") setTimeout(syncSecurityToggles, 10);
  if (tabId === "pet" && typeof window.syncPetSettingsTab === "function") {
    setTimeout(window.syncPetSettingsTab, 10);
  }
  if (tabId === "wallpaper") {
    wpStudioOpen = false;
    wpPendingCandidate = null;
    wpSearchQuery = "";
    setTimeout(() => {
      setWallpaperStudioVisible(false);
      renderWallpaperGrid();
      renderCaseGrid();
    }, 10);
  }
};

// Registro de la app en el escritorio (lo lee launchApp en script.js)
(window.DP_APP_HANDLERS ||= {}).settings = openSettings;

// --- FUNCION PARA BRILLO ---
function applyBrightness(val) {
  const settingsSlider = document.getElementById("brightness-slider");
  if (settingsSlider) {
    settingsSlider.value = val;
    settingsSlider.style.setProperty("--brightness-fill", `${val}%`);
    if (settingsSlider.parentElement) {
      settingsSlider.parentElement.style.setProperty("--brightness-fill", `${val}%`);
    }
    const badge = document.getElementById("brightness-percent-badge");
    if (badge) badge.textContent = `${val}%`;
    const lowIcon = document.querySelector(".brightness-icon-low");
    const highIcon = document.querySelector(".brightness-icon-high");
    if (lowIcon && highIcon) {
      lowIcon.style.opacity = String(0.35 + (val / 100) * 0.65);
      highIcon.style.opacity = String(0.35 + (val / 100) * 0.65);
    }
    document
      .querySelectorAll(".display-preset-chip[data-brightness-preset]")
      .forEach((chip) => {
        const presetVal = parseInt(chip.dataset.brightnessPreset, 10);
        chip.classList.toggle("active", presetVal === Number(val));
      });
  }
  const headerSlider = document.querySelector(
    '.qs-slider-vertical input[aria-label="Brillo"]',
  );
  if (headerSlider) {
    headerSlider.value = val;
    headerSlider.style.setProperty("--p", val / 100);
    headerSlider.parentElement.style.setProperty("--p", val / 100);
  }
  const phoneScreen = document.querySelector(".phone-screen");
  if (phoneScreen) {
    const opacity = 0.3 + (val / 100) * 0.7;
    phoneScreen.style.filter = `brightness(${opacity})`;
  }
}

// --- FUNCION PARA TAMAÑOS ---
function applyScreenSizes(mobileSize, expandedSize) {
  // Botones móvil
  const mobileGroup = document.getElementById("mobile-size-group");
  if (mobileGroup) {
    mobileGroup.querySelectorAll(".display-option-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.value === mobileSize);
    });
  }
  // Botones expandida
  const expandedGroup = document.getElementById("expanded-size-group");
  if (expandedGroup) {
    expandedGroup.querySelectorAll(".display-option-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.value === expandedSize);
    });
  }
}

// ==========================================
// SISTEMA DE AUDIO Y PERFILES (Global)
// ==========================================
let audioSaveTimeout = null;
let savedPrevAudioLevels = { multimedia: 100, llamadas: 100, notificaciones: 100 };

function getDndStorageKeyForImei(imei) {
  return `dpPhone.dnd.${imei || window.PhoneData?.imei || "default"}`;
}

function getCurrentSoundProfile() {
  const hwSettings = window.PhoneData?.hardware?.settings || {};
  if (notificationSettings?.doNotDisturb || hwSettings.notifications?.doNotDisturb) {
    return "dnd";
  }
  if (hwSettings.silentMode === true) {
    return hwSettings.vibrate !== false ? "vibrate" : "silent";
  }
  return "sound";
}

function syncAllDndControls(isDND) {
  const active = Boolean(
    isDND || window.PhoneData?.hardware?.settings?.soundProfile === "dnd",
  );

  // Switch en Ajustes -> Notificaciones
  const dndToggle = document.getElementById("toggle-do-not-disturb");
  if (dndToggle) {
    dndToggle.checked = active;
    if (active) dndToggle.setAttribute("checked", "checked");
    else dndToggle.removeAttribute("checked");
  }

  // Badge superior en Ajustes -> Notificaciones
  const masterBadge = document.getElementById("notif-master-status");
  if (masterBadge) {
    masterBadge.textContent = active ? "NO MOLESTAR" : "ALERTAS ACTIVAS";
  }

  // Tile "No molestar" en el panel superior desplegable
  const dndBtn = document.querySelector('.qs-tile[aria-label="No molestar"]');
  if (dndBtn) {
    dndBtn.setAttribute("aria-pressed", String(active));
  }

  // Botón "No molestar" en Ajustes -> Sonido y Vibración
  const dndProfileBtn = document.querySelector('[data-sound-profile="dnd"]');
  if (dndProfileBtn) {
    if (active) {
      document.querySelectorAll("[data-sound-profile]").forEach((b) => {
        b.classList.toggle("active", b.dataset.soundProfile === "dnd");
      });
    } else if (dndProfileBtn.classList.contains("active")) {
      const hwSettings = window.PhoneData?.hardware?.settings || {};
      const fallbackProfile = hwSettings.silentMode
        ? hwSettings.vibrate !== false
          ? "vibrate"
          : "silent"
        : "sound";
      document.querySelectorAll("[data-sound-profile]").forEach((b) => {
        b.classList.toggle("active", b.dataset.soundProfile === fallbackProfile);
      });
    }
  }

  // Refrescar lista de apps en Ajustes -> Notificaciones si está montada
  if (
    typeof renderAppNotificationList === "function" &&
    document.getElementById("app-notification-list")
  ) {
    renderAppNotificationList();
  }
}

function setDoNotDisturb(enabled, { persist = true, syncAudio = true } = {}) {
  const isDND = Boolean(enabled);
  notificationSettings.doNotDisturb = isDND;

  if (!window.PhoneData) window.PhoneData = { hardware: { settings: {} } };
  if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
  if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
  const settings = window.PhoneData.hardware.settings;

  if (!settings.notifications) {
    settings.notifications = {
      doNotDisturb: isDND,
      lockPreview: notificationSettings.lockPreview !== false,
      appSettings: notificationSettings.appSettings || {},
    };
  } else {
    settings.notifications.doNotDisturb = isDND;
  }
  settings.doNotDisturb = isDND;

  if (syncAudio) {
    if (isDND) {
      const curMulti = parseInt(
        document.getElementById("range-multimedia")?.value ??
          document.getElementById("header-multimedia")?.value ??
          settings.audio?.multimedia ??
          100,
        10,
      );
      const curLlam = parseInt(
        document.getElementById("range-llamadas")?.value ??
          document.getElementById("header-llamadas")?.value ??
          settings.audio?.llamadas ??
          100,
        10,
      );
      const curNotif = parseInt(
        document.getElementById("range-notificaciones")?.value ??
          document.getElementById("header-notificaciones")?.value ??
          settings.audio?.notificaciones ??
          100,
        10,
      );
      if (curMulti > 0 || curLlam > 0 || curNotif > 0) {
        savedPrevAudioLevels = {
          multimedia: curMulti > 0 ? curMulti : savedPrevAudioLevels.multimedia || 100,
          llamadas: curLlam > 0 ? curLlam : savedPrevAudioLevels.llamadas || 100,
          notificaciones: curNotif > 0 ? curNotif : savedPrevAudioLevels.notificaciones || 100,
        };
      }
      settings.silentMode = true;
      settings.soundProfile = "dnd";
      settings.audio = { multimedia: 0, llamadas: 0, notificaciones: 0 };
      applyAudioSettings(0, 0, 0);
    } else if (settings.soundProfile === "dnd") {
      settings.silentMode = false;
      settings.soundProfile = "sound";
      const nextAudio = {
        multimedia: savedPrevAudioLevels.multimedia || 100,
        llamadas: savedPrevAudioLevels.llamadas || 100,
        notificaciones: savedPrevAudioLevels.notificaciones || 100,
      };
      settings.audio = nextAudio;
      applyAudioSettings(nextAudio.multimedia, nextAudio.llamadas, nextAudio.notificaciones);
    }
  }

  const currentImei = window.PhoneData?.imei;
  if (currentImei) {
    try {
      localStorage.setItem(getDndStorageKeyForImei(currentImei), isDND ? "1" : "0");
    } catch {}
  }

  syncAllDndControls(isDND);
  syncSoundProfileUI(getCurrentSoundProfile());

  if (persist && currentImei) {
    persistHardware();
  }
}

function syncSoundProfileUI(profile) {
  const activeProfile = ["sound", "vibrate", "silent", "dnd"].includes(profile)
    ? profile
    : getCurrentSoundProfile();

  const isDND = activeProfile === "dnd";
  const isSilentOrVib = activeProfile === "silent" || activeProfile === "vibrate";
  const hwSettings = window.PhoneData?.hardware?.settings || {};
  const isVibrate =
    activeProfile === "vibrate"
      ? true
      : activeProfile === "silent"
        ? false
        : hwSettings.vibrate !== false;

  // 1. Botones de Perfil de Audio (Ajustes -> Sonido y Vibración)
  document.querySelectorAll("[data-sound-profile]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.soundProfile === activeProfile);
  });

  // 2. Checkbox oculto de silencio y switch de vibración en Ajustes -> Sonido
  const silentCheckbox = document.getElementById("toggle-silence");
  if (silentCheckbox) silentCheckbox.checked = isSilentOrVib;

  const vibrateCheckbox = document.getElementById("toggle-vibrate-calls");
  if (vibrateCheckbox) vibrateCheckbox.checked = isVibrate;

  // 3. Tile "Silencio" del panel superior desplegable
  const silentBtn = document.querySelector('.qs-tile[aria-label="Silencio"]');
  if (silentBtn) {
    silentBtn.setAttribute("aria-pressed", String(isSilentOrVib));
    const iconOn = silentBtn.querySelector(".icon-sound-on");
    const iconOff = silentBtn.querySelector(".icon-sound-off");
    if (iconOn && iconOff) {
      iconOn.style.display = isSilentOrVib ? "block" : "none";
      iconOff.style.display = isSilentOrVib ? "none" : "block";
    }
  }

  // 4. Sincronizar todos los controles de "No molestar"
  syncAllDndControls(isDND);
}

function applySoundProfile(profile, { persist = true } = {}) {
  const target = ["sound", "vibrate", "silent", "dnd"].includes(profile) ? profile : "sound";

  if (!window.PhoneData) window.PhoneData = { hardware: { settings: {} } };
  if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
  if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
  if (!window.PhoneData.hardware.settings.notifications) {
    window.PhoneData.hardware.settings.notifications = {
      doNotDisturb: false,
      lockPreview: true,
      appSettings: {},
    };
  }

  const settings = window.PhoneData.hardware.settings;
  const curMulti = parseInt(
    document.getElementById("range-multimedia")?.value ??
      document.getElementById("header-multimedia")?.value ??
      settings.audio?.multimedia ??
      100,
    10,
  );
  const curLlam = parseInt(
    document.getElementById("range-llamadas")?.value ??
      document.getElementById("header-llamadas")?.value ??
      settings.audio?.llamadas ??
      100,
    10,
  );
  const curNotif = parseInt(
    document.getElementById("range-notificaciones")?.value ??
      document.getElementById("header-notificaciones")?.value ??
      settings.audio?.notificaciones ??
      100,
    10,
  );

  if (curMulti > 0 || curLlam > 0 || curNotif > 0) {
    savedPrevAudioLevels = {
      multimedia: curMulti > 0 ? curMulti : savedPrevAudioLevels.multimedia || 100,
      llamadas: curLlam > 0 ? curLlam : savedPrevAudioLevels.llamadas || 100,
      notificaciones: curNotif > 0 ? curNotif : savedPrevAudioLevels.notificaciones || 100,
    };
  }

  if (target === "sound") {
    setDoNotDisturb(false, { persist: false, syncAudio: false });
    settings.silentMode = false;
    settings.soundProfile = "sound";

    const nextAudio = {
      multimedia: curMulti > 0 ? curMulti : savedPrevAudioLevels.multimedia || 100,
      llamadas: curLlam > 0 ? curLlam : savedPrevAudioLevels.llamadas || 100,
      notificaciones: curNotif > 0 ? curNotif : savedPrevAudioLevels.notificaciones || 100,
    };
    settings.audio = nextAudio;
    applyAudioSettings(nextAudio.multimedia, nextAudio.llamadas, nextAudio.notificaciones);
  } else if (target === "vibrate") {
    setDoNotDisturb(false, { persist: false, syncAudio: false });
    settings.silentMode = true;
    settings.vibrate = true;
    settings.soundProfile = "vibrate";
    settings.audio = { multimedia: 0, llamadas: 0, notificaciones: 0 };
    applyAudioSettings(0, 0, 0);
  } else if (target === "silent") {
    setDoNotDisturb(false, { persist: false, syncAudio: false });
    settings.silentMode = true;
    settings.vibrate = false;
    settings.soundProfile = "silent";
    settings.audio = { multimedia: 0, llamadas: 0, notificaciones: 0 };
    applyAudioSettings(0, 0, 0);
  } else if (target === "dnd") {
    setDoNotDisturb(true, { persist: false, syncAudio: true });
    settings.soundProfile = "dnd";
  }

  syncSoundProfileUI(target);

  if (persist && window.PhoneData?.imei) {
    persistHardware();
  }
}

function syncAudioLevelsWithProfile(multi, llam, notif) {
  if (!window.PhoneData?.hardware?.settings) return;
  const settings = window.PhoneData.hardware.settings;
  if (multi > 0 || llam > 0 || notif > 0) {
    savedPrevAudioLevels = {
      multimedia: multi > 0 ? multi : savedPrevAudioLevels.multimedia || 100,
      llamadas: llam > 0 ? llam : savedPrevAudioLevels.llamadas || 100,
      notificaciones: notif > 0 ? notif : savedPrevAudioLevels.notificaciones || 100,
    };
    if (settings.silentMode) {
      settings.silentMode = false;
      settings.soundProfile = notificationSettings.doNotDisturb ? "dnd" : "sound";
      syncSoundProfileUI(getCurrentSoundProfile());
    }
  } else if (!settings.silentMode) {
    settings.silentMode = true;
    settings.soundProfile = getCurrentSoundProfile();
    syncSoundProfileUI(getCurrentSoundProfile());
  }
}

function applyAudioSettings(multimedia, llamadas, notificaciones) {
  // Actualizar sliders de Ajustes (pantalla)
  const rMulti = document.getElementById("range-multimedia");
  if (rMulti) {
    rMulti.value = multimedia;
    rMulti.style.setProperty("--p", multimedia / 200);
    document.getElementById("val-multimedia").textContent = `${multimedia}%`;
  }

  const rLlam = document.getElementById("range-llamadas");
  if (rLlam) {
    rLlam.value = llamadas;
    rLlam.style.setProperty("--p", llamadas / 200);
    document.getElementById("val-llamadas").textContent = `${llamadas}%`;
  }

  const rNotif = document.getElementById("range-notificaciones");
  if (rNotif) {
    rNotif.value = notificaciones;
    rNotif.style.setProperty("--p", notificaciones / 200);
    document.getElementById("val-notificaciones").textContent = `${notificaciones}%`;
  }

  // Actualizar sliders del Header (Centro de Notificaciones)
  const hMulti = document.getElementById("header-multimedia");
  if (hMulti) {
    hMulti.value = multimedia;
    hMulti.style.setProperty("--p", multimedia / 200);
    hMulti.parentElement.style.setProperty("--p", multimedia / 200);
  }

  const hLlam = document.getElementById("header-llamadas");
  if (hLlam) {
    hLlam.value = llamadas;
    hLlam.style.setProperty("--p", llamadas / 200);
    hLlam.parentElement.style.setProperty("--p", llamadas / 200);
  }

  const hNotif = document.getElementById("header-notificaciones");
  if (hNotif) {
    hNotif.value = notificaciones;
    hNotif.style.setProperty("--p", notificaciones / 200);
    hNotif.parentElement.style.setProperty("--p", notificaciones / 200);
  }
}

function scheduleAudioSave() {
  if (audioSaveTimeout) clearTimeout(audioSaveTimeout);
  // Esperamos 2 segundos para guardar (por si sueltas el botón físico)
  audioSaveTimeout = setTimeout(() => {
    if (window.PhoneData && window.PhoneData.imei) {
      if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
      if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};

      const multi = parseInt(document.getElementById("range-multimedia")?.value || 100);
      const llam = parseInt(document.getElementById("range-llamadas")?.value || 100);
      const notif = parseInt(document.getElementById("range-notificaciones")?.value || 100);

      window.PhoneData.hardware.settings.audio = {
        multimedia: multi,
        llamadas: llam,
        notificaciones: notif,
      };

      persistHardware();
    }
  }, 2000);
}

(window.DP_APP_STATE_HANDLERS ||= {}).settings = {
  persist() {
    const settingsEl = document.getElementById("settings-app");
    const activeTabBtn = settingsEl?.querySelector(".setting-item.active");
    const stageEl = document.getElementById("settings-content-panel");
    const navRailEl = settingsEl?.querySelector(".settings-nav-rail");
    writeDeepAppState("settings", {
      tab: activeTabBtn?.dataset.settingsTab || null,
      search: document.getElementById("settings-search")?.value || "",
      stageScrollTop: stageEl ? stageEl.scrollTop : 0,
      navScrollTop: navRailEl ? navRailEl.scrollTop : 0,
      scrolls: collectScrollsForContainer(settingsEl),
    });
  },
  restore(saved) {
    const searchInp = document.getElementById("settings-search");
    if (typeof saved.search === "string" && searchInp) {
      searchInp.value = saved.search;
      searchInp
        .closest(".expandable-search")
        ?.classList.toggle("has-value", saved.search.length > 0);
    }

    if (saved.tab && SETTINGS_TABS[saved.tab]) {
      setTimeout(() => {
        setActiveSettingsTab(saved.tab);
        const stageEl = document.getElementById("settings-content-panel");
        const navRailEl = document.querySelector("#settings-app .settings-nav-rail");
        if (stageEl && typeof saved.stageScrollTop === "number") {
          requestAnimationFrame(() => {
            stageEl.scrollTop = saved.stageScrollTop;
          });
        }
        if (navRailEl && typeof saved.navScrollTop === "number") {
          requestAnimationFrame(() => {
            navRailEl.scrollTop = saved.navScrollTop;
          });
        }
        applyScrollsToContainer(document.getElementById("settings-app"), saved.scrolls);
      }, 20);
    } else {
      applyScrollsToContainer(document.getElementById("settings-app"), saved.scrolls);
    }
  },
  captureRecent() {
    const activeItem = settingsList?.querySelector(".setting-item.active");
    const tab = activeItem?.dataset.settingsTab || null;
    const tabTitle = tab && SETTINGS_TABS[tab]?.title ? SETTINGS_TABS[tab].title : "Inicio";
    return { tab, label: tabTitle };
  },
  restoreRecent(substate) {
    if (substate.tab && SETTINGS_TABS[substate.tab]) {
      setTimeout(() => setActiveSettingsTab(substate.tab), 15);
    }
  },
};

document.addEventListener("click", (e) => {
  if (!state.hasBooted || !e.target.closest("#settings-list .setting-item, [data-quick-tab]"))
    return;
  setTimeout(() => persistAppSnapshot("settings"), 30);
});

(window.DP_APP_LIFECYCLE_HANDLERS ||= {}).settings = {
  isOverlayOpen: () => state.settingsOpen,
};

desktopStatusbarEl?.addEventListener("click", (e) => {
  const shortcutBtn = e.target.closest("[data-nc-shortcut]");
  if (shortcutBtn) {
    const targetTab = shortcutBtn.dataset.ncShortcut;
    desktopStatusbarEl.classList.remove("expanded");
    desktopStatusbarEl.style.height = "";
    setTimeout(syncHeaderHeight, 10);
    openSettings();
    if (targetTab && targetTab !== "home") {
      setTimeout(() => setActiveSettingsTab(targetTab), 20);
    }
    return;
  }

  if (e.target.closest("#nc-btn-open-sound")) {
    desktopStatusbarEl.classList.remove("expanded");
    desktopStatusbarEl.style.height = "";
    setTimeout(syncHeaderHeight, 10);
    openSettings();
    setTimeout(() => setActiveSettingsTab("sounds"), 30);
  }
});
