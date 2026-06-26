# Flipbooks folder

**All practice-archive flipbooks live here.** You never edit JSON by hand — the admin tool does it for you.

## Folder layout

```
flipbooks/
  catalog.json          ← list of books on the shelf (auto-updated by admin)
  2026-06/              ← one folder per month (slug = YYYY-MM)
    cover.jpg           ← spine image on the wooden shelf
    page-001.jpg
    page-002.jpg
    ...
  2026-07/
    cover.jpg
    page-001.jpg
    ...
```

## Add or replace a flipbook

1. Double-click **Open Admin.bat** → **New flipbook**
2. Pick the month, upload your PDF, click **Preview**
3. Click **Load current books** (keeps other months if you have more than one)
4. Click **Export book package** — downloads a ZIP
5. **Right-click the ZIP → Extract All**
6. Choose your **main project folder** as the destination:
   `flipbook-project` (the folder that contains this `flipbooks` folder)
7. Choose **merge / overwrite** when asked
8. Open **Open Site.bat** → cabinet page → confirm the book appears and opens
9. Re-upload the **whole** `flipbook-project` folder to Netlify

The ZIP only contains a `flipbooks/` folder. Extracting into the project root updates this folder in place.

## Remove a book from the shelf

Re-export won't delete old months you no longer want. To remove one:

1. Delete its folder, e.g. `flipbooks/2026-06/`
2. Ask in Cursor chat to remove that month from `catalog.json` — or use admin to export your real books after **Load current books**, then manually delete the unwanted folder.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Book on shelf but won't open | `flipbooks/2026-06/page-001.jpg` etc. are missing — re-export from admin and unzip again |
| Old demo still showing | Re-upload whole project to Netlify; hard-refresh the site (Ctrl+Shift+R) |
| ZIP only has JSON, no JPGs | You must click **Preview** before **Export** — preview creates the page images |
