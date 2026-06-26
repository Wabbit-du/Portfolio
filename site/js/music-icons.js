/* Deck controls — text placeholders; swap in <img class="music-controls__img"> per button later. */
window.MusicIcons = {
  button(act, text, extraClass) {
    const cls = extraClass ? " " + extraClass : "";
    const isPlay = act === "play";
    const imgs = isPlay
      ? `<img class="music-controls__img" src="" alt="" hidden data-icon="play">` +
        `<img class="music-controls__img" src="" alt="" hidden data-icon="pause">`
      : `<img class="music-controls__img" src="" alt="" hidden data-icon="${act}">`;
    return (
      `<button type="button" class="music-controls__btn${cls}" data-act="${act}"` +
      ` aria-label="${text}">` +
      imgs +
      `<span class="music-controls__label">${text}</span></button>`
    );
  },

  volumeHtml() {
    return (
      `<div class="music-volume" data-music-volume>` +
      `<button type="button" class="music-volume__btn" data-vol="down" aria-label="Volume down">` +
      `<img class="music-controls__img" src="" alt="" hidden data-icon="volDown">` +
      `<span class="music-volume__glyph">−</span></button>` +
      `<div class="music-volume__track" aria-hidden="true">` +
      `<div class="music-volume__fill" data-vol-fill></div></div>` +
      `<button type="button" class="music-volume__btn" data-vol="up" aria-label="Volume up">` +
      `<img class="music-controls__img" src="" alt="" hidden data-icon="volUp">` +
      `<span class="music-volume__glyph">+</span></button>` +
      `</div>`
    );
  },

  controlsHtml() {
    return (
      `<div class="music-controls__stack">` +
      `<div class="music-controls__row">` +
      this.button("shuffle", "Shuffle", " music-controls__btn--icon") +
      this.button("prev", "Prev", " music-controls__btn--icon") +
      this.button("play", "Play", " music-controls__btn--play") +
      this.button("next", "Next", " music-controls__btn--icon") +
      `</div>` +
      this.volumeHtml() +
      `</div>`
    );
  },

  miniControlsHtml() {
    return (
      `<div class="music-controls__stack music-controls__stack--mini">` +
      `<div class="music-controls__row">` +
      this.button("shuffle", "Shuffle", " music-controls__btn--icon") +
      this.button("prev", "Prev", " music-controls__btn--icon") +
      this.button("play", "Play", " music-controls__btn--play") +
      this.button("next", "Next", " music-controls__btn--icon") +
      `</div>` +
      this.volumeHtml() +
      `</div>`
    );
  },

  discFaceHtml(coverUrl) {
    if (coverUrl) {
      const safe = String(coverUrl).replace(/"/g, "&quot;");
      return (
        `<span class="cd-disc__face"><img src="${safe}" alt=""></span>` +
        `<span class="cd-disc__shine" aria-hidden="true"></span>` +
        `<span class="cd-disc__hole" aria-hidden="true"></span>`
      );
    }
    return (
      `<span class="cd-disc__face cd-disc__face--ph" aria-hidden="true"></span>` +
      `<span class="cd-disc__shine" aria-hidden="true"></span>` +
      `<span class="cd-disc__hole" aria-hidden="true"></span>`
    );
  },
};
