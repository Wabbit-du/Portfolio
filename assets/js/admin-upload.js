/**
 * Wire file pickers without opening the dialog twice.
 * Do NOT call input.click() when the zone is already a <label> wrapping the input.
 */
(function () {
  function wirePicker(zone, input, opts) {
    if (!zone || !input) return;
    opts = opts || {};
    const onPick = opts.onPick;
    if (typeof onPick !== "function") return;

    const isLabel = zone.tagName === "LABEL" && zone.contains(input);

    if (!isLabel) {
      zone.addEventListener("click", (e) => {
        if (e.target === input) return;
        input.click();
      });
    }

    input.addEventListener("change", () => {
      const files = input.files;
      if (files && files.length) onPick(files);
      input.value = "";
    });

    if (opts.drag === false) return;

    const dragClass = opts.dragClass || "dragover";
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add(dragClass);
    });
    zone.addEventListener("dragleave", () => zone.classList.remove(dragClass));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove(dragClass);
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        onPick(e.dataTransfer.files);
      }
    });
  }

  window.AdminUpload = { wirePicker };
})();
