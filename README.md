# Han Win Tun – Portfolio Website

Personal portfolio site for **Han Win Tun**, Aspiring Data Analyst.
A static site (plain HTML, CSS and JavaScript) with no build step or dependencies, ready for GitHub Pages.

## Structure

```
.
├── index.html              # Main page
├── css/
│   └── style.css           # All styles (light/dark theme variables, layout, responsive rules)
├── js/
│   └── main.js             # Theme toggle (light/dark, saved in localStorage)
├── assets/
│   └── images/
│       ├── hero-photo.jpg  # Hero portrait
│       ├── jcu-event.jpg   # JCU Myanmar Student Community event photo
│       └── favicon.svg     # Browser tab icon
├── .gitignore
└── README.md
```

## Animations & interactions

All motion is hand-written with CSS and vanilla JavaScript — no libraries.

- **Loading screen:** short branded intro (`HWT_` + progress bar) that fades out once the page is ready (max ~1.4 s, with a CSS failsafe so it can never get stuck).
- **Hero entrance:** staggered fade/slide-in, typewriter effect for the role line, and HUD numbers counting up.
- **Scroll reveals:** sections, rows, skill groups and certificates animate in as they enter the viewport (IntersectionObserver + Web Animations API).
- **Hover effects:** animated nav/contact underlines, button lift + shadow + sheen, skill chip lift, certificate slide, image zoom on the event photo, and the outlined "WIN TUN" fills in on hover.
- **Pointer effects (desktop, fine pointers only):** custom dot-and-ring cursor, spotlight glow following the pointer on panels/HUD cards, 3D tilt on the portrait, magnetic buttons.
- **Theme switch:** circular reveal from the click position (View Transitions API, with an instant fallback) plus a spinning icon.
- **Scroll UI:** top progress bar, header shadow when scrolled, active nav link highlighting, and a back-to-top button.

**Accessibility:** everything respects `prefers-reduced-motion: reduce` (loader, reveals, typewriter, counters and pointer effects are skipped, and CSS animations are disabled). The site also works without JavaScript — content is never hidden by CSS.

## Run locally

Just open `index.html` in a browser, or serve the folder:

```bash
# any one of these
npx serve .
python -m http.server 8000
```

Then visit <http://localhost:8000> (or the URL printed by `serve`).

## Publish with GitHub Pages

1. Create a new repository on GitHub (for example `han-portfolio`). Do **not** add a README, `.gitignore` or license from GitHub — they already exist here.
2. In this folder, connect it to the new repository and push:

   ```bash
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```

3. On GitHub, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Wait a minute or two. Your site will be live at:

   `https://<your-username>.github.io/<repo-name>/`

## Editing

- **Content:** edit `index.html`
- **Styles / colors:** edit `css/style.css` (theme colors are CSS variables at the top)
- **Theme toggle:** edit `js/main.js`
- **Images:** replace the files in `assets/images/` (keep the same names, or update the `src` in `index.html`)
