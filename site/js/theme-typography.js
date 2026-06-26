/* Typography + font library — shared by live site and theme admin preview. */
window.ThemeTypography = (function () {
  const GOOGLE_BUILTINS = {
    atkinson: {
      label: "Atkinson Hyperlegible Mono",
      family: "Atkinson Hyperlegible Mono",
      param: "Atkinson+Hyperlegible+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400",
      css: '"Atkinson Hyperlegible Mono", ui-monospace, monospace',
    },
  };

  const ROLE_DEFAULTS = {
    pageEyebrow: {
      label: "Page title eyebrow",
      fontId: "atkinson",
      color: "#c8d2eb",
      colorOpacity: 0.5,
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: "0.18em",
      textTransform: "uppercase",
    },
    pageMain: {
      label: "Page title main",
      fontId: "atkinson",
      color: "#f4f6fc",
      colorOpacity: 1,
      fontSize: 38,
      fontWeight: 600,
    },
    pageAccent: {
      label: "Page title accent",
      fontId: "atkinson",
      color: "#dce4f5",
      colorOpacity: 0.75,
      fontSize: 26,
      fontWeight: 400,
    },
    body: {
      label: "Body text (About bio, overlays)",
      fontId: "atkinson",
      color: "#e8ecf4",
      colorOpacity: 1,
      fontSize: 15,
      fontWeight: 400,
      lineHeight: 1.7,
    },
    sectionHeading: {
      label: "Section heading (About bio blocks)",
      fontId: "atkinson",
      color: "#8fa8ff",
      colorOpacity: 1,
      fontSize: 13,
      fontWeight: 600,
      letterSpacing: "0.14em",
      textTransform: "uppercase",
    },
    tooltipTitle: {
      label: "Tooltip title",
      fontId: "atkinson",
      color: "#e8ecf4",
      colorOpacity: 1,
      fontSize: 13,
      fontWeight: 600,
    },
    tooltipBody: {
      label: "Tooltip description",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 12,
      fontWeight: 400,
      lineHeight: 1.45,
    },
    dialogueLine: {
      label: "Dialogue line",
      fontId: "atkinson",
      color: "#e8ecf4",
      colorOpacity: 1,
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.55,
    },
    dialogueButton: {
      label: "Dialogue buttons",
      fontId: "atkinson",
      color: "#e8ecf4",
      colorOpacity: 1,
      fontSize: 14,
      fontWeight: 500,
    },
    introLine: {
      label: "Intro line",
      fontId: "atkinson",
      color: "#cdd6ea",
      colorOpacity: 1,
      fontSize: 20,
      fontWeight: 400,
      lineHeight: 1.5,
    },
    siteCredit: {
      label: "Site credit (top centre)",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 11,
      fontWeight: 500,
      letterSpacing: "0.16em",
      textTransform: "uppercase",
    },
    subtlePrompt: {
      label: "Subtle prompts (bottom hints)",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 11,
      fontWeight: 500,
      letterSpacing: "0.16em",
      textTransform: "uppercase",
    },
    miniPlayerTrack: {
      label: "Mini player track",
      fontId: "atkinson",
      color: "#e8ecf4",
      colorOpacity: 1,
      fontSize: 12,
      fontWeight: 600,
    },
    miniPlayerMeta: {
      label: "Mini player playlist",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 11,
      fontWeight: 400,
    },
    overlayBack: {
      label: "Back / overlay links",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 13,
      fontWeight: 500,
    },
    soundMixerTitle: {
      label: "Sound mixer title",
      fontId: "atkinson",
      color: "#8fa8ff",
      colorOpacity: 1,
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: "0.14em",
      textTransform: "uppercase",
    },
    soundMixerLabel: {
      label: "Sound mixer slider labels",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 11,
      fontWeight: 500,
      letterSpacing: "0.06em",
      textTransform: "uppercase",
    },
    soundMixerHint: {
      label: "Sound mixer hint text",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 10,
      fontWeight: 400,
      lineHeight: 1.45,
    },
    skyCompassHint: {
      label: "Sky compass hint (e.g. Nearest star)",
      fontId: "atkinson",
      color: "#9aa8c4",
      colorOpacity: 1,
      fontSize: 9,
      fontWeight: 500,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
    },
    skyCompassName: {
      label: "Sky compass star name",
      fontId: "atkinson",
      color: "#f2a6bd",
      colorOpacity: 1,
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: "0.02em",
    },
    socialLink: {
      label: "Social links (Instagram, Behance, etc.)",
      fontId: "atkinson",
      color: "#e8ecf4",
      colorOpacity: 1,
      fontSize: 14,
      fontWeight: 400,
    },
    contactMessage: {
      label: "Contact message button",
      fontId: "atkinson",
      color: "#8fa8ff",
      colorOpacity: 1,
      fontSize: 14,
      fontWeight: 400,
    },
    projectTitle: {
      label: "Project title (night sky project)",
      fontId: "atkinson",
      color: "#8fa8ff",
      colorOpacity: 1,
      fontSize: 38,
      fontWeight: 400,
      letterSpacing: "0.01em",
    },
    projectAboutHeading: {
      label: "Project — About this project heading",
      fontId: "atkinson",
      color: "#c8d2eb",
      colorOpacity: 0.85,
      fontSize: 13,
      fontWeight: 600,
      letterSpacing: "0.14em",
      textTransform: "uppercase",
    },
    projectAboutBody: {
      label: "Project — About this project body",
      fontId: "atkinson",
      color: "#e8ecf4",
      colorOpacity: 1,
      fontSize: 15,
      fontWeight: 400,
      lineHeight: 1.75,
    },
  };

  const ROLE_CSS = {
    pageEyebrow: "page-eyebrow",
    pageMain: "page-main",
    pageAccent: "page-accent",
    body: "body",
    sectionHeading: "section-heading",
    tooltipTitle: "tooltip-title",
    tooltipBody: "tooltip-body",
    dialogueLine: "dialogue-line",
    dialogueButton: "dialogue-button",
    introLine: "intro-line",
    siteCredit: "site-credit",
    subtlePrompt: "subtle-prompt",
    miniPlayerTrack: "mini-track",
    miniPlayerMeta: "mini-meta",
    overlayBack: "overlay-back",
    soundMixerTitle: "sound-mixer-title",
    soundMixerLabel: "sound-mixer-label",
    soundMixerHint: "sound-mixer-hint",
    skyCompassHint: "sky-compass-hint",
    skyCompassName: "sky-compass-name",
    socialLink: "social-link",
    contactMessage: "contact-message",
    projectTitle: "project-title",
    projectAboutHeading: "project-about-heading",
    projectAboutBody: "project-about-body",
  };

  function defaultTypography() {
    return {
      defaultFontId: "atkinson",
      fonts: [{ id: "atkinson", label: "Atkinson Hyperlegible Mono", source: "google", family: "Atkinson Hyperlegible Mono" }],
      roles: JSON.parse(JSON.stringify(ROLE_DEFAULTS)),
    };
  }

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

  function fontById(typography, id) {
    return typography?.fonts?.find((f) => f.id === id) || null;
  }

  function familyCss(font) {
    if (!font) return null;
    if (font.source === "google" && GOOGLE_BUILTINS[font.id]) return GOOGLE_BUILTINS[font.id].css;
    const name = font.family || font.label || font.id;
    return `"${name}", ui-monospace, monospace`;
  }

  function googleParam(font) {
    if (font?.googleParam) return font.googleParam;
    if (font?.id && GOOGLE_BUILTINS[font.id]) return GOOGLE_BUILTINS[font.id].param;
    const family = (font?.family || font?.label || "").replace(/ /g, "+");
    return family ? `${family}:wght@0,400;0,600;0,700` : "";
  }

  function injectGoogleFonts(doc, typography) {
    const params = new Set();
    (typography?.fonts || []).forEach((f) => {
      if (f.source === "google") {
        const p = googleParam(f);
        if (p) params.add(p);
      }
    });
    if (!params.size) params.add(GOOGLE_BUILTINS.atkinson.param);

    let link = doc.getElementById("site-theme-font");
    if (!link) {
      link = doc.createElement("link");
      link.id = "site-theme-font";
      link.rel = "stylesheet";
      doc.head.appendChild(link);
    }
    const families = [...params].join("&family=");
    link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`;
  }

  function injectFileFonts(doc, typography) {
    let style = doc.getElementById("site-theme-font-face");
    if (!style) {
      style = doc.createElement("style");
      style.id = "site-theme-font-face";
      doc.head.appendChild(style);
    }
    const blocks = [];
    (typography?.fonts || []).forEach((font) => {
      if (font.source !== "file") return;
      const family = font.family || font.label || font.id;
      const files = font._previewFiles || font.files || {};
      Object.entries(files).forEach(([weight, src]) => {
        if (!src) return;
        const url = font._previewUrls?.[weight] || src;
        const ext = String(url).split(".").pop().split("?")[0].toLowerCase();
        const fmt = ext === "woff" ? "woff" : ext === "ttf" ? "truetype" : "woff2";
        blocks.push(
          `@font-face{font-family:"${family}";src:url("${url}") format("${fmt}");font-weight:${weight};font-style:normal;font-display:swap;}`
        );
      });
    });
    style.textContent = blocks.join("\n");
  }

  function roleFamily(typography, role) {
    const fontId = role?.fontId || typography?.defaultFontId || "atkinson";
    return familyCss(fontById(typography, fontId)) || GOOGLE_BUILTINS.atkinson.css;
  }

  function applyRoleVars(root, prefix, role, typography) {
    if (!role) return;
    const cssPrefix = ROLE_CSS[prefix] || prefix;
    const GU = window.GradientUtils;
    setVar(root, `--type-${cssPrefix}-font`, roleFamily(typography, role));
    if (GU) {
      GU.migrateFill(role);
      if (role.fillMode === "gradient") {
        setVar(root, `--type-${cssPrefix}-color`, "transparent");
        setVar(
          root,
          `--type-${cssPrefix}-fill`,
          GU.linearGradientCss(role.gradient, role.color, GU.fillOpacity(role))
        );
      } else {
        setVar(root, `--type-${cssPrefix}-color`, rgba(role.color || "#e8ecf4", role.colorOpacity ?? 1));
        root.style.removeProperty(`--type-${cssPrefix}-fill`);
      }
    } else {
      setVar(root, `--type-${cssPrefix}-color`, rgba(role.color || "#e8ecf4", role.colorOpacity ?? 1));
    }
    if (role.fontSize != null) setVar(root, `--type-${cssPrefix}-size`, role.fontSize + "px");
    if (role.fontWeight != null) setVar(root, `--type-${cssPrefix}-weight`, String(role.fontWeight));
    if (role.lineHeight != null) setVar(root, `--type-${cssPrefix}-line-height`, String(role.lineHeight));
    if (role.letterSpacing != null) setVar(root, `--type-${cssPrefix}-letter-spacing`, role.letterSpacing);
    if (role.textTransform != null) setVar(root, `--type-${cssPrefix}-transform`, role.textTransform);
  }

  function setVar(root, name, value) {
    if (value != null && value !== "") root.style.setProperty(name, value);
  }

  function applyTypography(data, doc) {
    const typography = data?.typography;
    if (!typography) return;
    const root = doc.documentElement;
    injectGoogleFonts(doc, typography);
    injectFileFonts(doc, typography);

    const defaultFont = fontById(typography, typography.defaultFontId || "atkinson");
    setVar(root, "--font", familyCss(defaultFont) || GOOGLE_BUILTINS.atkinson.css);

    Object.keys(ROLE_DEFAULTS).forEach((key) => {
      applyRoleVars(root, key, typography.roles?.[key] || ROLE_DEFAULTS[key], typography);
    });

    const r = typography.roles || {};
    setVar(root, "--page-eyebrow-color", rgba(r.pageEyebrow?.color || "#c8d2eb", r.pageEyebrow?.colorOpacity ?? 0.5));
    setVar(root, "--page-eyebrow-size", (r.pageEyebrow?.fontSize || 11) + "px");
    setVar(root, "--page-eyebrow-weight", String(r.pageEyebrow?.fontWeight || 600));
    setVar(root, "--page-main-color", rgba(r.pageMain?.color || "#f4f6fc", r.pageMain?.colorOpacity ?? 1));
    setVar(root, "--page-main-size", (r.pageMain?.fontSize || 38) + "px");
    setVar(root, "--page-main-weight", String(r.pageMain?.fontWeight || 600));
    setVar(root, "--page-accent-color", rgba(r.pageAccent?.color || "#dce4f5", r.pageAccent?.colorOpacity ?? 0.75));
    setVar(root, "--page-accent-size", (r.pageAccent?.fontSize || 26) + "px");
    setVar(root, "--page-accent-weight", String(r.pageAccent?.fontWeight || 400));
    setVar(root, "--vn-text", rgba(r.dialogueLine?.color || "#e8ecf4", r.dialogueLine?.colorOpacity ?? 1));
    setVar(root, "--vn-font-size", (r.dialogueLine?.fontSize || 20) + "px");
  }

  function migrateTypography(data) {
    const hadTypographyRoles = Boolean(
      data.typography?.roles && Object.keys(data.typography.roles).length > 0
    );
    const t = data.typography || defaultTypography();
    if (!t.fonts?.length) t.fonts = defaultTypography().fonts;
    if (!t.roles) t.roles = {};
    Object.keys(ROLE_DEFAULTS).forEach((key) => {
      if (!t.roles[key]) t.roles[key] = { ...ROLE_DEFAULTS[key] };
      else t.roles[key] = { ...ROLE_DEFAULTS[key], ...t.roles[key] };
    });

    const pt = data.pageTitles || {};
    if (pt.fontPreset && !t.defaultFontId) t.defaultFontId = pt.fontPreset === "" ? "atkinson" : pt.fontPreset;
    if (pt.fontFamily) {
      t.roles.body = t.roles.body || {};
      t.roles.body.fontId = t.roles.body.fontId || "custom-stack";
      if (!t.fonts.find((f) => f.id === "custom-stack")) {
        t.fonts.push({ id: "custom-stack", label: "Custom stack", source: "stack", family: pt.fontFamily.replace(/"/g, "") });
      }
    }

    /* Legacy style keys (pre-typography tab) — import once, never on every preview refresh. */
    if (!hadTypographyRoles) {
      if (pt.eyebrow) Object.assign(t.roles.pageEyebrow, pickType(pt.eyebrow));
      if (pt.main) Object.assign(t.roles.pageMain, pickType(pt.main));
      if (pt.accent) Object.assign(t.roles.pageAccent, pickType(pt.accent));

      const box = data.dialogue?.box;
      if (box?.textColor) {
        t.roles.dialogueLine.color = box.textColor;
        t.roles.dialogueLine.colorOpacity = 1;
      }
      if (box?.fontSize) t.roles.dialogueLine.fontSize = box.fontSize;

      const intro = data.intro?.line;
      if (intro?.color) {
        t.roles.introLine.color = intro.color;
        t.roles.introLine.colorOpacity = 1;
      }
      if (intro?.fontSize) t.roles.introLine.fontSize = intro.fontSize;
    }

    data.typography = t;
    const GU = typeof window !== "undefined" && window.GradientUtils;
    if (GU) Object.values(t.roles).forEach((role) => GU.migrateFill(role));
    return t;
  }

  function pickType(src) {
    const out = {};
    if (src.color != null) out.color = src.color;
    if (src.colorOpacity != null) out.colorOpacity = src.colorOpacity;
    if (src.fontSize != null) out.fontSize = src.fontSize;
    if (src.fontWeight != null) out.fontWeight = src.fontWeight;
    return out;
  }

  function stripUploadMeta(typography) {
    if (!typography?.fonts) return;
    typography.fonts.forEach((f) => {
      delete f._previewUrls;
      delete f._previewFiles;
      delete f._fileMap;
    });
  }

  return {
    ROLE_DEFAULTS,
    ROLE_CSS,
    ROLE_KEYS: Object.keys(ROLE_DEFAULTS),
    GOOGLE_BUILTINS,
    defaultTypography,
    applyTypography,
    migrateTypography,
    stripUploadMeta,
    fontById,
    familyCss,
    roleFamily,
    rgba,
  };
})();
