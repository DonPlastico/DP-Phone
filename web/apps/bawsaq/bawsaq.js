// ==========================================
// BAWSAQ (stocks) — MAQUETA VISUAL: INVERTIR Y CRIPTOS
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "stocks",
  cat: "Finanzas",
  name: "Bawsaq",
  icon: "chart-candle",
  c: ["#4fd0c8", "#0f6f86"],
  desc: "Bolsa de empresas, acciones, criptomonedas y racks de propiedades",
  size: 250,
});

(() => {
  const APP_ID = "stocks";

  // Empresas de muestra del servidor (100% total de acciones repartido entre disponibles, jugadores y mercado/subasta)
  const COMPANIES = [
    {
      ticker: "LSPD",
      name: "Los Santos Police Dept.",
      sector: "Seguridad Pública",
      access: "PRIVADA",
      valuation: "$4,800,000",
      sharePrice: "$480.00",
      change: "+1.4%",
      up: true,
      totalPct: 100,
      availablePct: 0,
      playerPct: 0,
      marketOfferPct: 0,
      costBasis: "$0.00",
      pnl: "$0.00",
      volume24h: "$120,400",
      note: "Participación privada / restringida por normativa del departamento.",
      bars: [24, 62, 31, 78, 44, 86, 39, 68],
    },
    {
      ticker: "PILLBOX",
      name: "Pillbox Medical & EMS",
      sector: "Salud y Emergencias",
      access: "PÚBLICA",
      valuation: "$3,250,000",
      sharePrice: "$325.00",
      change: "+4.8%",
      up: true,
      totalPct: 100,
      availablePct: 24,
      playerPct: 12,
      marketOfferPct: 6,
      costBasis: "$298.00",
      pnl: "+$324.00",
      volume24h: "$284,900",
      note: "Alta demanda en turnos de guardia y suministros médicos.",
      bars: [18, 52, 29, 74, 46, 92, 58, 84],
    },
    {
      ticker: "WEAZEL",
      name: "Weazel News Network",
      sector: "Medios y Comunicación",
      access: "PÚBLICA",
      valuation: "$1,920,000",
      sharePrice: "$192.00",
      change: "-2.1%",
      up: false,
      totalPct: 100,
      availablePct: 31,
      playerPct: 8,
      marketOfferPct: 9,
      costBasis: "$205.00",
      pnl: "-$104.00",
      volume24h: "$96,150",
      note: "Fluctuación ligada a coberturas especiales y publicidad en ciudad.",
      bars: [84, 41, 69, 27, 63, 22, 49, 19],
    },
    {
      ticker: "DYNASTY8",
      name: "Dynasty 8 Real Estate",
      sector: "Inmobiliaria",
      access: "PÚBLICA",
      valuation: "$5,600,000",
      sharePrice: "$560.00",
      change: "+6.2%",
      up: true,
      totalPct: 100,
      availablePct: 15,
      playerPct: 18,
      marketOfferPct: 7,
      costBasis: "$510.00",
      pnl: "+$900.00",
      volume24h: "$412,300",
      note: "Impulsada por compraventa de propiedades y reformas.",
      bars: [21, 57, 34, 82, 48, 76, 61, 95],
    },
    {
      ticker: "UWU",
      name: "UwU Café & Lounge",
      sector: "Hostelería y Ocio",
      access: "PÚBLICA",
      valuation: "$1,180,000",
      sharePrice: "$118.00",
      change: "+9.3%",
      up: true,
      totalPct: 100,
      availablePct: 19,
      playerPct: 15,
      marketOfferPct: 4,
      costBasis: "$102.00",
      pnl: "+$240.00",
      volume24h: "$158,700",
      note: "Fuerte rotación de pedidos y eventos en zona céntrica.",
      bars: [16, 48, 26, 67, 42, 79, 55, 90],
    },
    {
      ticker: "LSCUST",
      name: "LS Customs & Motor",
      sector: "Talleres y Tuning",
      access: "PRIVADA",
      valuation: "$2,740,000",
      sharePrice: "$274.00",
      change: "-1.6%",
      up: false,
      totalPct: 100,
      availablePct: 10,
      playerPct: 5,
      marketOfferPct: 5,
      costBasis: "$280.00",
      pnl: "-$30.00",
      volume24h: "$193,400",
      note: "Cuota privada limitada; 5% en subasta/reventa entre jugadores.",
      bars: [72, 38, 64, 29, 58, 24, 47, 31],
    },
  ];

  // 6 criptomonedas de muestra
  const CRYPTOS = [
    {
      symbol: "BWS",
      name: "Bawsaq Coin",
      price: "$1,420.00",
      change: "+8.4%",
      up: true,
      cap: "$18.2M",
      held: "1.45 BWS",
      bars: [22, 68, 35, 84, 49, 73, 57, 94],
    },
    {
      symbol: "LSC",
      name: "LosSantosChain",
      price: "$318.50",
      change: "-3.7%",
      up: false,
      cap: "$6.4M",
      held: "6.00 LSC",
      bars: [86, 44, 71, 28, 54, 21, 46, 17],
    },
    {
      symbol: "VWD",
      name: "Vinewood Token",
      price: "$89.10",
      change: "+12.1%",
      up: true,
      cap: "$4.1M",
      held: "22.00 VWD",
      bars: [15, 59, 28, 76, 44, 88, 62, 97],
    },
    {
      symbol: "MTN",
      name: "MazeNet",
      price: "$640.00",
      change: "+2.3%",
      up: true,
      cap: "$9.8M",
      held: "0.75 MTN",
      bars: [32, 61, 39, 72, 47, 68, 53, 81],
    },
    {
      symbol: "ZNC",
      name: "Zancudo Hash",
      price: "$27.80",
      change: "-6.9%",
      up: false,
      cap: "$1.9M",
      held: "45.00 ZNC",
      bars: [90, 52, 74, 33, 58, 25, 41, 18],
    },
    {
      symbol: "SHD",
      name: "ShadowBlock",
      price: "$2,890.00",
      change: "+5.0%",
      up: true,
      cap: "$24.5M",
      held: "0.20 SHD",
      bars: [27, 64, 36, 79, 51, 85, 63, 91],
    },
  ];

  // Racks / servidores de muestra asociados a propiedades (QB-Housing)
  const PROPERTY_RACKS = [
    {
      rackId: "RACK-01",
      property: "Ático Eclipse Towers #14",
      housingTag: "Rockford Hills",
      status: "MINANDO",
      hashrate: "485 MH/s",
      temp: "63°C",
      targetCrypto: "BWS",
      components: [
        { part: "4x GPU Rig X9-4090", spec: "320 MH/s · 63°C" },
        { part: "2x Tarjeta ASIC Lite", spec: "165 MH/s · 58°C" },
        { part: "Fuente Redundante 2000W", spec: "94% Eficiencia" },
      ],
    },
    {
      rackId: "RACK-02",
      property: "Casa Vinewood Hills #08",
      housingTag: "Vinewood Hills",
      status: "MINANDO",
      hashrate: "240 MH/s",
      temp: "57°C",
      targetCrypto: "VWD",
      components: [
        { part: "2x GPU Rig X9-4090", spec: "160 MH/s · 57°C" },
        { part: "1x Tarjeta ASIC Lite", spec: "80 MH/s · 54°C" },
        { part: "Fuente Modular 1200W", spec: "91% Eficiencia" },
      ],
    },
    {
      rackId: "RACK-03",
      property: "Almacén Puerto LS #03",
      housingTag: "La Puerta",
      status: "EN ESPERA",
      hashrate: "0 MH/s",
      temp: "29°C",
      targetCrypto: "SHD",
      components: [
        { part: "Bastidor Servidor 8U", spec: "4 bahías libres" },
        { part: "1x GPU Rig Pro-80", spec: "Instalada · Sin activar" },
        { part: "Refrigeración Aire Pro", spec: "29°C estable" },
      ],
    },
  ];

  let rootEl = null;
  let activeTab = "invest"; // "invest" | "crypto"
  let selectedTicker = "PILLBOX";
  let selectedSymbol = "BWS";
  let lastPreviewAction = "";

  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[ch],
    );

  const icon = (name, cls = "ui-icon") =>
    typeof window.iconifySvg === "function" ? window.iconifySvg(name, cls) : "";

  function renderSparkline(bars = [], options = {}) {
    const label = options.label || "0%";
    const largeClass = options.large ? "is-large" : "";

    return `
      <div class="bsq-chart-box ${largeClass}" aria-hidden="true">
        <span class="bsq-chart-zero-label">${esc(label)}</span>
        <div class="bsq-chart-zero-line"></div>
        <div class="bsq-sparkline">
          ${bars
            .map((rawVal) => {
              const val = Math.max(8, Math.min(100, Number(rawVal) || 20));
              const isDip = val < 35;
              return `
                <div class="bsq-spark-slot">
                  <span class="bsq-spark-bar ${isDip ? "is-dip" : ""}" style="--spark-height:${val}%"></span>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  function renderInvestPage() {
    const company = COMPANIES.find((c) => c.ticker === selectedTicker) || COMPANIES[0];
    const isPrivate = company.access === "PRIVADA";

    return `
      <div class="bsq-two-col">
        <div>
          <div class="bsq-section-title">
            <div>
              <span class="bsq-eyebrow">BOLSA DE EMPRESAS · 100% ACCIONES</span>
              <h3>Empresas del servidor</h3>
            </div>
            <span class="bsq-tag">${COMPANIES.length} empresas</span>
          </div>

          <div class="bsq-cards-grid-2">
            ${COMPANIES.map(
              (c) => `
              <article class="bsq-card is-clickable ${c.ticker === company.ticker ? "is-selected" : ""}" data-bsq-company="${esc(c.ticker)}">
                <div class="bsq-card-head">
                  <div>
                    <span class="bsq-badge ${c.access === "PRIVADA" ? "is-private" : ""}">${esc(c.ticker)} · ${esc(c.access)}</span>
                    <h4 class="bsq-card-title">${esc(c.name)}</h4>
                    <div class="bsq-card-sub">${esc(c.sector)} · Valuación ${esc(c.valuation)}</div>
                  </div>
                  <div class="bsq-price-col">
                    <strong>${esc(c.sharePrice)}</strong>
                    <span class="bsq-pct ${c.up ? "up" : "down"}">${esc(c.change)}</span>
                  </div>
                </div>

                <div class="bsq-pool-bar">
                  <div class="bsq-pool-labels">
                    <span>Tuyas: ${c.playerPct}%</span>
                    <span>Libres: ${c.availablePct}%</span>
                    <span>Venta/Subasta: ${c.marketOfferPct}%</span>
                  </div>
                  <div class="bsq-track">
                    <div class="bsq-fill" style="--fill-width:${Math.min(100, c.playerPct + c.marketOfferPct)}%"></div>
                  </div>
                </div>

                ${renderSparkline(c.bars)}
              </article>
            `,
            ).join("")}
          </div>
        </div>

        <aside class="bsq-panel">
          <div>
            <span class="bsq-eyebrow">FICHA Y ESTADÍSTICAS DE MUESTRA</span>
            <h3>${esc(company.name)} (${esc(company.ticker)})</h3>
            <div class="bsq-card-sub">${esc(company.note)}</div>
          </div>

          ${renderSparkline(company.bars, { large: true, label: "0%" })}

          <div class="bsq-stats-table">
            <div class="bsq-stat-cell"><span>Valuación</span><strong>${esc(company.valuation)}</strong></div>
            <div class="bsq-stat-cell"><span>Precio / 1%</span><strong>${esc(company.sharePrice)}</strong></div>
            <div class="bsq-stat-cell"><span>Tus acciones</span><strong>${company.playerPct}%</strong></div>
            <div class="bsq-stat-cell"><span>Disponibles</span><strong>${company.availablePct}%</strong></div>
            <div class="bsq-stat-cell"><span>Coste medio</span><strong>${esc(company.costBasis)}</strong></div>
            <div class="bsq-stat-cell"><span>Ganancia / Pérdida</span><strong>${esc(company.pnl)}</strong></div>
            <div class="bsq-stat-cell"><span>En venta / Subasta</span><strong>${company.marketOfferPct}%</strong></div>
            <div class="bsq-stat-cell"><span>Volumen 24h</span><strong>${esc(company.volume24h)}</strong></div>
          </div>

          <div class="bsq-btn-row">
            <button type="button" class="bsq-action-btn primary" data-bsq-action="Comprar acciones (${company.ticker})">
              ${icon("plus", "ui-icon")}
              <span>Comprar</span>
            </button>
            <button type="button" class="bsq-action-btn danger" data-bsq-action="Poner a la venta (${company.ticker})">
              <span>Vender mis %</span>
            </button>
          </div>

          <div class="bsq-btn-row">
            <button type="button" class="bsq-action-btn" data-bsq-action="Subastar acciones (${company.ticker})">
              ${icon("chart-candle", "ui-icon")}
              <span>Subastar</span>
            </button>
            <button type="button" class="bsq-action-btn" data-bsq-action="Ofertas P2P entre jugadores (${company.ticker})">
              <span>Mercado P2P</span>
            </button>
          </div>

          <div class="bsq-card-sub">
            ${
              isPrivate
                ? "Esta empresa figura como PRIVADA en la maqueta (ideal para restringir compra directa o exigir permiso)."
                : "Empresa abierta a compra de acciones libres y reventa/subasta entre jugadores."
            }
          </div>
        </aside>
      </div>
    `;
  }

  function renderCryptoPage() {
    const coin = CRYPTOS.find((c) => c.symbol === selectedSymbol) || CRYPTOS[0];

    return `
      <div class="bsq-two-col">
        <div>
          <div class="bsq-section-title">
            <div>
              <span class="bsq-eyebrow">MERCADO CRIPTO · 6 MONEDAS DE MUESTRA</span>
              <h3>Criptomonedas</h3>
            </div>
            <span class="bsq-tag">6 activos</span>
          </div>

          <div class="bsq-cards-grid-2">
            ${CRYPTOS.map(
              (c) => `
              <article class="bsq-card is-clickable ${c.symbol === coin.symbol ? "is-selected" : ""}" data-bsq-crypto="${esc(c.symbol)}">
                <div class="bsq-card-head">
                  <div>
                    <span class="bsq-badge">${esc(c.symbol)}</span>
                    <h4 class="bsq-card-title">${esc(c.name)}</h4>
                    <div class="bsq-card-sub">Cap. ${esc(c.cap)} · Tienes ${esc(c.held)}</div>
                  </div>
                  <div class="bsq-price-col">
                    <strong>${esc(c.price)}</strong>
                    <span class="bsq-pct ${c.up ? "up" : "down"}">${esc(c.change)}</span>
                  </div>
                </div>
                ${renderSparkline(c.bars)}
              </article>
            `,
            ).join("")}
          </div>
        </div>

        <aside class="bsq-panel">
          <div>
            <span class="bsq-eyebrow">PANEL CRIPTO · MUESTRA</span>
            <h3>${esc(coin.name)} (${esc(coin.symbol)})</h3>
            <div class="bsq-card-sub">Cotización y estadísticas de muestra</div>
          </div>

          ${renderSparkline(coin.bars, { large: true, label: "0$" })}

          <div class="bsq-stats-table">
            <div class="bsq-stat-cell"><span>Precio actual</span><strong>${esc(coin.price)}</strong></div>
            <div class="bsq-stat-cell"><span>Variación</span><strong>${esc(coin.change)}</strong></div>
            <div class="bsq-stat-cell"><span>Tu balance</span><strong>${esc(coin.held)}</strong></div>
            <div class="bsq-stat-cell"><span>Capitalización</span><strong>${esc(coin.cap)}</strong></div>
          </div>

          <div class="bsq-btn-row">
            <button type="button" class="bsq-action-btn primary" data-bsq-action="Comprar ${coin.symbol}">
              <span>Comprar</span>
            </button>
            <button type="button" class="bsq-action-btn danger" data-bsq-action="Vender ${coin.symbol}">
              <span>Vender</span>
            </button>
          </div>

          <div class="bsq-btn-row">
            <button type="button" class="bsq-action-btn" data-bsq-action="Crear criptomoneda">
              ${icon("plus", "ui-icon")}
              <span>Crear cripto</span>
            </button>
            <button type="button" class="bsq-action-btn" data-bsq-action="Fluctuar / devaluar">
              ${icon("activity", "ui-icon")}
              <span>Fluctuación</span>
            </button>
          </div>
        </aside>
      </div>

      <section class="bsq-racks-section">
        <div class="bsq-section-title">
          <div>
            <span class="bsq-eyebrow">PROPIEDADES Y HARDWARE</span>
            <h3>Racks y servidores en tus propiedades</h3>
          </div>
          <span class="bsq-tag">${PROPERTY_RACKS.length} racks activos</span>
        </div>

        <div class="bsq-racks-grid">
          ${PROPERTY_RACKS.map(
            (r) => `
            <article class="bsq-card">
              <div class="bsq-card-head">
                <div>
                  <span class="bsq-badge">${esc(r.rackId)} · ${esc(r.status)}</span>
                  <h4 class="bsq-card-title">${esc(r.property)}</h4>
                  <div class="bsq-card-sub">${esc(r.housingTag)}</div>
                </div>
                <div class="bsq-price-col">
                  <strong>${esc(r.hashrate)}</strong>
                  <span class="bsq-card-sub">${esc(r.temp)} · ${esc(r.targetCrypto)}</span>
                </div>
              </div>

              <div class="bsq-hw-list">
                ${r.components
                  .map(
                    (comp) => `
                  <div class="bsq-hw-item">
                    <span>${esc(comp.part)}</span>
                    <strong>${esc(comp.spec)}</strong>
                  </div>
                `,
                  )
                  .join("")}
              </div>

              <div class="bsq-btn-row" data-dp-style="dp-bawsaq-margin-top-10px">
                <button type="button" class="bsq-action-btn primary" data-bsq-action="Gestionar rack ${r.rackId}">
                  ${icon("cpu", "ui-icon")}
                  <span>Gestionar rack</span>
                </button>
                <button type="button" class="bsq-action-btn" data-bsq-action="Ver propiedad ${r.property}">
                  <span>Propiedad</span>
                </button>
              </div>
            </article>
          `,
          ).join("")}
        </div>
      </section>
    `;
  }

  function renderApp() {
    if (!rootEl) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(rootEl, renderAppInner);
    } else {
      renderAppInner();
    }
  }

  function renderAppInner() {
    if (!rootEl) return;

    rootEl.innerHTML = `
      <header class="bsq-header">
        <div class="bsq-brand">
          <div class="bsq-brand-icon">${icon("chart-candle", "ui-icon")}</div>
          <div>
            <span class="bsq-kicker">IFRUIT OS · BOLSA Y CRIPTO</span>
            <div class="bsq-title-row">
              <h2>BAWSAQ</h2>
            </div>
          </div>
        </div>

        <nav class="bsq-main-tabs" role="tablist" aria-label="Pestañas de Bawsaq">
          <button type="button" class="bsq-main-tab ${activeTab === "invest" ? "active" : ""}" data-bsq-tab="invest">
            ${icon("building-bank", "ui-icon")}
            <span>Invertir</span>
          </button>
          <button type="button" class="bsq-main-tab ${activeTab === "crypto" ? "active" : ""}" data-bsq-tab="crypto">
            ${icon("currency-bitcoin", "ui-icon")}
            <span>Criptos</span>
          </button>
        </nav>

        <div class="bsq-header-summary">
          <div><span>Cartera</span><strong>$14,820.00</strong></div>
          <div><span>Racks</span><strong>${PROPERTY_RACKS.length}</strong></div>
        </div>
      </header>

      <main class="bsq-content">
        ${activeTab === "crypto" ? renderCryptoPage() : renderInvestPage()}
      </main>
    `;
  }

  function bindEvents() {
    if (!rootEl || rootEl.dataset.bound) return;
    rootEl.dataset.bound = "1";

    rootEl.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-bsq-tab]");
      if (tabBtn) {
        activeTab = tabBtn.dataset.bsqTab === "crypto" ? "crypto" : "invest";
        renderApp();
        return;
      }

      const compCard = e.target.closest("[data-bsq-company]");
      if (compCard) {
        selectedTicker = compCard.dataset.bsqCompany || "PILLBOX";
        renderApp();
        return;
      }

      const cryptoCard = e.target.closest("[data-bsq-crypto]");
      if (cryptoCard) {
        selectedSymbol = cryptoCard.dataset.bsqCrypto || "BWS";
        renderApp();
        return;
      }

      const actBtn = e.target.closest("[data-bsq-action]");
      if (actBtn) {
        lastPreviewAction = actBtn.dataset.bsqAction || "Botón de muestra";
        renderApp();
      }
    });
  }

  function ensureContainer() {
    if (rootEl) return rootEl;
    const appHost = document.querySelector(".application");
    if (!appHost) return null;

    rootEl = document.getElementById("bawsaq-app");
    if (!rootEl) {
      rootEl = document.createElement("section");
      rootEl.id = "bawsaq-app";
      rootEl.className = "bawsaq-app";
      rootEl.setAttribute("aria-label", "Bawsaq");
      rootEl.hidden = true;
      host.appendChild(rootEl);
    }

    bindEvents();
    return rootEl;
  }

  function openBawsaq() {
    const el = ensureContainer();
    if (!el) return;

    if (typeof window.hideOverlayApps === "function") {
      window.hideOverlayApps();
    }

    const desktopScreen = document.getElementById("desktop-screen");
    const desktopStatusbar = document.getElementById("desktop-statusbar");
    const homeButton = document.getElementById("home-button");
    const application = document.querySelector(".application");

    if (desktopScreen) desktopScreen.hidden = true;
    if (desktopStatusbar) desktopStatusbar.hidden = false;
    if (homeButton) homeButton.hidden = false;
    if (application) application.hidden = false;

    el.hidden = false;
    if (typeof state !== "undefined") {
      state.appOpen = true;
      state.screen = APP_ID;
    }
    if (typeof saveUiState === "function") {
      saveUiState();
    }

    renderApp();
  }

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = openBawsaq;
})();
