# Room art — layered folders (collage style)

Yes: **layers in folders** is the right approach. We stack PNGs (or SVG) like a collage; clicks sit on top.

## Folder layout (one folder per object or layer group)

```text
content/images/room/
  README.md                 ← you are here
  00-background/            ← wall, floor, window hole (no clicks)
    base.png
  01-window/                ← window frame + optional rain area
    default.png
    hover.png               ← optional
  02-desk/
    default.png
    hover.png
  03-frame/
    default.png
  04-cabinet/
    default.png
    hover.png
  05-character/
    default.png
    hover.png               ← dialogue trigger zone can match this
  06-music/
    default.png
  07-cat/
    default.png
  08-bed/                   ← optional extra props
  09-foreground/            ← things in front of everything (vignette, plants)
    front.png
  logo/
    logo.png
```

You don’t need every hover file on day one — **default.png only** is fine to start.

## Tips when drawing

1. **Same canvas size** for all room layers (e.g. 1920×1080) so they line up.
2. **Transparent PNG** everywhere except the background.
3. **Background** can be one flat `base.png` (walls + floor + window opening).
4. **Click areas** — we’ll map in code from your wireframes (x/y boxes); art doesn’t need to be separate “buttons.”
5. **Rain / glow** can be extra layers or CSS later.

## What to upload tomorrow with wireframes

- Wireframes → `content/wireframes/`
- When ready, one folder per object under `content/images/room/` as above.
- A short note per object if something **moves** on hover (e.g. “cat ears up on hover = use hover.png”).

## Order we stack (back → front)

1. `00-background`
2. Window, desk, frame, cabinet, bed, etc. (mid layers — order fine-tuned from wireframe)
3. Character, cat, music
4. `09-foreground`
5. Logo (fixed corner, separate from room stack)

We’ll wire this when we build the real room after your detailed wireframes.
