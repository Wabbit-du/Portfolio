/**
 * Renders a PDF into page images (white background, correct aspect ratio).
 */
window.PdfRenderer = (function () {
  const WORKER_SRC =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  function ensurePdfJs() {
    const lib = window.pdfjsLib;
    if (!lib) {
      return Promise.reject(
        new Error(
          "PDF tools did not load. Close the page, double-click Open Admin.bat again, and wait for the page to fully load."
        )
      );
    }
    lib.GlobalWorkerOptions.workerSrc = WORKER_SRC;
    return Promise.resolve(lib);
  }

  /**
   * @returns {Promise<{ images: string[], pageWidth: number, pageHeight: number }>}
   */
  async function renderToImages(source, options = {}) {
    const { scale = 2, jpegQuality = 0.95, onProgress } = options;
    const lib = await ensurePdfJs();

    const loadingTask =
      typeof source === "string"
        ? lib.getDocument({ url: source, withCredentials: false })
        : lib.getDocument({ data: source });

    const pdf = await loadingTask.promise;
    const total = pdf.numPages;
    const images = [];
    let pageWidth = 0;
    let pageHeight = 0;

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { alpha: false });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport }).promise;
      images.push(canvas.toDataURL("image/jpeg", jpegQuality));

      if (i === 1) {
        pageWidth = canvas.width;
        pageHeight = canvas.height;
      }

      page.cleanup();
      if (onProgress) onProgress(i, total);
    }

    return { images, pageWidth, pageHeight };
  }

  function textFromPageContent(content) {
    const items = content.items || [];
    if (!items.length) return "";

    const tolerance = 3;
    const sorted = items.slice().sort((a, b) => {
      const ya = b.transform[5];
      const yb = a.transform[5];
      if (Math.abs(ya - yb) > tolerance) return ya - yb;
      return a.transform[4] - b.transform[4];
    });

    const lines = [];
    let current = [];
    let lastY = null;

    for (const item of sorted) {
      const y = item.transform[5];
      const str = (item.str || "").trim();
      if (!str) continue;
      if (lastY !== null && Math.abs(y - lastY) > tolerance) {
        if (current.length) lines.push(current.join(" "));
        current = [];
      }
      current.push(str);
      lastY = y;
    }
    if (current.length) lines.push(current.join(" "));
    return lines.join("\n");
  }

  /**
   * @returns {Promise<string>}
   */
  async function extractText(source, options = {}) {
    const { onProgress } = options;
    const lib = await ensurePdfJs();

    const loadingTask =
      typeof source === "string"
        ? lib.getDocument({ url: source, withCredentials: false })
        : lib.getDocument({ data: source });

    const pdf = await loadingTask.promise;
    const total = pdf.numPages;
    const pages = [];

    for (let i = 1; i <= total; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = textFromPageContent(content);
      if (pageText) pages.push(pageText);
      page.cleanup();
      if (onProgress) onProgress(i, total);
    }

    return pages.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  return { renderToImages, extractText, ensurePdfJs };
})();
