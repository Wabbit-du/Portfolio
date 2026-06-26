/* Loads theme/catalog.json — colours, surfaces, intro, logo, dialogue, page titles, music icons. */
(function () {
  const SURFACE_VARS = {
    overlayLight: "--overlay-bg-light",
    overlayWriting: "--overlay-bg-writing",
    overlayMusic: "--overlay-bg-music",
    tooltip: "--tooltip-bg",
    miniPlayer: "--mini-player-panel-bg",
    musicDeck: "--music-deck-bg",
    contentPanel: "--content-panel-bg",
    contactBar: "--contact-bar-bg",
    soundMixerToggle: "--sound-mixer-toggle-bg",
    soundMixerPanel: "--sound-mixer-panel-bg",
    skyCompass: "--sky-compass-bg",
    skyCompassDial: "--sky-compass-dial-bg",
    projectPanel: "--project-panel-bg",
  };

  const PAGE_BG_VARS = {
    illustration: "--page-illustration-bg",
    archive: "--page-archive-bg",
    multimedia: "--page-multimedia-bg",
    about: "--page-about-bg",
    worldbuilding: "--page-worldbuilding-bg",
    project: "--page-project-bg",
  };

  const LEGACY_ASSET_MAP = {
    "theme/assets/intro-background.png": "theme/assets/intro/background.png",
    "theme/assets/intro-rain.gif": "theme/assets/intro/rain.gif",
    "theme/assets/intro-logo.png": "theme/assets/intro/logo.png",
    "theme/assets/dialogue-box.png": "theme/assets/dialogue/box.png",
    "theme/assets/dialogue-scrim.png": "theme/assets/dialogue/scrim.png",
    "theme/assets/tooltip.png": "theme/assets/surfaces/tooltip.png",
    "theme/assets/mini-player.png": "theme/assets/surfaces/mini-player.png",
    "theme/assets/music-deck.png": "theme/assets/surfaces/music-deck.png",
    "theme/assets/overlay-light.png": "theme/assets/surfaces/overlay-light.png",
    "theme/assets/overlay-writing.png": "theme/assets/surfaces/overlay-writing.png",
    "theme/assets/overlay-music.png": "theme/assets/surfaces/overlay-music.png",
    "theme/assets/content-panel.png": "theme/assets/surfaces/content-panel.png",
    "theme/assets/contact-bar.png": "theme/assets/surfaces/contact-bar.png",
    "content/images/sky/star.png": "theme/assets/sky/star.png",
  };

  const MUSIC_ICON_LEGACY = {
    shuffle: "shuffle", prev: "prev", play: "play", next: "next",
    "vol-down": "volDown", "vol-up": "volUp",
  };
  Object.entries(MUSIC_ICON_LEGACY).forEach(([legacy, key]) => {
    LEGACY_ASSET_MAP[`theme/assets/music-icon-${legacy}.png`] = `theme/assets/music/${legacy}.png`;
  });

  function hexToRgb(hex) {
    const h = String(hex || "#000000").replace("#", "");
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return { r: 0, g: 0, b: 0 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, opacity) {
    const { r, g, b } = hexToRgb(hex);
    const a = Math.max(0, Math.min(1, Number(opacity) || 0));
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  function resolveAssetUrl(path) {
    if (!path || typeof path !== "string") return path;
    if (/^(https?:|blob:|data:)/i.test(path)) return path;
    if (path.startsWith("/")) return path;
    return "/" + path.replace(/^\.\//, "");
  }

  function surfaceImage(surface) {
    const raw = surface?._previewUrl || surface?.image || "";
    return raw ? resolveAssetUrl(raw) : "";
  }

  function remapAssetPath(path) {
    if (!path || typeof path !== "string") return path;
    if (LEGACY_ASSET_MAP[path]) return LEGACY_ASSET_MAP[path];
    const face = path.match(/^theme\/assets\/dialogue-face-(.+)\.png$/);
    if (face) return `theme/assets/dialogue/faces/${face[1]}.png`;
    const icon = path.match(/^theme\/assets\/music-icon-(.+)\.png$/);
    if (icon) {
      const slug = icon[1];
      return `theme/assets/music/${slug}.png`;
    }
    return path;
  }

  function remapThemeAssets(data) {
    const walk = (obj) => {
      if (!obj || typeof obj !== "object") return;
      if (typeof obj.image === "string" && obj.image) obj.image = remapAssetPath(obj.image);
      Object.values(obj).forEach((v) => {
        if (v && typeof v === "object") walk(v);
      });
    };
    walk(data);
    return data;
  }

  function buildSurfaceBg(surface) {
    if (!surface) return "";
    const GU = window.GradientUtils;
    if (GU?.backgroundWithTexture) {
      return GU.backgroundWithTexture(surface, surfaceImage(surface));
    }
    if (GU) GU.migrateFill(surface);
    return rgba(surface.color || "#101522", surface.opacity ?? 1);
  }

  function buildMusicOverlayBg(surface) {
    const fallback = "rgba(5, 6, 8, 0.98)";
    if (!surface) return fallback;
    const GU = window.GradientUtils;
    const op = surface.colorOpacity ?? surface.opacity ?? 1;
    if (op < 0.12) return fallback;
    const base = (GU?.fillBackground ? GU.fillBackground(surface) : "") ||
      rgba(surface.color || "#050608", op);
    const img = surfaceImage(surface);
    if (!img || !GU?.textureLayer) return base || fallback;
    const tex = GU.textureLayer(surface, img);
    return tex ? `${base || fallback}, ${tex}` : (base || fallback);
  }

  function panelShadow(surface, borderRgba, glowRgba) {
    const accent = surface.borderAccent || "none";
    const base = surface.shadow !== false ? "0 14px 36px rgba(0, 0, 0, 0.45)" : "none";
    if (accent === "glow") {
      return `0 0 0 1px ${borderRgba}, 0 0 22px ${glowRgba}, ${base}`;
    }
    if (accent === "inset") {
      return `inset 0 0 0 1px ${borderRgba}, inset 0 1px 0 rgba(255,255,255,0.06), ${base}`;
    }
    if (accent === "double") {
      return `0 0 0 1px ${borderRgba}, 0 0 0 4px rgba(0,0,0,0.35), ${base}`;
    }
    return base;
  }

  function applySurfaceChrome(root, surface, prefix, colors) {
    if (!surface) return;
    const border = rgba(surface.borderColor || "#ffffff", surface.borderOpacity ?? 0.14);
    const glow = rgba(colors?.glow || "#e8eef8", colors?.glowOpacity ?? 0.35);
    setVar(root, `--${prefix}-border`, border);
    setVar(root, `--${prefix}-border-width`, (surface.borderWidth ?? 1) + "px");
    setVar(root, `--${prefix}-border-style`, surface.borderStyle || "solid");
    setVar(root, `--${prefix}-radius`, (surface.borderRadius ?? 10) + "px");
    setVar(root, `--${prefix}-shadow`, panelShadow(surface, border, glow));
  }

  function setVar(root, name, value) {
    if (value != null && value !== "") root.style.setProperty(name, value);
  }

  function applySiteLogoVars(root, cfg) {
    if (!cfg) return;
    const w = cfg.width || 140;
    const h = cfg.height || 56;
    setVar(root, "--site-logo-w", w + "px");
    setVar(root, "--site-logo-h", h + "px");
  }

  function siteCreditOverlayOpen(doc) {
    return Boolean(
      doc.querySelector(
        ".imgbox.open, .overlay-root.open, .music-overlay.open, .flipbook.open, .flip-overlay.open, .vn-stage.open, .art-tip.open"
      )
    );
  }

  function collapseSiteCredit(doc) {
    doc.body.classList.remove("site-credit-focus", "site-credit-spread-done");
    const dim = doc.getElementById("site-credit-dim");
    if (dim) dim.hidden = true;
  }

  function syncSiteCreditOverlayBlock(doc) {
    if (!doc.body.classList.contains("room-home")) return;
    if (siteCreditOverlayOpen(doc)) {
      doc.body.classList.add("site-credit-blocked");
      collapseSiteCredit(doc);
    } else {
      doc.body.classList.remove("site-credit-blocked");
    }
  }

  function watchSiteCreditOverlays(doc) {
    if (!doc.body.classList.contains("room-home") || doc.documentElement.dataset.siteCreditWatch) return;
    doc.documentElement.dataset.siteCreditWatch = "1";
    const overlaySelector =
      ".imgbox, .overlay-root, .music-overlay, .flipbook, .flip-overlay, .vn-stage, .art-tip";
    const observer = new MutationObserver(() => syncSiteCreditOverlayBlock(doc));
    doc.querySelectorAll(overlaySelector).forEach((node) => {
      observer.observe(node, { attributes: true, attributeFilter: ["class"] });
    });
    observer.observe(doc.body, { childList: true, subtree: true });
    syncSiteCreditOverlayBlock(doc);
  }

  function ensureSiteCredit(doc, cfg) {
    if (!doc.body.classList.contains("room-home")) return;
    const text = cfg?.text || "The Room · Indrani Sinha";
    let dim = doc.getElementById("site-credit-dim");
    if (!dim) {
      dim = doc.createElement("div");
      dim.id = "site-credit-dim";
      dim.className = "site-credit-dim";
      dim.setAttribute("aria-hidden", "true");
      doc.body.appendChild(dim);
    }
    let el = doc.getElementById("site-credit");
    if (!el) {
      el = doc.createElement("p");
      el.id = "site-credit";
      el.className = "site-credit";
      el.tabIndex = 0;
      doc.body.appendChild(el);
    }
    let span = el.querySelector(".site-credit__text");
    if (!span) {
      span = document.createElement("span");
      span.className = "site-credit__text";
      el.textContent = "";
      el.appendChild(span);
    }
    span.textContent = text;
    el.classList.remove("subtle-prompt");
    watchSiteCreditOverlays(doc);
    if (el.dataset.creditWired) return;
    el.dataset.creditWired = "1";
    span.addEventListener("animationend", (e) => {
      if (e.animationName === "site-credit-spread") {
        doc.body.classList.add("site-credit-spread-done");
      }
    });
    let focusTimer = null;
    let creditOpen = false;

    const setFocus = (on) => {
      if (!doc.body.classList.contains("site-credit-focus")) creditOpen = false;
      if (doc.body.classList.contains("intro-active")) {
        if (!on) {
          creditOpen = false;
          doc.body.classList.remove("site-credit-focus", "site-credit-spread-done");
          dim.hidden = true;
        }
        return;
      }
      if (siteCreditOverlayOpen(doc) || doc.body.classList.contains("site-credit-blocked")) {
        creditOpen = false;
        collapseSiteCredit(doc);
        return;
      }
      clearTimeout(focusTimer);
      if (on) {
        if (creditOpen) return;
        creditOpen = true;
        doc.body.classList.remove("site-credit-spread-done");
        doc.body.classList.add("site-credit-focus");
        dim.hidden = false;
        return;
      }
      if (!creditOpen) return;
      focusTimer = setTimeout(() => {
        creditOpen = false;
        doc.body.classList.remove("site-credit-focus", "site-credit-spread-done");
        dim.hidden = true;
      }, 180);
    };

    el.addEventListener("mouseenter", () => {
      if (doc.body.classList.contains("intro-active")) return;
      setFocus(true);
      window.SiteSounds?.play?.("room.site-credit.hover");
    });
    el.addEventListener("focus", () => {
      if (doc.body.classList.contains("intro-active")) return;
      setFocus(true);
      window.SiteSounds?.play?.("room.site-credit.hover");
    });
    el.addEventListener("blur", () => {
      focusTimer = setTimeout(() => {
        if (!el.matches(":focus")) setFocus(false);
      }, 120);
    });
    dim.addEventListener("click", () => {
      setFocus(false);
      el.blur();
    });
    dim.addEventListener("mouseleave", (e) => {
      if (!creditOpen) return;
      if (e.relatedTarget && (el.contains(e.relatedTarget) || e.relatedTarget === el)) return;
      setFocus(false);
    });
    doc.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && creditOpen) {
        setFocus(false);
        el.blur();
      }
    });
  }

  function setLogoImage(el, cfg, doc) {
    if (!el || !cfg) return;
    const root = doc.documentElement;
    applySiteLogoVars(root, cfg);
    const imgSrc = cfg._previewUrl || cfg.image;
    let img = el.querySelector("img.site-logo__img");
    if (imgSrc) {
      if (!img) {
        img = doc.createElement("img");
        img.className = "site-logo__img";
        img.alt = "";
        el.textContent = "";
        el.appendChild(img);
      }
      img.src = imgSrc;
      el.classList.add("has-image");
    } else {
      if (img) img.remove();
      el.classList.remove("has-image");
      if (cfg.fallbackText) el.textContent = cfg.fallbackText;
    }
  }

  function applyPageTitleVars(root, pt) {
    if (!pt?.pages) return;
  }

  function applyIntro(data, doc) {
    const intro = data.intro;
    if (!intro) return;
    const introEl = doc.getElementById("intro");
    if (introEl && intro.background) {
      setVar(introEl, "--intro-bg", buildSurfaceBg(intro.background));
    }
    const rainEl = doc.getElementById("intro-rain");
    if (rainEl && intro.rain) {
      const rainSrc = intro.rain._previewUrl || intro.rain.image;
      if (rainSrc) {
        rainEl.style.backgroundImage = `url("${rainSrc}")`;
        setVar(introEl || doc.documentElement, "--intro-rain-opacity", String(intro.rain.opacity ?? 0.35));
        rainEl.hidden = false;
      } else {
        rainEl.style.backgroundImage = "";
        rainEl.hidden = true;
      }
    }
    const logoEl = doc.getElementById("intro-logo");
    if (logoEl && intro.logo) {
      const lg = intro.logo;
      setVar(doc.documentElement, "--intro-logo-w", (lg.width || 120) + "px");
      setVar(doc.documentElement, "--intro-logo-h", (lg.height || 120) + "px");
      const logoSrc = lg._previewUrl || lg.image;
      let img = logoEl.querySelector("img");
      if (logoSrc) {
        if (!img) {
          img = doc.createElement("img");
          img.alt = "";
          logoEl.innerHTML = "";
          logoEl.appendChild(img);
        }
        img.src = logoSrc;
      } else if (lg.fallbackText) {
        logoEl.innerHTML = `<span>${lg.fallbackText}</span>`;
      }
    }
    const lineEl = doc.getElementById("intro-line");
    if (lineEl && intro.line?.text) lineEl.textContent = intro.line.text;
  }

  function applyDialogueVars(root, d, doc, colors) {
    if (!d) return;
    const box = d.box || {};
    setVar(root, "--vn-box-bg", buildSurfaceBg(box));
    applySurfaceChrome(root, box, "vn-box", colors || {});
    if (box.width) setVar(root, "--vn-w", box.width + "px");
    else root.style.removeProperty("--vn-w");
    if (box.height > 0) setVar(root, "--vn-h", box.height + "px");
    else root.style.removeProperty("--vn-h");
    const pad = box.padding;
    if (pad) {
      if (pad.top != null) setVar(root, "--vn-pad-t", pad.top + "px");
      if (pad.right != null) setVar(root, "--vn-pad-r", pad.right + "px");
      if (pad.bottom != null) setVar(root, "--vn-pad-b", pad.bottom + "px");
      if (pad.left != null) setVar(root, "--vn-pad-l", pad.left + "px");
    }

    const scrim = d.scrim || {};
    setVar(root, "--vn-scrim-bg", buildSurfaceBg(scrim));

    const face = d.face || d.portrait || {};
    if (face.width) setVar(root, "--vn-face-w", face.width + "px");
    if (face.height) setVar(root, "--vn-face-h", face.height + "px");
    setVar(
      root,
      "--vn-face-border",
      rgba(
        face.borderColor || box.borderColor || "#ffffff",
        face.borderOpacity ?? box.borderOpacity ?? 0.14
      )
    );
    setVar(root, "--vn-face-border-width", (face.borderWidth ?? 1) + "px");
    setVar(root, "--vn-face-border-style", face.borderStyle || "dashed");
    setVar(root, "--vn-face-radius", (face.borderRadius ?? 10) + "px");

    /* Textures and fills render via --vn-box-bg / --vn-scrim-bg only (not full-panel img). */
    doc.querySelectorAll(".vn-box").forEach((vnBox) => {
      vnBox.classList.toggle("has-theme-height", box.height > 0);
      vnBox.classList.remove("has-art");
      const bgImg = vnBox.querySelector(".vn-box__bg");
      const frameImg = vnBox.querySelector(".vn-box__frame");
      if (bgImg) {
        bgImg.removeAttribute("src");
        bgImg.classList.remove("is-on");
      }
      if (frameImg) {
        frameImg.removeAttribute("src");
        frameImg.classList.remove("is-on");
      }
    });

    doc.querySelectorAll(".vn-scrim").forEach((el) => {
      el.classList.remove("has-art");
      el.style.backgroundImage = "";
    });
  }

  function applySoundMixer(doc, data, colors) {
    const root = doc.documentElement;
    const surfaces = data.surfaces || {};
    applySurfaceChrome(root, surfaces.soundMixerToggle, "sound-mixer-toggle", colors);
    applySurfaceChrome(root, surfaces.soundMixerPanel, "sound-mixer-panel", colors);
    if (window.SiteSounds?.applyMixerIcon) window.SiteSounds.applyMixerIcon(data);
  }

  function applyPageBackgrounds(root, data) {
    const pbs = data.pageBackgrounds || {};
    Object.entries(PAGE_BG_VARS).forEach(([key, cssVar]) => {
      const bg = buildSurfaceBg(pbs[key]);
      if (bg) setVar(root, cssVar, bg);
    });
  }

  function applySkyTheme(doc, data) {
    const root = doc.documentElement;
    const star = data.sky?.star || {};
    const src = star._previewUrl || star.image;
    if (src) setVar(root, "--sky-star-icon", `url(${JSON.stringify(resolveAssetUrl(src))})`);
    if (star.baseSize) setVar(root, "--sky-star-base-size", star.baseSize + "px");
    doc.dispatchEvent(new CustomEvent("site:sky-theme", { detail: data.sky }));
  }

  function applyCompass(doc, data, colors) {
    const root = doc.documentElement;
    const comp = data.compass || {};
    applySurfaceChrome(root, data.surfaces?.skyCompass, "sky-compass", colors);
    applySurfaceChrome(root, data.surfaces?.skyCompassDial, "sky-compass-dial", colors);
    setVar(
      root,
      "--sky-compass-needle",
      `linear-gradient(180deg, ${rgba(comp.needleStart || "#f2a6bd", comp.needleStartOpacity ?? 1)}, ${rgba(comp.needleEnd || "#8fa8ff", comp.needleEndOpacity ?? 1)})`
    );
    const hint = comp.hintLabel || "Nearest star";
    doc.querySelectorAll(".sky-compass__hint").forEach((el) => {
      el.textContent = hint;
    });
  }

  function applyMusicIcons(data, doc) {
    const icons = data.music?.icons;
    if (!icons) return;
    const acts = ["shuffle", "prev", "play", "pause", "next", "volDown", "volUp"];
    acts.forEach((act) => {
      const cfg = icons[act];
      const src = cfg?._previewUrl || cfg?.image;
      doc.querySelectorAll(`[data-icon="${act}"]`).forEach((img) => {
        const url = src ? resolveAssetUrl(src) : "";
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

  function applyTheme(data, doc) {
    if (!data) return;
    const root = doc.documentElement;
    const c = data.colors || {};

    setVar(root, "--accent", c.accent);
    setVar(root, "--accent-soft", c.accentSoft);
    setVar(root, "--text", c.text);
    setVar(root, "--muted", c.muted);
    setVar(root, "--border", rgba(c.border || "#ffffff", c.borderOpacity ?? 0.14));
    setVar(root, "--glow", rgba(c.glow || "#e8eef8", c.glowOpacity ?? 0.4));

    const surfaces = data.surfaces || {};
    Object.entries(SURFACE_VARS).forEach(([key, cssVar]) => {
      const bg = key === "overlayMusic"
        ? buildMusicOverlayBg(surfaces[key])
        : buildSurfaceBg(surfaces[key]);
      if (bg) setVar(root, cssVar, bg);
    });

    /* Ensure music overlay always has a visible scrim even if theme data is incomplete. */
    if (!root.style.getPropertyValue("--overlay-bg-music")) {
      setVar(root, "--overlay-bg-music", "rgba(5, 6, 8, 0.98)");
    }

    applySurfaceChrome(root, surfaces.tooltip, "tooltip", c);
    applySurfaceChrome(root, surfaces.contentPanel, "content-panel", c);
    applySurfaceChrome(root, surfaces.contactBar, "contact-bar", c);
    applySurfaceChrome(root, surfaces.miniPlayer, "mini-player-panel", c);
    applySurfaceChrome(root, surfaces.musicDeck, "music-deck", c);
    applySurfaceChrome(root, surfaces.projectPanel, "project-panel", c);
    applyPageBackgrounds(root, data);
    applySkyTheme(doc, data);
    applySoundMixer(doc, data, c);
    applyCompass(doc, data, c);

    if (window.ThemeTypography) ThemeTypography.applyTypography(data, doc);
    applyPageTitleVars(root, data.pageTitles);
    applyIntro(data, doc);
    applyDialogueVars(root, data.dialogue, doc, c);
    applyMusicIcons(data, doc);
    setLogoImage(doc.querySelector(".site-logo"), data.siteLogo, doc);
    ensureSiteCredit(doc, data.siteCredit);
    doc.dispatchEvent(new CustomEvent("site:layout"));
  }

  async function loadThemeCatalog() {
    const res = await fetch("theme/catalog.json", { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  }

  async function markThemeReady(doc) {
    const body = doc.body;
    if (!body) return;
    try {
      const root = doc.documentElement;
      const family = root.style.getPropertyValue("--type-site-credit-font").trim();
      if (doc.fonts?.load && family) {
        await Promise.race([
          doc.fonts.load(`500 11px ${family}`),
          new Promise((r) => setTimeout(r, 1200)),
        ]);
      } else if (doc.fonts?.ready) {
        await Promise.race([doc.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
      }
    } catch (_) {}
    body.classList.add("theme-ready");
  }

  async function loadAndApply() {
    try {
      const data = await loadThemeCatalog();
      if (!data) {
        console.warn("Site theme: theme/catalog.json could not be loaded.");
        document.body?.classList.add("theme-ready");
        return;
      }
      if (window.ThemeTypography) ThemeTypography.migrateTypography(data);
      remapThemeAssets(data);
      applyTheme(data, document);
      window.SiteTheme = { data, buildSurfaceBg, rgba, applyTheme };
      document.dispatchEvent(new CustomEvent("site:theme", { detail: data }));
      await markThemeReady(document);
    } catch (err) {
      console.error("Site theme failed to apply:", err);
      document.body?.classList.add("theme-ready");
    }
  }

  window.SiteThemeApply = { applyTheme, buildSurfaceBg, rgba, surfaceImage, resolveAssetUrl };

  if (!document.documentElement.hasAttribute("data-theme-preview")) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", loadAndApply);
    } else {
      loadAndApply();
    }
    window.addEventListener("pageshow", (e) => {
      if (e.persisted && document.body?.classList.contains("room-home")) {
        document.body.classList.add("theme-ready");
      }
    });
  }
})();
