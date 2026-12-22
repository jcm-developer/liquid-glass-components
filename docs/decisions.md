# Decisions

Why Liquid Glass Components is built the way it is. One entry per structural decision, newest
last. Append an entry when you make or reverse one; never rewrite an old entry, mark it
superseded instead.

Template:

```
## D<n>. <Title> (<YYYY-MM-DD or "historical">)
Status: accepted | superseded by D<m>
Context: what forced the choice.
Decision: what was chosen.
Consequences: what it costs, what it rules out.
```

## D1. Plain CSS and vanilla JavaScript, no build step (historical)
Status: accepted
Context: the components are meant to be copied into any stack (React, Vue, Svelte, plain
HTML) and read by AI agents as reference material.
Decision: one CSS file per component, one dependency-free JavaScript file, no compiler, no
bundler, no package manager.
Consequences: no Sass mixins or shared partials, so each snippet repeats the material block;
that duplication is the price of copy-paste independence. No npm package exists yet.

## D2. Glass only on the chrome layer (historical)
Status: accepted
Context: Apple's guidance reserves Liquid Glass for navigation and controls that float above
content; glass on content hurts legibility and performance.
Decision: components cover bars, controls and overlays only. Glass is never stacked on glass;
controls inside a glass surface use flat fills (`.glass-btn--plain`, `--glass-fill`).
Consequences: no "glass list item" or "glass table" components.

## D3. Real refraction as a progressive enhancement (2026-10-21)
Status: accepted
Context: v1 imitated Liquid Glass with a 20px blur and a `mask-composite` border, which reads
as frosted glass (iOS 7), not as Liquid Glass. The defining trait is refraction at the bezel.
Decision: `liquid-glass.js` builds a per-element SVG displacement map and applies it through
`backdrop-filter: url()`. It runs only in Chromium, on fine pointers, without reduced
transparency, increased contrast or forced colours. Every other case keeps the CSS blur.
Consequences: Safari and Firefox users see the fallback; components must look complete
without the engine. Reverses the v1 rule "never use `backdrop-filter: url()`".

## D4. Low frost, dual specular rims, growing press (2026-10-21)
Status: accepted
Context: Liquid Glass keeps the backdrop legible, catches light on both sides of the bezel
and makes controls swell under the finger.
Decision: frost drops to 2px with refraction (8px without), the `::before` mask border is
replaced by two inset rim shadows, and pressed controls scale up (`--glass-press-scale`)
instead of down.
Consequences: snippets are visually different from v1 even where class names did not change;
the version moved to 2.0.0.

## D5. Glass scheme follows the backdrop, not only the page theme (2026-10-21)
Status: accepted
Context: white text on glass works over photos and dark wallpapers but fails over light
content, independently of the page's own theme.
Decision: the default scheme suits dark or colourful backdrops; `prefers-color-scheme: light`
switches to a light scheme, and any container can pin one with `data-glass-scheme`.
Consequences: derived tokens are recomputed per element through the `:where()` list in
`tokens.css`, which must list every component.

## D6. Keep v1 class names and token aliases (2026-10-21)
Status: accepted
Decision: v2 keeps every v1 class and modifier, reads v1 `--active` classes for selection,
and aliases the old `--glass-border-radius-*` and `--glass-duration-morph` tokens.
Consequences: the aliases block in `tokens.css` stays until a future major version. Two v1
behaviours did change: `.glass-toolbar` is a floating pill and only becomes the fixed navbar
with `.glass-toolbar--fixed`, and the slider's `.glass-slider-fill` element is gone (the
track paints its own fill from `--glass-slider-pct`).

## D7. The landing loads the skill's own files (2026-10-21)
Status: accepted
Context: a landing with its own copy of the styles drifted from the snippets, so "Code"
showed CSS that did not produce the demo.
Decision: `site/index.html` links `skills/liquid-glass/snippets/*` directly and only adds page
layout around the demos.
Consequences: the deploy must publish `skills/` next to the page (D8). A component cannot be
restyled from `site/`; it is fixed in its snippet.

## D8. GitHub Pages through GitHub Actions (2026-10-21)
Status: accepted
Context: the README pointed at a Cloudflare Pages URL that was never deployed.
Decision: `.github/workflows/pages.yml` assembles `site/index.html` and `skills/` into one
artifact, rewrites the snippet paths and publishes it on every push to `main`.
Consequences: Pages must be set to "GitHub Actions" in the repository settings. Steps in
[operations.md](operations.md).

## D9. Mobile glass budget of three surfaces; no refraction on touch by default (2026-10-21)
Status: accepted
Context: v1 allowed one `backdrop-filter` layer on mobile, which no real interface (tab bar,
toolbar and a sheet together) can meet.
Decision: at most three glass surfaces visible at once on mobile, and the engine skips touch
devices unless `<html data-glass-refract="always">`.
Consequences: the universal prompt, `SKILL.md` and the adapters state the same budget.

## D10. Scoped, on-demand documentation (2026-10-21)
Status: accepted
Context: knowledge lived in the README and in code comments, and the skill files had drifted
from the snippets.
Decision: a short root `AGENTS.md` (rules, doc map, maintenance contract), on-demand `docs/`
(code style, domains, landing design, operations, decisions) and `scripts/check-docs.mjs` in
CI.
Consequences: every fact has one home; a change updates its home in the same commit; CI
catches em dashes, broken links, stale inventories and version drift.

## D11. The navigation bar's scroll edge is a tinted fade, not glass (2026-10-21)
Status: accepted
Context: iOS draws a blurred scroll edge under the navigation bar's glass groups. A
`backdrop-filter` layer there would put glass under glass and become a backdrop root that
limits what the groups can refract.
Decision: `glass-nav-bar.css` keeps the bar clear, makes only the button groups glass, and
draws the scroll edge as a `--glass-solid-bg` gradient without `backdrop-filter`.
Consequences: the "no glass on glass" rule holds without an exception; content under the bar
fades instead of blurring.

## D12. Spring physics in the engine, exits in CSS (2026-12-18)
Status: accepted
Context: CSS `linear()` springs cannot react to the pointer: a press cannot follow a drag, and
an indicator cannot stretch with its real speed or be dragged. Exits also reused the entrance
spring, so closing felt slow, and the modal had no exit at all.
Decision: `liquid-glass.js` runs exact damped springs for the press, the indicator and its
lens, as a progressive enhancement that stands down under reduced motion or
`data-glass-liquid="off"`. Exits stay in CSS with `--glass-duration-exit` and
`--glass-easing-exit`; the modal uses `transition-behavior: allow-discrete`.
Consequences: every component still moves without the script; with it, motion follows the
pointer. The engine writes motion styles inline only while a spring runs.

## D13. Liquid Glass UI motion is ported, not imported (2026-12-18)
Status: accepted
Context: Liquid Glass UI (MIT) has motion worth matching, but it is React, Tailwind, a beta
headless library and a WebGL2 engine that redraws the page into a canvas.
Decision: its behaviour is ported to `liquid-glass.js` with its own constants and formulas
(springs, the stretching popup's distance field), drawing with CSS and SVG over the real page.
Each port names the original and keeps its MIT notice in the code.
Consequences: no dependency, no WebGL, the accessibility fallbacks stay; what only a per-pixel
shader can do (shading inside the glass) is approximated.

## D14. Keyboard focus is an accent halo (2026-12-18)
Status: accepted
Context: the black outline plus white ring read as a stray border on glass, and on a field it
also showed on click, since a text input matches `:focus-visible` when clicked.
Decision: `--glass-focus-ring` is a soft accent halo, drawn only on `:focus-visible`; outlines
stay transparent so forced colours can paint them; increased contrast restores the white and
black ring. Text fields show focus by widening or brightening, with no ring.
Consequences: focus still shows on every backdrop through the halo's solid inner line; users
who ask for more contrast get the hard ring back.

## D15. `glass-popover` is a panel; menus move to `glass-menu` (2026-12-18)
Status: accepted
Context: the old `.glass-popover` was a menu that faded in. Liquid Glass UI separates a menu
whose button grows into it, a dropdown that stretches out on a neck, and a popover that
unfolds into a panel of text and actions.
Decision: `glass-popover` is now the unfolding panel (breaking: `data-state`, `__item`,
`__group` and `.glass-popover-anchor` are gone); menus use `glass-menu` or `glass-dropdown`.
All three share `createPopup` in the engine and fade in plain CSS without it.
Consequences: projects on the old popover markup must move to `glass-menu`; one motion engine
serves four components.

## D16. Sweep is drawn without WebGL (2026-12-18)
Status: accepted
Context: Liquid Glass UI's Sweep draws Distortion Waves with a WebGL2 shader that reads a
picture of the page, which it rasterises itself, to bend and blur it along the front.
Decision: the wave's timeline is ported as is; its colour, edges, edge line and particles are
painted in a 2D canvas, the old page is cut by a soft CSS mask, and the blur is one masked
backdrop blur on a view transition layer. The bend of the lens is left out.
Consequences: no WebGL and no page rasteriser; the look matches the original except the bend;
the colour is worked out on a coarse grid (`SWEEP_PIXELS`) to hold the frame rate.

## D17. Toasts are built by the engine (2026-12-18)
Status: accepted
Context: the old `.glass-toast` was one element the page showed and hid with `data-state`.
Liquid Glass UI's toasts pile up, open into a list under a header, swipe away and update in
place, which needs a queue, timers and measures no markup can hold.
Decision: `glass-toast.css` styles a toaster that `liquid-glass.js` builds; pages call
`LiquidGlass.toast()` (breaking: `data-state`, `--top`, `__message` and the hand-written
markup are gone). The gather of the page towards a toast, drawn in WebGL, is left out.
Consequences: toasts need the engine; one call replaces each page's own show and hide code.

## D18. The search field looks in layers (2026-12-18)
Status: accepted
Context: the old `.glass-search` was a pill that widened on focus. Liquid Glass UI's search
looks in several layers at once, buds them off as droplets and grows into its results.
Decision: `glass-search.css` now styles a 48px field in a `__field` and `__row` (breaking: the
icon and input move inside them, `__kbd` and the focus widening are gone);
`LiquidGlass.search()` adds the results, the droplets and the motion. Without it the field is a
plain frosted input.
Consequences: projects on the old markup wrap it in `__field` and `__row`; a search with
results needs the engine.

## D19. One catalogue entry per component (2026-12-18)
Status: accepted
Context: several components shared one file and one card (Button and Icon Button, Modal and
Sheet, Toolbar and the website header), there was no plain text field, and the inventories
were kept by hand in four places.
Decision: `catalog.json` lists every component a user can pick, with its section, CSS files,
engine behaviour and whether it has static and animated versions. Files stay shared where the
rules are shared; each component gets its own card, README row and catalogue entry. A plain
Input (`glass-input.css`) joins, separate from Search. `check-docs.mjs` validates the
catalogue against the files, the landing and the README.
Consequences: the count of components is the length of the catalogue (24); the landing and
the copy feature can read one list instead of their own.

## D20. The engine is split into modules, joined into one file (2026-12-18)
Status: accepted
Context: `liquid-glass.js` grew to 5,000 lines and 220 KB with the popups, sweep, toasts and
search, so a page with one toggle loaded all of it and the copy feature could not hand out one
behaviour's code.
Decision: the source is `snippets/js/`: `core.js` (engine, springs, press, registry) and one
module per behaviour, each a classic script that registers with the core through
`LiquidGlass._core`. `liquid-glass.js` stays, as those files joined in load order with nothing
transformed; `scripts/check-engine.mjs` fails CI when it differs and `--write` rewrites it. No
build step for users (D1 holds); the maintainer check is plain Node.
Consequences: engine edits go in the module, then `--write`; users load one file or only the
modules they need. `_core` is internal and may change in any release.

## D21. The reveal is a button; the button group stays still (2026-12-18)
Status: accepted
Context: of the ported Button Group, the part worth keeping was the icon that opens into its
word, and it only worked inside a group. The group's swell under the pointer made a row of
actions feel like one wobbling object, which is not what most toolbars want.
Decision: `.glass-btn--reveal` in `glass-button.css` is the reveal on its own: the word is in
the markup (it is the accessible name), a CSS transition opens it without the engine and
`js/reveal.js` opens it on a spring with a touch hold. `glass-btn-group` stays as a static
grouping of flat items: the engine no longer swells or grows its body (`--glass-hover-scale`
and the hover path of `bindPress` are gone); its keys and `[data-reveal]` items stay.
Consequences: 25 components. Projects that relied on the group's swell lose it; a lone icon
with a word uses the Reveal Button instead of a one-item group.

## D22. Copies are built from usage files (2026-12-18)
Status: accepted
Context: the gallery's "Code" button showed one CSS file: no markup, no script, and no way to
take a component without its motion.
Decision: each component has paste-ready markup in `usage/` (and short scripts where state needs
them), listed in `catalog.json` with the engine modules it uses. `site/copy.js` builds a static
copy (no engine; motion-free script only where needed) and an animated copy (plus the core and
its modules) for the drawer and for `site/test.html`. Static versions keep each component's own
markup with a few lines of script rather than switching to native elements, so the two copies
share their HTML and CSS.
Consequences: a new component needs its usage file; `check-docs.mjs` enforces it. The landing's
demos stay as they are; the copies come from `usage/`.

## D23. Variants are not catalogue entries; 3.0 removes the duplicates (2026-12-21)

Context: several of the 25 entries overlapped. Button Group was a solid pill that did the
job of Toolbar; Dropdown Menu was Menu with another opening; Site Header was the fixed Toolbar
listed twice; Card was Surface with padding. A visitor could not tell them apart, and each
duplicate carried its own CSS file, tokens entry and docs rows.

Decision: one entry per thing a user picks, and a variant lives inside its entry.
- `glass-btn-group` and `js/button-group.js` are removed; related actions use `glass-toolbar`.
  This reverses the part of D21 that kept the group as a static grouping.
- `glass-dropdown` becomes `glass-menu glass-menu--stretch`; `initMenu` picks the opening from
  the class. This reverses the part of D15 that gave it its own block.
- Site Header stays `glass-toolbar--fixed`, as a variant of Toolbar, not an entry of its own
  (the issue proposed moving it under Navigation Bar; its markup is the toolbar's, so it stays).
- `glass-card` becomes `glass-surface glass-surface--panel`, with `glass-surface__title`,
  `glass-surface__body` and `glass-surface--elevated`.
- Reveal Button keeps its entry: its motion is its own.
- The old class names are removed without aliases, so the library is 3.0.0.
- Sweep stays in `liquid-glass.js`, `hidden` in the catalogue.

Consequences: 21 entries shown (22 with Sweep). Pages written for 2.x must rename the four
class families above. Aliases were rejected: they would keep the duplicate CSS and have the
engine answer to two names.

## D24. One family: shared control, accent and icon tokens (2026-12-21)

Context: side by side the components did not read as one set. Input was a 44px rounded
rectangle while Search, Select and the triggers were 48px pills; the toggle was green while
everything else selected in blue, and the slider fill was white; icons were 18, 20, 22 or
24px with two stroke widths (issue #9).

Decision:
- `--glass-control-height` (48px), `--glass-control-radius` (a pill) and
  `--glass-control-padding` (20px) size buttons, icon buttons, Input, Search, Select and the
  Menu and Popover triggers. The Search engine reads the height from the page.
- One accent, `#0071e3`, in both schemes. Apple's `#0a84ff` gives white text 3.6:1; this
  one gives 4.7:1 (AA) and still reaches 3.6:1 as a focus ring on dark glass. The toggle
  (`--glass-switch-on`), the slider and progress fill (`--glass-track-fill`) and the light
  scheme's selected text all take it; the prominent tint rises to 0.7 so its text holds.
- `--glass-icon-size` (20px), `--glass-icon-size-lg` (24px: tab bars, dock, FAB) and
  `--glass-icon-stroke` (1.8).
- Flat controls sit inside a glass panel; controls with glass of their own stand alone.

Consequences: buttons and icon buttons grow from 44px to 48px, so pages built on 3.0 get a
little taller rows. The iOS green switch is one override away (`--glass-switch-on: #30d158`).

## D25. One stylesheet bundle, checked like the engine (2026-12-21)

Context: the landing loaded 31 stylesheets, one per snippet, and a page using many components
had to list each one (issue #10).

Decision: `liquid-glass.css` is a banner followed by `tokens.css`, `glass-surface.css`,
`glass-button.css` and every other `glass-*.css` in name order, each file as it is.
`scripts/check-engine.mjs` writes it with `--write` and fails CI when it differs, as for
`liquid-glass.js` (D20's pattern). The separate files stay the source and stay copyable; the
landing loads the bundle. No build step for users (D1 holds).

Consequences: one request for all the CSS (212 KB, about 39 KB gzipped). Editing a stylesheet
now needs `--write` before the checks pass. Snippets must not depend on the order between
component files beyond the three that go first.

## D26. A signature motion per component, opt-in where it changes layout (2026-12-21)

Context: half of the catalogue shared the sliding indicator or had no motion of its own, so
components could not be told apart by how they move (issue #11).

Decision: every component that shared a motion or had none gets one of its own, written in
its own module:

- The input shakes like gel on `aria-invalid="true"` and its error condenses out of it; the
  password eye opens like a drop (`input.js`).
- The tab bar's lens magnifies the tab under it and the sidebar's indicator trails like gel,
  while the segmented control keeps the plain slide and stretch (`indicator.js`).
- The modal grows out of the button that opened it, and the sheet drags between detents with
  a bulging top edge (`modal.js`).
- The toolbar buds contextual tools off its pill on a neck (`toolbar.js`).

The engine finds a modal's opener on its own (the element that names it, else the last press)
rather than asking for an API call, so `showModal()` stays the way to open it. Motion that
changes layout or needs a scroll container is opt-in through a modifier: `--minimize` (tab
bar), `--rail` (sidebar), `--condense` (header), `--detents` (sheet). The condensing header
draws its two drops with its own pseudo-elements and drops its own glass while split, because a
drop inside the header would be glass on glass and would not see the page. Surface keeps no
motion: it is the base material. The menu's `--stretch` variant keeps the select's motion on
purpose.

Consequences: four more modules in `liquid-glass.js`. `scrollParent` moves into core, since the
navigation bar, the tab bar and the header all follow a scroll container. `init(root)` now
includes the root itself, so a `<dialog>` initialised on its own gets its behaviour.

## D27. A wordmark in liquid glass, shipped as images (2026-12-22)

Status: accepted

Context: the logo was a frosted pane over an orb beside the name. At 28px it read as a blur,
the frosting showed the very blur the project argues against, and the favicon, a `data:` SVG
that search engines cannot use, did not match it.

Decision: the brand is the name alone, "Liquid Glass" drawn as tinted liquid glass (the brand
gradient seen through letters with a curved bezel, a fine rim and a shadow), and a single
glass "G" for the favicons and the Apple touch icon. `.github/assets/logo.html` renders them
on a canvas into `site/brand/` as PNGs: one wordmark per page theme, on a transparent
background, since the nav they sit in is glass over moving content.

Consequences: the wordmark is an image, not live text or engine glass. Real refraction through
glyphs only works in Chromium and needs something behind it, and a still image looks the same
everywhere. Changing the type, size or gradient means regenerating the files
(`docs/operations.md`, "Brand assets"), then the README banner and the social preview, which
show the same wordmark.

## D28. Custom glass roots join the derived tokens with `data-glass` (2026-12-22)

Status: accepted

Context: `--glass-bg`, `--glass-shadow-rim` and the other derived tokens are computed on each
glass element through the `:where()` list in `tokens.css`, so a primitive overridden on one
element changes that element only (D5). The recipe in `SKILL.md` tells agents to build custom
components from those tokens, but a custom root is not in the list, so it got no tint and no
rim.

Decision: the list also matches `[data-glass]`. A custom root carries `data-glass`, or the
`glass-surface` class when it wants that file's radius and variants too. Declaring the tokens
on `:root` instead was rejected: they would resolve once there, and a local `--glass-tint` or
a `data-glass-scheme` container would stop reaching them.

Consequences: `SKILL.md`, the adapters and the `tokens.css` comment say that the derived tokens
exist only on glass elements. `data-glass` adds no style of its own; the root still writes the
material block.

## D29. Composite components are layouts on an existing glass (2026-12-22)

Status: accepted

Context: the settings list, composer, command palette, date picker and live activity are each a
panel with flat parts. Written like the first components, each would repeat the material block,
its fallbacks and its place in the derived-token and in-glass lists.

Decision: their root carries an existing glass class beside its own (`glass-surface` for the list,
the composer and the activity, `glass-modal` for the palette, `glass-popover` for the date
picker), and their stylesheet holds only layout, flat parts and the fallbacks of those parts.

Consequences: they need that component's stylesheet too, which `catalog.json` and their header
say, and a control placed inside them turns flat with no new rule. Their file can load before
the one it builds on, so an override of the same property needs a selector that wins by
specificity (`.glass-surface.glass-list`), not by order.

## D30. The catalogue separates components from compositions (2026-12-22)

Status: accepted

Context: the gallery grouped its 36 entries by subject, so a checkbox and a composer sat side by
side as equals, and some basics of any page (tabs, pagination, an accordion, a plain search bar)
were missing or hidden inside another card.

Decision: every catalogue section belongs to a group. `components` holds single pieces with one
job; `compositions` holds what joins several pieces or fills a whole part of a page, and each
says what it is made of (`parts`). Two rules place an entry: what it is decides, not how it
moves (Reveal Button and the FAB are buttons), and every family has its plain version, with the
richer ones beside it as entries of their own. So Password, Textarea and Search Bar have their
cards though they share a stylesheet with Input, which narrows D23: a variant is an entry when
a visitor would look for it by name. Surface is shown as Card for the same reason.

Rejected: a table and a plain link (they are content, and glass is for the chrome, D2), a
divider and a rating (nothing the material adds).

Consequences: the existing class names, files and engine API stay as they were; the catalogue's
section ids changed. The counts are given per group.

## D31. Submit, Hold, Code Field and Range Slider join; compositions step back (2026-12-22)

Status: accepted

Context: with the basic pieces apart (D30), four that real pages need were missing, each with a
state a plain control cannot show: work in progress, a press that cannot be undone, a one-time
code and a pair of limits. The compositions were not at the level of the basic pieces.

Decision: `glass-submit`, `glass-hold`, `glass-code` and `glass-range` are entries with files of
their own, since each has its own script. All keep native controls underneath (a button, one
input, two range inputs). Every composition is `hidden`: it ships and is documented, but the
landing and the counts leave it out until it is redone.

Rejected: a busy variant of Button (its states need markup and a wrapper), one input per digit
(it breaks pasting and the code a phone offers), a split button and a tag field (too close to
Menu and Chip for now).

Consequences: `check-docs.mjs` lets a group with nothing to show go unmentioned.

## D32. The Dock leaves; Sweep stays hidden (2026-12-22)

Status: accepted

Context: both were hidden from the landing yet shipped in the bundles.

Decision: `glass-dock`, its script and its example are removed. A dock is a launcher of desktop
apps, and a website has nothing to launch from it. Sweep keeps its place in the library, still
`hidden`, for its animation.

Consequences: a breaking change, with no alias: `.glass-dock` and its classes are gone, so the
next version is a major one.
