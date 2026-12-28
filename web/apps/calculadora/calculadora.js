// ==========================================
// CALCULADORA (calc) — ESTILO WINDOWS 11 + MULTI-MODO
// ==========================================
(window.DESKTOP_APPS ||= []).push({
  id: "calc",
  cat: "Productividad",
  name: "Calculadora",
  icon: "calculator",
  c: ["#ffb24d", "#e0701a"],
  desc: "Estándar, Científica, Gráfica, Programador, Fecha y Conversores",
  size: 25,
});

(() => {
  const APP_ID = "calc";
  const STORAGE_PREFIX = "dpPhone.calc.";

  const MODES = [
    { id: "standard", label: "Estándar", group: "Calculadora", icon: "calculator" },
    { id: "scientific", label: "Científica", group: "Calculadora", icon: "sliders" },
    { id: "graph", label: "Gráfica", group: "Calculadora", icon: "activity" },
    { id: "programmer", label: "Programador", group: "Calculadora", icon: "cpu" },
    { id: "date", label: "Fecha", group: "Calculadora", icon: "calendar" },
    { id: "currency", label: "Moneda", group: "Conversores", icon: "coins" },
    { id: "volume", label: "Volumen", group: "Conversores", icon: "droplet" },
    { id: "length", label: "Longitud", group: "Conversores", icon: "compass" },
  ];

  const CURRENCIES = {
    EUR: { name: "Euro", symbol: "€", rateFromUsd: 0.92 },
    USD: { name: "Dólar EE. UU.", symbol: "$", rateFromUsd: 1.0 },
    GBP: { name: "Libra esterlina", symbol: "£", rateFromUsd: 0.79 },
    JPY: { name: "Yen japonés", symbol: "¥", rateFromUsd: 154.0 },
    MXN: { name: "Peso mexicano", symbol: "$", rateFromUsd: 18.4 },
    ARS: { name: "Peso argentino", symbol: "$", rateFromUsd: 990.0 },
    CAD: { name: "Dólar canadiense", symbol: "C$", rateFromUsd: 1.38 },
  };

  const VOLUME_UNITS = {
    ml: { name: "Mililitro", abbr: "ml", factor: 1e-6 },
    cl: { name: "Centilitro", abbr: "cl", factor: 1e-5 },
    l: { name: "Litro", abbr: "L", factor: 1e-3 },
    m3: { name: "Metro cúbico", abbr: "m³", factor: 1.0 },
    floz: { name: "Onza líquida US", abbr: "fl oz", factor: 2.95735295625e-5 },
    gal: { name: "Galón US", abbr: "gal", factor: 0.003785411784 },
    pt: { name: "Pinta US", abbr: "pt", factor: 4.73176473e-4 },
  };

  const LENGTH_UNITS = {
    mm: { name: "Milímetro", abbr: "mm", factor: 0.001 },
    cm: { name: "Centímetro", abbr: "cm", factor: 0.01 },
    m: { name: "Metro", abbr: "m", factor: 1.0 },
    km: { name: "Kilómetro", abbr: "km", factor: 1000.0 },
    in: { name: "Pulgada", abbr: "in", factor: 0.0254 },
    ft: { name: "Pie", abbr: "ft", factor: 0.3048 },
    yd: { name: "Yarda", abbr: "yd", factor: 0.9144 },
    mi: { name: "Milla", abbr: "mi", factor: 1609.344 },
  };

  const escapeHtml = (v) =>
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

  const svg = (name, cls = "ui-icon") =>
    typeof window.iconifySvg === "function" ? window.iconifySvg(name, cls) : "";

  function getStorageKey() {
    const imei = window.PhoneData?.imei ? String(window.PhoneData.imei) : "default";
    return `${STORAGE_PREFIX}${imei}`;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDaysIso(isoStr, days) {
    const [y, m, d] = isoStr.split("-").map(Number);
    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
    dt.setUTCDate(dt.getUTCDate() + days);
    return dt.toISOString().slice(0, 10);
  }

  function defaultData() {
    const today = todayIso();
    return {
      mode: "standard",
      modesOpen: false,
      historyOpen: false,
      history: [],
      memory: 0,
      std: { display: "0", expr: "", resetNext: false },
      sci: { display: "0", expr: "", resetNext: false, deg: true, second: false },
      graph: { expr: "sin(x)", centerX: 0, centerY: 0, scale: 42 },
      prog: {
        base: "DEC",
        wordBits: 64,
        value: 255n,
        pendingOp: null,
        pendingVal: null,
        resetInput: false,
      },
      dateCalc: {
        subMode: "diff",
        fromDate: today,
        toDate: addDaysIso(today, 30),
        baseDate: today,
        op: "add",
        years: 0,
        months: 0,
        days: 7,
      },
      conv: {
        currency: { from: "EUR", to: "USD", amount: "100" },
        volume: { from: "l", to: "gal", amount: "10" },
        length: { from: "km", to: "mi", amount: "42.195" },
      },
    };
  }

  let calcData = defaultData();
  let rootEl = null;
  let resizeObserver = null;
  let graphHoverX = null;

  function serializeCalcState() {
    return {
      ...calcData,
      modesOpen: Boolean(calcData.modesOpen),
      historyOpen: Boolean(calcData.historyOpen),
      prog: {
        ...calcData.prog,
        value: calcData.prog.value.toString(),
        pendingVal:
          calcData.prog.pendingVal !== null && calcData.prog.pendingVal !== undefined
            ? calcData.prog.pendingVal.toString()
            : null,
      },
    };
  }

  function loadCalcData() {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        const base = defaultData();
        calcData = {
          ...base,
          ...parsed,
          modesOpen: Boolean(parsed.modesOpen),
          historyOpen: Boolean(parsed.historyOpen),
          std: { ...base.std, ...(parsed.std || {}) },
          sci: { ...base.sci, ...(parsed.sci || {}) },
          graph: { ...base.graph, ...(parsed.graph || {}) },
          prog: {
            ...base.prog,
            ...(parsed.prog || {}),
            value: BigInt(parsed.prog?.value ?? 255),
            pendingVal:
              parsed.prog?.pendingVal !== null && parsed.prog?.pendingVal !== undefined
                ? BigInt(parsed.prog.pendingVal)
                : null,
          },
          dateCalc: { ...base.dateCalc, ...(parsed.dateCalc || {}) },
          conv: {
            currency: { ...base.conv.currency, ...(parsed.conv?.currency || {}) },
            volume: { ...base.conv.volume, ...(parsed.conv?.volume || {}) },
            length: { ...base.conv.length, ...(parsed.conv?.length || {}) },
          },
          history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : [],
        };
      } else {
        calcData = defaultData();
      }
    } catch {
      calcData = defaultData();
    }
  }

  function saveCalcData() {
    const payload = serializeCalcState();
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(payload));
    } catch {}

    if (typeof window.nui === "function" && window.PhoneData?.imei) {
      window
        .nui("saveCalcState", {
          imei: window.PhoneData.imei,
          state: payload,
        })
        .catch(() => {});
    }
  }

  function formatNumber(n) {
    if (!Number.isFinite(n)) return "Error";
    if (Object.is(n, -0)) n = 0;
    const abs = Math.abs(n);
    if (abs !== 0 && (abs >= 1e12 || abs < 1e-8)) {
      return Number(n.toPrecision(8)).toString();
    }
    const rounded = Math.round(n * 1e10) / 1e10;
    return String(rounded);
  }

  function pushHistory(modeLabel, expression, result) {
    calcData.history.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mode: modeLabel,
      expr: expression,
      result: String(result),
      time: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
    });
    if (calcData.history.length > 40) calcData.history.length = 40;
    saveCalcData();
  }

  function toastInfo(title, message, icon = "calculator") {
    if (typeof window.showNotification === "function") {
      window.showNotification({
        appName: "Calculadora",
        icon,
        title,
        message,
        duration: 2400,
      });
    }
  }

  function factorial(n) {
    if (n < 0 || !Number.isInteger(n) || n > 170) return NaN;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  function evaluateMathExpression(rawExpr, degMode = true) {
    let expr = String(rawExpr || "").trim();
    if (!expr) return 0;

    expr = expr
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/−/g, "-")
      .replace(/π/g, `(${Math.PI})`)
      .replace(/\be\b/g, `(${Math.E})`);

    expr = expr.replace(/(\d+(?:\.\d+)?)\s*([+\-])\s*(\d+(?:\.\d+)?)%/g, (_, a, op, p) => {
      return `${a} ${op} (${a} * (${p} / 100))`;
    });
    expr = expr.replace(/(\d+(?:\.\d+)?)%/g, "($1 / 100)");
    expr = expr.replace(/\^/g, "**");
    expr = expr.replace(/(\d+)!/g, (_, num) => `(__fact(${num}))`);

    const toAngle = (val) => (degMode ? (val * Math.PI) / 180 : val);
    const fromAngle = (val) => (degMode ? (val * 180) / Math.PI : val);

    const scope = {
      __fact: factorial,
      sin: (x) => Math.sin(toAngle(x)),
      cos: (x) => Math.cos(toAngle(x)),
      tan: (x) => Math.tan(toAngle(x)),
      asin: (x) => fromAngle(Math.asin(x)),
      acos: (x) => fromAngle(Math.acos(x)),
      atan: (x) => fromAngle(Math.atan(x)),
      sqrt: (x) => Math.sqrt(x),
      cbrt: (x) => Math.cbrt(x),
      abs: (x) => Math.abs(x),
      log: (x) => Math.log10(x),
      ln: (x) => Math.log(x),
      exp: (x) => Math.exp(x),
      pow10: (x) => Math.pow(10, x),
      floor: (x) => Math.floor(x),
      ceil: (x) => Math.ceil(x),
    };

    const cleaned = expr.replace(
      /\b(sin|cos|tan|asin|acos|atan|sqrt|cbrt|abs|log|ln|exp|pow10|floor|ceil|__fact)\b/g,
      "",
    );
    if (/[^0-9+\-*/().%\s*eE]/.test(cleaned)) {
      throw new Error("Expresión no válida");
    }

    const fn = new Function(...Object.keys(scope), `"use strict"; return (${expr});`);
    const out = fn(...Object.values(scope));
    if (typeof out !== "number" || !Number.isFinite(out)) {
      throw new Error("Resultado indefinido");
    }
    return out;
  }

  function maskWord(bigVal) {
    const bits = BigInt(calcData.prog.wordBits || 64);
    const mod = 1n << bits;
    const half = 1n << (bits - 1n);
    let u = bigVal % mod;
    if (u < 0n) u += mod;
    return u >= half ? u - mod : u;
  }

  function unsignedWord(bigVal) {
    const bits = BigInt(calcData.prog.wordBits || 64);
    const mod = 1n << bits;
    let u = bigVal % mod;
    if (u < 0n) u += mod;
    return u;
  }

  function formatBases(bigVal) {
    const u = unsignedWord(bigVal);
    const signed = maskWord(bigVal);
    return {
      hex: u.toString(16).toUpperCase() || "0",
      dec: signed.toString(10),
      oct: u.toString(8) || "0",
      bin: u.toString(2) || "0",
    };
  }

  function parseInBase(str, base) {
    const s = String(str || "").trim();
    if (!s || s === "-") return 0n;
    const radix = base === "HEX" ? 16 : base === "DEC" ? 10 : base === "OCT" ? 8 : 2;
    if (base === "DEC") {
      return maskWord(BigInt(s));
    }
    return maskWord(
      BigInt.asIntN(
        calcData.prog.wordBits || 64,
        BigInt(`0x${s.replace(/[^0-9a-fA-F]/g, "") || "0"}`) * 0n + parseInt(s, radix),
      ),
    );
  }

  function setProgValue(nextBig) {
    calcData.prog.value = maskWord(nextBig);
    saveCalcData();
  }

  function applyProgBinaryOp(op) {
    const cur = calcData.prog.value;
    if (calcData.prog.pendingOp && calcData.prog.pendingVal !== null) {
      const prev = calcData.prog.pendingVal;
      let res = cur;
      switch (calcData.prog.pendingOp) {
        case "ADD":
          res = prev + cur;
          break;
        case "SUB":
          res = prev - cur;
          break;
        case "MUL":
          res = prev * cur;
          break;
        case "DIV":
          res = cur !== 0n ? prev / cur : 0n;
          break;
        case "AND":
          res = prev & cur;
          break;
        case "OR":
          res = prev | cur;
          break;
        case "XOR":
          res = prev ^ cur;
          break;
        case "SHL":
          res = prev << BigInt(Math.max(0, Number(cur & 63n)));
          break;
        case "SHR":
          res = prev >> BigInt(Math.max(0, Number(cur & 63n)));
          break;
      }
      calcData.prog.value = maskWord(res);
    }
    calcData.prog.pendingVal = calcData.prog.value;
    calcData.prog.pendingOp = op;
    calcData.prog.resetInput = true;
    saveCalcData();
  }

  function evalProgEquals() {
    if (!calcData.prog.pendingOp || calcData.prog.pendingVal === null) return;
    const prev = calcData.prog.pendingVal;
    const cur = calcData.prog.value;
    let res = cur;
    const symMap = {
      ADD: "+",
      SUB: "−",
      MUL: "×",
      DIV: "÷",
      AND: "AND",
      OR: "OR",
      XOR: "XOR",
      SHL: "<<",
      SHR: ">>",
    };
    const sym = symMap[calcData.prog.pendingOp] || calcData.prog.pendingOp;
    switch (calcData.prog.pendingOp) {
      case "ADD":
        res = prev + cur;
        break;
      case "SUB":
        res = prev - cur;
        break;
      case "MUL":
        res = prev * cur;
        break;
      case "DIV":
        res = cur !== 0n ? prev / cur : 0n;
        break;
      case "AND":
        res = prev & cur;
        break;
      case "OR":
        res = prev | cur;
        break;
      case "XOR":
        res = prev ^ cur;
        break;
      case "SHL":
        res = prev << BigInt(Math.max(0, Number(cur & 63n)));
        break;
      case "SHR":
        res = prev >> BigInt(Math.max(0, Number(cur & 63n)));
        break;
    }
    const masked = maskWord(res);
    const bases = formatBases(masked);
    const leftStr =
      calcData.prog.base === "HEX" ? prev.toString(16).toUpperCase() : prev.toString(10);
    const rightStr =
      calcData.prog.base === "HEX" ? cur.toString(16).toUpperCase() : cur.toString(10);
    const outStr = calcData.prog.base === "HEX" ? bases.hex : bases.dec;
    pushHistory(`Prog (${calcData.prog.base})`, `${leftStr} ${sym} ${rightStr}`, outStr);
    calcData.prog.value = masked;
    calcData.prog.pendingOp = null;
    calcData.prog.pendingVal = null;
    calcData.prog.resetInput = true;
    saveCalcData();
  }

  function computeDateDiff(fromIso, toIso) {
    const [y1, m1, d1] = (fromIso || todayIso()).split("-").map(Number);
    const [y2, m2, d2] = (toIso || todayIso()).split("-").map(Number);
    const dt1 = new Date(Date.UTC(y1, m1 - 1, d1));
    const dt2 = new Date(Date.UTC(y2, m2 - 1, d2));
    const msDay = 86400000;
    const totalDays = Math.round((dt2 - dt1) / msDay);
    const absDays = Math.abs(totalDays);
    const direction = totalDays >= 0 ? "posterior" : "anterior";

    let start = totalDays >= 0 ? dt1 : dt2;
    let end = totalDays >= 0 ? dt2 : dt1;
    let years = end.getUTCFullYear() - start.getUTCFullYear();
    let months = end.getUTCMonth() - start.getUTCMonth();
    let days = end.getUTCDate() - start.getUTCDate();

    if (days < 0) {
      months -= 1;
      const prevMonthLast = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 0));
      days += prevMonthLast.getUTCDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    const weeks = Math.floor(absDays / 7);
    const remDaysAfterWeeks = absDays % 7;

    return { totalDays, absDays, direction, years, months, days, weeks, remDaysAfterWeeks };
  }

  function computeDateAddSub(baseIso, op, years, months, days) {
    const [y0, m0, d0] = (baseIso || todayIso()).split("-").map(Number);
    const sign = op === "sub" ? -1 : 1;
    const dt = new Date(
      Date.UTC(
        y0 + sign * (Number(years) || 0),
        m0 - 1 + sign * (Number(months) || 0),
        d0 + sign * (Number(days) || 0),
      ),
    );
    const iso = dt.toISOString().slice(0, 10);
    const formatted = new Intl.DateTimeFormat("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
    return { iso, formatted };
  }

  function computeConversion(kind) {
    const cfg = calcData.conv[kind];
    const amt = parseFloat(String(cfg.amount || "0").replace(",", "."));
    if (!Number.isFinite(amt)) return { value: "0", rateText: "" };

    if (kind === "currency") {
      const from = CURRENCIES[cfg.from] || CURRENCIES.EUR;
      const to = CURRENCIES[cfg.to] || CURRENCIES.USD;
      const usdVal = amt / from.rateFromUsd;
      const converted = usdVal * to.rateFromUsd;
      const unitRate = (1 / from.rateFromUsd) * to.rateFromUsd;
      return {
        value: formatNumber(converted),
        rateText: `1 ${cfg.from} ≈ ${formatNumber(unitRate)} ${cfg.to}`,
      };
    }

    if (kind === "volume") {
      const from = VOLUME_UNITS[cfg.from] || VOLUME_UNITS.l;
      const to = VOLUME_UNITS[cfg.to] || VOLUME_UNITS.gal;
      const m3 = amt * from.factor;
      const converted = m3 / to.factor;
      const unitRate = from.factor / to.factor;
      return {
        value: formatNumber(converted),
        rateText: `1 ${from.abbr} = ${formatNumber(unitRate)} ${to.abbr}`,
      };
    }

    const from = LENGTH_UNITS[cfg.from] || LENGTH_UNITS.km;
    const to = LENGTH_UNITS[cfg.to] || LENGTH_UNITS.mi;
    const meters = amt * from.factor;
    const converted = meters / to.factor;
    const unitRate = from.factor / to.factor;
    return {
      value: formatNumber(converted),
      rateText: `1 ${from.abbr} = ${formatNumber(unitRate)} ${to.abbr}`,
    };
  }

  function evalGraphY(exprStr, x) {
    let f = String(exprStr || "sin(x)")
      .trim()
      .toLowerCase()
      .replace(/\^/g, "**")
      .replace(/π/g, `(${Math.PI})`)
      .replace(/\bsin\b/g, "Math.sin")
      .replace(/\bcos\b/g, "Math.cos")
      .replace(/\btan\b/g, "Math.tan")
      .replace(/\basin\b/g, "Math.asin")
      .replace(/\bacos\b/g, "Math.acos")
      .replace(/\batan\b/g, "Math.atan")
      .replace(/\bsqrt\b/g, "Math.sqrt")
      .replace(/\bcbrt\b/g, "Math.cbrt")
      .replace(/\babs\b/g, "Math.abs")
      .replace(/\blog\b/g, "Math.log10")
      .replace(/\bln\b/g, "Math.log")
      .replace(/\bexp\b/g, "Math.exp");

    if (!f) return NaN;
    const safeCheck = f.replace(/Math\.[a-z0-9]+|\bx\b/g, "");
    if (/[^0-9+\-*/().%\s*e]/.test(safeCheck)) return NaN;

    try {
      const fn = new Function("x", `"use strict"; return (${f});`);
      const y = fn(x);
      return typeof y === "number" && Number.isFinite(y) ? y : NaN;
    } catch {
      return NaN;
    }
  }

  function renderGraphCanvas() {
    if (calcData.mode !== "graph" || !rootEl) return;
    const canvas = rootEl.querySelector("#calc-graph-canvas");
    if (!canvas) return;
    const wrap = canvas.parentElement;
    if (!wrap) return;

    const rect = wrap.getBoundingClientRect();
    const w = Math.max(220, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0b0b0e";
    ctx.fillRect(0, 0, w, h);

    const { centerX, centerY, scale, expr } = calcData.graph;
    const originX = w / 2 - centerX * scale;
    const originY = h / 2 + centerY * scale;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 1;
    const step = Math.max(24, scale);
    for (let gx = originX % step; gx < w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = originY % step; gy < h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1.4;
    if (originY >= 0 && originY <= h) {
      ctx.beginPath();
      ctx.moveTo(0, originY);
      ctx.lineTo(w, originY);
      ctx.stroke();
    }
    if (originX >= 0 && originX <= w) {
      ctx.beginPath();
      ctx.moveTo(originX, 0);
      ctx.lineTo(originX, h);
      ctx.stroke();
    }

    ctx.strokeStyle = "#ffb24d";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    let penDown = false;
    let prevPy = 0;

    for (let px = 0; px <= w; px += 2) {
      const worldX = (px - originX) / scale;
      const worldY = evalGraphY(expr, worldX);
      if (!Number.isFinite(worldY) || Math.abs(worldY) > 1e5) {
        penDown = false;
        continue;
      }
      const py = originY - worldY * scale;
      if (Math.abs(py - prevPy) > h * 1.5) {
        penDown = false;
      }
      if (!penDown) {
        ctx.moveTo(px, py);
        penDown = true;
      } else {
        ctx.lineTo(px, py);
      }
      prevPy = py;
    }
    ctx.stroke();

    const readoutEl = rootEl.querySelector("#calc-graph-readout");
    if (graphHoverX !== null && graphHoverX >= 0 && graphHoverX <= w) {
      const wx = (graphHoverX - originX) / scale;
      const wy = evalGraphY(expr, wx);
      if (Number.isFinite(wy)) {
        const py = originY - wy * scale;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(graphHoverX, 0);
        ctx.lineTo(graphHoverX, h);
        ctx.stroke();
        ctx.setLineDash([]);

        if (py >= -20 && py <= h + 20) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(graphHoverX, py, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (readoutEl) {
          readoutEl.textContent = `x = ${wx.toFixed(2)}  ·  f(x) = ${Number.isFinite(wy) ? wy.toFixed(3) : "—"}`;
        }
      }
    } else if (readoutEl) {
      readoutEl.textContent = `Escala: ${Math.round(scale)} px/ud · Pasa el cursor para inspeccionar`;
    }

    ctx.restore();
  }

  function renderHistoryPanelHtml() {
    if (!calcData.history.length) {
      return `
        <div class="calc-history-empty">
          ${svg("clock", "ui-icon")}
          <strong>Sin historial todavía</strong>
          <span>Tus cálculos y conversiones aparecerán aquí para reutilizarlos.</span>
        </div>
      `;
    }
    return calcData.history
      .map(
        (item) => `
        <div class="calc-history-item" data-hist-id="${escapeHtml(item.id)}" title="Clic para usar resultado">
          <div class="calc-history-top">
            <span class="calc-history-mode">${escapeHtml(item.mode)}</span>
            <span class="calc-history-time">${escapeHtml(item.time)}</span>
          </div>
          <div class="calc-history-expr">${escapeHtml(item.expr)} =</div>
          <div class="calc-history-res">${escapeHtml(item.result)}</div>
        </div>
      `,
      )
      .join("");
  }

  function renderStandardBody() {
    const s = calcData.std;
    const rows = [
      [
        { act: "std-op", val: "%", lbl: "%", cls: "op" },
        { act: "std-ce", lbl: "CE", cls: "fn" },
        { act: "std-c", lbl: "C", cls: "fn" },
        { act: "std-back", icon: "backspace", title: "Borrar", cls: "fn" },
      ],
      [
        { act: "std-unary", fn: "inv", lbl: "1/x", cls: "fn" },
        { act: "std-unary", fn: "sqr", lbl: "x²", cls: "fn" },
        { act: "std-unary", fn: "sqrt", lbl: "√x", cls: "fn" },
        { act: "std-op", val: "÷", lbl: "÷", cls: "op" },
      ],
      [
        { act: "std-num", val: "7", lbl: "7", cls: "num" },
        { act: "std-num", val: "8", lbl: "8", cls: "num" },
        { act: "std-num", val: "9", lbl: "9", cls: "num" },
        { act: "std-op", val: "×", lbl: "×", cls: "op" },
      ],
      [
        { act: "std-num", val: "4", lbl: "4", cls: "num" },
        { act: "std-num", val: "5", lbl: "5", cls: "num" },
        { act: "std-num", val: "6", lbl: "6", cls: "num" },
        { act: "std-op", val: "−", lbl: "−", cls: "op" },
      ],
      [
        { act: "std-num", val: "1", lbl: "1", cls: "num" },
        { act: "std-num", val: "2", lbl: "2", cls: "num" },
        { act: "std-num", val: "3", lbl: "3", cls: "num" },
        { act: "std-op", val: "+", lbl: "+", cls: "op" },
      ],
      [
        { act: "std-sign", lbl: "+/−", cls: "num" },
        { act: "std-num", val: "0", lbl: "0", cls: "num" },
        { act: "std-num", val: ".", lbl: ",", cls: "num" },
        { act: "std-eq", lbl: "=", cls: "eq" },
      ],
    ];

    return `
      <div class="calc-display-box">
        <div class="calc-expr-line">${escapeHtml(s.expr || "")}</div>
        <div class="calc-main-value" id="calc-std-display">${escapeHtml(s.display)}</div>
      </div>
      <div class="calc-mem-strip">
        <button type="button" class="calc-mem-btn" data-mem="mc">MC</button>
        <button type="button" class="calc-mem-btn" data-mem="mr">MR</button>
        <button type="button" class="calc-mem-btn" data-mem="mplus">M+</button>
        <button type="button" class="calc-mem-btn" data-mem="mminus">M−</button>
        <button type="button" class="calc-mem-btn" data-mem="ms">MS</button>
        <span class="calc-mem-badge">M: ${escapeHtml(formatNumber(calcData.memory || 0))}</span>
      </div>
      <div class="calc-keypad calc-keypad-4">
        ${rows
          .flat()
          .map(
            (k) => `
            <button type="button" class="calc-key ${k.cls || ""}" data-calc-act="${k.act}" ${k.val !== undefined ? `data-val="${escapeHtml(k.val)}"` : ""} ${k.fn ? `data-fn="${escapeHtml(k.fn)}"` : ""} title="${escapeHtml(k.title || k.lbl || "")}">
              ${k.icon ? svg(k.icon, "ui-icon") : escapeHtml(k.lbl)}
            </button>
          `,
          )
          .join("")}
      </div>
    `;
  }

  function renderScientificBody() {
    const sc = calcData.sci;
    const is2nd = Boolean(sc.second);
    return `
      <div class="calc-display-box compact">
        <div class="calc-expr-line">${escapeHtml(sc.expr || "")}</div>
        <div class="calc-main-value">${escapeHtml(sc.display)}</div>
      </div>
      <div class="calc-sci-toprow">
        <button type="button" class="calc-angle-btn ${sc.deg ? "active" : ""}" data-calc-act="sci-angle">${sc.deg ? "DEG" : "RAD"}</button>
        <button type="button" class="calc-angle-btn ${is2nd ? "active" : ""}" data-calc-act="sci-2nd">2ⁿᵈ</button>
        <button type="button" class="calc-angle-btn" data-calc-act="sci-const" data-val="π">π</button>
        <button type="button" class="calc-angle-btn" data-calc-act="sci-const" data-val="e">e</button>
      </div>
      <div class="calc-keypad calc-keypad-5">
        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="${is2nd ? "asin" : "sin"}">${is2nd ? "sin⁻¹" : "sin"}</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="${is2nd ? "acos" : "cos"}">${is2nd ? "cos⁻¹" : "cos"}</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="${is2nd ? "atan" : "tan"}">${is2nd ? "tan⁻¹" : "tan"}</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-c">C</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-back">${svg("backspace", "ui-icon")}</button>

        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="${is2nd ? "pow10" : "log"}">${is2nd ? "10ˣ" : "log"}</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="${is2nd ? "exp" : "ln"}">${is2nd ? "eˣ" : "ln"}</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-op" data-val="^">xʸ</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-token" data-val="(">(</button>
        <button type="button" class="calc-key fn" data-calc-act="sci-token" data-val=")">)</button>

        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="sqrt">√x</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="7">7</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="8">8</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="9">9</button>
        <button type="button" class="calc-key op" data-calc-act="sci-op" data-val="÷">÷</button>

        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="fact">n!</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="4">4</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="5">5</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="6">6</button>
        <button type="button" class="calc-key op" data-calc-act="sci-op" data-val="×">×</button>

        <button type="button" class="calc-key fn" data-calc-act="sci-fn" data-fn="abs">|x|</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="1">1</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="2">2</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="3">3</button>
        <button type="button" class="calc-key op" data-calc-act="sci-op" data-val="−">−</button>

        <button type="button" class="calc-key fn" data-calc-act="sci-sign">+/−</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val="0">0</button>
        <button type="button" class="calc-key num" data-calc-act="sci-num" data-val=".">,</button>
        <button type="button" class="calc-key eq" data-calc-act="sci-eq">=</button>
        <button type="button" class="calc-key op" data-calc-act="sci-op" data-val="+">+</button>
      </div>
    `;
  }

  function renderGraphBody() {
    const presets = ["sin(x)", "cos(x)", "x^2", "x^3 - 2*x", "sqrt(abs(x))"];
    return `
      <div class="calc-graph-bar">
        <span class="calc-graph-prefix">f(x) =</span>
        <input type="text" id="calc-graph-expr" class="calc-graph-input" value="${escapeHtml(calcData.graph.expr)}" placeholder="Ej: sin(x) * cos(x)" autocomplete="off" />
        <button type="button" class="calc-small-btn" data-calc-act="graph-plot">${svg("activity", "ui-icon")}<span>Graficar</span></button>
        <button type="button" class="calc-icon-mini" data-calc-act="graph-zoom-in" title="Acercar zoom">${svg("plus", "ui-icon")}</button>
        <button type="button" class="calc-icon-mini" data-calc-act="graph-zoom-out" title="Alejar zoom">${svg("minus", "ui-icon")}</button>
        <button type="button" class="calc-icon-mini" data-calc-act="graph-reset" title="Centrar gráfico">${svg("refresh", "ui-icon")}</button>
      </div>
      <div class="calc-graph-presets">
        ${presets
          .map(
            (p) =>
              `<button type="button" class="calc-preset-chip ${calcData.graph.expr === p ? "active" : ""}" data-calc-act="graph-preset" data-val="${escapeHtml(p)}">${escapeHtml(p)}</button>`,
          )
          .join("")}
      </div>
      <div class="calc-graph-canvas-wrap">
        <canvas id="calc-graph-canvas"></canvas>
      </div>
      <div class="calc-graph-footer" id="calc-graph-readout">Escala: ${Math.round(calcData.graph.scale)} px/ud</div>
    `;
  }

  function renderProgrammerBody() {
    const p = calcData.prog;
    const bases = formatBases(p.value);
    const activeBase = p.base || "DEC";
    const hexAllowed = activeBase === "HEX";
    const decAllowed = activeBase === "HEX" || activeBase === "DEC";
    const octAllowed = activeBase !== "BIN";

    const baseRows = [
      { id: "HEX", label: "HEX", val: bases.hex },
      { id: "DEC", label: "DEC", val: bases.dec },
      { id: "OCT", label: "OCT", val: bases.oct },
      { id: "BIN", label: "BIN", val: bases.bin },
    ];

    const words = [64, 32, 16, 8];

    return `
      <div class="calc-prog-bases">
        ${baseRows
          .map(
            (b) => `
            <button type="button" class="calc-prog-base-row ${activeBase === b.id ? "active" : ""}" data-calc-act="prog-base" data-val="${b.id}">
              <span class="calc-prog-base-tag">${b.label}</span>
              <strong class="calc-prog-base-val">${escapeHtml(b.val)}</strong>
            </button>
          `,
          )
          .join("")}
      </div>

      <div class="calc-prog-wordbar">
        <div class="calc-word-pills">
          ${words
            .map(
              (w) =>
                `<button type="button" class="calc-word-pill ${Number(p.wordBits) === w ? "active" : ""}" data-calc-act="prog-word" data-val="${w}">${w === 64 ? "QWORD" : w === 32 ? "DWORD" : w === 16 ? "WORD" : "BYTE"}</button>`,
            )
            .join("")}
        </div>
        <div class="calc-bit-ops">
          <button type="button" class="calc-bit-btn" data-calc-act="prog-op" data-val="AND">AND</button>
          <button type="button" class="calc-bit-btn" data-calc-act="prog-op" data-val="OR">OR</button>
          <button type="button" class="calc-bit-btn" data-calc-act="prog-op" data-val="XOR">XOR</button>
          <button type="button" class="calc-bit-btn" data-calc-act="prog-not">NOT</button>
          <button type="button" class="calc-bit-btn" data-calc-act="prog-op" data-val="SHL">&lt;&lt;</button>
          <button type="button" class="calc-bit-btn" data-calc-act="prog-op" data-val="SHR">&gt;&gt;</button>
        </div>
      </div>

      <div class="calc-keypad calc-keypad-5 compact">
        <button type="button" class="calc-key fn" data-calc-act="prog-hex" data-val="A" ${!hexAllowed ? "disabled" : ""}>A</button>
        <button type="button" class="calc-key fn" data-calc-act="prog-hex" data-val="B" ${!hexAllowed ? "disabled" : ""}>B</button>
        <button type="button" class="calc-key fn" data-calc-act="prog-c">C</button>
        <button type="button" class="calc-key fn" data-calc-act="prog-back">${svg("backspace", "ui-icon")}</button>
        <button type="button" class="calc-key op" data-calc-act="prog-op" data-val="DIV">÷</button>

        <button type="button" class="calc-key fn" data-calc-act="prog-hex" data-val="C" ${!hexAllowed ? "disabled" : ""}>C</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="7" ${!octAllowed ? "disabled" : ""}>7</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="8" ${!decAllowed ? "disabled" : ""}>8</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="9" ${!decAllowed ? "disabled" : ""}>9</button>
        <button type="button" class="calc-key op" data-calc-act="prog-op" data-val="MUL">×</button>

        <button type="button" class="calc-key fn" data-calc-act="prog-hex" data-val="D" ${!hexAllowed ? "disabled" : ""}>D</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="4" ${!octAllowed ? "disabled" : ""}>4</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="5" ${!octAllowed ? "disabled" : ""}>5</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="6" ${!octAllowed ? "disabled" : ""}>6</button>
        <button type="button" class="calc-key op" data-calc-act="prog-op" data-val="SUB">−</button>

        <button type="button" class="calc-key fn" data-calc-act="prog-hex" data-val="E" ${!hexAllowed ? "disabled" : ""}>E</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="1">1</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="2" ${!octAllowed ? "disabled" : ""}>2</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="3" ${!octAllowed ? "disabled" : ""}>3</button>
        <button type="button" class="calc-key op" data-calc-act="prog-op" data-val="ADD">+</button>

        <button type="button" class="calc-key fn" data-calc-act="prog-hex" data-val="F" ${!hexAllowed ? "disabled" : ""}>F</button>
        <button type="button" class="calc-key fn" data-calc-act="prog-sign">+/−</button>
        <button type="button" class="calc-key num" data-calc-act="prog-digit" data-val="0">0</button>
        <button type="button" class="calc-key eq" data-calc-act="prog-eq" data-dp-style="dp-calculadora-grid-column-span-2">=</button>
      </div>
    `;
  }

  function renderDateBody() {
    const d = calcData.dateCalc;
    const isDiff = d.subMode === "diff";
    const diff = computeDateDiff(d.fromDate, d.toDate);
    const added = computeDateAddSub(d.baseDate, d.op, d.years, d.months, d.days);

    return `
      <div class="calc-submode-bar">
        <button type="button" class="calc-submode-btn ${isDiff ? "active" : ""}" data-calc-act="date-submode" data-val="diff">${svg("calendar", "ui-icon")}<span>Diferencia entre fechas</span></button>
        <button type="button" class="calc-submode-btn ${!isDiff ? "active" : ""}" data-calc-act="date-submode" data-val="addsub">${svg("plus", "ui-icon")}<span>Sumar o restar días</span></button>
      </div>

      ${
        isDiff
          ? `
          <div class="calc-date-grid">
            <label class="calc-field-card">
              <span>Desde</span>
              <div class="dp-date-wrap">
                <input type="text" readonly data-dp-datepicker class="dp-date-input" id="calc-date-from" value="${escapeHtml(d.fromDate)}" placeholder="YYYY-MM-DD" />
                <span class="dp-date-ico">${svg("calendar", "ui-icon")}</span>
              </div>
            </label>
            <label class="calc-field-card">
              <span>Hasta</span>
              <div class="dp-date-wrap">
                <input type="text" readonly data-dp-datepicker class="dp-date-input" id="calc-date-to" value="${escapeHtml(d.toDate)}" placeholder="YYYY-MM-DD" />
                <span class="dp-date-ico">${svg("calendar", "ui-icon")}</span>
              </div>
            </label>
          </div>
          <div class="calc-result-card">
            <span class="calc-result-kicker">DIFERENCIA (${escapeHtml(diff.direction.toUpperCase())})</span>
            <strong class="calc-result-big">${diff.absDays} ${diff.absDays === 1 ? "día" : "días"}</strong>
            <p class="calc-result-sub">${diff.years}a · ${diff.months}m · ${diff.days}d (${diff.weeks} sem y ${diff.remDaysAfterWeeks} d)</p>
            <button type="button" class="calc-small-btn" data-calc-act="date-save-diff">${svg("check", "ui-icon")}<span>Guardar en historial</span></button>
          </div>
        `
          : `
          <div class="calc-date-grid">
            <label class="calc-field-card">
              <span>Fecha base</span>
              <div class="dp-date-wrap">
                <input type="text" readonly data-dp-datepicker class="dp-date-input" id="calc-date-base" value="${escapeHtml(d.baseDate)}" placeholder="YYYY-MM-DD" />
                <span class="dp-date-ico">${svg("calendar", "ui-icon")}</span>
              </div>
            </label>
            <div class="calc-field-card">
              <span>Operación</span>
              <div class="calc-inline-toggle">
                <button type="button" class="calc-mini-pill ${d.op === "add" ? "active" : ""}" data-calc-act="date-op" data-val="add">Sumar (+)</button>
                <button type="button" class="calc-mini-pill ${d.op === "sub" ? "active" : ""}" data-calc-act="date-op" data-val="sub">Restar (−)</button>
              </div>
            </div>
          </div>
          <div class="calc-date-grid-3">
            <label class="calc-field-card">
              <span>Años</span>
              <input type="number" id="calc-date-years" min="0" max="999" value="${Number(d.years) || 0}" />
            </label>
            <label class="calc-field-card">
              <span>Meses</span>
              <input type="number" id="calc-date-months" min="0" max="999" value="${Number(d.months) || 0}" />
            </label>
            <label class="calc-field-card">
              <span>Días</span>
              <input type="number" id="calc-date-days" min="0" max="9999" value="${Number(d.days) || 0}" />
            </label>
          </div>
          <div class="calc-result-card">
            <span class="calc-result-kicker">FECHA RESULTANTE (${escapeHtml(added.iso)})</span>
            <strong class="calc-result-med">${escapeHtml(added.formatted)}</strong>
            <button type="button" class="calc-small-btn" data-calc-act="date-save-add">${svg("check", "ui-icon")}<span>Guardar en historial</span></button>
          </div>
        `
      }
    `;
  }

  function renderConverterBody(kind) {
    const cfg = calcData.conv[kind];
    const out = computeConversion(kind);

    let optionsHtml = "";
    if (kind === "currency") {
      optionsHtml = Object.entries(CURRENCIES)
        .map(
          ([code, info]) =>
            `<option value="${code}">${code} · ${escapeHtml(info.name)}</option>`,
        )
        .join("");
    } else if (kind === "volume") {
      optionsHtml = Object.entries(VOLUME_UNITS)
        .map(
          ([code, info]) =>
            `<option value="${code}">${escapeHtml(info.name)} (${info.abbr})</option>`,
        )
        .join("");
    } else {
      optionsHtml = Object.entries(LENGTH_UNITS)
        .map(
          ([code, info]) =>
            `<option value="${code}">${escapeHtml(info.name)} (${info.abbr})</option>`,
        )
        .join("");
    }

    const modeTitle =
      kind === "currency" ? "Moneda" : kind === "volume" ? "Volumen" : "Longitud y distancia";

    return `
      <div class="calc-conv-stack">
        <div class="calc-conv-box">
          <div class="calc-conv-top">
            <span>DE (${escapeHtml(modeTitle)})</span>
            <select class="calc-select" data-conv-kind="${kind}" data-conv-field="from">
              ${optionsHtml.replace(`value="${cfg.from}"`, `value="${cfg.from}" selected`)}
            </select>
          </div>
          <input type="text" inputmode="decimal" class="calc-conv-input" data-conv-kind="${kind}" data-conv-field="amount" value="${escapeHtml(cfg.amount)}" placeholder="0" />
        </div>

        <div class="calc-conv-swap-row">
          <span class="calc-conv-rate">${escapeHtml(out.rateText)}</span>
          <button type="button" class="calc-swap-btn" data-calc-act="conv-swap" data-conv-kind="${kind}" title="Intercambiar unidades">${svg("refresh", "ui-icon")}<span>Invertir</span></button>
        </div>

        <div class="calc-conv-box result">
          <div class="calc-conv-top">
            <span>A</span>
            <select class="calc-select" data-conv-kind="${kind}" data-conv-field="to">
              ${optionsHtml.replace(`value="${cfg.to}"`, `value="${cfg.to}" selected`)}
            </select>
          </div>
          <div class="calc-conv-output">${escapeHtml(out.value)}</div>
        </div>

        <div class="calc-conv-actions">
          <button type="button" class="calc-small-btn" data-calc-act="conv-copy" data-conv-kind="${kind}">${svg("copy", "ui-icon")}<span>Copiar resultado</span></button>
          <button type="button" class="calc-small-btn" data-calc-act="conv-save" data-conv-kind="${kind}">${svg("check", "ui-icon")}<span>Añadir al historial</span></button>
        </div>
      </div>
    `;
  }

  function renderModeBody() {
    switch (calcData.mode) {
      case "scientific":
        return renderScientificBody();
      case "graph":
        return renderGraphBody();
      case "programmer":
        return renderProgrammerBody();
      case "date":
        return renderDateBody();
      case "currency":
      case "volume":
      case "length":
        return renderConverterBody(calcData.mode);
      case "standard":
      default:
        return renderStandardBody();
    }
  }

  function renderFullApp() {
    if (!rootEl) return;
    const activeModeObj = MODES.find((m) => m.id === calcData.mode) || MODES[0];

    const calcModes = MODES.filter((m) => m.group === "Calculadora");
    const convModes = MODES.filter((m) => m.group === "Conversores");

    const renderModeBtn = (m) => `
      <button type="button" class="calc-mode-btn ${calcData.mode === m.id ? "active" : ""}" data-calc-act="set-mode" data-mode="${m.id}">
        ${svg(m.icon, "ui-icon")}
        <span>${escapeHtml(m.label)}</span>
      </button>
    `;

    const workspaceClasses = [
      "calc-workspace",
      calcData.modesOpen ? "has-modes" : "",
      calcData.historyOpen ? "has-history" : "",
    ]
      .filter(Boolean)
      .join(" ");

    rootEl.innerHTML = `
      <header class="calc-topbar">
        <div class="calc-brand">
          <div class="calc-brand-badge">${svg("calculator", "ui-icon")}</div>
          <div class="calc-brand-copy">
            <span class="calc-eyebrow">IFRUIT OS · UTILIDADES</span>
            <div class="calc-title-line">
              <h2>${escapeHtml(activeModeObj.label)}</h2>
              <span class="calc-mode-pill">${escapeHtml(activeModeObj.group)}</span>
            </div>
          </div>
        </div>

        <div class="calc-topbar-right">
          <button type="button" class="calc-history-toggle ${calcData.modesOpen ? "active" : ""}" data-calc-act="toggle-modes" title="Mostrar/ocultar modos">
            ${svg("sliders", "ui-icon")}
            <span>Modos</span>
            <span class="calc-badge-count">${escapeHtml(activeModeObj.label)}</span>
          </button>

          <button type="button" class="calc-history-toggle ${calcData.historyOpen ? "active" : ""}" data-calc-act="toggle-history" title="Mostrar/ocultar historial">
            ${svg("clock", "ui-icon")}
            <span>Historial</span>
            <span class="calc-badge-count">${calcData.history.length}</span>
          </button>
        </div>
      </header>

      <div class="${workspaceClasses}">
        <aside class="calc-modes-rail" id="calc-modes-rail" aria-label="Modos de calculadora" ${calcData.modesOpen ? "" : "hidden"}>
          <span class="calc-rail-label">MODOS</span>
          <div class="calc-modes-list">${calcModes.map(renderModeBtn).join("")}</div>
          <span class="calc-rail-label">CONVERSORES</span>
          <div class="calc-modes-list">${convModes.map(renderModeBtn).join("")}</div>
        </aside>

        <main class="calc-main-stage" id="calc-main-stage">
          ${renderModeBody()}
        </main>

        <aside class="calc-history-pane" id="calc-history-pane" ${calcData.historyOpen ? "" : "hidden"}>
          <div class="calc-history-head">
            <div class="calc-history-title">
              ${svg("clock", "ui-icon")}
              <strong>Historial</strong>
            </div>
            <button type="button" class="calc-icon-mini" data-calc-act="clear-history" title="Borrar historial">
              ${svg("trash", "ui-icon")}
            </button>
          </div>
          <div class="calc-history-list" id="calc-history-list">
            ${renderHistoryPanelHtml()}
          </div>
        </aside>
      </div>
    `;

    syncLayoutBreakpoints();
    renderGraphCanvas();
  }

  function syncLayoutBreakpoints() {
    if (!rootEl) return;
    const rect = rootEl.getBoundingClientRect();
    const w = rect.width || 800;
    const h = rect.height || 500;
    rootEl.classList.toggle("is-compact-w", w < 640);
    rootEl.classList.toggle("is-compact-h", h < 440);
  }

  function handleStandardAction(btn) {
    const act = btn.dataset.calcAct;
    const val = btn.dataset.val;
    const fn = btn.dataset.fn;
    const s = calcData.std;

    if (act === "std-num") {
      if (s.resetNext || s.display === "0" || s.display === "Error") {
        s.display = val === "." ? "0." : val;
        s.resetNext = false;
      } else {
        if (val === "." && s.display.includes(".")) return;
        if (s.display.length < 16) s.display += val;
      }
    } else if (act === "std-op") {
      const numStr = s.display === "Error" ? "0" : s.display;
      if (s.expr && !s.resetNext) {
        s.expr = `${s.expr} ${numStr} ${val}`;
      } else if (s.expr && s.resetNext) {
        s.expr = s.expr.replace(/[+\-×÷%]\s*$/, `${val} `);
      } else {
        s.expr = `${numStr} ${val}`;
      }
      s.resetNext = true;
    } else if (act === "std-eq") {
      const numStr = s.display === "Error" ? "0" : s.display;
      const fullExpr = s.expr ? `${s.expr} ${numStr}` : numStr;
      try {
        const res = evaluateMathExpression(fullExpr, true);
        const formatted = formatNumber(res);
        pushHistory("Estándar", fullExpr, formatted);
        s.expr = `${fullExpr} =`;
        s.display = formatted;
        s.resetNext = true;
      } catch {
        s.display = "Error";
        s.resetNext = true;
      }
    } else if (act === "std-c") {
      s.display = "0";
      s.expr = "";
      s.resetNext = false;
    } else if (act === "std-ce") {
      s.display = "0";
      s.resetNext = false;
    } else if (act === "std-back") {
      if (s.resetNext || s.display === "Error") {
        s.display = "0";
        s.resetNext = false;
      } else {
        s.display = s.display.length > 1 ? s.display.slice(0, -1) : "0";
      }
    } else if (act === "std-sign") {
      if (s.display !== "0" && s.display !== "Error") {
        s.display = s.display.startsWith("-") ? s.display.slice(1) : `-${s.display}`;
      }
    } else if (act === "std-unary") {
      const cur = parseFloat(s.display);
      if (!Number.isFinite(cur)) return;
      let res = cur;
      let label = s.display;
      if (fn === "inv") {
        if (cur === 0) {
          s.display = "Error";
          s.resetNext = true;
          saveCalcData();
          renderFullApp();
          return;
        }
        res = 1 / cur;
        label = `1/(${s.display})`;
      } else if (fn === "sqr") {
        res = cur * cur;
        label = `sqr(${s.display})`;
      } else if (fn === "sqrt") {
        if (cur < 0) {
          s.display = "Error";
          s.resetNext = true;
          saveCalcData();
          renderFullApp();
          return;
        }
        res = Math.sqrt(cur);
        label = `√(${s.display})`;
      }
      const formatted = formatNumber(res);
      pushHistory("Estándar", label, formatted);
      s.display = formatted;
      s.resetNext = true;
    }

    saveCalcData();
    renderFullApp();
  }

  function handleMemoryAction(btn) {
    const mAct = btn.dataset.mem;
    const cur = parseFloat(calcData.std.display) || 0;
    if (mAct === "mc") calcData.memory = 0;
    else if (mAct === "mr") {
      calcData.std.display = formatNumber(calcData.memory || 0);
      calcData.std.resetNext = true;
    } else if (mAct === "mplus") {
      calcData.memory = (calcData.memory || 0) + cur;
      calcData.std.resetNext = true;
    } else if (mAct === "mminus") {
      calcData.memory = (calcData.memory || 0) - cur;
      calcData.std.resetNext = true;
    } else if (mAct === "ms") {
      calcData.memory = cur;
      calcData.std.resetNext = true;
    }
    saveCalcData();
    renderFullApp();
  }

  function handleScientificAction(btn) {
    const act = btn.dataset.calcAct;
    const val = btn.dataset.val;
    const fn = btn.dataset.fn;
    const sc = calcData.sci;

    if (act === "sci-angle") {
      sc.deg = !sc.deg;
    } else if (act === "sci-2nd") {
      sc.second = !sc.second;
    } else if (act === "sci-c") {
      sc.display = "0";
      sc.expr = "";
      sc.resetNext = false;
    } else if (act === "sci-back") {
      if (sc.expr) {
        sc.expr = sc.expr.slice(0, -1);
      } else if (!sc.resetNext) {
        sc.display = sc.display.length > 1 ? sc.display.slice(0, -1) : "0";
      }
    } else if (act === "sci-sign") {
      if (sc.display !== "0" && sc.display !== "Error") {
        sc.display = sc.display.startsWith("-") ? sc.display.slice(1) : `-${sc.display}`;
      }
    } else if (act === "sci-num") {
      if (sc.resetNext || sc.display === "0" || sc.display === "Error") {
        sc.display = val === "." ? "0." : val;
        sc.resetNext = false;
      } else {
        if (val === "." && sc.display.includes(".")) return;
        sc.display += val;
      }
    } else if (act === "sci-const") {
      const cVal = val === "π" ? formatNumber(Math.PI) : formatNumber(Math.E);
      sc.display = cVal;
      sc.resetNext = false;
    } else if (act === "sci-token") {
      sc.expr = `${sc.expr || ""}${val}`;
      sc.resetNext = true;
    } else if (act === "sci-op") {
      const curNum = sc.display === "Error" ? "0" : sc.display;
      sc.expr = `${sc.expr || ""}${curNum} ${val} `;
      sc.resetNext = true;
    } else if (act === "sci-fn") {
      const curNum = parseFloat(sc.display);
      if (!Number.isFinite(curNum)) return;
      const exprPrefix = sc.expr || "";
      const callStr = fn === "fact" ? `${curNum}!` : `${fn}(${curNum})`;
      try {
        const res = evaluateMathExpression(`${exprPrefix}${callStr}`, sc.deg);
        const formatted = formatNumber(res);
        pushHistory("Científica", `${exprPrefix}${callStr}`, formatted);
        sc.expr = `${exprPrefix}${callStr} =`;
        sc.display = formatted;
        sc.resetNext = true;
      } catch {
        sc.display = "Error";
        sc.resetNext = true;
      }
    } else if (act === "sci-eq") {
      const curNum = sc.display === "Error" ? "0" : sc.display;
      const full = sc.expr ? `${sc.expr}${curNum}` : curNum;
      try {
        const res = evaluateMathExpression(full, sc.deg);
        const formatted = formatNumber(res);
        pushHistory("Científica", full, formatted);
        sc.expr = `${full} =`;
        sc.display = formatted;
        sc.resetNext = true;
      } catch {
        sc.display = "Error";
        sc.resetNext = true;
      }
    }

    saveCalcData();
    renderFullApp();
  }

  function handleProgrammerAction(btn) {
    const act = btn.dataset.calcAct;
    const val = btn.dataset.val;
    const p = calcData.prog;

    if (act === "prog-base") {
      p.base = val;
      p.resetInput = true;
    } else if (act === "prog-word") {
      p.wordBits = Number(val) || 64;
      p.value = maskWord(p.value);
      if (p.pendingVal !== null) p.pendingVal = maskWord(p.pendingVal);
    } else if (act === "prog-c") {
      p.value = 0n;
      p.pendingOp = null;
      p.pendingVal = null;
      p.resetInput = false;
    } else if (act === "prog-back") {
      const bases = formatBases(p.value);
      const curStr =
        p.base === "HEX"
          ? bases.hex
          : p.base === "DEC"
            ? bases.dec
            : p.base === "OCT"
              ? bases.oct
              : bases.bin;
      const nextStr = curStr.length > 1 ? curStr.slice(0, -1) : "0";
      setProgValue(parseInBase(nextStr, p.base));
    } else if (act === "prog-sign") {
      setProgValue(-p.value);
    } else if (act === "prog-not") {
      setProgValue(~p.value);
    } else if (act === "prog-digit" || act === "prog-hex") {
      const bases = formatBases(p.value);
      const curStr = p.resetInput
        ? "0"
        : p.base === "HEX"
          ? bases.hex
          : p.base === "DEC"
            ? bases.dec
            : p.base === "OCT"
              ? bases.oct
              : bases.bin;
      const nextStr = curStr === "0" ? val : `${curStr}${val}`;
      setProgValue(parseInBase(nextStr, p.base));
      p.resetInput = false;
    } else if (act === "prog-op") {
      applyProgBinaryOp(val);
    } else if (act === "prog-eq") {
      evalProgEquals();
    }

    saveCalcData();
    renderFullApp();
  }

  function handlePhysicalKeyboard(e) {
    if (!rootEl || rootEl.hidden) return;
    if (typeof isLocked !== "undefined" && isLocked) return;

    const activeEl = document.activeElement;
    if (
      activeEl instanceof Element &&
      activeEl.matches("input, textarea, select, [contenteditable='true']")
    ) {
      return;
    }

    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const code = e.code || "";
    const key = e.key || "";

    let digit = null;
    if (/^Digit([0-9])$/.test(code)) {
      digit = code.replace("Digit", "");
    } else if (/^Numpad([0-9])$/.test(code)) {
      digit = code.replace("Numpad", "");
    } else if (/^[0-9]$/.test(key)) {
      digit = key;
    }

    const isDecimal = key === "." || key === "," || code === "NumpadDecimal";
    const isEnter = key === "Enter" || code === "NumpadEnter";
    const isBackspace = key === "Backspace";
    const isDelete = key === "Delete";

    const opMap = {
      "+": "+",
      NumpadAdd: "+",
      "-": "−",
      NumpadSubtract: "−",
      "*": "×",
      NumpadMultiply: "×",
      "/": "÷",
      NumpadDivide: "÷",
    };
    const mappedOp = opMap[code] || opMap[key] || null;
    const mode = calcData.mode;

    if (mode === "currency" || mode === "volume" || mode === "length") {
      const cfg = calcData.conv[mode];
      if (!cfg) return;

      if (digit !== null) {
        e.preventDefault();
        cfg.amount = cfg.amount === "0" ? digit : `${cfg.amount}${digit}`;
        saveCalcData();
        renderFullApp();
        return;
      }
      if (isDecimal) {
        e.preventDefault();
        if (
          !String(cfg.amount || "").includes(".") &&
          !String(cfg.amount || "").includes(",")
        ) {
          cfg.amount = cfg.amount ? `${cfg.amount}.` : "0.";
          saveCalcData();
          renderFullApp();
        }
        return;
      }
      if (isBackspace) {
        e.preventDefault();
        const cur = String(cfg.amount || "");
        cfg.amount = cur.length > 1 ? cur.slice(0, -1) : "0";
        saveCalcData();
        renderFullApp();
        return;
      }
      if (isDelete) {
        e.preventDefault();
        cfg.amount = "0";
        saveCalcData();
        renderFullApp();
      }
      return;
    }

    if (mode === "standard") {
      if (digit !== null) {
        e.preventDefault();
        handleStandardAction({ dataset: { calcAct: "std-num", val: digit } });
        return;
      }
      if (isDecimal) {
        e.preventDefault();
        handleStandardAction({ dataset: { calcAct: "std-num", val: "." } });
        return;
      }
      if (mappedOp) {
        e.preventDefault();
        handleStandardAction({ dataset: { calcAct: "std-op", val: mappedOp } });
        return;
      }
      if (isEnter) {
        e.preventDefault();
        handleStandardAction({ dataset: { calcAct: "std-eq" } });
        return;
      }
      if (isBackspace) {
        e.preventDefault();
        handleStandardAction({ dataset: { calcAct: "std-back" } });
        return;
      }
      if (isDelete) {
        e.preventDefault();
        handleStandardAction({ dataset: { calcAct: "std-ce" } });
      }
      return;
    }

    if (mode === "scientific") {
      if (digit !== null) {
        e.preventDefault();
        handleScientificAction({ dataset: { calcAct: "sci-num", val: digit } });
        return;
      }
      if (isDecimal) {
        e.preventDefault();
        handleScientificAction({ dataset: { calcAct: "sci-num", val: "." } });
        return;
      }
      if (mappedOp) {
        e.preventDefault();
        handleScientificAction({ dataset: { calcAct: "sci-op", val: mappedOp } });
        return;
      }
      if (key === "(" || key === ")") {
        e.preventDefault();
        handleScientificAction({ dataset: { calcAct: "sci-token", val: key } });
        return;
      }
      if (isEnter) {
        e.preventDefault();
        handleScientificAction({ dataset: { calcAct: "sci-eq" } });
        return;
      }
      if (isBackspace) {
        e.preventDefault();
        handleScientificAction({ dataset: { calcAct: "sci-back" } });
        return;
      }
      if (isDelete) {
        e.preventDefault();
        handleScientificAction({ dataset: { calcAct: "sci-c" } });
      }
      return;
    }

    if (mode === "programmer") {
      const hexMatch = /^[a-fA-F]$/.test(key) ? key.toUpperCase() : null;
      if (digit !== null) {
        e.preventDefault();
        handleProgrammerAction({ dataset: { calcAct: "prog-digit", val: digit } });
        return;
      }
      if (hexMatch && calcData.prog.base === "HEX") {
        e.preventDefault();
        handleProgrammerAction({ dataset: { calcAct: "prog-hex", val: hexMatch } });
        return;
      }
      const progOpMap = { "+": "ADD", "-": "SUB", "*": "MUL", "/": "DIV" };
      if (progOpMap[key] || progOpMap[code?.replace("Numpad", "")]) {
        e.preventDefault();
        handleProgrammerAction({
          dataset: {
            calcAct: "prog-op",
            val: progOpMap[key] || progOpMap[code.replace("Numpad", "")],
          },
        });
        return;
      }
      if (isEnter) {
        e.preventDefault();
        handleProgrammerAction({ dataset: { calcAct: "prog-eq" } });
        return;
      }
      if (isBackspace) {
        e.preventDefault();
        handleProgrammerAction({ dataset: { calcAct: "prog-back" } });
        return;
      }
      if (isDelete) {
        e.preventDefault();
        handleProgrammerAction({ dataset: { calcAct: "prog-c" } });
      }
    }
  }

  function bindEvents() {
    if (!rootEl || rootEl.dataset.bound) return;
    rootEl.dataset.bound = "1";

    rootEl.addEventListener("click", (e) => {
      const histItem = e.target.closest(".calc-history-item");
      if (histItem) {
        const id = histItem.dataset.histId;
        const found = calcData.history.find((h) => h.id === id);
        if (found) {
          const num = parseFloat(found.result);
          if (Number.isFinite(num)) {
            if (calcData.mode === "scientific") {
              calcData.sci.display = found.result;
              calcData.sci.resetNext = false;
            } else {
              calcData.mode = "standard";
              calcData.std.display = found.result;
              calcData.std.resetNext = false;
            }
            saveCalcData();
            renderFullApp();
            toastInfo("Historial aplicado", `${found.result} cargado en pantalla.`, "check");
          }
        }
        return;
      }

      const btn = e.target.closest("[data-calc-act], [data-mem]");
      if (!btn) return;

      if (btn.dataset.mem) {
        handleMemoryAction(btn);
        return;
      }

      const act = btn.dataset.calcAct;
      if (act === "set-mode") {
        calcData.mode = btn.dataset.mode || "standard";
        saveCalcData();
        renderFullApp();
      } else if (act === "toggle-modes") {
        calcData.modesOpen = !calcData.modesOpen;
        saveCalcData();
        renderFullApp();
      } else if (act === "toggle-history") {
        calcData.historyOpen = !calcData.historyOpen;
        saveCalcData();
        renderFullApp();
      } else if (act === "clear-history") {
        calcData.history = [];
        saveCalcData();
        renderFullApp();
      } else if (act.startsWith("std-")) {
        handleStandardAction(btn);
      } else if (act.startsWith("sci-")) {
        handleScientificAction(btn);
      } else if (act.startsWith("prog-")) {
        handleProgrammerAction(btn);
      } else if (act === "graph-plot") {
        const inp = rootEl.querySelector("#calc-graph-expr");
        if (inp) calcData.graph.expr = inp.value.trim() || "sin(x)";
        saveCalcData();
        renderFullApp();
      } else if (act === "graph-preset") {
        calcData.graph.expr = btn.dataset.val || "sin(x)";
        saveCalcData();
        renderFullApp();
      } else if (act === "graph-zoom-in") {
        calcData.graph.scale = Math.min(180, (calcData.graph.scale || 42) * 1.25);
        saveCalcData();
        renderGraphCanvas();
      } else if (act === "graph-zoom-out") {
        calcData.graph.scale = Math.max(12, (calcData.graph.scale || 42) * 0.8);
        saveCalcData();
        renderGraphCanvas();
      } else if (act === "graph-reset") {
        calcData.graph.centerX = 0;
        calcData.graph.centerY = 0;
        calcData.graph.scale = 42;
        saveCalcData();
        renderGraphCanvas();
      } else if (act === "date-submode") {
        calcData.dateCalc.subMode = btn.dataset.val === "addsub" ? "addsub" : "diff";
        saveCalcData();
        renderFullApp();
      } else if (act === "date-op") {
        calcData.dateCalc.op = btn.dataset.val === "sub" ? "sub" : "add";
        saveCalcData();
        renderFullApp();
      } else if (act === "date-save-diff") {
        const diff = computeDateDiff(calcData.dateCalc.fromDate, calcData.dateCalc.toDate);
        pushHistory(
          "Fecha",
          `${calcData.dateCalc.fromDate} → ${calcData.dateCalc.toDate}`,
          `${diff.absDays} días`,
        );
        renderFullApp();
        toastInfo("Guardado en historial", `Diferencia de ${diff.absDays} días.`, "calendar");
      } else if (act === "date-save-add") {
        const d = calcData.dateCalc;
        const added = computeDateAddSub(d.baseDate, d.op, d.years, d.months, d.days);
        const sign = d.op === "sub" ? "−" : "+";
        pushHistory(
          "Fecha",
          `${d.baseDate} ${sign} (${d.years}a ${d.months}m ${d.days}d)`,
          added.iso,
        );
        renderFullApp();
        toastInfo("Guardado en historial", `Fecha: ${added.iso}`, "calendar");
      } else if (act === "conv-swap") {
        const kind = btn.dataset.convKind;
        const cfg = calcData.conv[kind];
        if (cfg) {
          const tmp = cfg.from;
          cfg.from = cfg.to;
          cfg.to = tmp;
          saveCalcData();
          renderFullApp();
        }
      } else if (act === "conv-copy") {
        const kind = btn.dataset.convKind;
        const out = computeConversion(kind);
        try {
          navigator.clipboard?.writeText(out.value);
        } catch {}
        toastInfo("Copiado", `${out.value} copiado al portapapeles.`, "copy");
      } else if (act === "conv-save") {
        const kind = btn.dataset.convKind;
        const cfg = calcData.conv[kind];
        const out = computeConversion(kind);
        const modeLabel = MODES.find((m) => m.id === kind)?.label || "Conversor";
        pushHistory(modeLabel, `${cfg.amount} ${cfg.from} → ${cfg.to}`, out.value);
        renderFullApp();
        toastInfo(
          "Guardado en historial",
          `${cfg.amount} ${cfg.from} = ${out.value} ${cfg.to}`,
          "check",
        );
      }
    });

    rootEl.addEventListener("input", (e) => {
      const target = e.target;
      if (!target) return;

      if (target.id === "calc-graph-expr") {
        calcData.graph.expr = target.value;
        saveCalcData();
        renderGraphCanvas();
        return;
      }

      if (target.matches("[data-conv-kind]")) {
        const kind = target.dataset.convKind;
        const field = target.dataset.convField;
        if (calcData.conv[kind] && field) {
          calcData.conv[kind][field] = target.value;
          saveCalcData();
          renderFullApp();
        }
        return;
      }

      if (target.id === "calc-date-from") {
        calcData.dateCalc.fromDate = target.value;
        saveCalcData();
        renderFullApp();
      } else if (target.id === "calc-date-to") {
        calcData.dateCalc.toDate = target.value;
        saveCalcData();
        renderFullApp();
      } else if (target.id === "calc-date-base") {
        calcData.dateCalc.baseDate = target.value;
        saveCalcData();
        renderFullApp();
      } else if (target.id === "calc-date-years") {
        calcData.dateCalc.years = Math.max(0, parseInt(target.value, 10) || 0);
        saveCalcData();
        renderFullApp();
      } else if (target.id === "calc-date-months") {
        calcData.dateCalc.months = Math.max(0, parseInt(target.value, 10) || 0);
        saveCalcData();
        renderFullApp();
      } else if (target.id === "calc-date-days") {
        calcData.dateCalc.days = Math.max(0, parseInt(target.value, 10) || 0);
        saveCalcData();
        renderFullApp();
      }
    });

    rootEl.addEventListener("mousemove", (e) => {
      const canvas = e.target.closest("#calc-graph-canvas");
      if (!canvas) {
        if (graphHoverX !== null) {
          graphHoverX = null;
          renderGraphCanvas();
        }
        return;
      }
      const rect = canvas.getBoundingClientRect();
      graphHoverX = e.clientX - rect.left;
      renderGraphCanvas();
    });

    rootEl.addEventListener("mouseleave", () => {
      if (graphHoverX !== null) {
        graphHoverX = null;
        renderGraphCanvas();
      }
    });

    if (!document._dpCalcKeyBound) {
      document._dpCalcKeyBound = true;
      document.addEventListener("keydown", handlePhysicalKeyboard);
    }
  }

  function ensureAppContainer() {
    if (rootEl) return rootEl;
    const appHost = document.querySelector(".application");
    if (!appHost) return null;

    rootEl = document.createElement("section");
    rootEl.id = "calc-app";
    rootEl.className = "calc-app";
    rootEl.setAttribute("aria-label", "Calculadora");
    rootEl.hidden = true;
    appHost.appendChild(rootEl);

    bindEvents();

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        syncLayoutBreakpoints();
        renderGraphCanvas();
      });
      resizeObserver.observe(rootEl);
    }

    return rootEl;
  }

  function openCalculator() {
    loadCalcData();
    const el = ensureAppContainer();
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

    renderFullApp();
  }

  (window.DP_APP_HANDLERS ||= {})[APP_ID] = openCalculator;
})();
