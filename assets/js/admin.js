(function () {
  const pdfInput = document.getElementById("pdf-input");
  const dropZone = document.getElementById("drop-zone");
  const fileLabel = document.getElementById("file-label");
  const monthInput = document.getElementById("month");
  const slugInput = document.getElementById("slug");
  const titleInput = document.getElementById("title");
  const subtitleInput = document.getElementById("subtitle");
  const btnPreview = document.getElementById("btn-preview");
  const btnLoad = document.getElementById("btn-load");
  const btnExport = document.getElementById("btn-export");
  const jsonBooks = document.getElementById("json-books");
  const jsonShelf = document.getElementById("json-shelf");
  const previewTitle = document.getElementById("preview-title");
  const loading = document.getElementById("loading");
  const loadingMsg = document.getElementById("loading-msg");
  const progressBar = document.querySelector(".progress-bar span");
  const coverPreview = document.getElementById("cover-preview");
  const coverPh = document.getElementById("cover-ph");
  const coverNote = document.getElementById("cover-note");
  const qualityHint = document.getElementById("quality-hint");

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const EXPORT_QUALITY = {
    balanced: {
      id: "balanced",
      label: "Balanced",
      recommended: true,
      scale: 1.75,
      jpegQuality: 0.88,
      coverQuality: 0.85,
      hint: "Sharp on screen for line art and mixed sketchbook pages. Usually ~100–150 KB per page.",
    },
    high: {
      id: "high",
      label: "High",
      scale: 2,
      jpegQuality: 0.95,
      coverQuality: 0.9,
      hint: "Painted spreads, soft gradients, or very fine pencil/paper texture.",
    },
    compact: {
      id: "compact",
      label: "Compact",
      scale: 1.5,
      jpegQuality: 0.85,
      coverQuality: 0.82,
      hint: "Long books (30+ pages) or when a Balanced export ZIP is still too large.",
    },
  };

  let pdfBuffer = null;
  let renderedImages = [];
  let coverDataUrl = "";
  let fileName = "";
  let lastExportQualityId = "";

  function getExportQuality() {
    const selected = document.querySelector('input[name="export-quality"]:checked');
    const id = selected?.value || "balanced";
    return EXPORT_QUALITY[id] || EXPORT_QUALITY.balanced;
  }

  function updateQualityHint() {
    if (!qualityHint) return;
    const preset = getExportQuality();
    const rec = preset.recommended
      ? ' <em>Recommended for most monthly sketchbooks.</em>'
      : "";
    qualityHint.innerHTML = preset.hint + rec;
  }

  function resetPreviewState() {
    renderedImages = [];
    coverDataUrl = "";
    lastExportQualityId = "";
    btnExport.disabled = true;
    if (coverPreview) coverPreview.classList.add("hidden");
    updateSnippets();
  }

  let existingBooks = {};
  let existingShelf = [];

  function slugify(text) {
    return (text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function parseMonth() {
    const v = monthInput.value;
    const m = /^(\d{4})-(\d{2})$/.exec(v || "");
    if (!m) return null;
    return { slug: v, year: parseInt(m[1], 10), monthIdx: parseInt(m[2], 10) - 1 };
  }

  function getSlug() {
    const pm = parseMonth();
    if (pm) return pm.slug;
    if (fileName) return slugify(fileName.replace(/\.pdf$/i, ""));
    return "new-book";
  }

  function pageNames() {
    return renderedImages.map((_, i) => `page-${String(i + 1).padStart(3, "0")}.jpg`);
  }

  function syncFromMonth() {
    const pm = parseMonth();
    if (!pm) return;
    slugInput.value = pm.slug;
    if (!titleInput.value.trim()) {
      titleInput.value = `${MONTHS[pm.monthIdx]} ${pm.year}`;
    }
    updateSnippets();
  }

  function mergedBooks() {
    const slug = getSlug();
    const books = Object.assign({}, existingBooks);
    if (renderedImages.length) {
      books[slug] = {
        title: titleInput.value.trim() || "Untitled",
        subtitle: subtitleInput.value.trim() || "",
        pages: pageNames(),
      };
    }
    return books;
  }

  function mergedShelf() {
    const pm = parseMonth();
    const slug = getSlug();
    const shelf = (existingShelf || []).filter((m) => m.slug !== slug).slice();
    if (pm) {
      shelf.push({
        slug,
        title: titleInput.value.trim() || `${MONTHS[pm.monthIdx]} ${pm.year}`,
        subtitle: subtitleInput.value.trim() || "",
        year: pm.year,
        visible: true,
        order: pm.monthIdx + 1,
      });
    }
    shelf.sort((a, b) => (b.year - a.year) || ((a.order || 0) - (b.order || 0)));
    return shelf;
  }

  function mergedCatalog() {
    return { shelf: mergedShelf(), books: mergedBooks() };
  }

  function updateSnippets() {
    const catalog = mergedCatalog();
    jsonBooks.textContent = JSON.stringify({ books: catalog.books }, null, 2);
    jsonShelf.textContent = JSON.stringify({ shelf: catalog.shelf }, null, 2);
    const ready = renderedImages.length > 0 && !!parseMonth();
    btnExport.disabled = !ready;
  }

  function setLoading(show, progress, msg) {
    loading.classList.toggle("hidden", !show);
    if (progressBar) progressBar.style.width = `${Math.round((progress || 0) * 100)}%`;
    if (loadingMsg) loadingMsg.textContent = msg || "Rendering…";
  }

  function makeCover(firstPageDataUrl, coverQuality) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxW = 600;
        const scale = Math.min(1, maxW / img.naturalWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        const ctx = canvas.getContext("2d", { alpha: false });
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", coverQuality ?? 0.85));
      };
      img.onerror = () => resolve(firstPageDataUrl);
      img.src = firstPageDataUrl;
    });
  }

  function showCover(dataUrl) {
    coverPreview.classList.remove("hidden");
    coverPh.outerHTML = `<img id="cover-ph" src="${dataUrl}" alt="cover preview">`;
    coverNote.textContent = "Saved as flipbooks/" + getSlug() + "/cover.jpg on export.";
  }

  async function handleFile(file) {
    if (!file || file.type !== "application/pdf") {
      alert("Please choose a PDF file.");
      return;
    }
    fileName = file.name;
    fileLabel.textContent = file.name;
    pdfBuffer = await file.arrayBuffer();

    if (!titleInput.value.trim() && parseMonth()) syncFromMonth();
    if (!titleInput.value.trim()) {
      titleInput.value = file.name.replace(/\.pdf$/i, "").replace(/-/g, " ");
    }

    btnPreview.disabled = false;
    resetPreviewState();
  }

  AdminUpload.wirePicker(dropZone, pdfInput, {
    onPick: (files) => handleFile(files[0]),
    dragClass: "dragover",
  });

  monthInput.addEventListener("input", syncFromMonth);
  [titleInput, subtitleInput].forEach((el) => el.addEventListener("input", updateSnippets));
  document.querySelectorAll('input[name="export-quality"]').forEach((el) => {
    el.addEventListener("change", () => {
      if (renderedImages.length) resetPreviewState();
      updateQualityHint();
    });
  });

  async function loadCatalogs(announce) {
    try {
      const res = await fetch("flipbooks/catalog.json", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        existingBooks = data.books || {};
        existingShelf = Array.isArray(data.shelf) ? data.shelf : [];
      }
    } catch (_) {}
    updateSnippets();
    if (announce) {
      const n = Object.keys(existingBooks).length;
      btnLoad.textContent = `Loaded ${n} book${n === 1 ? "" : "s"}`;
      setTimeout(() => (btnLoad.textContent = "Load current books"), 1800);
    }
  }
  btnLoad.addEventListener("click", () => loadCatalogs(true));

  btnPreview.addEventListener("click", async () => {
    if (!pdfBuffer) return;
    previewTitle.textContent = titleInput.value.trim() || "Preview";
    setLoading(true, 0, "Rendering PDF…");
    btnPreview.disabled = true;
    try {
      const quality = getExportQuality();
      const rendered = await PdfRenderer.renderToImages(pdfBuffer, {
        scale: quality.scale,
        jpegQuality: quality.jpegQuality,
        onProgress: (cur, tot) => setLoading(true, cur / tot, `Rendering PDF… ${cur}/${tot}`),
      });
      renderedImages = rendered.images;
      lastExportQualityId = quality.id;

      setLoading(true, 0.95, "Building flipbook…");
      await FlipbookApp.openWithImageData(rendered.images, rendered.pageWidth, rendered.pageHeight, {
        title: titleInput.value.trim(),
        subtitle: subtitleInput.value.trim(),
      });

      coverDataUrl = await makeCover(renderedImages[0], quality.coverQuality);
      showCover(coverDataUrl);
      updateSnippets();
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to render PDF. Reopen the admin page and try again once it has fully loaded.");
    } finally {
      setLoading(false);
      btnPreview.disabled = !pdfBuffer;
    }
  });

  btnExport.addEventListener("click", async () => {
    if (!renderedImages.length) { alert("Preview the flipbook first to generate page images."); return; }
    if (!parseMonth()) { alert("Pick a month first — it sets the shelf year and the book slug."); return; }
    if (typeof JSZip === "undefined") { alert("ZIP tool didn't load. Reopen the page and try again."); return; }

    const slug = getSlug();
    const zip = new JSZip();
    const flipbooks = zip.folder("flipbooks");
    const bookFolder = flipbooks.folder(slug);

    renderedImages.forEach((dataUrl, i) => {
      const n = String(i + 1).padStart(3, "0");
      bookFolder.file(`page-${n}.jpg`, dataUrl.split(",")[1], { base64: true });
    });

    if (coverDataUrl) {
      bookFolder.file("cover.jpg", coverDataUrl.split(",")[1], { base64: true });
    }

    flipbooks.file("catalog.json", JSON.stringify(mergedCatalog(), null, 2));

    flipbooks.file(
      "README.txt",
      [
        `Book exported: ${slug}`,
        "",
        "UNZIP INTO YOUR PROJECT ROOT (the flipbook-project folder).",
        "Choose merge / overwrite when Windows asks.",
        "",
        "This updates:",
        `  flipbooks/${slug}/page-*.jpg`,
        `  flipbooks/${slug}/cover.jpg`,
        "  flipbooks/catalog.json",
        "",
        "Then test with Open Site.bat and re-upload the whole project to Netlify.",
        "",
        "See flipbooks/README.md in the project for the full guide.",
      ].join("\n")
    );

    setLoading(true, 0, "Building ZIP…");
    try {
      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
      const mb = (blob.size / (1024 * 1024)).toFixed(1);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug}-flipbook.zip`;
      a.click();
      URL.revokeObjectURL(a.href);
      const quality = EXPORT_QUALITY[lastExportQualityId] || getExportQuality();
      alert(
        `Downloaded ${slug}-flipbook.zip (${mb} MB, ${renderedImages.length} pages, ${quality.label} quality).\n\n` +
        "Next:\n" +
        "1. Right-click the ZIP → Extract All\n" +
        "2. Extract into your flipbook-project folder (merge / overwrite)\n" +
        "3. Check flipbooks/" + slug + "/ has page-001.jpg etc.\n" +
        "4. Test with Open Site.bat, then re-upload to Netlify"
      );
    } catch (err) {
      console.error(err);
      alert("ZIP export failed. Try previewing again, or use a shorter PDF.");
    } finally {
      setLoading(false);
    }
  });

  (function init() {
    const now = new Date();
    monthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    syncFromMonth();
    updateQualityHint();
    loadCatalogs(false);
  })();
})();
