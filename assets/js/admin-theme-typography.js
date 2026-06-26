/* Typography admin pane — font library + role editors. */
window.AdminThemeTypography = (function () {
  const TT = () => window.ThemeTypography;

  function slugId(name) {
    return (
      String(name || "font")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 32) || "font"
    );
  }

  function guessWeight(filename) {
    const n = String(filename).toLowerCase();
    if (/bold|700/.test(n)) return "700";
    if (/semibold|600/.test(n)) return "600";
    if (/medium|500/.test(n)) return "500";
    if (/light|300/.test(n)) return "300";
    return "400";
  }

  function fontOptions(theme) {
    return (theme.typography?.fonts || []).map((f) => [f.id, f.label || f.id]);
  }

  async function importFontFile(file, theme) {
    const ty = theme.typography;
    if (!ty.fonts) ty.fonts = [];

    if (/\.zip$/i.test(file.name)) {
      if (!window.JSZip) throw new Error("ZIP support missing.");
      const zip = await JSZip.loadAsync(file);
      const entries = [];
      zip.forEach((path, entry) => {
        if (entry.dir) return;
        if (/\.(woff2|woff|ttf)$/i.test(path)) entries.push({ path, entry });
      });
      if (!entries.length) throw new Error("No .woff2 / .woff / .ttf files in ZIP.");
      const label = prompt("Font name (shown in admin):", file.name.replace(/\.zip$/i, "")) || "Custom font";
      const id = slugId(label);
      if (ty.fonts.some((f) => f.id === id)) throw new Error("A font with that id already exists.");
      const font = { id, label, source: "file", family: label, files: {}, _previewUrls: {}, _fileMap: {} };
      for (const { path, entry } of entries) {
        const blob = await entry.async("blob");
        const weight = guessWeight(path);
        const ext = path.split(".").pop().toLowerCase();
        font.files[weight] = `theme/assets/fonts/${id}-${weight}.${ext}`;
        font._previewUrls[weight] = URL.createObjectURL(blob);
        font._fileMap[weight] = blob;
      }
      ty.fonts.push(font);
      return;
    }

    if (!/\.(woff2|woff|ttf)$/i.test(file.name)) throw new Error("Use .woff2, .woff, .ttf, or .zip");
    const label = prompt("Font name:", file.name.replace(/\.(woff2|woff|ttf)$/i, "")) || "Custom font";
    const id = slugId(label);
    if (ty.fonts.some((f) => f.id === id)) throw new Error("A font with that id already exists.");
    const weight = guessWeight(file.name);
    const ext = file.name.split(".").pop().toLowerCase();
    ty.fonts.push({
      id,
      label,
      source: "file",
      family: label,
      files: { [weight]: `theme/assets/fonts/${id}-${weight}.${ext}` },
      _previewUrls: { [weight]: URL.createObjectURL(file) },
      _fileMap: { [weight]: file },
    });
  }

  function renderPane(ctx) {
    const { theme, helpers, PAGE_KEYS, setPreviewPageKey, sync, updatePreview, fileInputs, pushUndo } = ctx;
    const h = helpers;
    const pane = document.getElementById("pane-typography");
    if (!pane) return;
    pane.innerHTML = "";

    if (!theme.typography) theme.typography = TT().defaultTypography();
    TT().migrateTypography(theme);

    const fontsSec = document.createElement("div");
    fontsSec.className = "section";
    fontsSec.innerHTML =
      '<p class="sub-h">Font library</p>' +
      '<p class="hint">Upload <strong>.woff2</strong> or a <strong>.zip</strong> from Google Fonts. Delete unused fonts before export.</p>';

    const fontList = document.createElement("div");
    fontList.className = "panel-cards";
    (theme.typography.fonts || []).forEach((font) => {
      const row = document.createElement("div");
      row.className = "icon-row";
      const head = document.createElement("div");
      head.style.display = "flex";
      head.style.justifyContent = "space-between";
      head.style.gap = "8px";
      const title = document.createElement("strong");
      title.style.cssText = "font-size:12px;text-transform:none;letter-spacing:0";
      title.textContent = font.label || font.id;
      head.appendChild(title);
      if (font.id !== "atkinson") {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "btn btn--sm";
        del.textContent = "Delete";
        del.addEventListener("click", () => {
          pushUndo?.();
          theme.typography.fonts = theme.typography.fonts.filter((f) => f.id !== font.id);
          Object.values(theme.typography.roles || {}).forEach((role) => {
            if (role.fontId === font.id) role.fontId = theme.typography.defaultFontId || "atkinson";
          });
          if (theme.typography.defaultFontId === font.id) theme.typography.defaultFontId = "atkinson";
          renderPane(ctx);
          sync();
          updatePreview();
        });
        head.appendChild(del);
      }
      row.appendChild(head);
      const meta = document.createElement("p");
      meta.className = "hint";
      meta.textContent =
        font.source === "google"
          ? "Built-in Google Font"
          : font.source === "file"
            ? "Uploaded: " + Object.keys(font.files || {}).join(", ")
            : "Custom stack";
      row.appendChild(meta);
      fontList.appendChild(row);
    });
    fontsSec.appendChild(fontList);

    const uploadInput = document.createElement("input");
    uploadInput.type = "file";
    uploadInput.accept = ".woff2,.woff,.ttf,.zip";
    uploadInput.hidden = true;
    document.body.appendChild(uploadInput);
    fileInputs.push(uploadInput);
    const uploadBtn = document.createElement("button");
    uploadBtn.type = "button";
    uploadBtn.className = "btn";
    uploadBtn.textContent = "Import font package…";
    uploadBtn.addEventListener("click", () => uploadInput.click());
    uploadInput.addEventListener("change", async () => {
      const file = uploadInput.files?.[0];
      uploadInput.value = "";
      if (!file) return;
      try {
        pushUndo?.();
        await importFontFile(file, theme);
        renderPane(ctx);
        sync();
        updatePreview();
      } catch (err) {
        alert(err.message || "Could not import font.");
      }
    });
    fontsSec.appendChild(uploadBtn);
    pane.appendChild(fontsSec);

    const defaultSec = document.createElement("div");
    defaultSec.className = "section";
    defaultSec.innerHTML = '<p class="sub-h">Default site font</p>';
    defaultSec.appendChild(
      h.selectField("Default font", theme.typography, "defaultFontId", fontOptions(theme), () => {
        sync();
        updatePreview();
      })
    );
    pane.appendChild(defaultSec);

    const pagesSec = document.createElement("div");
    pagesSec.className = "section";
    pagesSec.innerHTML =
      '<p class="sub-h">Page title wording</p><p class="hint">Real labels from section pages. Style each role below.</p>';
    const table = document.createElement("div");
    table.className = "page-titles-table";
    const headRow = document.createElement("div");
    headRow.className = "page-row page-row--head";
    headRow.innerHTML =
      '<span class="page-row-head">Page</span><span class="page-row-head">Eyebrow</span><span class="page-row-head">Main</span><span class="page-row-head">Accent</span>';
    table.appendChild(headRow);
    if (!theme.pageTitles) theme.pageTitles = { pages: {} };
    if (!theme.pageTitles.pages) theme.pageTitles.pages = {};
    PAGE_KEYS.forEach((pk) => {
      const p = theme.pageTitles.pages[pk] || (theme.pageTitles.pages[pk] = {});
      const row = document.createElement("div");
      row.className = "page-row";
      row.innerHTML = `<span>${pk}</span>`;
      ["eyebrow", "main", "accent"].forEach((k) => {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.value = p[k] || "";
        inp.addEventListener("click", (e) => e.stopPropagation());
        inp.addEventListener("input", () => {
          p[k] = inp.value;
          sync();
          updatePreview();
        });
        row.appendChild(inp);
      });
      row.addEventListener("click", () => {
        setPreviewPageKey(pk);
        updatePreview();
      });
      table.appendChild(row);
    });
    pagesSec.appendChild(table);
    pane.appendChild(pagesSec);

    const creditWording = document.createElement("div");
    creditWording.className = "section";
    creditWording.innerHTML =
      '<p class="sub-h">Site credit wording</p><p class="hint">Top-centre label — style it under Site credit below.</p>';
    if (!theme.siteCredit) theme.siteCredit = { text: "The Room · Indrani Sinha" };
    creditWording.appendChild(
      h.textField("Text", theme.siteCredit, "text", 0, () => {
        sync();
        updatePreview();
      })
    );
    pane.appendChild(creditWording);

    TT().ROLE_KEYS.forEach((roleKey) => {
      const role = theme.typography.roles[roleKey];
      const sec = document.createElement("div");
      sec.className = "section";
      sec.dataset.typoSection = `role-${roleKey}`;
      sec.innerHTML = `<p class="sub-h">${role.label || roleKey}</p>`;
      sec.appendChild(
        h.selectField("Font", role, "fontId", fontOptions(theme), () => {
          sync();
          updatePreview();
        })
      );
      sec.appendChild(
        h.fillField("Colour", role, () => {
          sync();
          updatePreview();
        })
      );
      sec.appendChild(h.numField("Size (px)", role, "fontSize", 8, 72, () => { sync(); updatePreview(); }));
      sec.appendChild(h.numField("Weight", role, "fontWeight", 100, 900, () => { sync(); updatePreview(); }));
      if (role.letterSpacing != null) {
        sec.appendChild(
          h.textField("Letter spacing", role, "letterSpacing", 0, () => { sync(); updatePreview(); })
        );
      }
      if (role.lineHeight != null) {
        sec.appendChild(h.numField("Line height", role, "lineHeight", 0.8, 3, () => { sync(); updatePreview(); }));
      }
      if (role.textTransform != null) {
        sec.appendChild(
          h.selectField(
            "Transform",
            role,
            "textTransform",
            [
              ["none", "None"],
              ["uppercase", "Uppercase"],
              ["lowercase", "Lowercase"],
              ["capitalize", "Capitalize"],
            ],
            () => { sync(); updatePreview(); }
          )
        );
      }
      pane.appendChild(sec);
    });
  }

  async function exportFonts(folder, theme) {
    for (const font of theme.typography?.fonts || []) {
      const weights = new Set([
        ...Object.keys(font._fileMap || {}),
        ...Object.keys(font.files || {}),
      ]);
      for (const weight of weights) {
        const path = font.files?.[weight];
        if (!path) continue;
        const zipPath = path.replace(/^theme\//, "");
        const blob = font._fileMap?.[weight];
        if (blob) {
          folder.file(zipPath, blob);
          continue;
        }
        try {
          const res = await fetch(path, { cache: "no-store" });
          if (res.ok) folder.file(zipPath, await res.blob());
        } catch (_) {}
      }
    }
  }

  return { renderPane, importFontFile, exportFonts };
})();
