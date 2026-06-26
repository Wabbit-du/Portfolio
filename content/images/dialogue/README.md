# Dialogue box art (room — click character)

Replace the look of the centred dialogue popup with your own images. Text and buttons stay in code for now; you only swap the visuals here.

## Files to add

Put PNGs in this folder (`content/images/dialogue/`):

| File | What it is |
|------|------------|
| `box-background.png` | The main panel (speech box, paper texture, etc.). Transparent areas show the darkened room behind. |
| `box-frame.png` | Optional extra layer on top (border, decorations). Leave empty in JSON if you don't use it. |
| `scrim.png` | Optional full-screen tint behind the box. If empty, the site uses a dark blur instead. |

**Tips**
- Use the **same width and height** for background and frame (e.g. 800×480 px).
- Tell the site the size in `content/character.json` → `ui` → `width` / `height` so text sits in the right place.
- Use **padding** in that same JSON to nudge where the writing and buttons sit inside your art.

## Edit paths and layout (no code)

Open `content/character.json` and change the `"ui"` section:

```json
"ui": {
  "background": "content/images/dialogue/box-background.png",
  "frame": "content/images/dialogue/box-frame.png",
  "scrim": "",
  "width": 800,
  "height": 480,
  "padding": { "top": 56, "right": 64, "bottom": 48, "left": 64 },
  "textColor": "#e8e0d4"
}
```

- Leave any path as `""` to use the built-in plain style for that part.
- Set `"height": 0` to auto-size from your background image (scaled to `width`). Set an explicit `height` if you need pixel-perfect control.
- `textColor` is optional (hex or any CSS color) so line text matches your art.

Re-upload your site folder after changing images or JSON.
