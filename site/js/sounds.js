/* Site-wide SFX + ambience — loads sounds/catalog.json, user mixer in localStorage. */
window.SiteSounds = (function () {
  const PREFS_KEY = "portfolioSoundPrefs";
  const SESSION_UNLOCK_KEY = "portfolioSoundsUnlocked";
  const LOOP_STATE_KEY = "portfolioLoopPositions";
  const LOOPS_ACTIVE_KEY = "portfolioLoopsActive";
  const EPOCH_KEY = "portfolioAmbienceEpoch";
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
  let draftPrefs = null;
  let mixerDirty = false;
  let loopsPausedForTab = false;
  let navigateHooked = false;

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

  function activePrefs() {
    return draftPrefs || prefs;
  }

  function effectiveVolume(sound) {
    const p = activePrefs();
    const group = sound.group || "interactions";
    const groupMul = group === "ambience"
      ? (p.muteAmbience ? 0 : p.ambience)
      : (p.muteInteractions ? 0 : p.interactions);
    const groupDefault = catalog?.groups?.[group]?.defaultVolume ?? 1;
    return Math.max(0, Math.min(1, (sound.volume ?? 0.5) * groupDefault * groupMul * p.master));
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

  function readLoopState() {
    try {
      const raw = sessionStorage.getItem(LOOP_STATE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function computeResumeTime(saved) {
    if (!saved || typeof saved.t !== "number") return 0;
    const elapsed = (Date.now() - (saved.wall || 0)) / 1000;
    if (saved.dur > 0) return (saved.t + elapsed) % saved.dur;
    return saved.t + elapsed;
  }

  function startAmbienceEpoch() {
    try {
      if (!sessionStorage.getItem(EPOCH_KEY)) {
        sessionStorage.setItem(EPOCH_KEY, String(Date.now()));
      }
      sessionStorage.setItem(LOOPS_ACTIVE_KEY, "1");
    } catch (_) {}
  }

  function resolveLoopStartTime(saved, duration) {
    try {
      const epoch = parseInt(sessionStorage.getItem(EPOCH_KEY) || "0", 10);
      if (epoch > 0) {
        const elapsed = (Date.now() - epoch) / 1000;
        if (duration > 0 && isFinite(duration)) return elapsed % duration;
        return elapsed;
      }
    } catch (_) {}
    return computeResumeTime(saved);
  }

  function saveLoopState() {
    try {
      const positions = {};
      const wall = Date.now();
      loopNodes.forEach((a, id) => {
        if (!a.src) return;
        positions[id] = {
          t: a.currentTime || 0,
          wall,
          dur: a.duration && isFinite(a.duration) ? a.duration : 0,
        };
      });
      sessionStorage.setItem(LOOP_STATE_KEY, JSON.stringify(positions));
      if (Object.keys(positions).length) {
        sessionStorage.setItem(LOOPS_ACTIVE_KEY, "1");
      }
    } catch (_) {}
  }

  function prepareNavigate() {
    saveLoopState();
  }

  function loopsWantedOnPage() {
    const ids = new Set();
    if (!catalog) return ids;
    (catalog.sounds || []).forEach((sound) => {
      if (sound.loop && canPlay(sound) && pageMatches(sound.pages)) ids.add(sound.id);
    });
    return ids;
  }

  function restoreSession() {
    try {
      sessionStorage.removeItem("portfolioAmbienceHost");
      if (sessionStorage.getItem(SESSION_UNLOCK_KEY)) {
        ensureSoundEnabled();
      }
    } catch (_) {}
  }

  restoreSession();

  function ensureSoundEnabled() {
    unlocked = true;
    try {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, "1");
    } catch (_) {}
    document.documentElement.classList.add("sounds-unlocked");
  }

  function grantGesture() {
    ensureSoundEnabled();
    startAmbienceEpoch();
    syncLoopPlayback();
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
      preloadLoopAssets();
      ensureMixer();
      wireUnlock();
      wireNavigate();
      wireTabLifecycle();
      restoreSession();
      if (sessionStorage.getItem(SESSION_UNLOCK_KEY)) {
        syncLoopPlayback();
      }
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
    if (document.hidden && !options.allowHidden) return;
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
    saveLoopState();
    loopNodes.forEach((a) => {
      a.pause();
      a.removeAttribute("src");
    });
    loopNodes.clear();
  }

  function playLoopNode(a, sound) {
    if (!a || !sound) return;
    a.volume = effectiveVolume(sound);
    a.muted = false;
    const tryPlay = () => {
      a.play().catch(() => {});
    };
    if (a.readyState >= 2) tryPlay();
    else {
      a.addEventListener("canplaythrough", tryPlay, { once: true });
      a.addEventListener("loadeddata", tryPlay, { once: true });
      try {
        a.load();
      } catch (_) {}
    }
  }

  function preloadLoopAssets() {
    if (!catalog) return;
    (catalog.sounds || []).forEach((sound) => {
      if (!sound.loop || !canPlay(sound)) return;
      const src = normalizeSrc(sound.src);
      if (!src) return;
      const link = document.createElement("link");
      link.rel = "preload";
      link.as = "fetch";
      link.href = src;
      link.crossOrigin = "anonymous";
      document.head.appendChild(link);
    });
  }

  function attachLoopNode(sound, saved) {
    const a = new Audio();
    a.loop = true;
    a.preload = "auto";
    a.muted = false;
    a.src = normalizeSrc(sound.src);
    loopNodes.set(sound.id, a);

    const start = () => {
      const resumeAt = resolveLoopStartTime(saved, a.duration);
      if (resumeAt > 0) {
        try {
          const dur = a.duration;
          a.currentTime = dur && isFinite(dur) ? resumeAt % dur : resumeAt;
        } catch (_) {}
      }
      playLoopNode(a, sound);
    };

    a.addEventListener("loadedmetadata", start, { once: true });
    a.addEventListener("error", start, { once: true });
    try { a.load(); } catch (_) {}
  }

  function syncLoopsForPage() {
    if (!catalog || !unlocked) return;
    const want = loopsWantedOnPage();
    const saved = readLoopState();

    loopNodes.forEach((a, id) => {
      if (!want.has(id)) {
        a.pause();
        loopNodes.delete(id);
      }
    });

    want.forEach((id) => {
      const sound = soundMap.get(id);
      if (!sound) return;
      if (loopNodes.has(id)) {
        const node = loopNodes.get(id);
        if (node.paused || node.muted) playLoopNode(node, sound);
        else node.volume = effectiveVolume(sound);
        return;
      }
      attachLoopNode(sound, saved[id]);
    });
  }

  function startLoops() {
    syncLoopsForPage();
  }

  function applyLoopVolumes() {
    loopNodes.forEach((a, id) => {
      const sound = soundMap.get(id);
      if (sound) a.volume = effectiveVolume(sound);
    });
  }

  function pauseLoops() {
    saveLoopState();
    if (!loopNodes.size) {
      loopsPausedForTab = true;
      return;
    }
    loopNodes.forEach((a) => {
      if (!a.paused) a.pause();
    });
    loopsPausedForTab = true;
  }

  function resumeLoops() {
    if (!unlocked || document.hidden) return;
    loopsPausedForTab = false;
    ensureLoopsRunning();
  }

  function canAutoplayLoopsNow() {
    if (!unlocked || document.hidden) return false;
    try {
      return !!sessionStorage.getItem(SESSION_UNLOCK_KEY);
    } catch (_) {
      return false;
    }
  }

  function syncLoopPlayback() {
    if (!canAutoplayLoopsNow()) {
      if (loopNodes.size) pauseLoops();
      return;
    }
    loopsPausedForTab = false;
    ensureLoopsRunning();
  }

  function ensureLoopsRunning() {
    if (!catalog || !unlocked) return;
    syncLoopsForPage();
  }

  function unlock() {
    grantGesture();
  }

  function wireUnlock() {
    const onGesture = () => {
      if (!unlocked) grantGesture();
      else syncLoopPlayback();
    };
    document.addEventListener("pointerdown", onGesture, { capture: true });
    document.addEventListener("keydown", onGesture, { capture: true });
  }

  function wireNavigate() {
    if (navigateHooked) return;
    navigateHooked = true;
    window.addEventListener("pagehide", saveLoopState);
  }

  function wireTabLifecycle() {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        syncLoopPlayback();
        return;
      }
      try {
        if (sessionStorage.getItem("siteNavIn")) return;
      } catch (_) {}
      pauseLoops();
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        loopsPausedForTab = false;
        return;
      }
      if (!document.hidden) syncLoopPlayback();
    });
  }

  function beginMixerDraft() {
    draftPrefs = { ...prefs };
    mixerDirty = false;
    updateMixerUI();
    updateMixerSaveState();
  }

  function discardMixerDraft() {
    if (!draftPrefs) return;
    draftPrefs = null;
    mixerDirty = false;
    applyLoopVolumes();
    updateMixerUI();
    updateMixerSaveState();
  }

  function commitMixerDraft() {
    if (!draftPrefs) return;
    prefs = { ...draftPrefs };
    draftPrefs = null;
    mixerDirty = false;
    savePrefs();
    updateMixerSaveState();
  }

  function updateMixerSaveState() {
    if (!mixerEl) return;
    const btn = mixerEl.querySelector("#sound-mixer-save");
    if (btn) {
      btn.disabled = !mixerDirty;
      btn.textContent = mixerDirty ? "Save changes" : "Saved";
    }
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
      discardMixerDraft();
      panel.hidden = true;
      mixerEl.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      return;
    }
    beginMixerDraft();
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
      '<button type="button" class="sound-mixer__save" id="sound-mixer-save" disabled>Saved</button>' +
      '<p class="sound-mixer__hint">Rain and room ambience pick up where they left off as you browse. They pause when you leave this tab. First visit: Step Inside · Sound ON on the intro.</p>' +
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
          if (!draftPrefs) draftPrefs = { ...prefs };
          draftPrefs[key] = el.checked;
          mixerDirty = true;
          applyLoopVolumes();
          updateMixerSaveState();
        });
      } else {
        el.value = String(Math.round((prefs[key] ?? 1) * 100));
        el.addEventListener("input", () => {
          if (!draftPrefs) draftPrefs = { ...prefs };
          draftPrefs[key] = parseInt(el.value, 10) / 100;
          mixerDirty = true;
          applyLoopVolumes();
          updateMixerSaveState();
        });
      }
    });
    wrap.querySelector("#sound-mixer-save")?.addEventListener("click", () => {
      commitMixerDraft();
    });
    updateMixerUI();
    if (window.SiteTheme?.data) applyMixerIcon(window.SiteTheme.data);
  }

  document.addEventListener("site:theme", (e) => applyMixerIcon(e.detail));

  function updateMixerUI() {
    if (!mixerEl) return;
    const p = activePrefs();
    mixerEl.querySelectorAll("[data-pref]").forEach((el) => {
      const key = el.dataset.pref;
      if (el.type === "checkbox") el.checked = Boolean(p[key]);
      else if (el.type === "range") el.value = String(Math.round((p[key] ?? 1) * 100));
    });
  }

  function getCatalog() {
    return catalog;
  }

  function setCatalog(data) {
    catalog = data;
    buildMap(catalog);
    if (unlocked) syncLoopPlayback();
  }

  function getPrefs() {
    return { ...prefs };
  }

  function setPrefs(next) {
    prefs = { ...prefs, ...next };
    savePrefs();
  }

  function getLoopPlaybackState() {
    const out = {};
    loopNodes.forEach((a, id) => {
      out[id] = { currentTime: a.currentTime, paused: a.paused };
    });
    return out;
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
    pauseLoops,
    resumeLoops,
    syncLoopPlayback,
    grantGesture,
    prepareNavigate,
    saveLoopState,
    startAmbienceEpoch,
    applyMixerIcon,
    getLoopPlaybackState,
  };
})();
