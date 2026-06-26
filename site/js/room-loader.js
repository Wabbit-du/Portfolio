/* Loads room/catalog.json — layer images, pixel hit tests, hover/active swaps. */
window.RoomLoader = (function () {
  let catalog = null;
  const alphaCache = new Map();
  const layerSrcCache = new Map();
  const ALPHA_MIN = 12;

  function preloadLayerSrc(src) {
    if (!src || layerSrcCache.has(src)) return;
    const pre = new Image();
    pre.decoding = "async";
    pre.src = src;
    layerSrcCache.set(src, pre);
  }

  function setLayerSrc(el, src) {
    if (!el || !src) return;
    if ((el.getAttribute("src") || "") === src) return;
    preloadLayerSrc(src);
    el.src = src;
  }

  function imgPath(layer, state) {
    const images = layer.images || {};
    if (state === "hover" && images.hover) return images.hover;
    if (state === "active" && images.active) return images.active;
    return images.default || "";
  }

  function applyLabelAnchor(hit, zone) {
    if (!hit || !zone) return;
    const cx = zone.left + zone.width / 2;
    const cy = zone.top + zone.height / 2;
    hit.style.left = cx + "%";
    hit.style.top = cy + "%";
    hit.style.width = "0";
    hit.style.height = "0";
    hit.style.transform = "none";
    hit.style.pointerEvents = "none";
  }

  function setLayerVisible(img, hit, visible) {
    if (img) {
      img.hidden = !visible;
      if (!visible) img.removeAttribute("src");
    }
    if (hit) hit.hidden = !visible;
  }

  function getAlphaCtx(img, cacheKey) {
    if (!img?.complete || !img.naturalWidth) return null;
    const src = img.currentSrc || img.src;
    const cached = alphaCache.get(cacheKey);
    if (cached && cached.src === src) return cached.ctx;

    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    alphaCache.set(cacheKey, { src, ctx });
    return ctx;
  }

  function sampleAlpha(ctx, x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= ctx.canvas.width || iy >= ctx.canvas.height) return 0;
    return ctx.getImageData(ix, iy, 1, 1).data[3];
  }

  function wireLayerImages(layer, img, hit) {
    if (!img) return;
    const def = imgPath(layer, "default");
    if (def) setLayerSrc(img, def);
    if (layer.transformOrigin) img.style.transformOrigin = layer.transformOrigin;

    const hoverSrc = imgPath(layer, "hover");
    const useHoverImg = Boolean(hoverSrc && hoverSrc !== def);

    const showDefault = () => {
      if (def) setLayerSrc(img, def);
      img.classList.remove("is-hover", "is-active");
      alphaCache.delete(layer.id);
    };
    const showHover = () => {
      if (useHoverImg) {
        setLayerSrc(img, hoverSrc);
        alphaCache.delete(layer.id);
      } else img.classList.add("is-hover");
    };

    if (hit && (layer.action === "navigate" || layer.action === "music")) {
      hit.addEventListener("mouseenter", () => {
        showHover();
        window.SiteSounds?.playLayerHover?.(layer.id);
      });
      hit.addEventListener("focus", () => {
        showHover();
        window.SiteSounds?.playLayerHover?.(layer.id);
      });
      hit.addEventListener("mouseleave", showDefault);
      hit.addEventListener("blur", showDefault);
    }

    img.addEventListener("load", () => alphaCache.delete(layer.id));
  }

  function wirePixelHits(stageEl, entries, stageW, stageH) {
    if (!stageEl || stageEl.dataset.pixelHits === "1") return;
    stageEl.dataset.pixelHits = "1";

    let activeHit = null;

    const stagePoint = (e) => {
      const rect = stageEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: ((e.clientX - rect.left) / rect.width) * stageW,
        y: ((e.clientY - rect.top) / rect.height) * stageH,
      };
    };

    const pointInZone = (pt, zone) => {
      if (!pt || !zone) return false;
      const x = (pt.x / stageW) * 100;
      const y = (pt.y / stageH) * 100;
      return (
        x >= zone.left &&
        x <= zone.left + zone.width &&
        y >= zone.top &&
        y <= zone.top + zone.height
      );
    };

    const findEntryAt = (pt) => {
      if (!pt) return null;
      for (let i = entries.length - 1; i >= 0; i--) {
        const entry = entries[i];
        if (entry.layer.action === "decor") continue;
        const ctx = getAlphaCtx(entry.img, entry.layer.id);
        if (ctx) {
          const a = sampleAlpha(ctx, pt.x, pt.y);
          if (a >= ALPHA_MIN) return entry;
          continue;
        }
        /* Fallback when art hasn't loaded or alpha sampling is unavailable. */
        if (pointInZone(pt, entry.layer.hit)) return entry;
      }
      return null;
    };

    const entryByHit = new Map();
    entries.forEach((e) => {
      if (e.hit) entryByHit.set(e.hit, e);
    });

    function setLayerHoverForHit(hit, hover) {
      const entry = entryByHit.get(hit);
      if (!entry?.img) return;
      const layer = entry.layer;
      const def = imgPath(layer, "default");
      const hoverSrc = imgPath(layer, "hover");
      if (layer.action === "character" && hoverSrc && hoverSrc !== def) {
        setLayerSrc(entry.img, hover ? hoverSrc : def);
        return;
      }
      if (layer.action === "cat" || layer.action === "character") {
        entry.img.classList.toggle("is-hover", hover);
      }
    }

    const setActiveHit = (nextHit) => {
      if (nextHit === activeHit) return;
      if (activeHit) {
        activeHit.classList.remove("is-active");
        setLayerHoverForHit(activeHit, false);
        activeHit.dispatchEvent(new MouseEvent("mouseleave", { bubbles: true }));
      }
      activeHit = nextHit;
      if (activeHit) {
        setLayerHoverForHit(activeHit, true);
        activeHit.classList.add("is-active");
        activeHit.dispatchEvent(new MouseEvent("mouseenter", { bubbles: true }));
      }
      stageEl.style.cursor = activeHit ? "pointer" : "";
    };

    stageEl.addEventListener(
      "mousemove",
      (e) => {
        const entry = findEntryAt(stagePoint(e));
        setActiveHit(entry?.hit || null);
      },
      { passive: true }
    );

    stageEl.addEventListener(
      "mouseleave",
      () => {
        setActiveHit(null);
      },
      { passive: true }
    );

    stageEl.addEventListener("click", (e) => {
      const entry = findEntryAt(stagePoint(e));
      if (!entry?.hit) return;
      e.stopPropagation();
      const layer = entry.layer;
      if (layer.go && layer.action === "navigate") {
        window.SiteSounds?.playLayerClick?.(layer.id);
        window.Site?.go?.(layer.go);
        return;
      }
      entry.hit.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
  }

  async function load() {
    try {
      catalog = window.Site?.fetchJson
        ? await Site.fetchJson("room/catalog.json")
        : await (async () => {
            const res = await fetch("room/catalog.json", { cache: "no-store" });
            if (!res.ok) return null;
            return res.json();
          })();
      if (!catalog) return null;
    } catch (_) {
      return null;
    }
    if (!catalog?.layers?.length) return catalog;

    const stageW = catalog.stage?.width || 1920;
    const stageH = catalog.stage?.height || 1080;
    const pixelEntries = [];
    let hasArt = false;

    catalog.layers
      .slice()
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .forEach((layer) => {
        const images = layer.images || {};
        preloadLayerSrc(images.default);
        preloadLayerSrc(images.hover);
        preloadLayerSrc(images.active);
      });

    catalog.layers
      .slice()
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .forEach((layer) => {
        const img = document.getElementById(layer.layerId);
        const hit =
          layer.hitClass
            ? document.querySelector("." + layer.hitClass) ||
              document.querySelector(`[data-layer="${layer.layerId}"]`)
            : null;
        const visible = layer.visible !== false;

        if (!visible) {
          setLayerVisible(img, hit, false);
          return;
        }

        if (img) {
          img.removeAttribute("width");
          img.removeAttribute("height");
          const warnSize = () => {
            if (
              img.naturalWidth &&
              img.naturalHeight &&
              (img.naturalWidth !== stageW || img.naturalHeight !== stageH)
            ) {
              console.warn(
                `Room layer "${layer.id}" is ${img.naturalWidth}×${img.naturalHeight}; expected ${stageW}×${stageH}. Re-export at full stage size so layers align.`
              );
            }
          };
          if (img.complete) warnSize();
          else img.addEventListener("load", warnSize, { once: true });
        }

        if (layer.action === "decor") {
          if (img) {
            const def = imgPath(layer, "default");
            if (def) {
              preloadLayerSrc(def);
              setLayerSrc(img, def);
            }
            img.hidden = false;
            hasArt = true;
            if (layer.id === "base") document.body.classList.add("room-has-art");
            if (layer.id !== "base") {
              pixelEntries.push({ layer, img, hit: null });
            }
          }
          return;
        }

        if (hit) {
          applyLabelAnchor(hit, layer.hit);
          setLayerVisible(img, hit, true);
          if (img) hasArt = true;
          if (layer.label) {
            let label = hit.querySelector(".hit__label");
            if (!label) {
              label = document.createElement("span");
              label.className = "hit__label";
              hit.appendChild(label);
            }
            label.textContent = layer.label;
          }
          if (layer.go && layer.action === "navigate") {
            hit.dataset.go = layer.go;
            hit.addEventListener("click", () => {
              window.SiteSounds?.playLayerClick?.(layer.id);
              window.Site?.go?.(layer.go);
            });
          }
          pixelEntries.push({ layer, img, hit });
        }
        wireLayerImages(layer, img, hit);
      });

    if (hasArt) document.body.classList.add("room-has-art");

    const stageEl = document.getElementById("stage");
    const startPixelHits = () => wirePixelHits(stageEl, pixelEntries, stageW, stageH);

    if (stageEl) {
      const imgs = pixelEntries.map((e) => e.img).filter(Boolean);
      Promise.race([
        Promise.all(
          imgs.map(
            (img) =>
              new Promise((resolve) => {
                if (img.complete && img.naturalWidth) resolve();
                else {
                  img.addEventListener("load", resolve, { once: true });
                  img.addEventListener("error", resolve, { once: true });
                }
              })
          )
        ),
        new Promise((resolve) => window.setTimeout(resolve, 2500)),
      ]).then(startPixelHits);
    }

    window.RoomCatalog = catalog;
    return catalog;
  }

  function getLayer(id) {
    return catalog?.layers?.find((l) => l.id === id) || null;
  }

  function getImage(id, state) {
    const layer = getLayer(id);
    return layer ? imgPath(layer, state || "default") : "";
  }

  return { load, getLayer, getImage, imgPath };
})();
