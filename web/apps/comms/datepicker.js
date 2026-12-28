// ============================================================================
// DP-PHONE · SELECTOR DE FECHA CUSTOM (BASADO EN DP-MULTICHARACTER)
// Doble fila Año/Mes + Grid 3x4 Meses + Lista Años · Universal para todas apps
// ============================================================================
(() => {
  const MONTHS_ES = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ];
  const WEEKDAYS_ES = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];

  const ico = (name) => (window.iconifySvg ? window.iconifySvg(name, "ui-icon") : "");

  const pad2 = (n) => String(n).padStart(2, "0");

  function parseIsoDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || "").trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]) - 1;
    const d = Number(m[3]);
    const dt = new Date(y, mo, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return null;
    return dt;
  }

  function toIsoDate(dt) {
    return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
  }

  let popEl = null;
  let activeInput = null;
  let viewYear = new Date().getFullYear();
  let viewMonth = new Date().getMonth();
  let selectedIso = "";
  let subPanel = null; // null | "month" | "year"

  function ensurePopover() {
    if (popEl) return popEl;
    popEl = document.createElement("div");
    popEl.id = "dp-global-datepicker";
    popEl.className = "dp-fp-calendar";
    popEl.hidden = true;
    document.body.appendChild(popEl);

    popEl.addEventListener("wheel", (e) => e.stopPropagation());
    popEl.addEventListener("click", (e) => {
      e.stopPropagation();

      if (e.target.closest("[data-fp-prev-year]")) {
        viewYear = Math.max(1920, viewYear - 1);
        renderPopover();
        return;
      }
      if (e.target.closest("[data-fp-next-year]")) {
        viewYear = Math.min(2060, viewYear + 1);
        renderPopover();
        return;
      }
      if (e.target.closest("[data-fp-prev-month]")) {
        viewMonth -= 1;
        if (viewMonth < 0) {
          viewMonth = 11;
          viewYear = Math.max(1920, viewYear - 1);
        }
        renderPopover();
        return;
      }
      if (e.target.closest("[data-fp-next-month]")) {
        viewMonth += 1;
        if (viewMonth > 11) {
          viewMonth = 0;
          viewYear = Math.min(2060, viewYear + 1);
        }
        renderPopover();
        return;
      }
      if (e.target.closest("[data-fp-toggle-year]")) {
        subPanel = subPanel === "year" ? null : "year";
        renderPopover();
        const selYr = popEl.querySelector(".dp-fp-year-btn.is-selected");
        selYr?.scrollIntoView({ block: "center" });
        return;
      }
      if (e.target.closest("[data-fp-toggle-month]")) {
        subPanel = subPanel === "month" ? null : "month";
        renderPopover();
        return;
      }

      const pickMonth = e.target.closest("[data-fp-pick-month]");
      if (pickMonth) {
        viewMonth = Number(pickMonth.dataset.fpPickMonth);
        subPanel = null;
        renderPopover();
        return;
      }

      const pickYear = e.target.closest("[data-fp-pick-year]");
      if (pickYear) {
        viewYear = Number(pickYear.dataset.fpPickYear);
        subPanel = null;
        renderPopover();
        return;
      }

      const pickDay = e.target.closest("[data-fp-pick-day]");
      if (pickDay) {
        commitValue(pickDay.dataset.fpPickDay || "");
        return;
      }

      if (e.target.closest("[data-fp-today]")) {
        commitValue(toIsoDate(new Date()));
        return;
      }
      if (e.target.closest("[data-fp-clear]")) {
        commitValue("");
        return;
      }
    });

    document.addEventListener("mousedown", (e) => {
      if (!popEl || popEl.hidden) return;
      if (e.target === activeInput || popEl.contains(e.target)) return;
      closePicker();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && popEl && !popEl.hidden) closePicker();
    });

    return popEl;
  }

  function commitValue(iso) {
    if (activeInput) {
      activeInput.value = iso;
      activeInput.dispatchEvent(new Event("input", { bubbles: true }));
      activeInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    closePicker();
  }

  function closePicker() {
    if (popEl) popEl.hidden = true;
    activeInput = null;
    subPanel = null;
  }

  function buildDaysGrid() {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7; // Lunes = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const todayIso = toIsoDate(new Date());

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dt = new Date(viewYear, viewMonth - 1, d);
      cells.push({ iso: toIsoDate(dt), day: d, other: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ iso: toIsoDate(dt), day: d, other: false });
    }
    while (cells.length < 42) {
      const d = cells.length - (startOffset + daysInMonth) + 1;
      const dt = new Date(viewYear, viewMonth + 1, d);
      cells.push({ iso: toIsoDate(dt), day: d, other: true });
    }

    return cells
      .map((c) => {
        const cls = [
          "dp-fp-day",
          c.other ? "is-other" : "",
          c.iso === todayIso ? "is-today" : "",
          c.iso === selectedIso ? "is-selected" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return `<button type="button" class="${cls}" data-fp-pick-day="${c.iso}">${c.day}</button>`;
      })
      .join("");
  }

  function renderPopover() {
    const el = ensurePopover();
    let panelHtml = "";
    if (subPanel === "month") {
      panelHtml = `
        <div class="dp-fp-panel">
          <div class="dp-fp-panel-title">Selecciona el Mes</div>
          <div class="dp-fp-month-grid">
            ${MONTHS_ES.map(
              (m, idx) =>
                `<button type="button" class="dp-fp-month-btn ${idx === viewMonth ? "is-selected" : ""}" data-fp-pick-month="${idx}">${m}</button>`,
            ).join("")}
          </div>
        </div>
      `;
    } else if (subPanel === "year") {
      const years = [];
      for (let y = 2040; y >= 1940; y--) years.push(y);
      panelHtml = `
        <div class="dp-fp-panel">
          <div class="dp-fp-panel-title">Selecciona el Año</div>
          <div class="dp-fp-year-list">
            ${years
              .map(
                (y) =>
                  `<button type="button" class="dp-fp-year-btn ${y === viewYear ? "is-selected" : ""}" data-fp-pick-year="${y}">${y}</button>`,
              )
              .join("")}
          </div>
        </div>
      `;
    }

    el.innerHTML = `
      <div class="dp-fp-header">
        <div class="dp-fp-row">
          <button type="button" class="dp-fp-nav-btn" data-fp-prev-year title="Año anterior">${ico("chevron-left")}</button>
          <button type="button" class="dp-fp-center-btn" data-fp-toggle-year>${viewYear} ${ico("chevron-down")}</button>
          <button type="button" class="dp-fp-nav-btn" data-fp-next-year title="Año siguiente">${ico("chevron-right")}</button>
        </div>
        <div class="dp-fp-row">
          <button type="button" class="dp-fp-nav-btn" data-fp-prev-month title="Mes anterior">${ico("chevron-left")}</button>
          <button type="button" class="dp-fp-center-btn" data-fp-toggle-month>${MONTHS_ES[viewMonth]} ${ico("chevron-down")}</button>
          <button type="button" class="dp-fp-nav-btn" data-fp-next-month title="Mes siguiente">${ico("chevron-right")}</button>
        </div>
      </div>

      <div class="dp-fp-stack">
        <div class="dp-fp-weekdays">${WEEKDAYS_ES.map((w) => `<span>${w}</span>`).join("")}</div>
        <div class="dp-fp-days">${buildDaysGrid()}</div>
        ${panelHtml}
      </div>

      <div class="dp-fp-foot">
        <button type="button" class="dp-fp-foot-btn" data-fp-clear>Limpiar</button>
        <button type="button" class="dp-fp-foot-btn" data-fp-today>Hoy</button>
      </div>
    `;
  }

  function positionPopover(inputEl) {
    const el = ensurePopover();
    const r = inputEl.getBoundingClientRect();
    const popW = 286;
    const popH = 355;
    let left = r.left;
    if (left + popW > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popW - 12);
    }
    let top = r.bottom + 6;
    if (top + popH > window.innerHeight - 12) {
      top = Math.max(12, r.top - popH - 6);
    }
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }

  function openForInput(inputEl) {
    if (!inputEl) return;
    activeInput = inputEl;
    selectedIso = String(inputEl.value || "").trim();
    const parsed = parseIsoDate(selectedIso) || new Date();
    viewYear = parsed.getFullYear();
    viewMonth = parsed.getMonth();
    subPanel = null;
    const el = ensurePopover();
    renderPopover();
    el.hidden = false;
    positionPopover(inputEl);
  }

  // Delegación global: cualquier input con data-dp-datepicker abre el calendario custom automáticamente
  document.addEventListener("click", (e) => {
    const inp = e.target.closest?.("input[data-dp-datepicker]");
    if (!inp || inp.disabled) return;
    e.preventDefault();
    openForInput(inp);
  });

  window.DPDatePicker = {
    open: openForInput,
    close: closePicker,
  };
})();
