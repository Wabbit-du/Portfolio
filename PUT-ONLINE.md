# Put your flipbook online (simple)

Pick **one** method. If Vercel is frustrating, try **Method B (Netlify)** first — it’s drag-and-drop.

---

## Before you upload (important)

Your month’s images must live here:

```text
flipbook-project/
  flipbooks/
    catalog.json
    2026-06/
      cover.jpg
      page-001.jpg
      page-002.jpg
      ...
```

Export from admin, then unzip the ZIP into `flipbook-project` (merge / overwrite).  
See `flipbooks/README.md`.

---

## Method A — Netlify (easiest, no Git)

1. Go to **[app.netlify.com/drop](https://app.netlify.com/drop)**
2. Open File Explorer → your **`flipbook-project`** folder (the one that contains `index.html`, `viewer.html`, `flipbooks`, `assets`).
3. **Drag the whole folder** onto the Netlify page.
4. Wait until you see a green link like `https://random-name-123.netlify.app`
5. Test in the browser:

   `https://YOUR-LINK/viewer.html?book=2026-06&embed=1`

Use that link in Framer as your “flipbook host URL”.

**New month later:** export from admin, unzip into the project, then drag the folder to Netlify again (same site → Deploys → drag new folder, or use Netlify dashboard “Deploy manually”).

---

## Method B — Vercel (with a helper file on your PC)

Vercel does **not** let you drag a folder on their website the same way. Use the file **`Upload to Vercel.bat`** in this project.

### One-time setup

1. Double-click **`Upload to Vercel.bat`**
2. A black window opens. The first time, it may ask you to **log in** in the browser — use Google or email.
3. When it asks questions in the window:
   - **Set up and deploy?** → press Enter (Yes)
   - **Which scope?** → press Enter (your account)
   - **Link to existing project?** → type **N** and Enter
   - **Project name?** → press Enter (or type a short name)
   - **In which directory is your code?** → press Enter (current folder `./`)
   - **Want to modify settings?** → type **N** and Enter

4. At the end you’ll see a link like `https://something.vercel.app` — copy it.

### Test

Open:

`https://something.vercel.app/viewer.html?book=2026-06&embed=1`

### Each new month

1. Export from admin and unzip into the project (`flipbooks/` updates automatically)
2. Double-click **`Upload to Vercel.bat`** again to update the site

---

## Method C — Vercel website + GitHub (only if you already use GitHub)

Skip this unless someone set up GitHub for you.

1. Put the project on GitHub
2. [vercel.com](https://vercel.com) → **Add New Project** → import that repo
3. Click **Deploy** (don’t change settings)

---

## If something fails

| Problem | What to do |
|---------|------------|
| “Book not found” after deploy | Check `flipbooks/catalog.json` — slug must match folder `flipbooks/2026-06/` |
| Blank flipbook | Images missing from `flipbooks/2026-06/` — re-export from admin and unzip again |
| Vercel login / command errors | Use **Netlify Drop** (Method A) instead |
| Uploaded wrong folder | Upload **`flipbook-project`**, not `flipbooks` alone or the ZIP only |
| `npx` / command not found | Install Node from [nodejs.org](https://nodejs.org) (LTS), then try the bat file again |

---

## What link to use in Framer

Only the **site address**, no page at the end:

- Good: `https://my-flipbook.vercel.app`
- Bad: `https://my-flipbook.vercel.app/viewer.html`

The Framer component adds `/viewer.html?book=...` for you.
