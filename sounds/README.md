# Site sounds

Ambient loops and interaction effects for the portfolio. Managed in **Admin → Site sounds**.

## Folder layout

```
sounds/
  catalog.json          ← 67 sound slots (see admin for full list)
  ambience/             ← looping rain, room hum, intro
  room/                 ← hotspots, cat, dialogue, intro
  ui/                   ← overlays, page transitions, back button
  music-ui/             ← CD ring, transport (not playlist MP3s)
  flipbook/
  archive/
  gallery/
  multimedia/
  sky/
  about/
  project/
```

## All slots (67)

| Category | Count | Examples |
|----------|-------|----------|
| Ambience | 3 | rain, room hum, intro |
| Room | 21 | per-hotspot hover/click, dialogue, cat, hint, site credit |
| UI | 6 | overlay, page leave/enter, back |
| Music UI | 10 | overlay, CD select/play, transport, volume |
| Flipbook | 3 | open, close, page turn |
| Archive | 3 | book hover/open, overlay close |
| Gallery | 8 | tile, lightbox, zoom, card flip |
| Desk | 6 | object hover/click, photo/text deck, close |
| Night sky | 2 | star hover, select |
| About | 2 | message form open, sent |
| Project | 2 | card flip, star arrival |

Use **Admin → Site sounds** tabs to filter by category. Upload MP3s at your own pace — empty slots stay silent.

## Publish

1. Open `admin-sounds.html` (or Admin hub → **Site sounds**).
2. Upload MP3s per sound slot, set default volumes, test in the live preview.
3. **Export package** → unzip into your project root (merge / overwrite).
4. Re-upload the site.

## On the live site

Visitors get a **♪** button (bottom-left) to adjust:
- Master volume
- Rain & ambience
- Interaction sounds (clicks, hovers, page turns)

Sounds unlock after the first tap or click (browser autoplay policy).

## Adding a new sound

1. Add an entry to `catalog.json` under `sounds` (or use admin — future: add slot button).
2. Place the file under the matching subfolder.
3. Wire `SiteSounds.play("your.id")` in the relevant JS file.

Legacy cat purr path `content/audio/purr.mp3` is redirected to `sounds/room/purr.mp3`.
