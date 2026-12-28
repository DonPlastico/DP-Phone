

/* HTML templates moved from index.html. */
(()=>{
  const camera_app_root = document.getElementById("camera-app");
  if (!camera_app_root) throw new Error("Missing HTML root #camera-app");
  camera_app_root.innerHTML = [
    "          <div id=\"camera-view\" class=\"camera-view\">",
    "            <div class=\"camera-viewfinder\">",
    "              <div class=\"viewfinder-corner top-left\"></div>",
    "              <div class=\"viewfinder-corner top-right\"></div>",
    "              <div class=\"viewfinder-corner bottom-left\"></div>",
    "              <div class=\"viewfinder-corner bottom-right\"></div>",
    "              <div",
    "                class=\"camera-grid-overlay\"",
    "                id=\"camera-grid-overlay\"",
    "                hidden",
    "                aria-hidden=\"true\"></div>",
    "            </div>",
    "",
    "            <div class=\"camera-bottom-stack\" id=\"camera-bottom-stack\">",
    "              <div class=\"camera-zoom\" id=\"camera-zoom\">",
    "                <div class=\"camera-zoom-dial\" id=\"camera-zoom-dial\" aria-hidden=\"true\">",
    "                  <div class=\"camera-zoom-dial-value\" id=\"camera-zoom-dial-value\">1x</div>",
    "                  <div class=\"camera-zoom-dial-track\">",
    "                    <div class=\"camera-zoom-dial-ticks\" id=\"camera-zoom-dial-ticks\"></div>",
    "                    <div class=\"camera-zoom-dial-needle\"></div>",
    "                  </div>",
    "                </div>",
    "                <div class=\"camera-zoom-chips\" id=\"camera-zoom-chips\"></div>",
    "              </div>",
    "",
    "              <div class=\"camera-save-progress\" id=\"camera-save-progress\" hidden>",
    "                <span class=\"camera-save-label\" id=\"camera-save-label\"",
    "                  >Guardando vídeo...</span",
    "                >",
    "                <div class=\"camera-save-bar\">",
    "                  <span class=\"camera-save-fill\" id=\"camera-save-fill\"></span>",
    "                </div>",
    "              </div>",
    "",
    "              <div class=\"camera-controls-wrapper\">",
    "                <div class=\"camera-controls\">",
    "                  <div",
    "                    class=\"camera-controls-group camera-tools-group\"",
    "                    id=\"camera-tools-group\">",
    "                    <button",
    "                      class=\"camera-btn-tool camera-tools-toggle\"",
    "                      id=\"camera-btn-expand-tools\"",
    "                      type=\"button\"",
    "                      title=\"Más opciones\">",
    "                      <span class=\"ui-icon\" data-iconify=\"mdi:tune-variant\"></span>",
    "                    </button>",
    "",
    "                    <div class=\"camera-tools-items\" id=\"camera-tools-items\">",
    "                      <button",
    "                        class=\"camera-btn-tool\"",
    "                        id=\"camera-btn-flip\"",
    "                        type=\"button\"",
    "                        title=\"Girar cámara\">",
    "                        <span class=\"ui-icon\" data-iconify=\"mdi:camera-flip-outline\"></span>",
    "                      </button>",
    "",
    "                      <button",
    "                        class=\"camera-btn-tool\"",
    "                        id=\"camera-btn-grid\"",
    "                        type=\"button\"",
    "                        title=\"Cuadrícula\">",
    "                        <span class=\"ui-icon\" data-iconify=\"bi:grid-3x3\"></span>",
    "                      </button>",
    "",
    "                      <button",
    "                        class=\"camera-btn-tool\"",
    "                        id=\"camera-btn-filters\"",
    "                        type=\"button\"",
    "                        title=\"Efectos / Filtros\">",
    "                        <span",
    "                          class=\"ui-icon\"",
    "                          data-iconify=\"fluent:video-background-effect-20-regular\"></span>",
    "                      </button>",
    "",
    "                      <button",
    "                        class=\"camera-btn-tool camera-tools-collapse\"",
    "                        id=\"camera-btn-collapse-tools\"",
    "                        type=\"button\"",
    "                        title=\"Contraer opciones\">",
    "                        <span class=\"ui-icon\" data-iconify=\"mdi:chevron-left\"></span>",
    "                      </button>",
    "                    </div>",
    "                  </div>",
    "",
    "                  <button",
    "                    class=\"camera-btn-shutter\"",
    "                    id=\"camera-btn-shutter\"",
    "                    type=\"button\"",
    "                    title=\"Tomar foto\">",
    "                    <div class=\"shutter-inner\"></div>",
    "                  </button>",
    "",
    "                  <div class=\"camera-controls-group\">",
    "                    <button",
    "                      class=\"camera-btn-gallery\"",
    "                      id=\"camera-btn-gallery\"",
    "                      type=\"button\"",
    "                      title=\"Galería\">",
    "                      <span class=\"ui-icon\" data-iconify=\"clarity:image-gallery-solid\"></span>",
    "                    </button>",
    "                  </div>",
    "                </div>",
    "",
    "                <div",
    "                  class=\"camera-mode-switch\"",
    "                  id=\"camera-mode-switch\"",
    "                  role=\"tablist\"",
    "                  aria-label=\"Modo de cámara\">",
    "                  <button",
    "                    class=\"camera-mode-btn active\"",
    "                    id=\"camera-mode-photo\"",
    "                    type=\"button\"",
    "                    data-camera-mode=\"photo\">",
    "                    FOTO",
    "                  </button>",
    "                  <button",
    "                    class=\"camera-mode-btn\"",
    "                    id=\"camera-mode-video\"",
    "                    type=\"button\"",
    "                    data-camera-mode=\"video\">",
    "                    VÍDEO",
    "                  </button>",
    "                </div>",
    "              </div>",
    "            </div>",
    "          </div>",
    "",
    "          <div id=\"camera-gallery-view\" class=\"camera-gallery-view\" hidden>",
    "            <header class=\"camera-header\">",
    "              <h2>Galería</h2>",
    "            </header>",
    "",
    "            <div class=\"camera-gallery-grid\" id=\"camera-gallery-grid\"></div>",
    "          </div>",
    "        ",
  ].join("\n");
})();

// ==========================================
// CÁMARA (camera)
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "camera",
  cat: "Multimedia",
  name: "Cámara",
  icon: "camera",
  c: ["#c7ccd4", "#5b6270"],
  desc: "Haz fotos y selfies; sirven de prueba en el rol",
  size: 300, // ~300 MB
});

// ---- CÁMARA: ver el mundo a través de la pantalla ----
// La funda (.phone-case-outer) y el marco (.phone-case) son rectángulos RELLENOS que van por detrás de la pantalla.
// Con la cámara abierta les recortamos un agujero exacto del tamaño de la pantalla (clip-path) y así,
// al ser transparente la pantalla, se ve el juego en vez de la parte trasera del móvil.
let cameraHoleObserver = null;
let cameraModeActive = false; // para avisar a Lua solo cuando cambia (primera persona)

function cutCameraHole() {
  const screen = phoneScreen;
  const r = parseFloat(getComputedStyle(screen).borderTopLeftRadius) || 20;
  phone.querySelectorAll(".phone-case-outer, .phone-case").forEach((el) => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const x = screen.offsetLeft - el.offsetLeft;
    const y = screen.offsetTop - el.offsetTop;
    const sw = screen.offsetWidth;
    const sh = screen.offsetHeight;
    const m = 30; // margen para no recortar las sombras exteriores
    const outer = `M${-m} ${-m}H${w + m}V${h + m}H${-m}Z`;
    const hole =
      `M${x + r} ${y}H${x + sw - r}A${r} ${r} 0 0 1 ${x + sw} ${y + r}` +
      `V${y + sh - r}A${r} ${r} 0 0 1 ${x + sw - r} ${y + sh}H${x + r}` +
      `A${r} ${r} 0 0 1 ${x} ${y + sh - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    el.style.clipPath = `path(evenodd, "${outer} ${hole}")`;
  });
}

function enterCameraMode() {
  phoneScreen.classList.add("camera-active"); // pantalla transparente
  phone.classList.add("camera-mode");
  cutCameraHole();
  // Lua pasa a primera persona (y oculta el prop de la mano) mientras la cámara esté abierta
  cameraModeActive = true;
  nui("cameraMode", { active: true }).catch(() => {});
  if (!cameraHoleObserver && window.ResizeObserver) {
    cameraHoleObserver = new ResizeObserver(cutCameraHole); // por si cambia el tamaño (móvil <-> tablet)
    cameraHoleObserver.observe(phoneScreen);
  }
}

function exitCameraMode() {
  window.dpCameraReset?.(); // suelta el arrastre si estaba girando la cámara
  if (cameraModeActive) {
    cameraModeActive = false;
    nui("cameraMode", { active: false }).catch(() => {}); // Lua restaura tu vista anterior
  }
  window.DPPhoneCameraCallback = null;
  window.DPPhoneCameraReturnTarget = null;
  phoneScreen.classList.remove("camera-active");
  phone.classList.remove("camera-mode");
  phone.querySelectorAll(".phone-case-outer, .phone-case").forEach((el) => {
    el.style.clipPath = "";
  });
  if (cameraHoleObserver) {
    cameraHoleObserver.disconnect();
    cameraHoleObserver = null;
  }
}

(window.DP_APP_LIFECYCLE_HANDLERS ||= {}).camera = {
  preserveOnReopen: true,
  onHide: exitCameraMode,
};

// ================= LÓGICA DE LA APP CÁMARA Y DE LA APP GALERÍA =================

let cameraPhotos = [];

const cameraApp = document.getElementById("camera-app");
const cameraView = document.getElementById("camera-view");
const cameraGalleryView = document.getElementById("camera-gallery-view");

function renderCameraIcons() {
  if (window.iconifySvg) {
    cameraApp?.querySelectorAll("[data-iconify]").forEach((el) => {
      el.innerHTML = window.iconifySvg(el.dataset.iconify, "iconify-svg");
    });
    galleryApp?.querySelectorAll("[data-iconify]").forEach((el) => {
      el.innerHTML = window.iconifySvg(el.dataset.iconify, "iconify-svg");
    });
    document
      .getElementById("gallery-fullscreen-overlay")
      ?.querySelectorAll("[data-iconify]")
      .forEach((el) => {
        el.innerHTML = window.iconifySvg(el.dataset.iconify, "iconify-svg");
      });
  }
}

function isVideoUrl(url) {
  const clean = String(url || "").trim().split("#")[0];
  return /\.(webm|mp4|mov)(\?.*)?$/i.test(clean);
}

// 1. Abrir la cámara (app "Cámara")
async function openCameraApp() {
  if (!state.hasBooted || state.booting || phone.hidden) return;

  state.screen = "camera";
  state.appOpen = true;
  hideOverlayApps();
  const msgSec = document.getElementById("messages-app");
  if (msgSec) msgSec.hidden = true;
  const appHost = document.querySelector(".application");
  if (appHost) appHost.hidden = true;
  const profModal = document.getElementById("dp-profile-modal");
  if (profModal) profModal.hidden = true;
  desktopScreen.hidden = true;
  homeButton.hidden = false;
  if (typeof saveUiState === "function") saveUiState();

  cameraApp.hidden = false;
  cameraView.hidden = false;
  if (cameraGalleryView) cameraGalleryView.hidden = true;

  enterCameraMode();
  requestAnimationFrame(() => cutCameraHole());
  resetZoom();
  renderCameraIcons();
}

async function resolveLatestCapturedUrl(preferredUrl, isVideo) {
  const direct = String(preferredUrl || "").trim();
  if (direct) return direct;
  try {
    if (isVideo) await new Promise((r) => setTimeout(r, 260));
    const res = await nui("getGalleryPhotos", { imei: window.PhoneData?.imei });
    const rows = Array.isArray(res?.photos) ? res.photos : Array.isArray(res) ? res : [];
    if (rows.length) {
      window.DPPhoneGalleryDbCache = rows;
      return String(rows[0]?.image_url || "").trim();
    }
  } catch {}
  return "";
}

async function maybeReturnToMessagesAfterCapture(capturedInfo) {
  const ret = window.DPPhoneCameraReturnTarget;
  if (ret && ret.app === "messages") {
    window.DPPhoneCameraReturnTarget = null;
    exitCameraMode();
    if (cameraApp) cameraApp.hidden = true;
    if (typeof window.DPPhoneReturnFromCameraToMessages === "function") {
      window.DPPhoneReturnFromCameraToMessages(ret, capturedInfo || {});
      return true;
    }
    return false;
  }

  const cb = window.DPPhoneCameraCallback;
  if (cb && typeof cb.onCaptured === "function") {
    window.DPPhoneCameraCallback = null;
    exitCameraMode();
    if (cameraApp) cameraApp.hidden = true;

    state.screen = cb.prevScreen || "app";
    state.appOpen = cb.prevAppOpen !== false;
    (cb.visibleOverlays || []).forEach((el) => {
      if (el) el.hidden = false;
    });
    if (cb.profileModalWasOpen) {
      const pm = document.getElementById("dp-profile-modal");
      if (pm) {
        pm.hidden = false;
        pm.classList.add("active");
      }
    }
    if (typeof saveUiState === "function") saveUiState();

    const isVid = capturedInfo?.type === "video";
    const resolvedUrl = await resolveLatestCapturedUrl(capturedInfo?.url || "", isVid);
    try {
      cb.onCaptured({
        url: resolvedUrl,
        type: isVid || isVideoUrl(resolvedUrl) ? "video" : "image",
      });
    } catch (err) {
      console.error("[DP-Phone] Error en callback de cámara:", err);
    }
    return true;
  }
  return false;
}

window.DPPhoneOpenCameraForCallback = function openCameraForCallback(onCaptured, opts = {}) {
  if (typeof onCaptured !== "function") return;
  const screenEl = phoneScreen || document.querySelector(".phone-screen");
  const visibleOverlays = [];
  if (screenEl) {
    screenEl
      .querySelectorAll(":scope > .application, :scope > section[id$='-app'], :scope > div[id$='-app']")
      .forEach((el) => {
        if (el.id !== "camera-app" && !el.hidden) {
          visibleOverlays.push(el);
        }
      });
  }
  const pm = document.getElementById("dp-profile-modal");
  const profileModalWasOpen = Boolean(pm && !pm.hidden);

  window.DPPhoneCameraCallback = {
    onCaptured,
    prevScreen: state.screen,
    prevAppOpen: state.appOpen,
    visibleOverlays,
    profileModalWasOpen,
    allowVideo: opts.allowVideo !== false,
  };

  openCameraApp().then(() => {
    if (opts.mode === "photo" && cameraCaptureMode !== "photo") {
      cameraCaptureMode = "photo";
      applyCameraButtonsState();
    } else if (opts.mode === "video" && cameraCaptureMode !== "video") {
      cameraCaptureMode = "video";
      applyCameraButtonsState();
    }
  });
};

const SCREENSHOT_INCLUDES_UI = false;
const PHOTO_TIMEOUT_MS = 20000;
let takingPhoto = false;

function cameraFlash() {
  const screenEl = phoneScreen || document.querySelector(".phone-screen");
  if (!screenEl) return;
  let flash = screenEl.querySelector(".camera-flash-overlay");
  if (!flash) {
    flash = document.createElement("div");
    flash.className = "camera-flash-overlay";
    screenEl.appendChild(flash);
  }
  flash.classList.remove("is-active");
  void flash.offsetWidth;
  flash.classList.add("is-active");
  setTimeout(() => {
    flash.classList.remove("is-active");
  }, 60);
}

async function takePhoto() {
  if (takingPhoto) return;
  takingPhoto = true;

  if (SCREENSHOT_INCLUDES_UI) {
    phone.style.visibility = "hidden";
    await new Promise((resolve) => setTimeout(resolve, 80));
  } else {
    cameraFlash();
  }

  try {
    const result = await Promise.race([
      nui("takePhoto"),
      new Promise((resolve) =>
        setTimeout(() => resolve({ success: false }), PHOTO_TIMEOUT_MS),
      ),
    ]);

    if (SCREENSHOT_INCLUDES_UI) {
      phone.style.visibility = "";
      cameraFlash();
    }

    if (result && result.success) {
      if (galleryApp && !galleryApp.hidden) {
        loadGallery();
      }
      if (await maybeReturnToMessagesAfterCapture({ url: result.url || result.image_url || "", type: "image", pickLatest: true })) {
        return;
      }
    } else {
      showNotification({
        appName: "Cámara",
        icon: "alert-triangle",
        title: "Error",
        message: "No se pudo tomar la foto.",
      });
    }
  } catch (e) {
    console.error("Error al tomar foto:", e);
    showNotification({
      appName: "Cámara",
      icon: "alert-triangle",
      title: "Error",
      message: "No se pudo tomar la foto.",
    });
  } finally {
    phone.style.visibility = "";
    takingPhoto = false;
  }
}

function toggleCameraGallery() {
  openGalleryApp();
}

const ZOOM_MIN = 0.5;
const ZOOM_TICK_GAP = 5; // px por cada paso de 0.1 en la regla
const ZOOM_DIAL_HIDE_MS = 1300;
const CAMERA_CACHE_KEY = "dpPhone.cameraState";
const VIDEO_SAVE_DURATION_MS = 2500;

const zoomChipsEl = document.getElementById("camera-zoom-chips");
const zoomDialEl = document.getElementById("camera-zoom-dial");
const zoomDialValueEl = document.getElementById("camera-zoom-dial-value");
const zoomDialTicksEl = document.getElementById("camera-zoom-dial-ticks");
let zoomChipEls = [];

let zoomTarget = 1;
let zoomShown = 1;
let zoomRaf = null;
let zoomDialTimer = null;
let zoomSendTimer = null;
let zoomLastSent = null;

let cameraFacing = "back"; // "back" | "front"
let cameraGridEnabled = false;
let cameraFiltersEnabled = false;
let cameraToolsExpanded = false;
let cameraCaptureMode = "photo"; // "photo" | "video"
let isRecordingVideo = false;
let isSavingVideo = false;
let recordingTicker = null;

window.dpCameraBusy = () => isRecordingVideo || isSavingVideo;

function loadCameraCachedState() {
  const hwCam = window.PhoneData?.hardware?.settings?.camera;
  if (hwCam && typeof hwCam === "object") return hwCam;
  try {
    return JSON.parse(localStorage.getItem(CAMERA_CACHE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveCameraCachedState() {
  const payload = {
    toolsExpanded: cameraToolsExpanded,
    facing: cameraFacing,
    grid: cameraGridEnabled,
    filters: cameraFiltersEnabled,
    captureMode: cameraCaptureMode,
  };
  try {
    localStorage.setItem(CAMERA_CACHE_KEY, JSON.stringify(payload));
  } catch {}
  if (window.PhoneData?.imei) {
    if (!window.PhoneData.hardware) window.PhoneData.hardware = {};
    if (!window.PhoneData.hardware.settings) window.PhoneData.hardware.settings = {};
    window.PhoneData.hardware.settings.camera = payload;
    persistHardware().catch(() => {});
  }
}

function applyCameraButtonsState({ syncFacingNui = false } = {}) {
  const busy = isRecordingVideo || isSavingVideo;
  const toolsGroup = document.getElementById("camera-tools-group");
  toolsGroup?.classList.toggle("expanded", cameraToolsExpanded);

  document
    .getElementById("camera-btn-flip")
    ?.classList.toggle("active", cameraFacing === "front");
  document.getElementById("camera-btn-grid")?.classList.toggle("active", cameraGridEnabled);
  document
    .getElementById("camera-btn-filters")
    ?.classList.toggle("active", cameraFiltersEnabled);

  const gridOverlay = document.getElementById("camera-grid-overlay");
  if (gridOverlay) gridOverlay.hidden = !cameraGridEnabled;

  const shutterBtn = document.getElementById("camera-btn-shutter");
  shutterBtn?.classList.toggle("is-recording", isRecordingVideo);
  if (shutterBtn) shutterBtn.disabled = isSavingVideo;

  const galleryBtn = document.getElementById("camera-btn-gallery");
  if (galleryBtn) galleryBtn.disabled = busy;

  document.querySelectorAll("[data-camera-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.cameraMode === cameraCaptureMode);
    btn.disabled = busy;
  });

  const minZoom = getZoomMin();
  const maxZoom = getZoomMax();
  zoomTarget = Math.min(maxZoom, Math.max(minZoom, zoomTarget));
  zoomShown = zoomTarget;
  zoomLastSent = zoomTarget;
  buildZoomUi();
  renderZoom();

  if (syncFacingNui) {
    nui("cameraFacing", { facing: cameraFacing, zoom: zoomTarget }).catch(() => {});
  }
}

function restoreCameraCachedState() {
  const saved = loadCameraCachedState();
  cameraToolsExpanded = saved.toolsExpanded === true;
  cameraFacing = saved.facing === "front" ? "front" : "back";
  cameraGridEnabled = saved.grid === true;
  cameraFiltersEnabled = saved.filters === true;
  cameraCaptureMode = saved.captureMode === "video" ? "video" : "photo";
  isRecordingVideo = false;
  isSavingVideo = false;
  if (recordingTicker) {
    clearInterval(recordingTicker);
    recordingTicker = null;
  }
  const saveBox = document.getElementById("camera-save-progress");
  if (saveBox) saveBox.hidden = true;
  zoomTarget = 1;
  zoomShown = 1;
  zoomLastSent = 1;
  applyCameraButtonsState({ syncFacingNui: true });
}

function runVideoSaveProgress() {
  const saveBox = document.getElementById("camera-save-progress");
  const saveFill = document.getElementById("camera-save-fill");
  const saveLabel = document.getElementById("camera-save-label");
  if (!saveBox || !saveFill) return;

  isSavingVideo = true;
  applyCameraButtonsState();
  saveBox.hidden = false;
  saveFill.style.width = "0%";
  if (saveLabel) saveLabel.textContent = "Guardando vídeo...";

  const startedAt = Date.now();
  const timer = setInterval(() => {
    const elapsed = Date.now() - startedAt;
    const pct = Math.min(100, Math.round((elapsed / VIDEO_SAVE_DURATION_MS) * 100));
    saveFill.style.width = `${pct}%`;

    if (pct >= 100) {
      clearInterval(timer);
      isSavingVideo = false;
      saveBox.hidden = true;
      saveFill.style.width = "0%";
      applyCameraButtonsState();
      maybeReturnToMessagesAfterCapture({ url: "", type: "video", pickLatest: true });
    }
  }, 60);
}

function handleShutterClick() {
  if (cameraCaptureMode === "photo") {
    return takePhoto();
  }
  if (isSavingVideo) return;

  if (!isRecordingVideo) {
    isRecordingVideo = true;
    applyCameraButtonsState();
    nui("cameraVideoStart").catch(() => {});
    recordingTicker = setInterval(() => {}, 1000);
  } else {
    isRecordingVideo = false;
    if (recordingTicker) {
      clearInterval(recordingTicker);
      recordingTicker = null;
    }
    applyCameraButtonsState();
    nui("cameraVideoStop").catch((err) =>
      console.error("[DP-Phone] Error cameraVideoStop:", err),
    );
    runVideoSaveProgress();
  }
}

const BACK_ZOOM_PRESETS = [0.5, 1, 2, 5, 10, 20];
const FRONT_ZOOM_PRESETS = [1, 2];

const getZoomPresets = () =>
  cameraFacing === "front" ? FRONT_ZOOM_PRESETS : BACK_ZOOM_PRESETS;

const getZoomMin = () => (cameraFacing === "front" ? 1.0 : 0.5);
const getZoomMax = () => (cameraFacing === "front" ? 2.0 : 20.0);

const getZoomSteps = () => {
  const minVal = getZoomMin();
  const maxVal = getZoomMax();
  const steps = [];
  for (let v = minVal; v <= maxVal + 1e-9; v += 0.1) {
    steps.push(Math.round(v * 10) / 10);
  }
  return steps;
};

const roundZoom = (v) => Math.round(v * 10) / 10;
const formatZoom = (v) => {
  const r = roundZoom(v);
  return `${Number.isInteger(r) ? r : r.toFixed(1)}x`;
};
const presetLabel = (v) => (v < 1 ? String(v).replace(/^0/, "") : String(v));

function zoomIndexOf(value) {
  const steps = getZoomSteps();
  let best = 0;
  steps.forEach((v, i) => {
    if (Math.abs(v - value) < Math.abs(steps[best] - value)) best = i;
  });
  return best;
}

// Posición "decimal" en la regla (para que se deslice suave entre dos rayitas)
function zoomFractionalIndex(value) {
  const steps = getZoomSteps();
  if (value <= ZOOM_MIN) return 0;
  for (let i = 0; i < steps.length - 1; i++) {
    const a = steps[i];
    const b = steps[i + 1];
    if (value <= b) return i + (value - a) / (b - a);
  }
  return steps.length - 1;
}

function toggleCameraFacing() {
  cameraFacing = cameraFacing === "back" ? "front" : "back";
  applyCameraButtonsState({ syncFacingNui: true });
  saveCameraCachedState();
}

function toggleCameraGrid() {
  cameraGridEnabled = !cameraGridEnabled;
  applyCameraButtonsState();
  saveCameraCachedState();
}

function toggleCameraFilters() {
  cameraFiltersEnabled = !cameraFiltersEnabled;
  applyCameraButtonsState();
  saveCameraCachedState();
}

function setCameraToolsExpanded(expanded) {
  cameraToolsExpanded = expanded === true;
  applyCameraButtonsState();
  saveCameraCachedState();
}

function buildZoomUi() {
  const presets = getZoomPresets();
  const steps = getZoomSteps();

  if (zoomChipsEl) {
    zoomChipsEl.innerHTML = "";
    zoomChipEls = presets.map((preset) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "camera-zoom-chip";
      chip.dataset.zoom = String(preset);
      chip.textContent = presetLabel(preset);
      chip.addEventListener("click", () => setZoom(preset));
      zoomChipsEl.appendChild(chip);
      return chip;
    });
  }

  if (zoomDialTicksEl) {
    zoomDialTicksEl.innerHTML = "";
    steps.forEach((value, i) => {
      const major = presets.some((p) => Math.abs(p - value) < 1e-6);
      const half = !major && Math.abs((value * 2) % 1) < 1e-6;
      const tick = document.createElement("span");
      tick.className = `camera-zoom-tick${major ? " major" : half ? " half" : ""}`;
      tick.style.left = `${i * ZOOM_TICK_GAP}px`;
      if (major) {
        const label = document.createElement("span");
        label.className = "camera-zoom-tick-label";
        label.textContent = presetLabel(value);
        tick.appendChild(label);
      }
      zoomDialTicksEl.appendChild(tick);
    });
  }
}

function renderZoom() {
  const presets = getZoomPresets();
  let activeIndex = 0;
  presets.forEach((preset, i) => {
    if (zoomShown + 0.001 >= preset) activeIndex = i;
  });
  zoomChipEls.forEach((chip, i) => {
    const active = i === activeIndex;
    chip.classList.toggle("active", active);
    chip.textContent = active ? formatZoom(zoomShown) : presetLabel(presets[i]);
  });

  if (zoomDialValueEl) zoomDialValueEl.textContent = formatZoom(zoomShown);
  if (zoomDialTicksEl) {
    zoomDialTicksEl.style.transform = `translateX(${-zoomFractionalIndex(zoomShown) * ZOOM_TICK_GAP}px)`;
  }
}

function animateZoom() {
  const ls = Math.log(zoomShown);
  const lt = Math.log(zoomTarget);
  const next = ls + (lt - ls) * 0.2;
  zoomShown = Math.abs(lt - next) < 0.002 ? zoomTarget : Math.exp(next);
  renderZoom();
  zoomRaf = zoomShown === zoomTarget ? null : requestAnimationFrame(animateZoom);
}

function sendZoom() {
  if (zoomSendTimer) return;
  zoomSendTimer = setTimeout(() => {
    zoomSendTimer = null;
    if (zoomTarget === zoomLastSent) return;
    zoomLastSent = zoomTarget;
    nui("cameraZoom", { zoom: zoomTarget }).catch(() => {});
  }, 40);
}

function showZoomDial() {
  if (!zoomDialEl) return;
  zoomDialEl.classList.add("visible");
  clearTimeout(zoomDialTimer);
  zoomDialTimer = setTimeout(() => zoomDialEl.classList.remove("visible"), ZOOM_DIAL_HIDE_MS);
}

function setZoom(value) {
  const clamped = roundZoom(
    Math.min(getZoomMax(), Math.max(getZoomMin(), Number(value) || 1)),
  );
  if (clamped === zoomTarget) return;
  zoomTarget = clamped;
  sendZoom();
  showZoomDial();
  if (!zoomRaf) zoomRaf = requestAnimationFrame(animateZoom);
}

function resetZoom() {
  if (zoomRaf) cancelAnimationFrame(zoomRaf);
  zoomRaf = null;
  clearTimeout(zoomDialTimer);
  zoomDialEl?.classList.remove("visible");
  restoreCameraCachedState();
}

cameraView?.addEventListener(
  "wheel",
  (e) => {
    if (cameraView.hidden || !cameraModeActive) return;
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : e.deltaY > 0 ? -1 : 0;
    if (!dir) return;
    const steps = getZoomSteps();
    const index = Math.min(steps.length - 1, Math.max(0, zoomIndexOf(zoomTarget) + dir));
    setZoom(steps[index]);
  },
  { passive: false },
);

let cameraDrag = null;

function startCameraDrag(e) {
  if (e.button !== 0 || !cameraModeActive || cameraView.hidden || takingPhoto) return;
  if (
    e.target instanceof Element &&
    e.target.closest("button, .camera-zoom, .camera-controls")
  )
    return;
  e.preventDefault();

  cameraDrag = { pointerId: e.pointerId };
  try {
    cameraView.setPointerCapture(e.pointerId);
  } catch (err) {}
  document.body.classList.add("camera-dragging");
  nui("cameraDrag", {
    active: true,
    x: e.clientX / window.innerWidth,
    y: e.clientY / window.innerHeight,
  }).catch(() => {});
}

function endCameraDrag() {
  if (!cameraDrag) return;
  const { pointerId } = cameraDrag;
  cameraDrag = null;
  try {
    if (cameraView.hasPointerCapture(pointerId)) cameraView.releasePointerCapture(pointerId);
  } catch (err) {}
  document.body.classList.remove("camera-dragging");
  nui("cameraDrag", { active: false }).catch(() => {});
}

cameraView?.addEventListener("pointerdown", startCameraDrag);
cameraView?.addEventListener("pointerup", endCameraDrag);
cameraView?.addEventListener("pointercancel", endCameraDrag);
cameraView?.addEventListener("lostpointercapture", endCameraDrag);
window.addEventListener("blur", endCameraDrag);
window.dpCameraReset = endCameraDrag;

buildZoomUi();
renderZoom();

setTimeout(() => {
  document.getElementById("camera-btn-shutter")?.addEventListener("click", handleShutterClick);
  document.getElementById("camera-btn-gallery")?.addEventListener("click", () => {
    if (isRecordingVideo || isSavingVideo) return;
    toggleCameraGallery();
  });
  document.getElementById("camera-btn-expand-tools")?.addEventListener("click", () => {
    setCameraToolsExpanded(true);
    renderCameraIcons();
  });
  document.getElementById("camera-btn-collapse-tools")?.addEventListener("click", () => {
    setCameraToolsExpanded(false);
    renderCameraIcons();
  });
  document.getElementById("camera-btn-flip")?.addEventListener("click", toggleCameraFacing);
  document.getElementById("camera-btn-grid")?.addEventListener("click", toggleCameraGrid);
  document
    .getElementById("camera-btn-filters")
    ?.addEventListener("click", toggleCameraFilters);

  document.querySelectorAll("[data-camera-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (isRecordingVideo || isSavingVideo) return;
      const mode = btn.dataset.cameraMode === "video" ? "video" : "photo";
      if (cameraCaptureMode === mode) return;
      cameraCaptureMode = mode;
      applyCameraButtonsState();
      saveCameraCachedState();
    });
  });
}, 1000);

// Registro de la app en el escritorio (lo lee launchApp en script.js)
(window.DP_APP_HANDLERS ||= {}).camera = () => {
  openCameraApp();
};

// ================= SELECTOR UNIVERSAL DE GALERÍA Y ENLACE URL =================
window.DPPhoneOpenGalleryPicker = async function openUniversalGalleryPicker(onSelected, opts = {}) {
  if (typeof onSelected !== "function") return;
  const screenEl = phoneScreen || document.querySelector(".phone-screen");
  if (!screenEl) return;

  let modal = document.getElementById("dp-universal-gallery-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "dp-universal-gallery-modal";
    modal.className = "dp-uni-media-overlay";
    screenEl.appendChild(modal);
  }

  const title = opts.title || "Elegir de Mi Galería";
  const imagesOnly = opts.imagesOnly === true;

  const closeModal = () => {
    modal.hidden = true;
    modal.innerHTML = "";
  };

  modal.hidden = false;
  modal.innerHTML = `
    <div class="dp-uni-media-card" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="dp-uni-media-head">
        <h3>${title}</h3>
        <button type="button" class="dp-uni-media-close" data-uni-close>Cerrar</button>
      </header>
      <div class="dp-uni-media-body">
        <div class="dp-uni-media-empty">Cargando galería...</div>
      </div>
    </div>
  `;

  modal.onclick = (e) => {
    if (e.target === modal || e.target.closest("[data-uni-close]")) {
      closeModal();
    }
  };

  let rows = [];
  try {
    const res = await nui("getGalleryPhotos", { imei: window.PhoneData?.imei });
    rows = Array.isArray(res?.photos) ? res.photos : Array.isArray(res) ? res : [];
    if (rows.length) window.DPPhoneGalleryDbCache = rows;
  } catch {}
  if (!rows.length && Array.isArray(window.DPPhoneGalleryDbCache)) {
    rows = window.DPPhoneGalleryDbCache;
  }

  const filtered = rows.filter((r) => {
    const u = String(r?.image_url || "").trim();
    if (!u) return false;
    if (imagesOnly && isVideoUrl(u)) return false;
    return true;
  });

  const body = modal.querySelector(".dp-uni-media-body");
  if (!body) return;

  if (!filtered.length) {
    body.innerHTML = `<div class="dp-uni-media-empty">${
      imagesOnly ? "No hay fotos en tu Galería todavía." : "No hay fotos ni vídeos en tu Galería."
    }</div>`;
    return;
  }

  body.innerHTML = `<div class="dp-uni-gallery-grid">${filtered
    .map((r, idx) => {
      const u = String(r.image_url || "").trim();
      const base = u.split("#")[0];
      const vid = isVideoUrl(u);
      return `
        <button type="button" class="dp-uni-gallery-item" data-uni-idx="${idx}" title="${vid ? "Vídeo" : "Foto"}">
          ${vid ? `<video src="${base}" muted playsinline preload="metadata"></video><span class="dp-uni-vid-tag">VÍDEO</span>` : `<img src="${base}" alt="Galería" loading="lazy" />`}
        </button>
      `;
    })
    .join("")}</div>`;

  body.querySelectorAll("[data-uni-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.uniIdx);
      const item = filtered[idx];
      if (!item) return;
      const u = String(item.image_url || "").trim();
      closeModal();
      onSelected(u, { isVideo: isVideoUrl(u), item });
    });
  });
};

window.DPPhoneOpenUrlPrompt = function openUniversalUrlPrompt(onConfirm, opts = {}) {
  if (typeof onConfirm !== "function") return;
  const screenEl = phoneScreen || document.querySelector(".phone-screen");
  if (!screenEl) return;

  let modal = document.getElementById("dp-universal-url-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "dp-universal-url-modal";
    modal.className = "dp-uni-media-overlay";
    screenEl.appendChild(modal);
  }

  const title = opts.title || "Añadir foto o vídeo por enlace URL";
  const placeholder = opts.placeholder || "https://... (JPG, PNG, WEBP, MP4, WEBM)";
  const allowViewOnce = opts.allowViewOnce === true;
  const confirmLabel = opts.confirmLabel || "Usar enlace";
  let viewOnce = false;

  const closeModal = () => {
    modal.hidden = true;
    modal.innerHTML = "";
  };

  modal.hidden = false;
  modal.innerHTML = `
    <div class="dp-uni-media-card is-narrow" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="dp-uni-media-head">
        <h3>${title}</h3>
        <button type="button" class="dp-uni-media-close" data-uni-close>Cerrar</button>
      </header>
      <div class="dp-uni-url-body">
        <input type="url" class="dp-uni-url-input" id="dp-uni-url-inp" placeholder="${placeholder}" autocomplete="off" />
        <div class="dp-uni-url-preview" id="dp-uni-url-prev" hidden></div>
        <div class="dp-uni-url-error" id="dp-uni-url-err" hidden></div>
        <div class="dp-uni-url-foot">
          ${
            allowViewOnce
              ? `<button type="button" class="dp-uni-vo-btn" id="dp-uni-vo-toggle" title="Ver una sola vez">
                  <span class="dp-uni-vo-ring">1</span>
                  <span>1 vez</span>
                </button>`
              : `<span></span>`
          }
          <div style="display:flex;gap:6px;">
            <button type="button" class="dp-uni-media-close" data-uni-close>Cancelar</button>
            <button type="button" class="dp-uni-url-submit" id="dp-uni-url-ok">${confirmLabel}</button>
          </div>
        </div>
      </div>
    </div>
  `;

  modal.onclick = (e) => {
    if (e.target === modal || e.target.closest("[data-uni-close]")) closeModal();
  };

  const inp = modal.querySelector("#dp-uni-url-inp");
  const prev = modal.querySelector("#dp-uni-url-prev");
  const err = modal.querySelector("#dp-uni-url-err");
  const voBtn = modal.querySelector("#dp-uni-vo-toggle");
  const okBtn = modal.querySelector("#dp-uni-url-ok");

  voBtn?.addEventListener("click", () => {
    viewOnce = !viewOnce;
    voBtn.classList.toggle("active", viewOnce);
  });

  inp?.addEventListener("input", () => {
    const val = inp.value.trim();
    if (err) err.hidden = true;
    if (!val || !/^https?:\/\//i.test(val)) {
      if (prev) {
        prev.hidden = true;
        prev.innerHTML = "";
      }
      return;
    }
    if (prev) {
      prev.hidden = false;
      const vid = isVideoUrl(val);
      prev.innerHTML = vid
        ? `<video src="${val}" muted playsinline controls></video>`
        : `<img src="${val}" alt="Vista previa" onerror="this.parentElement.innerHTML='<span style=font-size:11px;color:#888>No se pudo previsualizar el enlace</span>'" />`;
    }
  });

  const submit = () => {
    const val = String(inp?.value || "").trim();
    if (!val || !/^https?:\/\//i.test(val)) {
      if (err) {
        err.textContent = "Introduce un enlace válido que empiece por http:// o https://";
        err.hidden = false;
      }
      return;
    }
    const vid = isVideoUrl(val);
    closeModal();
    onConfirm(val, { isVideo: vid, viewOnce });
  };

  okBtn?.addEventListener("click", submit);
  inp?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  });
  setTimeout(() => inp?.focus(), 30);
};
