// ============================================================================
// BRIEFINGS DEPARTAMENTALES MDT
// Actas por día y hora, apuntes en vivo, pizarra de dibujo y galería/cámara/YouTube
// ============================================================================
(function () {
  const SHIFT_TYPES = [
    "Turno Mañana",
    "Turno Tarde",
    "Turno Noche",
    "Operativo Especial",
    "Academia / RTD",
    "Reunión de Mandos",
  ];

  const NOTE_TAGS = [
    "Consigna",
    "Zona caliente",
    "Asignación",
    "Aviso",
    "Decisión",
    "Formación",
  ];

  function canEditBriefing(acc) {
    if (!acc) return false;
    if (acc.isBoss || Number(acc.gradeLevel || 0) >= 10) return true;
    const gn = String(acc.gradeName || "").toLowerCase();
    if (/teniente|capit|comand|comis|jefe|sheriff/i.test(gn)) return true;
    const div = String(acc.division || "").toLowerCase();
    if (/rtd|academia|mando|jefatura/i.test(div)) return true;
    if (Array.isArray(acc.internalLicenses)) {
      if (acc.internalLicenses.some((l) => /instructor|rtd/i.test(String(l)))) return true;
    }
    return false;
  }

  function extractYouTubeId(url) {
    const s = String(url || "").trim();
    const m =
      s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,15})/i);
    return m ? m[1] : null;
  }

  function detectMediaKind(url) {
    const s = String(url || "").trim();
    if (extractYouTubeId(s)) return "youtube";
    if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(s) || s.startsWith("data:video/")) return "video";
    return "image";
  }

  function formatDayHeader(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "Sin fecha";
    const [y, m, d] = iso.split("-").map(Number);
    const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    const today = new Date();
    const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const prefix = iso === todayIso ? "HOY · " : "";
    return `${prefix}${String(d).padStart(2, "0")} ${months[(m || 1) - 1] || ""} ${y}`;
  }

  function sanitizeHtml(raw) {
    if (window.DPMdtAnnouncements?.sanitizeRichHtml) {
      return window.DPMdtAnnouncements.sanitizeRichHtml(raw);
    }
    return String(raw || "");
  }

  window.DPMdtBriefings = {
    shiftTypes: SHIFT_TYPES,
    noteTags: NOTE_TAGS,
    canEditBriefing,
    extractYouTubeId,
    detectMediaKind,

    render({ state, esc, ico, renderCustomSelect }) {
      const canEdit = canEditBriefing(state.account);
      const q = (state.brSearch || "").trim().toLowerCase();
      const filterStatus = state.brStatusFilter || "all";

      const all = (state.records || [])
        .filter((r) => r.category === "briefing")
        .map((r) => {
          const meta = r.meta && typeof r.meta === "object" ? r.meta : {};
          const dateIso = meta.dateIso || String(r.subtitle || "").slice(0, 10) || new Date().toISOString().slice(0, 10);
          const timeStr = meta.timeStr || String(r.subtitle || "").slice(11, 16) || "21:00";
          return {
            ...r,
            _meta: {
              dateIso,
              timeStr,
              shiftType: meta.shiftType || "Turno General",
              hostName: meta.hostName || r.authorName || "Mando",
              hostRank: meta.hostRank || "",
              notes: Array.isArray(meta.notes) ? meta.notes : [],
              units: Array.isArray(meta.units) ? meta.units : [],
              media: Array.isArray(meta.media) ? meta.media : [],
              boardBg: meta.boardBg || "grid",
              boardDataUrl: meta.boardDataUrl || "",
              lastEditedBy: meta.lastEditedBy || "",
              lastEditedAt: meta.lastEditedAt || "",
            },
          };
        })
        .filter((r) => {
          if (filterStatus !== "all" && r.status !== filterStatus) return false;
          if (!q) return true;
          return (
            String(r.title || "").toLowerCase().includes(q) ||
            String(r.body || "").toLowerCase().includes(q) ||
            String(r._meta.hostName || "").toLowerCase().includes(q) ||
            String(r._meta.dateIso || "").includes(q) ||
            String(r._meta.shiftType || "").toLowerCase().includes(q)
          );
        })
        .sort((a, b) => {
          const ka = `${a._meta.dateIso} ${a._meta.timeStr}`;
          const kb = `${b._meta.dateIso} ${b._meta.timeStr}`;
          return kb.localeCompare(ka);
        });

      const selected =
        all.find((b) => Number(b.id) === Number(state.brSelectedId)) ||
        (state.brSelectedId ? null : all[0] || null);

      const activeTab = state.brTab || "notes"; // "notes" | "board" | "media" | "summary"

      // Agrupar lista izquierda por fecha (soporta múltiples briefings el mismo día)
      const byDay = new Map();
      all.forEach((b) => {
        const d = b._meta.dateIso;
        if (!byDay.has(d)) byDay.set(d, []);
        byDay.get(d).push(b);
      });

      const leftListHtml = byDay.size
        ? Array.from(byDay.entries())
            .map(
              ([dayIso, items]) => `
            <div class="jp-br-day-group">
              <div class="jp-br-day-label">${esc(formatDayHeader(dayIso))}</div>
              ${items
                .map((b) => {
                  const isSel = selected && Number(selected.id) === Number(b.id);
                  const isLive = b.status === "en_curso";
                  return `
                    <button type="button" class="jp-br-list-item ${isSel ? "is-selected" : ""}" data-jp-br-select="${b.id}">
                      <div class="jp-br-item-top">
                        <span class="jp-br-time-chip">${ico("clock")}<span>${esc(b._meta.timeStr)}</span></span>
                        <span class="jp-br-status-chip ${isLive ? "is-live" : ""}">${isLive ? "● EN CURSO" : "FINALIZADO"}</span>
                      </div>
                      <strong class="jp-br-item-title">${esc(b.title)}</strong>
                      <div class="jp-br-item-meta">
                        <span>${esc(b._meta.hostName)}${b._meta.hostRank ? ` · ${esc(b._meta.hostRank)}` : ""}</span>
                        <span>${b._meta.notes.length} notas · ${b._meta.media.length} media</span>
                      </div>
                    </button>
                  `;
                })
                .join("")}
            </div>
          `,
            )
            .join("")
        : `<div class="jp-empty" style="padding:24px 12px;">No hay briefings registrados.</div>`;

      // ---- CONTENIDO DE LA DERECHA ----
      let rightHtml = "";
      if (!selected) {
        rightHtml = `
          <div class="jp-pc-empty-state">
            <div class="jp-pc-empty-icon">${ico("file-text")}</div>
            <strong>Selecciona un briefing</strong>
            <span>Elige un acta del listado izquierdo para consultar notas, pizarra táctica y archivos multimedia${canEdit ? ", o crea uno nuevo para tomar apuntes durante la charla" : ""}.</span>
          </div>
        `;
      } else {
        const m = selected._meta;
        const isLive = selected.status === "en_curso";
        const notes = m.notes || [];
        const units = m.units || [];
        const media = m.media || [];

        let tabBodyHtml = "";

        if (activeTab === "notes") {
          tabBodyHtml = `
            <div class="jp-br-section">
              <div class="jp-pc-sec-label">${ico("clock")}<span>Apuntes en vivo durante el briefing (${notes.length})</span></div>
              ${
                canEdit
                  ? `
                <div class="jp-br-quick-note-bar">
                  <div style="width:140px;flex-shrink:0;">
                    ${renderCustomSelect({ key: "brNoteTag", value: state.brNoteTag || NOTE_TAGS[0], options: NOTE_TAGS, small: true })}
                  </div>
                  <input type="text" class="jp-input" id="jp-br-quick-note-inp" value="${esc(state.brQuickNoteDraft || "")}" placeholder="Anota lo que se está hablando en el briefing y pulsa Añadir..." autocomplete="off" />
                  <button type="button" class="jp-btn is-primary is-sm" id="jp-br-add-note">${ico("plus")}<span>Apuntar</span></button>
                </div>
              `
                  : ""
              }
              <div class="jp-br-notes-list">
                ${
                  notes.length
                    ? notes
                        .map(
                          (nt, idx) => `
                        <div class="jp-br-note-row">
                          <span class="jp-br-note-time">${esc(nt.time || "—")}</span>
                          <span class="jp-br-note-tag">${esc(nt.tag || "Nota")}</span>
                          <div class="jp-br-note-text">
                            <p>${esc(nt.text || "")}</p>
                            ${nt.author ? `<small>Anotado por ${esc(nt.author)}</small>` : ""}
                          </div>
                          ${
                            canEdit
                              ? `<button type="button" class="jp-ann-icon-btn is-del" data-jp-br-del-note="${idx}" title="Eliminar apunte">${ico("trash")}</button>`
                              : ""
                          }
                        </div>
                      `,
                        )
                        .join("")
                    : `<div class="jp-empty" style="padding:14px;">Sin apuntes rápidos todavía.</div>`
                }
              </div>
            </div>

            <div class="jp-br-section">
              <div class="jp-pc-sec-label">${ico("file-text")}<span>Acta y orden del día</span></div>
              ${
                canEdit
                  ? `
                <div class="jp-ann-editor-box">
                  <div class="jp-ann-toolbar">
                    <button type="button" data-jp-br-fmt="bold" title="Negrita"><strong>B</strong></button>
                    <button type="button" data-jp-br-fmt="italic" title="Cursiva"><strong>I</strong></button>
                    <button type="button" data-jp-br-fmt="underline" title="Subrayado"><strong>U</strong></button>
                    <button type="button" data-jp-br-fmt="strikeThrough" title="Tachado"><strong>S</strong></button>
                    <button type="button" data-jp-br-fmt="formatBlock:H2" title="Título H2"><strong>H2</strong></button>
                    <button type="button" data-jp-br-fmt="formatBlock:H3" title="Subtítulo H3"><strong>H3</strong></button>
                    <button type="button" data-jp-br-fmt="insertUnorderedList" title="Lista viñetas">${ico("list-bullets")}</button>
                    <button type="button" data-jp-br-fmt="insertOrderedList" title="Lista numerada">${ico("list-numbers")}</button>
                    <button type="button" data-jp-br-fmt="formatBlock:BLOCKQUOTE" title="Cita">${ico("blockquote")}</button>
                    <button type="button" data-jp-br-fmt="removeFormat" title="Limpiar formato">${ico("eraser")}</button>
                  </div>
                  <div class="jp-ann-editor" id="jp-br-editor" contenteditable="true" data-placeholder="Desarrolla aquí el acta completa, directivas y conclusiones del briefing...">${sanitizeHtml(selected.body)}</div>
                </div>
                <div class="jp-row" style="justify-content:flex-end;margin-top:6px;">
                  <button type="button" class="jp-btn is-primary is-sm" id="jp-br-save-body">${ico("check")}<span>Guardar acta</span></button>
                </div>
              `
                  : `<div class="jp-br-readonly-body">${sanitizeHtml(selected.body) || "<p>Sin acta redactada.</p>"}</div>`
              }
            </div>

            <div class="jp-br-section">
              <div class="jp-pc-sec-label">${ico("users")}<span>Unidades y asistentes (${units.length})</span></div>
              ${
                canEdit
                  ? `
                <div class="jp-br-quick-note-bar">
                  <input type="text" class="jp-input" id="jp-br-unit-inp" value="${esc(state.brUnitDraft || "")}" placeholder="Ej: Adam-12 · Vance / Hunter" autocomplete="off" />
                  <button type="button" class="jp-btn is-sm" id="jp-br-add-unit">${ico("plus")}<span>Añadir unidad</span></button>
                </div>
              `
                  : ""
              }
              <div class="jp-br-units-chips">
                ${
                  units.length
                    ? units
                        .map(
                          (u, idx) => `
                        <span class="jp-ann-reader-badge">
                          <strong>${esc(u)}</strong>
                          ${canEdit ? `<button type="button" class="jp-br-chip-x" data-jp-br-del-unit="${idx}" title="Quitar">×</button>` : ""}
                        </span>
                      `,
                        )
                        .join("")
                    : `<span style="font-size:10.5px;color:rgba(255,255,255,0.45);">Sin unidades asignadas todavía.</span>`
                }
              </div>
            </div>
          `;
        } else if (activeTab === "board") {
          const curColor = state.brBrushColor || "#ffffff";
          const curSize = Number(state.brBrushSize || 3);
          const curBg = state.brBoardBg || m.boardBg || "grid";
          const colors = ["#ffffff", "#94a3b8", "#38bdf8", "#ef4444", "#facc15"];
          tabBodyHtml = `
            <div class="jp-br-section">
              <div class="jp-br-board-toolbar">
                <div class="jp-br-board-group">
                  ${
                    canEdit
                      ? `
                    ${colors
                      .map(
                        (c) =>
                          `<button type="button" class="jp-br-color-dot ${curColor === c ? "is-active" : ""}" style="background:${c};" data-jp-br-color="${c}" title="Color ${c}"></button>`,
                      )
                      .join("")}
                    <span class="jp-br-sep"></span>
                    <button type="button" class="jp-btn is-sm ${curSize === 2 ? "is-primary" : ""}" data-jp-br-size="2">Fino</button>
                    <button type="button" class="jp-btn is-sm ${curSize === 4 ? "is-primary" : ""}" data-jp-br-size="4">Medio</button>
                    <button type="button" class="jp-btn is-sm ${curSize === 8 ? "is-primary" : ""}" data-jp-br-size="8">Grueso</button>
                    <span class="jp-br-sep"></span>
                    <button type="button" class="jp-btn is-sm ${curBg === "dark" ? "is-primary" : ""}" data-jp-br-bg="dark">Oscuro</button>
                    <button type="button" class="jp-btn is-sm ${curBg === "grid" ? "is-primary" : ""}" data-jp-br-bg="grid">Cuadrícula</button>
                  `
                      : `<span style="font-size:10.5px;color:rgba(255,255,255,0.55);">Vista de pizarra táctica (solo lectura)</span>`
                  }
                </div>
                ${
                  canEdit
                    ? `
                  <div class="jp-br-board-group">
                    <button type="button" class="jp-btn is-sm" id="jp-br-board-clear">${ico("eraser")}<span>Limpiar</span></button>
                    <button type="button" class="jp-btn is-primary is-sm" id="jp-br-board-save">${ico("check")}<span>Guardar pizarra</span></button>
                  </div>
                `
                    : ""
                }
              </div>

              <div class="jp-br-canvas-wrap is-bg-${esc(curBg)}">
                ${
                  canEdit
                    ? `<canvas id="jp-br-canvas" width="760" height="360" data-br-id="${selected.id}" data-br-img="${esc(m.boardDataUrl || "")}"></canvas>`
                    : m.boardDataUrl
                      ? `<img src="${esc(m.boardDataUrl)}" class="jp-br-board-readonly-img" alt="Pizarra del briefing" />`
                      : `<div class="jp-empty" style="padding:50px 16px;">No se ha guardado ningún dibujo en la pizarra para este briefing.</div>`
                }
              </div>
            </div>
          `;
        } else if (activeTab === "media") {
          tabBodyHtml = `
            <div class="jp-br-section">
              ${
                canEdit
                  ? `
                <div class="jp-br-media-add-bar">
                  <input type="text" class="jp-input" id="jp-br-media-caption" value="${esc(state.brMediaCaption || "")}" placeholder="Título o pie de foto/vídeo (opcional)..." autocomplete="off" />
                  <div class="jp-br-media-add-btns">
                    <button type="button" class="jp-btn is-sm" id="jp-br-pick-gal">${ico("photo")}<span>Mi Galería</span></button>
                    <button type="button" class="jp-btn is-sm" id="jp-br-pick-cam">${ico("camera")}<span>Cámara</span></button>
                    <button type="button" class="jp-btn is-primary is-sm" id="jp-br-pick-url">${ico("link-2")}<span>URL / YouTube</span></button>
                  </div>
                </div>
              `
                  : ""
              }

              <div class="jp-br-media-grid">
                ${
                  media.length
                    ? media
                        .map((md, idx) => {
                          const kind = md.kind || detectMediaKind(md.url);
                          const ytId = kind === "youtube" ? extractYouTubeId(md.url) : null;
                          let preview = "";
                          if (ytId) {
                            preview = `<iframe class="jp-br-media-frame" src="https://www.youtube.com/embed/${esc(ytId)}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
                          } else if (kind === "video") {
                            preview = `<video class="jp-br-media-video" src="${esc(md.url)}" controls playsinline></video>`;
                          } else {
                            preview = `<img class="jp-br-media-img" src="${esc(md.url)}" alt="${esc(md.caption || "Adjunto")}" data-jp-br-zoom="${esc(md.url)}" />`;
                          }
                          return `
                            <div class="jp-br-media-card">
                              <div class="jp-br-media-stage">${preview}</div>
                              <div class="jp-br-media-foot">
                                <div>
                                  <strong>${esc(md.caption || (ytId ? "Vídeo de YouTube" : kind === "video" ? "Vídeo adjunto" : "Imagen adjunta"))}</strong>
                                  <span>${esc(md.addedBy || "")}${md.addedAt ? ` · ${esc(md.addedAt)}` : ""}</span>
                                </div>
                                ${
                                  canEdit
                                    ? `<button type="button" class="jp-ann-icon-btn is-del" data-jp-br-del-media="${idx}" title="Eliminar adjunto">${ico("trash")}</button>`
                                    : ""
                                }
                              </div>
                            </div>
                          `;
                        })
                        .join("")
                    : `<div class="jp-empty" style="grid-column:1 / -1;padding:32px 16px;">No hay fotos, vídeos ni enlaces de YouTube adjuntos en este briefing.</div>`
                }
              </div>
            </div>
          `;
        } else {
          // Resumen consolidado completo
          tabBodyHtml = `
            <div class="jp-br-section">
              <div class="jp-pc-sec-label">${ico("file-text")}<span>Acta general</span></div>
              <div class="jp-br-readonly-body">${sanitizeHtml(selected.body) || "<p>Sin descripción general.</p>"}</div>
            </div>
            <div class="jp-br-section">
              <div class="jp-pc-sec-label">${ico("clock")}<span>Apuntes registrados (${notes.length})</span></div>
              ${
                notes.length
                  ? `<div class="jp-br-notes-list">${notes
                      .map(
                        (nt) => `
                      <div class="jp-br-note-row">
                        <span class="jp-br-note-time">${esc(nt.time || "—")}</span>
                        <span class="jp-br-note-tag">${esc(nt.tag || "Nota")}</span>
                        <div class="jp-br-note-text"><p>${esc(nt.text || "")}</p></div>
                      </div>
                    `,
                      )
                      .join("")}</div>`
                  : `<div class="jp-empty" style="padding:10px;">Sin apuntes.</div>`
              }
            </div>
            ${
              m.boardDataUrl
                ? `
              <div class="jp-br-section">
                <div class="jp-pc-sec-label">${ico("edit")}<span>Esquema de pizarra</span></div>
                <img src="${esc(m.boardDataUrl)}" class="jp-br-board-readonly-img" alt="Pizarra" />
              </div>
            `
                : ""
            }
            ${
              units.length
                ? `
              <div class="jp-br-section">
                <div class="jp-pc-sec-label">${ico("users")}<span>Unidades asistentes</span></div>
                <div class="jp-br-units-chips">${units.map((u) => `<span class="jp-ann-reader-badge"><strong>${esc(u)}</strong></span>`).join("")}</div>
              </div>
            `
                : ""
            }
          `;
        }

        rightHtml = `
          <div class="jp-br-detail-head">
            <div>
              <div class="jp-pc-art-eyebrow">${esc(formatDayHeader(m.dateIso))} · ${esc(m.timeStr)} · ${esc(m.shiftType)}</div>
              <h3 class="jp-pc-art-title">${esc(selected.title)}</h3>
              <div class="jp-br-host-line">
                <span>${ico("user")}<span>Encargado: <strong>${esc(m.hostName)}</strong>${m.hostRank ? ` · ${esc(m.hostRank)}` : ""}</span></span>
                ${m.lastEditedBy ? `<span>${ico("edit")}<span>Editado por ${esc(m.lastEditedBy)} (${esc(m.lastEditedAt || "")})</span></span>` : ""}
              </div>
            </div>
            <div class="jp-br-head-actions">
              <span class="jp-br-status-chip ${isLive ? "is-live" : ""}">${isLive ? "● EN CURSO" : "FINALIZADO"}</span>
              ${
                canEdit
                  ? `
                <button type="button" class="jp-btn is-sm" id="jp-br-toggle-status">${isLive ? "Finalizar" : "Reabrir"}</button>
                <button type="button" class="jp-ann-icon-btn is-del" id="jp-br-delete" title="Eliminar briefing">${ico("trash")}</button>
              `
                  : ""
              }
            </div>
          </div>

          <div class="jp-br-tabs">
            <button type="button" class="jp-br-tab ${activeTab === "notes" ? "is-active" : ""}" data-jp-br-tab="notes">${ico("file-text")}<span>Notas y Acta (${notes.length})</span></button>
            <button type="button" class="jp-br-tab ${activeTab === "board" ? "is-active" : ""}" data-jp-br-tab="board">${ico("edit")}<span>Pizarra / Dibujo</span></button>
            <button type="button" class="jp-br-tab ${activeTab === "media" ? "is-active" : ""}" data-jp-br-tab="media">${ico("photo")}<span>Fotos y Vídeos (${media.length})</span></button>
            <button type="button" class="jp-br-tab ${activeTab === "summary" ? "is-active" : ""}" data-jp-br-tab="summary">${ico("book")}<span>Resumen completo</span></button>
          </div>

          <div class="jp-br-tab-body">
            ${tabBodyHtml}
          </div>
        `;
      }

      // ---- MODAL NUEVO BRIEFING ----
      let createModalHtml = "";
      if (state.brCreateModal) {
        const cm = state.brCreateModal;
        createModalHtml = `
          <div class="jp-cal-modal-backdrop" id="jp-br-modal-backdrop">
            <div class="jp-cal-submodal-card jp-lic-modal-wide">
              <div class="jp-cal-modal-head">
                <div>
                  <div class="jp-eyebrow">NUEVA SESIÓN DE BRIEFING</div>
                  <h3>Crear acta de briefing</h3>
                </div>
                <button type="button" class="jp-btn is-sm" id="jp-br-modal-close">Cerrar</button>
              </div>

              <div class="jp-field">
                <label>TÍTULO DEL BRIEFING *</label>
                <input type="text" class="jp-input" id="jp-br-new-title" value="${esc(cm.title || "")}" placeholder="Ej: Briefing Turno Noche · Operativo Norte" maxlength="160" />
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>FECHA</label>
                  <input type="text" class="jp-input" id="jp-br-new-date" readonly data-dp-datepicker data-dp-title="Fecha del briefing" value="${esc(cm.dateIso || "")}" />
                </div>
                <div class="jp-field">
                  <label>HORA (HH:MM)</label>
                  <input type="text" class="jp-input" id="jp-br-new-time" value="${esc(cm.timeStr || "")}" placeholder="21:00" maxlength="5" />
                </div>
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>TURNO / TIPO</label>
                  ${renderCustomSelect({ key: "brNewShift", value: cm.shiftType || SHIFT_TYPES[2], options: SHIFT_TYPES, small: true })}
                </div>
                <div class="jp-field">
                  <label>ESTADO INICIAL</label>
                  ${renderCustomSelect({
                    key: "brNewStatus",
                    value: cm.status === "finalizado" ? "Finalizado" : "En curso",
                    options: ["En curso", "Finalizado"],
                    small: true,
                  })}
                </div>
              </div>

              <div class="jp-row" style="justify-content:flex-end;gap:8px;margin-top:6px;">
                <button type="button" class="jp-btn is-sm" id="jp-br-modal-close-2">Cancelar</button>
                <button type="button" class="jp-btn is-primary is-sm" id="jp-br-create-confirm">Crear y abrir briefing</button>
              </div>
            </div>
          </div>
        `;
      }

      // ---- LIGHTBOX IMAGEN AMPLIADA ----
      const zoomHtml = state.brZoomImg
        ? `
        <div class="jp-cal-modal-backdrop" id="jp-br-zoom-backdrop">
          <div class="jp-br-zoom-card">
            <img src="${esc(state.brZoomImg)}" alt="Vista ampliada" />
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
              <h2>Briefings</h2>
              <p>Actas de turno por día y hora · Notas en vivo, pizarra táctica y multimedia</p>
            </div>
          </div>
          <div class="jp-lic-mode-tabs">
            ${
              canEdit
                ? `<button type="button" class="jp-btn is-primary is-sm" id="jp-br-open-create">${ico("plus")}<span>Nuevo briefing</span></button>`
                : `<span class="jp-br-readonly-pill">Modo lectura</span>`
            }
          </div>
        </div>

        <div class="jp-br-layout">
          <div class="jp-br-left">
            <div class="jp-br-left-head">
              <div class="jp-sm-search-wrap">
                ${ico("search")}
                <input type="text" class="jp-input" id="jp-br-search-inp" value="${esc(state.brSearch || "")}" placeholder="Buscar briefing, fecha o ponente..." autocomplete="off" />
              </div>
              <div class="jp-br-filter-pills">
                <button type="button" class="jp-btn is-sm ${filterStatus === "all" ? "is-primary" : ""}" data-jp-br-filter="all">Todos</button>
                <button type="button" class="jp-btn is-sm ${filterStatus === "en_curso" ? "is-primary" : ""}" data-jp-br-filter="en_curso">En curso</button>
                <button type="button" class="jp-btn is-sm ${filterStatus === "finalizado" ? "is-primary" : ""}" data-jp-br-filter="finalizado">Finalizados</button>
              </div>
            </div>
            <div class="jp-br-left-list">
              ${leftListHtml}
            </div>
          </div>

          <div class="jp-br-right">
            ${rightHtml}
          </div>
        </div>
        ${createModalHtml}
        ${zoomHtml}
      `;
    },
  };
})();
