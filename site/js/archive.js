/* Practice archive — wooden shelves by year, books scroll sideways,
   click a book to open its flipbook in a dimmed overlay with page numbers. */
(function () {
  Site.initEnter();

  const MAX_PER_SHELF = 12;

  const shelvesEl = document.getElementById("shelves");
  const loadingEl = document.getElementById("shelf-loading");
  const emptyEl = document.getElementById("shelf-empty");
  const promptEl = document.getElementById("shelf-prompt");

  const overlay = document.getElementById("flip-overlay");
  const errorEl = document.getElementById("flip-error");
  const titleEl = document.getElementById("flip-title");
  const pagesEl = document.getElementById("flip-pages");

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  let opening = false;

  /* St.PageFlip destroy() can remove #archive-book from the DOM — always remount fresh */
  function resetBookMount() {
    const shell = document.querySelector(".archive-flip-shell");
    if (!shell) return null;
    const el = document.createElement("div");
    el.id = "archive-book";
    shell.replaceChildren(el);
    return el;
  }

  function monthLabel(m) {
    const fromSlug = /(\d{4})-(\d{2})/.exec(m.slug || "");
    if (fromSlug) {
      const idx = parseInt(fromSlug[2], 10) - 1;
      if (MONTHS[idx]) return MONTHS[idx];
    }
    return m.title || m.slug || "";
  }

  function chunk(arr, n) {
    const out = [];
    for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
    return out;
  }

  function showFlipError(message) {
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
    pagesEl.textContent = "could not open";
  }

  function clearFlipError() {
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  function updatePageLabel(payload) {
    const total = payload.pages || 0;
    const cur = (payload.page || 0) + 1;
    if (payload.spread && payload.page + 1 < total) {
      pagesEl.textContent = `pages ${cur}–${Math.min(cur + 1, total)} / ${total}`;
    } else {
      pagesEl.textContent = total ? `page ${cur} / ${total}` : "—";
    }
  }

  function buildShelves(months) {
    const byYear = {};
    months.forEach((m) => {
      const y = m.year || "Other";
      (byYear[y] = byYear[y] || []).push(m);
    });

    const years = Object.keys(byYear).sort((a, b) => Number(b) - Number(a));
    const frag = document.createDocumentFragment();

    years.forEach((year) => {
      const books = byYear[year].sort(
        (a, b) => (a.order || 0) - (b.order || 0)
      );
      const groups = chunk(books, MAX_PER_SHELF);
      groups.forEach((group, gi) => {
        const shelf = document.createElement("section");
        shelf.className = "shelf";

        const label = document.createElement("p");
        label.className = "shelf__year";
        label.innerHTML =
          Site.escapeHtml(String(year)) +
          (groups.length > 1 ? `<span>shelf ${gi + 1}/${groups.length}</span>` : "");
        shelf.appendChild(label);

        const rail = document.createElement("div");
        rail.className = "shelf__rail";
        const row = document.createElement("div");
        row.className = "shelf__books";

        group.forEach((m) => row.appendChild(makeBook(m)));
        rail.appendChild(row);
        shelf.appendChild(rail);

        const board = document.createElement("div");
        board.className = "shelf__board";
        shelf.appendChild(board);

        frag.appendChild(shelf);
      });
    });

    shelvesEl.appendChild(frag);
    revealShelves();
    wireRailDrag();
  }

  function makeBook(m) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "book";
    btn.dataset.slug = m.slug || "";
    btn.setAttribute("aria-label", (m.title || m.slug || "Book") + " — open flipbook");

    const cover = document.createElement("div");
    cover.className = "book__cover";
    const label = monthLabel(m);

    const coverSrc = m.cover || `flipbooks/${m.slug}/cover.jpg`;
    const img = document.createElement("img");
    img.alt = m.title || "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = coverSrc;
    img.onerror = () => {
      cover.classList.add("is-missing");
      cover.innerHTML =
        `<div class="book__fallback"><span>${Site.escapeHtml(label)}</span><small>add a cover</small></div>`;
    };
    cover.appendChild(img);
      const cap = document.createElement("span");
      cap.className = "book__label";
      cap.setAttribute("aria-hidden", "true");
      cap.textContent = label;
    btn.appendChild(cover);
    btn.appendChild(cap);

    btn.addEventListener("mouseenter", () => SiteSounds?.play?.("archive.book.hover"));
    btn.addEventListener("focus", () => SiteSounds?.play?.("archive.book.hover"));

    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      btn.classList.add("is-pressing");
      btn._moved = false;
      btn._startX = e.clientX;
    });
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (btn._moved) return;
      SiteSounds?.play?.("archive.book.open");
      openBook(m);
    });
    return btn;
  }

  function revealShelves() {
    const shelves = shelvesEl.querySelectorAll(".shelf");
    if (!("IntersectionObserver" in window)) {
      shelves.forEach((s) => s.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    shelves.forEach((s) => io.observe(s));
  }

  window.addEventListener("pointermove", (e) => {
    const pressing = shelvesEl.querySelector(".book.is-pressing");
    if (!pressing) return;
    if (Math.abs(e.clientX - (pressing._startX || 0)) > 6) {
      pressing._moved = true;
      const rail = pressing.closest(".shelf__rail");
      if (rail) rail.scrollLeft -= e.movementX;
    }
  });
  window.addEventListener("pointerup", () => {
    shelvesEl.querySelectorAll(".book.is-pressing").forEach((b) => {
      b.classList.remove("is-pressing");
      b._moved = false;
    });
  });

  function wireRailDrag() {
    let activeRail = null;
    let down = false;
    let startX = 0;
    let startLeft = 0;

    shelvesEl.querySelectorAll(".shelf__rail").forEach((rail) => {
      rail.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".book")) return;
        down = true;
        activeRail = rail;
        startX = e.clientX;
        startLeft = rail.scrollLeft;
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
    });

    window.addEventListener("pointermove", (e) => {
      if (!down || !activeRail) return;
      activeRail.scrollLeft = startLeft - (e.clientX - startX);
    });
    function endRailDrag() {
      down = false;
      activeRail = null;
    }
    window.addEventListener("pointerup", endRailDrag);
    window.addEventListener("pointercancel", endRailDrag);
  }

  async function openBook(m) {
    if (opening) return;
    if (!window.FlipbookApp?.openBookSlug) {
      showFlipError("Flipbook engine did not load. Refresh the page.");
      overlay.classList.add("open");
      SiteHistory.push(() => closeBook(true));
      return;
    }
    if (typeof St === "undefined" || !St.PageFlip) {
      showFlipError("Page-flip library did not load. Check your internet connection and refresh.");
      overlay.classList.add("open");
      SiteHistory.push(() => closeBook(true));
      return;
    }

    opening = true;
    clearFlipError();
    titleEl.textContent = m.title || monthLabel(m);
    pagesEl.textContent = "loading…";
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    SiteSounds?.play?.("flipbook.open");
    SiteHistory.push(() => closeBook(true));

    const mount = resetBookMount();
    if (!mount) {
      showFlipError("Flipbook mount missing from the page.");
      opening = false;
      return;
    }

    try {
      await FlipbookApp.openBookSlug(m.slug, mount, {
        onPageChange: updatePageLabel,
      });
      clearFlipError();
      if (pagesEl.textContent === "loading…") pagesEl.textContent = "—";
    } catch (err) {
      console.error(err);
      const msg = err.message || "Could not open flipbook.";
      showFlipError(
        msg.includes("No page images")
          ? msg + " Re-export from admin and unzip into flipbooks/2026-06/."
          : msg
      );
    } finally {
      opening = false;
    }
  }

  function closeBook(fromHistory) {
    if (!overlay.classList.contains("open")) return;
    if (!fromHistory) {
      SiteHistory.dismiss();
      return;
    }
    SiteSounds?.playFirst?.(["archive.overlay.close", "flipbook.close"]);
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    clearFlipError();
    pagesEl.textContent = "—";
    if (window.FlipbookApp?.destroyActive) FlipbookApp.destroyActive();
    resetBookMount();
  }

  document.getElementById("flip-back").addEventListener("click", closeBook);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeBook(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("open")) closeBook();
    if (e.key === "ArrowLeft" && overlay.classList.contains("open")) {
      /* page-flip handles keys only inside viewer; optional future hook */
    }
  });

  (async function () {
    let months = [];
    try {
      const data = await Site.load("flipbooks/catalog.json");
      months = (data.shelf || []).filter((m) => m.visible !== false);
    } catch (_) {
      loadingEl.textContent = "Could not load flipbooks/catalog.json";
      return;
    }
    loadingEl.hidden = true;
    if (!months.length) {
      emptyEl.hidden = false;
      return;
    }
    promptEl.hidden = false;
    buildShelves(months);
  })();
})();
