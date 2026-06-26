/* Shared linear-gradient helpers — live site + theme admin preview. */

window.GradientUtils = (function () {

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



  function defaultStops(color) {

    const c = color || "#101522";

    return [

      { position: 0, color: c, opacity: 1 },

      { position: 100, color: c, opacity: 1 },

    ];

  }



  /* Unified colour model: gradient stops are colour-only; obj.opacity is the

     single wash opacity applied uniformly over textures or solid fills. */

  function normalizeGradient(g, fallbackColor, fallbackOpacity) {

    if (!g || !Array.isArray(g.stops) || g.stops.length < 1) {

      return { angle: 180, stops: defaultStops(fallbackColor) };

    }

    const stops = g.stops

      .map((s) => ({

        position: Math.max(0, Math.min(100, Number(s.position) || 0)),

        color: s.color || fallbackColor || "#101522",

        opacity: 1,

      }))

      .sort((a, b) => a.position - b.position);

    return { angle: Number(g.angle) || 180, stops };

  }



  function fillOpacity(obj) {

    return obj?.colorOpacity ?? obj?.opacity ?? 1;

  }



  function migrateFill(obj) {

    if (!obj) return obj;

    const op = fillOpacity(obj);

    if (

      obj.gradient &&

      obj.gradient !== true &&

      Array.isArray(obj.gradient.stops) &&

      obj.gradient.stops.length >= 1

    ) {

      obj.fillMode = "gradient";

      obj.gradient = normalizeGradient(obj.gradient, obj.color, op);

      return obj;

    }

    obj.fillMode = "gradient";

    obj.gradient = {

      angle: 180,

      stops: [{ position: 50, color: obj.color || "#101522", opacity: 1 }],

    };

    return obj;

  }



  function linearGradientCss(g, fallbackColor, fallbackOpacity) {

    const norm = normalizeGradient(g, fallbackColor, fallbackOpacity);

    const overall = Math.max(0, Math.min(1, Number(fallbackOpacity ?? 1)));

    let stops = norm.stops;

    if (stops.length === 1) {

      const s = stops[0];

      stops = [{ ...s, position: 0 }, { ...s, position: 100 }];

    }

    const parts = stops.map((s) => `${rgba(s.color, overall)} ${s.position}%`);

    return `linear-gradient(${norm.angle}deg, ${parts.join(", ")})`;

  }



  function fillBackground(obj) {

    if (!obj) return "";

    migrateFill(obj);

    return linearGradientCss(obj.gradient, obj.color, fillOpacity(obj));

  }



  /** Layer a texture image over a solid or gradient fill (valid CSS multi-background). */

  function textureLayer(surface, imgSrc) {

    if (!imgSrc) return "";

    const mode = surface.textureMode || "cover";

    const tx = Number(surface.textureX) || 0;

    const ty = Number(surface.textureY) || 0;

    const scale = Number(surface.textureScale) || 1;

    const pos = `${50 + tx}% ${50 + ty}%`;

    if (mode === "tile") {

      const tile = Math.max(40, Number(surface.textureTile) || 128);

      return `url(${JSON.stringify(imgSrc)}) ${pos} / ${tile}px ${tile}px repeat`;

    }

    const size =

      mode === "contain"

        ? `${Math.round(scale * 100)}% auto`

        : scale === 1

          ? "cover"

          : `${Math.round(scale * 100)}% auto`;

    return `url(${JSON.stringify(imgSrc)}) ${pos} / ${size} no-repeat`;

  }



  function backgroundWithTexture(surface, imgSrc) {

    if (!surface) return "";

    const base = fillBackground(surface);

    if (!imgSrc) return base;

    /* Fill on top, texture underneath — colour wash over pattern (matches admin canvas). */

    return `${base}, ${textureLayer(surface, imgSrc)}`;

  }



  function textFillStyle(obj) {

    migrateFill(obj);

    if (obj.fillMode === "gradient") {

      return {

        background: linearGradientCss(obj.gradient, obj.color, fillOpacity(obj)),

        WebkitBackgroundClip: "text",

        backgroundClip: "text",

        color: "transparent",

        WebkitTextFillColor: "transparent",

      };

    }

    return { color: rgba(obj.color || "#e8ecf4", fillOpacity(obj)) };

  }



  return {

    hexToRgb,

    rgba,

    fillOpacity,

    defaultStops,

    normalizeGradient,

    migrateFill,

    linearGradientCss,

    fillBackground,

    backgroundWithTexture,

    textureLayer,

    textFillStyle,

  };

})();


