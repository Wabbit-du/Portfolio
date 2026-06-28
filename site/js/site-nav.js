/* In-document navigation — keeps SiteSounds loop audio alive across pages. */
window.SiteNav = (function () {
  const GLOBAL_RE =
    /(?:^|\/)site\/js\/(?:core|sounds|site-nav|theme-typography|gradient-utils|theme|responsive|music-icons|music-player|page-nav-head|page-titles)\.js/i;

  const PERSIST_SELECTORS = [
    "#site-nav-veil",
    "#sound-mixer",
    "#mini-player",
    ".overlay-root",
  ];

  let navigating = false;
  let booted = false;

  function normalizePageUrl(url) {
    if (window.Site?.normalizePageUrl) return Site.normalizePageUrl(url);
    return String(url || "").trim();
  }

  function canSoftNav(url) {
    try {
      const u = new URL(normalizePageUrl(url), location.href);
      if (u.origin !== location.origin) return false;
      const path = u.pathname.toLowerCase();
      if (path.includes("/admin") || path.startsWith("/admin")) return false;
      if (/admin-|viewer\.html/i.test(path)) return false;
      return /\.html$/i.test(path) || path.endsWith("/");
    } catch (_) {
      return false;
    }
  }

  function isModifiedClick(e) {
    return e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0;
  }

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }

  function ensureVeil() {
    let veil = document.getElementById("site-nav-veil");
    if (!veil) {
      veil = document.createElement("div");
      veil.id = "site-nav-veil";
      veil.setAttribute("aria-hidden", "true");
      document.body.appendChild(veil);
    }
    return veil;
  }

  function collectPersistNodes() {
    const seen = new Set();
    const nodes = [];
    PERSIST_SELECTORS.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        nodes.push(el);
      });
    });
    return nodes;
  }

  async function mergeHead(fromDoc, baseUrl) {
    const loads = [];
    fromDoc.querySelectorAll('head link[rel="stylesheet"]').forEach((link) => {
      const href = link.getAttribute("href");
      if (!href) return;
      const abs = new URL(href, baseUrl).href;
      const exists = [...document.querySelectorAll('link[rel="stylesheet"]')].some(
        (l) => l.href === abs
      );
      if (exists) return;
      const el = link.cloneNode(true);
      document.head.appendChild(el);
      loads.push(
        new Promise((resolve) => {
          const done = () => resolve();
          el.addEventListener("load", done, { once: true });
          el.addEventListener("error", done, { once: true });
          if (el.sheet) done();
        })
      );
    });
    if (!loads.length) return;
    await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 1400))]);
  }

  function clearNavScripts() {
    document.querySelectorAll("script[data-site-nav]").forEach((s) => s.remove());
  }

  function isGlobalScript(src) {
    return GLOBAL_RE.test(src.split("?")[0]);
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src.includes("?") ? `${src}&_sn=${Date.now()}` : `${src}?_sn=${Date.now()}`;
      s.dataset.siteNav = "1";
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("script " + src));
      document.body.appendChild(s);
    });
  }

  function runInlineScript(code) {
    const s = document.createElement("script");
    s.dataset.siteNav = "1";
    s.textContent = code;
    document.body.appendChild(s);
  }

  async function runPageScripts(fromDoc, baseUrl) {
    clearNavScripts();
    const scripts = [...fromDoc.querySelectorAll("body script")];
    for (const orig of scripts) {
      if (orig.src) {
        const abs = new URL(orig.getAttribute("src"), baseUrl).href;
        if (isGlobalScript(abs)) continue;
        await loadScript(abs);
      } else if (orig.textContent.trim()) {
        runInlineScript(orig.textContent);
      }
    }
  }

  function copyBodyShell(fromBody, persist) {
    document.body.innerHTML = fromBody.innerHTML;
    document.body.className = fromBody.className;
    [...document.body.attributes].forEach((attr) => {
      if (attr.name === "class") return;
      document.body.removeAttribute(attr.name);
    });
    [...fromBody.attributes].forEach((attr) => {
      if (attr.name !== "class") document.body.setAttribute(attr.name, attr.value);
    });
    persist.forEach((node) => document.body.appendChild(node));
  }

  function pushHistoryState(url, replace) {
    const prev = history.state && typeof history.state === "object" ? history.state : {};
    const next = { ...prev, site: typeof prev.site === "number" ? prev.site : 0, siteNav: 1 };
    if (replace) history.replaceState(next, "", url);
    else history.pushState(next, "", url);
  }

  async function softNavigate(url, opts) {
    opts = opts || {};
    if (navigating) return;
    const target = new URL(normalizePageUrl(url), location.href);
    if (target.href.split("#")[0] === location.href.split("#")[0]) return;

    navigating = true;
    const veil = ensureVeil();
    try {
      veil.classList.add("is-active");
      const fetchPromise = fetch(target.href, { credentials: "same-origin" });
      await nextFrame();

      SiteSounds?.play?.("ui.page.leave");
      SiteHistory.prepareNavigate();
      window.MusicPlayer?.fadeOutForNav?.(280);

      const res = await fetchPromise;
      if (!res.ok) throw new Error("HTTP " + res.status);
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");

      document.dispatchEvent(
        new CustomEvent("site:leave", { detail: { page: document.body.dataset.page || "" } })
      );

      await mergeHead(doc, target.href);
      document.title = doc.title;

      document.documentElement.classList.add("site-nav-swapping");
      const persist = collectPersistNodes();
      if (!persist.includes(veil)) persist.push(veil);
      copyBodyShell(doc.body, persist);

      await runPageScripts(doc, target.href);

      if (window.SiteTheme?.data) {
        window.SiteTheme.applyTheme(window.SiteTheme.data, document);
        document.body.classList.add("theme-ready");
      }

      pushHistoryState(target.href, !!opts.fromPopstate);

      SiteSounds?.syncLoopPlayback?.();
      await nextFrame();

      document.dispatchEvent(
        new CustomEvent("site:enter", { detail: { page: document.body.dataset.page || "" } })
      );

      Site.initEnter?.();
      document.documentElement.classList.remove("site-nav-swapping");
      await new Promise((r) => setTimeout(r, 160));
      await nextFrame();
      veil.classList.remove("is-active");
      document.documentElement.classList.remove("site-nav-in");
    } catch (err) {
      console.warn("SiteNav fallback:", err);
      veil.classList.remove("is-active");
      location.href = target.href;
    } finally {
      navigating = false;
    }
  }

  function onLinkClick(e) {
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    if (isModifiedClick(e)) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#")) return;
    if (!canSoftNav(href)) return;
    e.preventDefault();
    Site.go(href);
  }

  function onPopState(e) {
    const siteId = e.state && typeof e.state.site === "number" ? e.state.site : 0;
    if (siteId > 0 && SiteHistory.depth?.() > 0) return;
    softNavigate(location.href, { fromPopstate: true });
  }

  function init() {
    if (booted) return;
    booted = true;
    ensureVeil();
    pushHistoryState(location.href, true);
    document.addEventListener("click", onLinkClick, true);
    window.addEventListener("popstate", onPopState);
  }

  init();

  return { softNavigate, canSoftNav, init };
})();
