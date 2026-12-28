// ==========================================
// GARAJE (garage) — Vinculado con DP-Garages · Entrega, GPS, Telemetría y Mando
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "garage",
  cat: "Vehículos",
  name: "Garaje",
  icon: "car-garage",
  c: ["#ffffff", "#d4d4dc"],
  desc: "Tus vehículos DP-Garages: ubicación, combustible, tuning, entrega y mando remoto",
  size: 300,
});

(() => {
  const MAP_CONFIG = { width: 11150, height: 13150, offsetX: 43.8, offsetY: 63.9 };

  const state = {
    initialized: false,
    vehicles: [],
    garages: [],
    deliveryFee: 750,
    transferFee: 500,
    filter: "all", // 'all' | 'stored' | 'out' | 'impound' | 'fav'
    search: "",
    selectedPlate: null,
    transferOpen: false,
    renameOpen: false,
    photoOpen: false,
    busy: false,
    feedback: "",
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clamp(v, min, max) {
    return Math.min(Math.max(v, min), max);
  }

  function gtaToCss(x, y) {
    return {
      left: clamp((Number(x || 0) / MAP_CONFIG.width) * 100 + MAP_CONFIG.offsetX, 4, 96),
      top: clamp((-Number(y || 0) / MAP_CONFIG.height) * 100 + MAP_CONFIG.offsetY, 4, 96),
    };
  }

  function getVehiclePhotoUrl(v) {
    if (v.customPhoto && v.customPhoto.trim()) return v.customPhoto.trim();
    const model = String(v.model || "").toLowerCase().trim();
    return model ? `https://cfx-nui-DP-Garages/html/images/${model}.png` : "";
  }

  window.dpGarageImgFallback = function (imgEl, modelRaw) {
    if (!imgEl) return;
    const model = String(modelRaw || "").toLowerCase().trim();
    const step = Number(imgEl.dataset.fbStep || 0);
    const chain = model
      ? [
          `https://cfx-nui-DP-Garages/html/images/${model}.png`,
          `https://cfx-nui-DP-Garages/html/images/${model}.webp`,
          `https://docs.fivem.net/vehicles/${model}.webp`,
        ]
      : [];
    // Saltamos la URL que acaba de fallar
    let nextStep = step;
    while (nextStep < chain.length && imgEl.src === chain[nextStep]) {
      nextStep++;
    }
    if (nextStep < chain.length) {
      imgEl.dataset.fbStep = String(nextStep + 1);
      imgEl.src = chain[nextStep];
    } else {
      imgEl.onerror = null;
      imgEl.style.display = "none";
      if (imgEl.nextElementSibling) imgEl.nextElementSibling.style.display = "flex";
    }
  };

  function stateLabel(st) {
    if (st === 1) return "EN GARAJE";
    if (st === 2) return "DEPÓSITO";
    return "EN LA CALLE";
  }

  async function nuiGarage(endpoint, payload = {}) {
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
      return { ok: false, message: "Sin conexión con DP-Garages." };
    }
  }

  function getFilteredVehicles() {
    const q = state.search.trim().toLowerCase();
    return state.vehicles.filter((v) => {
      if (state.filter === "stored" && v.state !== 1) return false;
      if (state.filter === "out" && v.state !== 0) return false;
      if (state.filter === "impound" && v.state !== 2) return false;
      if (state.filter === "fav" && !v.isFavorite) return false;
      if (q) {
        const hay = `${v.name} ${v.modelName} ${v.plate} ${v.brand} ${v.garageLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function getSelectedVehicle(filtered) {
    const found = filtered.find((v) => v.plate === state.selectedPlate);
    if (found) return found;
    return filtered[0] || state.vehicles[0] || null;
  }

  function renderDetail(v) {
    if (!v) {
      return `
        <div class="gar-empty">
          <div class="gar-empty-ico" data-iconify="car-garage"></div>
          <h3>Sin vehículos en esta vista</h3>
          <p>No tienes vehículos que coincidan con este filtro. Visita un concesionario o cambia el filtro superior.</p>
        </div>
      `;
    }

    const pos = gtaToCss(v.coordX, v.coordY);
    const zoom = 2.6;
    const mapStyle = `--gar-zoom:${zoom}; transform-origin:${pos.left}% ${pos.top}%; transform:translate(-${pos.left}%, -${pos.top}%) scale(${zoom});`;
    const photoUrl = getVehiclePhotoUrl(v);
    const t = v.tuning || {};

    return `
      <div class="gar-detail-scroll">
        <div class="gar-hero-grid">
          <div class="gar-photo-card">
            <div class="gar-photo-top">
              <div class="gar-tags">
                <span class="gar-badge gar-badge-solid">${esc(stateLabel(v.state))}</span>
                <span class="gar-badge gar-plate">${esc(v.plate)}</span>
                <span class="gar-badge">${esc(v.brand)}</span>
              </div>
              <div class="gar-photo-btns">
                <button type="button" class="gar-icon-btn ${v.isFavorite ? "is-active" : ""}" data-gar-action="toggle-fav" title="Favorito">
                  <span data-iconify="star"></span>
                </button>
                <button type="button" class="gar-icon-btn" data-gar-action="toggle-rename" title="Renombrar vehículo">
                  <span data-iconify="edit"></span>
                </button>
                <button type="button" class="gar-icon-btn" data-gar-action="toggle-photo" title="Cambiar foto">
                  <span data-iconify="camera"></span>
                </button>
              </div>
            </div>

            <div class="gar-photo-stage">
              <img src="${esc(photoUrl)}" alt="${esc(v.name)}" class="gar-veh-img" onerror="window.dpGarageImgFallback(this, '${esc(v.model)}')" />
              <div class="gar-veh-fallback" style="display:none;">
                <span data-iconify="car-garage"></span>
                <span>${esc(v.modelName)}</span>
              </div>
            </div>

            <div class="gar-photo-foot">
              <div>
                <h3>${esc(v.name)}</h3>
                <span class="gar-sub">${esc(v.modelName)} · ${esc(v.category)} · ${v.km.toLocaleString("es-ES")} km</span>
              </div>
              ${
                v.price > 0
                  ? `<div class="gar-val-box"><span>VALOR ESTIMADO</span><strong>$${v.price.toLocaleString("es-ES")}</strong></div>`
                  : ""
              }
            </div>

            ${
              state.renameOpen
                ? `<div class="gar-inline-form">
                    <input type="text" id="gar-rename-input" class="gar-input" maxlength="50" value="${esc(v.name)}" placeholder="Nombre personalizado..." autocomplete="off" />
                    <button type="button" class="gar-btn gar-btn-primary gar-btn-sm" data-gar-action="save-rename">Guardar</button>
                  </div>`
                : ""
            }
            ${
              state.photoOpen
                ? `<div class="gar-inline-form">
                    <input type="text" id="gar-photo-input" class="gar-input" maxlength="350" value="${esc(v.customPhoto)}" placeholder="URL de imagen (o usa Galería / Cámara)" autocomplete="off" />
                    <button type="button" class="gar-btn gar-btn-sm" data-gar-action="pick-photo-gal">Galería</button>
                    <button type="button" class="gar-btn gar-btn-sm" data-gar-action="pick-photo-cam">Cámara</button>
                    <button type="button" class="gar-btn gar-btn-primary gar-btn-sm" data-gar-action="save-photo">Aplicar</button>
                  </div>`
                : ""
            }
          </div>

          <div class="gar-map-card">
            <div class="gar-map-head">
              <div>
                <span class="gar-eyebrow">UBICACIÓN ACTUAL</span>
                <strong>${esc(v.garageLabel)}</strong>
              </div>
              <button type="button" class="gar-btn gar-btn-primary gar-btn-sm" data-gar-action="track-gps">
                <span data-iconify="compass"></span>
                <span>Marcar GPS</span>
              </button>
            </div>
            <div class="gar-map-viewport">
              <div class="gar-map-canvas" style="${mapStyle}">
                <img src="images/los_santos_map.webp" alt="Mapa" class="gar-map-img" draggable="false" />
                <div class="gar-map-pin" style="left:${pos.left}%;top:${pos.top}%;">
                  <span class="gar-map-pulse"></span>
                  <span class="gar-map-dot"></span>
                </div>
              </div>
              <div class="gar-map-coords">X ${Math.round(v.coordX)} · Y ${Math.round(v.coordY)}</div>
            </div>
          </div>
        </div>

        <div class="gar-mid-grid">
          <div class="gar-panel">
            <span class="gar-eyebrow">TELEMETRÍA Y ESTADO MECÁNICO</span>
            <div class="gar-meters">
              <div class="gar-meter">
                <div class="gar-meter-head"><span>Combustible</span><strong>${v.fuel}%</strong></div>
                <div class="gar-bar"><div class="gar-bar-fill" style="width:${v.fuel}%"></div></div>
              </div>
              <div class="gar-meter">
                <div class="gar-meter-head"><span>Motor</span><strong>${v.engine}%</strong></div>
                <div class="gar-bar"><div class="gar-bar-fill" style="width:${v.engine}%"></div></div>
              </div>
              <div class="gar-meter">
                <div class="gar-meter-head"><span>Carrocería</span><strong>${v.body}%</strong></div>
                <div class="gar-bar"><div class="gar-bar-fill" style="width:${v.body}%"></div></div>
              </div>
            </div>

            <div class="gar-tuning-grid">
              <div class="gar-tune-chip"><span>MOTOR</span><strong>Nv. ${t.engine || 0}</strong></div>
              <div class="gar-tune-chip"><span>FRENOS</span><strong>Nv. ${t.brakes || 0}</strong></div>
              <div class="gar-tune-chip"><span>TRANSM.</span><strong>Nv. ${t.transmission || 0}</strong></div>
              <div class="gar-tune-chip"><span>SUSPENS.</span><strong>Nv. ${t.suspension || 0}</strong></div>
              <div class="gar-tune-chip"><span>BLINDAJE</span><strong>Nv. ${t.armor || 0}</strong></div>
              <div class="gar-tune-chip"><span>TURBO</span><strong>${t.turbo ? "INSTALADO" : "NO"}</strong></div>
            </div>
          </div>

          <div class="gar-panel">
            <span class="gar-eyebrow">SERVICIOS Y CONTROL REMOTO</span>

            <div class="gar-actions-stack">
              ${
                v.state === 1
                  ? `<button type="button" class="gar-btn gar-btn-primary" data-gar-action="request-delivery" ${state.busy ? "disabled" : ""}>
                      <span data-iconify="send"></span>
                      <span>${state.busy ? "Enviando grúa..." : `Solicitar entrega a mi ubicación ($${state.deliveryFee})`}</span>
                    </button>
                    <button type="button" class="gar-btn" data-gar-action="toggle-transfer">
                      <span data-iconify="share-forward"></span>
                      <span>Transferir a otro garaje ($${state.transferFee})</span>
                    </button>`
                  : v.state === 2
                    ? `<div class="gar-impound-note">
                        Vehículo retenido en el <strong>Depósito Municipal</strong> (tasa: <strong>$${v.depotPrice}</strong>). Marca el GPS para acudir a retirarlo.
                      </div>`
                    : `<div class="gar-remote-grid">
                        <button type="button" class="gar-btn" data-gar-remote="lock"><span>Bloquear / Abrir</span></button>
                        <button type="button" class="gar-btn" data-gar-remote="engine"><span>Motor ON / OFF</span></button>
                        <button type="button" class="gar-btn" data-gar-remote="horn"><span>Claxon + Luces</span></button>
                        <button type="button" class="gar-btn" data-gar-remote="trunk"><span>Maletero</span></button>
                      </div>`
              }

              ${
                state.transferOpen && v.state === 1
                  ? `<div class="gar-transfer-box">
                      <span class="gar-eyebrow">SELECCIONA GARAJE DE DESTINO</span>
                      <div class="gar-transfer-list">
                        ${state.garages
                          .filter((g) => g.id !== v.garage)
                          .map(
                            (g) => `<button type="button" class="gar-transfer-opt" data-gar-transfer-to="${esc(g.id)}">${esc(g.label)}</button>`
                          )
                          .join("")}
                      </div>
                    </div>`
                  : ""
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderGarageApp() {
    const root = document.getElementById("garage-app");
    if (!root) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(root, renderGarageAppInner);
    } else {
      renderGarageAppInner();
    }
  }

  function renderGarageAppInner() {
    const root = document.getElementById("garage-app");
    if (!root) return;

    const filtered = getFilteredVehicles();
    const selected = getSelectedVehicle(filtered);
    if (selected && !state.selectedPlate) state.selectedPlate = selected.plate;

    const storedCnt = state.vehicles.filter((v) => v.state === 1).length;
    const outCnt = state.vehicles.filter((v) => v.state === 0).length;
    const impCnt = state.vehicles.filter((v) => v.state === 2).length;

    root.innerHTML = `
      <div class="gar-shell">
        <header class="gar-topbar">
          <div class="gar-brand">
            <div class="gar-brand-ico" data-iconify="car-garage"></div>
            <div>
              <span class="gar-eyebrow">IFRUIT OS · DP-GARAGES</span>
              <h2>Garaje <span class="gar-badge">${state.vehicles.length} vehículos</span></h2>
            </div>
          </div>

          <div class="gar-filter-tabs" role="tablist">
            <button type="button" class="gar-tab ${state.filter === "all" ? "is-active" : ""}" data-gar-filter="all">Todos (${state.vehicles.length})</button>
            <button type="button" class="gar-tab ${state.filter === "stored" ? "is-active" : ""}" data-gar-filter="stored">En garaje (${storedCnt})</button>
            <button type="button" class="gar-tab ${state.filter === "out" ? "is-active" : ""}" data-gar-filter="out">En calle (${outCnt})</button>
            <button type="button" class="gar-tab ${state.filter === "impound" ? "is-active" : ""}" data-gar-filter="impound">Depósito (${impCnt})</button>
            <button type="button" class="gar-tab ${state.filter === "fav" ? "is-active" : ""}" data-gar-filter="fav">Favoritos</button>
          </div>
        </header>

        <div class="gar-feedback" id="gar-feedback" ${state.feedback ? "" : "hidden"}>${esc(state.feedback)}</div>

        <div class="gar-workspace">
          <aside class="gar-list-col">
            <div class="gar-search-wrap">
              <span class="gar-search-ico" data-iconify="search"></span>
              <input type="text" id="gar-search-input" class="gar-input gar-search-input" placeholder="Buscar modelo, matrícula o garaje..." value="${esc(state.search)}" autocomplete="off" />
            </div>

            <div class="gar-list-scroll">
              ${
                filtered.length
                  ? filtered
                      .map((v) => {
                        const isSel = selected && selected.plate === v.plate;
                        return `
                          <button type="button" class="gar-list-card ${isSel ? "is-selected" : ""}" data-gar-select="${esc(v.plate)}">
                            <div class="gar-list-thumb">
                              <img src="${esc(getVehiclePhotoUrl(v))}" alt="" onerror="window.dpGarageImgFallback(this, '${esc(v.model)}')" />
                              <span class="gar-thumb-fallback" style="display:none;" data-iconify="car-garage"></span>
                            </div>
                            <div class="gar-list-info">
                              <div class="gar-list-top">
                                <strong>${esc(v.name)}</strong>
                                ${v.isFavorite ? `<span class="gar-fav-dot">★</span>` : ""}
                              </div>
                              <div class="gar-list-meta">
                                <span class="gar-plate-mini">${esc(v.plate)}</span>
                                <span>${esc(v.garageLabel)}</span>
                              </div>
                              <div class="gar-list-foot">
                                <span>${esc(stateLabel(v.state))}</span>
                                <span>Fuel ${v.fuel}%</span>
                              </div>
                            </div>
                          </button>`;
                      })
                      .join("")
                  : `<div class="gar-list-empty">No se encontraron vehículos.</div>`
              }
            </div>
          </aside>

          <main class="gar-main-col">
            ${renderDetail(selected)}
          </main>
        </div>
      </div>
    `;

    if (typeof window.renderIconifyIcons === "function") {
      window.renderIconifyIcons(root);
    }
  }

  async function loadGarage() {
    const res = await nuiGarage("garageBootstrap");
    if (res && res.ok) {
      state.vehicles = Array.isArray(res.vehicles) ? res.vehicles : [];
      state.garages = Array.isArray(res.garages) ? res.garages : [];
      state.deliveryFee = Number(res.deliveryFee) || 750;
      state.transferFee = Number(res.transferFee) || 500;
      if (!state.selectedPlate && state.vehicles.length) {
        state.selectedPlate = state.vehicles[0].plate;
      }
      if (res.toast) state.feedback = res.toast;
    }
    renderGarageApp();
  }

  function bindGarageOnce() {
    if (state.initialized) return;
    state.initialized = true;

    document.addEventListener("input", (e) => {
      const root = document.getElementById("garage-app");
      if (!root || root.hidden) return;
      if (e.target?.id === "gar-search-input") {
        state.search = e.target.value || "";
        const pos = e.target.selectionStart;
        renderGarageApp();
        const inp = document.getElementById("gar-search-input");
        if (inp) {
          inp.focus();
          inp.setSelectionRange(pos, pos);
        }
      }
    });

    document.addEventListener("click", async (e) => {
      const root = document.getElementById("garage-app");
      if (!root || root.hidden) return;

      const fBtn = e.target.closest("[data-gar-filter]");
      if (fBtn) {
        state.filter = fBtn.dataset.garFilter;
        state.transferOpen = false;
        renderGarageApp();
        return;
      }

      const selBtn = e.target.closest("[data-gar-select]");
      if (selBtn) {
        state.selectedPlate = selBtn.dataset.garSelect;
        state.transferOpen = false;
        state.renameOpen = false;
        state.photoOpen = false;
        state.feedback = "";
        renderGarageApp();
        return;
      }

      const filtered = getFilteredVehicles();
      const cur = getSelectedVehicle(filtered);

      const remBtn = e.target.closest("[data-gar-remote]");
      if (remBtn && cur) {
        const res = await nuiGarage("garageRemoteAction", {
          plate: cur.plate,
          action: remBtn.dataset.garRemote,
        });
        state.feedback = res?.message || "Acción remota ejecutada.";
        renderGarageApp();
        return;
      }

      const trTo = e.target.closest("[data-gar-transfer-to]");
      if (trTo && cur) {
        const res = await nuiGarage("garageTransfer", {
          plate: cur.plate,
          targetGarage: trTo.dataset.garTransferTo,
        });
        if (res && res.ok) {
          state.vehicles = res.vehicles || state.vehicles;
          state.transferOpen = false;
          state.feedback = res.toast || "Vehículo transferido.";
        } else {
          state.feedback = res?.message || "No se pudo transferir.";
        }
        renderGarageApp();
        return;
      }

      const act = e.target.closest("[data-gar-action]")?.dataset.garAction;
      if (!act) return;

      if (act === "refresh") {
        state.feedback = "";
        await loadGarage();
      } else if (act === "toggle-fav" && cur) {
        const res = await nuiGarage("garageToggleFavorite", { plate: cur.plate, favorite: !cur.isFavorite });
        if (res && res.ok) state.vehicles = res.vehicles || state.vehicles;
        renderGarageApp();
      } else if (act === "toggle-rename") {
        state.renameOpen = !state.renameOpen;
        state.photoOpen = false;
        renderGarageApp();
      } else if (act === "toggle-photo") {
        state.photoOpen = !state.photoOpen;
        state.renameOpen = false;
        renderGarageApp();
      } else if (act === "toggle-transfer") {
        state.transferOpen = !state.transferOpen;
        renderGarageApp();
      } else if (act === "save-rename" && cur) {
        const name = document.getElementById("gar-rename-input")?.value.trim() || "";
        const res = await nuiGarage("garageRename", { plate: cur.plate, name });
        if (res && res.ok) {
          state.vehicles = res.vehicles || state.vehicles;
          state.renameOpen = false;
          state.feedback = "Nombre del vehículo actualizado.";
        } else {
          state.feedback = res?.message || "Nombre no válido.";
        }
        renderGarageApp();
      } else if (act === "pick-photo-gal" && cur) {
        window.DPPhoneOpenGalleryPicker?.(
          (url) => {
            const inp = document.getElementById("gar-photo-input");
            if (inp && url) inp.value = url;
          },
          { title: "Foto del vehículo · Mi Galería", imagesOnly: true },
        );
      } else if (act === "pick-photo-cam" && cur) {
        window.DPPhoneOpenCameraForCallback?.(
          (res) => {
            const inp = document.getElementById("gar-photo-input");
            if (inp && res?.url) inp.value = res.url;
          },
          { mode: "photo" },
        );
      } else if (act === "save-photo" && cur) {
        const photoUrl = document.getElementById("gar-photo-input")?.value.trim() || "";
        const res = await nuiGarage("garageSetPhoto", { plate: cur.plate, photoUrl });
        if (res && res.ok) {
          state.vehicles = res.vehicles || state.vehicles;
          state.photoOpen = false;
          state.feedback = "Foto del vehículo actualizada.";
        }
        renderGarageApp();
      } else if (act === "track-gps" && cur) {
        const res = await nuiGarage("garageTrackGps", {
          plate: cur.plate,
          x: cur.coordX,
          y: cur.coordY,
        });
        if (res && res.ok && res.live) {
          cur.coordX = res.x;
          cur.coordY = res.y;
          state.feedback = "Posición en tiempo real marcada en tu GPS.";
        } else if (res && res.ok) {
          state.feedback = `Garaje "${cur.garageLabel}" marcado en tu GPS.`;
        } else {
          state.feedback = res?.message || "No se pudo marcar en el GPS.";
        }
        renderGarageApp();
      } else if (act === "request-delivery" && cur) {
        state.busy = true;
        renderGarageApp();
        const res = await nuiGarage("garageRequestDelivery", { plate: cur.plate });
        state.busy = false;
        if (res && res.ok) {
          state.vehicles = res.vehicles || state.vehicles;
          state.feedback = res.toast || "Vehículo entregado cerca de ti.";
        } else {
          state.feedback = res?.message || "No se pudo solicitar la entrega.";
        }
        renderGarageApp();
      }
    });
  }

  (window.DP_APP_HANDLERS ||= {}).garage = async () => {
    bindGarageOnce();
    if (typeof window.openAppScreen === "function") {
      window.openAppScreen("garage");
    } else {
      const desktop = document.getElementById("desktop-screen");
      if (desktop) desktop.hidden = true;
      const root = document.getElementById("garage-app");
      if (root) root.hidden = false;
    }
    state.feedback = "";
    renderGarageApp();
    await loadGarage();
  };
})();
