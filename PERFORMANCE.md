# Site performance guide

Most of the site’s weight comes from **your media files** (images, audio, flipbook pages), not the code. The code changes below help the browser load smarter; keeping file sizes reasonable is what makes the biggest difference long term.

---

## What was optimised in code (already done)

| Change | Why it helps |
|--------|----------------|
| Browser caching in production | JSON and assets reuse cached copies on repeat visits (`netlify.toml`) |
| No duplicate theme fetch | Page titles reuse `theme/catalog.json` from theme.js |
| Deferred music player init | Music catalog loads after idle time unless you’re on the room CD or music is already playing |
| Deferred dialogue art | Character dialogue box images load only when you open the dialogue |
| Batched illustration preload | Gallery loads images in small groups instead of all at once |
| Lazy book covers & hobby thumbnails | Archive shelves and hobby drawer don’t fetch every image immediately |
| Non-blocking fonts | Google Font loads via `<link>` instead of blocking CSS `@import` |
| `defer` + `decoding="async"` on scripts/images | Page paints sooner while assets decode in the background |

---

## Your checklist when adding content

### Room art (`content/images/room/`)

- Export at **1920×1080** (or close) — don’t upload 4K PNGs.
- Target **under 200 KB per layer** (PNG or WebP).
- Use **WebP** if your editor supports it; keep the same filename pattern and update `room/catalog.json` paths if you change extension.
- Only export hover/click variants when they differ visually (character, cat).

### Illustration gallery (`illustrations/`)

- These are the heaviest files on the site today. Aim for **under 500 KB each**, ideally **150–300 KB**.
- Max display width ~1200–1600 px is enough; the gallery scales tiles down.
- Prefer **WebP** or optimised **JPEG** for full-colour work; PNG only when you need transparency.
- Re-export older pieces that are several MB — that alone can cut load time by seconds.

### Music (`music/your-playlist/`)

- Use **MP3 at 128–192 kbps** for web playback (not WAV/FLAC).
- Target **3–5 MB per song**, not 10–15 MB.
- One cover image per playlist: **under 100 KB**, ~500×500 px.

### Practice archive / flipbooks (`flipbooks/`)

- Admin already exports **JPEG pages** — good.
- Keep each page **under 200 KB** when exporting from PDF (lower quality in admin export if pages are huge).
- Cover `cover.jpg` can be smaller (~100 KB).

### About page (`about/`)

- Character portrait: **under 300 KB**.
- Polaroids: **under 200 KB** each.

### Theme assets (`theme/assets/`)

- Dialogue face PNGs: **under 150 KB** each (they’re small on screen).
- Site logo: **under 80 KB**; SVG is ideal if you have one.
- Intro rain GIF: keep **under 500 KB** or use a short loop / CSS rain instead.

### Worldbuilding / hobbies

- Project hero images and hobby gallery shots: same rules as illustrations (**< 500 KB**).
- Sky star icon is tiny — keep it that way.

---

## Quick compression tools (free)

- [Squoosh](https://squoosh.app) — drag images in, compare before/after
- [TinyPNG](https://tinypng.com) — batch PNG/JPEG
- Audacity or any DAW — export MP3 at 128–192 kbps

---

## After you deploy updates

- **Netlify** uses the cache rules in `netlify.toml`. If you replace a file but keep the **same filename**, some visitors may see the old version until cache expires (~1 hour for JSON, longer for images). Renaming files (e.g. `illus-01-v2.webp`) or doing a normal refresh usually fixes it.
- When testing locally with `Open Site.bat`, the site still bypasses cache so you always see fresh JSON — that’s intentional.

---

## If it still feels slow

1. Open DevTools → **Network** → reload the home page and sort by size. The top items are what to compress first.
2. Illustration gallery and music playlists are usually the culprits after room art is reasonable.
3. First visit will always be heavier than return visits once caching kicks in (on Netlify).

See also **HOW-TO-UPDATE.md** for the content workflow.
