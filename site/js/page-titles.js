/* Applies page title text + typography from theme/catalog.json */
(function () {
  function pageIdFromPath() {
    const file = (location.pathname.split("/").pop() || "").replace(/\.html$/i, "");
    if (!file || file === "index") return null;
    return file === "multimedia" ? "multimedia" : file.replace("-", "");
  }

  function applyText(titleEl, page) {
    if (!titleEl || !page) return;
    const eyebrow = titleEl.querySelector(".page-title__eyebrow");
    const main = titleEl.querySelector(".page-title__main");
    const accent = titleEl.querySelector(".page-title__accent");
    if (eyebrow && page.eyebrow != null) eyebrow.textContent = page.eyebrow;
    if (main && page.main != null) main.textContent = page.main;
    if (accent && page.accent != null) accent.textContent = page.accent;
  }

  function run(data) {
    if (!data?.pageTitles) return;

    const pid =
      document.body.dataset.page ||
      pageIdFromPath() ||
      (document.body.classList.contains("about-page") ? "about" : null);
    if (!pid) return;

    const page = data.pageTitles.pages?.[pid];
    const titleEl =
      document.querySelector(".page-title--sky") ||
      document.querySelector(".page-title.about-title") ||
      document.querySelector(".page-title");
    applyText(titleEl, page);
  }

  function start() {
    if (window.SiteTheme?.data) {
      run(window.SiteTheme.data);
      return;
    }
    document.addEventListener("site:theme", (e) => run(e.detail), { once: true });
  }

  document.addEventListener("site:enter", () => {
    if (window.SiteTheme?.data) run(window.SiteTheme.data);
  });
  document.addEventListener("site:theme", (e) => run(e.detail));

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
