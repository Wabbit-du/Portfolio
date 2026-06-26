/* Runs in <head> — keeps incoming pages hidden until Site.initEnter() fades them in. */
try {
  if (sessionStorage.getItem("siteNavIn")) {
    document.documentElement.classList.add("site-nav-in");
  }
} catch (_) {}
