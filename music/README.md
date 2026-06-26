# Music folder (CD player)

**All playlists and audio live here.** Use the admin tool — you don't edit JSON by hand.

## Folder layout

```
music/
  catalog.json              ← playlists + track paths (auto-updated by admin)
  rainy-sketching/
    cover.png               ← circular CD art (cropped in admin)
    01.mp3
    02.mp3
  late-night/
    cover.png
    01.mp3
  ...
```

## Add or update playlists

1. Double-click **Open Admin.bat** → **Music playlists**
2. Click **+ Add playlist (CD)** (or click an existing playlist on the right)
3. Set **title** and **description** (shown in the tooltip above the focused disc)
4. Upload cover art and crop it in the circular editor
5. Drop MP3 files into the track area
6. Use **↑ ↓** on the right to reorder CDs on the ring
7. Click **Load current** if you already have playlists on the site (keeps new uploads you haven't exported yet)
8. Click **Export package** — downloads a ZIP
9. **Right-click the ZIP → Extract All**
10. Choose your **flipbook-project** folder (merge / overwrite)
11. Run **Open Site.bat** → click the **CD stack** in the room
12. Re-upload the **whole** project folder to Netlify

The ZIP only contains a `music/` folder. Extracting into the project root updates this folder in place.
