# How to update your site (no coding)

Use this after the site is built. You only change **files in folders** or use **Open Admin.bat** for PDFs — not the code files in `site/`.

**Keep the site fast:** when you add images or music, compress them before upload. Targets and tools are in **`PERFORMANCE.md`**.

---

## The three things you do most

| Task | How |
|------|-----|
| **New month’s sketchbook (flipbook)** | `Open Admin.bat` → export → unzip into `flipbooks/` → upload to Netlify |
| **Change text** (bio, hints, project titles) | Edit JSON files in `content/` (see below) |
| **Illustration gallery (frame)** | `Open Admin.bat` → export → unzip into `illustrations/` → upload to Netlify |
| **Change images** (room art, etc.) | Replace image files, **keep the same filename** |

---

## Part 1 — Monthly practice archive (admin)

### Every new month

1. **Double-click `Open Admin.bat`** (keep the black window open), then open **New flipbook**.
2. In the browser:
   - **Month:** pick the month (this sets the shelf year, the slug like `2027-01`, and the title).
   - **Subtitle:** optional.
   - **Upload** your PDF.
   - Click **Preview flipbook** (check it looks right — this also makes the cover from page 1).
   - Click **Load current books** once, so the export keeps all your existing books.
   - Click **Export book package** (downloads a ZIP).
3. **On your computer:**
   - Unzip the ZIP **into your project folder** (let it merge/overwrite). It updates the
     `flipbooks/` folder only: `flipbooks/2027-01/page-*.jpg`, `flipbooks/2027-01/cover.jpg`,
     and `flipbooks/catalog.json` — no hand-editing. See `flipbooks/README.md`.
4. **Put the site online again:**
   - Drag the whole `flipbook-project` folder to [Netlify Drop](https://app.netlify.com/drop), or double-click `Upload to Vercel.bat`.

The book now stands on the practice shelf under its year. Each shelf holds up to **12 books**;
a 13th book in the same year starts a second shelf automatically.

### Rules (so nothing breaks)

- **Always click “Load current books” before exporting** — otherwise the exported catalogs only contain the new month.
- The **month** drives everything (slug `2027-01`, folder name, cover filename). Don’t rename the exported files.
- **Do not rename** `page-001.jpg`, `page-002.jpg` — the site expects that pattern.
- **Do not delete** old months unless you want them gone — old books can stay online.

---

## Part 1b — Illustration gallery (the frame)

1. **Open Admin.bat** → **Illustration gallery**.
2. Drop your images (JPG, PNG, or WebP). Add **title** and **description** for each piece.
3. Use **↑ earlier** / **↓ later** to set gallery order (left to right).
4. Click **Load current** if you already have pieces on the site.
5. Click **Export package** (downloads a ZIP).
6. Unzip into your **flipbook-project** folder (merge / overwrite). It updates `illustrations/` only.
7. Test: **Open Site.bat** → click the **frame** on the room wall.
8. Re-upload the whole project folder to Netlify.

See `illustrations/README.md` for the full guide.

---

## Part 2 — Text you can edit (JSON files)

Open with **Notepad** or any text editor.  
**Double-click `UPDATE-CONTENT.bat`** to open the `content` folder quickly.

| File | What it controls |
|------|------------------|
| `content/site.json` | Site name, tagline, links |
| `about/catalog.json` | About page: bio, links, photo paths (or use **admin → About page**) |
| `content/character.json` | Character hints, dialogue text, and **dialogue box art** (paths + size) |
| `flipbooks/catalog.json` | Which months show on the cabinet shelves + page lists (written for you by **admin → New flipbook**) |
| `content/worldbuilding.json` | Projects on the night sky |
| `illustrations/catalog.json` | Illustration gallery pieces (or use **admin → Illustration gallery**) |
| `hobbies/catalog.json` | Hobby projects: drawer compartments + galleries (or use **admin → Hobby projects**) |
| `theme/catalog.json` | Site-wide colours, overlays, tooltip/music backgrounds, intro copy (**admin → Site theme**) |
| `room/catalog.json` | Home room layers (edited in code — ask in Cursor if needed) |
| `music/catalog.json` | CD playlists on the semicircle ring + MP3 paths (or use **admin → Music playlists**) |
| `music/{playlist-id}/` | Cover PNG + numbered MP3s per playlist — see `music/README.md` |

### JSON tips (avoid breaks)

- Use **straight double quotes** `"` like in the examples.
- **Commas** between items in a list — not after the last item.
- If you use an apostrophe in text, that’s fine inside quotes: `"Who are you?"`.
- **Save the file**, then refresh the site (and re-upload to Netlify if it’s live).

If something stops working after an edit, undo your last change or ask for help — usually it’s a missing comma or quote.

---

## Part 3 — Images

| Folder | Use |
|--------|-----|
| `content/images/room/` | Room layers (window, desk, character, etc.) |
| `content/images/dialogue/` | Dialogue popup art (background, optional frame & scrim) — see `content/images/dialogue/README.md` |
| `hobbies/sculpting/` | One hobby: `object.png` + `01.jpg` gallery images (from admin export) — see `hobbies/README.md` |
| `flipbooks/2026-06/` | One month's flipbook: `cover.jpg` + `page-*.jpg` (from admin export) |
| `illustrations/` | Frame gallery: `catalog.json` + `illus-01.jpg` etc. (from admin export) |
| `about/` | About page: `catalog.json` + `character.png` + `polaroid-01.jpg` etc. — see `about/README.md` |
| `content/images/` | Other page art (room layers, dialogue, etc.) |

**Replace a file, don’t rename it** (unless you also update the JSON path).  
Example: new June flipbook → re-export from admin and unzip into the project folder.

---

## Part 4 — Screen sizes

The site uses `site/css/responsive.css` on every public page. Uploaded illustrations and room art should follow the sizes in `illustrations/README.md` and `content/images/room/README.md` (room layers: **1920×1080**, gallery art: **~1600px** long side). After layout changes, test on a phone or narrow browser window, then re-upload to Netlify.

---

## Part 5 — Put changes live (Netlify)

After **any** change on your computer:

1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag the **whole** `flipbook-project` folder (the one with `index.html` inside).
3. Wait for the new link (or same site if you use the same Netlify account/site).
4. Test: open your site, click cabinet → open a book.

You do **not** need to upload after every tiny text fix if you’re only testing locally — use `Open Site.bat` first.

---

## Part 6 — What NOT to touch (unless we say so)

- `site/` folder (code for layout and animations)
- `index.html`, `archive.html`, etc. (structure)
- `assets/js/` (flipbook engine)

Editing those can break the site. Content + images + admin is enough for normal updates.

---

## Quick checklist: new month

- [ ] Admin: export PDF → unzip into project root
- [ ] `flipbooks/NEW-SLUG/page-001.jpg` exists
- [ ] `flipbooks/NEW-SLUG/cover.jpg` exists
- [ ] `flipbooks/catalog.json` updated
- [ ] Netlify: drag folder to deploy
- [ ] Test flipbook URL: `yoursite.netlify.app/viewer.html?book=NEW-SLUG&embed=1`

---

## When you’re stuck

Tell me what you were trying to do (“add January 2027”) and what you see (“book not found”). A screenshot helps.
