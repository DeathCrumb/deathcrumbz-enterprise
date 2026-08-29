# DeathCrumbz Enterprise — Website

Live domain: [deathcrumbzenterprise.com](https://deathcrumbzenterprise.com/)

Static site for DeathCrumbz Enterprise (Spokane / Spokane Valley / Downtown Spokane / Liberty Lake).

Divisions: **DeathTech (DCT)**, **DCD Deliveries**, **DCK Kitchen**, **DCS Studio**.

## Layout

```
website/
  index.html          # the site (open this)
  assets/             # images + cleaning demo video (must sit next to index.html)
  README.md
  POLISH.md           # what changed in the asset-extract / UX polish pass
  index.original.html # pre-polish single-file backup (~13.5 MB, data URIs)
  index.stripped.html # readable copy of the original HTML (data URIs stubbed)
```

`assets/` has to stay next to `index.html`. Relative paths are `assets/logo-nav.jpg`, `assets/cleaning-demo.mp4`, etc.

## How to test locally

Open `index.html` in a modern browser (double-click, or drag it into a window). No server or build step required.

If a browser blocks the cleaning-demo video or Google Fonts on `file://`, serve the folder instead:

```
python3 -m http.server 8080 --directory .
```

Then visit http://localhost:8080/

## How to deploy

Zip the folder (or deploy the folder contents) to any static host. `index.html` and `assets/` must travel together.

- **Netlify Drop** — drag this folder onto https://app.netlify.com/drop
- **GitHub Pages** — push the folder and enable Pages
- **Vercel** — deploy the directory as a static project

Hash routes (`#home`, `#dct`, `#dcd`, `#dck`, `#dcs`, `#contact`, `#divisions`) work the same on any static host.

## Notes

- Contact: DeathCrumbzEnterprise@gmail.com · (509) 437-0629
- The DCT quote form is mailto-only (no backend). Submitting opens the visitor’s email app.
- Google Fonts (Rajdhani + Outfit) load from fonts.googleapis.com; if that is blocked, the site falls back to Arial/Helvetica.
- `index.original.html` is the original self-contained file with everything embedded as data URIs. You do not need it to run the site.
