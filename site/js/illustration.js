/* Illustration gallery:
   - packed "tetris" tiles (each keeps its original aspect ratio, scaled to its row)
   - the strip is draggable / scrollable horizontally
   - single click  -> scrollable info tooltip (title + description)
   - double click  -> zoom + drag lightbox
*/
(function () {
  Site.initEnter();

  const wrap = document.getElementById("gallery-wrap");
  const inner = document.getElementById("gallery-inner");
  const promptEl = document.getElementById("gallery-prompt");
  const loadingEl = document.getElementById("gallery-loading");
  const emptyEl = document.getElementById("gallery-empty");

  let items = []; // { src, title, description, ar, ok }
  let placed = []; // same + { el, x, y, w, h }
  let totalWidth = 0;
  let panX = 0;

  const esc = (s) => Site.escapeHtml(s);
  const escA = (s) => Site.escapeAttr(s);

  /* ---------- load + preload ---------- */
  async function loadItems() {
    let data = null;
    try { data = await Site.load("illustrations/catalog.json"); } catch (_) {}
    let arr = (data && Array.isArray(data.items)) ? data.items : [];
    arr = arr
      .filter(Boolean)
      .slice()
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return arr.map((it) => ({
      src: it.image || it.src || "",
      title: it.title || it.name || "",
      description: it.description || it.caption || it.text || it.body || "",
    }));
  }

  function preloadOne(it) {
    return new Promise((resolve) => {
      if (!it.src) {
        resolve({ ...it, ar: 1.4, ok: false });
        return;
      }
      const img = new Image();
      img.decoding = "async";
      img.onload = () =>
        resolve({ ...it, ar: img.naturalWidth / img.naturalHeight || 1.4, ok: true });
      img.onerror = () => resolve({ ...it, ar: 1.4, ok: false });
      img.src = it.src;
    });
  }

  async function preload(list, batchSize = 2) {
    const out = [];
    for (let i = 0; i < list.length; i += batchSize) {
      const chunk = list.slice(i, i + batchSize);
      out.push(...(await Promise.all(chunk.map(preloadOne))));
      if (i + batchSize < list.length) {
        await new Promise((resolve) => {
          if ("requestIdleCallback" in window) requestIdleCallback(resolve, { timeout: 200 });
          else setTimeout(resolve, 16);
        });
      }
    }
    return out;
  }

  /* ---------- packed layout ---------- */
  function layoutConsts() {
    const h = wrap?.clientHeight || 400;
    const w = window.innerWidth;
    return {
      GUTTER: Math.round(Math.max(8, Math.min(16, w * 0.018))),
      EDGE_PAD: Math.round(Math.max(16, Math.min(48, w * 0.035))),
      MAX_ROW_H: Math.round(Math.max(110, Math.min(280, h * 0.44))),
    };
  }

  function rowCount(availH, maxRowH) {
    // smallest number of rows (1..4) that keeps each tile <= MAX_ROW_H tall
    let rows = Math.ceil(availH / maxRowH);
    rows = Math.max(1, Math.min(4, rows));
    if (items.length < rows) rows = Math.max(1, items.length);
    return rows;
  }

  function buildLayout() {
    inner.innerHTML = "";
    placed = [];
    if (!items.length) return;

    const { GUTTER, EDGE_PAD, MAX_ROW_H } = layoutConsts();
    const availH = wrap.clientHeight;
    const rows = rowCount(availH, MAX_ROW_H);
    const rowH = (availH - GUTTER * (rows - 1)) / rows;
    const cursors = new Array(rows).fill(EDGE_PAD);

    placed = items.map((it, i) => {
      const minTile = Math.max(64, Math.min(96, Math.round(window.innerWidth * 0.2)));
      const w = Math.max(minTile, Math.round(rowH * it.ar));
      // drop into the shortest row so the strip stays tightly packed
      let r = 0;
      for (let k = 1; k < rows; k++) if (cursors[k] < cursors[r]) r = k;
      const x = cursors[r];
      const y = Math.round(r * (rowH + GUTTER));
      cursors[r] += w + GUTTER;

      const el = document.createElement("button");
      el.type = "button";
      el.className = "art" + (it.ok ? "" : " art--missing");
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.width = w + "px";
      el.style.height = Math.round(rowH) + "px";
      el.dataset.i = String(i);
      el.setAttribute("aria-label", it.title || "Illustration " + (i + 1));

      const hasInfo = it.title || it.description;
      el.innerHTML = it.ok
        ? `<img src="${escA(it.src)}" alt="${escA(it.title)}" draggable="false" decoding="async" loading="lazy">` +
          (hasInfo ? `<span class="art__dot" aria-hidden="true">i</span>` : "")
        : `<span class="art__missing">image missing</span>`;

      inner.appendChild(el);
      // staggered fade-in
      requestAnimationFrame(() => setTimeout(() => el.classList.add("is-in"), i * 35));
      return { ...it, el, x, y, w, h: rowH };
    });

    totalWidth = Math.max(...cursors) - GUTTER + EDGE_PAD;
    inner.style.width = totalWidth + "px";
    inner.style.height = availH + "px";

    clampPan();
    applyPan();
  }

  /* ---------- horizontal panning ---------- */
  function maxPan() {
    return Math.min(0, wrap.clientWidth - totalWidth);
  }
  function clampPan() {
    if (panX > 0) panX = 0;
    const min = maxPan();
    if (panX < min) panX = min;
  }
  function applyPan() {
    inner.style.transform = `translateX(${panX}px)`;
  }

  let down = false, moved = false, movedFar = false, startX = 0, startPan = 0;

  // NOTE: no pointer capture here — capturing on the wrap would make click/
  // dblclick fire on the wrap instead of the image tile, breaking the tooltip
  // and the lightbox. We track the drag on window instead.
  wrap.addEventListener("pointerdown", (e) => {
    down = true;
    moved = false;
    movedFar = false;
    startX = e.clientX;
    startPan = panX;
    wrap.classList.add("is-grabbing");
  });
  window.addEventListener("pointermove", (e) => {
    if (!down) return;
    const d = e.clientX - startX;
    if (Math.abs(d) > 3) moved = true;
    if (Math.abs(d) > 6) { movedFar = true; hideTip(); }
    panX = startPan + d;
    clampPan();
    applyPan();
  });
  function endDrag() {
    if (!down) return;
    down = false;
    wrap.classList.remove("is-grabbing");
  }
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  // trackpad / wheel -> horizontal
  wrap.addEventListener(
    "wheel",
    (e) => {
      if (totalWidth <= wrap.clientWidth) return;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      panX -= d;
      clampPan();
      applyPan();
      hideTip();
      e.preventDefault();
    },
    { passive: false }
  );

  /* ---------- click (info) vs double-click (zoom) ----------
     We detect the double-click ourselves instead of relying on the native
     "dblclick" event, because the single-click tooltip could otherwise appear
     between the two clicks and swallow the second one. */
  const DOUBLE_MS = 350; // window to count two clicks as a double-click
  let tipTimer = null;
  let lastClickI = -1;
  let lastClickT = 0;

  inner.addEventListener("click", (e) => {
    if (movedFar) { movedFar = false; return; } // that was a drag, not a click
    const btn = e.target.closest(".art");
    if (!btn) { hideTip(); return; }

    const i = Number(btn.dataset.i);
    const now = Date.now();

    // second click on the same tile within the window -> open the lightbox
    if (i === lastClickI && now - lastClickT < DOUBLE_MS) {
      if (tipTimer) { clearTimeout(tipTimer); tipTimer = null; }
      lastClickI = -1;
      lastClickT = 0;
      hideTip();
      openImageBox(i);
      return;
    }

    // first click -> wait briefly; if no second click, show the info tooltip
    lastClickI = i;
    lastClickT = now;
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = setTimeout(() => {
      tipTimer = null;
      SiteSounds?.play?.("gallery.tile.select");
      showTip(i, btn);
    }, DOUBLE_MS);
  });

  // double-clicking the inner background (not a tile) shouldn't select text
  inner.addEventListener("dblclick", (e) => {
    if (e.target.closest(".art")) e.preventDefault();
  });

  /* ---------- info tooltip ---------- */
  const tip = document.getElementById("art-tip");
  const tipTitle = document.getElementById("art-tip-title");
  const tipDesc = document.getElementById("art-tip-desc");
  const tipHint = tip.querySelector(".art-tip__hint");

  const TIP_W = 280;
  const TIP_H = 220;
  const TIP_GAP = 14;

  function showTip(i, btn) {
    const it = placed[i];
    if (!it) return;
    if (!it.title && !it.description) { hideTip(); return; }

    tipTitle.textContent = it.title || "Untitled";
    tipDesc.textContent = it.description || "";
    tipDesc.scrollTop = 0;
    if (tipHint) tipHint.style.display = it.ok ? "" : "none";

    tip.classList.add("open");
    tip.setAttribute("aria-hidden", "false");
    SiteSounds?.play?.("gallery.tile.info");

    const r = btn.getBoundingClientRect();
    const margin = 12;

    // always to the right of the tile, vertically centred on it
    let left = r.right + TIP_GAP;
    let top = r.top + (r.height - TIP_H) / 2;

    // keep on screen without jumping to another side of the image
    if (left + TIP_W > window.innerWidth - margin) {
      left = window.innerWidth - TIP_W - margin;
    }
    if (left < margin) left = margin;
    top = Math.max(margin, Math.min(top, window.innerHeight - TIP_H - margin));

    tip.style.left = Math.round(left) + "px";
    tip.style.top = Math.round(top) + "px";
  }
  function hideTip() {
    tip.classList.remove("open");
    tip.setAttribute("aria-hidden", "true");
  }
  document.getElementById("art-tip-close").addEventListener("click", hideTip);
  tip.addEventListener("pointerdown", (e) => e.stopPropagation());

  /* ---------- zoom + drag lightbox ---------- */
  const box = document.getElementById("imgbox");
  const stageEl = document.getElementById("imgbox-stage");
  const imgEl = document.getElementById("imgbox-img");
  const missingEl = document.getElementById("imgbox-missing");
  let scale = 1, tx = 0, ty = 0;

  function applyTransform() {
    imgEl.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(${scale})`;
  }
  function lightboxAvail() {
    const pad = 56;
    return {
      w: Math.max(200, stageEl.clientWidth - pad),
      h: Math.max(200, stageEl.clientHeight - pad),
    };
  }
  function fitImage() {
    const iw = imgEl.naturalWidth, ih = imgEl.naturalHeight;
    if (!iw || !ih) return;
    scale = 1; tx = 0; ty = 0;
    const { w: aw, h: ah } = lightboxAvail();
    const fit = Math.min(aw / iw, ah / ih);
    imgEl.style.width = Math.round(iw * fit) + "px";
    imgEl.style.height = Math.round(ih * fit) + "px";
    applyTransform();
  }
  function whenImageReady(cb) {
    if (imgEl.complete && imgEl.naturalWidth > 0) { requestAnimationFrame(cb); return; }
    imgEl.onload = () => { imgEl.onload = null; cb(); };
  }
  function openImageBox(i) {
    const c = placed[i];
    if (!c) return;
    box.classList.add("open");
    box.setAttribute("aria-hidden", "false");
    SiteSounds?.play?.("gallery.lightbox.open");
    SiteHistory.push(() => closeImageBox(true));

    // missing file: show a placeholder so the interaction is still verifiable
    if (!c.src || !c.ok) {
      imgEl.style.display = "none";
      imgEl.removeAttribute("src");
      missingEl.hidden = false;
      return;
    }

    imgEl.style.display = "";
    missingEl.hidden = true;
    imgEl.removeAttribute("width");
    imgEl.removeAttribute("height");
    imgEl.src = c.src;
    imgEl.alt = c.title || "";
    whenImageReady(() => { fitImage(); requestAnimationFrame(fitImage); });
  }
  function closeImageBox(fromHistory) {
    if (!box.classList.contains("open")) return;
    if (!fromHistory) {
      SiteHistory.dismiss();
      return;
    }
    SiteSounds?.play?.("gallery.lightbox.close");
    box.classList.remove("open");
    box.setAttribute("aria-hidden", "true");
  }
  function zoomAt(factor, px, py) {
    const rect = stageEl.getBoundingClientRect();
    const cx = (px == null ? rect.width / 2 : px - rect.left) - rect.width / 2;
    const cy = (py == null ? rect.height / 2 : py - rect.top) - rect.height / 2;
    const imgX = (cx - tx) / scale;
    const imgY = (cy - ty) / scale;
    scale = Math.min(6, Math.max(0.4, scale * factor));
    tx = cx - imgX * scale;
    ty = cy - imgY * scale;
    applyTransform();
  }
  document.getElementById("zoom-in").addEventListener("click", () => {
    SiteSounds?.play?.("gallery.zoom.in");
    zoomAt(1.25);
  });
  document.getElementById("zoom-out").addEventListener("click", () => {
    SiteSounds?.play?.("gallery.zoom.out");
    zoomAt(0.8);
  });
  document.getElementById("zoom-reset").addEventListener("click", () => {
    SiteSounds?.play?.("gallery.zoom.reset");
    fitImage();
  });
  document.getElementById("imgbox-back").addEventListener("click", closeImageBox);
  stageEl.addEventListener(
    "wheel",
    (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX, e.clientY); },
    { passive: false }
  );
  let panning = false, psx = 0, psy = 0, ptx = 0, pty = 0;
  stageEl.addEventListener("pointerdown", (e) => {
    panning = true; psx = e.clientX; psy = e.clientY; ptx = tx; pty = ty;
    stageEl.classList.add("grabbing");
    stageEl.setPointerCapture(e.pointerId);
  });
  stageEl.addEventListener("pointermove", (e) => {
    if (!panning) return;
    tx = ptx + (e.clientX - psx);
    ty = pty + (e.clientY - psy);
    applyTransform();
  });
  stageEl.addEventListener("pointerup", () => { panning = false; stageEl.classList.remove("grabbing"); });
  box.addEventListener("click", (e) => { if (e.target === box) closeImageBox(); });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (box.classList.contains("open")) closeImageBox();
    else hideTip();
  });

  /* ---------- resize ---------- */
  let resizeT = null;
  function onLayoutChange() {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      hideTip();
      buildLayout();
      if (box.classList.contains("open")) fitImage();
    }, 120);
  }

  window.addEventListener("resize", onLayoutChange);
  window.addEventListener("site:layout", onLayoutChange);

  /* ---------- boot ---------- */
  (async function () {
    const list = await loadItems();
    if (!list.length) {
      loadingEl.hidden = true;
      emptyEl.hidden = false;
      return;
    }
    items = await preload(list);
    loadingEl.hidden = true;
    promptEl.hidden = false;
    buildLayout();
  })();
})();
