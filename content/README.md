# Your updatable content (no coding)

Everything you change **often** lives here. The full website (when we build it) will **read** these files and images — you won’t hunt through code.

---

## Two kinds of “book” stuff

| What | Folder | You update when… |
|------|--------|------------------|
| **Cover** (picture on the shelf) | `content/covers/` | You want the shelf to look different |
| **Flipbook pages** (inside the PDF) | `books/2026-06/` etc. | You publish a new month’s PDF |

Same month uses the **same short name** everywhere, e.g. `2026-06`.

---

## Files you edit

### 1. `content/bookshelf.json` — what appears on the shelf

List of months: title, slug, which cover image, order on the shelf.

Add a block when you add a new month. Remove or set `"visible": false` to hide a month without deleting files.

### 2. `content/site.json` — site-wide text

Your name, tagline, links (Instagram, etc.). Change anytime.

### 3. `content/covers/` — cover images only

- Name files like the slug: `2026-06.jpg` or `2026-06.png`
- Replace the image file to update the cover (keep the same filename)

### 4. `books/books.json` + `books/2026-06/` — flipbook (unchanged)

Still use **Open Admin.bat** → export PDF → put pages in `books/SLUG/` → update `books/books.json`.

---

## Adding a new month (checklist)

1. Export flipbook in admin → `books/2027-01/page-*.jpg` + entry in `books/books.json`
2. Save cover image → `content/covers/2027-01.jpg`
3. Add a section in `content/bookshelf.json` (copy June’s block, change names)
4. Upload whole project to Netlify again

---

## Optional folders (for later)

| Folder | Use |
|--------|-----|
| `content/images/` | Shelf background, icons, photos for other pages |
| `content/fonts/` | Custom font files if you use any |

Put wireframes and big design references in `content/wireframes/` when you have them — for building the site later, not for the live site.

---

## Before the full site exists

You can already:

- Fill in `site.json`
- Add all months to `bookshelf.json`
- Drop covers into `content/covers/`

When we build the portfolio site, it will plug into this folder. You won’t redo this work.
