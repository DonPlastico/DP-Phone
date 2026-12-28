(() => {
  const PROFILE_STORAGE_KEY = "dpPhone.profile.v1";
  const AVATAR_HISTORY_KEY = "dpPhone.avatarHistory";
  const overlay = document.createElement("div");
  overlay.id = "dp-profile-modal";
  overlay.className = "dp-profile-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <section class="dp-profile-modal-card" role="dialog" aria-modal="true" aria-labelledby="dp-profile-title">
      <header class="dp-profile-modal-header">
        <button type="button" class="dp-profile-back" data-profile-close>
          ${window.iconifySvg?.("chevron-left", "ui-icon") || ""}<span>Volver</span>
        </button>
        <h2 id="dp-profile-title">Perfil</h2>
        <button type="button" class="dp-profile-edit-top" data-profile-edit>Editar</button>
      </header>

      <div class="dp-profile-details">
        <div class="dp-profile-person">
          <div class="dp-profile-avatar" data-profile-avatar></div>
          <h3 data-profile-name></h3>
          <p data-profile-number></p>
        </div>
        <div class="dp-profile-shortcuts" data-profile-shortcuts>
          <button type="button" data-profile-action="message">
            ${window.iconifySvg?.("message-circle", "ui-icon") || ""}<span>Mensaje</span>
          </button>
          <button type="button" data-profile-action="call">
            ${window.iconifySvg?.("phone", "ui-icon") || ""}<span>Llamar</span>
          </button>
          <button type="button" data-profile-action="video">
            ${window.iconifySvg?.("camera", "ui-icon") || ""}<span>Vídeo</span>
          </button>
          <button type="button" data-profile-action="share">
            ${window.iconifySvg?.("share", "ui-icon") || ""}<span>Compartir</span>
          </button>
        </div>
        <div class="dp-profile-information">
          <div><span>Teléfono</span><strong data-profile-info="number"></strong></div>
          <div data-profile-email-row><span>Email</span><strong data-profile-info="email"></strong></div>
          <div data-profile-address-row><span>Dirección</span><strong data-profile-info="address"></strong></div>
        </div>
        <div class="dp-profile-options" data-profile-options>
          <button type="button" data-profile-action="share-location">
            <span class="ui-icon" data-profile-location-icon></span><span>Compartir mi ubicación</span>
          </button>
          <button type="button" data-profile-action="favorite">
            <span class="ui-icon" data-profile-favorite-icon></span><span data-profile-favorite-label></span>
          </button>
          <button type="button" data-profile-action="block">
            <span class="ui-icon" data-profile-block-icon></span><span data-profile-block-label></span>
          </button>
        </div>
      </div>

      <form class="dp-profile-editor" hidden>
        <div class="dp-profile-editor-avatar">
          <div class="dp-profile-avatar" data-profile-avatar-preview></div>
          <label class="dp-profile-avatar-url">
            <span>Foto de perfil (URL, Galería o Cámara)</span>
            <div class="dp-media-src-row">
              <input type="url" name="avatarUrl" maxlength="512" placeholder="https://..." autocomplete="off" />
              <button type="button" class="dp-media-src-btn" data-profile-pick-gallery title="Elegir de Mi Galería">
                ${window.iconifySvg?.("photo", "ui-icon") || ""}<span>Galería</span>
              </button>
              <button type="button" class="dp-media-src-btn" data-profile-pick-camera title="Hacer foto con Cámara">
                ${window.iconifySvg?.("camera", "ui-icon") || ""}<span>Cámara</span>
              </button>
            </div>
          </label>
        </div>
        <div class="dp-profile-avatar-history" aria-label="Avatares recientes"></div>
        <div class="dp-profile-fields">
          <label><span>Nombre</span><input name="firstName" maxlength="50" autocomplete="given-name" /></label>
          <label><span>Apellido</span><input name="lastName" maxlength="50" autocomplete="family-name" /></label>
          <label class="dp-profile-wide"><span>Teléfono</span><input name="number" type="tel" readonly /></label>
          <label class="dp-profile-wide"><span>Email</span><input name="email" type="email" maxlength="120" autocomplete="email" /></label>
          <label class="dp-profile-wide"><span>Dirección</span><input name="address" maxlength="255" autocomplete="street-address" /></label>
        </div>
        <div class="dp-profile-editor-error" role="alert" hidden></div>
        <footer class="dp-profile-editor-footer">
          <button type="button" class="dp-profile-delete" data-profile-delete hidden>Eliminar contacto</button>
          <span></span>
          <button type="button" class="dp-profile-cancel" data-profile-close>Cancelar</button>
          <button type="submit" class="dp-profile-save">Guardar</button>
        </footer>
      </form>
    </section>
  `;
  document.querySelector(".phone-screen")?.append(overlay);

  const state = {
    profile: null,
    selfProfile: null,
    isSelf: false,
    mode: "details",
    loading: null,
    busy: false,
  };

  const esc = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );

  function splitName(value) {
    const parts = String(value || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return {
      firstName: parts.shift() || "",
      lastName: parts.join(" "),
    };
  }

  function normalizeProfile(raw = {}) {
    const joined = String(raw.name || raw.displayName || "").trim();
    const split = splitName(joined);
    const firstName = String(raw.firstName ?? raw.first_name ?? split.firstName ?? "").trim();
    const lastName = String(raw.lastName ?? raw.last_name ?? split.lastName ?? "").trim();
    const name = [firstName, lastName].filter(Boolean).join(" ") || joined || "Mi perfil";
    return {
      id: raw.id ?? null,
      firstName,
      lastName,
      name,
      number: String(raw.number || raw.phoneNumber || "").trim(),
      avatarUrl: String(raw.avatarUrl || raw.avatar_url || "").trim(),
      email: String(raw.email || "").trim(),
      address: String(raw.address || raw.address_text || "").trim(),
      isSelf: raw.isSelf === true,
    };
  }

  function cacheProfile(profile) {
    try {
      const { firstName, lastName, name, avatarUrl, email, address } = profile;
      localStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify({ firstName, lastName, name, avatarUrl, email, address }),
      );
    } catch (error) {
      console.error("[DP-Phone] No se pudo guardar la copia local del perfil.", error);
    }
  }

  function emitProfileUpdate(profile) {
    window.dispatchEvent(
      new CustomEvent("dp-phone-profile-updated", {
        detail: { ...profile },
      }),
    );
  }

  async function loadProfile({ refresh = false } = {}) {
    if (!refresh && state.selfProfile) return state.selfProfile;
    if (state.loading) return state.loading;

    state.loading = (async () => {
      const result = await commsCall("getPhoneProfile", {});
      if (!result?.ok || !result.profile) {
        throw new Error(result?.message || "No se pudo cargar el perfil del personaje.");
      }
      state.selfProfile = normalizeProfile(result.profile);
      cacheProfile(state.selfProfile);
      state.selfProfile.number = String(
        result?.profile?.number || comms.number || window.PhoneData?.sim_number || "",
      ).trim();
      emitProfileUpdate(state.selfProfile);
      return state.selfProfile;
    })();

    try {
      return await state.loading;
    } finally {
      state.loading = null;
    }
  }

  function getCurrentProfile() {
    return state.selfProfile ? { ...state.selfProfile } : normalizeProfile();
  }

  function reportProfileLoadError(error) {
    console.error("[DP-Phone] No se pudo cargar el perfil compartido.", error);
    if (typeof showNotification === "function") {
      showNotification({
        appName: "Perfil",
        icon: "alert-triangle",
        title: "No se pudo cargar el perfil",
        message: error.message || "Comprueba la conexión e inténtalo de nuevo.",
      });
    }
  }

  function avatarMarkup(profile, large = false) {
    const initials = esc(
      (profile.name || "M")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => Array.from(part)[0] || "")
        .join("")
        .toUpperCase(),
    );
    const className = `dp-profile-avatar${large ? " is-large" : ""}`;
    if (profile.avatarUrl && !profile.avatarUrl.startsWith("icon:")) {
      return `<div class="${className}"><img src="${esc(profile.avatarUrl)}" alt="${esc(profile.name)}" onerror="this.remove()" /><span>${initials}</span></div>`;
    }
    return `<div class="${className}">${initials}</div>`;
  }

  function renderDetails() {
    const profile = state.profile;
    if (!profile) return;
    overlay.querySelector("#dp-profile-title").textContent = state.isSelf
      ? "Mi perfil"
      : "Detalles";
    overlay.querySelector("[data-profile-edit]").textContent = state.isSelf
      ? "Editar"
      : "Editar contacto";
    overlay.querySelector("[data-profile-avatar]").outerHTML = avatarMarkup(
      profile,
      true,
    ).replace(
      'class="dp-profile-avatar is-large"',
      'class="dp-profile-avatar is-large" data-profile-avatar',
    );
    overlay.querySelector("[data-profile-name]").textContent = profile.name || profile.number;
    overlay.querySelector("[data-profile-number]").textContent =
      profile.number || "Sin SIM activa";
    overlay.querySelector('[data-profile-info="number"]').textContent =
      profile.number || "Sin número";
    overlay.querySelector('[data-profile-info="email"]').textContent =
      profile.email || "No añadido";
    overlay.querySelector('[data-profile-info="address"]').textContent =
      profile.address || "No añadida";
    overlay.querySelector("[data-profile-email-row]").hidden = !profile.email;
    overlay.querySelector("[data-profile-address-row]").hidden = !profile.address;
    const shortcuts = overlay.querySelector("[data-profile-shortcuts]");
    shortcuts.hidden = !profile.number;
    shortcuts.querySelectorAll("[data-profile-action]").forEach((btn) => {
      const act = btn.dataset.profileAction;
      btn.hidden = state.isSelf && act !== "share";
    });
    overlay.querySelector("[data-profile-options]").hidden = state.isSelf || !profile.number;

    const favorite = window.DP_HUB_BRIDGE?.isProfileFavorite?.(profile.number) === true;
    const blocked = window.DP_HUB_BRIDGE?.isProfileBlocked?.(profile.number) === true;
    overlay.querySelector("[data-profile-location-icon]").innerHTML = window.iconifySvg(
      "map-pin",
      "ui-icon",
    );
    overlay.querySelector("[data-profile-favorite-icon]").innerHTML = window.iconifySvg(
      "star",
      "ui-icon",
    );
    overlay.querySelector("[data-profile-block-icon]").innerHTML = window.iconifySvg(
      "ban",
      "ui-icon",
    );
    overlay.querySelector("[data-profile-favorite-label]").textContent = favorite
      ? "Quitar de favoritos"
      : "Agregar a favoritos";
    overlay.querySelector("[data-profile-block-label]").textContent = blocked
      ? "Desbloquear"
      : "Bloquear";
  }

  function getAvatarHistory() {
    try {
      const history = JSON.parse(localStorage.getItem(AVATAR_HISTORY_KEY) || "[]");
      return Array.isArray(history)
        ? history.filter((url) => typeof url === "string" && /^https?:\/\//i.test(url))
        : [];
    } catch (error) {
      console.error("[DP-Phone] No se pudo leer el historial de avatares.", error);
      return [];
    }
  }

  function renderAvatarHistory(activeUrl) {
    const container = overlay.querySelector(".dp-profile-avatar-history");
    const history = getAvatarHistory();
    if (!container) return;
    container.innerHTML = history
      .map(
        (url) => `
          <button type="button" class="${url === activeUrl ? "active" : ""}" data-avatar-url="${esc(url)}" aria-label="Usar avatar guardado">
            <img src="${esc(url)}" alt="" />
          </button>
        `,
      )
      .join("");
  }

  function fillEditor() {
    const form = overlay.querySelector(".dp-profile-editor");
    const profile = state.profile;
    form.elements.firstName.value = profile.firstName;
    form.elements.lastName.value = profile.lastName;
    form.elements.number.value = profile.number;
    form.elements.avatarUrl.value = profile.avatarUrl;
    form.elements.email.value = profile.email;
    form.elements.address.value = profile.address;
    form.elements.number.readOnly = state.isSelf;
    form.elements.number.disabled = state.isSelf;
    overlay.querySelector("[data-profile-delete]").hidden = state.isSelf || !profile.id;
    overlay.querySelector(".dp-profile-editor-error").hidden = true;
    overlay.querySelector(".dp-profile-editor-error").textContent = "";
    const preview = overlay.querySelector("[data-profile-avatar-preview]");
    preview.outerHTML = avatarMarkup(profile, true).replace(
      'class="dp-profile-avatar is-large"',
      'class="dp-profile-avatar is-large" data-profile-avatar-preview',
    );
    renderAvatarHistory(profile.avatarUrl);
  }

  function setMode(mode) {
    state.mode = mode;
    const details = overlay.querySelector(".dp-profile-details");
    const editor = overlay.querySelector(".dp-profile-editor");
    details.hidden = mode !== "details";
    editor.hidden = mode !== "editor";
    overlay.classList.toggle("is-editing", mode === "editor");
    overlay.querySelector("#dp-profile-title").textContent =
      mode === "editor" ? (state.isSelf ? "Editar perfil" : "Editar contacto") : "";
    overlay.querySelector("[data-profile-edit]").hidden = mode === "editor";
    if (mode === "details") renderDetails();
    else fillEditor();
  }

  function showModal(profile, isSelf, mode) {
    state.profile = normalizeProfile(profile);
    state.profile.isSelf = isSelf;
    state.isSelf = isSelf;
    overlay.hidden = false;
    setMode(mode);
    requestAnimationFrame(() => overlay.classList.add("active"));
    overlay.querySelector("[data-profile-close]")?.focus();
  }

  function closeModal() {
    overlay.classList.remove("active");
    overlay.hidden = true;
    state.busy = false;
  }

  async function openDetails(target = {}, { isSelf = target.isSelf === true } = {}) {
    try {
      const profile = isSelf ? await loadProfile() : normalizeProfile(target);
      showModal(
        isSelf ? { ...profile, number: profile.number || comms.number || "" } : profile,
        isSelf,
        "details",
      );
    } catch (error) {
      reportProfileLoadError(error);
    }
  }

  async function openEditor(target = null, { isSelf = target?.isSelf !== false } = {}) {
    try {
      const profile = isSelf ? await loadProfile() : normalizeProfile(target || {});
      showModal(
        isSelf ? { ...profile, number: profile.number || comms.number || "" } : profile,
        isSelf,
        "editor",
      );
      overlay.querySelector('[name="firstName"]')?.focus();
    } catch (error) {
      reportProfileLoadError(error);
    }
  }

  function setBusy(busy) {
    state.busy = busy;
    overlay.querySelectorAll("button, input").forEach((element) => {
      element.disabled = busy || (state.isSelf && element.name === "number");
    });
  }

  function showEditorError(message) {
    const error = overlay.querySelector(".dp-profile-editor-error");
    error.textContent = message;
    error.hidden = false;
  }

  function addAvatarToHistory(url) {
    if (!/^https?:\/\//i.test(url)) return;
    const history = getAvatarHistory().filter((item) => item !== url);
    history.unshift(url);
    try {
      localStorage.setItem(AVATAR_HISTORY_KEY, JSON.stringify(history.slice(0, 10)));
    } catch (error) {
      console.error("[DP-Phone] No se pudo guardar el historial de avatares.", error);
    }
  }

  async function saveEditor(event) {
    event.preventDefault();
    if (state.busy) return;
    const form = event.currentTarget;
    const firstName = form.elements.firstName.value.trim();
    const lastName = form.elements.lastName.value.trim();
    const avatarUrl = form.elements.avatarUrl.value.trim();
    const email = form.elements.email.value.trim();
    const address = form.elements.address.value.trim();
    if (!firstName && !lastName) {
      showEditorError("Escribe al menos un nombre.");
      return;
    }
    if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
      showEditorError("La foto debe tener una URL http o https.");
      return;
    }

    setBusy(true);
    try {
      if (state.isSelf) {
        const result = await commsCall("savePhoneProfile", {
          firstName,
          lastName,
          avatarUrl,
          email,
          address,
        });
        if (!result?.ok || !result.profile) {
          throw new Error(result?.message || "No se pudo guardar el perfil.");
        }
        state.selfProfile = normalizeProfile(result.profile);
        state.profile = state.selfProfile;
        cacheProfile(state.selfProfile);
        emitProfileUpdate(state.selfProfile);
      } else {
        const number = form.elements.number.value.trim();
        const result = await commsCall("saveContact", {
          id: state.profile.id,
          name: [firstName, lastName].filter(Boolean).join(" ") || number,
          number,
          avatarUrl,
          email,
          address,
        });
        if (!result?.ok || !result.contact) {
          throw new Error(result?.message || "No se pudo guardar el contacto.");
        }
        state.profile = normalizeProfile({ ...result.contact, firstName, lastName });
        window.dispatchEvent(
          new CustomEvent("dp-phone-contact-updated", {
            detail: { ...state.profile },
          }),
        );
      }
      addAvatarToHistory(avatarUrl);
      if (typeof showNotification === "function") {
        showNotification({
          appName: state.isSelf ? "Perfil" : "Contactos",
          icon: "check",
          title: state.isSelf ? "Perfil actualizado" : "Contacto guardado",
          message: "Los cambios se han guardado.",
        });
      }
      setMode("details");
    } catch (error) {
      console.error("[DP-Phone] No se pudieron guardar los datos del perfil.", error);
      showEditorError(error.message || "No se pudieron guardar los cambios.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteContact() {
    if (state.isSelf || !state.profile?.id || state.busy) return;
    setBusy(true);
    try {
      const result = await commsCall("deleteContact", { id: state.profile.id });
      if (!result) throw new Error("No se pudo eliminar el contacto.");
      window.dispatchEvent(
        new CustomEvent("dp-phone-contact-updated", {
          detail: { id: state.profile.id, deleted: true },
        }),
      );
      closeModal();
      if (typeof showNotification === "function") {
        showNotification({
          appName: "Contactos",
          icon: "check",
          title: "Contacto eliminado",
          message: "Se ha eliminado de tus contactos.",
        });
      }
    } catch (error) {
      console.error("[DP-Phone] No se pudo eliminar el contacto.", error);
      showEditorError(error.message || "No se pudo eliminar el contacto.");
    } finally {
      setBusy(false);
    }
  }

  async function shareContact() {
    const profile = state.profile;
    if (!profile) return;
    const text = [profile.name, profile.number, profile.email, profile.address].filter(Boolean).join(" · ");
    if (typeof window.dpCopyToClipboard === "function") {
      window.dpCopyToClipboard(text);
    }
    if (typeof showNotification === "function") {
      showNotification({
        appName: "Contactos",
        icon: "check",
        title: "Tarjeta copiada",
        message: "También puedes enviarla desde Mensajes (+ → Contacto).",
      });
    }
  }

  async function shareLocation() {
    const profile = state.profile;
    if (!profile?.number || state.busy) return;
    setBusy(true);
    try {
      const result = await commsCall("sendMessage", {
        number: profile.number,
        text: "",
        image: null,
        shareLocation: true,
      });
      if (!result?.ok) {
        throw new Error(result?.message || "No se pudo enviar tu ubicación.");
      }

      window.dispatchEvent(
        new CustomEvent("dp-phone-location-shared", {
          detail: {
            number: profile.number,
            name: profile.name || profile.number,
            message: result.message || null,
          },
        }),
      );

      if (typeof showNotification === "function") {
        showNotification({
          appName: "Mensajes",
          icon: "map-pin",
          title: "Ubicación compartida",
          message: `Ubicación enviada a ${profile.name || profile.number}.`,
        });
      }
    } catch (error) {
      console.error("[DP-Phone] No se pudo compartir la ubicación.", error);
      if (typeof showNotification === "function") {
        showNotification({
          appName: "Mensajes",
          icon: "alert-triangle",
          title: "Error al compartir ubicación",
          message: error.message || "No se pudo enviar la ubicación actual.",
        });
      }
    } finally {
      setBusy(false);
    }
  }

  overlay.addEventListener("click", async (event) => {
    if (event.target === overlay || event.target.closest("[data-profile-close]")) {
      closeModal();
      return;
    }
    if (event.target.closest("[data-profile-edit]")) {
      await openEditor(state.profile, { isSelf: state.isSelf });
      return;
    }
    if (event.target.closest("[data-profile-pick-gallery]")) {
      window.DPPhoneOpenGalleryPicker?.(
        (url) => {
          if (!url) return;
          const inp = overlay.querySelector('[name="avatarUrl"]');
          if (inp) inp.value = url;
          const profile = { ...state.profile, avatarUrl: url };
          overlay.querySelector("[data-profile-avatar-preview]").outerHTML = avatarMarkup(
            profile,
            true,
          ).replace(
            'class="dp-profile-avatar is-large"',
            'class="dp-profile-avatar is-large" data-profile-avatar-preview',
          );
          renderAvatarHistory(url);
        },
        { title: "Foto de perfil · Mi Galería", imagesOnly: true },
      );
      return;
    }
    if (event.target.closest("[data-profile-pick-camera]")) {
      window.DPPhoneOpenCameraForCallback?.(
        (res) => {
          if (!res?.url) return;
          const inp = overlay.querySelector('[name="avatarUrl"]');
          if (inp) inp.value = res.url;
          const profile = { ...state.profile, avatarUrl: res.url };
          overlay.querySelector("[data-profile-avatar-preview]").outerHTML = avatarMarkup(
            profile,
            true,
          ).replace(
            'class="dp-profile-avatar is-large"',
            'class="dp-profile-avatar is-large" data-profile-avatar-preview',
          );
          renderAvatarHistory(res.url);
        },
        { mode: "photo" },
      );
      return;
    }
    const avatarChoice = event.target.closest("[data-avatar-url]");
    if (avatarChoice) {
      overlay.querySelector('[name="avatarUrl"]').value = avatarChoice.dataset.avatarUrl;
      const profile = { ...state.profile, avatarUrl: avatarChoice.dataset.avatarUrl };
      overlay.querySelector("[data-profile-avatar-preview]").outerHTML = avatarMarkup(
        profile,
        true,
      ).replace(
        'class="dp-profile-avatar is-large"',
        'class="dp-profile-avatar is-large" data-profile-avatar-preview',
      );
      renderAvatarHistory(profile.avatarUrl);
      return;
    }
    if (event.target.closest("[data-profile-delete]")) {
      await deleteContact();
      return;
    }
    const actionButton = event.target.closest("[data-profile-action]");
    if (!actionButton) return;
    const profile = state.profile;
    switch (actionButton.dataset.profileAction) {
      case "message":
        closeModal();
        window.DP_HUB_BRIDGE?.openMessageWith?.({
          number: profile.number,
          name: profile.name,
        });
        break;
      case "call":
      case "video":
        closeModal();
        window.DP_HUB_BRIDGE?.openCallWith?.({
          number: profile.number,
          name: profile.name,
          video: actionButton.dataset.profileAction === "video",
        });
        break;
      case "share":
        await shareContact();
        break;
      case "share-location":
        await shareLocation();
        break;
      case "favorite":
        window.DP_HUB_BRIDGE?.toggleProfileFavorite?.(profile.number);
        renderDetails();
        break;
      case "block":
        window.DP_HUB_BRIDGE?.toggleProfileBlock?.(profile.number, profile.name);
        renderDetails();
        break;
    }
  });

  overlay.querySelector(".dp-profile-editor").addEventListener("submit", saveEditor);
  overlay.querySelector('[name="avatarUrl"]').addEventListener("input", (event) => {
    const profile = { ...state.profile, avatarUrl: event.target.value.trim() };
    overlay.querySelector("[data-profile-avatar-preview]").outerHTML = avatarMarkup(
      profile,
      true,
    ).replace(
      'class="dp-profile-avatar is-large"',
      'class="dp-profile-avatar is-large" data-profile-avatar-preview',
    );
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) closeModal();
  });

  window.addEventListener("dp-phone-profile-updated", (event) => {
    state.selfProfile = normalizeProfile(event.detail || {});
    if (!overlay.hidden && state.isSelf) {
      state.profile = state.selfProfile;
      if (state.mode === "details") renderDetails();
    }
  });

  window.addEventListener("message", ({ data }) => {
    if (data?.action === "openPhone") {
      setTimeout(() => {
        loadProfile({ refresh: true }).catch(() => {});
      }, 120);
    }
  });

  window.DP_PHONE_PROFILE = {
    load: loadProfile,
    get: getCurrentProfile,
    openDetails,
    openEditor,
  };

  loadProfile().catch((error) =>
    console.error("[DP-Phone] No se pudo inicializar el perfil compartido.", error),
  );
})();
