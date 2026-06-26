# Theme folder



Site-wide look: colours, intro screen, corner logo, dialogue, typography, overlays, tooltips, and music UI.



## Admin



Open **admin-theme.html** from your project (via Open Site.bat or a local server).



| Tab | What you edit |

|-----|----------------|

| **Panels** | Pick one item from the list — overlays, tooltips, mini player, music deck, corner logo, music icons |

| **Intro** | Opening screen background, rain GIF, logo, intro line wording |

| **Dialogue** | Face slot, portraits, box surface, hints, button labels |

| **Typography** | Font library, every text role (page titles, body, tooltips, dialogue, intro, site credit, prompts, mini player), page title wording |

| **Colours** | Global accent, text, border, glow |



Edits in **Panels** and **Dialogue** (e.g. dialogue box background) stay in memory while you work. Switch to **Typography** to preview fonts and colours together with those panel styles before you export.



## Import a custom font



1. Download a font from [Google Fonts](https://fonts.google.com/) (or another site) — use **Download family** to get a `.zip`, or a single `.woff2` file.

2. In admin → **Typography** → **Import font package…**

3. Name the font when prompted.

4. Assign it to any role (or set as **Default site font**).

5. **Export package** and unzip into your project root so files land in `theme/assets/fonts/`.

6. Delete unused fonts in the Typography tab before export to keep the site lean.



Built-in **Atkinson Hyperlegible Mono** cannot be deleted.



## Export layout



Unzip **site-theme-package.zip** into your **flipbook-project** root (merge / overwrite). Same pattern as `illustrations/`, `hobbies/`, and `music/`.



```

theme/

  catalog.json

  README.md

  assets/

    site-logo.png

    fonts/          ← uploaded .woff2 / .woff / .ttf

    intro/

      background.png

      rain.gif

      logo.png

    surfaces/

      overlay-light.png

      overlay-writing.png

      overlay-music.png

      tooltip.png

      mini-player.png

      music-deck.png

    music/

      shuffle.png

      prev.png

      play.png

      next.png

      vol-down.png

      vol-up.png

    dialogue/

      box.png

      scrim.png

      faces/

        greeting.png

        hints.png

        about.png

        dismiss.png

```



Only files you upload in admin are included in the ZIP. Empty slots are omitted.



## Publish



1. **Export package** in admin-theme.html  

2. Extract ZIP into flipbook-project (merge / overwrite)  

3. Test with **Open Site.bat**  

4. Re-upload the project to Netlify  

