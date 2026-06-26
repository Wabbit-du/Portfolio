# Illustrations folder (the frame gallery)

**All illustration gallery pieces live here.** Use the admin tool — you don't edit JSON by hand.

## Folder layout

```
illustrations/
  catalog.json       ← list of pieces + titles/descriptions (auto-updated by admin)
  illus-01.jpg       ← image files (named automatically on export)
  illus-02.png
  illus-03.webp
  ...
```

## Add or update illustrations

1. Double-click **Open Admin.bat** → **Illustration gallery**
2. Drop your images (JPG, PNG, or WebP — you can add several at once)
3. For each piece, fill in:
   - **Title** — shown in the tooltip
   - **Description** — longer story text (scrollable in the tooltip)
4. Use **↑ earlier** / **↓ later** to set left-to-right order in the gallery
5. Click **Load current** if you already have pieces on the site (keeps them in the export)
6. Click **Export package** — downloads a ZIP
7. **Right-click the ZIP → Extract All**
8. Choose your **flipbook-project** folder (merge / overwrite)
9. Run **Open Site.bat** → click the **frame** in the room → check the gallery
10. Re-upload the **whole** project folder to Netlify

The ZIP only contains an `illustrations/` folder. Extracting into the project root updates this folder in place.

## Remove a piece

In admin, click **remove** on that row, then **Export package** and unzip again.

## Image tips

- Around **1600 px on the long side** looks sharp without huge file sizes
- Tall, wide, or square — the gallery packs them automatically
- **Click** an image → title + description tooltip
- **Double-click** → zoom view

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "image missing" on a tile | Re-export from admin and unzip — the JPG/PNG must sit in `illustrations/` |
| Gallery empty | `catalog.json` has no items — add images in admin and export |
| Old pieces disappeared | Click **Load current** before **Export** so existing pieces stay in the package |
