

/* HTML templates moved from index.html. */
(()=>{
  const merge_app_root = document.getElementById("merge-app");
  if (!merge_app_root) throw new Error("Missing HTML root #merge-app");
  merge_app_root.innerHTML = [
    "          <header class=\"merge-header\">",
    "            <div class=\"merge-brand\">",
    "              <span class=\"merge-brand-icon\" id=\"merge-header-icon\"></span>",
    "              <div>",
    "                <span class=\"merge-eyebrow\">IFRUIT OS · JUEGOS</span>",
    "                <h2>Fusión</h2>",
    "              </div>",
    "            </div>",
    "            <div class=\"merge-scores\">",
    "              <div class=\"merge-score-box\">",
    "                <span>PUNTOS</span>",
    "                <strong id=\"merge-score\">0</strong>",
    "              </div>",
    "              <div class=\"merge-score-box\">",
    "                <span>RÉCORD</span>",
    "                <strong id=\"merge-best\">0</strong>",
    "              </div>",
    "            </div>",
    "          </header>",
    "",
    "          <div class=\"merge-toolbar\">",
    "            <span class=\"merge-status-pill\" id=\"merge-status\">Meta: 2048</span>",
    "            <div class=\"merge-actions\">",
    "              <button",
    "                type=\"button\"",
    "                class=\"merge-btn ghost\"",
    "                id=\"merge-undo-btn\"",
    "                title=\"Deshacer último movimiento\">",
    "                Deshacer",
    "              </button>",
    "              <button type=\"button\" class=\"merge-btn primary\" id=\"merge-restart-btn\">",
    "                Nueva partida",
    "              </button>",
    "            </div>",
    "          </div>",
    "",
    "          <div class=\"merge-stage\">",
    "            <div class=\"merge-board-wrap\">",
    "              <div",
    "                class=\"merge-grid\"",
    "                id=\"merge-grid\"",
    "                role=\"grid\"",
    "                aria-label=\"Tablero de Fusión 4 por 4\"></div>",
    "",
    "              <div class=\"merge-overlay\" id=\"merge-overlay\" hidden>",
    "                <div class=\"merge-overlay-card\">",
    "                  <strong id=\"merge-overlay-title\">¡2048 alcanzado!</strong>",
    "                  <p id=\"merge-overlay-desc\">",
    "                    Puedes seguir fusionando para superar tu marca.",
    "                  </p>",
    "                  <div class=\"merge-overlay-btns\">",
    "                    <button",
    "                      type=\"button\"",
    "                      class=\"merge-btn ghost\"",
    "                      id=\"merge-continue-btn\"",
    "                      hidden>",
    "                      Seguir jugando",
    "                    </button>",
    "                    <button type=\"button\" class=\"merge-btn primary\" id=\"merge-overlay-restart\">",
    "                      Jugar de nuevo",
    "                    </button>",
    "                  </div>",
    "                </div>",
    "              </div>",
    "            </div>",
    "          </div>",
    "        ",
  ].join("\n");
})();

// ==========================================
// FUSIÓN (merge) - Minijuego 2048
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "merge",
  cat: "Juegos",
  name: "Fusión",
  icon: "square-number-2",
  c: ["#ffd45a", "#e8832a"],
  desc: "Une números iguales y llega lo más alto posible",
  size: 120,
});

(function initMergeGame() {
  const SIZE = 4;
  const GAP = 8;
  const MOVE_MS = 135;
  const BEST_KEY_PREFIX = "dpPhone.mergeBest.";

  const appEl = document.getElementById("merge-app");
  const gridEl = document.getElementById("merge-grid");
  const scoreEl = document.getElementById("merge-score");
  const bestEl = document.getElementById("merge-best");
  const statusEl = document.getElementById("merge-status");
  const undoBtn = document.getElementById("merge-undo-btn");
  const restartBtn = document.getElementById("merge-restart-btn");
  const overlayEl = document.getElementById("merge-overlay");
  const overlayTitleEl = document.getElementById("merge-overlay-title");
  const overlayDescEl = document.getElementById("merge-overlay-desc");
  const continueBtn = document.getElementById("merge-continue-btn");
  const overlayRestartBtn = document.getElementById("merge-overlay-restart");
  const headerIconEl = document.getElementById("merge-header-icon");

  if (!appEl || !gridEl) return;

  let tiles = []; // { id, val, r, c, isNew, isMerged }
  let nextTileId = 1;
  let score = 0;
  let bestScore = 0;
  let prevSnapshot = null;
  let won2048 = false;
  let keepPlayingAfterWin = false;
  let gameOver = false;
  let animating = false;

  function getBestKey() {
    const imei = window.PhoneData?.imei ? String(window.PhoneData.imei) : "default";
    return `${BEST_KEY_PREFIX}${imei}`;
  }

  function loadBestScore() {
    try {
      bestScore = parseInt(localStorage.getItem(getBestKey()) || "0", 10) || 0;
    } catch {
      bestScore = 0;
    }
  }

  function saveBestScore() {
    if (score > bestScore) {
      bestScore = score;
      try {
        localStorage.setItem(getBestKey(), String(bestScore));
      } catch {}
    }
  }

  function cloneTiles(list) {
    return list.map((t) => ({
      id: t.id,
      val: t.val,
      r: t.r,
      c: t.c,
      isNew: false,
      isMerged: false,
    }));
  }

  function getOccupiedSet(list = tiles) {
    const set = new Set();
    for (const t of list) {
      if (!t.toRemove) set.add(`${t.r},${t.c}`);
    }
    return set;
  }

  function spawnRandomTile() {
    const occupied = getOccupiedSet();
    const empty = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!occupied.has(`${r},${c}`)) empty.push([r, c]);
      }
    }
    if (!empty.length) return null;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    const tile = {
      id: nextTileId++,
      val: Math.random() < 0.9 ? 2 : 4,
      r,
      c,
      isNew: true,
      isMerged: false,
    };
    tiles.push(tile);
    return tile;
  }

  function hasMovesLeft() {
    if (getOccupiedSet().size < SIZE * SIZE) return true;
    const map = new Map();
    for (const t of tiles) {
      if (!t.toRemove) map.set(`${t.r},${t.c}`, t.val);
    }
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = map.get(`${r},${c}`);
        if (r + 1 < SIZE && map.get(`${r + 1},${c}`) === v) return true;
        if (c + 1 < SIZE && map.get(`${r},${c + 1}`) === v) return true;
      }
    }
    return false;
  }

  function getHighestTile() {
    let max = 0;
    for (const t of tiles) {
      if (!t.toRemove && t.val > max) max = t.val;
    }
    return max;
  }

  function ensureBoardStructure() {
    if (!gridEl.querySelector(".merge-grid-bg")) {
      const bg = document.createElement("div");
      bg.className = "merge-grid-bg";
      for (let i = 0; i < SIZE * SIZE; i++) {
        const cell = document.createElement("div");
        cell.className = "merge-cell-bg";
        bg.appendChild(cell);
      }
      const layer = document.createElement("div");
      layer.className = "merge-tiles-layer";
      gridEl.innerHTML = "";
      gridEl.appendChild(bg);
      gridEl.appendChild(layer);
    }
    return gridEl.querySelector(".merge-tiles-layer");
  }

  function getCellMetrics(layerEl) {
    const cells = gridEl.querySelectorAll(".merge-cell-bg");
    if (cells.length >= 2) {
      const r0 = cells[0].getBoundingClientRect();
      const r1 = cells[1].getBoundingClientRect();
      if (r0.width > 0) {
        const stepX = r1.left > r0.left ? r1.left - r0.left : r0.width + GAP;
        return { cellSize: r0.width, step: stepX };
      }
    }
    const w = layerEl?.clientWidth || 300;
    const cellSize = (w - GAP * (SIZE - 1)) / SIZE;
    return { cellSize, step: cellSize + GAP };
  }

  function startNewGame() {
    loadBestScore();
    tiles = [];
    score = 0;
    prevSnapshot = null;
    won2048 = false;
    keepPlayingAfterWin = false;
    gameOver = false;
    animating = false;
    spawnRandomTile();
    spawnRandomTile();
    renderBoard();
  }

  function getOrderedLineCoords(dir, i) {
    const coords = [];
    for (let k = 0; k < SIZE; k++) {
      if (dir === "left") coords.push([i, k]);
      else if (dir === "right") coords.push([i, SIZE - 1 - k]);
      else if (dir === "up") coords.push([k, i]);
      else if (dir === "down") coords.push([SIZE - 1 - k, i]);
    }
    return coords;
  }

  function move(dir) {
    if (appEl.hidden || gameOver || animating) return;
    if (won2048 && !keepPlayingAfterWin) return;

    const snapshot = {
      tiles: cloneTiles(tiles),
      score,
      won2048,
      keepPlayingAfterWin,
    };

    for (const t of tiles) {
      t.isNew = false;
      t.isMerged = false;
      t.toRemove = false;
    }

    let moved = false;
    let totalGained = 0;
    const survivingTiles = [];

    for (let i = 0; i < SIZE; i++) {
      const lineCoords = getOrderedLineCoords(dir, i);
      const lineTiles = lineCoords
        .map(([r, c]) => tiles.find((t) => !t.toRemove && t.r === r && t.c === c))
        .filter(Boolean);

      let slot = 0;
      let idx = 0;

      while (idx < lineTiles.length) {
        const curr = lineTiles[idx];
        const next = lineTiles[idx + 1];
        const [destR, destC] = lineCoords[slot];

        if (next && curr.val === next.val) {
          const mergedVal = curr.val * 2;
          if (curr.r !== destR || curr.c !== destC) moved = true;
          if (next.r !== destR || next.c !== destC) moved = true;
          moved = true;

          curr.r = destR;
          curr.c = destC;
          curr.val = mergedVal;
          curr.isMerged = true;

          next.r = destR;
          next.c = destC;
          next.toRemove = true;
          next.mergedIntoId = curr.id;

          totalGained += mergedVal;
          survivingTiles.push(curr);
          slot++;
          idx += 2;
        } else {
          if (curr.r !== destR || curr.c !== destC) moved = true;
          curr.r = destR;
          curr.c = destC;
          survivingTiles.push(curr);
          slot++;
          idx += 1;
        }
      }
    }

    if (!moved) {
      for (const t of tiles) {
        t.isNew = false;
        t.isMerged = false;
        t.toRemove = false;
      }
      return;
    }

    prevSnapshot = snapshot;
    score += totalGained;
    saveBestScore();
    animating = true;

    // 1. Animar deslizamiento hacia su destino (y hacia la ficha con la que se fusiona)
    renderBoard();

    setTimeout(() => {
      // 2. Quitar fichas consumidas en fusión y generar ficha nueva
      tiles = survivingTiles.map((t) => ({
        id: t.id,
        val: t.val,
        r: t.r,
        c: t.c,
        isNew: false,
        isMerged: t.isMerged,
        toRemove: false,
      }));
      spawnRandomTile();

      if (!won2048 && getHighestTile() >= 2048) {
        won2048 = true;
      }
      if (!hasMovesLeft()) {
        gameOver = true;
      }

      animating = false;
      renderBoard();
    }, MOVE_MS);
  }

  function undoMove() {
    if (!prevSnapshot || animating) return;
    tiles = cloneTiles(prevSnapshot.tiles);
    score = prevSnapshot.score;
    won2048 = prevSnapshot.won2048;
    keepPlayingAfterWin = prevSnapshot.keepPlayingAfterWin;
    gameOver = false;
    prevSnapshot = null;
    renderBoard();
  }

  function renderBoard() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (bestEl) bestEl.textContent = String(bestScore);
    if (undoBtn) undoBtn.disabled = !prevSnapshot || animating;

    const highest = getHighestTile();
    if (statusEl) {
      statusEl.textContent =
        highest >= 2048 ? `Máxima ficha: ${highest}` : "Meta: 2048 · Combina iguales";
    }

    const layerEl = ensureBoardStructure();
    const { cellSize, step } = getCellMetrics(layerEl);
    layerEl.style.setProperty("--merge-cell-size", `${cellSize}px`);

    const existingMap = new Map();
    layerEl.querySelectorAll(".merge-tile").forEach((el) => {
      existingMap.set(Number(el.dataset.tileId), el);
    });

    const activeIds = new Set();

    for (const t of tiles) {
      activeIds.add(t.id);
      let el = existingMap.get(t.id);
      if (!el) {
        el = document.createElement("div");
        el.dataset.tileId = String(t.id);
        layerEl.appendChild(el);
      }

      const tx = Math.round(t.c * step);
      const ty = Math.round(t.r * step);

      el.className = "merge-tile";
      el.classList.add(t.val <= 2048 ? `v-${t.val}` : "v-high");
      el.style.setProperty("--tx", `${tx}px`);
      el.style.setProperty("--ty", `${ty}px`);
      el.textContent = String(t.val);

      if (t.toRemove) {
        el.style.zIndex = "1";
      } else if (t.isMerged) {
        el.classList.add("is-merged");
        el.style.zIndex = "3";
      } else if (t.isNew) {
        el.classList.add("is-new");
        el.style.zIndex = "2";
      } else {
        el.style.zIndex = "2";
      }
    }

    existingMap.forEach((el, id) => {
      if (!activeIds.has(id)) el.remove();
    });

    if (overlayEl) {
      if (gameOver) {
        overlayEl.hidden = false;
        if (overlayTitleEl) overlayTitleEl.textContent = "Sin movimientos";
        if (overlayDescEl)
          overlayDescEl.textContent = `Puntuación final: ${score} · Mejor: ${bestScore}`;
        if (continueBtn) continueBtn.hidden = true;
      } else if (won2048 && !keepPlayingAfterWin) {
        overlayEl.hidden = false;
        if (overlayTitleEl) overlayTitleEl.textContent = "¡2048 alcanzado!";
        if (overlayDescEl)
          overlayDescEl.textContent = "Has completado la fusión 2048. ¿Quieres seguir?";
        if (continueBtn) continueBtn.hidden = false;
      } else {
        overlayEl.hidden = true;
      }
    }
  }

  let dragStart = null;
  gridEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || animating) return;
    dragStart = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener("pointerup", (e) => {
    if (!dragStart) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    dragStart = null;
    const threshold = 28;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
    else move(dy > 0 ? "down" : "up");
  });

  window.addEventListener("keydown", (e) => {
    if (appEl.hidden || typeof phone === "undefined" || phone.hidden) return;
    const map = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
    };
    const dir = map[e.key];
    if (dir) {
      e.preventDefault();
      move(dir);
    }
  });

  window.addEventListener("resize", () => {
    if (!appEl.hidden) renderBoard();
  });

  undoBtn?.addEventListener("click", undoMove);
  restartBtn?.addEventListener("click", startNewGame);
  overlayRestartBtn?.addEventListener("click", startNewGame);
  continueBtn?.addEventListener("click", () => {
    keepPlayingAfterWin = true;
    renderBoard();
  });

  function openMergeApp() {
    if (typeof hideOverlayApps === "function") hideOverlayApps();
    if (typeof desktopScreen !== "undefined") desktopScreen.hidden = true;
    if (typeof desktopStatusbar !== "undefined") desktopStatusbar.hidden = false;
    if (typeof homeButton !== "undefined") homeButton.hidden = false;
    if (typeof application !== "undefined") application.hidden = true;
    if (typeof window.state === "object" && window.state) {
      window.state.appOpen = true;
      window.state.screen = "merge";
    }
    if (headerIconEl && window.iconifySvg) {
      headerIconEl.innerHTML = window.iconifySvg("square-number-2", "ui-icon");
    }
    loadBestScore();
    appEl.hidden = false;
    if (!tiles.length) startNewGame();
    requestAnimationFrame(() => renderBoard());
    if (typeof saveUiState === "function") saveUiState();
  }

  (window.DP_APP_HANDLERS ||= {}).merge = openMergeApp;
})();