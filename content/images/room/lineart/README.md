# Room art layers

Export every layer as a **1920×1080 PNG** with transparency, aligned to the full room drawing. Send in the order below (back → front).

## Layer stack (back → front)

| Order | File | Contents | Interactive? |
|------:|------|----------|--------------|
| 1 | `room-base.png` | Walls, ceiling, floor | No |
| 2 | `room-gallery-wall.png` | Gallery cluster (frames, shelves, plants, doodles) | Yes → illustration |
| 3 | `room-window.png` | Window frame, curtains, sill pillows & blanket | Yes → night sky |
| 4 | `room-cd-default.png` | CD player + cabinet under window | Yes → music |
| 5 | `room-cabinet-default.png` | Desk hutch, books, stuffed toy | Yes → archive |
| 6 | `room-desk.png` | Desk, chair, drawers + monitor, tablet, desk clutter | Yes → multimedia |
| 7 | `room-bed.png` | Bed + blankets | No (decor) |
| 8 | `room-character-default.png` | Character on sill | Yes → dialogue |
| 9 | `room-cat-default.png` | Cat on bed | Yes → pet |
| 10 | `room-lights.png` | Fairy lights | No (decor) |

## Hover / click variants (send when ready)

| Hotspot | Extra files |
|---------|-------------|
| Gallery | `room-gallery-hover.png` *(optional)* |
| Window | `room-window-hover.png` *(optional)* |
| CD | `room-cd-hover.png` *(optional)* |
| Hutch / archive | `room-cabinet-hover.png` *(optional)* |
| Desk | `room-desk-hover.png` *(optional)* |
| Character | `room-character-hover.png` |
| Cat | `room-cat-active.png` |

Place files in `content/images/room/` (finals) or `lineart/` (WIP).

## Notes

- Perspective SVG wireframe will be removed when art is wired in.
- Hit zones tuned in `room/catalog.json` after layers land.
- Site UI (credit, hints, sound mixer) is HTML — not part of these PNGs.
