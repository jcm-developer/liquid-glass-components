# Landing page

> Page recipe. Component styles live in the snippets ([../domains/components.md](../domains/components.md));
> this file only holds what is specific to the page.

`site/index.html` is the public page: one static file, no build step. It loads
`liquid-glass.css` (every snippet joined, one request) and `liquid-glass.js` from
`../skills/liquid-glass/snippets/`, so each demo is the shipped component, not a copy ([../decisions.md](../decisions.md), D7). The page adds layout, stages
and copy around them; it never restyles a component.

## Look

Dark by default (`#08080a`) with a light theme behind the theme button, persisted in
`localStorage` (`lg-theme`) and applied before first paint, together with the matching
`meta theme-color` so the mobile browser bar follows the theme. Type is Geist and Geist Mono; the
snippets inherit it through `--glass-font-sans`. Both are latin variable files in `site/fonts/`
(SIL OFL, licence beside them), declared in the page `<style>`, so the page asks no other
origin for a font. Geist is preloaded and both swap in: with `optional`, Mono was drawn on some
visits and not on others, even from the cache. Every numbered section opens with the same
header (`.sec-head`): a mono kicker (`01 · What's inside`) and a large tight headline on the
left, one short muted paragraph on the right. Sections are spaced by one value, the `.section`
top padding `clamp(96px, 12vw, 160px)`; below 640px `.wrap` sets only the inline padding so it
does not reset it.

Muted text uses `--dim`, chosen per theme to keep 4.5:1 on every page background (`--bg`,
`--bg-2`, `--card`).

`color-scheme` follows the theme, so native controls and scrollbars match it. Scrollbars are
thin and use `--scroll-thumb` through the standard `scrollbar-width` and `scrollbar-color`
(no `::-webkit-scrollbar` rules, which Chromium ignores once `scrollbar-color` is set). While
a `<dialog>` is open the page stops scrolling, so only the dialog shows a scrollbar; the code
drawer wraps long lines instead of scrolling sideways.

Page buttons come in two shapes: labelled pills (`.btn`, `.code-btn`) and icon-only actions
(`.icon-btn`), which are bare icons: under the pointer the icon lights up and grows, like the
components' own, and never gets a round fill. An icon action sits
at the edge of a pill group, never between two pills.

The main action of a view is one solid neutral pill, "Browse components" in both the hero and
the closing call: `.btn-primary` follows the page theme, `.btn-white` is the same pill on a
wallpaper, which is always dark. Whatever sits beside it is quieter (the command pill, a glass
button). The page has one blue, the components' own `--glass-accent`, which also draws the
page's focus outline; it keeps 3:1 or more on both page backgrounds.

Glass appears only where it has something to refract: on **stages**, rounded frames that hold
a wallpaper. Page cards, the nav at rest and the terminal are flat.

## Sections

1. **Nav.** Transparent at the top; past 40px of scroll it contracts into a centred pill with a
   blur (`.nav.scrolled`). Below 900px the links move into a menu: a native popover
   (`#nav-menu`, opened by `popovertarget`), so Escape and outside clicks close it for free.
   - The brand is the wordmark alone, "Liquid Glass" in tinted liquid glass, with no symbol
     beside it. It is two images in `site/brand/` (`wordmark-dark.png`, `wordmark-light.png`)
     and `data-theme` shows the one for the page theme; the footer uses the same pair. CSS
     deepens the light one (`.brand-mark--light`), whose pastel tint is too pale for a light bar. The
     favicons and the Apple touch icon are a single glass "G" from the same renderer.
2. **Hero.** Headline with a word-by-word blur-in, the install command in a copy pill, and the
   hero stage: an animated wallpaper (drifting blobs plus a feed of ten tiles and one
   heading) under real components. The draggable lens (pointer and arrow keys), the
   wallpaper segmented control, the refraction switch and strength slider, and the tab bar
   are all live. The switch sits at the top right, in the first screen; it and the strength panel
   take a dark tint, since their small words lie over bright tiles.
   - The heading is placed on the feed's second row, left (`.f-word` `grid-area`), and the
     first row opens with the tallest tile, so at every width it rests where no glass does.
   - At rest, no tile's white bars sit under the strength panel or the tab bar: the
     refraction would smear them across the labels. `TILE_HEIGHTS` keeps the tiles under
     them tall enough that their bars fall below the stage; after changing it, check the
     resting stage at desktop, tablet and phone widths.
   - The halo under the stage (`.stage-glow::before`) is the wallpaper's `--w2` mixed at
     `--glow-mix`: the wrapper carries the same `data-wall` as the stage, so choosing Sunset
     or Ocean recolours it.
   - The feed holds still until the first pointer, key or input on the stage (`.is-live`),
     then scrolls slowly (120s a loop). The "New" pill points at the latest addition.
3. **Stats strip.** Facts a visitor checks: components, agents, dependencies, the gzipped weight
   of the engine core (what every page loads; the whole bundle is not what a page needs) and the
   licence. `check-docs.mjs` holds the weight to the README. GitHub stars show only on the nav button, from
   ten up, and the count is kept in `localStorage` (`lg-stars`) for an hour.
4. **What's inside.** Four flat cards: the comparison and the agent example across the full
   width, then spring physics and accessibility side by side (stacked from 1000px down).
   - The comparison (`#compare`) shows the same toolbar twice over diagonal stripes, blur on
     the left and refraction on the right, split by a divider the visitor drags (a range input,
     `#compare-range`, that sets `--split`; the refraction half is clipped with `clip-path`).
     Diagonal stripes cross every edge of the bezel, so the bend reads all round. The scene is
     `inert` and hidden from assistive technology; only the range is focusable.
   - Beside it, a row per browser family says where refraction runs and where the blur
     fallback does. When the engine is off (`html:not(.glass-refraction)`) a note says the
     visitor is seeing the fallback on both sides.
   - The agent example (`.ask`) pairs a request in plain words with the steps the skill leads to
     and the component that comes back, live. It is an illustration, not a recording: the steps
     (`ASKS`) name the files `catalog.json` lists, so keep them true.
   - The accessibility card (`#a11y-demo`) puts a real panel under one system setting at a time. A
     page cannot turn a media feature on, so `fallbackRules` lifts the shipped rules out of their
     `@media` blocks in `liquid-glass.css` and nests them under the demo. Never write a copy of a
     fallback for it.
5. **Components** (`#components`). The basic pieces, one mini wallpaper per card, in one
   section per catalogue section and in catalogue order: Buttons, Fields, Choices, Navigation,
   Menus and overlays, Feedback and Content. The compositions
   ([components.md](../domains/components.md#the-catalogue)) are all `hidden` for now, so their
   numbered section, its nav links and its count are gone too; a catalogue section with nothing
   to show has none here. When they come back they go in a `#compositions` section of their own
   after this one, on the aurora wallpaper, each card with a line saying what it is made of
   (`.g-parts`, the catalogue's `parts`), and the engine starts them as it does `#components`.
   Each section opens with a ruled heading (`.g-head`): the name, a count and
   one line on what its components have in common.
   - The index (`.g-index`) sits above the first section: a pill per family with its count, and
     a button that opens the page palette over every component, the only way to it on a phone.
     It scrolls away with the page: a second sticky bar under the nav crowded it.
     `check-docs.mjs` holds its names, order and counts to the catalogue.

   "Code" opens a drawer with the component's animated and
   static copies (animated first, and shown by default), each as HTML, CSS and JS, and "Copy all"
   ([components.md](../domains/components.md#usage-files-and-the-two-copies)). A component with
   one version (Live Search, Date Picker, Toast, Checkbox, Spinner, Skeleton, Avatar) shows no version switch, and the note under
   the bar says why. Above the code,
   a sandboxed iframe (`#drawer-preview`, `showPreview`) renders the copy shown, so the visitor
   sees what the snippet gives before pasting it. The page it renders is `page()` in
   `site/copy.js`, shared with `site/test.html`: the copy in a plain page's flow (blocks stack,
   inline controls share a row), links that do not navigate, and a script (`previewScript`)
   that posts the height the copy covers once open. Closed panels keep their room in the
   layout, so the frame grows to hold a select's list or a tooltip before it opens (from 240px
   up to 60% of the window) and never shrinks while the copy is shown.
   Grid rules:
   - 3 columns from 1024px, 2 down to 641px, 1 below; every stage is 260px tall. In one column a
     stage with `g-stage--short` is 176px: give it to a component that stays small, never to one
     that opens or grows.
   - Every card is one cell, with no span class and no dense flow, so the DOM order is the
     visual order. When a section's count leaves the last row short, the CSS widens cards to
     close it (the last one when two are left over; the first and last of the final four when
     one is). Any count works; `check-docs.mjs` fails on a span class, a dense flow, or a
     section whose cards or count differ from `catalog.json`.
   - Which card the rule widens is chosen through the catalogue order, not a class: each
     section is ordered so the widened slots hold demos that use the width (Textarea and File
     Upload in Fields, the two sliders in Choices, Modal and Sheet in Menus and overlays; the
     other sections fill their rows). A section of
     exactly four is two by two from 1024px, and one of two is halves
     (`.gallery:has(> .g-card:is(:nth-child(2), :nth-child(4)):last-child)`), since the rule
     would widen cards with little to fill them. After adding a component, check
     which cards end up wide and reorder the section if they look empty.
   - Nothing crosses a stage's edge, at rest or open, at any width: the stage clips, so a panel
     that does not fit reads as cut. The stage's one grid column is `minmax(0, 1fr)`, so a
     component's `max-width: 100%` holds. Check it at 1440, 1024, 820 and 390 after changing a
     card.
   - A basic component stands alone and centred on its stage: no label above it, no hint under
     it, no sample row around it, since the card's title already names it (an `aria-label` names
     it for assistive technology). What stays is what the component is made of or cannot work
     without: a checkbox's text, a tooltip's button, a context menu's photo.
   - What opens stays centred too. Its wrapper, `.recentre`, moves with the "Demos that open"
     script: a select, a menu or a FAB rides on a spring until button and panel are centred as
     one, and Live Search is followed frame by frame. A popover needs no wrapper, since
     it grows from the middle of its own button. The sheet alone sits on the bottom edge.
   - The colour tells the visitor where they are. In Components, one wallpaper per family:
     Buttons sunset, Fields ocean, Choices rose, Navigation amber, Menus and overlays
     dusk, Feedback moss, Content mono. Every composition sits on aurora, which no component uses. The light falls from another side
     on each card of a row (`--l1` to `--l4`), so a family does not read as one image repeated. No card departs from its section's
     wallpaper, and no watermark word sits behind the components.
   - A card's title and line are its catalogue `name` and `summary`, one line in one voice on
     what the motion or behaviour does; `check-docs.mjs` holds them, and `parts`, equal. Keep the
     line under 38 characters, so it takes one row on a phone too.
6. **Install.** Before the playground, since it is what most visitors came for. Steps on the left, a terminal with one tab per agent (plus "Any agent" for the
   universal prompt) on the right.
7. **Playground.** Sliders write `--glass-*` tokens on the preview elements (`.pg-glass`) and
   call `LiquidGlass.refresh`; "Copy tokens" exports a `:root` block. The preview is its own
   calm scene, not the hero's feed: a toolbar, a card with a toggle list and two buttons over
   the chosen wallpaper and a still grid of light lines (`.pg-lines`), where the bend at
   each bezel is easy to read. No text sits under the glass.
8. **CTA and footer**, with the full trademark notice.

## Demo rules

- Every stage sets `data-glass-scheme="dark"`: the wallpapers are dark and saturated, so the
  dark scheme is right regardless of the page theme. The one light wallpaper, `paper`, is
  only offered in the playground, whose stage then switches to `light`. Page-level glass
  (toast, sheet) follows the page theme through `data-glass-scheme` on `<html>`.
- Demo markup is the usage markup from the snippet's docblock. Demo links (sidebar, tab bar,
  toolbar brand) carry `data-demo-link` so they do not jump the page.
- Demos keep the page outline whole: a title inside a gallery card (a nav bar's large title,
  a popover or inline dialog title) is a `<p>` with the snippet's class, since the card's own
  `h4` follows it and the snippets style by class. Real dialogs opened from the page keep
  their `h2`. The page starts with a "Skip to content" link to `<main id="main">`. Shortcuts in demos are written for macOS
  (`⌘K`); on other platforms a script rewrites them to `Ctrl` (`isApplePlatform`).
- The "Code" drawer builds its copies with `site/copy.js` from `catalog.json` and `usage/`; it
  loads the deployed files first and falls back to GitHub raw when the page runs from
  `file://`. The card's `data-component` says which component it opens.
- No glass inside glass: the gallery cards are flat; only the component sits on the
  wallpaper.
- The Live Search card lists three results at most (`limit: 3`), so the open field stays inside
  its stage.
- Demos that run on their own pause while the page is hidden: the Progress card's upload
  steps, the Badge card's count (a press on the button clears it) and the Page Control card,
  which also waits while the pointer or focus is on it.
- Overlays show their open state at rest, so a visitor sees the panel before pressing
  anything. Modal, Sheet and Alert put the panel itself on the stage with
  `glass-modal--inline` (a plain `<div>`, never a second dialog); its button opens the real
  dialog. The Context Menu card is the exception: it starts closed, with its "Right click or
  hold" hint, because a context menu hanging open over a photo nobody pressed reads as a bug.
  The engine opens it where the visitor presses.
- The Alert card opens the page's alert and action sheet dialogs; its press-outside wobble
  is wired in the page script, like the Modal and Sheet cards.
- The Toast card's button sends the page's own toasts, the same toaster that confirms a copy;
  it stands at the bottom centre so it never covers the fixed header.
- Sweep and every composition have no card for now: they are `hidden` in `catalog.json`
  ([components.md](../domains/components.md#the-catalogue)). Their cards and demo scripts are in
  the git history of `site/index.html`.
- `⌘K` anywhere on the page, or the index's button, opens its own palette (`#page-palette`), which jumps to a
  component; the page script builds its rows from the gallery's cards before the engine starts.
- A card shows its component's variants together: Menu holds the stretch menu and the icon
  menu.
- The Tooltip card's tips are text only and name their buttons (`aria-labelledby`).
- The Submit Button card's work is a timer that goes well twice and fails the third time; the
  Code Field card refuses the first full code and accepts the next. Both answers show that way.
- The Banner card brings its banner back a moment after it is dismissed.
- Enter in the Input card's email field checks it
  (page script): a wrong address sets `aria-invalid`, so the field shakes on every try. The
  error text is for screen readers only.
- The Date Picker card sets `--glass-date-day: 27px`, so its open month fits the stage; a copy
  keeps the 40px default.
- The Sidebar card shows the rail. Its neighbour (`.side-content`) is set below it, since
  `.wall-mini > *` would otherwise put both on one layer and paint the text over the open rail.
- The page's sheet (`#sheet`) is a `glass-modal--detents` with a long list of actions, so it
  rests at the medium detent and can be dragged up, pulled past the top and dragged down.

## Motion and performance

- The engine starts by hand (`data-glass-auto="off"` on `<html>`): the page calls
  `LiquidGlass.init` on everything outside the gallery at load, and on each gallery section
  when it comes within 600px of the viewport, so the first paint does not wait for every demo.
  A page script that needs a gallery demo initialised must run after its section's `init`.
- Decorative animation pauses while off screen: the `offscreen` `IntersectionObserver` toggles
  `.paused` on the hero, its heading (the shine), the playground, the closing call and every
  `.g-stage`. A new animated area joins that observer.
- A demo that changes on its own (the spring segmented control, Progress, Page Control,
  Badge) runs its timer through `whileShown`: only on screen, only in a visible tab, and never
  under `prefers-reduced-motion`. No demo uses a bare `setInterval`.
- Scroll reveals use `animation-timeline: view()` inside `@supports`, so content is visible
  without it.
- The theme button opens the new theme as a circle from itself, with a view transition
  (`.theme-turn`, `switchTheme`). Transitions are held off while it runs, or the new colours
  would still be fading inside the circle. Without `startViewTransition`, or under
  `prefers-reduced-motion`, the theme changes at once.
- `prefers-reduced-motion` stops every animation and transition on the page.
- On touch devices the engine skips refraction, so the hero shows the blur fallback
  ([../decisions.md](../decisions.md), D9).

## Responsive

- Below 1000px: single-column hero, two-column gallery, the hero control panel hides.
- Below 900px: the nav links and "Get started" move into the menu popover, and GitHub loses
  its label and becomes an icon action like the theme and menu buttons.
- Below 640px: 16px gutters, stacked CTAs, one-column gallery, smaller lens; the hero's corner
  buttons hide. The page never scrolls horizontally (`overflow-x: clip` on `body` as a guard).
  The install block's agent tabs and commands scroll sideways behind a fade on their right
  edge. The code drawer gives its title a row of its own and puts the actions on the next one,
  in DOM order, with GitHub as an icon (`.drawer-gh-label` keeps its name for screen readers).
