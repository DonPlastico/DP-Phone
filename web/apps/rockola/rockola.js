// ==========================================
// ROCKOLA (music) — Vinculada con DP-Boombox_v2 + xsound
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "music",
  cat: "Multimedia",
  name: "Rockola",
  icon: "music",
  c: ["#ffffff", "#d4d4dc"],
  desc: "Playlists compartidas con DP-Boombox, emisoras y control remoto de altavoz",
  size: 450,
});

(() => {
  const RADIO_STATIONS = [
    {
      id: "radio_lofi",
      name: "LS Lo-Fi Chill 98.4",
      genre: "Lo-Fi · Chill",
      author: "Estudio Del Perro",
      url: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
    },
    {
      id: "radio_synth",
      name: "Vinewood Synthwave",
      genre: "Synthwave · Night Drive",
      author: "Night City FM",
      url: "https://www.youtube.com/watch?v=4xDzrJKXOOY",
    },
    {
      id: "radio_hiphop",
      name: "West Coast Beats 104.2",
      genre: "Hip-Hop · Urban",
      author: "Grove Radio",
      url: "https://www.youtube.com/watch?v=5yx6BWlEVcY",
    },
    {
      id: "radio_rock",
      name: "Los Santos Rock FM",
      genre: "Classic Rock",
      author: "Blaine Broadcast",
      url: "https://www.youtube.com/watch?v=7NOSDKb0HlU",
    },
    {
      id: "radio_club",
      name: "Bahama Club House",
      genre: "House · Electronic",
      author: "DJ Solomun LS",
      url: "https://www.youtube.com/watch?v=36YnV9STBqc",
    },
    {
      id: "radio_jazz",
      name: "Eclipse Jazz & Lounge",
      genre: "Jazz · Café",
      author: "Rockford Hills FM",
      url: "https://www.youtube.com/watch?v=Dx5qFachd3A",
    },
  ];

  const state = {
    initialized: false,
    view: "radios", // 'radios' | 'playlist'
    selectedPlaylistId: null,
    playlists: [],
    hasSpeakerItem: false,
    boomboxStarted: true,
    devices: {
      hasBoombox: false,
      boomboxDistance: null,
      inVehicle: false,
      vehiclePlate: "",
      vehicleName: "",
      xsoundReady: true,
    },
    activeDevice: "phone", // 'phone' | 'boombox' | 'car'
    volume: 55,
    loop: false,
    shuffle: false,
    isPlaying: false,
    isPaused: false,
    currentTrack: null, // { id, name, author, url, source }
    queue: [],
    queueIndex: -1,
    modal: null, // null | 'create_pl' | 'import_pl' | 'add_song'
    feedback: "",
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function extractYoutubeId(url) {
    const s = String(url || "");
    const m =
      s.match(/[?&]v=([a-zA-Z0-9_-]{6,})/) ||
      s.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/) ||
      s.match(/shorts\/([a-zA-Z0-9_-]{6,})/);
    return m ? m[1] : null;
  }

  function getThumbUrl(url) {
    const yt = extractYoutubeId(url);
    return yt ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` : "";
  }

  async function nuiRockola(endpoint, payload = {}) {
    try {
      const resName =
        typeof GetParentResourceName === "function" ? GetParentResourceName() : "DP-Phone";
      const res = await fetch(`https://${resName}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch {
      return { ok: false, message: "Sin conexión con Rockola." };
    }
  }

  function setFeedback(msg) {
    state.feedback = msg || "";
    const el = document.getElementById("rk-feedback");
    if (el) {
      el.textContent = state.feedback;
      el.hidden = !state.feedback;
    }
  }

  function getSelectedPlaylist() {
    return state.playlists.find((p) => p.id === state.selectedPlaylistId) || null;
  }

  function getDeviceLabel(dev) {
    if (dev === "boombox") {
      return state.devices.hasBoombox
        ? `DP-Boombox (${state.devices.boomboxDistance ?? 0}m)`
        : "DP-Boombox (sin señal)";
    }
    if (dev === "car") {
      return state.devices.inVehicle
        ? `Coche · ${state.devices.vehicleName || state.devices.vehiclePlate}`
        : "Radio Coche";
    }
    return "Auriculares (Móvil)";
  }

  async function playTrack(track, queueList = null, index = -1) {
    if (!track || !track.url) return;
    const res = await nuiRockola("rockolaControl", {
      action: "play",
      device: state.activeDevice,
      url: track.url,
      volume: state.volume,
      loop: state.loop,
    });
    if (!res || !res.ok) {
      setFeedback(res?.message || "No se pudo reproducir la pista.");
      return;
    }
    state.currentTrack = track;
    if (Array.isArray(queueList)) {
      state.queue = queueList;
      state.queueIndex = index;
    }
    state.isPlaying = true;
    state.isPaused = false;
    state.feedback = "";
    renderRockolaApp();
  }

  async function togglePlayPause() {
    if (!state.currentTrack) return;
    if (state.isPlaying && !state.isPaused) {
      const res = await nuiRockola("rockolaControl", {
        action: "pause",
        device: state.activeDevice,
      });
      if (res && res.ok) {
        state.isPaused = true;
        renderRockolaApp();
      }
    } else if (state.isPaused) {
      const res = await nuiRockola("rockolaControl", {
        action: "resume",
        device: state.activeDevice,
      });
      if (res && res.ok) {
        state.isPaused = false;
        state.isPlaying = true;
        renderRockolaApp();
      }
    } else {
      await playTrack(state.currentTrack, state.queue, state.queueIndex);
    }
  }

  async function stopPlayback() {
    await nuiRockola("rockolaControl", {
      action: "stop",
      device: state.activeDevice,
    });
    state.isPlaying = false;
    state.isPaused = false;
    renderRockolaApp();
  }

  async function stepTrack(dir) {
    if (!state.queue.length) return;
    let nextIdx = state.queueIndex + dir;
    if (state.shuffle && state.queue.length > 1) {
      nextIdx = Math.floor(Math.random() * state.queue.length);
    } else {
      if (nextIdx >= state.queue.length) nextIdx = 0;
      if (nextIdx < 0) nextIdx = state.queue.length - 1;
    }
    const nextTrack = state.queue[nextIdx];
    if (nextTrack) {
      await playTrack(nextTrack, state.queue, nextIdx);
    }
  }

  function renderMainContent() {
    if (state.view === "playlist") {
      const pl = getSelectedPlaylist();
      if (!pl) {
        state.view = "radios";
      } else {
        return `
          <div class="rk-content-head">
            <div>
              <span class="rk-eyebrow">PLAYLIST SINCRONIZADA · DP-BOOMBOX_V2</span>
              <h3>${esc(pl.name)} <span class="rk-chip">${pl.songs.length} pistas</span></h3>
            </div>
            <div class="rk-head-actions">
              ${
                pl.shareCode
                  ? `<button type="button" class="rk-btn rk-btn-sm" data-rk-copy-code="${esc(pl.shareCode)}" title="Copiar código para compartir en DP-Boombox">
                      <span data-iconify="copy"></span>
                      <span>Código: ${esc(pl.shareCode)}</span>
                    </button>`
                  : ""
              }
              ${
                pl.canAdd
                  ? `<button type="button" class="rk-btn rk-btn-primary rk-btn-sm" data-rk-modal="add_song">
                      <span data-iconify="plus"></span>
                      <span>Añadir pista</span>
                    </button>`
                  : ""
              }
              <button type="button" class="rk-btn rk-btn-sm" data-rk-del-pl="${pl.id}">
                <span data-iconify="trash"></span>
                <span>${pl.isOwner ? "Eliminar" : "Salir"}</span>
              </button>
            </div>
          </div>

          <div class="rk-tracks-list">
            ${
              pl.songs.length
                ? pl.songs
                    .map((s, idx) => {
                      const isCur = state.currentTrack && state.currentTrack.url === s.url;
                      const thumb = getThumbUrl(s.url);
                      return `
                        <div class="rk-track-row ${isCur ? "is-playing" : ""}" data-rk-play-pl-idx="${idx}">
                          <div class="rk-track-thumb">
                            ${thumb ? `<img src="${esc(thumb)}" alt="" />` : `<span data-iconify="music"></span>`}
                          </div>
                          <div class="rk-track-info">
                            <div class="rk-track-title">${esc(s.name)}</div>
                            <div class="rk-track-sub">${esc(s.author)} · ${esc(s.url)}</div>
                          </div>
                          <div class="rk-track-actions">
                            ${
                              isCur && state.isPlaying && !state.isPaused
                                ? `<span class="rk-eq" aria-hidden="true"><i></i><i></i><i></i></span>`
                                : `<span class="rk-chip">Reproducir</span>`
                            }
                            ${
                              pl.canDelete
                                ? `<button type="button" class="rk-icon-btn" data-rk-rm-song="${s.linkId}" title="Quitar de la playlist">
                                    <span data-iconify="x"></span>
                                  </button>`
                                : ""
                            }
                          </div>
                        </div>`;
                    })
                    .join("")
                : `<div class="rk-empty-box">
                    <div class="rk-empty-ico" data-iconify="music"></div>
                    <strong>Playlist vacía</strong>
                    <p>Añade enlaces de YouTube o audio directo. Todo lo que guardes aquí aparecerá automáticamente en tu <strong>DP-Boombox</strong>.</p>
                    ${
                      pl.canAdd
                        ? `<button type="button" class="rk-btn rk-btn-primary rk-btn-sm" data-rk-modal="add_song">Añadir primera canción</button>`
                        : ""
                    }
                  </div>`
            }
          </div>
        `;
      }
    }

    // Vista de Emisoras + Enlace rápido
    return `
      <div class="rk-content-head">
        <div>
          <span class="rk-eyebrow">EMISORAS DE LOS SANTOS · STREAM EN VIVO</span>
          <h3>Sintonizador rápido</h3>
        </div>
        <button type="button" class="rk-btn rk-btn-sm" data-rk-action="refresh-devices">
          <span data-iconify="crosshair"></span>
          <span>Detectar Boombox</span>
        </button>
      </div>

      <div class="rk-quick-url-bar">
        <input type="text" id="rk-direct-url" class="rk-input" placeholder="Pega un enlace de YouTube o MP3 para sonar ahora en ${esc(getDeviceLabel(state.activeDevice))}..." autocomplete="off" />
        <button type="button" class="rk-btn rk-btn-primary" data-rk-action="play-direct-url">
          <span>Sonar ahora</span>
        </button>
      </div>

      <div class="rk-radio-grid">
        ${RADIO_STATIONS.map((st, idx) => {
          const isCur = state.currentTrack && state.currentTrack.id === st.id;
          return `
            <button type="button" class="rk-radio-card ${isCur ? "is-playing" : ""}" data-rk-play-radio="${idx}">
              <div class="rk-radio-top">
                <span class="rk-chip">${esc(st.genre)}</span>
                ${
                  isCur && state.isPlaying && !state.isPaused
                    ? `<span class="rk-eq" aria-hidden="true"><i></i><i></i><i></i></span>`
                    : `<span class="rk-radio-ico" data-iconify="broadcast"></span>`
                }
              </div>
              <div class="rk-radio-name">${esc(st.name)}</div>
              <div class="rk-radio-author">${esc(st.author)}</div>
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderModal() {
    if (!state.modal) return "";
    if (state.modal === "create_pl") {
      return `
        <div class="rk-modal-backdrop">
          <div class="rk-modal">
            <div class="rk-modal-head">
              <h4>Nueva playlist (DP-Boombox)</h4>
              <button type="button" class="rk-icon-btn" data-rk-modal="close"><span data-iconify="x"></span></button>
            </div>
            <div class="rk-modal-body">
              <label>NOMBRE DE LA PLAYLIST</label>
              <input type="text" id="rk-pl-name" class="rk-input" maxlength="50" placeholder="Ej. Noche de Tuning LS" autocomplete="off" />
              <p class="rk-hint">Se guardará en la base de datos compartida con tu altavoz DP-Boombox y generará un código para compartirla.</p>
            </div>
            <div class="rk-modal-foot">
              <button type="button" class="rk-btn" data-rk-modal="close">Cancelar</button>
              <button type="button" class="rk-btn rk-btn-primary" data-rk-action="submit-create-pl">Crear playlist</button>
            </div>
          </div>
        </div>
      `;
    }
    if (state.modal === "import_pl") {
      return `
        <div class="rk-modal-backdrop">
          <div class="rk-modal">
            <div class="rk-modal-head">
              <h4>Importar playlist por código</h4>
              <button type="button" class="rk-icon-btn" data-rk-modal="close"><span data-iconify="x"></span></button>
            </div>
            <div class="rk-modal-body">
              <label>CÓDIGO COMPARTIDO (8 CARACTERES)</label>
              <input type="text" id="rk-import-code" class="rk-input" maxlength="15" placeholder="Ej. X7B9K2M4" autocomplete="off" />
              <p class="rk-hint">Compatible con los códigos de playlist generados en DP-Boombox_v2.</p>
            </div>
            <div class="rk-modal-foot">
              <button type="button" class="rk-btn" data-rk-modal="close">Cancelar</button>
              <button type="button" class="rk-btn rk-btn-primary" data-rk-action="submit-import-pl">Importar</button>
            </div>
          </div>
        </div>
      `;
    }
    if (state.modal === "add_song") {
      return `
        <div class="rk-modal-backdrop">
          <div class="rk-modal">
            <div class="rk-modal-head">
              <h4>Añadir canción a la playlist</h4>
              <button type="button" class="rk-icon-btn" data-rk-modal="close"><span data-iconify="x"></span></button>
            </div>
            <div class="rk-modal-body">
              <label>ENLACE YOUTUBE / URL AUDIO</label>
              <input type="text" id="rk-song-url" class="rk-input" placeholder="https://youtu.be/... o https://www.youtube.com/watch?v=..." autocomplete="off" />
              <label style="margin-top:8px;">TÍTULO DE LA CANCIÓN</label>
              <input type="text" id="rk-song-title" class="rk-input" maxlength="140" placeholder="Ej. Nightcall" autocomplete="off" />
              <label style="margin-top:8px;">ARTISTA / AUTOR (OPCIONAL)</label>
              <input type="text" id="rk-song-author" class="rk-input" maxlength="48" placeholder="Ej. Kavinsky" autocomplete="off" />
            </div>
            <div class="rk-modal-foot">
              <button type="button" class="rk-btn" data-rk-modal="close">Cancelar</button>
              <button type="button" class="rk-btn rk-btn-primary" data-rk-action="submit-add-song">Guardar pista</button>
            </div>
          </div>
        </div>
      `;
    }
    return "";
  }

  function renderRockolaApp() {
    const root = document.getElementById("music-app");
    if (!root) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(root, renderRockolaAppInner);
    } else {
      renderRockolaAppInner();
    }
  }

  function renderRockolaAppInner() {
    const root = document.getElementById("music-app");
    if (!root) return;

    const cur = state.currentTrack;
    const curThumb = cur ? getThumbUrl(cur.url) : "";

    root.innerHTML = `
      <div class="rk-shell">
        <header class="rk-topbar">
          <div class="rk-brand">
            <div class="rk-brand-ico" data-iconify="music"></div>
            <div>
              <span class="rk-eyebrow">IFRUIT OS · AUDIO & DP-BOOMBOX_V2</span>
              <h2>Rockola <span class="rk-chip">${state.devices.hasBoombox ? `BOOMBOX ${state.devices.boomboxDistance}m` : "AURICULARES"}</span></h2>
            </div>
          </div>

          <div class="rk-device-switcher" role="tablist">
            <button type="button" class="rk-dev-btn ${state.activeDevice === "phone" ? "is-active" : ""}" data-rk-device="phone">
              <span data-iconify="music"></span>
              <span>Auriculares</span>
            </button>
            <button type="button" class="rk-dev-btn ${state.activeDevice === "boombox" ? "is-active" : ""}" data-rk-device="boombox">
              <span data-iconify="broadcast"></span>
              <span>Boombox${state.devices.hasBoombox ? ` (${state.devices.boomboxDistance}m)` : ""}</span>
            </button>
            <button type="button" class="rk-dev-btn ${state.activeDevice === "car" ? "is-active" : ""}" data-rk-device="car">
              <span data-iconify="compass"></span>
              <span>Coche${state.devices.inVehicle ? " · OK" : ""}</span>
            </button>
          </div>

          <div class="rk-top-actions">
            ${
              state.hasSpeakerItem
                ? `<button type="button" class="rk-btn rk-btn-sm" data-rk-action="place-boombox">
                    <span data-iconify="broadcast"></span>
                    <span>Colocar Boombox</span>
                  </button>`
                : ""
            }
            <button type="button" class="rk-btn rk-btn-sm" data-rk-modal="import_pl">
              <span>Importar código</span>
            </button>
            <button type="button" class="rk-btn rk-btn-primary rk-btn-sm" data-rk-modal="create_pl">
              <span data-iconify="plus"></span>
              <span>Nueva playlist</span>
            </button>
          </div>
        </header>

        <div class="rk-feedback" id="rk-feedback" ${state.feedback ? "" : "hidden"}>${esc(state.feedback)}</div>

        <div class="rk-workspace">
          <aside class="rk-sidebar">
            <div class="rk-side-section">
              <span class="rk-eyebrow">DESCUBRIR</span>
              <button type="button" class="rk-nav-item ${state.view === "radios" ? "is-active" : ""}" data-rk-view="radios">
                <span data-iconify="broadcast"></span>
                <span>Emisoras de Los Santos</span>
                <span class="rk-nav-count">${RADIO_STATIONS.length}</span>
              </button>
            </div>

            <div class="rk-side-section rk-side-playlists">
              <div class="rk-side-head">
                <span class="rk-eyebrow">PLAYLISTS DP-BOOMBOX</span>
                <span class="rk-chip">${state.playlists.length}</span>
              </div>
              <div class="rk-pl-list">
                ${
                  state.playlists.length
                    ? state.playlists
                        .map(
                          (pl) => `
                        <button type="button" class="rk-nav-item ${state.view === "playlist" && state.selectedPlaylistId === pl.id ? "is-active" : ""}" data-rk-open-pl="${pl.id}">
                          <span data-iconify="music"></span>
                          <span class="rk-nav-title">${esc(pl.name)}</span>
                          <span class="rk-nav-count">${pl.songs.length}</span>
                        </button>`
                        )
                        .join("")
                    : `<div class="rk-side-empty">Sin playlists guardadas aún.</div>`
                }
              </div>
            </div>

            <div class="rk-side-note">
              <strong>Vinculado a DP-Boombox_v2</strong><br/>
              Controla tus altavoces cercanos (hasta 18m) y comparte las mismas playlists SQL.
            </div>
          </aside>

          <main class="rk-main">
            ${renderMainContent()}
          </main>

          <aside class="rk-player-col">
            <div class="rk-deck-card">
              <span class="rk-eyebrow">REPRODUCIENDO EN · ${esc(getDeviceLabel(state.activeDevice).toUpperCase())}</span>

              <div class="rk-artwork ${state.isPlaying && !state.isPaused ? "is-live" : ""}">
                ${
                  curThumb
                    ? `<img src="${esc(curThumb)}" alt="Portada" />`
                    : `<div class="rk-artwork-placeholder" data-iconify="music"></div>`
                }
                ${
                  state.isPlaying && !state.isPaused
                    ? `<div class="rk-artwork-live-tag"><span class="rk-eq"><i></i><i></i><i></i></span> EN DIRECTO</div>`
                    : ""
                }
              </div>

              <div class="rk-now-meta">
                <strong>${esc(cur ? cur.name : "Sin pista seleccionada")}</strong>
                <span>${esc(cur ? cur.author : "Elige una emisora o pista de tu playlist")}</span>
              </div>

              <div class="rk-controls-row">
                <button type="button" class="rk-ctrl-btn ${state.shuffle ? "is-on" : ""}" data-rk-action="toggle-shuffle" title="Aleatorio">
                  <span data-iconify="share-forward"></span>
                </button>
                <button type="button" class="rk-ctrl-btn" data-rk-action="prev" title="Anterior">
                  <span data-iconify="arrow-left"></span>
                </button>
                <button type="button" class="rk-ctrl-play" data-rk-action="play-pause" title="Reproducir / Pausar">
                  <span>${state.isPlaying && !state.isPaused ? "❚❚" : "▶"}</span>
                </button>
                <button type="button" class="rk-ctrl-btn" data-rk-action="next" title="Siguiente">
                  <span data-iconify="arrow-up-right"></span>
                </button>
                <button type="button" class="rk-ctrl-btn" data-rk-action="stop" title="Detener">
                  <span>■</span>
                </button>
              </div>

              <div class="rk-vol-box">
                <div class="rk-vol-head">
                  <span class="rk-eyebrow">VOLUMEN</span>
                  <strong id="rk-vol-label">${state.volume}%</strong>
                </div>
                <input type="range" id="rk-vol-slider" class="rk-slider" min="0" max="100" value="${state.volume}" />
              </div>

              <div class="rk-device-info-box">
                <div><span>Altavoz cercano:</span> <strong>${state.devices.hasBoombox ? `Detectado (${state.devices.boomboxDistance}m)` : "Ninguno en 18m"}</strong></div>
                <div><span>Vehículo:</span> <strong>${state.devices.inVehicle ? esc(state.devices.vehicleName || state.devices.vehiclePlate) : "Fuera de vehículo"}</strong></div>
              </div>
            </div>
          </aside>
        </div>

        ${renderModal()}
      </div>
    `;

    if (typeof window.renderIconifyIcons === "function") {
      window.renderIconifyIcons(root);
    }
  }

  async function refreshAll() {
    const [boot, devs] = await Promise.all([
      nuiRockola("rockolaBootstrap"),
      nuiRockola("rockolaGetDevices"),
    ]);
    if (boot && boot.ok) {
      state.playlists = Array.isArray(boot.playlists) ? boot.playlists : [];
      state.hasSpeakerItem = Boolean(boot.hasSpeakerItem);
      state.boomboxStarted = Boolean(boot.boomboxStarted);
    }
    if (devs && typeof devs === "object") {
      state.devices = { ...state.devices, ...devs };
      if (state.devices.hasBoombox && !state.isPlaying) {
        state.activeDevice = "boombox";
      }
    }
    renderRockolaApp();
  }

  function bindRockolaOnce() {
    if (state.initialized) return;
    state.initialized = true;

    let volTimer = null;
    document.addEventListener("input", (e) => {
      const root = document.getElementById("music-app");
      if (!root || root.hidden) return;
      if (e.target?.id === "rk-vol-slider") {
        state.volume = Number(e.target.value) || 0;
        const lbl = document.getElementById("rk-vol-label");
        if (lbl) lbl.textContent = `${state.volume}%`;
        clearTimeout(volTimer);
        volTimer = setTimeout(() => {
          nuiRockola("rockolaControl", {
            action: "volume",
            device: state.activeDevice,
            volume: state.volume,
          });
        }, 90);
      }
    });

    document.addEventListener("click", async (e) => {
      const root = document.getElementById("music-app");
      if (!root || root.hidden) return;

      const devBtn = e.target.closest("[data-rk-device]");
      if (devBtn) {
        const target = devBtn.dataset.rkDevice;
        const devs = await nuiRockola("rockolaGetDevices");
        if (devs && typeof devs === "object") state.devices = { ...state.devices, ...devs };
        if (target === "boombox" && !state.devices.hasBoombox) {
          setFeedback("No hay ningún DP-Boombox colocado a menos de 18 metros.");
          renderRockolaApp();
          return;
        }
        if (target === "car" && !state.devices.inVehicle) {
          setFeedback("Sube a un vehículo para usar la radio del coche.");
          renderRockolaApp();
          return;
        }
        state.activeDevice = target;
        state.feedback = "";
        renderRockolaApp();
        return;
      }

      const viewBtn = e.target.closest("[data-rk-view]");
      if (viewBtn) {
        state.view = viewBtn.dataset.rkView;
        renderRockolaApp();
        return;
      }

      const openPl = e.target.closest("[data-rk-open-pl]");
      if (openPl) {
        state.selectedPlaylistId = Number(openPl.dataset.rkOpenPl);
        state.view = "playlist";
        renderRockolaApp();
        return;
      }

      const modalBtn = e.target.closest("[data-rk-modal]");
      if (modalBtn) {
        const m = modalBtn.dataset.rkModal;
        state.modal = m === "close" ? null : m;
        renderRockolaApp();
        return;
      }

      const copyCode = e.target.closest("[data-rk-copy-code]");
      if (copyCode) {
        const code = copyCode.dataset.rkCopyCode || "";
        if (typeof window.dpCopyToClipboard === "function") window.dpCopyToClipboard(code);
        setFeedback(`Código ${code} copiado al portapapeles.`);
        return;
      }

      const rmSong = e.target.closest("[data-rk-rm-song]");
      if (rmSong) {
        e.stopPropagation();
        const linkId = Number(rmSong.dataset.rkRmSong);
        const res = await nuiRockola("rockolaRemoveSong", {
          playlistId: state.selectedPlaylistId,
          linkId,
        });
        if (res && res.ok) {
          state.playlists = res.playlists || [];
          renderRockolaApp();
        }
        return;
      }

      const delPl = e.target.closest("[data-rk-del-pl]");
      if (delPl) {
        const pid = Number(delPl.dataset.rkDelPl);
        const res = await nuiRockola("rockolaDeletePlaylist", { playlistId: pid });
        if (res && res.ok) {
          state.playlists = res.playlists || [];
          state.selectedPlaylistId = null;
          state.view = "radios";
          renderRockolaApp();
        }
        return;
      }

      const playRadio = e.target.closest("[data-rk-play-radio]");
      if (playRadio) {
        const idx = Number(playRadio.dataset.rkPlayRadio);
        const st = RADIO_STATIONS[idx];
        if (st) await playTrack(st, RADIO_STATIONS, idx);
        return;
      }

      const playPlIdx = e.target.closest("[data-rk-play-pl-idx]");
      if (playPlIdx) {
        const pl = getSelectedPlaylist();
        const idx = Number(playPlIdx.dataset.rkPlayPlIdx);
        if (pl && pl.songs[idx]) {
          await playTrack(pl.songs[idx], pl.songs, idx);
        }
        return;
      }

      const act = e.target.closest("[data-rk-action]")?.dataset.rkAction;
      if (!act) return;

      if (act === "play-pause") {
        await togglePlayPause();
      } else if (act === "stop") {
        await stopPlayback();
      } else if (act === "prev") {
        await stepTrack(-1);
      } else if (act === "next") {
        await stepTrack(1);
      } else if (act === "toggle-shuffle") {
        state.shuffle = !state.shuffle;
        renderRockolaApp();
      } else if (act === "refresh-devices") {
        const devs = await nuiRockola("rockolaGetDevices");
        if (devs && typeof devs === "object") state.devices = { ...state.devices, ...devs };
        setFeedback(
          state.devices.hasBoombox
            ? `DP-Boombox detectado a ${state.devices.boomboxDistance}m.`
            : "No se detectó ningún DP-Boombox en un radio de 18 metros."
        );
        renderRockolaApp();
      } else if (act === "place-boombox") {
        await nuiRockola("rockolaPlaceBoombox");
      } else if (act === "play-direct-url") {
        const url = document.getElementById("rk-direct-url")?.value.trim() || "";
        if (!url) {
          setFeedback("Pega un enlace de YouTube o URL de audio primero.");
          return;
        }
        await playTrack(
          { id: "direct_" + Date.now(), name: "Reproducción directa", author: url.slice(0, 42), url },
          [],
          -1
        );
      } else if (act === "submit-create-pl") {
        const name = document.getElementById("rk-pl-name")?.value.trim() || "";
        const res = await nuiRockola("rockolaCreatePlaylist", { name });
        if (res && res.ok) {
          state.playlists = res.playlists || [];
          state.selectedPlaylistId = res.playlistId || null;
          state.view = "playlist";
          state.modal = null;
          state.feedback = "";
        } else {
          setFeedback(res?.message || "No se pudo crear la playlist.");
        }
        renderRockolaApp();
      } else if (act === "submit-import-pl") {
        const shareCode = document.getElementById("rk-import-code")?.value.trim() || "";
        const res = await nuiRockola("rockolaImportPlaylist", { shareCode });
        if (res && res.ok) {
          state.playlists = res.playlists || [];
          state.selectedPlaylistId = res.playlistId || null;
          state.view = "playlist";
          state.modal = null;
          state.feedback = "";
        } else {
          setFeedback(res?.message || "Código inválido.");
        }
        renderRockolaApp();
      } else if (act === "submit-add-song") {
        const url = document.getElementById("rk-song-url")?.value.trim() || "";
        const title = document.getElementById("rk-song-title")?.value.trim() || "";
        const author = document.getElementById("rk-song-author")?.value.trim() || "";
        const res = await nuiRockola("rockolaAddSong", {
          playlistId: state.selectedPlaylistId,
          url,
          title,
          author,
        });
        if (res && res.ok) {
          state.playlists = res.playlists || [];
          state.modal = null;
          state.feedback = "";
        } else {
          setFeedback(res?.message || "No se pudo añadir la pista.");
        }
        renderRockolaApp();
      }
    });
  }

  (window.DP_APP_HANDLERS ||= {}).music = async () => {
    bindRockolaOnce();
    if (typeof window.openAppScreen === "function") {
      window.openAppScreen("music");
    } else {
      const desktop = document.getElementById("desktop-screen");
      if (desktop) desktop.hidden = true;
      const root = document.getElementById("music-app");
      if (root) root.hidden = false;
    }
    renderRockolaApp();
    await refreshAll();
  };
})();
