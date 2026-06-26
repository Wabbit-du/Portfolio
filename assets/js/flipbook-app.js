/**
 * Simple PDF flipbook — page size matches PDF, solid white pages.
 */
window.FlipbookApp = (function () {
  const DEFAULT_SETTINGS = {
    size: "fixed",
    maxShadowOpacity: 0.15,
    showCover: false,
    mobileScrollSupport: false,
    usePortrait: true,
    drawShadow: false,
    flippingTime: 450,
  };

  let pageFlip = null;
  let currentPage = 0;
  let resizeWired = false;
  let sourcePageWidth = 0;
  let sourcePageHeight = 0;
  let activeContainer = null;
  let embedHost = false;
  let onPageChangeHook = null;

  function getParams() {
    return new URLSearchParams(window.location.search);
  }

  function isEmbedMode() {
    return getParams().get("embed") === "1";
  }

  function bookBase(slug) {
    return `flipbooks/${slug}/`;
  }

  async function fetchBooksManifest() {
    const res = await fetch("flipbooks/catalog.json", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load flipbooks/catalog.json.");
    const data = await res.json();
    return { books: data.books || {} };
  }

  function resolvePageUrls(slug, pages) {
    const base = bookBase(slug);
    return pages.map((p) => (p.startsWith("http") ? p : base + p));
  }

  function notifyParent(payload) {
    if (window.parent === window) return;
    window.parent.postMessage({ source: "flipbook-viewer", ...payload }, "*");
  }

  function whenShellReady(container) {
    const shell = getShell(container);
    return new Promise((resolve) => {
      let tries = 0;
      function tick() {
        if (shell && shell.clientWidth > 40 && shell.clientHeight > 40) {
          resolve(shell);
          return;
        }
        if (++tries > 40) {
          resolve(shell);
          return;
        }
        requestAnimationFrame(tick);
      }
      tick();
    });
  }

  function measureImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () =>
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error("Could not read image size."));
      img.src = src;
    });
  }

  function getShell(container) {
    return container?.closest(".flipbook-shell") || document.querySelector(".flipbook-shell");
  }

  /** Fit one page into the shell; magazine view = two pages side by side. */
  function fitPageDimensions(pageWidth, pageHeight, container) {
    const shell = getShell(container);
    if (!shell || !pageWidth || !pageHeight) {
      return { width: 400, height: 566 };
    }

    const pad = 16;
    const chromeH = embedHost || isEmbedMode()
      ? 0
      : document.querySelector(".chrome")?.offsetHeight || 60;
    const maxSpreadW = shell.clientWidth - pad * 2;
    const maxH = shell.clientHeight - pad * 2 - chromeH;
    const ratio = pageWidth / pageHeight;

    let height = maxH;
    let width = Math.round(height * ratio);

    if (width * 2 > maxSpreadW) {
      width = Math.floor(maxSpreadW / 2);
      height = Math.round(width / ratio);
    }

    width = Math.max(width, 180);
    height = Math.max(height, 240);
    return { width, height };
  }

  async function loadBookImages(imageUrls, onProgress) {
    // Skip pages that fail (e.g. a manifest listing more pages than exist) so a
    // mismatched catalog still shows the pages that are present, instead of a
    // blank book.
    const loaded = [];
    for (let i = 0; i < imageUrls.length; i++) {
      const ok = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.src);
        img.onerror = () => resolve(null);
        img.src = imageUrls[i];
      });
      if (ok) loaded.push(ok);
      if (onProgress) onProgress(i + 1, imageUrls.length);
    }
    if (!loaded.length) {
      throw new Error("No page images could be loaded for this book.");
    }
    return loaded;
  }

  function destroyActive() {
    if (pageFlip) {
      try {
        pageFlip.destroy();
      } catch (_) {
        /* ignore */
      }
      pageFlip = null;
    }
    /* destroy() may remove the container node — only clear if it is still connected */
    if (activeContainer && activeContainer.isConnected) {
      activeContainer.replaceChildren();
    }
    activeContainer = null;
    embedHost = false;
    onPageChangeHook = null;
    sourcePageWidth = 0;
    sourcePageHeight = 0;
    currentPage = 0;
  }

  function initPageFlip(container, pageWidth, pageHeight, extraSettings) {
    if (pageFlip) {
      try {
        pageFlip.destroy();
      } catch (_) {
        /* ignore */
      }
    }

    const dims = fitPageDimensions(pageWidth, pageHeight, container);
    pageFlip = new St.PageFlip(container, {
      ...DEFAULT_SETTINGS,
      width: dims.width,
      height: dims.height,
      ...extraSettings,
    });

    pageFlip.on("flip", (e) => {
      currentPage = e.data;
      window.SiteSounds?.play?.("flipbook.page-turn");
      updatePageIndicator();
      postPageState();
    });

    if (!resizeWired) {
      resizeWired = true;
      window.addEventListener(
        "resize",
        debounce(() => {
          if (!pageFlip || !sourcePageWidth) return;
          const d = fitPageDimensions(sourcePageWidth, sourcePageHeight, activeContainer);
          pageFlip.update({ width: d.width, height: d.height });
        }, 250)
      );
    }

    return pageFlip;
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  function updatePageIndicator() {
    const el = document.getElementById("page-indicator");
    if (!el || !pageFlip) return;
    el.textContent = `${currentPage + 1} / ${pageFlip.getPageCount()}`;
  }

  /** Tell a host page (archive overlay or iframe parent) the current page + total. */
  function postPageState() {
    if (!pageFlip) return;
    let spread = false;
    try { spread = pageFlip.getOrientation && pageFlip.getOrientation() === "landscape"; } catch (_) {}
    const payload = {
      type: "flipbook-page",
      page: currentPage,
      pages: pageFlip.getPageCount(),
      spread,
    };
    if (onPageChangeHook) onPageChangeHook(payload);
    notifyParent(payload);
  }

  function wireControls() {
    document.getElementById("btn-prev")?.addEventListener("click", () =>
      pageFlip?.flipPrev()
    );
    document.getElementById("btn-next")?.addEventListener("click", () =>
      pageFlip?.flipNext()
    );
    document.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") pageFlip?.flipPrev();
      if (e.key === "ArrowRight") pageFlip?.flipNext();
      if (e.key === "Escape" && isEmbedMode()) {
        window.parent.postMessage({ type: "flipbook-close" }, "*");
      }
    });
  }

  function setMeta(title, subtitle) {
    const h1 = document.getElementById("book-title");
    const sub = document.getElementById("book-subtitle");
    if (h1) h1.textContent = title || "Flipbook";
    if (sub) sub.textContent = subtitle || "";
    document.title = title ? `${title} — Flipbook` : "Flipbook";
  }

  function showLoading(show, progress = 0, message = "Loading…") {
    const overlay = document.getElementById("loading");
    const bar = document.querySelector(".progress-bar span");
    const msg = document.getElementById("loading-msg");
    if (!overlay) return;
    overlay.classList.toggle("hidden", !show);
    if (bar) bar.style.width = `${Math.round(progress * 100)}%`;
    if (msg) msg.textContent = message;
  }

  function showError(message) {
    const el = document.getElementById("error");
    if (el) {
      el.textContent = message;
      el.classList.add("visible");
    }
    notifyParent({ type: "flipbook-error", message });
    showLoading(false);
  }

  async function openWithImageData(images, pageWidth, pageHeight, meta = {}, containerEl) {
    const container = containerEl || document.getElementById("book");
    if (!container) throw new Error("Missing flipbook container.");
    activeContainer = container;

    setMeta(meta.title, meta.subtitle);

    if (!pageWidth || !pageHeight) {
      const size = await measureImage(images[0]);
      pageWidth = size.width;
      pageHeight = size.height;
    }

    sourcePageWidth = pageWidth;
    sourcePageHeight = pageHeight;

    showLoading(true, 0.95, "Opening flipbook…");
    await whenShellReady(container);
    initPageFlip(container, pageWidth, pageHeight);
    pageFlip.loadFromImages(images);
    currentPage = 0;
    updatePageIndicator();
    postPageState();
    // orientation/page count can settle a frame later
    setTimeout(postPageState, 60);
    showLoading(false);
  }

  async function openWithImages(imageUrls, meta = {}, containerEl) {
    setMeta(meta.title, meta.subtitle);
    showLoading(true, 0, "Loading pages…");

    const images = await loadBookImages(imageUrls, (cur, tot) => {
      showLoading(true, cur / tot, `Loading pages… ${cur}/${tot}`);
    });

    const size = await measureImage(images[0]);
    await openWithImageData(
      images,
      size.width,
      size.height,
      meta,
      containerEl
    );
  }

  async function openBookSlug(slug, containerEl, hooks = {}) {
    if (!containerEl) throw new Error("Missing flipbook container.");
    destroyActive();
    activeContainer = containerEl;
    embedHost = true;
    onPageChangeHook = hooks.onPageChange || null;

    const manifest = await fetchBooksManifest();
    const book = manifest.books?.[slug];
    if (!book) {
      throw new Error(`Book "${slug}" not found in flipbooks/catalog.json.`);
    }
    if (!book.pages?.length) {
      throw new Error(`Book "${slug}" has no pages listed.`);
    }

    const urls = resolvePageUrls(slug, book.pages);
    await openWithImages(urls, book, containerEl);
    return book;
  }

  async function openWithPdf(pdfSource, meta = {}) {
    setMeta(meta.title, meta.subtitle);
    showLoading(true, 0, "Rendering PDF…");

    const { images, pageWidth, pageHeight } = await PdfRenderer.renderToImages(
      pdfSource,
      {
        scale: meta.renderScale || 2,
        onProgress: (cur, tot) => {
          showLoading(true, cur / tot, `Rendering PDF… ${cur}/${tot}`);
        },
      }
    );

    await openWithImageData(images, pageWidth, pageHeight, meta);
  }

  async function initFromUrl() {
    const params = getParams();
    if (params.get("embed") === "1") {
      document.body.classList.add("embed-mode");
    }

    wireControls();

    const slug = params.get("book");
    const pdfUrl = params.get("pdf");

    if (pdfUrl) {
      await openWithPdf(decodeURIComponent(pdfUrl), {
        title: params.get("title") || "Document",
        subtitle: params.get("subtitle") || "",
      });
      return;
    }

    if (!slug) {
      showError(
        "No book selected. Use ?book=your-slug in the URL, or open admin-flipbook.html to upload a PDF."
      );
      return;
    }

    const manifest = await fetchBooksManifest();
    const book = manifest.books?.[slug];
    if (!book) {
      showError(`Book "${slug}" not found in flipbooks/catalog.json.`);
      return;
    }

    if (book.pages?.length) {
      const urls = resolvePageUrls(slug, book.pages);
      await openWithImages(urls, book);
      return;
    }

    if (book.pdf) {
      const pdfPath = book.pdf.startsWith("http")
        ? book.pdf
        : `${bookBase(slug)}${book.pdf}`;
      await openWithPdf(pdfPath, book);
      return;
    }

    showError(`Book "${slug}" has no pages or pdf defined.`);
  }

  return {
    initFromUrl,
    openWithImages,
    openWithPdf,
    openWithImageData,
    openBookSlug,
    destroyActive,
    isEmbedMode,
  };
})();
