# Fonts for your portfolio

You can use different fonts. Two easy ways:

---

## Current font (live on the site)

**Atkinson Hyperlegible Mono** — all text on the site.

Custom designed titles can be **images** instead — see `content/images/titles/README.md`.

Loaded from Google Fonts in `site/css/typography.css` — no download needed.

## Option A — Change Google Fonts later

1. Go to [fonts.google.com](https://fonts.google.com).
2. Pick replacements and tell me the names — I update `typography.css`.

**Pros:** No files to manage.  
**Cons:** Needs internet for visitors to see them (fine for most portfolios).

---

## Option B — Your own font files (download)

Use this if you bought a font or have `.woff2` / `.woff` / `.ttf` files.

1. Put files in this folder:

   ```text
   content/fonts/
     YourFont-Regular.woff2
     YourFont-Italic.woff2
   ```

2. Tell me which font is for:
   - dialogue / body text
   - headings / logo
   - small UI labels (optional)

3. I wire them in the CSS once — you never touch code.

**Pros:** Exact brand fonts, works offline.  
**Cons:** You must have a **license** to use the font on a website.

### Good formats

| Format | Use |
|--------|-----|
| `.woff2` | Best for web (smallest) |
| `.woff` | Backup for old browsers |
| `.ttf` | OK; we can convert to woff2 |

Avoid only having `.otf` from desktop apps — ask me to help convert if needed.

---

## What to send me when wireframes are done

- Font names from Google, **or**
- Font files in `content/fonts/` + what each is for
- Example: “Cormorant for dialogue, DM Sans for buttons”

I’ll set sizes to match your wireframes (intro line, dialogue box, page titles).
