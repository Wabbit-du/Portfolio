/* Admin theme preview — uses the same markup + CSS as the live site. */
(function () {
  const MUSIC_ICON_ACTS = ["shuffle", "prev", "play", "pause", "next", "volDown", "volUp"];
  let previewReceived = false;

  function ensureMusicControls(doc) {
    doc.querySelectorAll("[data-music-controls]").forEach((el) => {
      if (el.dataset.wired) return;
      const isMini = Boolean(el.closest(".mini-player"));
      const html = isMini
        ? window.MusicIcons?.miniControlsHtml?.() || ""
        : window.MusicIcons?.controlsHtml?.() || "";
      if (html) el.innerHTML = html;
      el.dataset.wired = "1";
    });
  }

  function setDialoguePreview(doc, theme, lineId) {
    const dlg = theme.dialogue;
    if (!dlg) return;
    const lines = dlg.lines || [];
    const line = lines.find((l) => l.id === lineId) || lines[0];
    const vnLine = doc.getElementById("vn-line");
    if (vnLine) vnLine.textContent = line?.text || "";

    const faceImg = doc.getElementById("vn-face-img");
    const faceSrc = line?.face?._previewUrl || line?.face?.image;
    if (faceImg) {
      if (faceSrc) {
        faceImg.src = faceSrc;
        faceImg.classList.add("is-on");
      } else {
        faceImg.removeAttribute("src");
        faceImg.classList.remove("is-on");
      }
    }

    setTextById(doc, "vn-hints", dlg.hintsLabel);
    setTextById(doc, "vn-about", dlg.aboutLabel);
    setTextById(doc, "vn-dismiss", dlg.dismissLabel);
  }

  function setTitlesPreview(doc, theme, pageKey, prefix) {
    const pt = theme.pageTitles;
    if (!pt?.pages) return;
    const p = pt.pages[pageKey] || {};
    const pre = prefix || "preview-page";
    const eyebrow = doc.getElementById(`${pre}-eyebrow`);
    const main = doc.getElementById(`${pre}-main`);
    const accent = doc.getElementById(`${pre}-accent`);
    if (eyebrow) eyebrow.textContent = p.eyebrow || "";
    if (main) main.textContent = p.main || "";
    if (accent) accent.textContent = p.accent || "";
  }

  function setTextById(doc, id, text) {
    const el = doc.getElementById(id);
    if (el && text != null) el.textContent = text;
  }

  function renderFontLibraryPreview(doc, theme) {
    const host = doc.getElementById("typo-font-library");
    if (!host) return;
    const TT = window.ThemeTypography;
    const fonts = theme.typography?.fonts || [];
    host.replaceChildren();
    if (!fonts.length) {
      const empty = doc.createElement("p");
      empty.className = "typo-font-library__empty";
      empty.textContent = "No fonts in library yet.";
      host.appendChild(empty);
      return;
    }
    fonts.forEach((font) => {
      const row = doc.createElement("div");
      row.className = "typo-font-sample";
      const name = doc.createElement("span");
      name.className = "typo-font-sample__name";
      name.textContent = font.label || font.id;
      const sample = doc.createElement("p");
      sample.className = "typo-font-sample__text";
      sample.style.fontFamily = (TT && TT.familyCss(font)) || "var(--font)";
      sample.textContent = "The quick brown fox jumps over the lazy dog.";
      row.appendChild(name);
      row.appendChild(sample);
      host.appendChild(row);
    });
  }

  /* Representative sample text per role — keeps each specimen meaningful. */
  const SPECIMEN_TEXT = {
    pageEyebrow: "Frame",
    pageMain: "Illustration",
    pageAccent: "gallery",
    body: "A short introduction about you — who you are, what you make, and what this little night room is.",
    sectionHeading: "Introduction",
    tooltipTitle: "Playlist name",
    tooltipBody: "The CD stack plays playlists — hover a case, then click to listen.",
    dialogueLine: "Can't sleep either?",
    dialogueButton: "Where do you want to go?",
    introLine: "the rain's keeping me awake. you're free to look around if you want.",
    siteCredit: "The Room · Indrani Sinha",
    subtlePrompt: "drag to explore · hover a star",
    miniPlayerTrack: "Track title · Artist",
    miniPlayerMeta: "Playlist name",
    overlayBack: "← Back to the room",
    soundMixerTitle: "Sound",
    soundMixerLabel: "Master",
    soundMixerHint: "Sounds start after your first tap or click on the page.",
    skyCompassHint: "Nearest star",
    skyCompassName: "Lyra",
    socialLink: "Instagram",
    contactMessage: "Send a message",
    projectTitle: "Project title",
    projectAboutHeading: "About this project",
    projectAboutBody: "This is the about-project description text shown beside a project's image stack on the night sky project page.",
  };

  /* Semantic markup per role — must match live-site CSS so ThemeTypography.applyTypography
     (CSS vars on :root) drives the preview the same way as the exported site. */
  function createRoleSpecimenContent(doc, roleKey) {
    const text = SPECIMEN_TEXT[roleKey] || roleKey;
    const el = (tag, className, content) => {
      const node = doc.createElement(tag);
      if (className) node.className = className;
      if (content != null) node.textContent = content;
      return node;
    };

    switch (roleKey) {
      case "pageEyebrow":
        return el("p", "page-title__eyebrow", text);
      case "pageMain":
        return el("h1", "page-title__main", text);
      case "pageAccent":
        return el("span", "page-title__accent", text);
      case "body": {
        const wrap = el("div", "about-bio");
        const block = el("div", "about-bio__block");
        block.appendChild(el("p", null, text));
        wrap.appendChild(block);
        return wrap;
      }
      case "sectionHeading": {
        const wrap = el("div", "about-bio");
        const block = el("div", "about-bio__block");
        block.appendChild(el("h2", null, text));
        wrap.appendChild(block);
        return wrap;
      }
      case "tooltipTitle": {
        const tip = el("div", "music-tip open typo-specimen__tip");
        tip.appendChild(el("p", "music-tip__title", text));
        return tip;
      }
      case "tooltipBody": {
        const tip = el("div", "music-tip open typo-specimen__tip");
        tip.appendChild(el("p", "music-tip__text", text));
        return tip;
      }
      case "dialogueLine": {
        const box = el("div", "vn-box open has-fixed-size typo-specimen__dialogue-box");
        const content = el("div", "vn-box__content");
        const vnText = el("div", "vn-text");
        vnText.appendChild(el("p", "vn-line", text));
        content.appendChild(vnText);
        box.appendChild(content);
        return box;
      }
      case "dialogueButton": {
        const box = el("div", "vn-box open has-fixed-size typo-specimen__dialogue-box");
        const content = el("div", "vn-box__content");
        const vnText = el("div", "vn-text");
        const actions = el("div", "vn-actions");
        actions.appendChild(el("button", null, text));
        vnText.appendChild(actions);
        content.appendChild(vnText);
        box.appendChild(content);
        return box;
      }
      case "introLine":
        return el("p", "intro__line", text);
      case "siteCredit": {
        const credit = el("p", "site-credit");
        credit.appendChild(el("span", "site-credit__text", text));
        return credit;
      }
      case "subtlePrompt":
        return el("p", "subtle-prompt", text);
      case "miniPlayerTrack":
        return el("p", "mini-player__track", text);
      case "miniPlayerMeta":
        return el("p", "mini-player__playlist", text);
      case "overlayBack": {
        const link = el("a", "overlay-back", null);
        link.href = "#";
        link.addEventListener("click", (e) => e.preventDefault());
        link.appendChild(el("span", "overlay-back__label", text));
        return link;
      }
      case "soundMixerTitle":
        return el("p", "sound-mixer__title", text);
      case "soundMixerLabel": {
        const row = el("label", "sound-mixer__row");
        row.appendChild(el("span", null, text));
        return row;
      }
      case "soundMixerHint":
        return el("p", "sound-mixer__hint", text);
      case "skyCompassHint":
        return el("span", "sky-compass__hint", text);
      case "skyCompassName": {
        const label = el("p", "sky-compass__label");
        label.appendChild(el("strong", null, text));
        return label;
      }
      case "socialLink": {
        const wrap = el("div", "about-socials");
        const link = el("a", null, text);
        link.href = "#";
        link.addEventListener("click", (e) => e.preventDefault());
        wrap.appendChild(link);
        return wrap;
      }
      case "contactMessage": {
        const link = el("a", "about-message", text);
        link.href = "#";
        link.addEventListener("click", (e) => e.preventDefault());
        return link;
      }
      case "projectTitle":
        return el("h1", "project-title", text);
      case "projectAboutHeading": {
        const panel = el("section", "project-desc");
        panel.appendChild(el("h2", null, text));
        return panel;
      }
      case "projectAboutBody": {
        const panel = el("section", "project-desc");
        panel.appendChild(el("p", null, text));
        return panel;
      }
      default:
        return el("p", "typo-role-spec", text);
    }
  }

  /* Build one labelled specimen per role, in the SAME order as the editor
     (ThemeTypography.ROLE_KEYS) so edits line up between the panel and preview. */
  function buildRoleSpecimens(doc, typography) {
    const TT = window.ThemeTypography;
    const host = doc.getElementById("typo-role-specimens");
    if (!host || !TT) return;
    const keys = TT.ROLE_KEYS;
    if (host.dataset.built !== keys.join(",")) {
      host.dataset.built = keys.join(",");
      host.replaceChildren();
      keys.forEach((roleKey) => {
        const role = typography.roles?.[roleKey] || TT.ROLE_DEFAULTS[roleKey] || {};
        const section = doc.createElement("section");
        section.className = "typo-specimen__section";
        if (roleKey === "dialogueLine" || roleKey === "dialogueButton") {
          section.classList.add("typo-specimen__dialogue");
        }
        if (roleKey === "introLine") section.classList.add("typo-specimen__intro");
        if (roleKey === "siteCredit") section.classList.add("typo-specimen__credit");
        if (roleKey === "overlayBack") section.classList.add("typo-specimen__overlay-back");
        section.dataset.typoSection = `role-${roleKey}`;
        const label = doc.createElement("p");
        label.className = "typo-specimen__label";
        label.textContent = role.label || roleKey;
        section.appendChild(label);
        section.appendChild(createRoleSpecimenContent(doc, roleKey));
        host.appendChild(section);
      });
    }
  }

  function syncSpecimenCopy(doc, theme) {
    const dlg = theme.dialogue;
    const firstLine = dlg?.lines?.[0];
    const copyMap = [
      [".typo-specimen__credit .site-credit__text", theme.siteCredit?.text],
      [".typo-specimen__intro .intro__line", theme.intro?.line?.text],
      [".typo-specimen__dialogue-box .vn-line", firstLine?.text],
      [".typo-specimen__dialogue-box .vn-actions button", dlg?.hintsLabel],
      [".typo-specimen__tip .music-tip__title", SPECIMEN_TEXT.tooltipTitle],
      [".typo-specimen__tip .music-tip__text", SPECIMEN_TEXT.tooltipBody],
    ];
    copyMap.forEach(([sel, text]) => {
      if (text == null || text === "") return;
      doc.querySelectorAll(sel).forEach((el) => {
        el.textContent = text;
      });
    });
    const TT = window.ThemeTypography;
    if (TT && theme.typography?.roles) {
      doc.querySelectorAll("[data-typo-section^='role-']").forEach((section) => {
        const roleKey = section.dataset.typoSection?.replace(/^role-/, "");
        const role = theme.typography.roles[roleKey];
        const label = section.querySelector(".typo-specimen__label");
        if (label && role?.label) label.textContent = role.label;
      });
    }
  }

  function applyTypoSpecimens(doc, theme) {
    const TT = window.ThemeTypography;
    if (!TT || !theme?.typography) return;
    TT.migrateTypography(theme);
    buildRoleSpecimens(doc, theme.typography);
    /* Vars are applied on :root by SiteThemeApply.applyTheme — semantic classes pick them up. */
    if (window.ThemeTypography?.applyTypography) {
      ThemeTypography.applyTypography(theme, doc);
    }
    syncSpecimenCopy(doc, theme);
    const defaultFont = TT.fontById(theme.typography, theme.typography.defaultFontId || "atkinson");
    const defaultEl = doc.getElementById("typo-default-font");
    if (defaultEl && defaultFont) defaultEl.style.fontFamily = TT.familyCss(defaultFont);
  }

  function wirePreviewSoundMixers(doc) {
    doc.querySelectorAll(".sound-mixer").forEach((mixer) => {
      if (mixer.dataset.previewWired) return;
      const toggle = mixer.querySelector(".sound-mixer__toggle");
      const panel = mixer.querySelector(".sound-mixer__panel");
      if (!toggle) return;
      toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = mixer.classList.contains("open");
        if (isOpen) {
          mixer.classList.remove("open");
          if (panel) panel.hidden = true;
          toggle.setAttribute("aria-expanded", "false");
        } else {
          mixer.classList.add("open");
          if (panel) panel.hidden = false;
          toggle.setAttribute("aria-expanded", "true");
        }
      });
      mixer.dataset.previewWired = "1";
    });
  }

  function setTypographyPreview(doc, theme, pageKey) {
    renderFontLibraryPreview(doc, theme);
    setTitlesPreview(doc, theme, pageKey, "typo-page");
    applyTypoSpecimens(doc, theme);
  }

  function scrollTypographySection(doc, section) {
    if (!section) return;
    const target = doc.querySelector(`[data-typo-section="${section}"]`);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function showPane(doc, mode, submode) {
    doc.getElementById("preview-mini-player")?.classList.remove("visible");
    doc.getElementById("preview-mini-player-icons")?.classList.remove("visible");
    doc.getElementById("preview-music-overlay")?.classList.remove("open");
    doc.getElementById("preview-music-overlay-full")?.classList.remove("open");
    doc.getElementById("preview-music-overlay-icons")?.classList.remove("open");
    doc.getElementById("preview-music-icons-wrap")?.classList.remove("active");
    doc.getElementById("preview-music-tip")?.classList.remove("open");
    const mixerPanel = doc.getElementById("preview-sound-mixer-panel");
    if (mixerPanel) mixerPanel.hidden = true;

    doc.querySelectorAll("[data-preview]").forEach((el) => {
      const on = el.dataset.preview === mode;
      el.classList.toggle("active", on);
      el.hidden = !on;
    });
    const theme = window.__previewTheme;
    if (!theme) return;
    if (mode === "dialogue") setDialoguePreview(doc, theme, submode || "greeting");
    if (mode === "titles") setTitlesPreview(doc, theme, submode || "illustration");
    if (mode === "typography") setTypographyPreview(doc, theme, submode || "illustration");
    if (mode === "tooltip") {
      const tip = doc.getElementById("preview-music-tip");
      if (tip) tip.classList.add("open");
    }
    if (mode === "miniPlayer") {
      const mini = doc.getElementById("preview-mini-player");
      if (mini) mini.classList.add("visible");
    }
    if (mode === "musicDeck") {
      doc.getElementById("preview-music-overlay")?.classList.add("open");
    }
    if (mode === "overlayMusic") {
      doc.getElementById("preview-music-overlay-full")?.classList.add("open");
    }
    if (mode === "musicIcons") {
      doc.getElementById("preview-music-icons-wrap")?.classList.add("active");
      doc.getElementById("preview-mini-player-icons")?.classList.add("visible");
      doc.getElementById("preview-music-overlay-icons")?.classList.add("open");
    }
    if (mode === "soundMixerPanel" && mixerPanel) {
      mixerPanel.hidden = false;
    }
    if (mode === "skyCompass" || mode === "skyCompassDial") {
      const hint = theme.compass?.hintLabel;
      if (hint) doc.querySelectorAll(".sky-compass__hint").forEach((el) => { el.textContent = hint; });
    }
  }

  function applyPreview(msg) {
    const { mode, submode, theme } = msg;
    if (!theme) return;
    previewReceived = true;
    window.__previewTheme = theme;
    const doc = document;
    ensureMusicControls(doc);
    if (window.ThemeTypography) ThemeTypography.migrateTypography(theme);
    if (!window.SiteThemeApply?.applyTheme) {
      console.error("SiteThemeApply missing in preview iframe");
      return;
    }
    window.SiteThemeApply.applyTheme(theme, doc);
    applyMusicIconsAgain(doc, theme);
    if (window.SiteSounds?.applyMixerIcon) window.SiteSounds.applyMixerIcon(theme);
    wirePreviewSoundMixers(doc);
    if (window.ThemeTypography?.applyTypography) {
      ThemeTypography.applyTypography(theme, doc);
    }
    showPane(doc, mode, submode);
    if (mode === "typography") {
      applyTypoSpecimens(doc, theme);
    } else if (theme.typography) {
      syncSpecimenCopy(doc, theme);
    }
  }

  window.ThemePreview = {
    apply: applyPreview,
    scrollSection: (section) => scrollTypographySection(document, section),
  };

  function applyMusicIconsAgain(doc, theme) {
    const icons = theme.music?.icons;
    if (!icons) return;
    const resolve = window.SiteThemeApply?.resolveAssetUrl || ((p) => p);
    MUSIC_ICON_ACTS.forEach((act) => {
      const cfg = icons[act];
      const src = cfg?._previewUrl || cfg?.image;
      doc.querySelectorAll(`[data-icon="${act}"]`).forEach((img) => {
        const url = src ? resolve(src) : "";
        if (url) {
          img.src = url;
          img.hidden = false;
        } else {
          img.removeAttribute("src");
          img.hidden = true;
        }
      });
    });
  }

  window.addEventListener("message", (e) => {
    if (e.data?.type === "theme-preview-scroll") {
      scrollTypographySection(document, e.data.section);
      return;
    }
    if (e.data?.type !== "theme-preview") return;
    try {
      applyPreview(e.data);
    } catch (err) {
      console.error("Theme preview apply failed:", err);
    }
  });

  function signalPreviewReady() {
    try {
      window.parent.postMessage({ type: "theme-preview-ready" }, "*");
    } catch (_) {}
  }

  signalPreviewReady();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", signalPreviewReady);
  }
  window.addEventListener("load", signalPreviewReady);

  let nudgeCount = 0;
  const nudgeTimer = setInterval(() => {
    if (previewReceived || nudgeCount++ > 24) {
      clearInterval(nudgeTimer);
      return;
    }
    signalPreviewReady();
  }, 300);
})();
