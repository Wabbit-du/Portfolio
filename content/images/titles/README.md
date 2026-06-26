# Custom title images (optional)

If you design titles in Photoshop/Procreate/etc., save them here and use them **instead of** the text title block on each page.

## Example (archive page)

Replace this in `archive.html`:

```html
<header class="page-title">
  <p class="page-title__eyebrow">Cabinet</p>
  <h1 class="page-title__main">Practice</h1>
  <span class="page-title__accent">archive</span>
</header>
```

With this:

```html
<header class="page-title">
  <img
    src="content/images/titles/archive.png"
    alt="Practice archive"
    class="page-title__img"
  />
</header>
```

## Tips

- Use **PNG with transparent background** if the title sits on the dark page.
- Same width works best: about **400–600px** wide (or 2× for retina).
- Suggested filenames: `archive.png`, `night-sky.png`, `illustration.png`, `multimedia.png`, `about.png`

No code changes needed beyond swapping the HTML block on each page.
