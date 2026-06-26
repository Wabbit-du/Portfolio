/* Canva-style colour editor for theme admin fields.

   One unified "Colour" control: a gradient bar with 1+ colour stops plus one

   overall opacity for the whole wash over any texture/image beneath. */



window.AdminGradientEditor = (function () {

  const GU = () => window.GradientUtils;



  function fillOp(obj) {

    return GU()?.fillOpacity?.(obj) ?? obj?.opacity ?? 1;

  }



  function ensureFill(obj) {

    if (!obj) return;

    GU().migrateFill(obj);

    if (!obj.gradient || obj.gradient === true || !Array.isArray(obj.gradient.stops) || !obj.gradient.stops.length) {

      obj.gradient = GU().normalizeGradient(null, obj.color, fillOp(obj));

    }

  }



  function attach(host, obj, onChange, options) {

    options = options || {};

    ensureFill(obj);

    obj.fillMode = "gradient";



    const wrap = document.createElement("div");

    wrap.className = "grad-editor";



    const preview = document.createElement("div");

    preview.className = "grad-editor__preview";

    wrap.appendChild(preview);



    const bar = document.createElement("div");

    bar.className = "grad-editor__bar";

    wrap.appendChild(bar);



    const stopTools = document.createElement("div");

    stopTools.className = "grad-editor__stop-tools";

    const stopColor = document.createElement("input");

    stopColor.type = "color";

    stopColor.className = "grad-editor__color";

    const delStop = document.createElement("button");

    delStop.type = "button";

    delStop.className = "btn btn--sm";

    delStop.textContent = "Remove stop";

    stopTools.appendChild(stopColor);

    stopTools.appendChild(delStop);

    wrap.appendChild(stopTools);



    const opacityRow = document.createElement("label");

    opacityRow.className = "grad-editor__opacity-row field";

    const opacityHead = document.createElement("div");

    opacityHead.style.display = "flex";

    opacityHead.style.justifyContent = "space-between";

    opacityHead.appendChild(document.createTextNode("Opacity"));

    const fillOpacityVal = document.createElement("span");

    fillOpacityVal.className = "grad-editor__opacity-val";

    opacityHead.appendChild(fillOpacityVal);

    opacityRow.appendChild(opacityHead);

    const fillOpacity = document.createElement("input");

    fillOpacity.type = "range";

    fillOpacity.min = "0";

    fillOpacity.max = "100";

    fillOpacity.className = "grad-editor__opacity";

    opacityRow.appendChild(fillOpacity);

    wrap.appendChild(opacityRow);



    const addHint = document.createElement("p");

    addHint.className = "grad-editor__hint";

    addHint.textContent = "Click the bar to add a colour stop. Opacity controls how much the colour layer covers any image behind it.";

    wrap.appendChild(addHint);



    const angleRow = document.createElement("label");

    angleRow.className = "grad-editor__angle field";

    angleRow.innerHTML = "Direction";

    const angleInput = document.createElement("input");

    angleInput.type = "range";

    angleInput.min = "0";

    angleInput.max = "360";

    angleInput.value = String(obj.gradient?.angle ?? 180);

    const angleVal = document.createElement("span");

    angleVal.textContent = angleInput.value + "°";

    angleRow.appendChild(angleInput);

    angleRow.appendChild(angleVal);

    wrap.appendChild(angleRow);



    const presets = document.createElement("div");

    presets.className = "grad-editor__presets";

    [

      ["↓", 180],

      ["→", 90],

      ["↑", 0],

      ["←", 270],

      ["↘", 135],

      ["↗", 45],

    ].forEach(([label, deg]) => {

      const b = document.createElement("button");

      b.type = "button";

      b.className = "grad-editor__preset";

      b.textContent = label;

      b.title = deg + "°";

      b.addEventListener("click", () => {

        obj.gradient.angle = deg;

        angleInput.value = String(deg);

        angleVal.textContent = deg + "°";

        paint();

        onChange();

      });

      presets.appendChild(b);

    });

    wrap.appendChild(presets);



    let selectedIdx = 0;

    let dragStop = null;



    function stops() {

      ensureFill(obj);

      return obj.gradient.stops;

    }



    function syncFillOpacityUi() {

      const op = fillOp(obj);

      fillOpacity.value = String(Math.round(op * 100));

      fillOpacityVal.textContent = fillOpacity.value + "%";

    }



    function setFillOpacity(v) {

      const op = Math.max(0, Math.min(1, v));

      obj.opacity = op;

      if (obj.colorOpacity != null) obj.colorOpacity = op;

      syncFillOpacityUi();

    }



    function updateBackgrounds() {

      const css = GU().linearGradientCss(obj.gradient, obj.color, fillOp(obj));

      preview.style.background = css;

      bar.style.background = css;

    }



    function selectStop(i) {

      selectedIdx = Math.max(0, Math.min(stops().length - 1, i));

      const s = stops()[selectedIdx];

      stopColor.value = (s.color || "#ffffff").slice(0, 7);

      delStop.disabled = stops().length <= 1;

      bar.querySelectorAll(".grad-editor__stop").forEach((el, idx) => {

        el.classList.toggle("sel", idx === selectedIdx);

      });

    }



    function paint() {

      ensureFill(obj);

      const single = stops().length === 1;

      angleRow.hidden = single;

      presets.hidden = single;



      updateBackgrounds();

      syncFillOpacityUi();



      bar.querySelectorAll(".grad-editor__stop").forEach((n) => n.remove());

      stops().forEach((s, i) => {

        const knob = document.createElement("button");

        knob.type = "button";

        knob.className = "grad-editor__stop" + (i === selectedIdx ? " sel" : "");

        knob.dataset.idx = String(i);

        knob.style.left = (single ? 50 : s.position) + "%";

        knob.style.background = s.color || "#ffffff";

        knob.addEventListener("click", (e) => {

          e.stopPropagation();

          selectStop(i);

        });

        bar.appendChild(knob);

      });

      selectStop(selectedIdx);

    }



    function finishDrag(e) {

      if (dragStop === null) return;

      const dragged = stops()[dragStop];

      const pos = dragged?.position;

      dragStop = null;

      if (e && bar.hasPointerCapture(e.pointerId)) {

        bar.releasePointerCapture(e.pointerId);

      }

      if (stops().length > 1) {

        stops().sort((a, b) => a.position - b.position);

        selectedIdx = pos != null ? stops().findIndex((s) => s.position === pos) : selectedIdx;

        if (selectedIdx < 0) selectedIdx = 0;

      }

      paint();

      onChange();

    }



    bar.addEventListener("pointerdown", (e) => {

      const knob = e.target.closest(".grad-editor__stop");

      if (knob) {

        e.preventDefault();

        const i = parseInt(knob.dataset.idx, 10);

        if (Number.isNaN(i)) return;

        selectStop(i);

        dragStop = i;

        bar.setPointerCapture(e.pointerId);

        return;

      }

      const r = bar.getBoundingClientRect();

      const pos = Math.round(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));

      const ref = stops()[selectedIdx] || stops()[0];

      stops().push({ position: pos, color: ref.color || "#ffffff" });

      stops().sort((a, b) => a.position - b.position);

      selectedIdx = stops().findIndex((s) => s.position === pos);

      paint();

      onChange();

    });



    bar.addEventListener("pointermove", (e) => {

      if (dragStop === null) return;

      if (stops().length === 1) return;

      const s = stops()[dragStop];

      if (!s) return;

      const r = bar.getBoundingClientRect();

      const pos = Math.round(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));

      s.position = pos;

      const knob = bar.querySelector(`.grad-editor__stop[data-idx="${dragStop}"]`);

      if (knob) knob.style.left = pos + "%";

      updateBackgrounds();

      onChange();

    });



    bar.addEventListener("pointerup", finishDrag);

    bar.addEventListener("pointercancel", finishDrag);



    stopColor.addEventListener("input", () => {

      const s = stops()[selectedIdx];

      if (!s) return;

      s.color = stopColor.value;

      if (selectedIdx === 0) obj.color = stopColor.value;

      paint();

      onChange();

    });



    fillOpacity.addEventListener("input", () => {

      setFillOpacity(parseInt(fillOpacity.value, 10) / 100);

      updateBackgrounds();

      onChange();

    });



    delStop.addEventListener("click", () => {

      if (stops().length <= 1) return;

      stops().splice(selectedIdx, 1);

      selectedIdx = Math.min(selectedIdx, stops().length - 1);

      paint();

      onChange();

    });



    angleInput.addEventListener("input", () => {

      obj.gradient.angle = parseInt(angleInput.value, 10) || 0;

      angleVal.textContent = angleInput.value + "°";

      paint();

      onChange();

    });



    paint();

    host.appendChild(wrap);

    return wrap;

  }



  return { attach, ensureFill };

})();


