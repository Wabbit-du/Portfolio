# Site build — execution plan

**Your full spec:** `content/SITE-SPEC.md` (Interactive Portfolio Room, night theme).

Use this file for phases; use SITE-SPEC for feature detail.

---

## Goal

One **custom website** (no Framer): your illustrations, motion, and ideas — plus the **monthly flipbook archive** already on Netlify. You update **content** and **images** in folders; code handles layout and behavior.

---

## How we’ll build it (phases)

### Phase 0 — You prepare (before / while we build)

| You provide | Where it goes |
|-------------|----------------|
| Feature rundown + priorities | Message or `content/wireframes/notes.md` |
| Wireframes / mockups | `content/wireframes/` |
| Illustrations (PNG/SVG, named clearly) | `content/images/` |
| Cover art per month | `content/covers/` |
| PDFs per month | Admin → `books/` |
| Fonts (if custom) | `content/fonts/` |
| “Must feel like X” references | Links or images in wireframes folder |

**No code required from you** — organized files + short notes per screen.

### Phase 1 — Shell + content (first thing live)

- One **home** page structure matching your main wireframe
- Read **`content/site.json`** and **`content/bookshelf.json`**
- Place your illustrations where the design says (static first)
- **Bookshelf + flipbook popup** wired to existing Netlify flipbook
- Works on phone and desktop
- Deploy to Netlify (same as now)

*You can use the site early; animations come next.*

### Phase 2 — Motion & interaction

Planned by your rundown; typical buckets:

| Type | How we usually do it | Your part |
|------|----------------------|-----------|
| Small UI (hover, buttons) | CSS or light JS | Say which elements |
| Scroll reveals | Scroll-driven animation (e.g. GSAP ScrollTrigger) | Mark on wireframe “animates in” |
| Page transitions | Short fades / slides between sections or pages | Reference or describe |
| Looping ambient (floating, parallax) | CSS or lightweight canvas/SVG | Provide layered art if needed |
| Flipbook | Already built | Keep slug names aligned |

We **don’t** animate everything at once — you pick **hero moments** (3–5 per page max) so performance and clarity stay good.

### Phase 3 — Extra pages & ideas

Each big idea from your rundown becomes a **section or page**:

- Own wireframe or notes
- Assets in `content/images/`
- Hooked into the same nav + style system

We ship **one page/section at a time** so nothing breaks what already works.

### Phase 4 — Polish + domain

- Speed check, accessibility basics
- Custom domain on Netlify (optional guide)
- Short **“how to update”** note for you only

---

## Tech approach (simple explanation)

| Piece | Choice | Why |
|-------|--------|-----|
| Pages | HTML + CSS + JavaScript | Works with Netlify; no Framer; you own it |
| Illustrations | Your PNG/SVG files | Swap file = update, no rebuild of art in code |
| Updatable text/lists | `content/*.json` | You edit lists without touching code |
| Flipbook | Existing `viewer.html` + `books/` | Already done |
| Animations | CSS + GSAP (or similar) where needed | Industry standard; smooth on modern browsers |
| Optional later | Simple admin page | Only if you want forms/CMS-like UI |

We avoid heavy frameworks unless your rundown needs something specific (3D, complex app logic, etc.).

---

## Illustrations — how they plug in

1. **You export** at the size your wireframe shows (or 2× for sharp retina).
2. **Naming:** `hero-home.png`, `shelf-bg.png`, `icon-contact.svg` — consistent names.
3. **Layered art** (for parallax / separate motion): e.g. `hero-bg.png`, `hero-figure.png`, `hero-prop.png` in one folder per scene.
4. I place them in the layout; optional **separate layers** animate independently.

**SVG** for icons/logos; **PNG/WebP** for detailed drawings.

---

## Animations — how we decide together

For each animated moment, your rundown (or wireframe labels) should say:

1. **What** moves (e.g. “books wiggle on hover”, “title fades in on load”)
2. **When** (scroll, click, always looping)
3. **Vibe** (snappy / slow / bouncy / subtle) — words are enough

I’ll propose **one approach per moment** (CSS vs scroll animation) before coding a batch of them.

**Performance rule:** big illustrations stay images; we animate **position, opacity, scale** — not redrawing complex art every frame unless you provide Lottie/video.

---

## What I need in your feature rundown

Copy this checklist when you write it:

1. **Pages / sections** — list every screen (Home, Archive, About, …)
2. **Must-have vs nice-to-have** — what ships first
3. **Per page:** what’s clickable, what opens what (esp. archive → flipbook)
4. **Animation list** — even rough (“scroll down → shelf slides in”)
5. **Assets list** — what you’ll draw vs what’s photo/text
6. **Mobile** — anything different on phone?
7. **Tone** — calm, playful, editorial, etc. (one line)

---

## How we’ll work (you ↔ me)

```text
You: rundown + wireframes + illustrations
        ↓
Me:  Phase 1 layout (static) → you preview on Netlify
        ↓
You: “shelf too small”, “use this new png” → quick fixes
        ↓
Me:  Phase 2 animations for agreed list
        ↓
Repeat per page/section
```

You preview by opening the site locally (**Open Site.bat** when we add it) or after Netlify upload.

---

## What stays easy for you long-term

| Update | You do |
|--------|--------|
| New month archive | Admin + `books/` + `content/bookshelf.json` + cover image |
| Change cover | Replace file in `content/covers/` |
| Change bio/links | Edit `content/site.json` |
| New illustration on a page | Drop image in `content/images/`, tell me where (or we add a path in JSON later) |
| Big new feature | New rundown section → new phase |

---

## Risks we avoid upfront

- Building every idea in one go → we **phase** it
- Animating before layout is approved → **static first**
- Burying images inside code → everything in **`content/`**
- Framer / paid CMS → **files + JSON** on Netlify

---

## Next step from you

Send your **feature rundown** (checklist above). I’ll map it to Phase 1–3 with a realistic order and call out anything that needs extra assets (layered art, Lottie, video, etc.).

No build starts until you’re happy with that map — or we start Phase 1 with just “home + archive” if you prefer.
