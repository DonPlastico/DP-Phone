// ==========================================================================
// DP-PHONE · APP BANCO (IFRUIT OS MONOCROMÁTICO SHARP · INTEGRADO DP-BANKING)
// ==========================================================================
(window.DESKTOP_APPS ||= []).push({
  id: "bank",
  cat: "Finanzas",
  name: "Banco",
  icon: "building-bank",
  c: ["#ffffff", "#71717a"],
  desc: "Cuentas DP-Banking, transferencias, facturas y préstamos",
  size: 160,
});

(() => {
  const bankState = {
    tab: "movements", // 'movements' | 'transfer' | 'invoices' | 'loans'
    selectedAccount: "Personal",
    selectedTxId: null,
    selectedLoanId: null,
    search: "",
    mobileTransferLimit: 25000,
    citizenid: "",
    playerName: "",
    accounts: [],
    statements: {},
    contacts: [],
    requests: [],
    invoices: [],
    loans: [],
    cardless: {
      windowLimit: 5000,
      maxSingle: 2500,
      windowMinutes: 60,
      usedInWindow: 0,
      remainingInWindow: 5000,
      nextResetSeconds: 0,
      recent: [],
    },
    nearAtm: {
      checked: false,
      nearAtm: false,
      distance: null,
      atmLabel: null,
      street: "",
    },
    atmAmount: "500",
    atmBusy: false,
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtUsd(n) {
    const num = Math.round(Number(n) || 0);
    return "$" + num.toLocaleString("es-ES");
  }

  function getImei() {
    return window.PhoneData?.imei ? String(window.PhoneData.imei) : "DEV_IMEI_001";
  }

  function buildDemoBankData() {
    return {
      ok: true,
      citizenid: "ABC12345",
      playerName: "Alex Vance",
      mobileTransferLimit: 25000,
      accounts: [
        { id: "Personal", accountName: "Personal", label: "Cuenta Personal", accountType: "personal", iban: "LS42 0021 4521 8890", balance: 62191, ownerName: "Alex Vance" },
        { id: "ahorro_casa", accountName: "ahorro_casa", label: "Compartida · Fondo Casa", accountType: "shared", iban: "DP-0012-AHORRO", balance: 18500, ownerName: "Fondo Casa" },
        { id: "police", accountName: "police", label: "Empresa · LSPD", accountType: "job", iban: "DP-0001-POLICE", balance: 145000, ownerName: "LSPD" },
      ],
      statements: {
        Personal: [
          { id: 1, account_name: "Personal", amount: 1655, reason: "Nómina (police)", statement_type: "deposit", date_short: "24/12/2026", date_full: "24/12/2026 23:00" },
          { id: 2, account_name: "Personal", amount: 250, reason: "Transferencia a Elena Morales", statement_type: "withdraw", date_short: "24/12/2026", date_full: "24/12/2026 21:15" },
          { id: 3, account_name: "Personal", amount: 1655, reason: "Nómina (police)", statement_type: "deposit", date_short: "24/12/2026", date_full: "24/12/2026 20:00" },
          { id: 4, account_name: "Personal", amount: 450, reason: "Factura: Taller Benny's", statement_type: "withdraw", date_short: "23/12/2026", date_full: "23/12/2026 18:30" },
        ],
        ahorro_casa: [
          { id: 11, account_name: "ahorro_casa", amount: 5000, reason: "Aporte mensual", statement_type: "deposit", date_short: "22/12/2026", date_full: "22/12/2026 15:00" },
        ],
        police: [
          { id: 21, account_name: "police", amount: 1655, reason: "Employee Paycheck", statement_type: "withdraw", date_short: "24/12/2026", date_full: "24/12/2026 23:00" },
        ],
      },
      contacts: [
        { id: 1, name: "Elena Morales", number: "555-0142" },
        { id: 2, name: "Carlos Mendoza", number: "555-0188" },
      ],
      requests: [
        { id: 1, requester_cid: "XYZ999", requester_name: "Elena Morales", target_cid: "ABC12345", target_name: "Alex Vance", amount: 350, reason: "Cena en Vinewood", status: "pending", created_label: "24/12 22:10" },
      ],
      invoices: [
        { id: 1, issuer: "Benny's Original Motorworks", title: "Revisión de frenos y turbo", amount: 1250, status: "pending", postpone_count: 0, due_label: "27/12/2026", created_label: "24/12/2026" },
        { id: 2, issuer: "Ayuntamiento de Los Santos", title: "Impuesto de propiedad Vinewood", amount: 680, status: "postponed", postpone_count: 1, due_label: "30/12/2026", created_label: "20/12/2026" },
      ],
      loans: [
        { id: 1, title: "Préstamo Vehículo Deportivo", principal: 20000, total_amount: 21600, installment_amount: 3600, total_installments: 6, paid_installments: 2, interest_rate: 8, status: "active", next_due_label: "28/12/2026" },
      ],
      cardless: {
        windowLimit: 5000,
        maxSingle: 2500,
        windowMinutes: 60,
        usedInWindow: 1200,
        remainingInWindow: 3800,
        nextResetSeconds: 2400,
        recent: [
          { id: 1, account_name: "Personal", amount: 700, atm_label: "Cajero Fleeca · Hawick Ave", time_label: "25/12 18:10" },
          { id: 2, account_name: "Personal", amount: 500, atm_label: "Cajero Automático · Alta St", time_label: "25/12 17:52" },
        ],
      },
    };
  }

  async function bankNui(action, payload = {}) {
    const resName = typeof GetParentResourceName === "function" ? GetParentResourceName() : "DP-Phone";
    try {
      const resp = await fetch(`https://${resName}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify({ imei: getImei(), ...payload }),
      });
      const json = await resp.json();
      if (json && typeof json === "object" && ("accounts" in json || "message" in json)) {
        return json;
      }
      if (action === "bankBootstrap" && window.DP_BANK_PREVIEW_MODE) {
        return buildDemoBankData();
      }
      return json || { ok: false, message: "Sin respuesta del banco." };
    } catch {
      if (action === "bankBootstrap") return buildDemoBankData();
      return { ok: false, message: "Error de conexión con DP-Banking." };
    }
  }

  function syncBankPersistentNotifications() {
    const items = [];
    const pendingInvs = (bankState.invoices || []).filter((i) => i && i.status !== "paid");
    pendingInvs.forEach((inv) => {
      const amt = Number(inv.amount || 0).toLocaleString("es-ES");
      items.push({
        id: `bank_inv_${inv.id}`,
        bankItemId: inv.id,
        appId: "bank",
        bankTab: "invoices",
        appName: "Banco",
        icon: "file-text",
        title: `Factura sin pagar · $${amt}`,
        message: `${inv.title || inv.concept || "Factura pendiente"}${inv.issuer ? " · " + inv.issuer : ""}`,
        time: "Pendiente",
      });
    });

    const activeLoans = (bankState.loans || []).filter((l) => l && l.status === "active");
    activeLoans.forEach((loan) => {
      const totalInst = Number(loan.total_installments || loan.totalInstallments || 0);
      const paidInst = Number(loan.paid_installments || loan.paidInstallments || 0);
      const leftInst = Math.max(0, totalInst - paidInst);
      const instAmt = Number(loan.installment_amount || loan.installmentAmount || 0);
      const remaining = leftInst > 0 && instAmt > 0 ? leftInst * instAmt : Number(loan.remaining ?? loan.amount ?? 0);
      const remStr = remaining.toLocaleString("es-ES");
      const dueLabel = loan.next_due_label || loan.nextDueDate || "";
      items.push({
        id: `bank_loan_${loan.id}`,
        bankItemId: loan.id,
        appId: "bank",
        bankTab: "loans",
        appName: "Banco",
        icon: "building-bank",
        title: `Préstamo activo · $${remStr}`,
        message: `${loan.title || loan.concept || "Préstamo bancario"}${totalInst > 0 ? ` · Quedan ${leftInst}/${totalInst} cuotas` : ""}`,
        time: dueLabel || "Activo",
      });
    });

    window.DPPhonePersistentBankNotifs = items;
    window.DPPhonePendingBankCount = items.length;
    if (typeof window.renderDesktopApps === "function") {
      window.renderDesktopApps();
    }
    if (typeof window.renderLockScreenCover === "function") {
      window.renderLockScreenCover();
    }
    if (typeof window.renderNotificationCenter === "function") {
      window.renderNotificationCenter();
    }
  }

  function applyBankData(res) {
    if (!res || !res.ok) return;
    bankState.citizenid = res.citizenid || "";
    bankState.playerName = res.playerName || "";
    bankState.mobileTransferLimit = Number(res.mobileTransferLimit) || 25000;
    bankState.accounts = Array.isArray(res.accounts) ? res.accounts : [];
    bankState.statements = res.statements || {};
    bankState.contacts = Array.isArray(res.contacts) ? res.contacts : [];
    bankState.requests = Array.isArray(res.requests) ? res.requests : [];
    bankState.invoices = Array.isArray(res.invoices) ? res.invoices : [];
    bankState.loans = Array.isArray(res.loans) ? res.loans : [];
    if (res.cardless && typeof res.cardless === "object") {
      bankState.cardless = res.cardless;
    }
    if (!bankState.accounts.some((a) => a.accountName === bankState.selectedAccount)) {
      bankState.selectedAccount = bankState.accounts[0]?.accountName || "Personal";
    }
    syncBankPersistentNotifications();
    if (res.toast && typeof showNotification === "function") {
      showNotification({ appName: "Banco", icon: "building-bank", title: "DP-Banking", message: res.toast, duration: 3200 });
    }
  }

  function getActiveAccount() {
    return bankState.accounts.find((a) => a.accountName === bankState.selectedAccount) || bankState.accounts[0] || {
      accountName: "Personal",
      label: "Cuenta Personal",
      accountType: "personal",
      iban: "LS42 0000 0000 0000",
      balance: 0,
    };
  }

  function renderMovementsTab(acc) {
    const list = (bankState.statements[acc.accountName] || []).filter((tx) => {
      if (!bankState.search.trim()) return true;
      return `${tx.reason} ${tx.amount} ${tx.date_short}`.toLowerCase().includes(bankState.search.trim().toLowerCase());
    });
    const sel = list.find((t) => t.id === bankState.selectedTxId) || list[0] || null;
    if (sel && !bankState.selectedTxId) bankState.selectedTxId = sel.id;

    return `
      <div class="bank-split">
        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Movimientos · ${esc(acc.label)}</h3>
            <input type="text" class="bank-input" id="bank-tx-search" style="width:185px; padding:4px 9px; font-size:11.5px;" placeholder="Filtrar..." value="${esc(bankState.search)}" />
          </div>
          <div class="bank-panel-body">
            ${
              list.length
                ? list
                    .map((tx) => {
                      const isIn = String(tx.statement_type).toLowerCase() === "deposit";
                      const isNomina = /n[oó]mina|paycheck/i.test(tx.reason || "");
                      const ico = isNomina ? "briefcase" : isIn ? "arrow-down-left" : "arrow-up-right";
                      return `
                        <div class="bank-row ${sel && sel.id === tx.id ? "is-selected" : ""}" data-bank-tx="${tx.id}">
                          <div class="bank-row-left">
                            <div class="bank-row-ico" data-iconify="${ico}"></div>
                            <div style="min-width:0;">
                              <div class="bank-row-title">${esc(tx.reason || (isIn ? "Ingreso" : "Cargo"))}</div>
                              <div class="bank-row-sub">${esc(tx.account_name)} · ${isIn ? "INGRESO" : "CARGO"}</div>
                            </div>
                          </div>
                          <div class="bank-row-right">
                            <div class="bank-amount ${isIn ? "" : "is-out"}">${isIn ? "+" : "-"}${fmtUsd(tx.amount)}</div>
                            <div class="bank-date">${esc(tx.date_short || "")}</div>
                          </div>
                        </div>`;
                    })
                    .join("")
                : `<div class="bank-empty">No hay movimientos registrados en esta cuenta.</div>`
            }
          </div>
        </div>

        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Detalle del movimiento</h3>
            ${sel ? `<span class="bank-tag ${String(sel.statement_type).toLowerCase() === "deposit" ? "is-solid" : ""}">${String(sel.statement_type).toLowerCase() === "deposit" ? "INGRESO" : "CARGO"}</span>` : ""}
          </div>
          <div class="bank-panel-body">
            ${
              sel
                ? (() => {
                    const isIn = String(sel.statement_type).toLowerCase() === "deposit";
                    return `
                      <div class="bank-detail-box">
                        <span class="bank-eyebrow">IMPORTE</span>
                        <div class="bank-detail-amount">${isIn ? "+" : "-"}${fmtUsd(sel.amount)}</div>
                      </div>
                      <div class="bank-detail-row">
                        <span class="bank-eyebrow">CUENTA</span>
                        <strong>${esc(acc.label)} (${esc(acc.iban)})</strong>
                      </div>
                      <div class="bank-detail-row">
                        <span class="bank-eyebrow">FECHA</span>
                        <strong>${esc(sel.date_full || sel.date_short || "Reciente")}</strong>
                      </div>
                      <div class="bank-detail-row">
                        <span class="bank-eyebrow">CONCEPTO</span>
                        <strong>${esc(sel.reason || "Operación bancaria")}</strong>
                      </div>
                    `;
                  })()
                : `<div class="bank-empty">Selecciona un movimiento para ver su justificante.</div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderTransferTab(acc) {
    return `
      <div class="bank-split">
        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Transferir desde ${esc(acc.label)}</h3>
            <span class="bank-tag">MÁX. ${fmtUsd(bankState.mobileTransferLimit)}</span>
          </div>
          <div class="bank-panel-body">
            <div class="bank-field">
              <label>Destino (IBAN, cuenta, CitizenID o teléfono)</label>
              <input type="text" class="bank-input" id="bank-tr-target" placeholder="Ej. LS42..., 555-0142 o nombre de cuenta" />
            </div>
            <div class="bank-field">
              <label>Importe ($)</label>
              <input type="number" class="bank-input" id="bank-tr-amount" min="1" max="${bankState.mobileTransferLimit}" placeholder="Hasta ${bankState.mobileTransferLimit}" />
              <div class="bank-presets">
                ${[250, 500, 1000, 5000, 10000].map((v) => `<button type="button" class="bank-btn bank-btn-sm" data-bank-preset="${v}">${fmtUsd(v)}</button>`).join("")}
              </div>
            </div>
            <div class="bank-field">
              <label>Concepto</label>
              <input type="text" class="bank-input" id="bank-tr-reason" placeholder="Ej. Pago reparación, alquiler..." maxlength="120" />
            </div>
            <button type="button" class="bank-btn bank-btn-primary" style="height:36px; margin-top:4px;" data-bank-action="submit-transfer">
              <span data-iconify="send"></span> Enviar transferencia
            </button>
            <div style="font-size:11px; color:rgba(255,255,255,0.45); margin-top:2px;">
              Para importes superiores a ${fmtUsd(bankState.mobileTransferLimit)} acude a una sucursal física de DP-Banking.
            </div>
          </div>
        </div>

        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Contactos rápidos</h3>
            <span class="bank-tag">${bankState.contacts.length}</span>
          </div>
          <div class="bank-panel-body">
            ${
              bankState.contacts.length
                ? bankState.contacts
                    .map(
                      (c) => `
                    <div class="bank-row" data-bank-fill-target="${esc(c.number)}">
                      <div>
                        <div class="bank-row-title">${esc(c.name)}</div>
                        <div class="bank-row-sub">${esc(c.number)}</div>
                      </div>
                      <span class="bank-btn bank-btn-sm">Elegir</span>
                    </div>`
                    )
                    .join("")
                : `<div class="bank-empty">Añade contactos en tu agenda para transferirles rápido.</div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderRequestsTab() {
    const incoming = bankState.requests.filter((r) => r.target_cid === bankState.citizenid && r.status === "pending");
    const history = bankState.requests.filter((r) => !(r.target_cid === bankState.citizenid && r.status === "pending"));
    return `
      <div class="bank-split">
        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Solicitudes recibidas</h3>
            <span class="bank-tag">${incoming.length}</span>
          </div>
          <div class="bank-panel-body">
            ${
              incoming.length
                ? incoming
                    .map(
                      (r) => `
                    <div class="bank-row" style="cursor:default;">
                      <div>
                        <div class="bank-row-title">${esc(r.requester_name)} te pide ${fmtUsd(r.amount)}</div>
                        <div class="bank-row-sub">${esc(r.reason)} · ${esc(r.created_label)}</div>
                      </div>
                      <div style="display:flex; gap:6px;">
                        <button type="button" class="bank-btn bank-btn-primary bank-btn-sm" data-bank-req-accept="${r.id}">Pagar</button>
                        <button type="button" class="bank-btn bank-btn-sm" data-bank-req-decline="${r.id}">✕</button>
                      </div>
                    </div>`
                    )
                    .join("")
                : `<div class="bank-empty">No tienes solicitudes de pago pendientes.</div>`
            }
            ${
              history.length
                ? `<div class="bank-eyebrow" style="margin-top:8px;">HISTORIAL</div>` +
                  history
                    .slice(0, 10)
                    .map(
                      (r) => `
                    <div class="bank-row" style="cursor:default; opacity:0.7;">
                      <div>
                        <div class="bank-row-title">${esc(r.requester_name)} → ${esc(r.target_name)}</div>
                        <div class="bank-row-sub">${esc(r.reason)} · ${esc(r.status.toUpperCase())}</div>
                      </div>
                      <div class="bank-amount">${fmtUsd(r.amount)}</div>
                    </div>`
                    )
                    .join("")
                : ""
            }
          </div>
        </div>

        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Pedir dinero a un contacto</h3>
          </div>
          <div class="bank-panel-body">
            <div class="bank-field">
              <label>Teléfono del contacto</label>
              <input type="text" class="bank-input" id="bank-req-sim" placeholder="Ej. 555-0142" />
            </div>
            <div class="bank-field">
              <label>Importe ($)</label>
              <input type="number" class="bank-input" id="bank-req-amount" min="1" max="${bankState.mobileTransferLimit}" placeholder="Cantidad a solicitar" />
            </div>
            <div class="bank-field">
              <label>Motivo</label>
              <input type="text" class="bank-input" id="bank-req-reason" placeholder="Ej. Cena, gasolina, piezas..." />
            </div>
            <button type="button" class="bank-btn bank-btn-primary" style="height:36px;" data-bank-action="submit-request">
              <span data-iconify="coins"></span> Enviar solicitud
            </button>
            ${
              bankState.contacts.length
                ? `<div class="bank-eyebrow" style="margin-top:8px;">CONTACTOS</div>
                   <div class="bank-presets">
                     ${bankState.contacts.map((c) => `<button type="button" class="bank-btn bank-btn-sm" data-bank-fill-req="${esc(c.number)}">${esc(c.name)}</button>`).join("")}
                   </div>`
                : ""
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderInvoicesTab() {
    const pending = bankState.invoices.filter((i) => i.status !== "paid");
    const paid = bankState.invoices.filter((i) => i.status === "paid");
    return `
      <div class="bank-split">
        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Facturas pendientes / pospuestas</h3>
            <span class="bank-tag">${pending.length}</span>
          </div>
          <div class="bank-panel-body">
            ${
              pending.length
                ? pending
                    .map(
                      (inv) => `
                    <div class="bank-row" style="cursor:default; flex-direction:column; align-items:stretch; gap:8px;">
                      <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                          <div class="bank-row-title">${esc(inv.title)}</div>
                          <div class="bank-row-sub">${esc(inv.issuer)} · Vence: ${esc(inv.due_label)} ${inv.status === "postponed" ? "· POSPUESTA" : ""}</div>
                        </div>
                        <div class="bank-amount">${fmtUsd(inv.amount)}</div>
                      </div>
                      <div style="display:flex; gap:6px; justify-content:flex-end;">
                        <button type="button" class="bank-btn bank-btn-sm" data-bank-inv-postpone="${inv.id}" ${inv.postpone_count >= 2 ? "disabled" : ""}>Posponer (+3d · ${inv.postpone_count}/2)</button>
                        <button type="button" class="bank-btn bank-btn-primary bank-btn-sm" data-bank-inv-pay="${inv.id}">Pagar</button>
                      </div>
                    </div>`
                    )
                    .join("")
                : `<div class="bank-empty">No tienes facturas pendientes.</div>`
            }
          </div>
        </div>

        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Facturas pagadas</h3>
            <span class="bank-tag">${paid.length}</span>
          </div>
          <div class="bank-panel-body">
            ${
              paid.length
                ? paid
                    .map(
                      (inv) => `
                    <div class="bank-row" style="cursor:default; opacity:0.75;">
                      <div>
                        <div class="bank-row-title">${esc(inv.title)}</div>
                        <div class="bank-row-sub">${esc(inv.issuer)} · PAGADA</div>
                      </div>
                      <div class="bank-amount">${fmtUsd(inv.amount)} ✓</div>
                    </div>`
                    )
                    .join("")
                : `<div class="bank-empty">Aquí aparecerán tus facturas pagadas.</div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderLoansTab() {
    const sel = bankState.loans.find((l) => l.id === bankState.selectedLoanId) || bankState.loans[0] || null;
    if (sel && !bankState.selectedLoanId) bankState.selectedLoanId = sel.id;

    return `
      <div class="bank-split">
        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Préstamos y Pagos a plazos</h3>
            <span class="bank-tag">${bankState.loans.length}</span>
          </div>
          <div class="bank-panel-body">
            ${
              bankState.loans.length
                ? bankState.loans
                    .map((l) => {
                      const pct = Math.min(100, Math.round(((l.paid_installments || 0) / Math.max(1, l.total_installments)) * 100));
                      const remaining = Math.max(0, (l.total_installments - l.paid_installments) * l.installment_amount);
                      return `
                        <div class="bank-row ${sel && sel.id === l.id ? "is-selected" : ""}" data-bank-loan-select="${l.id}" style="flex-direction:column; align-items:stretch; gap:8px;">
                          <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div>
                              <div class="bank-row-title">${esc(l.title)}</div>
                              <div class="bank-row-sub">Cuotas: ${l.paid_installments}/${l.total_installments} · Próximo pago: ${esc(l.next_due_label)}</div>
                            </div>
                            <div class="bank-amount">${l.status === "paid" ? "LIQUIDADO ✓" : fmtUsd(remaining)}</div>
                          </div>
                          <div class="bank-progress-track"><div class="bank-progress-fill" style="width:${pct}%"></div></div>
                        </div>`;
                    })
                    .join("")
                : `<div class="bank-empty">No tienes préstamos ni financiaciones activas.<br/>Para solicitar un préstamo acude a una sucursal física de DP-Banking con tu tarjeta bancaria.</div>`
            }
          </div>
        </div>

        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Detalle del préstamo</h3>
            ${sel ? `<span class="bank-tag ${sel.status === "paid" ? "is-solid" : ""}">${sel.status === "paid" ? "LIQUIDADO" : "ACTIVO"}</span>` : `<span class="bank-tag">SOLO PRESENCIAL</span>`}
          </div>
          <div class="bank-panel-body">
            ${
              sel
                ? (() => {
                    const remainingCuotas = Math.max(0, (sel.total_installments || 0) - (sel.paid_installments || 0));
                    const remainingAmt = remainingCuotas * (sel.installment_amount || 0);
                    return `
                      <div class="bank-detail-box">
                        <span class="bank-eyebrow">PENDIENTE POR PAGAR</span>
                        <div class="bank-detail-amount">${sel.status === "paid" ? "$0" : fmtUsd(remainingAmt)}</div>
                      </div>
                      <div class="bank-detail-row">
                        <span class="bank-eyebrow">CONCEPTO</span>
                        <strong>${esc(sel.title)}</strong>
                      </div>
                      <div class="bank-detail-row">
                        <span class="bank-eyebrow">CUOTAS RESTANTES</span>
                        <strong>${remainingCuotas} de ${sel.total_installments} cuotas (${fmtUsd(sel.installment_amount)} / cuota)</strong>
                      </div>
                      <div class="bank-detail-row">
                        <span class="bank-eyebrow">PRÓXIMO VENCIMIENTO</span>
                        <strong>${esc(sel.next_due_label)}</strong>
                      </div>
                      ${
                        sel.status === "active"
                          ? `<div style="display:flex; gap:8px; margin-top:6px;">
                              <button type="button" class="bank-btn bank-btn-primary" style="flex:1;" data-bank-loan-pay="${sel.id}">Pagar cuota (${fmtUsd(sel.installment_amount)})</button>
                              <button type="button" class="bank-btn" style="flex:1;" data-bank-loan-payall="${sel.id}">Liquidar (${fmtUsd(remainingAmt)})</button>
                            </div>`
                          : ""
                      }
                      <div style="font-size:11px; color:rgba(255,255,255,0.45); margin-top:6px;">
                        Para contratar nuevos préstamos o financiaciones acude a una sucursal física de DP-Banking con tu tarjeta.
                      </div>
                    `;
                  })()
                : `<div class="bank-detail-box">
                    <span class="bank-eyebrow">INFORMACIÓN DE FINANCIACIÓN</span>
                    <div style="font-size:12.5px; color:rgba(255,255,255,0.78); line-height:1.55; margin-top:4px;">
                      La contratación de préstamos y pagos a plazos se realiza exclusivamente de forma presencial en las sucursales de <strong>DP-Banking</strong> con tu tarjeta bancaria.<br/><br/>
                      Aquí podrás consultar en cualquier momento tus cuotas pendientes, fechas de vencimiento y realizar pagos cómodamente desde el móvil.
                    </div>
                  </div>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function renderAtmTab(acc) {
    const cl = bankState.cardless || {
      windowLimit: 5000,
      maxSingle: 2500,
      windowMinutes: 60,
      usedInWindow: 0,
      remainingInWindow: 5000,
      nextResetSeconds: 0,
      recent: [],
    };
    const atm = bankState.nearAtm || { nearAtm: false };
    const usedPct = cl.windowLimit > 0 ? Math.min(100, Math.round((cl.usedInWindow / cl.windowLimit) * 100)) : 0;
    const resetMins = cl.nextResetSeconds > 0 ? Math.max(1, Math.ceil(cl.nextResetSeconds / 60)) : 0;
    const canWithdraw = atm.nearAtm && cl.remainingInWindow > 0 && !bankState.atmBusy;

    return `
      <div class="bank-split">
        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Retiro sin tarjeta · ${esc(acc.label)}</h3>
            <button type="button" class="bank-btn bank-btn-sm" data-bank-action="check-atm">
              <span data-iconify="crosshair"></span> Detectar cajero
            </button>
          </div>
          <div class="bank-panel-body" style="padding:14px; gap:12px;">
            <div class="bank-atm-status ${atm.nearAtm ? "is-ready" : ""}">
              <div class="bank-atm-status-left">
                <span class="bank-eyebrow">${atm.nearAtm ? "CONEXIÓN NFC ACTIVA" : "SIN CAJERO EN RANGO (MÁX. 3M)"}</span>
                <strong>${
                  atm.nearAtm
                    ? `${esc(atm.atmLabel || "Cajero Automático")}${atm.distance != null ? ` (${atm.distance}m)` : ""}`
                    : "Acércate a un cajero cercano para retirar efectivo"
                }</strong>
                ${
                  atm.nearAtm && atm.street
                    ? `<span class="bank-row-sub">${esc(atm.street)} · No necesitas tarjeta física</span>`
                    : `<span class="bank-row-sub">Compatible con todos los cajeros Fleeca y públicos de la ciudad.</span>`
                }
              </div>
              <span class="bank-tag">${atm.nearAtm ? "LISTO" : "FUERA DE RANGO"}</span>
            </div>

            <div class="bank-field">
              <label>IMPORTE A RETIRAR EN EFECTIVO (MÁX. ${fmtUsd(cl.maxSingle)} / OPERACIÓN)</label>
              <input type="number" id="bank-atm-amount" class="bank-input" min="1" max="${Math.min(cl.maxSingle, cl.remainingInWindow || cl.maxSingle)}" value="${esc(bankState.atmAmount)}" placeholder="Ej. 500" />
            </div>

            <div class="bank-presets">
              ${[100, 250, 500, 1000, 2500]
                .map((v) => `<button type="button" class="bank-btn bank-btn-sm" data-bank-atm-preset="${v}">${fmtUsd(v)}</button>`)
                .join("")}
            </div>

            <button type="button" class="bank-btn bank-btn-primary" data-bank-action="submit-cardless" ${canWithdraw ? "" : "disabled"}>
              <span data-iconify="credit-card"></span>
              <span>${
                bankState.atmBusy
                  ? "Procesando retiro..."
                  : !atm.nearAtm
                    ? "Acércate a un cajero para retirar"
                    : cl.remainingInWindow <= 0
                      ? `Límite horario alcanzado (${resetMins} min)`
                      : "Retirar efectivo sin tarjeta"
              }</span>
            </button>
          </div>
        </div>

        <div class="bank-panel">
          <div class="bank-panel-head">
            <h3>Límite por tiempo (${cl.windowMinutes} min)</h3>
            <span class="bank-tag">${usedPct}% usado</span>
          </div>
          <div class="bank-panel-body" style="padding:14px; gap:12px;">
            <div>
              <div class="bank-atm-limit-row">
                <span>Disponible ahora</span>
                <strong>${fmtUsd(cl.remainingInWindow)} / ${fmtUsd(cl.windowLimit)}</strong>
              </div>
              <div class="bank-progress-track" style="margin-top:6px;">
                <div class="bank-progress-fill" style="width:${usedPct}%"></div>
              </div>
            </div>

            <div class="bank-atm-kpis">
              <div class="bank-atm-kpi">
                <span>USADO ESTA HORA</span>
                <strong>${fmtUsd(cl.usedInWindow)}</strong>
              </div>
              <div class="bank-atm-kpi">
                <span>PRÓXIMA LIBERACIÓN</span>
                <strong>${resetMins > 0 ? `En ~${resetMins} min` : "Cupo completo"}</strong>
              </div>
            </div>

            <div class="bank-eyebrow" style="margin-top:2px;">ÚLTIMOS RETIROS SIN TARJETA</div>
            <div class="bank-atm-history">
              ${
                (cl.recent || []).length
                  ? cl.recent
                      .map(
                        (r) => `
                      <div class="bank-row">
                        <div class="bank-row-left">
                          <div class="bank-row-ico" data-iconify="arrow-up-right"></div>
                          <div style="min-width:0;">
                            <div class="bank-row-title">${esc(r.atm_label || "Cajero Automático")}</div>
                            <div class="bank-row-sub">${esc(r.account_name || "Personal")} · ${esc(r.time_label || "")}</div>
                          </div>
                        </div>
                        <div class="bank-row-right">
                          <div class="bank-amount is-out">-${fmtUsd(r.amount)}</div>
                        </div>
                      </div>`
                      )
                      .join("")
                  : `<div class="bank-empty" style="padding:14px;">Aún no has realizado retiros sin tarjeta.</div>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  async function refreshNearAtm() {
    const res = await bankNui("bankCheckNearAtm");
    if (res && typeof res === "object" && "nearAtm" in res) {
      bankState.nearAtm = { checked: true, ...res };
    } else if (window.DP_BANK_PREVIEW_MODE) {
      bankState.nearAtm = {
        checked: true,
        nearAtm: true,
        distance: 1.1,
        atmLabel: "Cajero Fleeca",
        street: "Hawick Ave / Meteor St",
      };
    } else {
      bankState.nearAtm = { checked: true, nearAtm: false, distance: null, atmLabel: null, street: "" };
    }
    const root = document.getElementById("bank-app");
    if (root && !root.hidden && bankState.tab === "atm") {
      renderBankApp();
    }
  }

  function renderBankApp() {
    const root = document.getElementById("bank-app");
    if (!root) return;
    if (typeof window.dpPreserveScroll === "function") {
      window.dpPreserveScroll(root, renderBankAppInner);
    } else {
      renderBankAppInner();
    }
  }

  function renderBankAppInner() {
    const root = document.getElementById("bank-app");
    if (!root) return;
    const acc = getActiveAccount();
    const pendingInv = bankState.invoices.filter((i) => i.status !== "paid").length;
    const activeLoans = bankState.loans.filter((l) => l.status === "active").length;

    let tabHtml = "";
    if (bankState.tab === "movements") tabHtml = renderMovementsTab(acc);
    else if (bankState.tab === "transfer") tabHtml = renderTransferTab(acc);
    else if (bankState.tab === "atm") tabHtml = renderAtmTab(acc);
    else if (bankState.tab === "invoices") tabHtml = renderInvoicesTab();
    else if (bankState.tab === "loans") tabHtml = renderLoansTab();

    root.innerHTML = `
      <header class="bank-topbar">
        <div class="bank-brand">
          <div class="bank-brand-badge" data-iconify="building-bank"></div>
          <div>
            <span class="bank-eyebrow">IFRUIT OS · DP-BANKING</span>
            <div class="bank-title-row">
              <h2>BANCO</h2>
              <span class="bank-tag">LÍMITE MÓVIL ${fmtUsd(bankState.mobileTransferLimit)}</span>
            </div>
          </div>
        </div>

        <nav class="bank-main-tabs" role="tablist">
          <button type="button" class="bank-main-tab ${bankState.tab === "movements" ? "is-active" : ""}" data-bank-tab="movements">
            <span data-iconify="list"></span><span>Movimientos</span>
          </button>
          <button type="button" class="bank-main-tab ${bankState.tab === "transfer" ? "is-active" : ""}" data-bank-tab="transfer">
            <span data-iconify="send"></span><span>Transferir</span>
          </button>
          <button type="button" class="bank-main-tab ${bankState.tab === "atm" ? "is-active" : ""}" data-bank-tab="atm">
            <span data-iconify="crosshair"></span><span>Cajero</span>
          </button>
          <button type="button" class="bank-main-tab ${bankState.tab === "invoices" ? "is-active" : ""}" data-bank-tab="invoices">
            <span data-iconify="file-text"></span><span>Facturas</span>
            ${pendingInv ? `<span class="bank-tab-count">${pendingInv}</span>` : ""}
          </button>
          <button type="button" class="bank-main-tab ${bankState.tab === "loans" ? "is-active" : ""}" data-bank-tab="loans">
            <span data-iconify="credit-card"></span><span>Préstamos</span>
            ${activeLoans ? `<span class="bank-tab-count">${activeLoans}</span>` : ""}
          </button>
        </nav>

        <div class="bank-topbar-summary">
          <button type="button" class="bank-btn bank-btn-sm" data-bank-copy-iban="${esc(acc.iban)}">
            <span data-iconify="copy"></span> Copiar IBAN
          </button>
        </div>
      </header>

      <div class="bank-workspace">
        <aside class="bank-sidebar">
          <div class="bank-sidebar-head">
            <span class="bank-eyebrow">MIS CUENTAS</span>
            <span class="bank-tag">${bankState.accounts.length}</span>
          </div>
          <div class="bank-accounts-list">
            ${bankState.accounts
              .map(
                (a) => `
              <button type="button" class="bank-acc-card ${a.accountName === acc.accountName ? "is-active" : ""}" data-bank-acc="${esc(a.accountName)}">
                <div class="bank-acc-top">
                  <span class="bank-acc-label">${esc(a.label)}</span>
                  <span class="bank-tag">${esc(a.accountType)}</span>
                </div>
                <div class="bank-acc-balance" title="${fmtUsd(a.balance)}">${fmtUsd(a.balance)}</div>
                <div class="bank-acc-iban">${esc(a.iban)}</div>
              </button>`
              )
              .join("")}
          </div>

          <div class="bank-sidebar-note">
            <strong>DP-Banking conectado</strong><br/>
            Personal, compartidas, empresa y banda sincronizadas en tiempo real.
          </div>
        </aside>

        <main class="bank-main">
          <div class="bank-hero">
            <div class="bank-hero-left">
              <span class="bank-eyebrow">${esc(acc.label)} · SALDO DISPONIBLE</span>
              <div class="bank-hero-bal">${fmtUsd(acc.balance)}</div>
              <div class="bank-acc-iban">IBAN: ${esc(acc.iban)}</div>
            </div>
            <div style="display:flex; gap:8px; flex-shrink:0;">
              <span class="bank-tag">${esc(acc.accountType).toUpperCase()}</span>
            </div>
          </div>

          ${tabHtml}
        </main>
      </div>
    `;

    if (typeof window.renderIconifyIcons === "function") window.renderIconifyIcons(root);
  }

  async function openBankApp() {
    if (typeof hideOverlayApps === "function") hideOverlayApps();
    if (typeof application !== "undefined" && application) application.hidden = true;
    if (typeof desktopScreen !== "undefined" && desktopScreen) desktopScreen.hidden = true;
    if (typeof desktopStatusbar !== "undefined" && desktopStatusbar) desktopStatusbar.hidden = false;
    if (typeof homeButton !== "undefined" && homeButton) homeButton.hidden = false;

    const appEl = document.getElementById("bank-app");
    if (!appEl) return;
    appEl.hidden = false;
    state.appOpen = true;
    state.screen = "bank";
    if (typeof saveUiState === "function") saveUiState();

    const res = await bankNui("bankBootstrap");
    applyBankData(res);
    renderBankApp();
  }

  document.addEventListener("input", (e) => {
    if (e.target?.id === "bank-tx-search") {
      bankState.search = e.target.value || "";
      renderBankApp();
      const inp = document.getElementById("bank-tx-search");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
    if (e.target?.id === "bank-loan-amount") {
      bankState.loanAmount = Math.max(1000, Math.min(50000, Number(e.target.value) || 1000));
    }
    if (e.target?.id === "bank-atm-amount") {
      bankState.atmAmount = e.target.value || "";
    }
  });

  document.addEventListener("click", async (e) => {
    const root = document.getElementById("bank-app");
    if (!root || root.hidden) return;

    const accBtn = e.target.closest("[data-bank-acc]");
    if (accBtn) {
      bankState.selectedAccount = accBtn.dataset.bankAcc;
      bankState.selectedTxId = null;
      renderBankApp();
      return;
    }

    const tabBtn = e.target.closest("[data-bank-tab]");
    if (tabBtn) {
      bankState.tab = tabBtn.dataset.bankTab;
      renderBankApp();
      if (bankState.tab === "atm") {
        refreshNearAtm();
      }
      return;
    }

    const txRow = e.target.closest("[data-bank-tx]");
    if (txRow) {
      bankState.selectedTxId = Number(txRow.dataset.bankTx);
      renderBankApp();
      return;
    }

    const loanRow = e.target.closest("[data-bank-loan-select]");
    if (loanRow) {
      bankState.selectedLoanId = Number(loanRow.dataset.bankLoanSelect);
      renderBankApp();
      return;
    }

    const copyBtn = e.target.closest("[data-bank-copy-iban]");
    if (copyBtn) {
      const iban = copyBtn.dataset.bankCopyIban || "";
      if (typeof window.dpCopyToClipboard === "function") {
        window.dpCopyToClipboard(iban);
      }
      const prevHtml = copyBtn.innerHTML;
      copyBtn.textContent = "Copiado ✓";
      setTimeout(() => {
        if (copyBtn.isConnected) copyBtn.innerHTML = prevHtml;
      }, 1400);
      return;
    }

    const preset = e.target.closest("[data-bank-preset]");
    if (preset) {
      const inp = document.getElementById("bank-tr-amount");
      if (inp) inp.value = preset.dataset.bankPreset;
      return;
    }

    const atmPreset = e.target.closest("[data-bank-atm-preset]");
    if (atmPreset) {
      bankState.atmAmount = atmPreset.dataset.bankAtmPreset;
      const inp = document.getElementById("bank-atm-amount");
      if (inp) inp.value = bankState.atmAmount;
      return;
    }

    const fillTarget = e.target.closest("[data-bank-fill-target]");
    if (fillTarget) {
      const inp = document.getElementById("bank-tr-target");
      if (inp) inp.value = fillTarget.dataset.bankFillTarget;
      return;
    }

    const fillReq = e.target.closest("[data-bank-fill-req]");
    if (fillReq) {
      const inp = document.getElementById("bank-req-sim");
      if (inp) inp.value = fillReq.dataset.bankFillReq;
      return;
    }

    const cuotasBtn = e.target.closest("[data-bank-loan-cuotas]");
    if (cuotasBtn) {
      const amtInp = document.getElementById("bank-loan-amount");
      if (amtInp) bankState.loanAmount = Math.max(1000, Math.min(50000, Number(amtInp.value) || 10000));
      bankState.loanInstallments = Number(cuotasBtn.dataset.bankLoanCuotas) || 4;
      renderBankApp();
      return;
    }

    const accReq = e.target.closest("[data-bank-req-accept]");
    if (accReq) {
      const res = await bankNui("bankRespondRequest", { requestId: Number(accReq.dataset.bankReqAccept), accept: true });
      if (!res.ok && typeof showNotification === "function") {
        showNotification({ appName: "Banco", icon: "alert-circle", title: "Error", message: res.message || "No se pudo pagar.", duration: 3200 });
      } else {
        applyBankData(res);
        renderBankApp();
      }
      return;
    }

    const decReq = e.target.closest("[data-bank-req-decline]");
    if (decReq) {
      const res = await bankNui("bankRespondRequest", { requestId: Number(decReq.dataset.bankReqDecline), accept: false });
      applyBankData(res);
      renderBankApp();
      return;
    }

    const payInv = e.target.closest("[data-bank-inv-pay]");
    if (payInv) {
      const res = await bankNui("bankPayInvoice", { invoiceId: Number(payInv.dataset.bankInvPay) });
      if (!res.ok && typeof showNotification === "function") {
        showNotification({ appName: "Banco", icon: "alert-circle", title: "Error", message: res.message || "Saldo insuficiente.", duration: 3200 });
      } else {
        applyBankData(res);
        renderBankApp();
      }
      return;
    }

    const postInv = e.target.closest("[data-bank-inv-postpone]");
    if (postInv) {
      const res = await bankNui("bankPostponeInvoice", { invoiceId: Number(postInv.dataset.bankInvPostpone) });
      if (!res.ok && typeof showNotification === "function") {
        showNotification({ appName: "Banco", icon: "alert-circle", title: "Aviso", message: res.message || "No se pudo posponer.", duration: 3200 });
      } else {
        applyBankData(res);
        renderBankApp();
      }
      return;
    }

    const payLoan = e.target.closest("[data-bank-loan-pay]");
    if (payLoan) {
      const res = await bankNui("bankPayLoanInstallment", { loanId: Number(payLoan.dataset.bankLoanPay), payAll: false });
      if (!res.ok && typeof showNotification === "function") {
        showNotification({ appName: "Banco", icon: "alert-circle", title: "Error", message: res.message || "Saldo insuficiente.", duration: 3200 });
      } else {
        applyBankData(res);
        renderBankApp();
      }
      return;
    }

    const payLoanAll = e.target.closest("[data-bank-loan-payall]");
    if (payLoanAll) {
      const res = await bankNui("bankPayLoanInstallment", { loanId: Number(payLoanAll.dataset.bankLoanPayall), payAll: true });
      if (!res.ok && typeof showNotification === "function") {
        showNotification({ appName: "Banco", icon: "alert-circle", title: "Error", message: res.message || "Saldo insuficiente.", duration: 3200 });
      } else {
        applyBankData(res);
        renderBankApp();
      }
      return;
    }

    const actBtn = e.target.closest("[data-bank-action]");
    if (actBtn) {
      const act = actBtn.dataset.bankAction;
      if (act === "submit-transfer") {
        const target = document.getElementById("bank-tr-target")?.value || "";
        const amount = Number(document.getElementById("bank-tr-amount")?.value || 0);
        const reason = document.getElementById("bank-tr-reason")?.value || "";
        const res = await bankNui("bankTransfer", { fromAccount: bankState.selectedAccount, target, amount, reason });
        if (!res.ok) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Banco", icon: "alert-circle", title: "Transferencia rechazada", message: res.message || "Error.", duration: 3500 });
          }
          return;
        }
        applyBankData(res);
        bankState.tab = "movements";
        renderBankApp();
      } else if (act === "submit-request") {
        const targetSim = document.getElementById("bank-req-sim")?.value || "";
        const amount = Number(document.getElementById("bank-req-amount")?.value || 0);
        const reason = document.getElementById("bank-req-reason")?.value || "";
        const res = await bankNui("bankRequestMoney", { targetSim, amount, reason });
        if (!res.ok) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Banco", icon: "alert-circle", title: "Error", message: res.message || "No se pudo solicitar.", duration: 3200 });
          }
          return;
        }
        applyBankData(res);
        renderBankApp();
      } else if (act === "check-atm") {
        await refreshNearAtm();
      } else if (act === "submit-cardless") {
        const amt = Math.floor(Number(document.getElementById("bank-atm-amount")?.value || bankState.atmAmount || 0));
        if (amt <= 0) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Banco", icon: "alert-circle", title: "Importe inválido", message: "Introduce una cantidad mayor a $0.", duration: 3000 });
          }
          return;
        }
        bankState.atmBusy = true;
        renderBankApp();
        const res = await bankNui("bankCardlessWithdraw", {
          fromAccount: bankState.selectedAccount,
          amount: amt,
        });
        bankState.atmBusy = false;
        if (!res || !res.ok) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Banco", icon: "alert-circle", title: "Retiro denegado", message: res?.message || "No se pudo completar el retiro.", duration: 3600 });
          }
          await refreshNearAtm();
          renderBankApp();
          return;
        }
        applyBankData(res);
        renderBankApp();
      } else if (act === "submit-loan") {
        const title = document.getElementById("bank-loan-title")?.value || "";
        const amount = Number(document.getElementById("bank-loan-amount")?.value || bankState.loanAmount);
        const res = await bankNui("bankCreateLoan", { title, amount, installments: bankState.loanInstallments });
        if (!res.ok) {
          if (typeof showNotification === "function") {
            showNotification({ appName: "Banco", icon: "alert-circle", title: "Préstamo denegado", message: res.message || "Error.", duration: 3500 });
          }
          return;
        }
        applyBankData(res);
        renderBankApp();
      }
    }
  });

  window.addEventListener("message", async ({ data }) => {
    if (data?.action === "bankRefresh") {
      const root = document.getElementById("bank-app");
      if (root && !root.hidden) {
        const res = await bankNui("bankBootstrap");
        applyBankData(res);
        renderBankApp();
      }
    }
  });

  (window.DP_APP_HANDLERS ||= {}).bank = openBankApp;
  window.DPPhoneRefreshBankPersistentNotifs = async function () {
    try {
      const res = await bankNui("bankBootstrap");
      applyBankData(res);
    } catch (_) {}
  };
  window.DPPhoneOpenBankTab = function (tab, itemId) {
    openBankApp();
    if (tab) {
      bankState.tab = tab;
      if (tab === "loans" && itemId) bankState.selectedLoanId = Number(itemId);
      renderBankApp();
    }
  };
  window.DP_BANK_DEBUG = {
    setTab(t) {
      bankState.tab = t;
      renderBankApp();
      if (t === "atm") refreshNearAtm();
    },
  };
})();
