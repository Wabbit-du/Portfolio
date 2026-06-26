(async function () {
  Site.initEnter();
  await window.RoomLoader?.load?.();

  const vnStage = document.getElementById("vn-stage");
  const vnBox = document.getElementById("vn-box");
  const vnScrim = document.getElementById("vn-scrim");
  const vnFaceImg = document.getElementById("vn-face-img");
  const vnUiBg = document.getElementById("vn-ui-bg");
  const vnUiFrame = document.getElementById("vn-ui-frame");
  const vnLine = document.getElementById("vn-line");
  const vnHints = document.getElementById("vn-hints");
  const vnAbout = document.getElementById("vn-about");
  const vnDismiss = document.getElementById("vn-dismiss");
  const vnThanks = document.getElementById("vn-thanks");
  const vnActions = document.querySelector(".vn-actions");

  const img = (id, state) => window.RoomLoader?.getImage?.(id, state) || "";
  const IMG = {
    characterDefault: img("character", "default") || "content/images/room/room-character-default.png",
    characterHover: img("character", "hover") || "content/images/room/character-hover-and-click.png",
    catDefault: img("cat", "default") || "content/images/room/room-cat-default.png",
    catActive: img("cat", "active") || "content/images/room/cat-click.png",
  };

  const layerSrcCache = new Map();
  function preloadLayerSrc(src) {
    if (!src || layerSrcCache.has(src)) return;
    const pre = new Image();
    pre.decoding = "async";
    pre.src = src;
    layerSrcCache.set(src, pre);
  }
  Object.values(IMG).filter(Boolean).forEach(preloadLayerSrc);

  function setLayerSrc(el, src) {
    if (!el || !src) return;
    if ((el.getAttribute("src") || "") === src) return;
    preloadLayerSrc(src);
    el.src = src;
  }

  /* INTRO: darkness -> logo -> line -> room (skips on click, once per session) */
  const intro = document.getElementById("intro");
  const body = document.body;
  let introTimers = [];

  function clearIntroTimers() {
    introTimers.forEach((t) => clearTimeout(t));
    introTimers = [];
  }

  function finishIntro(fromHistory) {
    if (!intro || !body.classList.contains("intro-active")) return;
    if (!fromHistory) {
      SiteHistory.dismiss();
      return;
    }
    clearIntroTimers();
    body.classList.add("room-visible");
    body.classList.remove("intro-active", "site-credit-focus", "site-credit-spread-done");
    const creditDim = document.getElementById("site-credit-dim");
    if (creditDim) creditDim.hidden = true;
    sessionStorage.setItem("introSeen", "1");
    intro.classList.add("hide");
    setTimeout(() => intro.remove(), 1200);
  }

  if (intro && sessionStorage.getItem("introSeen")) {
    body.classList.add("room-visible");
    body.classList.remove("intro-active");
    intro.remove();
  } else if (intro) {
    SiteHistory.push(() => finishIntro(true));
    introTimers.push(setTimeout(() => intro.classList.add("show-logo"), 350));
    introTimers.push(setTimeout(() => intro.classList.add("show-line"), 1900));
    introTimers.push(setTimeout(() => finishIntro(), 5400));
    intro.addEventListener("click", () => {
      SiteSounds?.play?.("room.intro.skip");
      finishIntro();
    });
  }

  /* Fallback hit wiring when room/catalog.json is missing */
  if (!window.RoomCatalog) {
    document.querySelectorAll(".hit").forEach((hit) => {
      const layer = hit.dataset.layer ? document.getElementById(hit.dataset.layer) : null;
      const enter = () => layer && layer.classList.add("is-hover");
      const leave = () => layer && layer.classList.remove("is-hover");
      hit.addEventListener("mouseenter", () => {
        enter();
        const lid = (hit.dataset.layer || "").replace(/^layer-/, "");
        if (lid) SiteSounds?.playLayerHover?.(lid);
      });
      hit.addEventListener("mouseleave", leave);
      hit.addEventListener("focus", enter);
      hit.addEventListener("blur", leave);
      if (hit.dataset.go) {
        hit.addEventListener("click", () => Site.go(hit.dataset.go));
      }
    });
  }

  const dialogueLines = new Map();

  function faceSrc(face) {
    if (!face) return "";
    if (typeof face === "string") return face;
    return face.image || "";
  }

  function setDialogueLine(lineId) {
    const line = dialogueLines.get(lineId);
    if (!line) return;
    if (vnLine && line.text) vnLine.textContent = line.text;
    if (!vnFaceImg) return;
    const src = faceSrc(line.face);
    if (src) {
      if (vnFaceImg.getAttribute("src") !== src) vnFaceImg.src = src;
      vnFaceImg.classList.add("is-on");
      vnFaceImg.onerror = () => vnFaceImg.classList.remove("is-on");
    } else {
      vnFaceImg.removeAttribute("src");
      vnFaceImg.classList.remove("is-on");
    }
  }

  function applyDialogueFromTheme(themeData) {
    const dlg = themeData?.dialogue;
    if (!dlg) return;

    dialogueLines.clear();
    const lines = dlg.lines?.length
      ? dlg.lines
      : [
          {
            id: "greeting",
            text: dlg.greeting || "",
            face: dlg.portrait || dlg.face || { image: "" },
          },
        ];
    lines.forEach((line) => dialogueLines.set(line.id, line));

    const greeting = dialogueLines.get("greeting");
    if (vnLine) vnLine.textContent = greeting?.text || dlg.greeting || vnLine.textContent;
    if (vnHints && dlg.hintsLabel) vnHints.textContent = dlg.hintsLabel;
    if (vnAbout && dlg.aboutLabel) vnAbout.textContent = dlg.aboutLabel;
    if (vnDismiss && dlg.dismissLabel) vnDismiss.textContent = dlg.dismissLabel;
    if (vnThanks && dlg.hintThanksLabel) vnThanks.textContent = dlg.hintThanksLabel;
  }

  function applyLegacyDialogueUi() {
    if (applyLegacyDialogueUi.done) return;
    applyLegacyDialogueUi.done = true;
    (async () => {
      try {
        const data = await Site.load("content/character.json");
        const ui = data.ui;
        if (!ui || !vnBox) return;
        const themePad = window.SiteTheme?.data?.dialogue?.box?.padding;
        if (!themePad) {
          if (ui.width) vnBox.style.setProperty("--vn-w", ui.width + "px");
          if (ui.height > 0) vnBox.style.setProperty("--vn-h", ui.height + "px");
          const pad = ui.padding;
          if (pad) {
            if (pad.top != null) vnBox.style.setProperty("--vn-pad-t", pad.top + "px");
            if (pad.right != null) vnBox.style.setProperty("--vn-pad-r", pad.right + "px");
            if (pad.bottom != null) vnBox.style.setProperty("--vn-pad-b", pad.bottom + "px");
            if (pad.left != null) vnBox.style.setProperty("--vn-pad-l", pad.left + "px");
          }
        }
        if (ui.background && vnUiBg) {
          vnUiBg.src = ui.background;
          vnUiBg.classList.add("is-on");
          vnBox.classList.add("has-art");
        }
        if (ui.frame && vnUiFrame) {
          vnUiFrame.src = ui.frame;
          vnUiFrame.classList.add("is-on");
        }
        if (ui.scrim && vnScrim) {
          vnScrim.style.backgroundImage = `url(${JSON.stringify(ui.scrim)})`;
          vnScrim.classList.add("has-art");
        }
      } catch (_) {}
    })();
  }
  applyLegacyDialogueUi.done = false;

  function applyDialogueUI() {
    if (window.SiteTheme?.data) {
      applyDialogueFromTheme(window.SiteTheme.data);
      return;
    }
    document.addEventListener("site:theme", (e) => applyDialogueFromTheme(e.detail), { once: true });
    (async function fallbackCharacter() {
      try {
        const data = await Site.load("content/character.json");
        if (data.dialogue?.greeting && vnLine) vnLine.textContent = data.dialogue.greeting;
        if (data.dialogue?.whereToGo && vnHints) vnHints.textContent = data.dialogue.whereToGo;
        if (data.dialogue?.whoAreYou && vnAbout) vnAbout.textContent = data.dialogue.whoAreYou;
      } catch (_) {}
    })();
  }
  applyDialogueUI();

  /* Character: swap art on hover; click opens a centered dialogue + darkens room */
  const character = document.getElementById("hs-character");
  const charLayer = document.getElementById("layer-character");

  let faceResetTimer = null;
  const FACE_RESET_MS = 420;

  function cancelFaceReset() {
    if (faceResetTimer) {
      clearTimeout(faceResetTimer);
      faceResetTimer = null;
    }
  }

  function scheduleFaceReset() {
    if (vnBox?.classList.contains("is-hint-reply")) return;
    cancelFaceReset();
    faceResetTimer = setTimeout(() => {
      faceResetTimer = null;
      if (isVNOpen()) setDialogueLine("greeting");
    }, FACE_RESET_MS);
  }

  function wireChoiceFaces() {
    const actions = document.querySelector(".vn-actions");
    if (!actions) return;
    const choices = [
      [vnHints, "hints"],
      [vnAbout, "about"],
      [vnDismiss, "dismiss"],
    ];
    choices.forEach(([btn, lineId]) => {
      if (!btn) return;
      const show = () => {
        cancelFaceReset();
        setDialogueLine(lineId);
        SiteSounds?.play?.("room.dialogue.choice");
      };
      btn.addEventListener("mouseenter", show);
      btn.addEventListener("focus", show);
      btn.addEventListener("click", () => SiteSounds?.play?.("room.dialogue.click"));
    });
    actions.addEventListener("mouseleave", scheduleFaceReset);
    actions.addEventListener("focusout", (e) => {
      if (!actions.contains(e.relatedTarget)) scheduleFaceReset();
    });
  }
  wireChoiceFaces();

  function resetDialogueChoices() {
    vnBox?.classList.remove("is-hint-reply");
    if (vnHints) vnHints.hidden = false;
    if (vnAbout) vnAbout.hidden = false;
    if (vnDismiss) vnDismiss.hidden = false;
    if (vnThanks) vnThanks.hidden = true;
    setDialogueLine("greeting");
  }

  function showHintReply(hintText) {
    cancelFaceReset();
    vnBox?.classList.add("is-hint-reply");
    const hintsLine = dialogueLines.get("hints");
    if (hintsLine?.face) {
      const src = faceSrc(hintsLine.face);
      if (vnFaceImg && src) {
        if (vnFaceImg.getAttribute("src") !== src) vnFaceImg.src = src;
        vnFaceImg.classList.add("is-on");
      }
    }
    if (vnLine) vnLine.textContent = hintText;
    if (vnHints) vnHints.hidden = true;
    if (vnAbout) vnAbout.hidden = true;
    if (vnDismiss) vnDismiss.hidden = true;
    if (vnThanks) vnThanks.hidden = false;
  }

  function lockDialogueHeight() {
    if (!vnBox || vnBox.dataset.heightLocked) return;
    const h = vnBox.getBoundingClientRect().height;
    if (h > 0) {
      vnBox.style.height = `${Math.ceil(h)}px`;
      vnBox.dataset.heightLocked = "1";
    }
  }

  function unlockDialogueHeight() {
    if (!vnBox) return;
    vnBox.style.height = "";
    vnBox.style.minHeight = "";
    delete vnBox.dataset.heightLocked;
  }

  function openVN() {
    applyLegacyDialogueUi();
    SiteSounds?.play?.("room.character.open");
    if (charLayer) setLayerSrc(charLayer, IMG.characterHover);
    cancelFaceReset();
    resetDialogueChoices();
    vnStage?.classList.add("open");
    vnBox?.classList.add("open");
    vnScrim?.classList.add("open");
    requestAnimationFrame(() => requestAnimationFrame(lockDialogueHeight));
    SiteHistory.push(() => closeVN(true));
  }

  function closeVN(fromHistory) {
    if (!isVNOpen()) return;
    if (!fromHistory) {
      SiteHistory.dismiss();
      return;
    }
    cancelFaceReset();
    SiteSounds?.play?.("room.character.close");
    vnStage?.classList.remove("open");
    vnBox?.classList.remove("open");
    vnScrim?.classList.remove("open");
    if (charLayer) setLayerSrc(charLayer, IMG.characterDefault);
    /* Reset content only after the box has faded out, so the greeting screen
       never flashes back in (e.g. after the "keep that in mind" choice). */
    window.setTimeout(() => {
      if (!isVNOpen()) {
        resetDialogueChoices();
        unlockDialogueHeight();
      }
    }, 460);
  }
  function isVNOpen() {
    return vnBox?.classList.contains("open");
  }

  if (character && charLayer) {
    let charLeaveTimer = null;
    character.addEventListener("mouseenter", () => {
      if (!isVNOpen()) {
        clearTimeout(charLeaveTimer);
        setLayerSrc(charLayer, IMG.characterHover);
        SiteSounds?.play?.("room.character.hover");
      }
    });
    character.addEventListener("focus", () => {
      if (!isVNOpen()) {
        clearTimeout(charLeaveTimer);
        setLayerSrc(charLayer, IMG.characterHover);
        SiteSounds?.play?.("room.character.hover");
      }
    });
    character.addEventListener("mouseleave", () => {
      if (isVNOpen()) return;
      clearTimeout(charLeaveTimer);
      charLeaveTimer = setTimeout(() => {
        if (!character.matches(":hover") && !isVNOpen()) {
          setLayerSrc(charLayer, IMG.characterDefault);
        }
      }, 120);
    });
    character.addEventListener("blur", () => {
      if (!isVNOpen()) setLayerSrc(charLayer, IMG.characterDefault);
    });
    character.addEventListener("click", (e) => {
      e.stopPropagation();
      isVNOpen() ? closeVN() : openVN();
    });
  }

  vnScrim?.addEventListener("click", closeVN);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeVN();
  });

  const FALLBACK_HINT_LINES = [
    "The window opens onto my worldbuilding night sky.",
    "The cabinet holds my monthly practice sketchbooks.",
    "The desk is where my hobby projects live.",
    "The frame on the wall is my illustration gallery.",
    "The CD stack plays playlists — hover a case, then click to listen.",
  ];

  function hintLine(set) {
    return (set?.text || set?.response || "").trim();
  }

  async function pickHintLine() {
    const dlg = window.SiteTheme?.data?.dialogue;
    const sets = (dlg?.hintSets || []).filter((s) => hintLine(s));
    if (sets.length) return hintLine(sets[Math.floor(Math.random() * sets.length)]);
    if (dlg?.hints?.length) {
      return dlg.hints[Math.floor(Math.random() * dlg.hints.length)];
    }
    try {
      const data = await Site.load("content/character.json");
      if (data.hints?.length) {
        return data.hints[Math.floor(Math.random() * data.hints.length)];
      }
    } catch (_) {}
    return FALLBACK_HINT_LINES[Math.floor(Math.random() * FALLBACK_HINT_LINES.length)];
  }

  vnHints?.addEventListener("click", async () => {
    if (!isVNOpen()) return;
    SiteSounds?.play?.("room.hint.open");
    const dlg = window.SiteTheme?.data?.dialogue;
    const line = await pickHintLine();
    if (vnThanks && dlg?.hintThanksLabel) vnThanks.textContent = dlg.hintThanksLabel.trim();
    showHintReply(line);
  });

  vnThanks?.addEventListener("click", () => {
    SiteSounds?.play?.("room.dialogue.choice");
    closeVN(true);
  });

  vnAbout?.addEventListener("click", () => {
    if (isVNOpen()) closeVN(true);
    Site.go("about.html");
  });

  vnDismiss?.addEventListener("click", () => closeVN());

  /* Cat -> purr + active art briefly */
  const cat = document.getElementById("hs-cat");
  const catLayer = document.getElementById("layer-cat");
  if (cat && catLayer) {
    let catBusy = false;
    cat.addEventListener("mouseenter", () => SiteSounds?.play?.("room.cat.hover"));
    cat.addEventListener("focus", () => SiteSounds?.play?.("room.cat.hover"));
    cat.addEventListener("click", (e) => {
      e.stopPropagation();
      if (catBusy) return;
      catBusy = true;
      if (IMG.catActive) setLayerSrc(catLayer, IMG.catActive);
      SiteSounds?.play?.("room.cat.purr");
      setTimeout(() => {
        if (IMG.catDefault) setLayerSrc(catLayer, IMG.catDefault);
        catBusy = false;
      }, 1600);
    });
  }
})();
