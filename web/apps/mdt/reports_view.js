// ============================================================================
// INFORMES POLICIALES MDT · ARCHIVO DOCUMENTAL COMPLETO
// Relato, etiquetas, vinculaciones (sospechosos, vehículos, TAC, agentes,
// testigos), cargos del Código Penal, evidencias con foto y notas de seguimiento
// ============================================================================
(function () {
  const REPORT_TAGS = [
    "Intento de Homicidio",
    "Robo / Atraco",
    "Narcóticos",
    "Persecución",
    "Armas",
    "Tráfico",
    "Incautación",
    "Licencias",
    "METRO / Táctico",
    "Detective Bureau",
    "Restringido",
    "Administrativo",
  ];

  const REPORT_STATUSES = [
    { key: "registrado", label: "Registrado" },
    { key: "en_revision", label: "En revisión" },
    { key: "cerrado", label: "Cerrado" },
    { key: "archivado", label: "Archivado" },
  ];

  const SUSPECT_STATES = ["Detenido", "Investigado", "Huido", "Sancionado", "Citado"];

  function statusLabelOf(st) {
    const found = REPORT_STATUSES.find((s) => s.key === st);
    return found ? found.label : "Registrado";
  }

  function formatRepDate(rec) {
    const ts = Number(rec.createdTs || 0);
    if (ts > 0) {
      const d = new Date(ts * 1000);
      return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }
    return rec.createdAt || "Reciente";
  }

  function canEditReport(rec, account) {
    if (!rec || !account) return false;
    if (account.isBoss === true) return true;
    const myCid = String(account.citizenid || "").trim();
    if (!myCid) return false;
    if (String(rec.authorCid || "").trim() === myCid) return true;
    const meta = rec._meta || (rec.meta && typeof rec.meta === "object" ? rec.meta : {});
    if (Array.isArray(meta.officers) && meta.officers.some((o) => String(o?.cid || "").trim() === myCid)) {
      return true;
    }
    if (meta.tacCommander && String(meta.tacCommander.cid || "").trim() === myCid) {
      return true;
    }
    return false;
  }

  function canDeleteReport(rec, account) {
    if (!rec || !account) return false;
    if (account.isBoss === true) return true;
    const myCid = String(account.citizenid || "").trim();
    return Boolean(myCid && String(rec.authorCid || "").trim() === myCid);
  }

  window.DPMdtReports = {
    tags: REPORT_TAGS,
    statuses: REPORT_STATUSES,
    suspectStates: SUSPECT_STATES,
    canEdit: canEditReport,
    canDelete: canDeleteReport,

    render({ state, esc, ico, initialsOf, renderCustomSelect }) {
      const q = (state.repSearch || "").trim().toLowerCase();
      const myCorp = state.account?.dept?.shortName || "LSPD";
      const tagFilter = state.repTagFilter || "Todas las etiquetas";

      const all = (state.records || [])
        .filter((r) => r.category === "report")
        .map((r) => {
          const meta = r.meta && typeof r.meta === "object" ? r.meta : {};
          return {
            ...r,
            _meta: {
              reportNumber: meta.reportNumber || r.subtitle || `${myCorp}-${r.id}`,
              corp: meta.corp || myCorp,
              location: meta.location || "",
              tags: Array.isArray(meta.tags) ? meta.tags : [],
              suspects: Array.isArray(meta.suspects) ? meta.suspects : [],
              vehicles: Array.isArray(meta.vehicles) ? meta.vehicles : [],
              tacCommander: meta.tacCommander && typeof meta.tacCommander === "object" ? meta.tacCommander : null,
              officers: Array.isArray(meta.officers) ? meta.officers : [],
              witnesses: Array.isArray(meta.witnesses) ? meta.witnesses : [],
              charges: Array.isArray(meta.charges) ? meta.charges : [],
              evidences: Array.isArray(meta.evidences) ? meta.evidences : [],
              notes: Array.isArray(meta.notes) ? meta.notes : [],
              lastEditedBy: meta.lastEditedBy || "",
              lastEditedAt: meta.lastEditedAt || "",
            },
          };
        })
        .filter((r) => {
          if (tagFilter !== "Todas las etiquetas" && !r._meta.tags.includes(tagFilter)) return false;
          if (!q) return true;
          const haySus = r._meta.suspects.some(
            (s) => String(s.name || "").toLowerCase().includes(q) || String(s.cid || "").toLowerCase().includes(q),
          );
          const hayVeh = r._meta.vehicles.some(
            (v) => String(v.plate || "").toLowerCase().includes(q) || String(v.model || "").toLowerCase().includes(q),
          );
          return (
            String(r.title || "").toLowerCase().includes(q) ||
            String(r._meta.reportNumber || "").toLowerCase().includes(q) ||
            String(r.authorName || "").toLowerCase().includes(q) ||
            String(r.body || "").toLowerCase().includes(q) ||
            haySus ||
            hayVeh
          );
        })
        .sort((a, b) => Number(b.createdTs || b.id || 0) - Number(a.createdTs || a.id || 0));

      const pageSize = 6;
      const totalPages = Math.max(1, Math.ceil(all.length / pageSize));
      const curPage = Math.max(1, Math.min(totalPages, Number(state.repPage || 1)));
      const pageItems = all.slice((curPage - 1) * pageSize, curPage * pageSize);

      const selected =
        all.find((r) => Number(r.id) === Number(state.repSelectedId)) ||
        (state.repSelectedId ? null : pageItems[0] || all[0] || null);

      // ---- MODALES DE ACCIÓN ----
      let modalHtml = "";
      const rm = state.repModal;
      if (rm) {
        if (rm.kind === "create") {
          const tab = rm.tab || "general";
          const dTags = Array.isArray(rm.tags) ? rm.tags : [];
          const dOfficers = Array.isArray(rm.officers) ? rm.officers : [];
          const dSuspects = Array.isArray(rm.suspects) ? rm.suspects : [];
          const dVehicles = Array.isArray(rm.vehicles) ? rm.vehicles : [];
          const dWitnesses = Array.isArray(rm.witnesses) ? rm.witnesses : [];
          const dCharges = Array.isArray(rm.charges) ? rm.charges : [];
          const dEvidences = Array.isArray(rm.evidences) ? rm.evidences : [];
          const dLinksCount = dOfficers.length + (rm.tacCommander ? 1 : 0) + dSuspects.length + dVehicles.length + dWitnesses.length;
          const allDraftTags = [...new Set([...REPORT_TAGS, ...dTags])];

          let tabBodyHtml = "";
          if (tab === "general") {
            tabBodyHtml = `
              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>TÍTULO DEL INFORME (OPCIONAL)</label>
                  <input type="text" class="jp-input" id="jp-rep-new-title" value="${esc(rm.title || "")}" placeholder="Ej: Robo a establecimiento comercial con persecución" maxlength="160" />
                </div>
                <div class="jp-field">
                  <label>ESTADO INICIAL</label>
                  ${renderCustomSelect({
                    key: "repNewStatus",
                    value: statusLabelOf(rm.status || "registrado"),
                    options: REPORT_STATUSES.map((s) => s.label),
                    small: true,
                  })}
                </div>
              </div>
              <div class="jp-field">
                <label>UBICACIÓN / ZONA DEL SUCESO (OPCIONAL)</label>
                <input type="text" class="jp-input" id="jp-rep-new-loc" value="${esc(rm.location || "")}" placeholder="Ej: Vespucci Blvd · Cruce Legion" maxlength="120" />
              </div>
              <div class="jp-rep-create-section">
                <div class="jp-eyebrow">ETIQUETAS DEL INFORME (OPCIONAL · ${dTags.length})</div>
                <div class="jp-rep-tags-picker">
                  ${allDraftTags
                    .map((tg) => {
                      const on = dTags.includes(tg);
                      return `<button type="button" class="jp-btn is-sm ${on ? "is-primary" : ""}" data-jp-rep-new-toggle-tag="${esc(tg)}">${ico(on ? "check" : "plus")}<span>${esc(tg)}</span></button>`;
                    })
                    .join("")}
                </div>
                <div class="jp-lic-search-row">
                  <input type="text" class="jp-input" id="jp-rep-new-custom-tag-inp" placeholder="Añadir etiqueta personalizada..." maxlength="32" />
                  <button type="button" class="jp-btn is-sm" id="jp-rep-new-custom-tag-add">${ico("plus")}<span>Añadir</span></button>
                </div>
              </div>
              <div class="jp-field">
                <label>RELATO DE LA ACTUACIÓN (OPCIONAL)</label>
                <textarea class="jp-textarea" id="jp-rep-new-body" rows="5" placeholder="Describe los hechos, actuaciones, unidades intervinientes y resolución (puedes dejarlo vacío y completarlo luego)...">${esc(rm.body || "")}</textarea>
              </div>
            `;
          } else if (tab === "links") {
            const agQ = (rm.agQuery || "").trim().toLowerCase();
            const staffFiltered = (state.staff || []).filter((s) => {
              if (!agQ) return true;
              return String(s.name || "").toLowerCase().includes(agQ) || String(s.badgeId || "").toLowerCase().includes(agQ);
            });
            const citList = Array.isArray(state.repSearchCitizens) ? state.repSearchCitizens : [];
            tabBodyHtml = `
              <div class="jp-rep-create-links-cols">
                <div class="jp-rep-create-section" style="height:100%;">
                  <div class="jp-eyebrow">COMPAÑEROS / AGENTES IMPLICADOS (${dOfficers.length}) · PODRÁN EDITAR</div>
                  <div class="jp-rep-chips">
                    ${
                      dOfficers.length
                        ? dOfficers
                            .map(
                              (o, idx) => `
                            <span class="jp-rep-chip">
                              ${ico("users")}
                              <strong>${esc(o.name)}</strong>
                              <button type="button" class="jp-br-chip-x" data-jp-rep-new-del-ag="${idx}">×</button>
                            </span>
                          `,
                            )
                            .join("")
                        : `<span class="jp-rep-empty-inline">Autor añadido automáticamente. Añade aquí a los compañeros que ayudaron.</span>`
                    }
                  </div>
                  ${
                    rm.tacCommander
                      ? `<div class="jp-rep-chips"><span class="jp-rep-chip">${ico("shield")}<strong>Mando TAC: ${esc(rm.tacCommander.name)}</strong><button type="button" class="jp-br-chip-x" id="jp-rep-new-clear-tac">×</button></span></div>`
                      : ""
                  }
                  <input type="text" class="jp-input" id="jp-rep-new-ag-q" value="${esc(rm.agQuery || "")}" placeholder="Filtrar agentes por nombre o placa..." autocomplete="off" />
                  <div class="jp-lic-grant-results" style="flex:1;max-height:270px;">
                    ${staffFiltered
                      .slice(0, 14)
                      .map(
                        (ag) => `
                      <div class="jp-lic-person" style="cursor:default;justify-content:space-between;">
                        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                          <div class="jp-lic-avatar">${esc(initialsOf(ag.name))}</div>
                          <div class="jp-lic-person-copy">
                            <strong>${esc(ag.name)}</strong>
                            <span>#${esc(ag.badgeId || ag.citizenid)} · ${esc(ag.gradeName || "Agente")}</span>
                          </div>
                        </div>
                        <div class="jp-row" style="gap:4px;">
                          <button type="button" class="jp-btn is-sm" data-jp-rep-new-pick-ag="${esc(ag.citizenid)}" data-jp-rep-new-pick-ag-name="${esc(ag.name)}">+ Compañero</button>
                          <button type="button" class="jp-btn is-sm" data-jp-rep-new-pick-tac="${esc(ag.citizenid)}" data-jp-rep-new-pick-tac-name="${esc(ag.name)}">TAC</button>
                        </div>
                      </div>
                    `,
                      )
                      .join("")}
                  </div>
                </div>

                <div class="jp-rep-create-links-col">
                  <div class="jp-rep-create-section">
                    <div class="jp-eyebrow">DETENIDOS / SOSPECHOSOS (${dSuspects.length})</div>
                    <div class="jp-rep-chips">
                      ${
                        dSuspects.length
                          ? dSuspects
                              .map(
                                (s, idx) => `
                              <span class="jp-rep-chip">
                                ${ico("user")}
                                <strong>${esc(s.name)}</strong>
                                <small>${esc(s.cid || "")}${s.state ? ` · ${esc(s.state)}` : ""}</small>
                                <button type="button" class="jp-br-chip-x" data-jp-rep-new-del-sus="${idx}">×</button>
                              </span>
                            `,
                              )
                              .join("")
                          : `<span class="jp-rep-empty-inline">Sin detenidos ni sospechosos añadidos.</span>`
                      }
                    </div>
                    <div class="jp-form-grid-2">
                      <div class="jp-field">
                        <label>ESTADO</label>
                        ${renderCustomSelect({ key: "repNewSusState", value: rm.susState || "Detenido", options: SUSPECT_STATES, small: true })}
                      </div>
                      <div class="jp-field">
                        <label>BUSCAR (ONLINE / OFFLINE)</label>
                        <div class="jp-lic-search-row">
                          <input type="text" class="jp-input" id="jp-rep-new-sus-q" value="${esc(rm.susQuery || "")}" placeholder="Nombre o ID..." />
                          <button type="button" class="jp-btn is-sm is-primary" id="jp-rep-new-sus-go">Buscar</button>
                        </div>
                      </div>
                    </div>
                    ${
                      citList.length
                        ? `<div class="jp-lic-grant-results" style="max-height:110px;">
                            ${citList
                              .slice(0, 8)
                              .map(
                                (c) => `
                              <button type="button" class="jp-lic-person" data-jp-rep-new-pick-sus="${esc(c.citizenid)}" data-jp-rep-new-pick-sus-name="${esc(c.name)}">
                                <div class="jp-lic-avatar">${esc(initialsOf(c.name))}</div>
                                <div class="jp-lic-person-copy">
                                  <strong>${esc(c.name)}</strong>
                                  <span>${esc(c.citizenid)} · ${esc(c.jobLabel || "Ciudadano")}</span>
                                </div>
                                <span class="jp-lic-online-pill ${c.isOnline ? "is-on" : ""}">${c.isOnline ? "● Online" : "○ Offline"}</span>
                              </button>
                            `,
                              )
                              .join("")}
                          </div>`
                        : ""
                    }
                    <div class="jp-lic-search-row">
                      <input type="text" class="jp-input" id="jp-rep-new-sus-manual" placeholder="O añadir sujeto manualmente..." />
                      <button type="button" class="jp-btn is-sm" id="jp-rep-new-sus-manual-add">${ico("plus")}<span>Añadir</span></button>
                    </div>
                  </div>

                  <div class="jp-rep-create-section">
                    <div class="jp-eyebrow">VEHÍCULOS IMPLICADOS (${dVehicles.length})</div>
                    <div class="jp-rep-chips">
                      ${
                        dVehicles.length
                          ? dVehicles
                              .map(
                                (v, idx) => `
                              <span class="jp-rep-chip">
                                ${ico("car")}
                                <strong>${esc(v.plate)}</strong>
                                ${v.model ? `<small>${esc(v.model)}</small>` : ""}
                                <button type="button" class="jp-br-chip-x" data-jp-rep-new-del-veh="${idx}">×</button>
                              </span>
                            `,
                              )
                              .join("")
                          : `<span class="jp-rep-empty-inline">Sin vehículos</span>`
                      }
                    </div>
                    <div class="jp-lic-search-row">
                      <input type="text" class="jp-input" id="jp-rep-new-veh-plate" placeholder="Matrícula" maxlength="16" style="width:110px;flex:none;" />
                      <input type="text" class="jp-input" id="jp-rep-new-veh-model" placeholder="Modelo / Color" maxlength="48" />
                      <button type="button" class="jp-btn is-sm" id="jp-rep-new-veh-add">${ico("plus")}</button>
                    </div>
                  </div>

                  <div class="jp-rep-create-section">
                    <div class="jp-eyebrow">TESTIGOS / VÍCTIMAS (${dWitnesses.length})</div>
                    <div class="jp-rep-chips">
                      ${
                        dWitnesses.length
                          ? dWitnesses
                              .map(
                                (w, idx) => `
                              <span class="jp-rep-chip">
                                ${ico("user")}
                                <strong>${esc(w.name)}</strong>
                                <small>${esc(w.role || "Testigo")}${w.phone ? ` · ${esc(w.phone)}` : ""}</small>
                                <button type="button" class="jp-br-chip-x" data-jp-rep-new-del-wit="${idx}">×</button>
                              </span>
                            `,
                              )
                              .join("")
                          : `<span class="jp-rep-empty-inline">Sin testigos</span>`
                      }
                    </div>
                    <div class="jp-lic-search-row">
                      <input type="text" class="jp-input" id="jp-rep-new-wit-name" placeholder="Nombre" />
                      <input type="text" class="jp-input" id="jp-rep-new-wit-phone" placeholder="Teléfono" style="width:95px;flex:none;" />
                      <div style="width:105px;flex:none;">
                        ${renderCustomSelect({ key: "repNewWitRole", value: rm.witRole || "Testigo", options: ["Testigo", "Víctima", "Denunciante"], small: true })}
                      </div>
                      <button type="button" class="jp-btn is-sm" id="jp-rep-new-wit-add">${ico("plus")}</button>
                    </div>
                  </div>
                </div>
              </div>
            `;
          } else if (tab === "charges") {
            const allArts = Array.isArray(window.DP_PENAL_CODE?.articles) ? window.DP_PENAL_CODE.articles : [];
            const cq = (rm.chgQuery || "").trim().toLowerCase();
            const arts = allArts
              .filter((a) => !cq || String(a.title).toLowerCase().includes(cq) || String(a.article).toLowerCase().includes(cq))
              .slice(0, 30);
            const susNames = dSuspects.length ? dSuspects.map((s) => s.name) : ["Sujeto principal"];
            const draftFine = dCharges.reduce((acc, c) => acc + (Number(c.fine) || 0), 0);
            const draftMonths = dCharges.reduce((acc, c) => acc + (Number(c.months) || 0), 0);
            tabBodyHtml = `
              <div class="jp-rep-create-charges-cols">
                <div class="jp-rep-create-section">
                  <div class="jp-eyebrow">CÓDIGO PENAL · CLIC PARA AÑADIR CARGO</div>
                  <input type="text" class="jp-input" id="jp-rep-new-chg-q" value="${esc(rm.chgQuery || "")}" placeholder="Buscar artículo (ej: homicidio, 3.12, robo, arma)..." autocomplete="off" />
                  <div class="jp-rep-create-charges-list">
                    ${arts
                      .map(
                        (a) => `
                      <button type="button" class="jp-pc-item" data-jp-rep-new-pick-art="${esc(a.article)}">
                        <div class="jp-pc-item-left">
                          <strong>${esc(a.title)}</strong>
                          <span>Art. ${esc(a.article)}</span>
                        </div>
                        <div class="jp-pc-item-right">
                          <span class="jp-pc-fine">$${Number(a.fine || 0).toLocaleString("es-ES")}</span>
                          <span class="jp-pc-months ${a.months > 0 ? "is-jail" : ""}">${a.months || 0} MESES</span>
                        </div>
                      </button>
                    `,
                      )
                      .join("")}
                  </div>
                </div>

                <div class="jp-rep-create-section">
                  <div class="jp-field">
                    <label>SOSPECHOSO AL QUE SE IMPUTA</label>
                    ${renderCustomSelect({ key: "repNewChgSus", value: rm.chgSuspect || susNames[0], options: susNames, small: true })}
                  </div>
                  <div class="jp-eyebrow" style="margin-top:4px;">CARGOS AÑADIDOS (${dCharges.length}) · $${draftFine.toLocaleString("es-ES")} · ${draftMonths} MESES</div>
                  ${
                    dCharges.length
                      ? `<div class="jp-rep-ev-list" style="max-height:260px;overflow-y:auto;">
                          ${dCharges
                            .map(
                              (c, idx) => `
                            <div class="jp-rep-ev-row">
                              <span class="jp-lic-code">Art. ${esc(c.article)}</span>
                              <div class="jp-rep-ev-copy">
                                <strong>${esc(c.title)}</strong>
                                <span>${esc(c.suspect || "Sujeto principal")} · $${Number(c.fine || 0).toLocaleString("es-ES")} · ${Number(c.months || 0)} meses</span>
                              </div>
                              <button type="button" class="jp-ann-icon-btn is-del" data-jp-rep-new-del-chg="${idx}">${ico("trash")}</button>
                            </div>
                          `,
                            )
                            .join("")}
                        </div>`
                      : `<span class="jp-rep-empty-inline">Sin cargos añadidos todavía (opcional). Haz clic en cualquier artículo de la izquierda para imputarlo.</span>`
                  }
                </div>
              </div>
            `;
          } else if (tab === "evidences") {
            tabBodyHtml = `
              <div class="jp-rep-create-section">
                <div class="jp-eyebrow">REGISTRAR ARMA INCAUTADA / EVIDENCIA (OPCIONAL)</div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>CÓDIGO / PRECINTO</label>
                    <input type="text" class="jp-input" id="jp-rep-new-ev-code" value="${esc(rm.evCode || `EV-${Math.floor(1000 + Math.random() * 9000)}`)}" />
                  </div>
                  <div class="jp-field">
                    <label>CAJÓN / CUSTODIA</label>
                    <input type="text" class="jp-input" id="jp-rep-new-ev-locker" value="${esc(rm.evLocker || "")}" placeholder="Ej: Cajón B-14 / Armería" />
                  </div>
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>ARMA / OBJETO INTERVENIDO</label>
                    <input type="text" class="jp-input" id="jp-rep-new-ev-label" value="${esc(rm.evLabel || "")}" placeholder="Ej: Pistola 9mm serie borrada, 24x munición, bolsa..." />
                  </div>
                  <div class="jp-field">
                    <label>CANTIDAD</label>
                    <input type="number" class="jp-input" id="jp-rep-new-ev-qty" min="1" value="${esc(rm.evQty || 1)}" />
                  </div>
                </div>
                <div class="jp-field">
                  <label>FOTO DE EVIDENCIA (OPCIONAL)</label>
                  <div class="jp-row" style="flex-wrap:wrap;">
                    <input type="text" class="jp-input" id="jp-rep-new-ev-url" style="flex:1;" value="${esc(rm.evUrl || "")}" placeholder="Enlace o selecciona desde galería/cámara..." />
                    <button type="button" class="jp-btn is-sm" id="jp-rep-new-ev-gal">${ico("photo")}<span>Galería</span></button>
                    <button type="button" class="jp-btn is-sm" id="jp-rep-new-ev-cam">${ico("camera")}<span>Cámara</span></button>
                    <button type="button" class="jp-btn is-sm" id="jp-rep-new-ev-link">${ico("link-2")}<span>URL</span></button>
                    <button type="button" class="jp-btn is-sm is-primary" id="jp-rep-new-ev-add">${ico("plus")}<span>Añadir</span></button>
                  </div>
                </div>
              </div>

              <div class="jp-rep-create-section">
                <div class="jp-eyebrow">ARMAS Y EVIDENCIAS AÑADIDAS (${dEvidences.length})</div>
                ${
                  dEvidences.length
                    ? `<div class="jp-rep-ev-list">
                        ${dEvidences
                          .map(
                            (ev, idx) => `
                          <div class="jp-rep-ev-row">
                            ${ev.url ? `<img src="${esc(ev.url)}" class="jp-rep-ev-thumb" data-jp-br-zoom="${esc(ev.url)}" alt="Evidencia" />` : `<span class="jp-lic-code">${esc(ev.code || "EV")}</span>`}
                            <div class="jp-rep-ev-copy">
                              <strong>${esc(ev.label)} ${ev.qty > 1 ? `(x${ev.qty})` : ""}</strong>
                              <span>${esc(ev.code || "EV")}${ev.locker ? ` · Custodia: ${esc(ev.locker)}` : ""}</span>
                            </div>
                            <button type="button" class="jp-ann-icon-btn is-del" data-jp-rep-new-del-ev="${idx}">${ico("trash")}</button>
                          </div>
                        `,
                          )
                          .join("")}
                      </div>`
                    : `<span class="jp-rep-empty-inline">Sin armas ni evidencias añadidas todavía (opcional).</span>`
                }
              </div>

              <div class="jp-field">
                <label>NOTA / ANEXO INICIAL (OPCIONAL)</label>
                <input type="text" class="jp-input" id="jp-rep-new-note" value="${esc(rm.initialNote || "")}" placeholder="Observación adicional o referencia de intervención..." />
              </div>
            `;
          }

          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-rep-create-modal">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">NUEVO ATESTADO POLICIAL · TODOS LOS CAMPOS SON OPCIONALES</div>
                    <h3>Crear informe policial</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>

                <div class="jp-rep-create-tabs">
                  <button type="button" class="jp-rep-create-tab ${tab === "general" ? "is-active" : ""}" data-jp-rep-create-tab="general">
                    ${ico("file-text")}<span>General y Relato</span>${dTags.length ? `<span class="jp-rep-create-tab-badge">${dTags.length}</span>` : ""}
                  </button>
                  <button type="button" class="jp-rep-create-tab ${tab === "links" ? "is-active" : ""}" data-jp-rep-create-tab="links">
                    ${ico("users")}<span>Implicados y Vehículos</span>${dLinksCount ? `<span class="jp-rep-create-tab-badge">${dLinksCount}</span>` : ""}
                  </button>
                  <button type="button" class="jp-rep-create-tab ${tab === "charges" ? "is-active" : ""}" data-jp-rep-create-tab="charges">
                    ${ico("book")}<span>Cargos</span>${dCharges.length ? `<span class="jp-rep-create-tab-badge">${dCharges.length}</span>` : ""}
                  </button>
                  <button type="button" class="jp-rep-create-tab ${tab === "evidences" ? "is-active" : ""}" data-jp-rep-create-tab="evidences">
                    ${ico("folder")}<span>Evidencias y Armas</span>${dEvidences.length ? `<span class="jp-rep-create-tab-badge">${dEvidences.length}</span>` : ""}
                  </button>
                </div>

                <div class="jp-rep-create-body">
                  ${tabBodyHtml}
                </div>

                <div class="jp-rep-create-foot">
                  <span class="jp-rep-create-summary">
                    ${dTags.length} etiquetas · ${dOfficers.length} agentes · ${dSuspects.length} detenidos · ${dVehicles.length} vehículos · ${dCharges.length} cargos · ${dEvidences.length} evidencias
                  </span>
                  <div class="jp-row">
                    <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close-2">Cancelar</button>
                    <button type="button" class="jp-btn is-primary is-sm" id="jp-rep-create-save">${ico("check")}<span>Crear y abrir informe</span></button>
                  </div>
                </div>
              </div>
            </div>
          `;
        } else if (rm.kind === "tags" && selected) {
          const curTags = selected._meta.tags || [];
          const allModalTags = [...new Set([...REPORT_TAGS, ...curTags])];
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-card">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">CLASIFICACIÓN DOCUMENTAL</div>
                    <h3>Etiquetas del informe</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>
                <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.58);">
                  Sirven para clasificar el atestado y filtrarlo rápido desde el archivo documental.
                </p>
                <div class="jp-rep-tags-picker">
                  ${allModalTags.map((tg) => {
                    const on = curTags.includes(tg);
                    return `<button type="button" class="jp-btn is-sm ${on ? "is-primary" : ""}" data-jp-rep-toggle-tag="${esc(tg)}">${ico(on ? "check" : "plus")}<span>${esc(tg)}</span></button>`;
                  }).join("")}
                </div>
                <div class="jp-lic-search-row" style="padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);">
                  <input type="text" class="jp-input" id="jp-rep-custom-tag-inp" placeholder="Añadir etiqueta personalizada..." maxlength="32" />
                  <button type="button" class="jp-btn is-sm is-primary" id="jp-rep-custom-tag-add">${ico("plus")}<span>Añadir</span></button>
                </div>
              </div>
            </div>
          `;
        } else if (rm.kind === "suspect") {
          const list = Array.isArray(state.repSearchCitizens) ? state.repSearchCitizens : [];
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-wide">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">VINCULACIÓN DE PERSONA</div>
                    <h3>Añadir sospechoso / detenido</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>ESTADO DEL SUJETO</label>
                    ${renderCustomSelect({ key: "repSusState", value: rm.susState || "Detenido", options: SUSPECT_STATES, small: true })}
                  </div>
                  <div class="jp-field">
                    <label>BUSCAR EN REGISTRO (ONLINE / OFFLINE)</label>
                    <div class="jp-lic-search-row">
                      <input type="text" class="jp-input" id="jp-rep-sus-q" value="${esc(rm.query || "")}" placeholder="Nombre o CitizenID..." />
                      <button type="button" class="jp-btn is-sm is-primary" id="jp-rep-sus-go">Buscar</button>
                    </div>
                  </div>
                </div>
                <div class="jp-lic-grant-results">
                  ${
                    list.length
                      ? list
                          .map(
                            (c) => `
                          <button type="button" class="jp-lic-person" data-jp-rep-pick-sus="${esc(c.citizenid)}" data-jp-rep-pick-name="${esc(c.name)}">
                            <div class="jp-lic-avatar">${esc(initialsOf(c.name))}</div>
                            <div class="jp-lic-person-copy">
                              <strong>${esc(c.name)}</strong>
                              <span>${esc(c.citizenid)} · ${esc(c.jobLabel || "Ciudadano")}</span>
                            </div>
                            <span class="jp-lic-online-pill ${c.isOnline ? "is-on" : ""}">${c.isOnline ? "● Online" : "○ Offline"}</span>
                          </button>
                        `,
                          )
                          .join("")
                      : `<div class="jp-empty" style="padding:12px;">Sin resultados en SQL. También puedes añadir un sujeto manualmente abajo.</div>`
                  }
                </div>
                <div class="jp-form-grid-2" style="padding-top:8px;border-top:1px solid rgba(255,255,255,0.08);">
                  <input type="text" class="jp-input" id="jp-rep-sus-manual-name" placeholder="O nombre manual (ej: Sujeto sin identificar)" />
                  <button type="button" class="jp-btn is-sm" id="jp-rep-sus-manual-add">${ico("plus")}<span>Añadir manual</span></button>
                </div>
              </div>
            </div>
          `;
        } else if (rm.kind === "vehicle") {
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-card">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">VINCULACIÓN DE VEHÍCULO</div>
                    <h3>Añadir vehículo implicado</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>MATRÍCULA *</label>
                    <input type="text" class="jp-input" id="jp-rep-veh-plate" placeholder="Ej: WJA2BVS3" maxlength="16" />
                  </div>
                  <div class="jp-field">
                    <label>MODELO / COLOR</label>
                    <input type="text" class="jp-input" id="jp-rep-veh-model" placeholder="Ej: Sultan RS Negro" maxlength="48" />
                  </div>
                </div>
                <div class="jp-row" style="justify-content:flex-end;">
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close-2">Cancelar</button>
                  <button type="button" class="jp-btn is-primary is-sm" id="jp-rep-veh-save">Añadir vehículo</button>
                </div>
              </div>
            </div>
          `;
        } else if (rm.kind === "officer" || rm.kind === "tac") {
          const isTac = rm.kind === "tac";
          const oq = (rm.query || "").trim().toLowerCase();
          const staffList = (state.staff || []).filter((s) => {
            if (!oq) return true;
            return String(s.name || "").toLowerCase().includes(oq) || String(s.badgeId || "").toLowerCase().includes(oq);
          });
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-card">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">${isTac ? "MANDO DEL TAC" : "PERSONAL INTERVINIENTE"}</div>
                    <h3>${isTac ? "Asignar Mando del TAC" : "Añadir agente al informe"}</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>
                <div class="jp-lic-grant-results">
                  ${staffList
                    .map(
                      (ag) => `
                    <button type="button" class="jp-lic-person" data-jp-rep-pick-ag="${esc(ag.citizenid)}" data-jp-rep-pick-ag-name="${esc(ag.name)}" data-jp-rep-pick-mode="${isTac ? "tac" : "officer"}">
                      <div class="jp-lic-avatar">${esc(initialsOf(ag.name))}</div>
                      <div class="jp-lic-person-copy">
                        <strong>${esc(ag.name)}</strong>
                        <span>#${esc(ag.badgeId || ag.citizenid)} · ${esc(ag.gradeName || "Agente")}</span>
                      </div>
                    </button>
                  `,
                    )
                    .join("")}
                </div>
              </div>
            </div>
          `;
        } else if (rm.kind === "witness") {
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-card">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">TESTIGO / VÍCTIMA</div>
                    <h3>Añadir testigo o víctima</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>
                <div class="jp-field">
                  <label>NOMBRE *</label>
                  <input type="text" class="jp-input" id="jp-rep-wit-name" placeholder="Nombre completo" />
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>TELÉFONO / ID</label>
                    <input type="text" class="jp-input" id="jp-rep-wit-phone" placeholder="Ej: 555-8821" />
                  </div>
                  <div class="jp-field">
                    <label>ROL</label>
                    ${renderCustomSelect({ key: "repWitRole", value: rm.role || "Testigo", options: ["Testigo", "Víctima", "Denunciante"], small: true })}
                  </div>
                </div>
                <div class="jp-row" style="justify-content:flex-end;">
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close-2">Cancelar</button>
                  <button type="button" class="jp-btn is-primary is-sm" id="jp-rep-wit-save">Añadir</button>
                </div>
              </div>
            </div>
          `;
        } else if (rm.kind === "charge" && selected) {
          const allArts = Array.isArray(window.DP_PENAL_CODE?.articles) ? window.DP_PENAL_CODE.articles : [];
          const cq = (rm.query || "").trim().toLowerCase();
          const arts = allArts
            .filter((a) => !cq || String(a.title).toLowerCase().includes(cq) || String(a.article).toLowerCase().includes(cq))
            .slice(0, 30);
          const susNames = selected._meta.suspects.length
            ? selected._meta.suspects.map((s) => s.name)
            : ["Sujeto principal"];
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-wide">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">CÓDIGO PENAL · SAN ANDREAS</div>
                    <h3>Imputar cargo al informe</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>SOSPECHOSO</label>
                    ${renderCustomSelect({ key: "repChgSus", value: rm.suspect || susNames[0], options: susNames, small: true })}
                  </div>
                  <div class="jp-field">
                    <label>BUSCAR ARTÍCULO DEL CÓDIGO PENAL</label>
                    <input type="text" class="jp-input" id="jp-rep-chg-q" value="${esc(rm.query || "")}" placeholder="Ej: homicidio, 3.12, robo, droga..." autocomplete="off" />
                  </div>
                </div>
                <div class="jp-lic-grant-results">
                  ${arts
                    .map(
                      (a) => `
                    <button type="button" class="jp-pc-item" data-jp-rep-pick-art="${esc(a.article)}">
                      <div class="jp-pc-item-left">
                        <strong>${esc(a.title)}</strong>
                        <span>Art. ${esc(a.article)}</span>
                      </div>
                      <div class="jp-pc-item-right">
                        <span class="jp-pc-fine">$${Number(a.fine || 0).toLocaleString("es-ES")}</span>
                        <span class="jp-pc-months ${a.months > 0 ? "is-jail" : ""}">${a.months || 0} MESES</span>
                      </div>
                    </button>
                  `,
                    )
                    .join("")}
                </div>
              </div>
            </div>
          `;
        } else if (rm.kind === "evidence") {
          modalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-rep-modal-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-wide">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">CADENA DE CUSTODIA</div>
                    <h3>Registrar evidencia en el informe</h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close">Cerrar</button>
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>CÓDIGO / PRECINTO</label>
                    <input type="text" class="jp-input" id="jp-rep-ev-code" value="${esc(rm.code || `EV-${Math.floor(1000 + Math.random() * 9000)}`)}" />
                  </div>
                  <div class="jp-field">
                    <label>CAJÓN / CUSTODIA</label>
                    <input type="text" class="jp-input" id="jp-rep-ev-locker" value="${esc(rm.locker || "")}" placeholder="Ej: Cajón B-14 / Almacén" />
                  </div>
                </div>
                <div class="jp-form-grid-2">
                  <div class="jp-field">
                    <label>DESCRIPCIÓN DEL OBJETO *</label>
                    <input type="text" class="jp-input" id="jp-rep-ev-label" value="${esc(rm.label || "")}" placeholder="Ej: Pistola 9mm serie borrada / Casquillos" />
                  </div>
                  <div class="jp-field">
                    <label>CANTIDAD</label>
                    <input type="number" class="jp-input" id="jp-rep-ev-qty" min="1" value="${esc(rm.qty || 1)}" />
                  </div>
                </div>
                <div class="jp-field">
                  <label>FOTO DE EVIDENCIA (OPCIONAL)</label>
                  <div class="jp-row" style="flex-wrap:wrap;">
                    <input type="text" class="jp-input" id="jp-rep-ev-url" style="flex:1;" value="${esc(rm.url || "")}" placeholder="Enlace o selecciona desde galería/cámara..." />
                    <button type="button" class="jp-btn is-sm" id="jp-rep-ev-gal">${ico("photo")}<span>Galería</span></button>
                    <button type="button" class="jp-btn is-sm" id="jp-rep-ev-cam">${ico("camera")}<span>Cámara</span></button>
                    <button type="button" class="jp-btn is-sm" id="jp-rep-ev-link">${ico("link-2")}<span>URL</span></button>
                  </div>
                </div>
                <div class="jp-row" style="justify-content:flex-end;">
                  <button type="button" class="jp-btn is-sm" id="jp-rep-modal-close-2">Cancelar</button>
                  <button type="button" class="jp-btn is-primary is-sm" id="jp-rep-ev-save">Guardar evidencia</button>
                </div>
              </div>
            </div>
          `;
        }
      }

      // ---- PANEL DERECHO ----
      let rightHtml = "";
      if (!selected) {
        rightHtml = `
          <div class="jp-pc-empty-state">
            <div class="jp-pc-empty-icon">${ico("file-text")}</div>
            <strong>Selecciona un informe policial</strong>
            <span>Elige un informe del archivo documental de la izquierda o crea uno nuevo para redactar el atestado, vincular sospechosos, vehículos, agentes, cargos del Código Penal y evidencias.</span>
          </div>
        `;
      } else {
        const m = selected._meta;
        const canEdit = canEditReport(selected, state.account);
        const canDelete = canDeleteReport(selected, state.account);
        const totalFine = m.charges.reduce((acc, c) => acc + (Number(c.fine) || 0), 0);
        const totalMonths = m.charges.reduce((acc, c) => acc + (Number(c.months) || 0), 0);

        rightHtml = `
          <div class="jp-rep-head">
            <div>
              <div class="jp-pc-art-eyebrow">INFORME POLICIAL · ${esc(m.corp)}</div>
              <h3 class="jp-pc-art-title">${esc(selected.title)}</h3>
            </div>
            <div class="jp-rep-head-actions">
              ${
                canEdit
                  ? `
                <button type="button" class="jp-btn is-sm" id="jp-rep-open-tags">${ico("layers")}<span>Etiquetas</span></button>
                <div style="width:128px;">
                  ${renderCustomSelect({
                    key: "repStatus",
                    value: statusLabelOf(selected.status),
                    options: REPORT_STATUSES.map((s) => s.label),
                    small: true,
                  })}
                </div>
                <button type="button" class="jp-btn is-primary is-sm" id="jp-rep-save-body">${ico("check")}<span>Guardar</span></button>
                ${canDelete ? `<button type="button" class="jp-ann-icon-btn is-del" id="jp-rep-delete" title="Eliminar informe">${ico("trash")}</button>` : ""}
              `
                  : `<span class="jp-ann-tag" title="Solo el autor, los agentes implicados o el Jefe del cuerpo pueden editar este informe">${ico("lock")}<span>Solo lectura</span></span>`
              }
            </div>
          </div>

          <div class="jp-pc-meta-grid-4">
            <div class="jp-pc-meta-cell">
              <span>NÚMERO</span>
              <strong>${esc(m.reportNumber)}</strong>
            </div>
            <div class="jp-pc-meta-cell">
              <span>REDACTADO POR</span>
              <strong>${esc(selected.authorName || "Agente")}</strong>
            </div>
            <div class="jp-pc-meta-cell">
              <span>FECHA</span>
              <strong>${esc(formatRepDate(selected))}</strong>
            </div>
            <div class="jp-pc-meta-cell">
              <span>ESTADO</span>
              <strong>• ${esc(statusLabelOf(selected.status))}</strong>
            </div>
          </div>

          <div class="jp-rep-tags-row">
            <span class="jp-rep-mini-label">ETIQUETAS</span>
            ${
              m.tags.length
                ? m.tags
                    .map(
                      (t) =>
                        `<button type="button" class="jp-ann-tag" style="cursor:pointer;" data-jp-rep-filter-tag="${esc(t)}" title="Clic para filtrar el archivo por esta etiqueta">${esc(t)}</button>`,
                    )
                    .join("")
                : `<span style="font-size:10px;color:rgba(255,255,255,0.4);">Sin etiquetas asignadas</span>`
            }
          </div>

          <div class="jp-rep-block">
            <div class="jp-rep-block-head">
              <div>
                <div class="jp-pc-sec-label" style="margin:0;">${ico("edit")}<span>DATOS DEL INFORME</span></div>
                <small>Relato completo de la actuación${m.location ? ` · Zona: ${esc(m.location)}` : ""}</small>
              </div>
              <input type="text" class="jp-input" id="jp-rep-loc-inp" style="width:230px;" value="${esc(m.location || "")}" placeholder="Zona / Calle del incidente..." ${canEdit ? "" : "readonly"} />
            </div>
            <textarea class="jp-textarea jp-rep-body-textarea" id="jp-rep-body-inp" rows="7" placeholder="Relato completo de la actuación policial..." ${canEdit ? "" : "readonly"}>${esc(selected.body || "")}</textarea>
          </div>

          <div class="jp-rep-block">
            <div class="jp-rep-block-head">
              <div>
                <div class="jp-pc-sec-label" style="margin:0;">${ico("link-2")}<span>VINCULACIONES</span></div>
                <small>Personas, unidades y vehículos relacionados</small>
              </div>
            </div>
            <div class="jp-rep-links-grid">
              <div class="jp-rep-link-box">
                <div class="jp-rep-link-box-head">
                  <span>SOSPECHOSOS (${m.suspects.length})</span>
                  ${canEdit ? `<button type="button" class="jp-btn is-sm" id="jp-rep-add-sus">+ Añadir</button>` : ""}
                </div>
                <div class="jp-rep-chips">
                  ${
                    m.suspects.length
                      ? m.suspects
                          .map(
                            (s, idx) => `
                          <span class="jp-rep-chip">
                            ${ico("user")}
                            <strong>${esc(s.name)}</strong>
                            <small>${esc(s.cid || "")}${s.state ? ` · ${esc(s.state)}` : ""}</small>
                            ${canEdit ? `<button type="button" class="jp-br-chip-x" data-jp-rep-del-sus="${idx}">×</button>` : ""}
                          </span>
                        `,
                          )
                          .join("")
                      : `<span class="jp-rep-empty-inline">Sin sospechosos vinculados</span>`
                  }
                </div>
              </div>

              <div class="jp-rep-link-box">
                <div class="jp-rep-link-box-head">
                  <span>VEHÍCULOS (${m.vehicles.length})</span>
                  ${canEdit ? `<button type="button" class="jp-btn is-sm" id="jp-rep-add-veh">+ Añadir</button>` : ""}
                </div>
                <div class="jp-rep-chips">
                  ${
                    m.vehicles.length
                      ? m.vehicles
                          .map(
                            (v, idx) => `
                          <span class="jp-rep-chip">
                            ${ico("car")}
                            <strong>${esc(v.plate)}</strong>
                            ${v.model ? `<small>${esc(v.model)}</small>` : ""}
                            ${canEdit ? `<button type="button" class="jp-br-chip-x" data-jp-rep-del-veh="${idx}">×</button>` : ""}
                          </span>
                        `,
                          )
                          .join("")
                      : `<span class="jp-rep-empty-inline">Sin vehículos vinculados</span>`
                  }
                </div>
              </div>

              <div class="jp-rep-link-box">
                <div class="jp-rep-link-box-head">
                  <span>MANDO DEL TAC</span>
                  ${canEdit ? `<button type="button" class="jp-btn is-sm" id="jp-rep-set-tac">Cambiar</button>` : ""}
                </div>
                <div class="jp-rep-chips">
                  ${
                    m.tacCommander
                      ? `<span class="jp-rep-chip">${ico("shield")}<strong>${esc(m.tacCommander.name)}</strong><small>${esc(m.tacCommander.cid || "")}</small></span>`
                      : `<span class="jp-rep-empty-inline">Sin mando TAC asignado</span>`
                  }
                </div>
              </div>

              <div class="jp-rep-link-box">
                <div class="jp-rep-link-box-head">
                  <span>COMPAÑEROS / AGENTES IMPLICADOS (${m.officers.length})</span>
                  ${canEdit ? `<button type="button" class="jp-btn is-sm" id="jp-rep-add-ag">+ Añadir</button>` : ""}
                </div>
                <div class="jp-rep-chips">
                  ${
                    m.officers.length
                      ? m.officers
                          .map(
                            (o, idx) => `
                          <span class="jp-rep-chip">
                            ${ico("users")}
                            <strong>${esc(o.name)}</strong>
                            ${canEdit ? `<button type="button" class="jp-br-chip-x" data-jp-rep-del-ag="${idx}">×</button>` : ""}
                          </span>
                        `,
                          )
                          .join("")
                      : `<span class="jp-rep-empty-inline">Sin compañeros añadidos</span>`
                  }
                </div>
              </div>

              <div class="jp-rep-link-box" style="grid-column:1 / -1;">
                <div class="jp-rep-link-box-head">
                  <span>TESTIGOS Y VÍCTIMAS (${m.witnesses.length})</span>
                  ${canEdit ? `<button type="button" class="jp-btn is-sm" id="jp-rep-add-wit">+ Añadir</button>` : ""}
                </div>
                <div class="jp-rep-chips">
                  ${
                    m.witnesses.length
                      ? m.witnesses
                          .map(
                            (w, idx) => `
                          <span class="jp-rep-chip">
                            ${ico("user")}
                            <strong>${esc(w.name)}</strong>
                            <small>${esc(w.role || "Testigo")}${w.phone ? ` · ${esc(w.phone)}` : ""}</small>
                            ${canEdit ? `<button type="button" class="jp-br-chip-x" data-jp-rep-del-wit="${idx}">×</button>` : ""}
                          </span>
                        `,
                          )
                          .join("")
                      : `<span class="jp-rep-empty-inline">Sin testigos ni víctimas registrados</span>`
                  }
                </div>
              </div>
            </div>
          </div>

          <div class="jp-rep-block">
            <div class="jp-rep-block-head">
              <div>
                <div class="jp-pc-sec-label" style="margin:0;">${ico("book")}<span>CARGOS IMPUTADOS (${m.charges.length})</span></div>
                <small>Total acumulado: $${totalFine.toLocaleString("es-ES")} · ${totalMonths} meses</small>
              </div>
              ${canEdit ? `<button type="button" class="jp-btn is-sm" id="jp-rep-add-chg">${ico("plus")}<span>Añadir cargo</span></button>` : ""}
            </div>
            ${
              m.charges.length
                ? `<div class="jp-rep-ev-list">
                    ${m.charges
                      .map(
                        (c, idx) => `
                      <div class="jp-rep-ev-row">
                        <span class="jp-lic-code">Art. ${esc(c.article)}</span>
                        <div class="jp-rep-ev-copy">
                          <strong>${esc(c.title)}</strong>
                          <span>Sujeto: ${esc(c.suspect || "Principal")} · $${Number(c.fine || 0).toLocaleString("es-ES")} · ${Number(c.months || 0)} meses</span>
                        </div>
                        ${canEdit ? `<button type="button" class="jp-ann-icon-btn is-del" data-jp-rep-del-chg="${idx}">${ico("trash")}</button>` : ""}
                      </div>
                    `,
                      )
                      .join("")}
                  </div>`
                : `<div class="jp-rep-empty-inline">Sin cargos del Código Penal vinculados a este informe.</div>`
            }
          </div>

          <div class="jp-rep-block">
            <div class="jp-rep-block-head">
              <div>
                <div class="jp-pc-sec-label" style="margin:0;">${ico("folder")}<span>EVIDENCIAS (${m.evidences.length})</span></div>
                <small>Referencia de custodia y objetos intervenidos</small>
              </div>
              ${canEdit ? `<button type="button" class="jp-btn is-sm" id="jp-rep-add-ev">${ico("plus")}<span>Añadir evidencia</span></button>` : ""}
            </div>
            ${
              m.evidences.length
                ? `<div class="jp-rep-ev-list">
                    ${m.evidences
                      .map(
                        (ev, idx) => `
                      <div class="jp-rep-ev-row">
                        ${ev.url ? `<img src="${esc(ev.url)}" class="jp-rep-ev-thumb" data-jp-br-zoom="${esc(ev.url)}" alt="Evidencia" />` : `<span class="jp-lic-code">${esc(ev.code || "EV")}</span>`}
                        <div class="jp-rep-ev-copy">
                          <strong>${esc(ev.label)} ${ev.qty > 1 ? `(x${ev.qty})` : ""}</strong>
                          <span>${esc(ev.code || "EV")}${ev.locker ? ` · Custodia: ${esc(ev.locker)}` : ""}</span>
                        </div>
                        ${canEdit ? `<button type="button" class="jp-ann-icon-btn is-del" data-jp-rep-del-ev="${idx}">${ico("trash")}</button>` : ""}
                      </div>
                    `,
                      )
                      .join("")}
                  </div>`
                : `<div class="jp-rep-empty-inline">Sin evidencias registradas en cadena de custodia.</div>`
            }
          </div>

          <div class="jp-rep-block">
            <div class="jp-pc-sec-label" style="margin:0 0 6px;">${ico("clock")}<span>NOTAS DE SEGUIMIENTO / ANEXOS (${m.notes.length})</span></div>
            ${
              canEdit
                ? `<div class="jp-br-quick-note-bar">
                    <input type="text" class="jp-input" id="jp-rep-note-inp" value="${esc(state.repNoteDraft || "")}" placeholder="Añadir ampliación o nota de seguimiento fechada..." autocomplete="off" />
                    <button type="button" class="jp-btn is-sm" id="jp-rep-add-note">${ico("plus")}<span>Añadir</span></button>
                  </div>`
                : ""
            }
            ${
              m.notes.length
                ? `<div class="jp-br-notes-list" style="margin-top:6px;">
                    ${m.notes
                      .map(
                        (nt) => `
                      <div class="jp-br-note-row">
                        <span class="jp-br-note-time">${esc(nt.at || "")}</span>
                        <div class="jp-br-note-text">
                          <p>${esc(nt.text || "")}</p>
                          <small>${esc(nt.author || "Agente")}</small>
                        </div>
                      </div>
                    `,
                      )
                      .join("")}
                  </div>`
                : ""
            }
          </div>
        `;
      }

      const zoomHtml = state.brZoomImg
        ? `
        <div class="jp-cal-modal-backdrop" id="jp-br-zoom-backdrop">
          <div class="jp-br-zoom-card">
            <img src="${esc(state.brZoomImg)}" alt="Evidencia ampliada" />
            <button type="button" class="jp-btn is-sm" id="jp-br-zoom-close">Cerrar</button>
          </div>
        </div>
      `
        : "";

      return `
        <div class="jp-section-head">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="jp-head-icon">${ico("file-text")}</div>
            <div>
              <h2>Informes policiales</h2>
              <p>Archivo documental · Atestados, vinculaciones, cargos y cadena de custodia</p>
            </div>
          </div>
          <button type="button" class="jp-btn is-primary is-sm" id="jp-rep-open-create">
            ${ico("plus")}<span>Nuevo informe</span>
          </button>
        </div>

        <div class="jp-rep-layout">
          <div class="jp-rep-left">
            <div class="jp-rep-left-head">
              <div class="jp-eyebrow">BÚSQUEDA DE INFORMES</div>
              <strong style="font-size:12px;color:#fff;">Archivo documental</strong>
              <div class="jp-sm-search-wrap">
                ${ico("search")}
                <input type="text" class="jp-input" id="jp-rep-search-inp" value="${esc(state.repSearch || "")}" placeholder="Título, número, sospechoso..." autocomplete="off" />
              </div>
              ${renderCustomSelect({ key: "repTag", value: tagFilter, options: ["Todas las etiquetas", ...REPORT_TAGS], small: true })}
              <span class="jp-lic-section-label">${all.length} INFORMES REGISTRADOS</span>
            </div>

            <div class="jp-rep-left-list">
              ${
                pageItems.length
                  ? pageItems
                      .map((r) => {
                        const isSel = selected && Number(selected.id) === Number(r.id);
                        return `
                          <button type="button" class="jp-rep-card ${isSel ? "is-selected" : ""}" data-jp-rep-select="${r.id}">
                            <div class="jp-rep-card-top">
                              <strong>${esc(r.title)}</strong>
                              <span class="jp-rep-corp-pill">${esc(r._meta.corp)}</span>
                            </div>
                            <span class="jp-lic-code">${esc(r._meta.reportNumber)}</span>
                            <div class="jp-rep-card-meta">
                              <span>${ico("user")}<span>${esc(r.authorName || "Agente")}</span></span>
                              <span>${esc(formatRepDate(r))}</span>
                            </div>
                            ${
                              r._meta.tags.length
                                ? `<div class="jp-ann-tags">${r._meta.tags.slice(0, 3).map((t) => `<span class="jp-ann-tag">${esc(t)}</span>`).join("")}</div>`
                                : ""
                            }
                          </button>
                        `;
                      })
                      .join("")
                  : `<div class="jp-empty" style="padding:20px 10px;">No se encontraron informes.</div>`
              }
            </div>

            <div class="jp-rep-pager">
              <button type="button" class="jp-btn is-sm" id="jp-rep-prev" ${curPage <= 1 ? "disabled" : ""}>‹</button>
              <span><strong>${curPage}</strong> / ${totalPages} · ${all.length} en total</span>
              <button type="button" class="jp-btn is-sm" id="jp-rep-next" ${curPage >= totalPages ? "disabled" : ""}>›</button>
            </div>
          </div>

          <div class="jp-rep-right">
            ${rightHtml}
          </div>
        </div>
        ${modalHtml}
        ${zoomHtml}
      `;
    },
  };
})();
