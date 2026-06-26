# Portfolio Flipbook (Framer lightbox)

Magazine-style PDF flipbooks for your portfolio, built with [StPageFlip](https://nodlik.github.io/StPageFlip/) (similar curl/shadow feel to Heyzine’s magazine template) and PDF.js.

## Quick start

1. Open **`admin.html`** locally (or after deploy).
2. Upload a PDF, set **slug** + **title**, click **Preview flipbook**.
3. Click **Export book package** → unzip into your project root (updates `flipbooks/`).
4. See **`flipbooks/README.md`** — no manual JSON editing needed.
5. Deploy (Vercel, Netlify, GitHub Pages, etc.) and embed in Framer.

## Custom portfolio site (current approach)

We build the portfolio as a custom site (no Framer). The **room** is the homepage
(`index.html`); the cabinet opens the practice archive, where each book loads the
flipbook in an overlay via `viewer.html?book=SLUG&embed=1`.

- Site plan: `PROJECT-PLAN.md` and `content/SITE-SPEC.md`
- Deploy: `PUT-ONLINE.md` (Netlify drag-and-drop)
- Content you edit: `content/*.json` + `content/images/`

### Flipbook embed parameters

| Param | Example | Purpose |
|-------|---------|---------|
| `book` | `2026-06` | Slug from `flipbooks/catalog.json` |
| `embed` | `1` | Hides chrome; fits lightbox |
| `pdf` | (encoded URL) | One-off PDF without manifest |
| `title` | `My Work` | With `pdf` param only |

Press **Escape** in embed mode to notify the parent frame (`postMessage` `{ type: "flipbook-close" }`) if you wire a close handler in Framer custom code.

## Monthly workflow

```
PDF → admin.html → Export ZIP → flipbooks/{slug}/page-*.jpg + cover.jpg
                              → flipbooks/catalog.json updated
                              → redeploy
                              → link uses ?book={slug}
```

Each book is one folder + one manifest entry. Old books stay available; only add new slugs.

## `flipbooks/catalog.json` example

```json
{
  "shelf": [
    { "slug": "2026-06", "title": "June 2026", "year": 2026, "visible": true, "order": 6 }
  ],
  "books": {
    "2026-06": {
      "title": "June 2026",
      "subtitle": "",
      "pages": ["page-001.jpg", "page-002.jpg"]
    }
  }
}
```

Pages live in `flipbooks/{slug}/`. Cover is always `flipbooks/{slug}/cover.jpg`.

Optional: point at a PDF instead of images (slower first open):

```json
"portfolio-draft": {
  "title": "Draft",
  "pdf": "document.pdf"
}
```

## Local preview

Use any static server (required for `fetch` of manifest):

```bash
npx serve .
```

Then open `http://localhost:3000/admin.html`.

## Project layout

```
flipbook-project/
├── admin.html          # PDF upload, preview, ZIP export
├── viewer.html         # Framer embed target
├── index.html          # Hub
├── flipbooks/
│   ├── catalog.json    # Shelf list + page manifests
│   ├── README.md       # How to export and unzip
│   └── {slug}/         # cover.jpg, page-001.jpg, …
└── assets/
    ├── css/
    └── js/
```

## Why pre-render pages?

Rendering PDF in the browser works but is heavy inside a Framer iframe. Exporting once per month gives fast loads and stable URLs—same idea as Heyzine’s hosted conversion, but you own the files.

## Alternatives

- **[Heyzine](https://heyzine.com/)** API: hosted conversion + iframe if you prefer zero deploy steps.
- **Heyzine magazine template** ≈ this project’s StPageFlip settings (`showCover`, shadows, dual-page spread).
