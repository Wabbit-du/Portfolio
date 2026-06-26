/* Hobby projects — flat drawer; hover tooltip above object; click opens gallery.

   Image hobbies → polaroid rail. Writing (gallery: "text") → scrollable text blocks.

   Data: hobbies/catalog.json */

(function () {

  Site.initEnter();



  const well = document.getElementById("drawer-well");

  const loadingEl = document.getElementById("hobby-loading");

  const emptyEl = document.getElementById("hobby-empty");

  const promptEl = document.getElementById("hobby-prompt");



  const poldeck = document.getElementById("poldeck");

  const polRail = document.getElementById("poldeck-rail");

  const polTitle = document.getElementById("poldeck-title");

  const polEmpty = document.getElementById("poldeck-empty");



  const textdeck = document.getElementById("textdeck");

  const textRail = document.getElementById("textdeck-rail");

  const textTitle = document.getElementById("textdeck-title");

  const textEmpty = document.getElementById("textdeck-empty");



  const escA = (s) => Site.escapeAttr(s);

  const escH = (s) => Site.escapeHtml(s);



  let hobbies = [];



  function columnsFor(n, configured) {

    if (configured && configured > 0) return configured;

    if (n <= 1) return 1;

    if (n <= 4) return 2;

    if (n <= 6) return 3;

    return 4;

  }



  function isTextGallery(h) {

    return h && (h.gallery === "text" || h.id === "writing");

  }



  function getImages(h) {

    return Array.isArray(h.images) ? h.images : [];

  }



  function getTexts(h) {

    return Array.isArray(h.texts) ? h.texts : [];

  }



  function tooltipCopy(h) {

    const title = h.title || h.id || "Hobby";

    const desc = (h.description || "").trim();

    return { title, desc: desc || "Click to open the gallery." };

  }



  function buildDrawer(cols) {

    well.style.setProperty("--cols", String(cols));

    well.innerHTML = "";



    hobbies.forEach((h, i) => {

      const label = h.title || h.id || "Hobby";

      const tip = tooltipCopy(h);



      const btn = document.createElement("button");

      btn.type = "button";

      const col = i % cols;
      const tipLeft = cols > 1 && col < Math.ceil(cols / 2);

      btn.className = "compartment" + (tipLeft ? " compartment--tip-left" : " compartment--tip-right");

      btn.dataset.i = String(i);

      btn.setAttribute("aria-label", label + " — open gallery");



      const art = h.object

        ? `<div class="compartment__art"><img src="${escA(h.object)}" alt=""
            loading="lazy" decoding="async"

              onerror="this.closest('.compartment__art').outerHTML='<div class=\\'compartment__ph\\'>${escA(label)}</div>'"></div>`

        : `<div class="compartment__ph">${escH(label)}</div>`;



      btn.innerHTML =

        `<span class="hobby-tip" role="tooltip">` +

        `<strong class="hobby-tip__title">${escH(tip.title)}</strong>` +

        `<span class="hobby-tip__text">${escH(tip.desc)}</span>` +

        `</span>` +

        `<span class="compartment__inner">` +

        art +

        `</span>`;



      const on = () => btn.classList.add("is-hover");

      const off = () => btn.classList.remove("is-hover");

      btn.addEventListener("mouseenter", () => {
        on();
        SiteSounds?.play?.("multimedia.object.hover");
      });

      btn.addEventListener("mouseleave", off);

      btn.addEventListener("focus", on);

      btn.addEventListener("blur", off);

      btn.addEventListener("click", () => {
        SiteSounds?.play?.("multimedia.object.click");
        openGallery(i);
      });



      well.appendChild(btn);

    });

  }



  const ROT = [-4, 3, -2.5, 5, -5, 2];



  function openGallery(i) {
    if (isTextGallery(hobbies[i])) openTextDeck(i);
    else openImageDeck(i);
  }



  function openImageDeck(i) {
    SiteSounds?.playFirst?.(["multimedia.image-deck.open", "multimedia.deck.open"]);
    const h = hobbies[i];

    if (!h) return;

    polTitle.textContent = h.title || h.id || "Gallery";



    const imgs = getImages(h);

    polRail.innerHTML = "";

    polEmpty.hidden = imgs.length > 0;



    imgs.forEach((im, idx) => {

      const card = document.createElement("figure");

      card.className = "pol";

      card.style.setProperty("--rot", ROT[idx % ROT.length] + "deg");

      const src = im.src || im.image || "";

      const inner = src

        ? `<img src="${escA(src)}" alt="${escA(im.title || "")}"

             onerror="this.closest('.pol__img').innerHTML='<div class=\\'pol__img-ph\\'>image missing</div>'">`

        : `<div class="pol__img-ph">add an image</div>`;

      const capInner =
        (im.title ? "<strong>" + escH(im.title) + "</strong>" : "") +
        (im.details ? "<span>" + escH(im.details) + "</span>" : "");

      card.innerHTML =
        `<div class="pol__img">${inner}</div>` +
        `<figcaption class="pol__cap">${capInner}</figcaption>`;

      polRail.appendChild(card);

    });



    polRail.scrollLeft = 0;

    poldeck.classList.add("open");

    poldeck.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";
    SiteHistory.push(() => closeAll(true));

  }



  function openTextDeck(i) {
    SiteSounds?.playFirst?.(["multimedia.text-deck.open", "multimedia.deck.open"]);
    const h = hobbies[i];

    if (!h) return;

    textTitle.textContent = h.title || h.id || "Writing";



    const pieces = getTexts(h);

    textRail.innerHTML = "";

    textEmpty.hidden = pieces.length > 0;



    pieces.forEach((t) => {

      const block = document.createElement("article");

      block.className = "writ-block";

      const title = t.title ? `<h2 class="writ-block__title">${escH(t.title)}</h2>` : "";

      const meta = t.details ? `<p class="writ-block__meta">${escH(t.details)}</p>` : "";

      const body = (t.body || t.text || "").trim();

      block.innerHTML =

        title +

        meta +

        `<div class="writ-block__body">${body ? escH(body) : "<em>No text yet.</em>"}</div>`;

      textRail.appendChild(block);

    });



    textRail.scrollLeft = 0;

    textdeck.classList.add("open");

    textdeck.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";
    SiteHistory.push(() => closeAll(true));

  }



  function closeAll(fromHistory) {
    const wasOpen =
      poldeck.classList.contains("open") || textdeck.classList.contains("open");
    if (!wasOpen) return;
    if (!fromHistory) {
      SiteHistory.dismiss();
      return;
    }

    poldeck.classList.remove("open");

    poldeck.setAttribute("aria-hidden", "true");

    textdeck.classList.remove("open");

    textdeck.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";
    SiteSounds?.play?.("multimedia.deck.close");
  }



  document.getElementById("poldeck-back").addEventListener("click", closeAll);

  document.getElementById("textdeck-back").addEventListener("click", closeAll);

  poldeck.addEventListener("click", (e) => {

    if (e.target === poldeck) closeAll();

  });

  textdeck.addEventListener("click", (e) => {

    if (e.target === textdeck) closeAll();

  });

  document.addEventListener("keydown", (e) => {

    if (e.key === "Escape" && (poldeck.classList.contains("open") || textdeck.classList.contains("open"))) {

      closeAll();

    }

  });



  function wireRailDrag(rail, options = {}) {
    const { dragOnCards = false } = options;
    let down = false;
    let startX = 0;
    let startLeft = 0;
    let pointerId = null;

    function endDrag() {
      down = false;
      pointerId = null;
      rail.classList.remove("is-grabbing");
    }

    rail.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (!dragOnCards && e.target.closest(".pol, .writ-block")) return;

      down = true;
      pointerId = e.pointerId;
      startX = e.clientX;
      startLeft = rail.scrollLeft;
      rail.classList.add("is-grabbing");
      rail.setPointerCapture(e.pointerId);
    });

    rail.addEventListener("pointermove", (e) => {
      if (!down || e.pointerId !== pointerId) return;
      rail.scrollLeft = startLeft - (e.clientX - startX);
      e.preventDefault();
    });

    rail.addEventListener("pointerup", (e) => {
      if (!down || e.pointerId !== pointerId) return;
      try { rail.releasePointerCapture(e.pointerId); } catch (_) {}
      endDrag();
    });

    rail.addEventListener("pointercancel", (e) => {
      if (!down || e.pointerId !== pointerId) return;
      endDrag();
    });

    rail.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        if (rail.scrollWidth <= rail.clientWidth) return;
        rail.scrollLeft += e.deltaY;
        e.preventDefault();
      },
      { passive: false }
    );
  }

  wireRailDrag(polRail, { dragOnCards: true });
  wireRailDrag(textRail);



  (async function () {

    let data = null;

    try {
      data = await Site.load("hobbies/catalog.json");
    } catch (_) {}



    hobbies = (data && Array.isArray(data.hobbies) ? data.hobbies : [])

      .slice()

      .sort((a, b) => (a.order || 0) - (b.order || 0));



    loadingEl.hidden = true;

    if (!hobbies.length) {

      emptyEl.hidden = false;

      return;

    }

    promptEl.hidden = false;

    function drawerColumns() {
      const configured = data && data.drawer && data.drawer.columns;
      if (configured && configured > 0) return configured;
      const w = window.innerWidth;
      if (w <= 720 && w > 520) return 1;
      if (w <= 520 && window.matchMedia("(orientation: landscape)").matches) {
        return Math.min(2, hobbies.length);
      }
      return columnsFor(hobbies.length, 0);
    }

    buildDrawer(drawerColumns());

    window.addEventListener("site:layout", () => {
      if (!hobbies.length) return;
      buildDrawer(drawerColumns());
    });

  })();

})();

