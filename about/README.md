# About folder (the About me page)

**All About page content lives here.** Use the admin tool — you don't edit JSON by hand.

## Folder layout

```
about/
  catalog.json       ← bio text, links, image paths (auto-updated by admin)
  character.png      ← big character pose on the left (transparent PNG works best)
  polaroid-01.jpg    ← snapshot photos (numbered automatically on export)
  polaroid-02.jpg
  ...
```

## Add or update your About page

1. Double-click **Open Admin.bat** → **About page**
2. Fill in **name**, **tagline**, **bio sections**, and **social links**
3. Upload **character** image and **polaroid** photos (with optional captions)
4. Use **↑ ↓** to reorder sections, links, or photos
5. Click **Load current** if you already have content on the site (keeps new uploads)
6. Click **Export package** — downloads a ZIP
7. **Right-click the ZIP → Extract All**
8. Choose your **flipbook-project** folder (merge / overwrite)
9. Run **Open Site.bat** → About page → check everything looks right
10. Re-upload the **whole** project folder to Netlify

The ZIP only contains an `about/` folder. Extracting into the project root updates this folder in place.

## Image tips

- **Character:** PNG with transparency, roughly 600–1200 px tall
- **Polaroids:** any shape — up to **4** show on the live page
- **Social links:** use full URLs (`https://…`) or `mailto:you@email.com` for email

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Character shows placeholder | Re-export from admin and unzip — `about/character.png` must exist |
| Polaroid shows "photo" placeholder | Re-export and unzip — `about/polaroid-01.jpg` etc. must be in this folder |
| Old text still showing | Hard-refresh (Ctrl+Shift+R) or re-upload whole project to Netlify |
