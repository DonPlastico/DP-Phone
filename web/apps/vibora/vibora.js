/* HTML templates moved from index.html. */
(() => {
  const snake_app_root = document.getElementById("snake-app");
  if (!snake_app_root) throw new Error("Missing HTML root #snake-app");
  snake_app_root.innerHTML = [
    '          <div class="snake-logo-screen" id="snake-logo-screen">',
    '            <div class="snake-home-left">',
    '              <div class="snake-logo-icon" data-iconify="emojione-monotone:snake"></div>',
    '              <h1 class="snake-title">Víbora</h1>',
    '              <p class="snake-desc">',
    "                El clásico arcade de la serpiente para matar el rato en guardia.",
    "              </p>",
    "",
    '              <div class="snake-main-buttons">',
    '                <button class="snake-btn-play" id="snake-btn-play">Jugar</button>',
    '                <button class="snake-btn-options" id="snake-btn-options">Opciones</button>',
    "              </div>",
    "            </div>",
    "",
    '            <div class="snake-home-right" id="snake-ranking-panel">',
    "              <button",
    '                id="snake-toggle-panel-btn"',
    '                class="snake-toggle-panel-btn"',
    '                title="Ranking">',
    '                <span class="ui-icon" data-iconify="chevron-left"></span>',
    "              </button>",
    "",
    '              <div class="snake-ranking-sidebar">',
    '                <div class="snake-ranking-sidebar-header">',
    '                  <span class="ui-icon" data-iconify="flame"></span>',
    "                  <h2>Ranking Global</h2>",
    "                </div>",
    '                <div class="snake-ranking-content" id="snake-ranking-content">',
    '                  <div class="snake-ranking-loading">Cargando ranking...</div>',
    "                </div>",
    "              </div>",
    "            </div>",
    "          </div>",
    "",
    '          <div class="snake-options-screen" id="snake-options-screen" hidden>',
    '            <div class="snake-options-header">',
    '              <div class="snake-options-brand">',
    '                <span class="dp-app-brand-badge"><span class="ui-icon" data-iconify="adjustments-horizontal"></span></span>',
    '                <div>',
    '                  <span class="snake-options-eyebrow">IFRUIT OS · VÍBORA</span>',
    "                  <h2>Opciones</h2>",
    "                </div>",
    "              </div>",
    '              <button class="snake-btn-back" id="snake-btn-back-options">',
    '                <span class="ui-icon" data-iconify="chevron-left"></span> Volver',
    "              </button>",
    "            </div>",
    "",
    '            <div class="snake-options-scroll">',
    '              <div class="snake-options-grid">',
    '                <div class="snake-options-col">',
    '                  <div class="snake-option-group">',
    '                    <div class="snake-option-header">',
    "                      <label>Dificultad / Velocidad</label>",
    '                      <div class="snake-tooltip-trigger">',
    '                        <span class="ui-icon" data-iconify="info-circle"></span>',
    '                        <div class="snake-tooltip">',
    "                          Para que tu récord cuente en el Ranking Global, debes jugar en",
    "                          <strong>Difícil</strong>.",
    "                        </div>",
    "                      </div>",
    "                    </div>",
    '                    <div class="snake-radio-group" id="snake-speed-group">',
    '                      <button class="snake-radio-btn" data-speed="150">Fácil</button>',
    '                      <button class="snake-radio-btn active" data-speed="120">Normal</button>',
    '                      <button class="snake-radio-btn" data-speed="80">Difícil</button>',
    "                    </div>",
    "                  </div>",
    "",
    '                  <div class="snake-option-group">',
    '                    <div class="snake-option-header">',
    "                      <label>Modo de juego</label>",
    '                      <div class="snake-tooltip-trigger">',
    '                        <span class="ui-icon" data-iconify="info-circle"></span>',
    '                        <div class="snake-tooltip">',
    "                          Para que tu récord cuente en el Ranking Global, debes jugar",
    "                          <strong>Con paredes</strong>.",
    "                        </div>",
    "                      </div>",
    "                    </div>",
    '                    <div class="snake-radio-group" id="snake-mode-group">',
    '                      <button class="snake-radio-btn active" data-mode="wrap">Infinito</button>',
    '                      <button class="snake-radio-btn" data-mode="walls">Con paredes</button>',
    "                    </div>",
    "                  </div>",
    "                </div>",
    "",
    '                <div class="snake-options-col">',
    '                  <div class="snake-option-group">',
    '                    <div class="snake-option-header">',
    "                      <label>Tamaño del tablero</label>",
    '                      <div class="snake-tooltip-trigger">',
    '                        <span class="ui-icon" data-iconify="info-circle"></span>',
    '                        <div class="snake-tooltip">',
    "                          Para que tu récord cuente en el Ranking Global, debes jugar en",
    "                          <strong>Colosal</strong>.",
    "                        </div>",
    "                      </div>",
    "                    </div>",
    '                    <div class="snake-radio-group" id="snake-size-group">',
    '                      <button class="snake-radio-btn" data-size="25">Pequeño</button>',
    '                      <button class="snake-radio-btn active" data-size="20">Normal</button>',
    '                      <button class="snake-radio-btn" data-size="15">Grande</button>',
    '                      <button class="snake-radio-btn" data-size="30">Colosal</button>',
    "                    </div>",
    "                  </div>",
    "",
    '                  <div class="snake-colors-row">',
    '                    <div class="snake-option-group">',
    "                      <label>Color de la bola</label>",
    '                      <div class="snake-color-group" id="snake-food-color-group">',
    "                        <button",
    '                          class="snake-color-btn active"',
    '                          data-color="#ff5a52"',
    '                          data-dp-style="dp-vibora-background-ff5a52"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#ffa500"',
    '                          data-dp-style="dp-vibora-background-ffa500"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#ffea00"',
    '                          data-dp-style="dp-vibora-background-ffea00"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#8be36a"',
    '                          data-dp-style="dp-vibora-background-8be36a"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#5a9eff"',
    '                          data-dp-style="dp-vibora-background-5a9eff"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#c48bff"',
    '                          data-dp-style="dp-vibora-background-c48bff"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#ffffff"',
    '                          data-dp-style="dp-vibora-background-ffffff"></button>',
    "                      </div>",
    "                    </div>",
    "",
    '                    <div class="snake-color-separator">|</div>',
    "",
    '                    <div class="snake-option-group">',
    "                      <label>Color de la Víbora</label>",
    '                      <div class="snake-color-group" id="snake-snake-color-group">',
    "                        <button",
    '                          class="snake-color-btn active"',
    '                          data-color="#8be36a"',
    '                          data-dp-style="dp-vibora-background-8be36a"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#5a9eff"',
    '                          data-dp-style="dp-vibora-background-5a9eff"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#ffa500"',
    '                          data-dp-style="dp-vibora-background-ffa500"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#ff5a52"',
    '                          data-dp-style="dp-vibora-background-ff5a52"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#c48bff"',
    '                          data-dp-style="dp-vibora-background-c48bff"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#00ffff"',
    '                          data-dp-style="dp-vibora-background-00ffff"></button>',
    "                        <button",
    '                          class="snake-color-btn"',
    '                          data-color="#ff0000"',
    '                          data-dp-style="dp-vibora-background-ff0000"></button>',
    "                      </div>",
    "                    </div>",
    "                  </div>",
    "                </div>",
    "              </div>",
    "",
    '              <div class="snake-unlock-section">',
    '                <div class="snake-unlock-header">',
    "                  <label>Aspectos de Temporada</label>",
    '                  <div class="snake-tooltip-trigger">',
    '                    <span class="ui-icon" data-iconify="info-circle"></span>',
    '                    <div class="snake-tooltip" data-dp-style="dp-vibora-width-280px">',
    '                      <h4 class="snake-tooltip-title">Recompensas de Temporada</h4>',
    '                      <p class="snake-tooltip-text">',
    "                        Se reparten a final de mes dependiendo de tu posición en el ranking",
    "                        global:",
    "                      </p>",
    '                      <div class="snake-tooltip-list">',
    '                        <div class="snake-tooltip-item">',
    '                          <span class="snake-tooltip-badge top-1" title="TOP 1 y 2">',
    '                            <span class="ui-icon" data-iconify="at-icons:medal-1st"></span>',
    "                          </span>",
    "                          <span",
    "                            >Ganan <strong>3 recompensas</strong> aleatorias de su tier.</span",
    "                          >",
    "                        </div>",
    '                        <div class="snake-tooltip-item">',
    '                          <span class="snake-tooltip-badge top-3" title="TOP 3">',
    '                            <span class="ui-icon" data-iconify="at-icons:medal-3rd"></span>',
    "                          </span>",
    "                          <span>Gana <strong>2 recompensas</strong> aleatorias.</span>",
    "                        </div>",
    '                        <div class="snake-tooltip-item">',
    '                          <span class="snake-tooltip-badge normal">TOP 4+</span>',
    "                          <span",
    "                            >Gana <strong>1 recompensa</strong> con un 0.00001% de probabilidad",
    "                            de ser rara.</span",
    "                          >",
    "                        </div>",
    "                      </div>",
    "                    </div>",
    "                  </div>",
    "                </div>",
    '                <div class="snake-unlock-controls">',
    '                  <div class="snake-unlock-filters" id="snake-cosmetic-filters">',
    '                    <button type="button" class="snake-cos-filter active" data-cos-slot="all">Todos</button>',
    '                    <button type="button" class="snake-cos-filter" data-cos-slot="skin">Serpiente</button>',
    '                    <button type="button" class="snake-cos-filter" data-cos-slot="trail">Estela</button>',
    '                    <button type="button" class="snake-cos-filter" data-cos-slot="map">Mapa</button>',
    '                    <button type="button" class="snake-cos-filter" data-cos-slot="food">Bola</button>',
    '                    <button type="button" class="snake-cos-filter" data-cos-slot="accessory">Accesorio</button>',
    '                    <button type="button" class="snake-cos-filter" data-cos-slot="effect">Efecto</button>',
    '                  </div>',
    '                  <button type="button" class="snake-cos-clear-btn" id="snake-cos-clear-btn">Quitar todo</button>',
    '                </div>',
    '                <div class="snake-preview-strip">',
    '                  <canvas id="snake-cosmetic-preview" width="440" height="96"></canvas>',
    '                  <div class="snake-preview-meta">',
    '                    <span class="snake-preview-eyebrow">VISTA PREVIA EN VIVO</span>',
    '                    <strong id="snake-preview-equipped-text">Sin aspectos equipados</strong>',
    '                    <span class="snake-preview-hint">Haz clic en cualquier aspecto desbloqueado para equiparlo y ver su efecto al instante.</span>',
    '                  </div>',
    '                </div>',
    '                <div class="snake-unlock-grid" id="snake-unlock-grid"></div>',
    "              </div>",
    "            </div>",
    "          </div>",
    "",
    '          <div class="snake-modal-overlay" id="snake-register-modal" hidden>',
    '            <div class="snake-modal">',
    '              <div class="snake-modal-header">',
    '                <span class="ui-icon" data-iconify="user-filled"></span>',
    "                <h3>Crea tu Usuario</h3>",
    "              </div>",
    '              <p class="snake-modal-desc">',
    "                Para guardar tus récords y aparecer en el ranking, necesitas un nombre de",
    "                usuario. No se permiten espacios.",
    "              </p>",
    "",
    "              <input",
    '                type="text"',
    '                id="snake-register-input"',
    '                placeholder="Ej: SnakeMaster99"',
    '                autocomplete="off"',
    '                maxlength="15" />',
    '              <div id="snake-register-error" class="snake-modal-error" hidden></div>',
    "",
    '              <div class="snake-modal-actions">',
    '                <button class="snake-btn-cancel" id="snake-btn-cancel-register">',
    "                  Cancelar",
    "                </button>",
    '                <button class="snake-btn-confirm" id="snake-btn-confirm-register">',
    "                  Crear",
    "                </button>",
    "              </div>",
    "            </div>",
    "          </div>",
    "",
    '          <div class="snake-game-screen" id="snake-game-screen" hidden>',
    '            <div class="snake-header">',
    '              <span class="snake-score">',
    '                PUNTOS: <strong id="snake-score-val">0</strong>',
    "              </span>",
    '              <span class="snake-record">',
    '                RÉCORD: <strong id="snake-highscore-val">0</strong>',
    "              </span>",
    "",
    '              <button class="snake-btn-exit" id="snake-btn-exit">',
    '                <span class="ui-icon" data-iconify="log-out"></span> Salir',
    "              </button>",
    "            </div>",
    '            <div class="snake-canvas-wrapper">',
    '              <canvas id="snake-canvas"></canvas>',
    '              <div class="snake-gameover" id="snake-gameover" hidden>',
    "                <h2>FIN DEL JUEGO</h2>",
    '                <p>Puntuación: <span id="snake-final-score">0</span></p>',
    '                <button class="snake-btn-play" id="snake-btn-restart">Reintentar</button>',
    '                <button class="snake-btn-options" id="snake-btn-go-options">Opciones</button>',
    "              </div>",
    "            </div>",
    "          </div>",
    "        ",
  ].join("\n");
})();

// ==========================================
// VÍBORA (snake)
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "snake",
  cat: "Juegos",
  name: "Víbora",
  icon: "emojione-monotone:snake",
  c: ["#8be36a", "#2e9a2f"],
  desc: "El clásico arcade de la serpiente para matar el rato en guardia",
  size: 185, // ~185 MB
});

// Blanco/Gris por defecto
let snakeFoodColor = localStorage.getItem("snakeFoodColor") || "#ffffff";
let snakeBodyColor = localStorage.getItem("snakeBodyColor") || "#d0d0d0";
let snakeGameMode = localStorage.getItem("snakeGameMode") || "wrap"; // "wrap" o "walls"

function isSnakeRunning() {
  const app = document.getElementById("snake-app");
  const game = document.getElementById("snake-game-screen");
  return !!app && !app.hidden && !!game && !game.hidden;
}
if (window.MutationObserver) {
  const snakeObserver = new MutationObserver(() => reportTypingFocus());
  ["snake-app", "snake-game-screen"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) snakeObserver.observe(el, { attributes: true, attributeFilter: ["hidden"] });
  });
}

// ==========================================
// LÓGICA DEL JUEGO VÍBORA (SNAKE)
// ==========================================
const snakeApp = document.getElementById("snake-app");
const snakeLogoScreen = document.getElementById("snake-logo-screen");
const snakeGameScreen = document.getElementById("snake-game-screen");
const snakeCanvas = document.getElementById("snake-canvas");
const snakeCtx = snakeCanvas.getContext("2d");
const snakeScoreVal = document.getElementById("snake-score-val");
const snakeHighscoreVal = document.getElementById("snake-highscore-val");
const snakeGameover = document.getElementById("snake-gameover");
const snakeFinalScore = document.getElementById("snake-final-score");

function hydrateSnakeIcons(root = snakeApp) {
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

hydrateSnakeIcons(snakeApp);
window.addEventListener("DOMContentLoaded", () => hydrateSnakeIcons(snakeApp), { once: true });
window.addEventListener("load", () => hydrateSnakeIcons(snakeApp), { once: true });

let GRID_SIZE = 15;
let TILE_COUNT_X = 20;
let TILE_COUNT_Y = 20;
let snakeSpeed = 120;
let snakeSize = 20;
let snakeUser = null;

let snake = [];
let food = { x: 0, y: 0 };
let dx = 0,
  dy = 0;
let score = 0;
let highscore = parseInt(localStorage.getItem("snakeHighscore") || "0");
let gameLoopSpeed = 120;

snakeHighscoreVal.textContent = highscore;

function resizeSnakeCanvas() {
  const wrapper = snakeCanvas.parentElement;
  if (!wrapper) return;

  const width = wrapper.clientWidth || 300;
  const height = wrapper.clientHeight || 300;

  snakeCanvas.width = width;
  snakeCanvas.height = height;

  // --- LÓGICA DE TAMAÑOS ---
  // A más celdas, más pequeños son los cuadrados.
  // 15 -> Grande (pocas celdas, celdas grandes)
  // 20 -> Normal
  // 25 -> Pequeño (muchas celdas, celdas pequeñas)
  // 30 -> Colosal (muchísimas celdas, celdas diminutas)

  let targetCells = 20; // Por defecto Normal
  if (snakeSize === 15)
    targetCells = 12; // Grande
  else if (snakeSize === 25)
    targetCells = 25; // Pequeño
  else if (snakeSize === 30) targetCells = 40; // Colosal (¡Muchos cuadrados!)

  GRID_SIZE = Math.floor(Math.min(width, height) / targetCells);
  TILE_COUNT_X = Math.floor(width / GRID_SIZE);
  TILE_COUNT_Y = Math.floor(height / GRID_SIZE);

  if (snake.length > 0) {
    drawSnake();
  }
}

// Llamar a resize al cambiar el tamaño de la ventana
window.addEventListener("resize", () => {
  if (!snakeGameScreen.hidden) {
    resizeSnakeCanvas();
  }
});

function initSnakeGame() {
  hydrateSnakeIcons(snakeApp);
  // Recargar configuración por si cambió en opciones
  snakeSpeed = parseInt(localStorage.getItem("snakeSpeed") || "120");
  snakeSize = parseInt(localStorage.getItem("snakeSize") || "20");
  gameLoopSpeed = snakeSpeed;

  snakeFoodColor = localStorage.getItem("snakeFoodColor") || "#ff5a52";
  snakeBodyColor = localStorage.getItem("snakeBodyColor") || "#8be36a";
  snakeGameMode = localStorage.getItem("snakeGameMode") || "wrap";

  // Redimensionar lienzo para que ocupe todo el hueco
  resizeSnakeCanvas();

  // Centrar serpiente
  const startX = Math.floor(TILE_COUNT_X / 2);
  const startY = Math.floor(TILE_COUNT_Y / 2);

  snake = [
    { x: startX, y: startY },
    { x: startX - 1, y: startY },
    { x: startX - 2, y: startY },
  ];
  dx = 1;
  dy = 0;
  score = 0;
  snakeScoreVal.textContent = score;
  snakeGameover.hidden = true;
  nui("snakeStart").catch(() => {}); // el servidor cronometra la partida (anti-trampas)

  generateFood();

  if (window.snakeInterval) clearInterval(window.snakeInterval);
  window.snakeInterval = setInterval(gameTick, gameLoopSpeed);
}

function generateFood() {
  food = {
    x: Math.floor(Math.random() * TILE_COUNT_X),
    y: Math.floor(Math.random() * TILE_COUNT_Y),
  };
  for (let segment of snake) {
    if (segment.x === food.x && segment.y === food.y) {
      return generateFood();
    }
  }
}

function gameTick() {
  const head = { x: snake[0].x + dx, y: snake[0].y + dy };

  if (snakeGameMode === "walls") {
    // Si el modo es con paredes, morimos al chocar
    if (head.x < 0 || head.x >= TILE_COUNT_X || head.y < 0 || head.y >= TILE_COUNT_Y) {
      return gameOver();
    }
  } else {
    // Modo Infinito (wrap): Si sale por un lado, entra por el otro
    if (head.x >= TILE_COUNT_X) head.x = 0;
    if (head.x < 0) head.x = TILE_COUNT_X - 1;
    if (head.y >= TILE_COUNT_Y) head.y = 0;
    if (head.y < 0) head.y = TILE_COUNT_Y - 1;
  }

  // Colisión con sí misma
  for (let i = 0; i < snake.length; i++) {
    if (head.x === snake[i].x && head.y === snake[i].y) {
      return gameOver();
    }
  }

  const tail = snake[snake.length - 1];
  snake.unshift(head);

  // Guardamos estela de movimiento para efectos de Temporada
  if (tail && snakeEquippedCosmetics.trail) {
    snakeTrailHistory.unshift({ x: tail.x, y: tail.y, life: 1.0 });
    if (snakeTrailHistory.length > 14) snakeTrailHistory.pop();
  }
  for (let i = snakeTrailHistory.length - 1; i >= 0; i--) {
    snakeTrailHistory[i].life -= 0.11;
    if (snakeTrailHistory[i].life <= 0) snakeTrailHistory.splice(i, 1);
  }

  // ¿Comió?
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    snakeScoreVal.textContent = score;
    generateFood();

    // Acelerar un poco el juego cada 50 puntos
    if (score % 50 === 0 && gameLoopSpeed > 60) {
      gameLoopSpeed -= 5;
      clearInterval(window.snakeInterval);
      window.snakeInterval = setInterval(gameTick, gameLoopSpeed);
    }
  } else {
    snake.pop();
  }

  snakeAnimTick += 1;
  drawSnake();
}

// ==========================================================
// CATÁLOGO Y RENDERIZADOR DE ASPECTOS DE TEMPORADA (30 REALES)
// ==========================================================
const SNAKE_COSMETICS_CATALOG = [
  { id: "trail_fire", name: "Estela de Fuego", slot: "trail", slotLabel: "Estela", rarity: "Épico" },
  { id: "map_space", name: "Mapa Espacial", slot: "map", slotLabel: "Mapa", rarity: "Épico" },
  { id: "skin_gold", name: "Serpiente Dorada", slot: "skin", slotLabel: "Serpiente", rarity: "Legendario" },
  { id: "food_crystal", name: "Bola de Cristal", slot: "food", slotLabel: "Bola", rarity: "Raro" },
  { id: "acc_laser", name: "Ojos Láser", slot: "accessory", slotLabel: "Accesorio", rarity: "Épico" },
  { id: "fx_neon", name: "Modo Neón", slot: "effect", slotLabel: "Efecto", rarity: "Épico" },
  { id: "map_matrix", name: "Fondo Matrix", slot: "map", slotLabel: "Mapa", rarity: "Legendario" },
  { id: "acc_crown", name: "Corona Real", slot: "accessory", slotLabel: "Accesorio", rarity: "Legendario" },
  { id: "food_football", name: "Balón de Fútbol", slot: "food", slotLabel: "Bola", rarity: "Común" },
  { id: "skin_robot", name: "Serpiente Robot", slot: "skin", slotLabel: "Serpiente", rarity: "Raro" },
  { id: "trail_rainbow", name: "Estela Arcoíris", slot: "trail", slotLabel: "Estela", rarity: "Legendario" },
  { id: "food_gold", name: "Bola de Oro", slot: "food", slotLabel: "Bola", rarity: "Épico" },
  { id: "skin_ninja", name: "Serpiente Ninja", slot: "skin", slotLabel: "Serpiente", rarity: "Raro" },
  { id: "trail_ice", name: "Estela de Hielo", slot: "trail", slotLabel: "Estela", rarity: "Raro" },
  { id: "map_desert", name: "Mapa Desierto", slot: "map", slotLabel: "Mapa", rarity: "Común" },
  { id: "skin_emerald", name: "Serpiente Esmeralda", slot: "skin", slotLabel: "Serpiente", rarity: "Raro" },
  { id: "acc_glasses", name: "Gafas de Sol", slot: "accessory", slotLabel: "Accesorio", rarity: "Común" },
  { id: "fx_retro", name: "Modo Retro 8-Bit", slot: "effect", slotLabel: "Efecto", rarity: "Raro" },
  { id: "trail_stars", name: "Estela de Estrellas", slot: "trail", slotLabel: "Estela", rarity: "Épico" },
  { id: "food_plasma", name: "Bola de Plasma", slot: "food", slotLabel: "Bola", rarity: "Épico" },
  { id: "map_cyberpunk", name: "Fondo Cyberpunk", slot: "map", slotLabel: "Mapa", rarity: "Legendario" },
  { id: "skin_ghost", name: "Serpiente Fantasma", slot: "skin", slotLabel: "Serpiente", rarity: "Épico" },
  { id: "trail_blood", name: "Estela de Sangre", slot: "trail", slotLabel: "Estela", rarity: "Raro" },
  { id: "fx_dark", name: "Modo Oscuro Total", slot: "effect", slotLabel: "Efecto", rarity: "Épico" },
  { id: "skin_dragon", name: "Serpiente Dragón", slot: "skin", slotLabel: "Serpiente", rarity: "Legendario" },
  { id: "trail_lightning", name: "Estela de Rayo", slot: "trail", slotLabel: "Estela", rarity: "Épico" },
  { id: "map_galaxy", name: "Fondo Galaxia", slot: "map", slotLabel: "Mapa", rarity: "Legendario" },
  { id: "map_volcano", name: "Mapa Volcánico", slot: "map", slotLabel: "Mapa", rarity: "Épico" },
  { id: "acc_headset", name: "Auriculares Gamer", slot: "accessory", slotLabel: "Accesorio", rarity: "Raro" },
  { id: "fx_vaporwave", name: "Modo Vaporwave", slot: "effect", slotLabel: "Efecto", rarity: "Épico" },
];

let snakeUnlockedCosmetics = [
  "trail_fire", "map_space", "skin_gold", "food_crystal", "acc_laser", "fx_neon", "map_matrix", "acc_crown",
];
let snakeEquippedCosmetics = {};
let snakeSeasonInfo = null;
let snakePendingRewards = null;
let snakeCosmeticFilter = "all";
let snakeTrailHistory = [];
let snakeAnimTick = 0;
let snakePreviewTimer = null;

try {
  const savedEq = JSON.parse(localStorage.getItem("snakeEquippedCosmetics") || "{}");
  if (savedEq && typeof savedEq === "object") snakeEquippedCosmetics = savedEq;
} catch {}

function renderSnakeScene(ctx, w, h, gSize, snakeArr, foodPos, dirX, dirY, trailArr, eq, tick) {
  if (!ctx || w <= 0 || h <= 0) return;
  const cols = Math.ceil(w / gSize);
  const rows = Math.ceil(h / gSize);
  const mapId = eq.map || "";
  const fxId = eq.effect || "";

  ctx.save();
  // 1. FONDO / MAPA
  if (mapId === "map_space") {
    const grd = ctx.createRadialGradient(w * 0.3, h * 0.3, 10, w * 0.5, h * 0.5, Math.max(w, h));
    grd.addColorStop(0, "#171a2f");
    grd.addColorStop(1, "#070811");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 97 + tick * 0.6) % w);
      const sy = ((i * 53) % h);
      const alpha = 0.25 + 0.55 * Math.abs(Math.sin(tick * 0.12 + i));
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1.2, i % 4 === 0 ? 2 : 1.2);
    }
  } else if (mapId === "map_matrix") {
    ctx.fillStyle = "#040d06";
    ctx.fillRect(0, 0, w, h);
    ctx.font = `bold ${Math.max(9, Math.floor(gSize * 0.55))}px monospace`;
    for (let c = 0; c < cols; c += 2) {
      const dropY = ((tick * 1.4 + c * 7) % (rows + 6)) * gSize;
      for (let k = 0; k < 5; k++) {
        const y = dropY - k * gSize;
        if (y < 0 || y > h) continue;
        ctx.fillStyle = k === 0 ? "rgba(180,255,190,0.55)" : `rgba(34,197,94,${(0.32 - k * 0.06).toFixed(2)})`;
        ctx.fillText(String((c + tick + k) % 2), c * gSize + 3, y);
      }
    }
  } else if (mapId === "map_cyberpunk") {
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#160726");
    grd.addColorStop(1, "#071a26");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  } else if (mapId === "map_galaxy") {
    const grd = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    grd.addColorStop(0, "#2b124c");
    grd.addColorStop(0.5, "#140b29");
    grd.addColorStop(1, "#06050d");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(196,139,255,0.55)" : "rgba(255,255,255,0.45)";
      ctx.fillRect((i * 83) % w, (i * 47) % h, 1.6, 1.6);
    }
  } else if (mapId === "map_desert") {
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, "#2b1f14");
    grd.addColorStop(1, "#1a130b");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  } else if (mapId === "map_volcano") {
    const grd = ctx.createRadialGradient(w * 0.5, h, 10, w * 0.5, h * 0.4, Math.max(w, h));
    grd.addColorStop(0, "#3a1008");
    grd.addColorStop(1, "#0d0808");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) {
      const ex = (i * 71 + tick * 0.8) % w;
      const ey = (h - ((tick * 2 + i * 29) % h));
      ctx.fillStyle = "rgba(255,115,30,0.45)";
      ctx.fillRect(ex, ey, 2, 2);
    }
  } else {
    ctx.fillStyle = fxId === "fx_retro" ? "#0b140b" : "#101010";
    ctx.fillRect(0, 0, w, h);
  }

  // Cuadrícula
  ctx.strokeStyle =
    mapId === "map_cyberpunk"
      ? "rgba(236, 72, 153, 0.14)"
      : fxId === "fx_retro"
        ? "rgba(74, 222, 128, 0.08)"
        : "rgba(255, 255, 255, 0.03)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= cols; i++) {
    ctx.beginPath();
    ctx.moveTo(i * gSize, 0);
    ctx.lineTo(i * gSize, h);
    ctx.stroke();
  }
  for (let i = 0; i <= rows; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * gSize);
    ctx.lineTo(w, i * gSize);
    ctx.stroke();
  }

  // 2. ESTELA (TRAIL)
  const trailId = eq.trail || "";
  if (trailId && Array.isArray(trailArr)) {
    trailArr.forEach((pt, idx) => {
      const cx = pt.x * gSize + gSize / 2;
      const cy = pt.y * gSize + gSize / 2;
      const a = Math.max(0.08, pt.life * 0.8);
      const rad = Math.max(2, (gSize * 0.42) * pt.life);
      if (trailId === "trail_fire") {
        ctx.fillStyle = idx % 2 === 0 ? `rgba(255, 110, 20, ${a})` : `rgba(255, 210, 40, ${a})`;
      } else if (trailId === "trail_rainbow") {
        ctx.fillStyle = `hsla(${(tick * 22 + idx * 34) % 360}, 95%, 60%, ${a})`;
      } else if (trailId === "trail_ice") {
        ctx.fillStyle = `rgba(125, 232, 255, ${a})`;
      } else if (trailId === "trail_stars") {
        ctx.fillStyle = `rgba(255, 238, 130, ${a})`;
      } else if (trailId === "trail_lightning") {
        ctx.fillStyle = `rgba(56, 220, 255, ${a})`;
      } else if (trailId === "trail_blood") {
        ctx.fillStyle = `rgba(185, 28, 28, ${a})`;
      }
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 3. COMIDA / BOLA
  if (foodPos) {
    const fx = foodPos.x * gSize + gSize / 2;
    const fy = foodPos.y * gSize + gSize / 2;
    const fr = Math.max(3, gSize / 2 - 1);
    const foodId = eq.food || "";
    ctx.save();
    if (fxId === "fx_neon") {
      ctx.shadowColor = snakeFoodColor;
      ctx.shadowBlur = 14;
    }
    if (foodId === "food_crystal") {
      const g = ctx.createRadialGradient(fx - fr * 0.3, fy - fr * 0.3, 1, fx, fy, fr);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.55, "rgba(186,230,253,0.85)");
      g.addColorStop(1, "rgba(56,189,248,0.45)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    } else if (foodId === "food_gold") {
      const g = ctx.createRadialGradient(fx - fr * 0.3, fy - fr * 0.3, 1, fx, fy, fr);
      g.addColorStop(0, "#fef08a");
      g.addColorStop(0.6, "#eab308");
      g.addColorStop(1, "#854d0e");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    } else if (foodId === "food_football") {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111111";
      ctx.beginPath();
      ctx.arc(fx, fy, fr * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else if (foodId === "food_plasma") {
      const pulse = fr * (0.85 + 0.18 * Math.sin(tick * 0.4));
      ctx.shadowColor = "#e879f9";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#f0abfc";
      ctx.beginPath();
      ctx.arc(fx, fy, pulse, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = snakeFoodColor;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. SERPIENTE + SKIN + ACCESORIOS
  const skinId = eq.skin || "";
  const accId = eq.accessory || "";
  snakeArr.forEach((segment, index) => {
    const x = segment.x * gSize;
    const y = segment.y * gSize;
    const r = fxId === "fx_retro" ? 0 : gSize > 10 ? 4 : 1;

    ctx.save();
    if (fxId === "fx_neon") {
      ctx.shadowColor = skinId === "skin_gold" ? "#facc15" : snakeBodyColor;
      ctx.shadowBlur = 12;
    }

    if (skinId === "skin_gold") {
      const g = ctx.createLinearGradient(x, y, x + gSize, y + gSize);
      g.addColorStop(0, index === 0 ? "#fef08a" : "#fde047");
      g.addColorStop(1, "#b45309");
      ctx.fillStyle = g;
    } else if (skinId === "skin_robot") {
      ctx.fillStyle = index === 0 ? "#cbd5e1" : "#64748b";
    } else if (skinId === "skin_ninja") {
      ctx.fillStyle = index === 0 ? "#27272a" : "#18181b";
    } else if (skinId === "skin_emerald") {
      ctx.fillStyle = index === 0 ? "#34d399" : "#059669";
    } else if (skinId === "skin_ghost") {
      ctx.globalAlpha = index === 0 ? 0.85 : 0.48;
      ctx.fillStyle = "#e2e8f0";
    } else if (skinId === "skin_dragon") {
      ctx.fillStyle = index === 0 ? "#dc2626" : index % 2 === 0 ? "#991b1b" : "#b91c1c";
    } else {
      ctx.fillStyle = index === 0 ? "#a5f78b" : snakeBodyColor;
    }

    ctx.beginPath();
    ctx.roundRect(x + 1, y + 1, gSize - 2, gSize - 2, r);
    ctx.fill();

    if (skinId === "skin_robot") {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(x + gSize * 0.35, y + gSize * 0.35, gSize * 0.3, gSize * 0.3);
    } else if (skinId === "skin_ninja" && index === 0) {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(x + 1, y + gSize * 0.28, gSize - 2, Math.max(2, gSize * 0.22));
    }

    // Ojos y Accesorios en la cabeza
    if (index === 0) {
      let eyeX1, eyeY1, eyeX2, eyeY2;
      const eyeOffset = gSize / 3;
      const eyeSize = Math.max(1.3, gSize / 8);

      if (dirX === 1) {
        eyeX1 = x + gSize - eyeOffset; eyeY1 = y + eyeOffset;
        eyeX2 = x + gSize - eyeOffset; eyeY2 = y + gSize - eyeOffset;
      } else if (dirX === -1) {
        eyeX1 = x + eyeOffset; eyeY1 = y + eyeOffset;
        eyeX2 = x + eyeOffset; eyeY2 = y + gSize - eyeOffset;
      } else if (dirY === -1) {
        eyeX1 = x + eyeOffset; eyeY1 = y + eyeOffset;
        eyeX2 = x + gSize - eyeOffset; eyeY2 = y + eyeOffset;
      } else {
        eyeX1 = x + eyeOffset; eyeY1 = y + gSize - eyeOffset;
        eyeX2 = x + gSize - eyeOffset; eyeY2 = y + gSize - eyeOffset;
      }

      if (accId === "acc_laser") {
        ctx.strokeStyle = "rgba(255, 45, 45, 0.85)";
        ctx.lineWidth = Math.max(1.5, gSize * 0.1);
        const beamLen = gSize * 3.5;
        ctx.beginPath();
        ctx.moveTo(eyeX1, eyeY1);
        ctx.lineTo(eyeX1 + dirX * beamLen, eyeY1 + dirY * beamLen);
        ctx.moveTo(eyeX2, eyeY2);
        ctx.lineTo(eyeX2 + dirX * beamLen, eyeY2 + dirY * beamLen);
        ctx.stroke();
        ctx.fillStyle = "#ff2d2d";
      } else {
        ctx.fillStyle = "#101010";
      }

      ctx.beginPath();
      ctx.arc(eyeX1, eyeY1, eyeSize, 0, Math.PI * 2);
      ctx.arc(eyeX2, eyeY2, eyeSize, 0, Math.PI * 2);
      ctx.fill();

      if (accId === "acc_glasses") {
        ctx.fillStyle = "#09090b";
        ctx.fillRect(x + 2, y + gSize * 0.22, gSize - 4, Math.max(3, gSize * 0.28));
      } else if (accId === "acc_crown") {
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.moveTo(x + 3, y + 2);
        ctx.lineTo(x + 5, y - 5);
        ctx.lineTo(x + gSize / 2, y - 1);
        ctx.lineTo(x + gSize - 5, y - 5);
        ctx.lineTo(x + gSize - 3, y + 2);
        ctx.closePath();
        ctx.fill();
      } else if (accId === "acc_headset") {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x + gSize / 2, y + gSize / 2, gSize * 0.56, Math.PI, 0);
        ctx.stroke();
      }
    }
    ctx.restore();
  });

  // 5. EFECTOS GLOBALES DE CAPA SUPERIOR
  if (fxId === "fx_dark" && snakeArr[0]) {
    const hx = snakeArr[0].x * gSize + gSize / 2;
    const hy = snakeArr[0].y * gSize + gSize / 2;
    const fog = ctx.createRadialGradient(hx, hy, gSize * 2.2, hx, hy, gSize * 7.5);
    fog.addColorStop(0, "rgba(0,0,0,0)");
    fog.addColorStop(1, "rgba(0,0,0,0.92)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);
  } else if (fxId === "fx_retro") {
    ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
    for (let sy = 0; sy < h; sy += 4) {
      ctx.fillRect(0, sy, w, 1);
    }
  } else if (fxId === "fx_vaporwave") {
    ctx.strokeStyle = "rgba(244, 114, 182, 0.55)";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  }
  ctx.restore();
}

function drawSnake() {
  if (snakeCanvas.width === 0 || snakeCanvas.height === 0) return;
  renderSnakeScene(
    snakeCtx,
    snakeCanvas.width,
    snakeCanvas.height,
    GRID_SIZE,
    snake,
    food,
    dx,
    dy,
    snakeTrailHistory,
    snakeEquippedCosmetics,
    snakeAnimTick,
  );
}

function renderSnakeCosmeticsGrid() {
  const grid = document.getElementById("snake-unlock-grid");
  if (!grid) return;
  const unlockedSet = new Set(snakeUnlockedCosmetics || []);
  const items =
    snakeCosmeticFilter === "all"
      ? SNAKE_COSMETICS_CATALOG
      : SNAKE_COSMETICS_CATALOG.filter((c) => c.slot === snakeCosmeticFilter);

  grid.innerHTML = items
    .map((item) => {
      const isUnlocked = unlockedSet.has(item.id);
      const isEquipped = snakeEquippedCosmetics[item.slot] === item.id;
      return `
        <button type="button" class="snake-unlock-item ${isUnlocked ? "unlocked" : "locked"} ${isEquipped ? "equipped" : ""}" data-cos-id="${item.id}" ${isUnlocked ? "" : 'title="Se desbloquea con premios de Temporada mensual"'}>
          <div class="snake-cos-top">
            <span class="snake-cos-slot">${item.slotLabel}</span>
            <span class="snake-cos-rarity">${isEquipped ? "EQUIPADO" : item.rarity}</span>
          </div>
          <span class="ui-icon" data-iconify="${isUnlocked ? (isEquipped ? "check" : "star") : "lock"}"></span>
          <strong class="snake-cos-name">${item.name}</strong>
        </button>
      `;
    })
    .join("");

  const eqNames = Object.values(snakeEquippedCosmetics)
    .map((id) => SNAKE_COSMETICS_CATALOG.find((c) => c.id === id)?.name)
    .filter(Boolean);
  const metaEl = document.getElementById("snake-preview-equipped-text");
  if (metaEl) {
    metaEl.textContent = eqNames.length ? eqNames.join(" · ") : "Sin aspectos equipados (estilo clásico)";
  }

  hydrateSnakeIcons(grid);
}

function startSnakeCosmeticPreview() {
  if (snakePreviewTimer) clearInterval(snakePreviewTimer);
  const canvas = document.getElementById("snake-cosmetic-preview");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let pTick = 0;
  const drawPrev = () => {
    const optEl = document.getElementById("snake-options-screen");
    if (!optEl || optEl.hidden) return;
    pTick += 1;
    const gs = 16;
    const headX = 5 + (pTick % 16);
    const prevSnake = [
      { x: headX, y: 3 },
      { x: headX - 1, y: 3 },
      { x: headX - 2, y: 3 },
      { x: headX - 3, y: 3 },
      { x: headX - 4, y: 3 },
    ];
    const prevTrail = [
      { x: headX - 5, y: 3, life: 0.9 },
      { x: headX - 6, y: 3, life: 0.65 },
      { x: headX - 7, y: 3, life: 0.4 },
    ];
    renderSnakeScene(ctx, canvas.width, canvas.height, gs, prevSnake, { x: 23, y: 3 }, 1, 0, prevTrail, snakeEquippedCosmetics, pTick);
  };
  drawPrev();
  snakePreviewTimer = setInterval(drawPrev, 140);
}

document.getElementById("snake-cosmetic-filters")?.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cos-slot]");
  if (!btn) return;
  snakeCosmeticFilter = btn.dataset.cosSlot || "all";
  document.querySelectorAll("#snake-cosmetic-filters .snake-cos-filter").forEach((b) => b.classList.toggle("active", b === btn));
  renderSnakeCosmeticsGrid();
});

document.getElementById("snake-cos-clear-btn")?.addEventListener("click", async () => {
  snakeEquippedCosmetics = {};
  localStorage.setItem("snakeEquippedCosmetics", "{}");
  renderSnakeCosmeticsGrid();
  nui("saveSnakeCosmetics", { equipped: {} }).catch(() => {});
});

document.getElementById("snake-unlock-grid")?.addEventListener("click", async (e) => {
  const card = e.target.closest("[data-cos-id]");
  if (!card) return;
  const id = card.dataset.cosId;
  const item = SNAKE_COSMETICS_CATALOG.find((c) => c.id === id);
  if (!item) return;
  if (!snakeUnlockedCosmetics.includes(id)) {
    showNotification({
      appName: "Víbora · Temporada",
      icon: "lock",
      title: item.name,
      message: "Se desbloquea al finalizar el mes según tu puesto en el Ranking Mensual.",
    });
    return;
  }
  if (snakeEquippedCosmetics[item.slot] === id) {
    delete snakeEquippedCosmetics[item.slot];
  } else {
    snakeEquippedCosmetics[item.slot] = id;
  }
  localStorage.setItem("snakeEquippedCosmetics", JSON.stringify(snakeEquippedCosmetics));
  renderSnakeCosmeticsGrid();
  nui("saveSnakeCosmetics", { equipped: snakeEquippedCosmetics }).catch(() => {});
});

function gameOver() {
  clearInterval(window.snakeInterval);
  snakeFinalScore.textContent = score;
  snakeGameover.hidden = false;

  if (score > highscore) {
    highscore = score;
    localStorage.setItem("snakeHighscore", highscore);
    snakeHighscoreVal.textContent = highscore;
  }

  // --- LÓGICA PARA GUARDAR EN EL RANKING ---
  // Solo se guarda si el usuario está registrado y tiene los ajustes correctos
  if (snakeUser) {
    // 1. Comprobamos la velocidad (80 es Difícil)
    const isHard = localStorage.getItem("snakeSpeed") === "80";

    // 2. Comprobamos el tamaño (30 es Colosal)
    const isColossal = localStorage.getItem("snakeSize") === "30";

    // 3. Comprobamos el modo de juego (walls es Con paredes)
    const isWalls = localStorage.getItem("snakeGameMode") === "walls";

    if (isHard && isColossal && isWalls) {
      // Enviamos la puntuación al servidor
      nui("saveSnakeScore", { score: score });
    } else {
      // Opcional: Notificar al usuario que no se guardó por los ajustes
      showNotification({
        appName: "Víbora",
        icon: "info-circle",
        title: "Récord no guardado",
        message:
          "Para guardar tu récord en el ranking, debes jugar en Difícil, Colosal y Con Paredes.",
      });
    }
  }
}

// Controles
window.addEventListener("keydown", (e) => {
  if (!snakeApp || snakeApp.hidden || !snakeGameScreen || snakeGameScreen.hidden) return;

  if ((e.key === "ArrowUp" || e.key === "w" || e.key === "W") && dy === 0) {
    dx = 0;
    dy = -1;
  } else if ((e.key === "ArrowDown" || e.key === "s" || e.key === "S") && dy === 0) {
    dx = 0;
    dy = 1;
  } else if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && dx === 0) {
    dx = -1;
    dy = 0;
  } else if ((e.key === "ArrowRight" || e.key === "d" || e.key === "D") && dx === 0) {
    dx = 1;
    dy = 0;
  }

  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
  }
});

// Botones UI
document.getElementById("snake-btn-play")?.addEventListener("click", () => {
  snakeLogoScreen.hidden = true;
  snakeGameScreen.hidden = false;
  initSnakeGame();
});

document.getElementById("snake-btn-restart")?.addEventListener("click", () => {
  snakeGameover.hidden = true;
  initSnakeGame();
});

// Registro en APP_HANDLERS (unificado con DP_APP_HANDLERS)

// Botón para salir de la partida y volver al menú del juego
document.getElementById("snake-btn-exit")?.addEventListener("click", () => {
  // 1. Paramos el bucle del juego para que no siga consumiendo recursos
  if (window.snakeInterval) {
    clearInterval(window.snakeInterval);
    window.snakeInterval = null;
  }

  // 2. Ocultamos la pantalla de juego
  document.getElementById("snake-game-screen").hidden = true;

  // 3. Ocultamos el Game Over (por si acaso estabas muerto)
  document.getElementById("snake-gameover").hidden = true;

  // 4. Mostramos la pantalla del logo/menú principal
  document.getElementById("snake-logo-screen").hidden = false;
  hydrateSnakeIcons(snakeApp);

  // 5. Opcional: Guardar el récord actual si es mayor (ya lo hace al morir, pero por si acaso)
  if (score > highscore) {
    highscore = score;
    localStorage.setItem("snakeHighscore", highscore);
    snakeHighscoreVal.textContent = highscore;
  }
});

// --- Lógica de Opciones ---
const snakeOptionsScreen = document.getElementById("snake-options-screen");

document.getElementById("snake-btn-options")?.addEventListener("click", () => {
  document.getElementById("snake-logo-screen").hidden = true;
  snakeOptionsScreen.hidden = false;
  renderSnakeCosmeticsGrid();
  startSnakeCosmeticPreview();
  hydrateSnakeIcons(snakeOptionsScreen);
});

document.getElementById("snake-btn-back-options")?.addEventListener("click", () => {
  if (snakePreviewTimer) {
    clearInterval(snakePreviewTimer);
    snakePreviewTimer = null;
  }
  snakeOptionsScreen.hidden = true;
  document.getElementById("snake-logo-screen").hidden = false;
  hydrateSnakeIcons(snakeLogoScreen);
});

document.getElementById("snake-btn-go-options")?.addEventListener("click", () => {
  if (window.snakeInterval) clearInterval(window.snakeInterval);
  document.getElementById("snake-game-screen").hidden = true;
  snakeOptionsScreen.hidden = false;
  renderSnakeCosmeticsGrid();
  startSnakeCosmeticPreview();
  hydrateSnakeIcons(snakeOptionsScreen);
});

// Configurar botones de radio
const speedGroup = document.getElementById("snake-speed-group");
if (speedGroup) {
  speedGroup.querySelectorAll(".snake-radio-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      speedGroup
        .querySelectorAll(".snake-radio-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      localStorage.setItem("snakeSpeed", btn.dataset.speed);
    });
  });
}

const sizeGroup = document.getElementById("snake-size-group");
if (sizeGroup) {
  sizeGroup.querySelectorAll(".snake-radio-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sizeGroup
        .querySelectorAll(".snake-radio-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      localStorage.setItem("snakeSize", btn.dataset.size);
    });
  });
}

const modeGroup = document.getElementById("snake-mode-group");
if (modeGroup) {
  modeGroup.querySelectorAll(".snake-radio-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      modeGroup
        .querySelectorAll(".snake-radio-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      localStorage.setItem("snakeGameMode", btn.dataset.mode);
    });
  });
}

const foodColorGroup = document.getElementById("snake-food-color-group");
if (foodColorGroup) {
  foodColorGroup.querySelectorAll(".snake-color-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      foodColorGroup
        .querySelectorAll(".snake-color-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      snakeFoodColor = btn.dataset.color;
      localStorage.setItem("snakeFoodColor", btn.dataset.color);
    });
  });
}

const snakeColorGroup = document.getElementById("snake-snake-color-group");
if (snakeColorGroup) {
  snakeColorGroup.querySelectorAll(".snake-color-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      snakeColorGroup
        .querySelectorAll(".snake-color-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      snakeBodyColor = btn.dataset.color;
      localStorage.setItem("snakeBodyColor", btn.dataset.color);
    });
  });
}

document.querySelectorAll(".snake-tooltip-trigger").forEach((trigger) => {
  trigger.addEventListener("click", (e) => {
    e.stopPropagation(); // Evita que el clic se propague y cierre otros

    // Encontramos el tooltip dentro de este trigger
    const tooltip = trigger.querySelector(".snake-tooltip");
    if (!tooltip) return;

    // Comprobamos si ya está abierto
    const isShowing = tooltip.classList.contains("show");

    // Cerramos todos los tooltips abiertos
    document.querySelectorAll(".snake-tooltip.show").forEach((t) => {
      t.classList.remove("show");
    });

    // Si no estaba abierto, lo abrimos
    if (!isShowing) {
      tooltip.classList.add("show");
    }
  });
});

// Cerrar tooltips al hacer clic fuera de ellos
document.addEventListener("click", (e) => {
  if (!e.target.closest(".snake-tooltip-trigger")) {
    document.querySelectorAll(".snake-tooltip.show").forEach((t) => {
      t.classList.remove("show");
    });
  }
});

// --- Lógica del Ranking ---
const snakeRankingScreen = document.getElementById("snake-ranking-screen");
const snakeRegisterModal = document.getElementById("snake-register-modal");

// Botón para abrir el ranking
document.getElementById("snake-btn-ranking")?.addEventListener("click", async () => {
  document.getElementById("snake-logo-screen").hidden = true;
  snakeRankingScreen.hidden = false;

  // Pedir al servidor que cargue el ranking y los datos del usuario
  const data = await nui("getSnakeRanking", {});

  if (data && data.ranking) {
    snakeUser = data.user; // Guardamos si el usuario ya tiene cuenta

    // Si el usuario no tiene cuenta, le pedimos que se registre obligatoriamente para ver el ranking
    if (!snakeUser) {
      snakeRegisterModal.hidden = false;
      snakeRankingScreen.hidden = true; // Ocultamos el ranking hasta que se registre
    } else {
      renderSnakeRanking(data.ranking);
    }
  }
});

// Volver del ranking al logo
document.getElementById("snake-btn-back-ranking")?.addEventListener("click", () => {
  snakeRankingScreen.hidden = true;
  document.getElementById("snake-logo-screen").hidden = false;
  hydrateSnakeIcons(snakeLogoScreen);
});

// --- Lógica del Modal de Registro (Cierre) ---
document.getElementById("snake-btn-cancel-register")?.addEventListener("click", () => {
  snakeRegisterModal.hidden = true;
});

document.getElementById("snake-btn-confirm-register")?.addEventListener("click", async () => {
  const input = document.getElementById("snake-register-input");
  const errorEl = document.getElementById("snake-register-error");
  const username = input.value.trim();

  // Validaciones básicas en cliente
  if (username.length < 3 || username.length > 15) {
    errorEl.textContent = "El nombre debe tener entre 3 y 15 caracteres.";
    errorEl.hidden = false;
    return;
  }
  if (username.includes(" ")) {
    errorEl.textContent = "No se permiten espacios.";
    errorEl.hidden = false;
    return;
  }

  errorEl.hidden = true;

  // Enviar al servidor
  const success = await nui("registerSnakeUser", { username: username });

  if (success) {
    snakeUser = { username: username, max_score: 0 };
    snakeRegisterModal.hidden = true;

    // Volvemos a abrir el panel de ranking para que vea que ya está registrado
    document.getElementById("snake-ranking-panel").classList.add("active");

    const container = document.getElementById("snake-ranking-content");
    if (container)
      container.innerHTML = `<div class="snake-ranking-loading">Cargando ranking...</div>`;

    const data = await nui("getSnakeRanking", {});
    if (data && data.ranking) {
      renderSnakeRanking(data.ranking);
    }
  } else {
    errorEl.textContent = "Ese nombre de usuario ya está en uso. Prueba otro.";
    errorEl.hidden = false;
  }
});

// Función para pintar el ranking mensual + temporada + premios
function renderSnakeRanking(ranking) {
  const container = document.getElementById("snake-ranking-content");
  if (!container) return;

  let html = "";
  if (snakeSeasonInfo) {
    html += `
      <div class="snake-season-banner">
        <div class="snake-season-top">
          <span>TEMPORADA ${snakeSeasonInfo.label.toUpperCase()}</span>
          <strong>Reseteo en ${snakeSeasonInfo.daysLeft}d</strong>
        </div>
        <div class="snake-season-prizes">
          <span>1.º $15k + 3 asp.</span>
          <span>2.º $10k + 3 asp.</span>
          <span>3.º $5k + 2 asp.</span>
        </div>
      </div>
    `;
  }

  if (snakePendingRewards) {
    const names = (snakePendingRewards.items || [])
      .map((id) => SNAKE_COSMETICS_CATALOG.find((c) => c.id === id)?.name || id)
      .join(", ");
    html += `
      <div class="snake-reward-claim-box" id="snake-reward-claim-box">
        <strong>¡Premio Temporada ${snakePendingRewards.seasonKey} (TOP ${snakePendingRewards.rank})!</strong>
        <span>${snakePendingRewards.cashPrize > 0 ? `+$${snakePendingRewards.cashPrize.toLocaleString("es-ES")} banco · ` : ""}${names || "Aspectos desbloqueados"}</span>
        <button type="button" class="snake-btn-play" id="snake-claim-reward-btn" style="padding:5px 10px;font-size:11px;margin-top:6px;">Reclamar premio</button>
      </div>
    `;
  }

  if (ranking.length === 0) {
    container.innerHTML = html + `<div class="snake-ranking-loading">Aún no hay récords este mes. ¡Sé el primero!</div>`;
  } else {
    ranking.forEach((player, index) => {
      const pos = index + 1;
      let medal = `<span class="snake-rank-position">${pos}</span>`;
      let itemClass = "";

      if (pos === 1) {
        medal = `<span class="snake-rank-medal">${window.iconifySvg("at-icons:medal-1st", "ui-icon")}</span>`;
        itemClass = "is-top-1";
      } else if (pos === 2) {
        medal = `<span class="snake-rank-medal">${window.iconifySvg("at-icons:medal-2nd", "ui-icon")}</span>`;
        itemClass = "is-top-2";
      } else if (pos === 3) {
        medal = `<span class="snake-rank-medal">${window.iconifySvg("at-icons:medal-3rd", "ui-icon")}</span>`;
        itemClass = "is-top-3";
      }

      const timePlayed = player.time_played ? `${player.time_played} min` : "--";

      html += `
          <div class="snake-rank-item ${itemClass}">
            <div class="snake-rank-left">
              ${medal}
              <span class="snake-rank-name">${player.username}</span>
            </div>
            <div class="snake-rank-right">
              <span class="snake-rank-score">${player.max_score} pts</span>
              <span class="snake-rank-time">${timePlayed}</span>
            </div>
          </div>
        `;
    });
    container.innerHTML = html;
  }

  document.getElementById("snake-claim-reward-btn")?.addEventListener("click", async () => {
    const res = await nui("claimSnakeRewards", {});
    snakePendingRewards = null;
    document.getElementById("snake-reward-claim-box")?.remove();
    showNotification({
      appName: "Víbora · Temporada",
      icon: "trophy",
      title: "Premios reclamados",
      message: res?.cashPaid > 0 ? `Recibiste $${res.cashPaid.toLocaleString("es-ES")} y tus nuevos aspectos en Opciones.` : "Tus nuevos aspectos ya están disponibles en Opciones.",
    });
  });
}

const togglePanelBtn = document.getElementById("snake-toggle-panel-btn");
if (togglePanelBtn) {
  // Reemplazamos el nodo para borrar listeners previos y evitar dobles clics
  const newToggleBtn = togglePanelBtn.cloneNode(true);
  togglePanelBtn.parentNode.replaceChild(newToggleBtn, togglePanelBtn);

  newToggleBtn.addEventListener("click", () => {
    const panel = document.getElementById("snake-ranking-panel");
    // Si tiene la clase active se la quita, si no la tiene se la pone
    panel.classList.toggle("active");
    hydrateSnakeIcons(panel);
  });
}

// Registro de la app en el escritorio (lo lee launchApp en script.js)
(window.DP_APP_HANDLERS ||= {}).snake = async () => {
  if (typeof saveUiState === "function") saveUiState();
  if (!state.hasBooted || state.booting || phone.hidden) return;

  hideOverlayApps();
  state.screen = "snake";
  state.appOpen = true;

  document.getElementById("snake-app").hidden = false;
  hydrateSnakeIcons(snakeApp);
  phone.classList.add("snake-open");
  desktopStatusbar.hidden = false;
  desktopStatusbar.style.background = "#101010";
  document.getElementById("snake-logo-screen").hidden = false;
  document.getElementById("snake-game-screen").hidden = true;
  document.getElementById("snake-gameover").hidden = true;
  document.getElementById("snake-register-modal").hidden = true;

  // Cerrar el panel del ranking por defecto al abrir la app
  document.getElementById("snake-ranking-panel").classList.remove("active");

  if (window.snakeInterval) clearInterval(window.snakeInterval);
  homeButton.hidden = false;

  const container = document.getElementById("snake-ranking-content");
  if (container)
    container.innerHTML = `<div class="snake-ranking-loading">Cargando ranking...</div>`;

  try {
    // Pedimos el ranking y el usuario en una sola llamada
    const data = await nui("getSnakeRanking", {});

    if (data) {
      // 1. Guardamos el usuario si viene en la respuesta
      if (data.user && data.user.username) {
        snakeUser = data.user;
      } else {
        snakeUser = null;
      }

      if (data.season) {
        snakeSeasonInfo = data.season;
      }
      if (data.cosmetics) {
        if (Array.isArray(data.cosmetics.unlocked)) snakeUnlockedCosmetics = data.cosmetics.unlocked;
        if (data.cosmetics.equipped && typeof data.cosmetics.equipped === "object") {
          snakeEquippedCosmetics = data.cosmetics.equipped;
          localStorage.setItem("snakeEquippedCosmetics", JSON.stringify(snakeEquippedCosmetics));
        }
        snakePendingRewards = data.cosmetics.pendingRewards || null;
      }

      // 2. Pintamos el ranking
      if (data.ranking) {
        renderSnakeRanking(data.ranking);
      }

      // 3. Si no hay usuario, mostramos el aviso en la parte superior del ranking
      if (!snakeUser) {
        // Añadimos un mensaje arriba del ranking sin borrar la lista
        const warningDiv = document.createElement("div");
        warningDiv.id = "snake-register-warning-box";
        warningDiv.style.cssText =
          "padding: 10px; background: rgba(255,255,255,0.05); border-radius: 5px; margin-bottom: 15px; text-align: center; font-size: 12px; color: #a0a0a0; flex-shrink: 0;";
        warningDiv.innerHTML = `Aún no tienes un nombre registrado. <br> <button class="snake-btn-ranking" id="btn-force-register" data-dp-style="dp-vibora-margin-top-8px-padding-4px-12px-font-size-11px-width-100">Registrarme</button>`;

        // Si ya existía, lo borramos para evitar duplicados
        const existingWarning = document.getElementById("snake-register-warning-box");
        if (existingWarning) existingWarning.remove();

        container.prepend(warningDiv);

        // Asignamos el evento al botón recién creado
        document.getElementById("btn-force-register")?.addEventListener("click", () => {
          // Cerramos el panel lateral
          document.getElementById("snake-ranking-panel").classList.remove("active");
          // Mostramos el modal de registro
          document.getElementById("snake-register-modal").hidden = false;
          hydrateSnakeIcons(snakeRegisterModal);
        });
      }
    }
  } catch (error) {
    console.error("Error al cargar el ranking:", error);
    if (container)
      container.innerHTML = `<div class="snake-ranking-loading">Error al conectar con el servidor.</div>`;
  }
};

(window.DP_APP_LIFECYCLE_HANDLERS ||= {}).snake = {
  onHome() {
    snakeApp.hidden = true;
    if (window.snakeInterval) clearInterval(window.snakeInterval);
  },
};
