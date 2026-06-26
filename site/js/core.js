/* Shared helpers: navigation transitions, content loading, overlay, escape utils. */
window.Site = (function () {
  function isDevHost() {
    const host = location.hostname;
    return host === "localhost" || host === "127.0.0.1" || location.port === "3456";
  }

  async function fetchJson(path) {
    const res = await fetch(path, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load " + path);
    return res.json();
  }

  const NAV_KEY = "siteNavIn";

  /* Static hosting (local serve + Netlify) needs .html files — normalize bare page names. */
  function normalizePageUrl(url) {
    const s = String(url || "").trim();
    if (!s) return s;
    if (/^(https?:|mailto:|tel:|#|blob:|data:)/i.test(s)) return s;
    const q = s.indexOf("?");
    const hash = s.indexOf("#");
    const cut = [q, hash].filter((i) => i >= 0).sort((a, b) => a - b)[0];
    const pathPart = cut != null ? s.slice(0, cut) : s;
    const suffix = cut != null ? s.slice(cut) : "";
    const path = pathPart.replace(/^\//, "");
    if (!path || /\.[a-z0-9]+$/i.test(path)) return s;
    return `${path}.html${suffix}`;
  }

  function go(url) {
    if (!url) return;
    SiteSounds?.play?.("ui.page.leave");
    SiteHistory.prepareNavigate();
    try {
      sessionStorage.setItem(NAV_KEY, "1");
    } catch (_) {}
    window.MusicPlayer?.fadeOutForNav?.(280);
    document.body.classList.add("page-leaving");
    const target = new URL(normalizePageUrl(url), window.location.href).href;
    setTimeout(() => {
      window.location.href = target;
    }, 320);
  }

  function initEnter() {
    document.documentElement.classList.remove("site-nav-in");
    document.body.classList.remove("page-leaving");
    let fromNav = false;
    try {
      fromNav = !!sessionStorage.getItem(NAV_KEY);
      if (fromNav) sessionStorage.removeItem(NAV_KEY);
    } catch (_) {}
    if (fromNav) {
      document.body.classList.add("page-enter");
      SiteSounds?.play?.("ui.page.enter");
    }
  }

  function onPageShow(persisted) {
    document.documentElement.classList.remove("site-nav-in");
    document.body.classList.remove("page-leaving");
    if (persisted) {
      document.body.classList.add("page-enter");
      SiteHistory.onPageShow();
    }
  }

  window.addEventListener("pageshow", (e) => onPageShow(e.persisted));
  window.addEventListener("pagehide", () => {
    document.body.classList.remove("page-leaving");
  });

  async function load(path) {
    return fetchJson(path);
  }

  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s == null ? "" : s;
    return d.innerHTML;
  }

  function escapeAttr(s) {
    return String(s == null ? "" : s).replace(/"/g, "&quot;");
  }

  return { go, initEnter, load, fetchJson, isDevHost, escapeHtml, escapeAttr };
})();

/** Browser back closes stacked overlays (music, flipbook, lightboxes, etc.). */
window.SiteHistory = (function () {
  const closers = new Map();
  let nextId = 1;
  let listening = false;

  function stateId(state) {
    return state && typeof state.site === "number" ? state.site : 0;
  }

  function runPop(targetId) {
    [...closers.keys()]
      .filter((id) => id > targetId)
      .sort((a, b) => b - a)
      .forEach((id) => {
        const fn = closers.get(id);
        closers.delete(id);
        if (fn) {
          try {
            fn(true);
          } catch (err) {
            console.error(err);
          }
        }
      });
  }

  function closeAllQuiet() {
    [...closers.keys()]
      .sort((a, b) => b - a)
      .forEach((id) => {
        const fn = closers.get(id);
        closers.delete(id);
        if (fn) {
          try {
            fn(true);
          } catch (err) {
            console.error(err);
          }
        }
      });
  }

  function prepareNavigate() {
    closeAllQuiet();
    history.replaceState({ site: 0 }, "", location.href);
  }

  function onPageShow() {
    const id = stateId(history.state);
    if (id > 0 && closers.size === 0) {
      history.replaceState({ site: 0 }, "", location.href);
      return;
    }
    runPop(id);
  }

  function init() {
    if (!listening) {
      listening = true;
      window.addEventListener("popstate", (e) => runPop(stateId(e.state)));
    }

    const id = stateId(history.state);
    if (!history.state || typeof history.state.site !== "number") {
      history.replaceState({ site: 0 }, "", location.href);
    } else if (id > 0 && closers.size === 0) {
      history.replaceState({ site: 0 }, "", location.href);
    } else {
      runPop(id);
    }
  }

  function push(closeFn) {
    const id = nextId++;
    closers.set(id, closeFn);
    history.pushState({ site: id }, "", location.href);
    return id;
  }

  function dismiss() {
    if (closers.size > 0 || stateId(history.state) > 0) history.back();
  }

  function back() {
    dismiss();
  }

  function syncBase() {
    closers.clear();
    history.replaceState({ site: 0 }, "", location.href);
  }

  return { init, push, back, dismiss, syncBase, prepareNavigate, onPageShow, depth: () => closers.size };
})();

window.SiteHistory.init();

window.Overlay = (function () {
  let root = null;
  let panel = null;
  let onClose = null;

  function ensure() {
    if (root) return;
    root = document.createElement("div");
    root.className = "overlay-root";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-hidden", "true");

    const backBtn = document.createElement("button");
    backBtn.className = "overlay-back";
    backBtn.type = "button";
    backBtn.setAttribute("aria-label", "Back to page");
    const backLabel = document.createElement("span");
    backLabel.className = "overlay-back__label";
    backLabel.textContent = "Back";
    backBtn.appendChild(backLabel);
    backBtn.addEventListener("click", () => {
      SiteSounds?.play?.("ui.back.click");
      dismiss();
    });

    panel = document.createElement("div");
    panel.className = "overlay-panel";

    root.appendChild(panel);
    root.appendChild(backBtn);
    document.body.appendChild(root);

    root.addEventListener("click", (e) => {
      if (e.target === root) dismiss();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && root.classList.contains("open")) dismiss();
    });
  }

  function open(html, options = {}) {
    ensure();
    panel.className =
      "overlay-panel" + (options.className ? " " + options.className : "");
    panel.innerHTML = html;
    onClose = options.onClose || null;
    window.SiteHistory.push(() => close(true));
    SiteSounds?.play?.("ui.overlay.open");
    requestAnimationFrame(() => root.classList.add("open"));
    root.setAttribute("aria-hidden", "false");
    return panel;
  }

  function dismiss() {
    if (!root || !root.classList.contains("open")) return;
    SiteHistory.dismiss();
  }

  function close(fromHistory) {
    if (!root || !root.classList.contains("open")) return;
    if (!fromHistory) {
      dismiss();
      return;
    }
    SiteSounds?.play?.("ui.overlay.close");
    root.classList.remove("open");
    root.setAttribute("aria-hidden", "true");
    if (onClose) onClose();
    onClose = null;
    setTimeout(() => {
      if (!root.classList.contains("open")) panel.innerHTML = "";
    }, 360);
  }

  return { open, close, dismiss };
})();
