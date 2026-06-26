/* Project page: match-and-move arrival, card-stack gallery, zoomable image lightbox */
(function () {
  const STAR_ICON = "content/images/sky/star.png";
  const page = document.getElementById("page");
  const titleEl = document.getElementById("proj-title");
  const starEl = document.getElementById("proj-star");
  const galleryEl = document.getElementById("gallery");
  const descBody = document.getElementById("desc-body");

  function qid() {
    return new URLSearchParams(location.search).get("id") || "";
  }

  // normalise a project's cards (supports old "gallery" string arrays)
  function getCards(p) {
    if (Array.isArray(p.cards) && p.cards.length) {
      return p.cards.map((c) => (typeof c === "string" ? { src: c, title: "", description: "" } : c));
    }
    if (Array.isArray(p.gallery)) {
      return p.gallery.map((s) => ({ src: s, title: "", description: "" }));
    }
    return [];
  }

  // ---------- card-stack gallery ----------
  function buildGallery(cards) {
    if (!cards.length) {
      galleryEl.innerHTML = `<p class="gallery__empty">No images yet — add them in the admin.</p>`;
      return;
    }

    const stack = document.createElement("div");
    stack.className = "card-stack";
    stack.innerHTML = `<span class="gallery__hint">drag to flip · click to enlarge</span>`;

    const cardEls = cards.map((c, i) => {
      const el = document.createElement("div");
      el.className = "card";
      el.dataset.i = i;
      const inner = c.src
        ? `<img src="${escAttr(c.src)}" alt="${escAttr(c.title || "")}"
              onerror="this.parentNode.innerHTML='<div class=\\'card__placeholder\\'>image missing</div>'">`
        : `<div class="card__placeholder">add an image<br>in the admin</div>`;
      const cap = c.title || c.description
        ? `<div class="card__cap">${c.title ? "<strong>" + escHtml(c.title) + "</strong>" : ""}${c.description ? "<br>" + escHtml(c.description) : ""}</div>`
        : "";
      el.innerHTML = inner + cap;
      stack.appendChild(el);
      return el;
    });

    const countWrap = document.createElement("div");
    countWrap.className = "gallery__count-wrap";
    countWrap.innerHTML = `<span class="gallery__count" id="g-count"></span>`;
    stack.appendChild(countWrap);

    galleryEl.innerHTML = "";
    galleryEl.appendChild(stack);

    const n = cards.length;
    let current = 0;
    const countEl = countWrap.querySelector("#g-count");

    function layout(dragDx) {
      cardEls.forEach((el, i) => {
        const rel = (i - current + n) % n;
        el.classList.toggle("is-front", rel === 0);
        if (rel === 0) {
          el.style.zIndex = 100;
          if (dragDx != null) {
            el.style.transition = "none";
            el.style.transform = `translateX(${dragDx}px) rotate(${dragDx * 0.03}deg)`;
          } else {
            el.style.transition = "";
            el.style.transform = "translateX(0) rotate(0deg)";
          }
          el.style.opacity = "1";
        } else if (rel <= 3) {
          el.style.transition = "";
          el.style.zIndex = 100 - rel;
          el.style.transform = `translate(${rel * 14}px, ${rel * -10}px) scale(${1 - rel * 0.05}) rotate(${rel * 2.5}deg)`;
          el.style.opacity = "1";
        } else {
          el.style.transition = "";
          el.style.zIndex = 0;
          el.style.transform = `translate(48px, -34px) scale(0.82)`;
          el.style.opacity = "0";
        }
      });
      countEl.textContent = `${current + 1} / ${n}`;
    }

    function go(dir) { current = (current + dir + n) % n; layout(); }

    // drag the front card; click (no drag) opens the lightbox
    let down = false, moved = false, startX = 0, dx = 0;
    stack.addEventListener("pointerdown", (e) => {
      const front = cardEls[current];
      if (!e.target.closest(".card")) return;
      // only the visually front card initiates a drag
      if (e.target.closest(".card") !== front) return;
      down = true; moved = false; startX = e.clientX; dx = 0;
      front.setPointerCapture(e.pointerId);
    });
    stack.addEventListener("pointermove", (e) => {
      if (!down) return;
      dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      layout(dx);
    });
    stack.addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      const threshold = 70;
      if (dx <= -threshold) { SiteSounds?.playFirst?.(["project.card.flip", "gallery.card.flip"]); go(1); }
      else if (dx >= threshold) { SiteSounds?.playFirst?.(["project.card.flip", "gallery.card.flip"]); go(-1); }
      else if (!moved) openImageBox(cards, current);
      else layout();
    });

    layout();
  }

  // ---------- zoomable image lightbox ----------
  const box = document.getElementById("imgbox");
  const stageEl = document.getElementById("imgbox-stage");
  const imgEl = document.getElementById("imgbox-img");
  let scale = 1, tx = 0, ty = 0;
  let boxCards = [], boxIndex = 0;

  function applyTransform() {
    imgEl.style.transform =
      `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(${scale})`;
  }

  /** Space for the image (full overlay minus caption + UI chrome). */
  function lightboxAvail() {
    const pad = 56;
    return {
      w: Math.max(200, stageEl.clientWidth - pad),
      h: Math.max(200, stageEl.clientHeight - pad),
    };
  }

  /** Fit the whole image in view — same aspect ratio, nothing cropped. */
  function fitImage() {
    const iw = imgEl.naturalWidth;
    const ih = imgEl.naturalHeight;
    if (!iw || !ih) return;

    scale = 1;
    tx = 0;
    ty = 0;
    const { w: aw, h: ah } = lightboxAvail();
    const fit = Math.min(aw / iw, ah / ih); /* scale down only if needed to fit screen */
    imgEl.style.width = Math.round(iw * fit) + "px";
    imgEl.style.height = Math.round(ih * fit) + "px";
    imgEl.style.objectFit = "contain";
    applyTransform();
  }

  function whenImageReady(cb) {
    if (imgEl.complete && imgEl.naturalWidth > 0) {
      requestAnimationFrame(cb);
      return;
    }
    imgEl.onload = () => {
      imgEl.onload = null;
      cb();
    };
  }

  function openImageBox(cards, index) {
    boxCards = cards;
    boxIndex = index;
    const c = cards[index];
    if (!c || !c.src) return;
    box.classList.add("open");
    box.setAttribute("aria-hidden", "false");
    SiteSounds?.play?.("gallery.lightbox.open");
    SiteHistory.push(() => closeImageBox(true));
    imgEl.removeAttribute("width");
    imgEl.removeAttribute("height");
    imgEl.src = c.src;
    whenImageReady(() => {
      fitImage();
      requestAnimationFrame(fitImage);
    });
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

  stageEl.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX, e.clientY);
  }, { passive: false });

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
    if (e.key === "Escape" && box.classList.contains("open")) closeImageBox();
  });
  window.addEventListener("resize", () => { if (box.classList.contains("open")) fitImage(); });

  // ---------- match-and-move arrival ----------
  function playArrival() {
    let info = null;
    try { info = JSON.parse(sessionStorage.getItem("skyStar") || "null"); } catch (_) {}
    sessionStorage.removeItem("skyStar");

    const target = starEl.getBoundingClientRect();

    if (!info || info.id !== qid()) {
      // no transition data — just fade in
      requestAnimationFrame(() => { page.classList.remove("is-arriving"); page.classList.add("reveal"); });
      return;
    }

    SiteSounds?.play?.("project.star.arrive");
    const fly = document.createElement("img");
    fly.className = "fly-star";
    fly.src = STAR_ICON;
    fly.style.left = info.x + "px";
    fly.style.top = info.y + "px";
    fly.style.width = info.w + "px";
    fly.style.height = info.h + "px";
    document.body.appendChild(fly);
    starEl.style.opacity = "0";

    // force reflow so the start position registers before we animate
    void fly.offsetWidth;

    requestAnimationFrame(() => {
      fly.style.left = target.left + "px";
      fly.style.top = target.top + "px";
      fly.style.width = target.width + "px";
      fly.style.height = target.height + "px";
    });

    let done = false;
    const finish = () => {
      if (done) return; done = true;
      starEl.style.opacity = "";
      fly.remove();
      page.classList.remove("is-arriving");
      page.classList.add("reveal");
    };
    fly.addEventListener("transitionend", finish, { once: true });
    setTimeout(finish, 800);
  }

  // ---------- boot ----------
  (async function () {
    let projects = [];
    try {
      const data = await Site.load("content/worldbuilding.json");
      if (Array.isArray(data.projects)) projects = data.projects;
    } catch (_) {}

    const p = projects.find((x) => x.id === qid()) || projects[0];
    if (!p) {
      titleEl.textContent = "Project not found";
      descBody.textContent = "This project doesn't exist yet. Add it in the night sky admin.";
      page.classList.remove("is-arriving"); page.classList.add("reveal");
      return;
    }

    document.title = (p.title || "Project") + " — Worldbuilding";
    titleEl.textContent = p.title || p.id;
    descBody.textContent = p.description || "";
    buildGallery(getCards(p));
    playArrival();
  })();

  function escHtml(s) { const d = document.createElement("div"); d.textContent = s == null ? "" : s; return d.innerHTML; }
  function escAttr(s) { return String(s == null ? "" : s).replace(/"/g, "&quot;"); }
})();
