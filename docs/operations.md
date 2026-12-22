# Operations

Local preview, deploy, CI, versioning and release checks. Owner of every fact about how the
project runs outside the code itself.

## Local preview

There is nothing to install or build. Serve the repository root (not `site/`) so the landing
can reach `../skills/`:

```bash
npx serve .            # or: python -m http.server 8000
# open http://localhost:3000/site/ (or :8000/site/)
```

Opening `site/index.html` straight from the file system also works. The only difference is
the "Code" drawer: browsers block `fetch` on `file://`, so it falls back to the copy on
GitHub (the second base given to `site/copy.js`), which shows the last pushed version.

## Deploy

GitHub Pages, built by `.github/workflows/pages.yml` on every push to `main` (and on manual
dispatch). The job:

1. copies `site/index.html`, `site/brand/`, `site/fonts/` and `skills/` into `_site/`, and
   `.github/assets/social-preview.jpg` as `_site/og.jpg` (the landing's `og:image`);
2. rewrites `../skills/` to `./skills/` in `_site/index.html`, so the page works at the site
   root;
3. adds `.nojekyll` and publishes `_site/` with `actions/deploy-pages`.

Live URL: `https://jcm-developer.github.io/liquid-glass-components/`.

**One-time setup:** repository Settings, Pages, Build and deployment, Source: **GitHub
Actions**. Until that is set the workflow fails at the deploy step.

## CI

`.github/workflows/ci.yml` runs on every push and pull request; every step blocks. The Pages
workflow runs the same two checks before it publishes.

- `docs`: `node scripts/check-docs.mjs`. It fails on:
  - an em dash (U+2014) in any tracked text file;
  - a relative Markdown link or anchor that does not resolve;
  - a snippet missing from the `SKILL.md` table, `docs/domains/components.md` or the
    landing (which loads `liquid-glass.css`, so every stylesheet counts as loaded), or a
    listed snippet that does not exist;
  - a component missing from the derived-token `:where()` list in `tokens.css`;
  - a snippet, engine module, `liquid-glass.js` or `SKILL.md` version that differs from the
    others;
  - a universal prompt that differs between `README.md` and `site/index.html`;
  - a README components row whose "(not on the demo yet)" mark disagrees with `hidden` in
    `catalog.json`.

- `engine`: `node scripts/check-engine.mjs`. It fails when `liquid-glass.js` is not exactly
  the modules in `snippets/js/` joined in load order, when a module is missing from that
  order, or when `liquid-glass.css` is not exactly its banner, `tokens.css`,
  `glass-surface.css`, `glass-button.css` and the other `glass-*.css` in name order, or when
  the README block between `<!-- engine-sizes:start -->` and `<!-- engine-sizes:end -->`
  (bundle size, module load order, each module's size, gzipped size and the components that
  need it) does not match the modules. After editing a module or a stylesheet,
  `node scripts/check-engine.mjs --write` rewrites all three. Gzip sizes come from Node's
  zlib, so CI runs the same Node major (22) as the one that wrote them.

Both need Node 18 or later and no dependencies.

## Versioning

Semantic versioning for the whole library: every snippet header, `VERSION` in
`liquid-glass.js` and `metadata.version` in `SKILL.md` carry the same number. A visual change
to a component is at least a minor bump; a removed class or token is a major bump.

The number also appears in `catalog.json`, the README version badge, the header of every
adapter in `agents/` and of every page in `skills/liquid-glass/examples/`. To release:

1. Change every one of those (`docs/decisions.md` keeps the numbers of its time), then
   `node scripts/check-engine.mjs --write`, which also rewrites the README module sizes and
   their version heading; `check-docs.mjs` fails on any file left behind.
2. If the components in the banner changed, regenerate the README images (below).
3. Commit (`chore: release X.Y.Z`), push, then tag `vX.Y.Z` on that commit and publish a GitHub
   release from the tag whose notes list what changed since the last one.

## README images

`.github/assets/banner.png` (README header) and `.github/assets/social-preview.jpg` (the
repository's social preview, under 1 MB) are screenshots of `.github/assets/banner.html`,
which loads the shipped snippets so the glass is the real material, and the wordmark from
`site/brand/`. Regenerate both after a visual change to the components in the banner or to
the wordmark, with Chrome:

```bash
chrome --headless=new --hide-scrollbars --window-size=1280,640 --virtual-time-budget=6000 \
  --force-device-scale-factor=2 --default-background-color=00000000 \
  --screenshot=.github/assets/banner.png "file://$PWD/.github/assets/banner.html"
chrome --headless=new --hide-scrollbars --window-size=1280,640 --virtual-time-budget=6000 \
  --force-device-scale-factor=1 --default-background-color=08080aff \
  --screenshot=/tmp/social-preview.png "file://$PWD/.github/assets/banner.html"
sips -s format jpeg -s formatOptions 80 /tmp/social-preview.png \
  --out .github/assets/social-preview.jpg
```

The social preview is a JPEG because every shared link downloads it: at quality 80 it is a
third of the PNG and its gradients show no bands. `sips` comes with macOS; elsewhere any
converter at quality 80 does.

Headless Chrome reports the Chromium brand, so refraction renders. Another Chromium browser
gives the same image, but Brave's `--screenshot` run does not exit: with it, take the same
capture (1280 × 640, the scale and background above, 6s to settle) over the DevTools
protocol. The deploy publishes the
social preview as the landing's `og:image`; for the repository card it is uploaded by hand:
repository Settings, General, Social preview.

## Brand assets

The files in `site/brand/` (the wordmark for each page theme, the 32 and 96 px favicons and
the Apple touch icon) come from `.github/assets/logo.html`, which draws the tinted liquid glass
on a canvas. Regenerate them after changing the renderer, the type or the brand gradient:
open the page in a Chromium browser, check the previews and press "Download all", then move
the files into `site/brand/`. Each file is also exposed as a data URL in `window.brandAssets`,
so a DevTools protocol script can save them instead. If the wordmark's pixel size changes,
update the `width`, `height` and the `.brand-mark` height in `site/index.html`. The deploy
copies `site/brand/` to the site root.

## Release checks

`check-docs.mjs` does not look at pixels. Before merging anything that changes how a component
looks or behaves, check by hand:

- Chrome desktop: refraction on (default) and off (`<html data-glass-refract="off">`).
- Safari and Firefox: the blur fallback reads well over a busy backdrop.
- Emulated `prefers-reduced-transparency`, `prefers-contrast: more`, `forced-colors` and
  `prefers-reduced-motion` (Chrome DevTools, Rendering panel).
- The landing at 390px wide: no horizontal scroll.
- `site/test.html` (served, see Local preview): every component's static and animated copy,
  each in the drawer's preview page (`page()` in `site/copy.js`, with only `tokens.css`). The
  summary must read "All copies render without errors"; `?only=<id>` shows one component.
  Open the menus, select, popover, dialogs and toast in both copies: no frame scrolls and
  nothing is cut.
