// ============================================================================
// CÁMARAS DE SEGURIDAD MDT · RED DE VIDEOVIGILANCIA (UI / NUI)
// 4 categorías: Negocios (7), Vehículos (2), Instaladas (11) y Bodycam (9)
// ============================================================================
// TODO (Futuro sistema de cámaras de seguridad en tiempo real):
// 1. Conectar con el futuro recurso de cámaras con ítems (colocación / retirada
//    en el mundo) y con DP-PoliceJob (dashcams al sacar/guardar patrulla y
//    bodycams al activar/desactivar servicio).
// 2. Enviar desde cliente Lua un mensaje NUI periódico / reactivo:
//      SendNUIMessage({
//        action = 'mdtCamerasLiveSync',
//        data = {
//          business = { { id, name, location, distanceMeters, coords }, ... },
//          vehicles = { { id, name, plate, location, distanceMeters, coords }, ... },
//          installed = { { id, name, location, distanceMeters, coords }, ... },
//          bodycams = { { id, name, badge, grade, location, distanceMeters, coords }, ... },
//        }
//      })
//    de forma que al crearse/activarse una cámara, sacarse un patrulla o
//    desplegarse una cámara portátil, la lista y la distancia (GetEntityCoords)
//    se actualicen en tiempo real sin botón manual de actualizar ni añadir/borrar.
// 3. Al pulsar una tarjeta (cuando exista el visor real), lanzar callback NUI
//    `mdtOpenSecurityCamera` con `{ group, id }` para abrir la cámara en directo.
// ============================================================================
(function () {
  function getDemoCameras(isSheriff) {
    const corp = isSheriff ? "BCSD" : "LSPD";

    // 7 Cámaras de negocios
    const business = isSheriff
      ? [
          { id: "CAM-NEG-201", name: "Cámara 1 · Fleeca Paleto Bay", location: "Paleto Blvd · Acceso principal", distance: "13.24" },
          { id: "CAM-NEG-202", name: "Cámara 2 · 24/7 Route 68", location: "Route 68 · Caja registradora", distance: "14.37" },
          { id: "CAM-NEG-203", name: "Cámara 3 · Ammu-Nation Sandy", location: "Alhambra Dr · Mostrador armas", distance: "16.68" },
          { id: "CAM-NEG-204", name: "Cámara 4 · Licorería Grapeseed", location: "Grapeseed Main St · Entrada", distance: "19.42" },
          { id: "CAM-NEG-205", name: "Cámara 5 · Gasolinera Harmony", location: "Senora Fwy · Surtidores", distance: "26.37" },
          { id: "CAM-NEG-206", name: "Cámara 6 · 24/7 Chumash", location: "Great Ocean Hwy · Interior", distance: "26.38" },
          { id: "CAM-NEG-207", name: "Cámara 7 · Taller Beekers", location: "Paleto Blvd · Nave norte", distance: "29.65" },
        ]
      : [
          { id: "CAM-NEG-101", name: "Cámara 1 · Joyería Vangelico", location: "Portola Dr · Vitrina central", distance: "13.24" },
          { id: "CAM-NEG-102", name: "Cámara 2 · Fleeca Legion Square", location: "Vespucci Blvd · Hall acceso", distance: "14.37" },
          { id: "CAM-NEG-103", name: "Cámara 3 · 24/7 Innocence Blvd", location: "Innocence Blvd · Caja 01", distance: "16.68" },
          { id: "CAM-NEG-104", name: "Cámara 4 · Ammu-Nation Pillbox", location: "Adam's Apple Blvd · Galería", distance: "19.42" },
          { id: "CAM-NEG-105", name: "Cámara 5 · Pacific Standard Bank", location: "Vinewood Blvd · Bóveda ext.", distance: "26.37" },
          { id: "CAM-NEG-106", name: "Cámara 6 · Digital Den Mirror Park", location: "Mirror Park Blvd · Escaparate", distance: "26.38" },
          { id: "CAM-NEG-107", name: "Cámara 7 · LTD Gasolina Grove", location: "Grove St · Surtidores sur", distance: "29.65" },
        ];

    // 2 Cámaras de vehículos (dashcams de unidades activas del propio cuerpo)
    const vehicles = isSheriff
      ? [
          { id: "02JFV64L", name: "Moto del Sheriff", location: "Paleto Blvd · Sector Norte", distance: "42.15" },
          { id: "03HYL06L", name: "Camioneta del Sheriff", location: "Route 68 · Cruce Harmony", distance: "118.40" },
        ]
      : [
          { id: "02JFV64L", name: "Moto de la Policía", location: "Mission Row · Sinner St", distance: "42.15" },
          { id: "03HYL06L", name: "Patrulla Interceptor", location: "Vespucci Blvd · Legion Sq.", distance: "118.40" },
        ];

    // 11 Cámaras instaladas (fijas / desplegables con ítem en el futuro, con coordenadas reales para GPS)
    const installed = [
      { id: "619190", name: `Trasera Comisaría ${corp}`, coords: { x: 468.2, y: -1019.6 } },
      { id: "476962", name: `Principal Comisaría ${corp}`, coords: { x: 428.5, y: -981.2 } },
      { id: "582411", name: "Garaje Subterráneo", coords: { x: 452.1, y: -1001.4 } },
      { id: "391045", name: "Pasillo de Celdas", coords: { x: 461.8, y: -994.3 } },
      { id: "704218", name: "Helipuerto Azotea", coords: { x: 449.2, y: -981.3 } },
      { id: "845129", name: "Cruce Legion Square", coords: { x: 196.4, y: -935.1 } },
      { id: "912304", name: "Túnel Metro Pillbox", coords: { x: 263.8, y: -1204.5 } },
      { id: "267853", name: "Avenida Strawberry", coords: { x: 75.2, y: -1392.4 } },
      { id: "530941", name: "Paso Elevado La Mesa", coords: { x: 754.6, y: -1289.1 } },
      { id: "648217", name: "Puerto Terminal Sur", coords: { x: 892.3, y: -2940.7 } },
      { id: "779306", name: "Vía Férrea Cypress", coords: { x: 814.9, y: -2142.3 } },
    ];

    // 9 Cámaras Bodycam (agentes en servicio con cámara corporal activa)
    const bodycams = [
      { id: "BC-255", name: "Alessandro Vittorio", badge: "255", grade: "Comisionado", location: "Mission Row · Comisaría" },
      { id: "BC-905", name: "Mateo Silva", badge: "905", grade: "Capitán", location: "Vespucci Blvd · Patrulla" },
      { id: "BC-504", name: "Sofía Delgado", badge: "504", grade: "Teniente I", location: "Pillbox Hill · Control" },
      { id: "BC-312", name: "Marcus Vance", badge: "312", grade: "Sargento II", location: "Strawberry Ave · Perímetro" },
      { id: "BC-418", name: "Elena Morales", badge: "418", grade: "Detective II", location: "La Mesa · Seguimiento" },
      { id: "BC-127", name: "Carlos Navarro", badge: "127", grade: "Oficial III", location: "Legion Square · Tráfico" },
      { id: "BC-420", name: "Brayan Peralta", badge: "420", grade: "Oficial I", location: "Mirror Park · Ronda" },
      { id: "BC-027", name: "Marcus Pearce", badge: "027", grade: "Oficial I", location: "Del Perro · Costa" },
      { id: "BC-013", name: "Jorge Jalovenko", badge: "013", grade: "Teniente", location: "Vinewood Blvd · Apoyo" },
    ];

    return { business, vehicles, installed, bodycams };
  }

  window.DPMdtCameras = {
    render({ state, esc, ico }) {
      const jobName = String(state.account?.jobName || "police").toLowerCase();
      const isSheriff = jobName.includes("sheriff") || jobName.includes("bcso");

      // TODO (Futuro tiempo real): si llega `state.liveCameras`, usar esos datos reales
      const data = state.liveCameras || getDemoCameras(isSheriff);
      const business = Array.isArray(data.business) ? data.business : [];
      const vehicles = Array.isArray(data.vehicles) ? data.vehicles : [];
      const installed = Array.isArray(data.installed) ? data.installed : [];
      const bodycams = Array.isArray(data.bodycams) ? data.bodycams : [];

      return `
        <div class="jp-section-head">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="jp-head-icon">${ico("video")}</div>
            <div>
              <h2>Cámaras de seguridad</h2>
              <p>Red de videovigilancia en tiempo real · Negocios, patrullas, cámaras instaladas y bodycams</p>
            </div>
          </div>
        </div>

        <div class="jp-cam-grid-4">
          <!-- COLUMNA 1: CÁMARAS DE NEGOCIOS (Nombre, Dirección, Distancia) -->
          <div class="jp-cam-col">
            <div class="jp-cam-col-head">
              <span>CÁMARAS DE NEGOCIOS</span>
              <span class="jp-cam-col-count">${business.length}</span>
            </div>
            <div class="jp-cam-col-list">
              ${business
                .map(
                  (cam) => `
                <div class="jp-cam-card" data-jp-cam-group="business" data-jp-cam-id="${esc(cam.id)}">
                  <div class="jp-cam-icon">${ico("cctv-street")}</div>
                  <div class="jp-cam-copy">
                    <div class="jp-cam-title-row">
                      <strong>${esc(cam.name)}</strong>
                    </div>
                    <span class="jp-cam-loc">${esc(cam.location)}</span>
                    <span class="jp-cam-dist">${ico("map-pin")}<span>A ${esc(cam.distance)} metros</span></span>
                  </div>
                </div>
              `,
                )
                .join("")}
            </div>
          </div>

          <!-- COLUMNA 2: CÁMARAS DE VEHÍCULOS (Modelo del patrulla y Matrícula) -->
          <div class="jp-cam-col">
            <div class="jp-cam-col-head">
              <span>CÁMARAS DE VEHÍCULOS</span>
              <span class="jp-cam-col-count">${vehicles.length}</span>
            </div>
            <div class="jp-cam-col-list">
              ${vehicles
                .map(
                  (cam) => `
                <div class="jp-cam-card" data-jp-cam-group="vehicles" data-jp-cam-id="${esc(cam.id)}">
                  <div class="jp-cam-icon">${ico("dashcam-patrol")}</div>
                  <div class="jp-cam-copy" style="justify-content:center;gap:5px;">
                    <div class="jp-cam-title-row">
                      <strong>${esc(cam.name)}</strong>
                    </div>
                    <span class="jp-cam-id" style="align-self:flex-start;">${esc(cam.id)}</span>
                  </div>
                </div>
              `,
                )
                .join("")}
            </div>
          </div>

          <!-- COLUMNA 3: CÁMARAS INSTALADAS (ID establecido manualmente + botón marcar en GPS) -->
          <div class="jp-cam-col">
            <div class="jp-cam-col-head">
              <span>CÁMARAS INSTALADAS</span>
              <span class="jp-cam-col-count">${installed.length}</span>
            </div>
            <div class="jp-cam-col-list">
              ${installed
                .map(
                  (cam) => `
                <div class="jp-cam-card" data-jp-cam-group="installed" data-jp-cam-id="${esc(cam.id)}">
                  <div class="jp-cam-icon">${ico("cctv-installed")}</div>
                  <div class="jp-cam-copy" style="justify-content:center;gap:5px;">
                    <div class="jp-cam-title-row">
                      <strong>${esc(cam.name)}</strong>
                    </div>
                    <div class="jp-row" style="justify-content:space-between;gap:6px;">
                      <span class="jp-cam-id">#${esc(cam.id)}</span>
                      <button
                        type="button"
                        class="jp-btn is-sm"
                        style="padding:3px 7px;font-size:9.5px;"
                        data-jp-cam-gps-x="${esc(cam.coords?.x ?? 0)}"
                        data-jp-cam-gps-y="${esc(cam.coords?.y ?? 0)}"
                        data-jp-cam-gps-label="${esc(cam.name)}"
                        title="Marcar cámara en el GPS"
                      >${ico("map-pin")}<span>GPS</span></button>
                    </div>
                  </div>
                </div>
              `,
                )
                .join("")}
            </div>
          </div>

          <!-- COLUMNA 4: CÁMARAS BODYCAM (Nombre, Rango, Citizen/Placa, Dirección/Ubicación) -->
          <div class="jp-cam-col">
            <div class="jp-cam-col-head">
              <span>CÁMARAS BODYCAM</span>
              <span class="jp-cam-col-count">${bodycams.length}</span>
            </div>
            <div class="jp-cam-col-list">
              ${bodycams
                .map(
                  (cam) => `
                <div class="jp-cam-card" data-jp-cam-group="bodycams" data-jp-cam-id="${esc(cam.id)}">
                  <div class="jp-cam-icon">${ico("bodycam-unit")}</div>
                  <div class="jp-cam-copy">
                    <div class="jp-cam-title-row">
                      <strong>${esc(cam.name)}</strong>
                      <span class="jp-cam-id">#${esc(cam.badge)}</span>
                    </div>
                    <span class="jp-cam-loc">${esc(cam.grade)}</span>
                    <span class="jp-cam-dist">${ico("map-pin")}<span>${esc(cam.location)}</span></span>
                  </div>
                </div>
              `,
                )
                .join("")}
            </div>
          </div>
        </div>
      `;
    },
  };
})();
