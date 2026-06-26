/* Site-wide SFX + ambience — loads sounds/catalog.json, user mixer in localStorage. */
window.SiteSounds = (function () {
  const PREFS_KEY = "portfolioSoundPrefs";
  const POOL_SIZE = 8;

  let catalog = null;
  let soundMap = new Map();
  let pool = [];
  let poolIdx = 0;
  let loopNodes = new Map();
  let lastPlayed = new Map();
  let unlocked = false;
  let mixerEl = null;
  let prefs = loadPrefs();

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      master: 1,
      ambience: 1,
      interactions: 1,
      muteAmbience: false,
      muteInteractions: false,
    };
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {}
    applyLoopVolumes();
    updateMixerUI();
  }

  function pageKey() {
    const dp = document.body?.dataset?.page;
    if (dp) return dp;
    const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (file === "index.html" || file === "") return "room";
    return file.replace(/\.html$/i, "");
  }

  function pageMatches(pages) {
    if (!pages || !pages.length || pages.includes("all")) return true;
    const pk = pageKey();
    return pages.includes(pk) || pages.includes("room") && pk === "room";
  }

  function effectiveVolume(sound) {
    const group = sound.group || "interactions";
    const groupMul = group === "ambience"
      ? (prefs.muteAmbience ? 0 : prefs.ambience)
      : (prefs.muteInteractions ? 0 : prefs.interactions);
    const groupDefault = catalog?.groups?.[group]?.defaultVolume ?? 1;
    return Math.max(0, Math.min(1, (sound.volume ?? 0.5) * groupDefault * groupMul * prefs.master));
  }

  function borrowAudio() {
    if (!pool.length) {
      for (let i = 0; i < POOL_SIZE; i++) pool.push(new Audio());
    }
    const a = pool[poolIdx % pool.length];
    poolIdx++;
    return a;
  }

  function normalizeSrc(src) {
    if (!src) return "";
    if (src.startsWith("content/audio/purr")) return "sounds/room/purr.mp3";
    return src;
  }

  function buildMap(data) {
    soundMap.clear();
    (data?.sounds || []).forEach((s) => soundMap.set(s.id, s));
  }

  async function load() {
    try {
      const path = "sounds/catalog.json";
      catalog = window.Site?.fetchJson
        ? await Site.fetchJson(path)
        : await (async () => {
            const res = await fetch(path, { cache: "no-store" });
            if (!res.ok) return null;
            return res.json();
          })();
      if (!catalog) catalog = { groups: {}, sounds: [] };
      buildMap(catalog);
      ensureMixer();
      wireUnlock();
      return catalog;
    } catch (_) {
      catalog = { groups: {}, sounds: [] };
      return catalog;
    }
  }

  function canPlay(sound) {
    return sound && sound.enabled !== false && normalizeSrc(sound.src);
  }

  function play(id, options) {
    options = options || {};
    if (!unlocked && !options.force) return;
    const sound = soundMap.get(id);
    if (!canPlay(sound)) return;

    const now = Date.now();
    const cd = sound.cooldownMs || options.cooldownMs || 0;
    if (cd && now - (lastPlayed.get(id) || 0) < cd) return;
    lastPlayed.set(id, now);

    const vol = options.volume != null ? options.volume : effectiveVolume(sound);
    if (vol <= 0) return;

    const src = normalizeSrc(sound.src);
    const a = borrowAudio();
    a.loop = false;
    a.volume = vol;
    a.src = src;
    a.currentTime = 0;
    a.play().catch(() => {});
  }

  function playFirst(ids, options) {
    if (!ids || !ids.length) return;
    for (let i = 0; i < ids.length; i++) {
      const s = soundMap.get(ids[i]);
      if (canPlay(s)) {
        play(ids[i], options);
        return;
      }
    }
  }

  function stopLoops() {
    loopNodes.forEach((a) => {
      a.pause();
      a.removeAttribute("src");
    });
    loopNodes.clear();
  }

  function startLoops() {
    if (!catalog || !unlocked) return;
    stopLoops();
    const pk = pageKey();
    (catalog.sounds || []).forEach((sound) => {
      if (!sound.loop || !canPlay(sound) || !pageMatches(sound.pages)) return;
      const src = normalizeSrc(sound.src);
      const a = new Audio(src);
      a.loop = true;
      a.volume = effectiveVolume(sound);
      loopNodes.set(sound.id, a);
      a.play().catch(() => {});
    });
  }

  function applyLoopVolumes() {
    loopNodes.forEach((a, id) => {
      const sound = soundMap.get(id);
      if (sound) a.volume = effectiveVolume(sound);
    });
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    startLoops();
    document.documentElement.classList.add("sounds-unlocked");
  }

  function wireUnlock() {
    const once = () => {
      unlock();
      document.removeEventListener("pointerdown", once, true);
      document.removeEventListener("keydown", once, true);
    };
    document.addEventListener("pointerdown", once, true);
    document.addEventListener("keydown", once, true);
  }

  function playLayerHover(layerId) {
    const id = layerId ? `room.${layerId}.hover` : "room.hotspot.hover";
    if (soundMap.has(id) && canPlay(soundMap.get(id))) play(id);
    else play("room.hotspot.hover");
  }

  function playLayerClick(layerId) {
    if (layerId === "cd") {
      playFirst(["music.overlay.open"]);
      return;
    }
    playFirst([layerId ? `room.${layerId}.click` : null, "room.hotspot.click"].filter(Boolean));
  }

  function setMixerOpen(open, fromHistory) {
    if (!mixerEl) return;
    const panel = mixerEl.querySelector("#sound-mixer-panel");
    const toggle = mixerEl.querySelector("#sound-mixer-toggle");
    const isOpen = mixerEl.classList.contains("open");
    if (open === isOpen) return;
    if (!open) {
      if (!fromHistory) {
        SiteHistory.dismiss();
        return;
      }
      panel.hidden = true;
      mixerEl.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      return;
    }
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    mixerEl.classList.add("open");
    SiteHistory.push(() => setMixerOpen(false, true));
  }

  function applyMixerIcon(theme) {
    const icon = theme?.soundMixer?.icon;
    const src = icon?._previewUrl || icon?.image;
    document.querySelectorAll(".sound-mixer__toggle").forEach((btn) => {
      let slot = btn.querySelector(".sound-mixer__icon, .sound-mixer__icon-img");
      if (!slot) {
        slot = document.createElement("span");
        slot.className = "sound-mixer__icon";
        slot.setAttribute("aria-hidden", "true");
        btn.appendChild(slot);
      }
      if (src) {
        if (slot.tagName !== "IMG") {
          const img = document.createElement("img");
          img.className = "sound-mixer__icon-img";
          img.alt = "";
          img.setAttribute("aria-hidden", "true");
          slot.replaceWith(img);
          slot = img;
        }
        slot.src = src;
      } else if (slot.tagName === "IMG") {
        const span = document.createElement("span");
        span.className = "sound-mixer__icon";
        span.setAttribute("aria-hidden", "true");
        span.textContent = "♪";
        slot.replaceWith(span);
      } else {
        slot.textContent = "♪";
      }
    });
  }

  function ensureMixer() {
    if (mixerEl || document.getElementById("sound-mixer")) return;
    const wrap = document.createElement("div");
    wrap.id = "sound-mixer";
    wrap.className = "sound-mixer";
    wrap.innerHTML =
      '<button type="button" class="sound-mixer__toggle" id="sound-mixer-toggle" aria-expanded="false" aria-controls="sound-mixer-panel" aria-label="Sound settings">' +
      '<span class="sound-mixer__icon" aria-hidden="true">♪</span></button>' +
      '<div class="sound-mixer__panel" id="sound-mixer-panel" hidden>' +
      '<p class="sound-mixer__title">Sound</p>' +
      '<label class="sound-mixer__row"><span>Master</span><input type="range" min="0" max="100" data-pref="master"></label>' +
      '<label class="sound-mixer__row"><span>Rain &amp; ambience</span><input type="range" min="0" max="100" data-pref="ambience"></label>' +
      '<label class="sound-mixer__row sound-mixer__row--check"><input type="checkbox" data-pref="muteAmbience"> Mute ambience</label>' +
      '<label class="sound-mixer__row"><span>Interactions</span><input type="range" min="0" max="100" data-pref="interactions"></label>' +
      '<label class="sound-mixer__row sound-mixer__row--check"><input type="checkbox" data-pref="muteInteractions"> Mute clicks &amp; hovers</label>' +
      '<p class="sound-mixer__hint">Sounds start after your first tap or click on the page.</p>' +
      "</div>";
    document.body.appendChild(wrap);
    mixerEl = wrap;

    const toggle = wrap.querySelector("#sound-mixer-toggle");
    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = mixerEl.classList.contains("open");
      setMixerOpen(isOpen ? false : true, isOpen);
    });
    document.addEventListener("click", (e) => {
      if (!mixerEl.classList.contains("open")) return;
      if (!mixerEl.contains(e.target)) setMixerOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mixerEl.classList.contains("open")) setMixerOpen(false);
    });

    wrap.querySelectorAll("[data-pref]").forEach((el) => {
      const key = el.dataset.pref;
      if (el.type === "checkbox") {
        el.checked = Boolean(prefs[key]);
        el.addEventListener("change", () => {
          prefs[key] = el.checked;
          savePrefs();
        });
      } else {
        el.value = String(Math.round((prefs[key] ?? 1) * 100));
        el.addEventListener("input", () => {
          prefs[key] = parseInt(el.value, 10) / 100;
          savePrefs();
        });
      }
    });
    updateMixerUI();
    if (window.SiteTheme?.data) applyMixerIcon(window.SiteTheme.data);
  }

  document.addEventListener("site:theme", (e) => applyMixerIcon(e.detail));

  function updateMixerUI() {
    if (!mixerEl) return;
    mixerEl.querySelectorAll("[data-pref]").forEach((el) => {
      const key = el.dataset.pref;
      if (el.type === "checkbox") el.checked = Boolean(prefs[key]);
      else if (el.type === "range") el.value = String(Math.round((prefs[key] ?? 1) * 100));
    });
  }

  function getCatalog() {
    return catalog;
  }

  function setCatalog(data) {
    catalog = data;
    buildMap(catalog);
    if (unlocked) startLoops();
  }

  function getPrefs() {
    return { ...prefs };
  }

  function setPrefs(next) {
    prefs = { ...prefs, ...next };
    savePrefs();
  }

  load();

  return {
    load,
    play,
    playFirst,
    playLayerHover,
    playLayerClick,
    unlock,
    startLoops,
    stopLoops,
    getCatalog,
    setCatalog,
    getPrefs,
    setPrefs,
    effectiveVolume,
    pageKey,
    canPlay,
    normalizeSrc,
    applyMixerIcon,
  };
})();
