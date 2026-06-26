# Hobbies folder (the desk drawer)

**All hobby projects live here.** Use the admin tool — you don't edit JSON by hand.

## Folder layout

```
hobbies/
  catalog.json           ← drawer compartments + galleries (auto-updated by admin)
  writing/
    object.png           ← illustration standing in the drawer (optional for text hobbies)
  sculpting/
    object.png
    01.jpg               ← gallery polaroids (numbered automatically on export)
    02.jpg
  jewellery-making/
    object.png
    01.jpg
  ...
```

## Add or update hobbies

1. Double-click **Open Admin.bat** → **Hobby projects**
2. Click **+ Add hobby** (or click an existing hobby on the right to edit it)
3. Fill in **Hobby name** and **Hover tooltip** (short description shown on hover)
4. Upload an **object illustration** — a PNG with transparent background works best (it “stands” in the drawer compartment)
5. Choose **Gallery type**:
   - **Images** — drop project photos; add a title and note for each polaroid
   - **Text blocks** — for writing; **drop PDF files** (one PDF = one scrollable piece). Title comes from the filename; you can edit it after upload
6. Use **↑ ↓** on the right to reorder compartments in the drawer
7. Click **Load current** if you already have hobbies on the site (keeps new uploads you haven't exported yet)
8. Click **Export package** — downloads a ZIP
9. **Right-click the ZIP → Extract All**
10. Choose your **flipbook-project** folder (merge / overwrite)
11. Run **Open Site.bat** → click the **desk** in the room → check the drawer and galleries
12. Re-upload the **whole** project folder to Netlify

The ZIP only contains a `hobbies/` folder. Extracting into the project root updates this folder in place.

## Remove a hobby

In admin, select the hobby → **Remove this hobby** → **Export package** and unzip again.

## Image tips

- **Object illustrations:** PNG with transparency, roughly square, ~400–800 px
- **Gallery photos:** any shape — they appear in square polaroid frames
- **Writing:** upload PDFs in admin — text is extracted automatically and saved in `catalog.json` (no need to paste long pieces by hand)
- **PDF tip:** works best with PDFs from Word/Google Docs. Scanned image-only PDFs may not extract text

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Placeholder shape instead of object | Upload an object illustration in admin and re-export |
| "image missing" in gallery | Re-export and unzip — the JPG/PNG must sit in `hobbies/{id}/` |
| Drawer empty | `catalog.json` has no hobbies — add them in admin and export |
| New uploads vanished after Load current | Load current now keeps unsaved uploads — re-export if you still lost work |
