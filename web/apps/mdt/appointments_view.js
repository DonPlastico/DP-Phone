// ============================================================================
// CITAS LSPD / BSDP · ATENCIÓN CIUDADANA Y CITACIONES INTERNAS DE MANDOS
// Tabla estilo departamental monocromático iFruit OS + modales de lectura y alta
// ============================================================================
(function () {
  const CITIZEN_DEPTS = [
    "Administrativo",
    "Tráfico",
    "Academia",
    "Licencias",
    "Denuncias",
    "Asuntos Internos",
  ];

  const INTERNAL_DEPTS = [
    "Ascenso · Jefatura",
    "Asesoría · Mandos",
    "Evaluación · Jefatura",
    "Expediente · IAA",
    "Despido · Jefatura",
    "Academia · RTD",
  ];

  const CITIZEN_MODALITIES = ["Presencial", "Telefónica"];
  const INTERNAL_MODALITIES = [
    "Presencial · Despacho Jefatura",
    "Presencial · Sala Reuniones",
    "Presencial · Despacho IAA",
    "Presencial · Sala Interrogatorios",
    "Telefónica / Radio",
  ];

  function truncate(str, max) {
    const s = String(str || "").trim();
    if (s.length <= max) return s;
    return s.slice(0, max - 1).trimEnd() + "…";
  }

  window.DPMdtAppointments = {
    citizenDepts: CITIZEN_DEPTS,
    internalDepts: INTERNAL_DEPTS,
    citizenModalities: CITIZEN_MODALITIES,
    internalModalities: INTERNAL_MODALITIES,

    render({ state, esc, ico, renderCustomSelect }) {
      const corp = state.account?.dept?.shortName || "LSPD";
      const tab = state.appTab === "internal" ? "internal" : "citizen";
      const q = (state.appSearch || "").trim().toLowerCase();
      const statusFilter = state.appStatusFilter || "all";

      const allRaw = (state.records || [])
        .filter((r) => r.category === "appointment")
        .map((r) => {
          const meta = r.meta && typeof r.meta === "object" ? r.meta : {};
          const scope = meta.scope === "internal" ? "internal" : "citizen";
          return {
            ...r,
            _scope: scope,
            _name: r.targetName || r.title || "Ciudadano",
            _cid: r.targetCid || "—",
            _modality: meta.modality || "Presencial",
            _dept: meta.dept || r.subtitle || `Administrativo · ${corp}`,
            _phone: meta.phone || "Sin teléfono",
            _reg: meta.registeredStr || r.createdAt || "—",
            _cita: meta.appointmentStr || "",
            _handledBy: meta.handledBy || "",
          };
        });

      const citizenCount = allRaw.filter((a) => a._scope === "citizen").length;
      const internalCount = allRaw.filter((a) => a._scope === "internal").length;

      const list = allRaw
        .filter((a) => a._scope === tab)
        .filter((a) => {
          if (statusFilter !== "all" && a.status !== statusFilter) return false;
          if (!q) return true;
          return (
            String(a._name).toLowerCase().includes(q) ||
            String(a._cid).toLowerCase().includes(q) ||
            String(a._phone).toLowerCase().includes(q) ||
            String(a._dept).toLowerCase().includes(q) ||
            String(a._modality).toLowerCase().includes(q) ||
            String(a.body || "").toLowerCase().includes(q)
          );
        })
        .sort((a, b) => {
          const rank = (st) => (st === "pendiente" ? 0 : st === "atendida" ? 1 : 2);
          if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
          return Number(b.createdTs || b.id || 0) - Number(a.createdTs || a.id || 0);
        });

      // ---- MODAL LEER MOTIVO COMPLETO ----
      let detailModalHtml = "";
      if (state.appReadId) {
        const cur = allRaw.find((a) => Number(a.id) === Number(state.appReadId));
        if (cur) {
          const stLabel =
            cur.status === "pendiente"
              ? "PENDIENTE"
              : cur.status === "atendida"
                ? "ATENDIDA"
                : "CANCELADA";
          detailModalHtml = `
            <div class="jp-cal-modal-backdrop" id="jp-app-read-backdrop">
              <div class="jp-cal-submodal-card jp-lic-modal-wide">
                <div class="jp-cal-modal-head">
                  <div>
                    <div class="jp-eyebrow">${esc(cur._modality)} · ${esc(cur._dept)}</div>
                    <h3>${esc(cur._name)} <span class="jp-lic-code" style="margin-left:6px;">${esc(cur._cid)}</span></h3>
                  </div>
                  <button type="button" class="jp-btn is-sm" id="jp-app-read-close">Cerrar</button>
                </div>

                <div class="jp-pc-meta-grid-4">
                  <div class="jp-pc-meta-cell">
                    <span>Contacto</span>
                    <strong>${esc(cur._phone)}</strong>
                  </div>
                  <div class="jp-pc-meta-cell">
                    <span>Registro</span>
                    <strong>${esc(cur._reg)}</strong>
                  </div>
                  <div class="jp-pc-meta-cell">
                    <span>Fecha cita</span>
                    <strong>${esc(cur._cita || "Sin fijar")}</strong>
                  </div>
                  <div class="jp-pc-meta-cell">
                    <span>Estado</span>
                    <strong>${stLabel}</strong>
                  </div>
                </div>

                <div class="jp-field">
                  <label>MOTIVO COMPLETO DE LA SOLICITUD</label>
                  <div class="jp-br-readonly-body" style="white-space:pre-wrap;">${esc(cur.body || "")}</div>
                </div>

                ${
                  cur._handledBy
                    ? `<div style="font-size:10.5px;color:rgba(255,255,255,0.52);">Atendida por: <strong style="color:#fff;">${esc(cur._handledBy)}</strong></div>`
                    : ""
                }

                <div class="jp-row" style="justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:6px;border-top:1px solid rgba(255,255,255,0.08);">
                  <button type="button" class="jp-btn is-sm" data-jp-app-copy-phone="${esc(cur._phone)}">
                    ${ico("phone")}<span>Copiar teléfono (${esc(cur._phone)})</span>
                  </button>
                  <div style="display:flex;gap:6px;">
                    ${
                      cur.status !== "atendida"
                        ? `<button type="button" class="jp-btn is-primary is-sm" data-jp-app-set-status="atendida" data-jp-app-id="${cur.id}">${ico("check")}<span>Marcar atendida</span></button>`
                        : `<button type="button" class="jp-btn is-sm" data-jp-app-set-status="pendiente" data-jp-app-id="${cur.id}">Reabrir pendiente</button>`
                    }
                    ${
                      cur.status !== "cancelada"
                        ? `<button type="button" class="jp-btn is-sm" data-jp-app-set-status="cancelada" data-jp-app-id="${cur.id}">Cancelar cita</button>`
                        : ""
                    }
                  </div>
                </div>
              </div>
            </div>
          `;
        }
      }

      // ---- MODAL NUEVA CITA / CITACIÓN ----
      let createModalHtml = "";
      if (state.appCreateModal) {
        const cm = state.appCreateModal;
        const isInt = cm.scope === "internal";
        const deptOpts = isInt ? INTERNAL_DEPTS : CITIZEN_DEPTS.map((d) => `${d} · ${corp}`);
        const modOpts = isInt ? INTERNAL_MODALITIES : CITIZEN_MODALITIES;
        createModalHtml = `
          <div class="jp-cal-modal-backdrop" id="jp-app-create-backdrop">
            <div class="jp-cal-submodal-card jp-lic-modal-wide">
              <div class="jp-cal-modal-head">
                <div>
                  <div class="jp-eyebrow">${isInt ? "CITACIÓN INTERNA / ASESORÍA" : `NUEVA CITA · ${esc(corp)}`}</div>
                  <h3>${isInt ? "Registrar citación interna" : "Registrar solicitud de cita"}</h3>
                </div>
                <button type="button" class="jp-btn is-sm" id="jp-app-create-close">Cerrar</button>
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>${isInt ? "AGENTE / OFICIAL *" : "NOMBRE DEL CIUDADANO *"}</label>
                  <input type="text" class="jp-input" id="jp-app-new-name" value="${esc(cm.targetName || "")}" placeholder="${isInt ? "Ej: Emily Hunter" : "Ej: William Cooper"}" />
                </div>
                <div class="jp-field">
                  <label>${isInt ? "PLACA / CITIZEN ID" : "CITIZEN ID"}</label>
                  <input type="text" class="jp-input" id="jp-app-new-cid" value="${esc(cm.targetCid || "")}" placeholder="${isInt ? "Ej: LSPD-005" : "Ej: Q8473E88"}" />
                </div>
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>MODALIDAD / SALA</label>
                  ${renderCustomSelect({ key: "appNewMod", value: cm.modality || modOpts[0], options: modOpts, small: true })}
                </div>
                <div class="jp-field">
                  <label>DEPARTAMENTO / MOTIVO</label>
                  ${renderCustomSelect({ key: "appNewDept", value: cm.dept || deptOpts[0], options: deptOpts, small: true })}
                </div>
              </div>

              <div class="jp-form-grid-3" style="display:grid;grid-template-columns:1fr 1fr 110px;gap:8px;">
                <div class="jp-field">
                  <label>TELÉFONO DE CONTACTO</label>
                  <input type="text" class="jp-input" id="jp-app-new-phone" value="${esc(cm.phone || "")}" placeholder="Ej: 5209689909" />
                </div>
                <div class="jp-field">
                  <label>FECHA CITA (OPCIONAL)</label>
                  <input type="text" class="jp-input" id="jp-app-new-date" readonly data-dp-datepicker data-dp-title="Fecha de la cita" value="${esc(cm.dateIso || "")}" placeholder="Sin fecha fija" />
                </div>
                <div class="jp-field">
                  <label>HORA</label>
                  <input type="text" class="jp-input" id="jp-app-new-time" value="${esc(cm.timeStr || "")}" placeholder="20:00" maxlength="5" />
                </div>
              </div>

              <div class="jp-field">
                <label>MOTIVO COMPLETO *</label>
                <textarea class="jp-textarea" id="jp-app-new-body" rows="3" maxlength="2000" placeholder="${
                  isInt
                    ? "Indica si es citación para ascenso, evaluación, expediente IAA, despido o solicitud de asesoría..."
                    : "Describe el motivo de la cita (reclamación de multas, academia, licencias, convenio, denuncia...)"
                }">${esc(cm.body || "")}</textarea>
              </div>

              <div class="jp-row" style="justify-content:flex-end;gap:8px;">
                <button type="button" class="jp-btn is-sm" id="jp-app-create-close-2">Cancelar</button>
                <button type="button" class="jp-btn is-primary is-sm" id="jp-app-create-save">Guardar cita</button>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="jp-section-head">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="jp-head-icon">${ico("clock")}</div>
            <div>
              <h2>Citas ${esc(corp)}</h2>
              <p>${tab === "citizen" ? "Atención ciudadana · Solicitudes presenciales y telefónicas" : "Citaciones internas · Mandos, ascensos, asesorías y expedientes"}</p>
            </div>
          </div>
          <div class="jp-lic-mode-tabs">
            <button type="button" class="jp-btn is-sm ${tab === "citizen" ? "is-primary" : ""}" data-jp-app-tab="citizen">
              Atención Ciudadana (${citizenCount})
            </button>
            <button type="button" class="jp-btn is-sm ${tab === "internal" ? "is-primary" : ""}" data-jp-app-tab="internal">
              Internas / Mandos (${internalCount})
            </button>
            <button type="button" class="jp-btn is-primary is-sm" id="jp-app-open-create">
              ${ico("plus")}<span>${tab === "internal" ? "Nueva citación" : "Nueva cita"}</span>
            </button>
          </div>
        </div>

        <div class="jp-app-search-bar">
          <div class="jp-sm-search-wrap" style="flex:1;">
            ${ico("search")}
            <input type="text" class="jp-input" id="jp-app-search-inp" value="${esc(state.appSearch || "")}" placeholder="Nombre, ID, teléfono, departamento..." autocomplete="off" />
          </div>
          <div class="jp-app-filter-group">
            <button type="button" class="jp-btn is-sm ${statusFilter === "all" ? "is-primary" : ""}" data-jp-app-filter="all">Todas</button>
            <button type="button" class="jp-btn is-sm ${statusFilter === "pendiente" ? "is-primary" : ""}" data-jp-app-filter="pendiente">Pendientes</button>
            <button type="button" class="jp-btn is-sm ${statusFilter === "atendida" ? "is-primary" : ""}" data-jp-app-filter="atendida">Atendidas</button>
          </div>
        </div>

        <div class="jp-app-count-eyebrow">${list.length} ${list.length === 1 ? "SOLICITUD REGISTRADA" : "SOLICITUDES REGISTRADAS"}</div>

        <div class="jp-app-table-wrap">
          <div class="jp-app-table-head">
            <span>${tab === "internal" ? "OFICIAL / AGENTE" : "CIUDADANO"}</span>
            <span>SOLICITUD</span>
            <span>CONTACTO</span>
            <span>REGISTRO</span>
            <span>ESTADO</span>
            <span></span>
          </div>

          <div class="jp-app-table-body">
            ${
              list.length
                ? list
                    .map((a) => {
                      const isPend = a.status === "pendiente";
                      const isAtt = a.status === "atendida";
                      const stLabel = isPend ? "PENDIENTE" : isAtt ? "ATENDIDA" : "CANCELADA";
                      const nextSt = isPend ? "atendida" : "pendiente";
                      return `
                        <div class="jp-app-row">
                          <div class="jp-app-col-person">
                            <strong>${esc(a._name)}</strong>
                            <span>${esc(a._cid)}</span>
                          </div>

                          <div class="jp-app-col-req">
                            <strong>${esc(a._modality)}</strong>
                            <span class="jp-app-dept-line">${esc(a._dept)}</span>
                            <div class="jp-app-snippet-line">
                              <span>${esc(truncate(a.body, 58))}</span>
                              <button type="button" class="jp-app-read-more" data-jp-app-read="${a.id}">Leer motivo completo</button>
                            </div>
                          </div>

                          <div class="jp-app-col-phone">
                            <button type="button" class="jp-app-phone-pill" data-jp-app-copy-phone="${esc(a._phone)}" title="Copiar teléfono de contacto">
                              ${ico("phone")}
                              <span>${esc(a._phone)}</span>
                            </button>
                          </div>

                          <div class="jp-app-col-reg">
                            <strong>${esc(a._reg)}</strong>
                            ${a._cita ? `<span>Cita: ${esc(a._cita)}</span>` : ""}
                          </div>

                          <div class="jp-app-col-status">
                            <button type="button" class="jp-app-status-pill ${isPend ? "is-pending" : isAtt ? "is-done" : "is-cancel"}" data-jp-app-set-status="${nextSt}" data-jp-app-id="${a.id}" title="Clic para cambiar estado">
                              ${stLabel}
                            </button>
                          </div>

                          <div class="jp-app-col-act">
                            <button type="button" class="jp-ann-icon-btn is-del" data-jp-app-del="${a.id}" title="Eliminar solicitud">
                              ${ico("trash")}
                            </button>
                          </div>
                        </div>
                      `;
                    })
                    .join("")
                : `<div class="jp-empty" style="padding:28px 16px;">No hay solicitudes que coincidan con el filtro actual.</div>`
            }
          </div>
        </div>
        ${detailModalHtml}
        ${createModalHtml}
      `;
    },
  };
})();
