# Interactive Portfolio Room — site spec (from rundown)

Night-themed room hub, object navigation, content-driven sections.  
**Status:** Planning approved → build in phases below.

---

## Content files (you update; site reads automatically)

| File / folder | Powers |
|---------------|--------|
| `content/site.json` | Site name, logo path, global links |
| `about/catalog.json` | About page: bio, social links, character + polaroid paths |
| `content/bookshelf.json` | Practice archive months (covers, slugs, year shelf) |
| `content/worldbuilding.json` | Stars/projects (title, description, gallery images, sky position optional) |
| `illustrations/catalog.json` | Gallery items for frame section |
| `hobbies/catalog.json` | Hobbies → drawer objects → image/text galleries |
| `music/catalog.json` | Playlist names, cover paths, and local MP3 track lists |
| `content/character.json` | Dialogue lines, hint text for “where to go?” |
| `content/images/` | Room layers, UI, section art |
| `content/covers/` | Archive book covers |
| `books/books.json` + `books/{slug}/` | Flipbook pages (admin export) |

**Scalability:** New project = new entry in JSON + drop images. No layout code change.

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Pages | Multi-page HTML or SPA-style section routing (hash or lightweight router) |
| Style | CSS variables (night/monsoon palette), responsive `clamp()` |
| Motion | CSS ambient + GSAP for transitions/scroll/drag sky |
| Room | Layered PNG/SVG + hit areas (absolute positioned click zones) |
| Overlays | One reusable overlay component (fade/scale, dark scrim) |
| Gallery lightbox | Shared module (worldbuilding + illustration) |
| Flipbook | Existing `viewer.html?book=SLUG&embed=1` in overlay iframe |
| Audio cat | Short MP3 in `content/audio/` |
| Music | Phase A: Spotify embed playlists in overlay; Phase B: mini-player persistence |

**Not using:** Framer, heavy 3D, React unless scope forces it (start vanilla modular JS).

---

## Phase map

### Phase 1 — Foundation (prototype you can click)

- [ ] `content/*.json` schemas + examples
- [ ] Global: logo (hover reveal), overlay shell, close button, night CSS tokens
- [ ] **Room page (static):** illustrated layers, click hotspots (no anim yet)
- [ ] Hotspots open **placeholder overlays** or stub pages
- [ ] Practice archive page: grid from `bookshelf.json`, one book opens flipbook iframe
- [ ] Deploy Netlify, `Open Site.bat`

**Exit:** Every object clickable; archive flipbook works; content from JSON.

### Phase 2 — Room life (atmosphere)

- [ ] Rain outside window (CSS canvas or looping video/light sprite sheet)
- [ ] Soft lighting shift (CSS animation / gradient)
- [ ] Object hover: gentle scale/glow + optional sprite swap
- [ ] Logo hover animation
- [ ] Cat: click/hold pet → purr sound
- [ ] Page transitions (room → section): fade + subtle move (GSAP)

**Exit:** Room feels alive; still desktop-first.

### Phase 3 — Character + About

- [ ] Character hover → VN-style dialogue overlay (two options)
- [ ] Option 1: hints from `character.json`
- [ ] Option 2 / About page: `about/catalog.json` + images in `about/`
- [ ] CV, links, photos from JSON

### Phase 4 — Worldbuilding (window → night sky)

- [ ] Transition room → sky page
- [ ] Draggable/pannable sky (bounds), stars from `worldbuilding.json`
- [ ] New projects: random position near cluster (algorithm in code, seed per slug)
- [ ] Star click → match/move transition → project overlay
- [ ] Project gallery + image lightbox (zoom/pan)

### Phase 5 — Illustration + Multimedia

- [ ] Frame → scroll gallery page (`illustration.json`)
- [ ] Desk → drawer page → hobby objects (`hobbies/catalog.json`)
- [ ] Hobby click → horizontal scroll overlay, hover titles

### Phase 6 — Music

- [ ] CD/speaker → playlist overlay from `music/catalog.json`
- [ ] Spotify embed per playlist (you paste embed URL when playlist changes)
- [ ] Mini-player persistent on room (corner), sync with active embed state where API allows
- [ ] *Note:* Full Spotify API (shuffle/next across account) needs OAuth; embed is “easy update” path

### Phase 7 — Mobile + polish

- [ ] Landscape prompt or simplified room layout
- [ ] Reduced motion / `@media (hover: none)`
- [ ] Performance pass, lazy images, WebP optional
- [ ] Custom domain guide

---

## Page / route list

| Route / page | Entry from room |
|--------------|-----------------|
| `/` or `index.html` | Room hub |
| `worldbuilding.html` | Window |
| `illustration.html` | Frame |
| `multimedia.html` | Desk |
| `archive.html` | Cabinet |
| `about.html` | Character → Who are you |
| `viewer.html` | Flipbook (existing, iframe in overlay) |

Logo always returns to room.

---

## Room click map (implementation)

| Object | Action |
|--------|--------|
| Window | Navigate → worldbuilding + transition |
| Desk | Navigate → multimedia (or split frame/desk TBD wireframe) |
| Frame | Navigate → illustration (if separate from desk in wireframe) |
| Cabinet | Navigate → archive |
| Character | Hover dialogue overlay; option 2 → about |
| CD / Speaker | Music overlay |
| Cat | Pet interaction + sound |
| Logo | Home + hover emphasis |

*Wireframes may merge desk/frame — spec says desk → multimedia; frame → illustration.*

---

## Practice archive (cabinet)

- **Data:** `content/bookshelf.json` grouped by `year` + `order`
- **UI:** Horizontal scroll rows per year, vertical stack of years
- **Click book:** Global overlay + iframe `viewer.html?book={slug}&embed=1`
- **New month:** Admin export + JSON row + cover image → redeploy (or later: single deploy script)

---

## Worldbuilding star placement

On add project in `worldbuilding.json`:

- If `x`,`y` omitted → generate position in annulus around existing stars (per slug hash)
- Manual `x`,`y` (0–1) optional for fine-tune

---

## Music — realistic options

| Approach | Easy for you | Features |
|----------|--------------|----------|
| **Spotify embed** (recommended v1) | Paste playlist embed link in `music.json` | Play in overlay, Spotify UI, update link when playlist changes |
| **Spotify Web API** | Needs Spotify Developer app + tokens | Full custom controls; more setup |
| **Local MP3** | Drop files in `content/audio/` | Full control, no streaming |

**Plan:** Start embed + mini-player that keeps embed visible in corner (or last playlist link). Revisit API if you need shuffle/next outside embed UI.

---

## Shared overlay pattern

All sections use same behavior:

1. Scrim darken (`rgba(0,0,20,0.7)`)
2. Panel fade + scale in (~300–400ms, ease smooth)
3. Close button top-right + Escape + click outside
4. Focus trap for accessibility (later pass)

---

## Assets you’ll provide (by phase)

| Phase | Assets |
|-------|--------|
| 1 | Room illustration (full or layered), logo, placeholder hotspots OK |
| 2 | Window rain area, hover states optional separate layers |
| 3 | Character expressions, about page pose |
| 4 | Sky background, star icon or generate in code, project thumbs |
| 5 | Desk shelf, hobby icons, gallery images |
| 6 | CD/speaker art, playlist cover art optional |
| — | Wireframes in `content/wireframes/` |

**Layered room** (recommended): `room-bg.png`, `room-mid.png`, `room-fg.png`, separate clickable props if they move on hover.

---

## Open decisions (wireframes / your call)

- [ ] Desk vs frame: one click or two objects on room art
- [ ] Star grouping (constellation clusters vs one cloud)
- [ ] Music: embed-only v1 OK?
- [ ] Mobile: force landscape vs alternate flat menu
- [ ] Animation timing references (links or “slow like ___”)

---

## What to send next

1. Wireframes (even rough) for **room** + **one** section (archive or sky)
2. First **layered room** export or single composite + marked click areas
3. Confirm **Spotify embed** is OK for v1 music
4. One sample project in `worldbuilding.json` format (I can add template when Phase 1 starts)

When you say **“start Phase 1”**, we build room shell + JSON + archive flipbook first.

**Note:** A clickable shape prototype was built and removed after review. Layered art guide: `content/images/room/README.md`.
