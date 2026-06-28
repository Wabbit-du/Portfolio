/* Shared section page behavior: enter animation. */
(function () {
  document.body.classList.add("section-body");
  if (document.documentElement.classList.contains("site-nav-in")) {
    Site.initEnter();
  }
})();
