/* CD ring overlay — drag to rotate, top CD is focused; deck controls below. */
window.MusicPlayer = (function () {
  const STORAGE_KEY = "portfolioMusicState";
  const PIVOT_Y = 0.9;
  const VISIBLE_ARC_SLOTS = 7;
  const VOL_STEP = 0.08;
  const DEFAULT_VOLUME = 0.75;
  const FADE_IN_MS = 450;
  const FADE_OUT_MS = 280;

  const audio = new Audio();
  audio.preload = "metadata";

  let playlists = [];
  let state = { playlistId: null, trackIndex: 0, shuffle: false, playing: false, volume: DEFAULT_VOLUME };
  let intentPlaying = false;
  let pausedForTab = false;
  let pendingSeek = 0;
  let shuffleOrder = [];
  let shufflePos = 0;

  let focusIndex = 0;
  let ringEl = null;
  let ringStageEl = null;
  let trackEl = null;
  let dragOffset = 0;
  let dragActive = false;
  let dragStartAngle = 0;
  let dragStartFocus = 0;

  let overlayEl, tipEl, tipTitle, tipDesc, miniEl;
  let pageAbort = null;
  let configLoaded = false;
  let fadeRaf = null;
  let fadeToken = 0;
  const listeners = new Set();

  function cancelFade() {
    fadeToken += 1;
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    fadeRaf = null;
  }

  function fadeVolumeTo(target, ms, onDone) {
    cancelFade();
    const token = fadeToken;
    const from = audio.volume;
    const start = performance.now();
    const tick = (now) => {
      if (token !== fadeToken) return;
      const p = Math.min(1, (now - start) / ms);
      audio.volume = from + (target - from) * p;
      if (p < 1) fadeRaf = requestAnimationFrame(tick);
      else {
        fadeRaf = null;
        onDone?.();
      }
    };
    fadeRaf = requestAnimationFrame(tick);
  }

  function fadeOutForNav(ms = FADE_OUT_MS) {
    if (!audio.src || audio.paused) return;
    fadeVolumeTo(0, ms);
  }

  function fadeInFromResume() {
    const target = state.volume;
    audio.volume = 0;
    fadeVolumeTo(target, FADE_IN_MS);
  }

  function emit() {
    const snap = getPublicState();
    listeners.forEach((fn) => fn(snap));
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
    } catch (_) {}
  }

  function formatRemaining(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return "-0:00";
    const s = Math.ceil(seconds);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `-${m}:${String(sec).padStart(2, "0")}`;
  }

  function applyPendingSeek() {
    if (!pendingSeek || !audio.duration || !Number.isFinite(audio.duration)) return;
    const t = Math.max(0, Math.min(pendingSeek, audio.duration - 0.05));
    try {
      audio.currentTime = t;
    } catch (_) {}
    pendingSeek = 0;
  }

  function getPublicState() {
    const pl = getPlaylist();
    const track = getTrack();
    return {
      playlistId: state.playlistId,
      playlistTitle: pl ? pl.title || pl.name || pl.id : "",
      playlistCover: pl ? pl.cover || "" : "",
      trackIndex: state.trackIndex,
      trackTitle: track ? track.title || "Untitled" : "",
      trackArtist: track ? track.artist || "" : "",
      shuffle: state.shuffle,
      playing: intentPlaying,
      intentPlaying,
      volume: state.volume,
      currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      trackSrc: audio.dataset.trackSrc || "",
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      hasPlaylist: Boolean(pl),
      hasTracks: Boolean(pl && pl.tracks && pl.tracks.length),
    };
  }

  function getPlaylist(id) {
    const pid = id != null ? id : state.playlistId;
    return playlists.find((p) => p.id === pid) || null;
  }

  function getFocusedPlaylist() {
    const n = playlists.length;
    if (!n) return null;
    return playlists[wrapIndex(Math.round(focusIndex + dragOffset), n)] || null;
  }

  function getTrack() {
    const pl = getPlaylist();
    if (!pl || !pl.tracks || !pl.tracks.length) return null;
    const idx = state.trackIndex;
    if (idx < 0 || idx >= pl.tracks.length) return null;
    return pl.tracks[idx];
  }

  function wrapIndex(i, n) {
    if (!n) return 0;
    return ((i % n) + n) % n;
  }

  function wrapOffset(offset, n) {
    if (n <= 1) return offset;
    let o = offset;
    while (o > n / 2) o -= n;
    while (o < -n / 2) o += n;
    return o;
  }

  function buildShuffleOrder(n) {
    const arr = Array.from({ length: n }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function syncShuffleOrder() {
    const pl = getPlaylist();
    const n = pl && pl.tracks ? pl.tracks.length : 0;
    if (!n) {
      shuffleOrder = [];
      shufflePos = 0;
      return;
    }
    shuffleOrder = buildShuffleOrder(n);
    const pos = shuffleOrder.indexOf(state.trackIndex);
    shufflePos = pos >= 0 ? pos : 0;
  }

  function normalizeAssetPath(path) {
    if (!path) return "";
    const coverMatch = /^content\/images\/music\/covers\/([^/]+)\.png$/i.exec(path);
    if (coverMatch) return `music/${coverMatch[1]}/cover.png`;
    return path.replace(/^content\/audio\/music\//, "music/");
  }

  async function loadConfig() {
    try {
      const fetchJson = window.Site?.fetchJson?.bind(Site);
      let data = null;
      if (fetchJson) {
        try {
          data = await fetchJson("music/catalog.json");
        } catch (_) {
          try {
            data = await fetchJson("content/music.json");
          } catch (_) {}
        }
      } else {
        let res = await fetch("music/catalog.json", { cache: "no-store" });
        if (!res.ok) res = await fetch("content/music.json", { cache: "no-store" });
        if (res.ok) data = await res.json();
      }
      if (!data) return;
      if (Array.isArray(data.playlists)) {
        playlists = data.playlists
          .slice()
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map((p) => ({
            id: p.id || p.slug || "playlist",
            title: p.title || p.name || p.id,
            description: p.description || "",
            cover: normalizeAssetPath(p.cover || ""),
            tracks: (p.tracks || []).map((t) => ({
              title: t.title || "Untitled",
              artist: t.artist || "",
              src: normalizeAssetPath(t.src || t.file || ""),
            })),
          }));
      }
    } catch (_) {}
  }

  function restoreSession() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.playlistId && playlists.some((p) => p.id === saved.playlistId)) {
        state.playlistId = saved.playlistId;
        state.trackIndex = saved.trackIndex || 0;
        state.shuffle = Boolean(saved.shuffle);
        intentPlaying = Boolean(saved.intentPlaying ?? saved.playing);
        state.playing = intentPlaying;
        if (typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 1) {
          state.volume = saved.volume;
        }
        pendingSeek = typeof saved.currentTime === "number" ? saved.currentTime : 0;
        audio.volume = state.volume;
        syncShuffleOrder();
      }
    } catch (_) {}
    audio.volume = state.volume;
  }

  function syncFocusFromPlaylist() {
    if (!playlists.length) return;
    const idx = playlists.findIndex((p) => p.id === state.playlistId);
    focusIndex = idx >= 0 ? idx : 0;
  }

  function loadTrack(play) {
    const track = getTrack();
    if (!track || !track.src) {
      audio.removeAttribute("src");
      delete audio.dataset.trackSrc;
      audio.load();
      state.playing = false;
      emit();
      return false;
    }
    if (audio.dataset.trackSrc !== track.src) {
      audio.src = track.src;
      audio.dataset.trackSrc = track.src;
      const seekTo = pendingSeek;
      const onMeta = () => {
        audio.removeEventListener("loadedmetadata", onMeta);
        if (seekTo > 0) {
          pendingSeek = seekTo;
          applyPendingSeek();
        }
        if (play) startPlayback();
        else {
          updateTimelineUI();
          emit();
        }
      };
      audio.addEventListener("loadedmetadata", onMeta);
      audio.load();
      if (!play) emit();
      return true;
    }
    applyPendingSeek();
    if (play) startPlayback();
    else {
      updateTimelineUI();
      emit();
    }
    return true;
  }

  function startPlayback() {
    intentPlaying = true;
    const shouldFadeIn = audio.volume <= 0.01 && state.volume > 0;
    audio.play().then(() => {
      state.playing = true;
      if (shouldFadeIn) fadeInFromResume();
      emit();
    }).catch(() => {
      intentPlaying = false;
      state.playing = false;
      emit();
    });
  }

  function selectPlaylist(id, autoPlay) {
    const pl = playlists.find((p) => p.id === id);
    if (!pl) return;
    state.playlistId = id;
    state.trackIndex = 0;
    pendingSeek = 0;
    syncShuffleOrder();
    loadTrack(Boolean(autoPlay));
    const idx = playlists.findIndex((p) => p.id === id);
    if (idx >= 0) focusIndex = idx;
    layoutRing();
    updateFocusUI();
  }

  function setFocusIndex(i) {
    if (!playlists.length) return;
    focusIndex = wrapIndex(i, playlists.length);
    dragOffset = 0;
    layoutRing();
    updateFocusUI();
  }

  function arcSpanFor(n) {
    if (n <= 1) return Math.PI * 0.55;
    const slots = Math.min(n, VISIBLE_ARC_SLOTS);
    return Math.min(Math.PI * 1.05, Math.PI * (0.72 + slots * 0.05));
  }

  function stepRadFor(n) {
    if (n <= 1) return arcSpanFor(n);
    const spread = Math.min(n, VISIBLE_ARC_SLOTS);
    return arcSpanFor(n) / Math.max(spread - 1, 1);
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function getRingPivot() {
    const stage = ringStageEl;
    if (!stage) return { x: 0, y: 0 };
    const r = stage.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * PIVOT_Y };
  }

  function pointerAngle(e) {
    const p = getRingPivot();
    return Math.atan2(e.clientY - p.y, e.clientX - p.x);
  }

  function rotateFocus(delta) {
    if (!playlists.length) return;
    SiteSounds?.play?.("music.cd.focus");
    setFocusIndex(focusIndex + delta);
  }

  function ensurePlaylistForControls() {
    if (overlayEl?.classList.contains("open")) {
      const pl = getFocusedPlaylist();
      if (!pl) return false;
      if (state.playlistId !== pl.id) selectPlaylist(pl.id, false);
    }
    return Boolean(getPlaylist());
  }

  function togglePlay() {
    if (!ensurePlaylistForControls()) return;
    const pl = getPlaylist();
    if (!pl || !pl.tracks || !pl.tracks.length) {
      emit();
      return;
    }
    if (intentPlaying && !audio.paused) {
      intentPlaying = false;
      audio.pause();
      emit();
      return;
    }
    intentPlaying = true;
    if (!audio.src) loadTrack(true);
    else audio.play().catch(() => {
      intentPlaying = false;
      emit();
    });
  }

  function pickShuffleStart(n, avoidIndex) {
    shuffleOrder = buildShuffleOrder(n);
    if (n <= 1) {
      shufflePos = 0;
      return shuffleOrder[0];
    }
    shufflePos = Math.floor(Math.random() * n);
    let guard = 0;
    while (shuffleOrder[shufflePos] === avoidIndex && guard++ < 24) {
      shufflePos = Math.floor(Math.random() * n);
    }
    return shuffleOrder[shufflePos];
  }

  function toggleShuffle() {
    if (!ensurePlaylistForControls()) return;
    const pl = getPlaylist();
    const n = pl?.tracks?.length || 0;
    if (!n) {
      emit();
      return;
    }
    const wasOn = state.shuffle;
    state.shuffle = !state.shuffle;
    if (state.shuffle && !wasOn) {
      state.trackIndex = pickShuffleStart(n, state.trackIndex);
      intentPlaying = true;
      loadTrack(true);
      return;
    }
    if (!state.shuffle) syncShuffleOrder();
    emit();
  }

  function next(forcePlay) {
    if (!ensurePlaylistForControls()) return;
    const pl = getPlaylist();
    if (!pl || !pl.tracks || !pl.tracks.length) return;
    const n = pl.tracks.length;
    if (state.shuffle) {
      shufflePos = (shufflePos + 1) % n;
      state.trackIndex = shuffleOrder[shufflePos];
    } else {
      state.trackIndex = (state.trackIndex + 1) % n;
    }
    const shouldPlay = forcePlay === true ? true : intentPlaying;
    if (shouldPlay) intentPlaying = true;
    pendingSeek = 0;
    loadTrack(shouldPlay);
  }

  function prev() {
    if (!ensurePlaylistForControls()) return;
    const pl = getPlaylist();
    if (!pl || !pl.tracks || !pl.tracks.length) return;
    if (audio.currentTime > 3) {
      audio.currentTime = 0;
      pendingSeek = 0;
      emit();
      return;
    }
    const n = pl.tracks.length;
    if (state.shuffle) {
      shufflePos = (shufflePos - 1 + n) % n;
      state.trackIndex = shuffleOrder[shufflePos];
    } else {
      state.trackIndex = (state.trackIndex - 1 + n) % n;
    }
    pendingSeek = 0;
    loadTrack(intentPlaying);
  }

  audio.addEventListener("ended", () => next(true));
  audio.addEventListener("loadedmetadata", () => {
    applyPendingSeek();
    updateTimelineUI();
  });
  let lastTimeSave = 0;
  audio.addEventListener("timeupdate", () => {
    updateTimelineUI();
    const now = Date.now();
    if (now - lastTimeSave > 1500 && !audio.paused) {
      lastTimeSave = now;
      emit();
    }
  });
  audio.addEventListener("play", () => {
    if (!pausedForTab) {
      intentPlaying = true;
      state.playing = true;
      updatePlayButtons();
      emit();
    }
  });
  audio.addEventListener("pause", () => {
    if (pausedForTab) {
      state.playing = false;
      updatePlayButtons();
      updateMini();
      return;
    }
    state.playing = false;
    updatePlayButtons();
    emit();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pausedForTab = true;
      if (!audio.paused) audio.pause();
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(getPublicState()));
      } catch (_) {}
      updatePlayButtons();
      updateMini();
      return;
    }
    pausedForTab = false;
    updatePlayButtons();
    updateMini();
  });

  window.addEventListener("pagehide", () => {
    cancelFade();
    if (!audio.paused && audio.src) audio.volume = 0;
    try {
      const snap = getPublicState();
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
    } catch (_) {}
  });

  function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s == null ? "" : s;
    return d.innerHTML;
  }

  function escapeAttr(s) {
    return String(s == null ? "" : s).replace(/"/g, "&quot;");
  }

  function getDiscs() {
    return trackEl ? [...trackEl.querySelectorAll(".cd-disc")] : [];
  }

  function layoutRing() {
    const n = playlists.length;
    const stage = ringStageEl;
    if (!stage || !n) return;

    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const cx = w * 0.5;
    const cy = h * PIVOT_Y;
    const discs = getDiscs();
    const sample = discs[0];
    const discPx = sample
      ? sample.offsetWidth || parseFloat(getComputedStyle(sample).width) || 96
      : 96;
    const radius = Math.max(
      discPx * 1.6,
      Math.min(w * 0.46, h * 0.86) - discPx * 0.25
    );
    const step = stepRadFor(n);
    const virtualFocus = focusIndex + dragOffset;

    const halfWindow = VISIBLE_ARC_SLOTS * 0.5 + 0.25;

    discs.forEach((btn) => {
      const i = Number(btn.dataset.index);
      if (Number.isNaN(i)) return;
      const offset = wrapOffset(i - virtualFocus, n);
      const angle = -Math.PI / 2 + offset * step;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const dist = Math.abs(offset);
      const scale =
        dist < 0.35
          ? 1.42
          : dist < 1.1
            ? 0.8 - (dist - 0.35) * 0.14
            : Math.max(0.5, 0.72 - dist * 0.16);
      const tilt = offset * 6;
      const onArc = dist <= halfWindow && Math.sin(angle) <= 0.06;

      btn.style.left = x + "px";
      btn.style.top = y + "px";
      btn.style.setProperty("--scale", String(scale));
      btn.style.opacity = onArc ? "1" : "0";
      btn.style.pointerEvents = onArc ? "auto" : "none";
      btn.style.zIndex = String(12 + Math.round(Math.sin(angle) * 10) + (dist < 0.35 ? 20 : 0));
      btn.style.transform =
        "translate(-50%, -50%) scale(" + scale + ") rotate(" + tilt + "deg)";
      btn.classList.toggle("is-focused", dist < 0.35);
      btn.classList.toggle("is-active", btn.dataset.id === state.playlistId);
    });

    if (ringEl) {
      ringEl.style.setProperty("--dial-r", radius + "px");
      ringEl.style.setProperty("--dial-pivot-y", PIVOT_Y * 100 + "%");
      const focusHalf = (discPx * 1.42) / 2;
      ringEl.style.setProperty("--tip-lift", Math.round(focusHalf + 26) + "px");
    }
  }

  function snapDragFocus() {
    if (!playlists.length) return;
    const n = playlists.length;
    focusIndex = wrapIndex(Math.round(focusIndex + dragOffset), n);
    dragOffset = 0;
    ringStageEl?.classList.remove("is-dragging");
    layoutRing();
    updateFocusUI();
  }

  function updateFocusUI() {
    const pl = getFocusedPlaylist();
    if (pl && tipTitle && tipDesc) {
      tipTitle.textContent = pl.title || pl.id;
      tipDesc.textContent = pl.description || "";
    }
    if (tipEl && overlayEl?.classList.contains("open")) {
      tipEl.classList.add("open");
      tipEl.setAttribute("aria-hidden", "false");
    } else if (tipEl) {
      tipEl.classList.remove("open");
      tipEl.setAttribute("aria-hidden", "true");
    }
    updatePlayButtons();
  }

  function buildDiscFace(pl) {
    return window.MusicIcons?.discFaceHtml?.(pl.cover || "") || "";
  }

  function renderRing() {
    if (!trackEl) return;
    trackEl.innerHTML = "";
    playlists.forEach((pl, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cd-disc";
      btn.dataset.id = pl.id;
      btn.dataset.index = String(i);
      btn.setAttribute("aria-label", (pl.title || pl.id) + " — select playlist");
      btn.innerHTML = buildDiscFace(pl);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (btn.dataset.dragged === "1") {
          btn.dataset.dragged = "0";
          return;
        }
        SiteSounds?.playFirst?.(["music.cd.select"]);
        setFocusIndex(i);
        selectPlaylist(pl.id, false);
      });
      btn.addEventListener("dblclick", (e) => {
        e.stopPropagation();
        SiteSounds?.playFirst?.(["music.cd.play"]);
        setFocusIndex(i);
        selectPlaylist(pl.id, true);
        showMini();
      });
      trackEl.appendChild(btn);
    });
    syncFocusFromPlaylist();
    requestAnimationFrame(() => {
      layoutRing();
      updateFocusUI();
    });
  }

  function wireRing() {
    if (!ringStageEl) return;

    let moved = false;
    let pressDisc = null;

    const beginDrag = (e) => {
      if (e.button !== 0) return;
      dragActive = true;
      moved = false;
      pressDisc = e.target.closest?.(".cd-disc") || null;
      dragStartAngle = pointerAngle(e);
      dragStartFocus = focusIndex + dragOffset;
      ringStageEl.classList.add("is-grabbing", "is-dragging");
      ringStageEl.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e) => {
      if (!dragActive) return;
      const delta = normalizeAngle(pointerAngle(e) - dragStartAngle);
      if (Math.abs(delta) > 0.04) moved = true;
      const step = stepRadFor(playlists.length);
      dragOffset = dragStartFocus + delta / step - focusIndex;
      layoutRing();
      if (moved) updateFocusUI();
    };

    const endDrag = (e) => {
      if (!dragActive) return;
      if (moved && pressDisc) pressDisc.dataset.dragged = "1";
      dragActive = false;
      pressDisc = null;
      ringStageEl.classList.remove("is-grabbing");
      try {
        ringStageEl.releasePointerCapture(e.pointerId);
      } catch (_) {}
      snapDragFocus();
    };

    ringStageEl.addEventListener("pointerdown", beginDrag);
    ringStageEl.addEventListener("pointermove", onPointerMove);
    ringStageEl.addEventListener("pointerup", endDrag);
    ringStageEl.addEventListener("pointercancel", endDrag);

    ringStageEl.addEventListener(
      "wheel",
      (e) => {
        if (!overlayEl?.classList.contains("open")) return;
        const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        if (Math.abs(delta) < 2) return;
        rotateFocus(delta > 0 ? 1 : -1);
        e.preventDefault();
      },
      { passive: false }
    );

    window.addEventListener("resize", () => {
      if (overlayEl?.classList.contains("open")) layoutRing();
    });
  }

  function onMusicOverlayKeydown(e) {
    if (!overlayEl?.classList.contains("open")) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      rotateFocus(-1);
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      rotateFocus(1);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeOverlay();
    }
  }

  function applyThemeIcons(themeData) {
    const icons = themeData?.music?.icons;
    if (!icons) return;
    ["shuffle", "prev", "play", "pause", "next", "volDown", "volUp"].forEach((act) => {
      const src = icons[act]?._previewUrl || icons[act]?.image;
      document.querySelectorAll(`[data-icon="${act}"]`).forEach((img) => {
        if (src) {
          img.src = src;
          img.hidden = false;
        } else {
          img.removeAttribute("src");
          img.hidden = true;
        }
      });
    });
  }

  function mountDeckControls() {
    const deck = document.querySelector(".music-deck-center");
    if (!deck) return;
    deck.innerHTML = window.MusicIcons?.controlsHtml?.() || "";
    bindControls(deck);
    applyThemeIcons(window.SiteTheme?.data);
  }

  function bindControls(root) {
    if (!root) return;
    const stop = (e) => e.stopPropagation();
    root.querySelector('[data-act="play"]')?.addEventListener("click", (e) => {
      stop(e);
      SiteSounds?.playFirst?.(["music.transport.play", "music.transport"]);
      togglePlay();
    });
    root.querySelector('[data-act="next"]')?.addEventListener("click", (e) => {
      stop(e);
      SiteSounds?.playFirst?.(["music.transport.next", "music.transport"]);
      next();
    });
    root.querySelector('[data-act="prev"]')?.addEventListener("click", (e) => {
      stop(e);
      SiteSounds?.playFirst?.(["music.transport.prev", "music.transport"]);
      prev();
    });
    root.querySelector('[data-act="shuffle"]')?.addEventListener("click", (e) => {
      stop(e);
      SiteSounds?.playFirst?.(["music.transport.shuffle", "music.transport"]);
      toggleShuffle();
    });
    bindVolume(root);
  }

  function setVolume(v) {
    cancelFade();
    state.volume = Math.max(0, Math.min(1, v));
    audio.volume = state.volume;
    updateVolumeUI();
    emit();
  }

  function adjustVolume(delta) {
    setVolume(state.volume + delta);
  }

  function bindVolume(root) {
    if (!root || root.dataset.volBound === "1") return;
    root.dataset.volBound = "1";
    const stop = (e) => e.stopPropagation();
    root.querySelector('[data-vol="down"]')?.addEventListener("click", (e) => {
      stop(e);
      SiteSounds?.play?.("music.volume.step");
      adjustVolume(-VOL_STEP);
    });
    root.querySelector('[data-vol="up"]')?.addEventListener("click", (e) => {
      stop(e);
      SiteSounds?.play?.("music.volume.step");
      adjustVolume(VOL_STEP);
    });
  }

  function updateVolumeUI() {
    const pct = Math.round(state.volume * 100) + "%";
    document.querySelectorAll("[data-vol-fill]").forEach((fill) => {
      fill.style.width = pct;
    });
    document.querySelectorAll("[data-music-volume]").forEach((bar) => {
      bar.setAttribute("aria-valuenow", String(Math.round(state.volume * 100)));
      bar.setAttribute("aria-valuemin", "0");
      bar.setAttribute("aria-valuemax", "100");
      bar.setAttribute("role", "slider");
      bar.setAttribute("aria-label", "Volume");
    });
  }

  function updateTimelineUI() {
    const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
    const cur = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
    const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
    const remaining = dur > 0 ? Math.max(0, dur - cur) : 0;
    document.querySelectorAll("[data-mini-scrub-fill]").forEach((el) => {
      el.style.width = pct + "%";
    });
    document.querySelectorAll("[data-mini-scrub-thumb]").forEach((el) => {
      el.style.left = pct + "%";
    });
    document.querySelectorAll("[data-mini-time]").forEach((el) => {
      el.textContent = formatRemaining(remaining);
    });
    document.querySelectorAll("[data-mini-scrub]").forEach((el) => {
      el.setAttribute("aria-valuenow", String(Math.round(pct)));
    });
  }

  function bindTimeline(root) {
    const scrub = root?.querySelector("[data-mini-scrub]");
    if (!scrub || scrub.dataset.bound === "1") return;
    scrub.dataset.bound = "1";
    let dragging = false;
    const seekFromEvent = (e) => {
      const rect = scrub.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      if (audio.duration && Number.isFinite(audio.duration)) {
        audio.currentTime = ratio * audio.duration;
        pendingSeek = audio.currentTime;
        updateTimelineUI();
      }
    };
    scrub.addEventListener("pointerdown", (e) => {
      dragging = true;
      scrub.setPointerCapture(e.pointerId);
      seekFromEvent(e);
    });
    scrub.addEventListener("pointermove", (e) => {
      if (dragging) seekFromEvent(e);
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try {
        scrub.releasePointerCapture(e.pointerId);
      } catch (_) {}
      emit();
    };
    scrub.addEventListener("pointerup", endDrag);
    scrub.addEventListener("pointercancel", endDrag);
  }

  function updatePlayButtons() {
    const snap = getPublicState();
    const ctxId = state.playlistId;
    const showPause = intentPlaying && !audio.paused && Boolean(ctxId);

    document.querySelectorAll("[data-music-controls]").forEach((container) => {
      container.querySelectorAll('[data-act="play"]').forEach((playBtn) => {
        const label = playBtn.querySelector(".music-controls__label");
        if (label) label.textContent = showPause ? "Pause" : "Play";
        playBtn.setAttribute("aria-label", showPause ? "Pause" : "Play");
        playBtn.classList.toggle("is-playing", showPause);
        playBtn.classList.toggle("is-paused", !showPause);
        const playImg = playBtn.querySelector('[data-icon="play"]');
        const pauseImg = playBtn.querySelector('[data-icon="pause"]');
        if (playImg) playImg.hidden = !playImg.getAttribute("src") || showPause;
        if (pauseImg) pauseImg.hidden = !pauseImg.getAttribute("src") || !showPause;
      });
      container.querySelectorAll('[data-act="shuffle"]').forEach((btn) => {
        btn.classList.toggle("is-on", snap.shuffle && state.playlistId === ctxId);
        btn.setAttribute("aria-pressed", snap.shuffle && state.playlistId === ctxId ? "true" : "false");
      });
    });

    updateVolumeUI();
    updateTimelineUI();
    updateMini();
  }

  function ensureMiniPlayer() {
    let el = document.getElementById("mini-player");
    if (el) return el;
    el = document.createElement("div");
    el.id = "mini-player";
    el.className = "mini-player";
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
    return el;
  }

  function tryResumePlayback() {
    if (!intentPlaying || !state.playlistId || !getTrack()?.src) return;
    audio.volume = 0;
    audio.play().then(() => {
      fadeInFromResume();
    }).catch(() => {
      const resume = () => {
        document.removeEventListener("click", resume, true);
        document.removeEventListener("keydown", resume, true);
        if (intentPlaying) {
          audio.volume = 0;
          audio.play().then(() => fadeInFromResume()).catch(() => {});
        }
      };
      document.addEventListener("click", resume, true);
      document.addEventListener("keydown", resume, true);
    });
  }

  function buildMini(el) {
    const icons = window.MusicIcons?.miniControlsHtml?.() || window.MusicIcons?.controlsHtml?.() || "";
    el.innerHTML =
      `<button type="button" class="mini-player__disc-btn" id="mini-disc-btn" aria-label="Music player">` +
      `<span class="mini-player__disc cd-disc cd-disc--mini" id="mini-disc-art"></span></button>` +
      `<div class="mini-player__panel">` +
      `<div class="mini-player__timeline">` +
      `<div class="mini-player__scrub" data-mini-scrub role="slider" aria-label="Track position" aria-valuemin="0" aria-valuemax="100" tabindex="0">` +
      `<div class="mini-player__scrub-fill" data-mini-scrub-fill></div>` +
      `<div class="mini-player__scrub-thumb" data-mini-scrub-thumb></div></div>` +
      `<span class="mini-player__time" data-mini-time aria-live="off">-0:00</span></div>` +
      `<p class="mini-player__track" id="mini-track">—</p>` +
      `<p class="mini-player__playlist" id="mini-playlist">—</p>` +
      `<div class="mini-player__controls" data-music-controls>${icons}</div></div>`;
    bindControls(el);
    bindTimeline(el);
    applyThemeIcons(window.SiteTheme?.data);
    el.querySelector("#mini-disc-btn")?.addEventListener("click", () => togglePlay());
    updateVolumeUI();
    updateTimelineUI();
  }

  function updateMini() {
    if (!miniEl) return;
    const snap = getPublicState();
    if (!snap.playlistId) {
      miniEl.classList.remove("visible", "is-playing");
      return;
    }
    miniEl.classList.add("visible");
    miniEl.classList.toggle("is-playing", !audio.paused && Boolean(snap.playlistId));
    const trackElMini = document.getElementById("mini-track");
    const plEl = document.getElementById("mini-playlist");
    const discArt = document.getElementById("mini-disc-art");
    if (trackElMini) {
      trackElMini.textContent = snap.hasTracks
        ? snap.trackTitle + (snap.trackArtist ? " · " + snap.trackArtist : "")
        : "Add tracks in admin";
    }
    if (plEl) plEl.textContent = snap.playlistTitle || "Playlist";
    if (discArt) {
      discArt.innerHTML = buildDiscFace({ cover: snap.playlistCover });
    }
  }

  function showMini() {
    if (!miniEl) return;
    miniEl.classList.add("visible");
    updateMini();
  }

  function openOverlay() {
    if (!overlayEl || overlayEl.classList.contains("open")) return;
    overlayEl.classList.add("open");
    overlayEl.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    SiteSounds?.play?.("music.overlay.open");
    SiteHistory.push(() => closeOverlay(true));
    syncFocusFromPlaylist();
    dragOffset = 0;
    renderRing();
    requestAnimationFrame(() => {
      layoutRing();
      updateFocusUI();
      overlayEl.focus({ preventScroll: true });
    });
    updatePlayButtons();
  }

  function closeOverlay(fromHistory) {
    if (!overlayEl || !overlayEl.classList.contains("open")) return;
    if (!fromHistory) {
      SiteHistory.dismiss();
      return;
    }
    SiteSounds?.playFirst?.(["music.overlay.close"]);
    overlayEl.classList.remove("open");
    overlayEl.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    tipEl?.classList.remove("open");
    if (state.playlistId) showMini();
  }

  function shouldInitMusicNow() {
    if (document.getElementById("hs-music")) return true;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.playlistId) return true;
      }
    } catch (_) {}
    return false;
  }

  function scheduleInit() {
    const run = () => {
      init().catch(() => {});
    };
    if (shouldInitMusicNow()) {
      run();
      return;
    }
    if ("requestIdleCallback" in window) {
      requestIdleCallback(run, { timeout: 4000 });
    } else {
      setTimeout(run, 2000);
    }
  }

  async function init() {
    if (!configLoaded) {
      await loadConfig();
      configLoaded = true;
    }
    restoreSession();
    bindPageControls();
  }

  function bindPageControls() {
    pageAbort?.abort();
    pageAbort = new AbortController();
    const sig = pageAbort.signal;

    overlayEl = document.getElementById("music-overlay");
    ringEl = document.getElementById("cd-ring");
    ringStageEl = document.getElementById("cd-ring-stage");
    trackEl = document.getElementById("music-cd-track");
    tipEl = document.getElementById("music-tip");
    tipTitle = document.getElementById("music-tip-title");
    tipDesc = document.getElementById("music-tip-desc");

    mountDeckControls();
    wireRing();

    document.getElementById("cd-ring-prev")?.addEventListener(
      "click",
      () => rotateFocus(-1),
      { signal: sig }
    );
    document.getElementById("cd-ring-next")?.addEventListener(
      "click",
      () => rotateFocus(1),
      { signal: sig }
    );

    overlayEl?.setAttribute("tabindex", "-1");

    miniEl = ensureMiniPlayer();
    buildMini(miniEl);

    document.getElementById("music-back")?.addEventListener("click", closeOverlay, { signal: sig });
    document.getElementById("hs-music")?.addEventListener(
      "click",
      (e) => {
        e.stopPropagation();
        openOverlay();
      },
      { signal: sig }
    );
    overlayEl?.addEventListener(
      "click",
      (e) => {
        if (e.target === overlayEl) closeOverlay();
      },
      { signal: sig }
    );

    if (state.playlistId) {
      showMini();
      loadTrack(false);
      if (intentPlaying && !document.hidden) tryResumePlayback();
      updatePlayButtons();
    }
  }

  document.addEventListener("site:theme", (e) => applyThemeIcons(e.detail));
  document.addEventListener("keydown", onMusicOverlayKeydown, true);
  document.addEventListener("site:enter", () => {
    if (document.getElementById("music-overlay") || document.getElementById("hs-music")) {
      init().catch(() => {});
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleInit);
  } else {
    scheduleInit();
  }

  return {
    openOverlay,
    closeOverlay,
    selectPlaylist,
    togglePlay,
    next,
    prev,
    toggleShuffle,
    fadeOutForNav,
    getState: getPublicState,
    getPlaylists: () => playlists.slice(),
  };
})();
