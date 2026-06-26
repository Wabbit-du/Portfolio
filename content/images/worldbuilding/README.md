# Worldbuilding project images

These are the gallery "cards" shown on each project page.

## Easiest way — use the admin
1. Open `admin.html` → **Night sky & projects**.
2. Click a star to edit its project.
3. Under **Gallery cards**, drop in images and give each a title + description.
4. Click **Export package** → you get `worldbuilding-package.zip`.
5. **Unzip it into your project folder** (the folder that has `index.html`). It places:
   - `content/worldbuilding.json` (all project text + positions)
   - `content/images/worldbuilding/<project-id>/card-01.jpg`, `card-02.jpg`, …
6. Re-upload your site.

## By hand
- Put images in `content/images/worldbuilding/<project-id>/`.
- List them in `content/worldbuilding.json` under each project's `cards`:
  ```json
  "cards": [
    { "src": "content/images/worldbuilding/first-world/card-01.jpg",
      "title": "Image title", "description": "Caption shown in the zoom view." }
  ]
  ```

On the project page the cards are a swipeable stack (any number of images — 3, 10, 50, etc.); use the arrows or drag to move through all of them. Clicking one opens a zoomable, draggable full view that shows the **entire image** (correct proportions, not cropped — only the small card previews crop to fit the card shape). Titles and descriptions on each card are still stored in the admin for your records, but they are not shown in the zoom overlay. Missing images show a small placeholder instead of breaking the page.
