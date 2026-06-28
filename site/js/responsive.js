/* Measure page chrome and expose layout CSS variables; rebuild galleries on resize. */
(function () {
  const ROOT = document.documentElement;

  function measureContentTop() {
    const title = document.querySelector(".page-title--sky");
    if (!title) {
      ROOT.style.removeProperty("--content-top");
      return;
    }
    const bottom = title.getBoundingClientRect().bottom;
    ROOT.style.setProperty("--content-top", Math.ceil(bottom + 14) + "px");
  }

  function onResize() {
    requestAnimationFrame(measureContentTop);
    window.dispatchEvent(new CustomEvent("site:layout"));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", measureContentTop);
  } else {
    measureContentTop();
  }

  document.addEventListener("site:theme", () => requestAnimationFrame(measureContentTop));
  document.addEventListener("site:layout", () => requestAnimationFrame(measureContentTop));

  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", () => setTimeout(onResize, 120));
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measureContentTop).catch(() => {});
  }

  document.addEventListener("site:enter", () => requestAnimationFrame(measureContentTop));
})();
