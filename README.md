# jj2002-vs.github.io

Personal portfolio of Justinas Mockevicius, a software developer with NHS IT support experience, based in London.

**Live site:** https://jj2002-vs.github.io/

## Concept

The site is written as a software changelog: career steps are versions, projects are releases, skills are dependencies and the contact form opens an issue.
The current release is `v3.0.0-beta`, beta because the BSc Computer Science is still in progress (graduating 2028).

## Tech

- Plain HTML, CSS and JavaScript. No frameworks, no build step, no package manager.
- Fonts: Hanken Grotesk and JetBrains Mono from Google Fonts, with system font fallbacks.
- Light theme by default, with a dark-mode toggle that remembers the visitor's choice.
- Hosted on GitHub Pages.

## Folder structure

```
.
├── index.html      Page content: all sections live here
├── 404.html        "Not found" page served by GitHub Pages
├── style.css       Design tokens, layout, header, hero, footer
├── sections.css    About, Experience, Projects, Skills, Contact
├── main.js         Theme toggle, loader, clock, navigation, CV button
├── sections.js     Contact composer and section scripts
├── favicon.svg
├── og-image.png    Link preview image (1200 × 630)
└── README.md
```

## How to update

**Project screenshots.** Add a PNG to the root of the repo with the matching name and it appears in place of the placeholder automatically:

| Project    | File                   |
|------------|------------------------|
| Dead Zone  | `dead-zone.png` |
| Tilt       | `tilt.png`      |
| Jam Ready  | `jam-ready.png` |

Use a 16:9 image, around 1600 × 900 pixels, saved as PNG.

**CV.** Save the CV as `Justinas_Mockevicius_CV.pdf`, with the phone number removed, since the file is public. The CV button only shows when this file exists, so it appears automatically once the file is uploaded.

**Text.** All copy lives in `index.html`. Open it in any text editor, change the wording, and commit.

## Deploy

1. On GitHub, create a new **public** repository named exactly `jj2002-vs.github.io`.
2. Upload all files from this folder to the root of the `main` branch. Keep the folder structure as it is, so `index.html` sits at the top level.
3. Go to **Settings → Pages → Build and deployment**.
4. Under **Source** choose **Deploy from a branch**, then select **main** and **/ (root)**, and click **Save**.
5. Wait 1–2 minutes, then open https://jj2002-vs.github.io/.

Later changes go live a minute or two after each commit to `main`.

## Add it to LinkedIn

1. **Contact info:** on your profile, open **Contact info → Website** and add `https://jj2002-vs.github.io/`.
2. **Featured section:** in **Featured**, click **+ → Add a link** and paste the same URL. If the section is not on your profile yet, add it first via **Add profile section → Recommended → Add featured**.
3. **Check the preview:** paste the URL into the [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) to confirm the title, description and `og-image.png` show correctly. Running it again also refreshes LinkedIn's cached copy after you change the preview.

## Accessibility and performance

- No frameworks and no build output: the page is a few small files that load quickly on mobile.
- Respects `prefers-reduced-motion`: the loader, typing effect and ticker are skipped for visitors who turn off animations.
- Fully keyboard navigable, with a skip link, semantic landmarks, visible focus outlines and labelled icon buttons.
- Works from 360 px wide phones up to large desktop screens, in both light and dark themes.

---

© 2026 Justinas Mockevicius
