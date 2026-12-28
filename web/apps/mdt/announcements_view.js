// ============================================================================
// TABLÓN DE ANUNCIOS DEPARTAMENTALES MDT (FIJADOS, 2 COLUMNAS + EDITOR RICO)
// ============================================================================
(function () {
  function getDeptTagsForAccount(acc) {
    const isSheriff =
      String(acc?.jobName || "").toLowerCase().includes("sheriff") ||
      String(acc?.jobName || "").toLowerCase().includes("bcso") ||
      String(acc?.dept?.shortName || "").toUpperCase().includes("BS");
    const corp = isSheriff ? "BCSD" : "LSPD";
    return [
      `${corp} · COMUNICADO`,
      `${corp} · CONVENIO`,
      `${corp} · NORMATIVA`,
      `${corp} · CONVOCATORIA`,
      `${corp} · OPERATIVO`,
      `${corp} · ALERTA`,
      `METRO · ALERTA`,
      `RTD · FORMACIÓN`,
      `DB · OPERATIVO`,
      `ASD · FORMACIÓN`,
      `IAA · CIRCULAR`,
      `JEFATURA · MENCIÓN`,
    ];
  }

  // Sanitizador seguro para el HTML del editor enriquecido
  function sanitizeRichHtml(raw) {
    const str = String(raw || "");
    if (!str) return "";
    // Si no contiene etiquetas HTML, convertir saltos de línea a párrafos
    if (!/<[a-z][\s\S]*>/i.test(str)) {
      return str
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => `<p>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`)
        .join("");
    }
    const tpl = document.createElement("template");
    tpl.innerHTML = str;
    const ALLOWED = new Set(["P", "BR", "STRONG", "B", "EM", "I", "U", "S", "STRIKE", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE", "DIV", "SPAN", "A"]);
    const walk = (node) => {
      const children = Array.from(node.childNodes);
      children.forEach((child) => {
        if (child.nodeType === 1) {
          if (!ALLOWED.has(child.tagName)) {
            child.replaceWith(document.createTextNode(child.textContent || ""));
            return;
          }
          Array.from(child.attributes).forEach((attr) => {
            if (child.tagName === "A" && attr.name === "href" && /^https?:\/\//i.test(attr.value)) return;
            child.removeAttribute(attr.name);
          });
          walk(child);
        }
      });
    };
    walk(tpl.content);
    return tpl.innerHTML;
  }

  function formatAnnDate(rec) {
    const ts = Number(rec.createdTs || 0);
    if (ts > 0) {
      const d = new Date(ts * 1000);
      const dd = String(d.getDate()).padStart(2, "0");
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const yy = d.getFullYear();
      const hh = String(d.getHours()).padStart(2, "0");
      const mi = String(d.getMinutes()).padStart(2, "0");
      return `${dd}/${mm}/${yy}, ${hh}:${mi}`;
    }
    return rec.createdAt || "Reciente";
  }

  function canManageAnnouncements(acc) {
    if (!acc) return false;
    if (acc.isBoss || Number(acc.gradeLevel || 0) >= 10) return true;
    const gn = String(acc.gradeName || "").toLowerCase();
    return /teniente|capit|comand|comis|jefe|sheriff/i.test(gn);
  }

  window.DPMdtAnnouncements = {
    getDeptTagsForAccount,
    canManageAnnouncements,
    sanitizeRichHtml,
    render({ state, esc, ico, renderCustomSelect }) {
      const deptTags = getDeptTagsForAccount(state.account);
      const isCommand = canManageAnnouncements(state.account);
      const myCid = String(state.account?.citizenid || "");
      const isSheriff =
        String(state.account?.jobName || "").toLowerCase().includes("sheriff") ||
        String(state.account?.jobName || "").toLowerCase().includes("bcso") ||
        String(state.account?.dept?.shortName || "").toUpperCase().includes("BS");
      const corpPrefix = isSheriff ? "BCSD" : "LSPD";
      const otherPrefix = isSheriff ? "LSPD" : "BCSD";

      const q = (state.annSearch || "").trim().toLowerCase();
      const all = (state.records || [])
        .filter((r) => r.category === "announcement")
        .map((r) => {
          const meta = r.meta && typeof r.meta === "object" ? r.meta : {};
          const pinned = Boolean(meta.pinned || r.status === "fijado");
          const layout = pinned ? "wide" : meta.layout === "wide" ? "wide" : "grid";
          const tags = Array.isArray(meta.tags) ? meta.tags : [];
          const deptTag = meta.deptTag || r.subtitle || `${corpPrefix} · COMUNICADO`;
          const readBy = Array.isArray(meta.readBy) ? meta.readBy : [];
          const myRead = readBy.some((x) => String(x?.citizenid || "") === myCid);
          return { ...r, _pinned: pinned, _layout: layout, _tags: tags, _deptTag: deptTag, _readBy: readBy, _myRead: myRead };
        })
        .filter((r) => {
          const dtUp = String(r._deptTag || "").toUpperCase();
          if (dtUp.startsWith(otherPrefix)) return false;
          if (!q) return true;
          return (
            String(r.title || "").toLowerCase().includes(q) ||
            String(r.body || "").toLowerCase().includes(q) ||
            String(r._deptTag || "").toLowerCase().includes(q) ||
            String(r.authorName || "").toLowerCase().includes(q) ||
            r._tags.some((t) => String(t).toLowerCase().includes(q))
          );
        })
        .sort((a, b) => {
          if (a._pinned !== b._pinned) return a._pinned ? -1 : 1;
          return Number(b.createdTs || b.id || 0) - Number(a.createdTs || a.id || 0);
        });

      const expandedMap = state.annExpanded || {};

      const renderCard = (a) => {
        const isWide = a._pinned || a._layout === "wide";
        const readers = a._readBy || [];
        return `
          <article class="jp-ann-card ${isWide ? "is-wide" : ""} ${a._pinned ? "is-pinned" : ""}">
            <div class="jp-ann-card-head">
              <div class="jp-ann-card-head-left">
                <div class="jp-ann-icon-box">${ico(a._pinned ? "star" : "bell")}</div>
                <div class="jp-ann-title-col">
                  <div class="jp-ann-eyebrow">
                    <span>${esc(a._deptTag)}</span>
                    ${a._pinned ? `<span class="jp-ann-pin-badge">FIJADO</span>` : ""}
                    ${a._myRead ? `<span class="jp-ann-seen-pill">LEÍDO</span>` : ""}
                  </div>
                  <h3 class="jp-ann-title">${esc(a.title)}</h3>
                </div>
              </div>
              <div class="jp-ann-card-actions">
                ${
                  isCommand
                    ? `
                  <button type="button" class="jp-ann-icon-btn ${a._pinned ? "is-pinned" : ""}" data-jp-ann-pin="${a.id}" title="${a._pinned ? "Desfijar anuncio" : "Fijar arriba del todo"}">
                    ${ico("star")}
                  </button>
                  <button type="button" class="jp-ann-icon-btn is-del" data-jp-ann-del="${a.id}" title="Eliminar anuncio">
                    ${ico("trash")}
                  </button>
                `
                    : ""
                }
              </div>
            </div>

            ${
              a._tags.length
                ? `<div class="jp-ann-tags">${a._tags.map((t) => `<span class="jp-ann-tag">${esc(t)}</span>`).join("")}</div>`
                : ""
            }

            <div class="jp-ann-body is-expanded">
              ${sanitizeRichHtml(a.body)}
            </div>

            ${
              isCommand
                ? `
              <div class="jp-ann-read-panel">
                <div class="jp-ann-read-panel-head">
                  <span class="jp-ann-read-panel-title">Leído por (${readers.length})</span>
                </div>
                ${
                  readers.length
                    ? `<div class="jp-ann-readers-badges">
                        ${readers
                          .map(
                            (rd) => `
                          <span class="jp-ann-reader-badge" title="Leído el ${esc(rd.readAt || "")}">
                            ${ico("check")}
                            <strong>${esc(rd.name || rd.citizenid)}</strong>
                            <span>${esc(rd.gradeName || "Agente")}</span>
                          </span>
                        `,
                          )
                          .join("")}
                      </div>`
                    : `<div class="jp-ann-readers-empty">Ningún agente lo ha marcado como leído todavía.</div>`
                }
              </div>
            `
                : ""
            }

            <div class="jp-ann-foot">
              <div class="jp-ann-foot-meta">
                <span>${ico("user")}<span>${esc(a.authorName || "Mando")}</span></span>
                <span>${ico("clock")}<span>${esc(formatAnnDate(a))}</span></span>
              </div>
              <button type="button" class="jp-btn is-sm ${a._myRead ? "" : "is-primary"}" data-jp-ann-toggle-read="${a.id}">
                ${ico(a._myRead ? "x" : "check")}<span>${a._myRead ? "Quitar leído" : "Marcar como leído"}</span>
              </button>
            </div>
          </article>
        `;
      };

      // ---- MODAL NUEVO ANUNCIO (ESTILO FOTO 2) ----
      let modalHtml = "";
      if (state.annCreateModal) {
        const cm = state.annCreateModal;
        modalHtml = `
          <div class="jp-cal-modal-backdrop" id="jp-ann-modal-backdrop">
            <div class="jp-cal-submodal-card jp-ann-modal-card">
              <div class="jp-ann-modal-head">
                <div class="jp-ann-modal-head-left">
                  <div class="jp-ann-icon-box">${ico("edit")}</div>
                  <div>
                    <div class="jp-eyebrow">COMUNICACIÓN INTERNA</div>
                    <h3>Nuevo anuncio</h3>
                    <p>La publicación será visible para todas las unidades con acceso al MDT.</p>
                  </div>
                </div>
                <button type="button" class="jp-btn is-sm" id="jp-ann-modal-close">Cerrar</button>
              </div>

              <div class="jp-field">
                <label>TÍTULO</label>
                <input type="text" class="jp-input" id="jp-ann-title-inp" value="${esc(cm.title || "")}" placeholder="Título del anuncio" maxlength="160" />
              </div>

              <div class="jp-form-grid-2">
                <div class="jp-field">
                  <label>DEPARTAMENTO / TIPO</label>
                  ${renderCustomSelect({ key: "annDept", value: cm.deptTag || deptTags[0], options: deptTags, small: true })}
                </div>
                <div class="jp-field">
                  <label>TAMAÑO EN EL TABLÓN</label>
                  ${renderCustomSelect({
                    key: "annLayout",
                    value: cm.layout === "wide" ? "Destacado (Ancho completo)" : "Normal (2 columnas)",
                    options: ["Normal (2 columnas)", "Destacado (Ancho completo)"],
                    small: true,
                  })}
                </div>
              </div>

              <div class="jp-field">
                <div class="jp-ann-editor-label-row">
                  <label>CONTENIDO</label>
                  <button type="button" class="jp-btn is-sm ${cm.pinned ? "is-primary" : ""}" id="jp-ann-pin-toggle">
                    ${ico("star")}<span>${cm.pinned ? "Fijado arriba (activo)" : "Fijar arriba del todo"}</span>
                  </button>
                </div>
                <div class="jp-ann-editor-box">
                  <div class="jp-ann-toolbar">
                    <button type="button" data-jp-ann-fmt="bold" title="Negrita"><strong>B</strong></button>
                    <button type="button" data-jp-ann-fmt="italic" title="Cursiva"><strong>I</strong></button>
                    <button type="button" data-jp-ann-fmt="underline" title="Subrayado"><strong>U</strong></button>
                    <button type="button" data-jp-ann-fmt="strikeThrough" title="Tachado"><strong>S</strong></button>
                    <button type="button" data-jp-ann-fmt="formatBlock:H2" title="Título H2"><strong>H2</strong></button>
                    <button type="button" data-jp-ann-fmt="formatBlock:H3" title="Subtítulo H3"><strong>H3</strong></button>
                    <button type="button" data-jp-ann-fmt="insertUnorderedList" title="Lista con viñetas">${ico("list-bullets")}</button>
                    <button type="button" data-jp-ann-fmt="insertOrderedList" title="Lista numerada">${ico("list-numbers")}</button>
                    <button type="button" data-jp-ann-fmt="formatBlock:BLOCKQUOTE" title="Cita">${ico("blockquote")}</button>
                    <button type="button" data-jp-ann-fmt="createLink" title="Insertar enlace">${ico("link-2")}</button>
                    <button type="button" data-jp-ann-fmt="removeFormat" title="Limpiar formato">${ico("eraser")}</button>
                  </div>
                  <div class="jp-ann-editor" id="jp-ann-editor" contenteditable="true" data-placeholder="Redacta el comunicado interno para el cuerpo...">${cm.bodyHtml || ""}</div>
                </div>
              </div>

              <div class="jp-field">
                <label>ETIQUETAS (SEPARADAS POR COMA)</label>
                <input type="text" class="jp-input" id="jp-ann-tags-inp" value="${esc(cm.tagsText || "")}" placeholder="Ej: radio, formación, avisos" />
              </div>

              <button type="button" class="jp-btn is-primary jp-ann-publish-btn" id="jp-ann-publish-btn">
                ${ico("send")}<span>Publicar</span>
              </button>
            </div>
          </div>
        `;
      }

      return `
        <div class="jp-section-head">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="jp-head-icon">${ico("bell")}</div>
            <div>
              <h2>Anuncios</h2>
              <p>Tablón departamental · ${all.length} comunicados activos</p>
            </div>
          </div>
          <div class="jp-lic-mode-tabs">
            <div class="jp-sm-search-wrap" style="width:220px;">
              ${ico("search")}
              <input type="text" class="jp-input" id="jp-ann-search-inp" value="${esc(state.annSearch || "")}" placeholder="Buscar comunicado..." autocomplete="off" />
            </div>
            ${
              isCommand
                ? `<button type="button" class="jp-btn is-primary is-sm" id="jp-ann-open-create">${ico("plus")}<span>Nuevo anuncio</span></button>`
                : ""
            }
          </div>
        </div>

        <div class="jp-ann-grid">
          ${all.length ? all.map(renderCard).join("") : `<div class="jp-empty" style="grid-column:1 / -1;">No hay comunicados que coincidan con la búsqueda.</div>`}
        </div>
        ${modalHtml}
      `;
    },
  };
})();
