---
name: liquid-glass
description: >-
  Generate web UI components with Apple's Liquid Glass aesthetic: real refraction,
  specular rims and spring motion, in plain CSS with an optional vanilla JS engine.
  Use this skill when creating or restyling navigation bars, tab bars, toolbars,
  sidebars, docks, modals, popovers, toasts, floating buttons, switches, sliders or
  any chrome/control layer element with a translucent glass appearance, including
  requests for glassmorphism, frosted glass or an iOS 26 / macOS Tahoe style. Do NOT use
  for content-layer elements like article cards, table cells or feeds. Always
  enforce WCAG AA contrast and the reduced transparency, increased contrast, reduced
  motion and forced colors fallbacks.
license: MIT
metadata:
  version: "3.1.0"
  author: "jcm-developer"
  repo: "https://github.com/jcm-developer/liquid-glass-components"
---

# Liquid Glass: web design skill

Build accessible web components with Apple's Liquid Glass material using CSS, SVG and vanilla
JavaScript only.

## Quick start

1. Copy `snippets/tokens.css` and load it first.
2. Copy the component snippets you need (`snippets/glass-*.css`). Each docblock shows example
   markup: keep its class names, ARIA attributes and `data-*` hooks, and write everything
   else for the project (see [Snippets are references](#snippets-are-references)).
3. Optional but recommended: copy `snippets/liquid-glass.js` and load it with `defer`. It adds
   real refraction to elements with `data-refract`, spring physics (liquid presses, sliding
   and draggable selection indicators), switch toggling, slider fill and dock magnification.
   Static or animated: when the user wants "just the look", or no JavaScript, leave the engine
   out. Every component still looks right, but many need a few motion-free lines to open or
   keep their state (a menu, a select, a toggle, the dialogs), and Search, Date Picker, Toast and Sweep need
   the engine. [What each component needs](#what-each-component-needs) names the script; take
   it from the component's `usage` in `catalog.json`, never by guessing (Menu and Popover share
   `usage/popup.static.js`, the dialogs use `usage/dialog.js`). When they want motion, load the
   engine (the whole file, or `js/core.js` and the modules `catalog.json` lists under `js`).
4. For a glass element no snippet covers, build it from `.glass-surface`
   (`snippets/glass-surface.css`) with the recipe in [Building a component](#building-a-component).

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="glass-button.css">
<script src="liquid-glass.js" defer></script>

<button class="glass-btn" type="button" data-refract>Continue</button>
```

## Core principles

1. **Layer separation.** Glass belongs ONLY to the navigation/chrome layer: tab bars,
   toolbars, sidebars, docks, popovers, sheets, modals, toasts, floating buttons. NEVER on
   content (articles, feeds, table cells, list items).
2. **No glass on glass.** Never stack glass elements. Controls inside a glass surface use flat
   fills: `.glass-btn--plain`, `var(--glass-fill)`.
3. **Glass needs something behind it.** It reads over photos, video, maps, wallpapers and
   scrolling content. Over a flat colour it is just a tinted box.
4. **Concentric radii.** Inner radius = outer radius minus the padding between them.
5. **Accessibility first.** Every component includes fallbacks for reduced transparency,
   increased contrast, reduced motion and forced colours.
6. **Mobile budget.** At most 3 glass surfaces visible at once on mobile.
7. **One family.** Flat controls (toggle, checkbox, radio, progress, spinner) sit inside a
   glass panel; controls with glass of their own (buttons, segmented, stepper, chips, search)
   stand on the content alone. Size and colour come from the shared tokens: one
   `--glass-control-height`, one `--glass-accent`, one `--glass-icon-size`. Never a second
   accent or a one-off size.

## The material

Liquid Glass is not frosted glass. It has three layers:

| Layer | What it does | Tokens |
|---|---|---|
| Refraction | Bends the backdrop at the bezel like the rim of a lens, with a slight chromatic fringe | `--glass-refraction`, `--glass-bezel`, `--glass-chroma` |
| Frost | A light blur: 2px with refraction, 8px without | `--glass-blur`, `--glass-blur-fallback` |
| Light | A faint tint, two specular rims (top-left strong, bottom-right soft) and a pointer sheen | `--glass-tint`, `--glass-rim` |

Refraction is a progressive enhancement: `liquid-glass.js` renders it through
`backdrop-filter: url()` in Chromium on desktop. Safari, Firefox, touch devices and users with
reduced transparency, increased contrast or forced colours get the CSS blur. Every component
must look complete without it.

## Design tokens

`snippets/tokens.css` holds everything. Key tokens:

| Token | Default | Purpose |
|---|---|---|
| `--glass-tint` | `0.08` | Surface fill opacity |
| `--glass-rim` | `0.6` | Specular rim intensity, 0 to 1 |
| `--glass-blur` | `2px` | Frost while refraction is active |
| `--glass-blur-fallback` | `8px` | Frost without refraction |
| `--glass-saturation` | `180%` | Backdrop saturation boost |
| `--glass-refraction` | `48` | Displacement strength in px |
| `--glass-bezel` | `22px` | Width of the curved lens edge |
| `--glass-chroma` | `0.5` | Chromatic dispersion, 0 to 1 |
| `--glass-accent-rgb` | `0 113 227` | The one accent: prominent buttons, selection, fills, focus (white text on it is AA) |
| `--glass-switch-on` | `var(--glass-accent)` | Toggle on; `#30d158` for the iOS green |
| `--glass-track-fill` | `var(--glass-accent)` | Slider and progress fill |
| `--glass-control-height` | `48px` | Height of buttons, fields, Search, Select and triggers |
| `--glass-control-radius` | `var(--glass-radius-pill)` | Their shape |
| `--glass-control-padding` | `20px` | Their inline padding |
| `--glass-icon-size` | `20px` | Icons in controls and rows |
| `--glass-icon-size-lg` | `24px` | Icons in tab bars, the dock and the FAB |
| `--glass-icon-stroke` | `1.8` | Stroke width of every outline icon |
| `--glass-press-scale` | `1.08` | How much a pressed control swells |
| `--glass-icon-hover-scale` | `1.18` | How much a bare icon inside glass grows under the pointer |
| `--glass-target` | `44px` | Minimum touch target of any pressable part |
| `--glass-easing-spring` | `linear(...)` | Native CSS spring curve |
| `--glass-duration-exit` | `180ms` | Exits: quicker than entrances |
| `--glass-easing-exit` | `cubic-bezier(...)` | Exits accelerate away, no overshoot |

Override any primitive on any element (`style="--glass-tint: .2"`); derived tokens are
recomputed per component.

### Schemes

Glass adapts to what is **behind** it. The default scheme suits dark or colourful backdrops
(white text). `prefers-color-scheme: light` switches to the light scheme (dark text, denser
tint). Pin a scheme on any container: `data-glass-scheme="dark"` or `"light"`.

- **Pin it from the real backdrop, not the OS.** Without a pin the scheme follows the
  visitor's OS, so a white site seen on a dark OS gets white glass text over white content.
  Set `data-glass-scheme` on `<html>` from what the page actually shows, and when the site
  has its own theme switch, set it in the same place as the site's theme class.
- **Pin per area** where the backdrop differs: a dark hero or a photo gets `"dark"` on its
  container even on a light page.
- **Flat backdrops.** Over a plain white or single-colour page, glass has nothing to bend or
  frost, so it reads as a pale grey box. Use the light scheme there and keep glass to the
  floating chrome over scrolling content (a header, a tab bar, dialogs). Where nothing ever
  scrolls under it, a solid surface (`var(--glass-solid-bg)`) is the honest choice. Ask the
  user before adding a wallpaper, a gradient or photos just to give glass something to show:
  that changes their design.

## Base glass surface

```css
.glass-surface {
  position: relative;
  isolation: isolate;
  border-radius: var(--glass-radius-lg);
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(var(--glass-blur-fallback)) saturate(var(--glass-saturation));
  backdrop-filter: blur(var(--glass-blur-fallback)) saturate(var(--glass-saturation));
  box-shadow: var(--glass-shadow-rim), var(--glass-shadow);
  outline: 1px solid transparent; /* becomes visible in forced-colors mode */
  outline-offset: -1px;
  color: var(--glass-text-primary);
  text-shadow: var(--glass-text-shadow);
}
```

`--glass-bg`, `--glass-bg-hover`, `--glass-bg-prominent`, `--glass-shadow-rim`, `--glass-shadow`
and `--glass-shadow-elevated` are derived per element, so they are defined only on glass
elements: a snippet's root, `.glass-surface`, or any element with `data-glass`. On a custom
root without one of those they resolve to nothing (no tint, no rim).

`--glass-shadow-rim` is the specular light: two inset highlights and a faint inner glow. Do
not draw rims with `border-image` (incompatible with `border-radius`).

## Refraction

Add `data-refract` to a glass element and load `liquid-glass.js`. Tune per element with
`data-refract-strength`, `data-refract-bezel`, `data-refract-blur`, `data-refract-chroma`, or
globally with the tokens. After changing a `--glass-*` property from script, call
`LiquidGlass.refresh(el)`.

- Use it on a few prominent surfaces (bars, sheets, a hero control), not on every chip.
- Refraction cannot see past an ancestor with `opacity` below 1, `filter`, `mask`,
  `clip-path` or its own `backdrop-filter`. Keep glass outside such containers.
- Opt-outs on `<html>`: `data-glass-refract="off"`; on touch devices it is off unless
  `data-glass-refract="always"`.

## Interaction

- **Pressed controls grow** (`scale: var(--glass-press-scale)`) and light up from the press
  point. Never shrink a glass control on press.
- **Switch and slider thumbs turn into a clear lens while held** (`:active`).
- **Selections slide.** Tab bars, segmented controls and sidebars move a stretching indicator
  between items (`liquid-glass.js`); without the script the selected item keeps a static fill.
  The tab bar's lens magnifies the tab under it, and the sidebar's indicator trails like gel.
- **Springs** use `--glass-easing-spring` over `--glass-duration-spring` (600ms). Shorter
  durations cut the overshoot.
- **Exits are quicker than entrances.** Things arrive on the spring and leave on
  `--glass-easing-exit` over `--glass-duration-exit` (180ms), without a bounce. The modal does
  this in CSS on `<dialog>` (`transition-behavior: allow-discrete`).
- **Liquid physics** (`liquid-glass.js`): pressed buttons follow a drag like a rubber band and
  wobble back like gel; indicators stretch with their speed, turn into a clear lens while held
  or moving, and can be dragged across a horizontal bar. Add `data-glass-press` to give a
  custom control the same press. `<html data-glass-liquid="off">` turns the physics off;
  reduced motion turns it off automatically.
- Selection state lives in ARIA: `aria-selected`, `aria-checked`, `aria-current`.

## Mandatory accessibility fallbacks

Include all four in every component:

```css
@media (prefers-reduced-transparency: reduce) {
  .glass-surface {
    background: var(--glass-solid-bg);
    color: var(--glass-solid-text);
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
}

@media (prefers-contrast: more) {
  .glass-surface {
    background: var(--glass-solid-bg);
    color: var(--glass-solid-text);
    outline: 2px solid currentColor;
    box-shadow: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .glass-surface { transition: none; animation: none; }
}

@media (forced-colors: active) {
  .glass-surface {
    background: Canvas;
    color: CanvasText;
    outline: 1px solid CanvasText;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
    box-shadow: none;
  }
}
```

The `!important` matters: refraction is applied as an inline style.

## Variants

- **Regular** (default): bars, sidebars, popovers, sheets.
- **Clear** (`--clear`): controls over photos and video. On bright media add a
  `rgba(0, 0, 0, 0.35)` dimming layer behind the control.
- **Prominent** (`--prominent`): accent-tinted, for the single primary action.

## Typography on glass

- Minimum 16px for body text, 14px for metadata.
- Minimum font weight 500. Never 300 or lighter.
- Never `mix-blend-mode` on text.
- Use the system font stack first (`--glass-font-sans`): it renders SF Pro on Apple devices.
  Never redistribute SF Pro or SF Symbols.

## Focus indicators

Draw keyboard focus as a soft accent halo (`--glass-focus-ring`), the way the system does. The
outline stays transparent so forced-colours mode can paint it; increased contrast turns the
halo into a hard white and black ring:

```css
.glass-btn:focus-visible {
  outline: 2px solid transparent;
  outline-offset: var(--glass-focus-offset);
  box-shadow: var(--glass-shadow-rim), var(--glass-focus-ring);
}
```

- **Only on `:focus-visible`**, never on `:focus` or `:focus-within`: a mouse click must not
  draw a ring.
- **Text fields are the exception.** A text input is `:focus-visible` even when clicked, so a
  glass field shows focus the system way: it widens or brightens its glass and rim, with no
  outer ring (see `glass-input.css`). Increased contrast and forced colours keep a strong
  outline.
- **Every focusable part sets its own focus style at `:focus-visible` specificity**, including
  `outline: none` where a fill or the parent shows focus. A plain `outline: none` in the base
  rule loses to a host page's global `:focus-visible` rule and lets its outline through.

## Performance rules

1. At most 3 glass surfaces visible at once on mobile.
2. Never `will-change: backdrop-filter` (iOS memory crashes).
3. Never animate `backdrop-filter`; animate opacity, scale or translate instead.
4. `backdrop-filter` makes an element the containing block of its `position: fixed`
   children and the root of what its glass children can frost. The snippets' lists and tips
   use `position: absolute` and turn near solid inside glass ([Glass inside glass](#glass-inside-glass));
   your own fixed overlays go outside glass containers.
5. Pause decorative animation behind glass when it is off screen.

## Snippets are references

The snippets show how each component is built. They are not finished screens to paste.

- **Keep the contract:** class names, the element structure the CSS selects on, ARIA roles
  and states, `data-refract` and the other `data-*` hooks that `liquid-glass.js` reads.
- **Replace the example content:** labels, titles, brand names, links, icons, the number of
  items and the actions are placeholders ("Library", "Brand", "Edit"). Never ship them; write
  what the project needs.
- **Use the project's syntax:** translate the markup to JSX, Vue, Svelte or the project's
  templates, and its icons and routing, keeping the same classes and attributes.
- **Extend in the same style:** when the project needs something the snippet lacks (text
  links in a header, a badge, an extra slot), add a BEM element to the component with flat
  fills and the existing tokens, and give it the same states and fallbacks.
- **Adjust sizes and layout** through tokens or new rules in the project's stylesheet; keep
  the material block, the no glass on glass rule and the four accessibility fallbacks.

## Glass inside glass

Inside a dialog panel, a popover panel, `.glass-surface`, a toolbar, a sidebar, a nav bar
group or any `[data-glass]` root, the snippets keep to "no glass on glass" by themselves:

- `glass-input`, the select, menu and popover buttons, `glass-segmented` and `glass-stepper`
  turn flat (a fill, no rims, no backdrop filter). Leave `data-refract` off them there.
- The select and menu lists, the popover panel and tooltips turn near solid: glass cannot
  frost what lies outside the glass it sits in, so they stay readable instead.
- Buttons are flat with `glass-btn--plain`; in a toolbar use `glass-toolbar__btn`.

Patterns:

- **User menu in a website header:** a `glass-menu glass-menu--end` inside the
  `glass-toolbar--fixed`, its trigger with the user's name or avatar.
- **Form in a dialog:** `glass-field` blocks in `glass-modal__body`, actions as
  `glass-btn--plain` (the destructive one `glass-modal__danger`).
- **Tooltip on a toolbar icon:** wrap the `glass-toolbar__btn` in `glass-tooltip`.
- **Search** grows into its results, which need the page behind them: keep `glass-search`
  outside glass, beside the header rather than inside it.

## Dialogs and toasts without extra script

- **Dialogs:** `usage/dialog.js` opens a dialog from its `[data-dialog]` button. Where the
  browser supports invoker commands, a button with `command="show-modal"` and
  `commandfor="<dialog id>"` opens it with no script, and `command="close"` closes it; the
  engine finds that button too, so the dialog still grows out of it. Keep `usage/dialog.js`
  as the fallback until every browser you support has them, and for the alert's refusal on a
  backdrop press.
- **Toasts:** `LiquidGlass.toast()` builds the toaster on first use; no markup. Call
  `LiquidGlass.toaster({ side, align, title })` to set where they stand (`side: 'bottom'`,
  `align: 'center'` for a phone); it applies at once, before or after the first toast.

## Example screens

`examples/` holds three complete pages that show how components combine: a website shell
(`glass-toolbar--fixed` with a user menu, content, `glass-fab`), an app screen
(`glass-nav-bar` and a `glass-tab-bar` over scrolling content) and a settings sheet (a form in
`glass-modal--sheet`). Read one before laying out a whole screen: they keep glass on the
chrome, content solid, and three surfaces at most.

## Frameworks and single-page apps

The engine scans the page once, on load, and does not watch it. In React, Vue, Svelte or any
app that renders later, read [references/frameworks.md](references/frameworks.md) first. In
short:

- Call `LiquidGlass.init(root)` after a component mounts and `LiquidGlass.detach(el)` before
  an element with `data-refract` unmounts; `<html data-glass-auto="off">` skips the first scan.
- Listen for the bubbling events (`glass:change`, `glass:select`) and store their `detail`;
  let the engine own the ARIA state it changes (a toggle's `aria-checked`), and call
  `LiquidGlass.select(container, index)` when your state moves a selection.
- Load the engine on the client only. Load `liquid-glass.css` or `tokens.css` plus the
  component files, never both, and never edit the generated bundles.

## Choosing a component

| The project needs | Use |
|---|---|
| A website header with brand, links and actions | `glass-toolbar--fixed`, adding the links it needs |
| An app screen top bar: back button, title, actions, large title that collapses | `glass-nav-bar` |
| Bottom navigation between a few sections | `glass-tab-bar` with links, the current one `aria-current="page"`; `role="tab"` only to switch `role="tabpanel"` panels in place (`aria-controls`), never tabs without panels |
| Side navigation with many sections | `glass-sidebar` |
| A floating group of tools or formatting actions | `glass-toolbar` |
| One icon action whose word appears on hover or focus (Back, Share) | `glass-btn--reveal` |
| A button that starts work and says how it went (save, send, pay) | `glass-submit` around a `glass-btn`, run by `LiquidGlass.submit(el, work)`; `work` is a function that returns the promise |
| A press that cannot be taken back, confirmed in place (delete, stop, pay) | `glass-hold`, `--danger` for a destructive one; listen for `glass:hold`, never `click`. When the reader must be told the consequences it is `glass-modal--alert` |
| Related tools or actions in one pill (formatting, Archive and Report) | `glass-toolbar` |
| A launcher of apps or shortcuts | `glass-dock` |
| A choice between two to five views in place | `glass-segmented` |
| Text tabs that switch panels in the page | `glass-tabs--inline` with `role="tab"` and a `glass-tabs__panel` each; a choice of a value, or of how one view looks, is `glass-segmented` |
| The path to the current page | `glass-breadcrumb` on a `glass-surface`, from the third level down |
| The pages of a long list or of search results | `glass-pagination` on a `glass-surface`; the pages of a carousel are `glass-page-control` |
| A short question that must be answered (confirm a delete) | `glass-modal--alert` with `role="alertdialog"`; a list of actions from the bottom is a sheet with `glass-modal__actions--stack` |
| Actions for one thing on right click or long press (a photo, a file, a message) | `glass-context`; always also reachable another way (a `⋯` menu) |
| A dialog, or a panel from the bottom on mobile | `glass-modal`, `glass-modal--sheet` |
| A keyboard way to run any command or jump anywhere (⌘K) | `glass-command`, always a second way to what menus and buttons already do; searching content is `glass-search` |
| A menu of actions anchored to a button, or a `⋯` menu | `glass-menu`, with `glass-menu--stretch` for a text button |
| A small panel with a message and a few actions, opened from a button | `glass-popover` |
| A short label for an icon-only control, shown on hover and focus | `glass-tooltip`; text only, never actions or links (that is a popover) |
| One primary action that opens two to six related ones, floating over the page (Create: note, photo, folder) | `glass-fab`, one per screen |
| Filters over content that switch on and off (Open now, Nearby) | `glass-chip` in a `glass-chip-group`; inside a glass surface use `glass-checkbox` |
| Several independent options to tick, or one to accept (terms, filters) | `glass-checkbox`; a setting that applies at once is `glass-toggle` |
| A settings, account or detail screen: rows with a value, a switch or a chevron | `glass-list` on a `glass-surface`, one group per subject; a feed or a list of content stays solid |
| Short questions whose answers fold away | `glass-accordion` on a `glass-surface`, native `<details>`; long texts stay on the page |
| A person, or who shares something | `glass-avatar`, several in a `glass-avatars`; inside a glass surface or on the page |
| One choice out of two to six, all visible | `glass-radio` in a `glass-radio-group`; more options go in `glass-select` |
| A wait with a known amount (upload, steps done) | `glass-progress` with `aria-valuenow`; leave it out while the amount is unknown |
| A short wait with no measure, or a busy button | `glass-spinner`; never both a spinner and a progress bar for one task |
| Content on its way whose shape is known | `glass-skeleton` at the size of what will replace it |
| A small number picked in steps (guests, quantity) | `glass-stepper`; a wide range is `glass-slider` |
| A lowest and a highest value (a price, dates, a size) | `glass-range` in a `glass-slider-wrap`; one value is `glass-slider` |
| A count or a "new" mark on a control | `glass-badge` inside it (`--dot` for no number); keep the count in its `aria-label` |
| Which page of a carousel or a paged view is showing | `glass-page-control`, over the content it pages |
| A text field with a label, a hint or an error; a password with an eye; several lines | `glass-input` inside `glass-field` (`glass-field__control` and `__reveal` for the eye); a `<textarea>` with `glass-input--grow` |
| A one-time code from a message or an app | `glass-code`: one input over as many cells as digits; listen for `glass:complete`, refuse with `aria-invalid="true"` |
| The message bar of a chat or an AI assistant | `glass-composer`, one at the bottom over the conversation; listen for `glass:send` |
| A choice from a list of options, like `<select>` | `glass-select` |
| Files from the reader's computer | `glass-upload` on a `glass-surface`: a native input that also takes a drop |
| One date, picked from a month | `glass-date` on a `glass-popover`; a date known by heart (a birthday) is a `glass-input` |
| A plain search bar, with nothing opening under it | `glass-input` in a `glass-field__control` with `glass-field__icon` and `glass-field__clear` |
| A search over several kinds of thing (apps, files, people) with results under the field | `glass-search` with `LiquidGlass.search()` |
| A message that something happened, with an optional action (Undo) | `glass-toast` via `LiquidGlass.toast()`, never for errors the user must act on |
| A message that must stay until it is dealt with (a new version, a failed payment) | `glass-banner` on a `glass-surface`, one at a time, `role="alert"` when it is an error |
| Something under way that stays in sight (a delivery, a timer, a call) | `glass-activity--fixed`, one per screen; something that finished is a `glass-toast` |
| The one press that changes the whole screen (pay, sign in, publish) | `glass-sweep` via `LiquidGlass.sweep()`, once per app, never on ordinary links |
| Anything else on the chrome layer | `.glass-surface` and the recipe below |

## Building a component

Every snippet follows the same recipe. Follow it to adapt one or to build a new one:

1. **Root carries the material block** in this order (a root of your own also carries
   `data-glass`, or the `glass-surface` class: the derived tokens below exist only there): `position: relative`,
   `isolation: isolate`, `background: var(--glass-bg)`, the paired `-webkit-backdrop-filter`
   and `backdrop-filter` with `blur(var(--glass-blur-fallback)) saturate(var(--glass-saturation))`,
   `box-shadow: var(--glass-shadow-rim), var(--glass-shadow)`, the transparent 1px outline,
   `color: var(--glass-text-primary)` and `text-shadow: var(--glass-text-shadow)`.
2. **Children are flat:** `var(--glass-fill)` and `var(--glass-fill-hover)` backgrounds, never
   a second backdrop filter. Inner radius = outer radius minus padding.
3. **States:** hover (a bare icon, number or link inside glass goes from
   `--glass-text-secondary` to the full text colour, and an icon grows by
   `--glass-icon-hover-scale`, never a round fill behind it; rows and cells of a list take
   `var(--glass-fill-hover)`), active (grow with `--glass-press-scale`, never shrink), focus-visible
   (accent halo), disabled, and the selected state in ARIA.
4. **Variants** are token overrides (`--glass-tint`, `--glass-tint-rgb`), not new declarations.
5. **The four fallbacks** from [Mandatory accessibility fallbacks](#mandatory-accessibility-fallbacks).
6. **Optional enhancement:** `data-refract` on the root, and a behaviour from
   `liquid-glass.js` when one fits (`data-glass-indicator` for a sliding selection).

## Component snippets

| File | Component |
|---|---|
| `tokens.css` | Design tokens, schemes and accessibility overrides |
| `glass-surface.css` | Base material, sheen, clear and prominent variants |
| `liquid-glass.js` | Refraction engine and behaviours (optional): every file in `js/`, joined |
| `liquid-glass.css` | `tokens.css` and every component stylesheet, joined: one `<link>` for everything |
| `js/` | The same engine one behaviour per file: `core.js` first, then only the modules the page uses |
| `usage/` | A working example per component: `<id>.html`, and the scripts listed in [What each component needs](#what-each-component-needs) |
| `catalog.json` | Every component and composition: its section, CSS files, engine behaviour and whether it has static and animated versions |
| `glass-button.css` | Button: regular, prominent, icon, reveal, small, plain |
| `glass-submit.css` | Submit button: a drop with a ring while it works, then a tick or a shake (`LiquidGlass.submit()`) |
| `glass-hold.css` | Hold button: fills while held and confirms when full (`glass:hold`) |
| `glass-dock.css` | Dock with proximity magnification |
| `glass-accordion.css` | Accordion: `<details>` in one glass that stretches to hold each answer |
| `glass-avatar.css` | Avatar: photo or initials, status dot, and a group that parts on hover |
| `glass-banner.css` | Banner: a message that stays in the page, with an action and a close button |
| `glass-breadcrumb.css` | Breadcrumb: the path in one pill, the middle steps folded to dots |
| `glass-pagination.css` | Pagination: page numbers with a sliding mark, and arrows |
| `glass-skeleton.css` | Skeleton: the shape of what is loading, with one flowing light |
| `glass-upload.css` | File upload: a well that takes a press or a drop, and lists the files |
| `glass-activity.css` | Live activity: a pill for something under way that swells into its details (`LiquidGlass.activity()`) |
| `glass-date.css` | Date picker: a popover with a month grid, built by the engine (`glass:change`, `YYYY-MM-DD`) |
| `glass-command.css` | Command palette: a dialog with a search field over grouped commands, opened with ⌘K |
| `glass-composer.css` | Composer: a chat message field that grows, with attach, suggestions and send |
| `glass-list.css` | Settings list: grouped flat rows (value, switch, chevron) inside one glass panel |
| `glass-nav-bar.css` | App screen bar (iOS style): back and action groups, collapsing large title, scroll edge. Not a website header |
| `glass-modal.css` | Modal that grows out of its button, draggable bottom sheet (`--detents`), alert and action sheet on `<dialog>` |
| `glass-menu.css` | Menu its button's glass grows into: icons, shortcuts, checkbox and radio rows |
| `glass-popover.css` | Button that unfolds into a panel of text and actions |
| `glass-tooltip.css` | Tooltip that buds off its trigger as a droplet on hover and focus |
| `glass-fab.css` | Floating action button whose actions bud off upward as droplets |
| `glass-input.css` | Fields: text, password with an eye, a growing textarea and a plain search bar, with label, hint and error; a wrong entry shakes it |
| `glass-code.css` | Code field: one input over a row of cells; each digit drops in (`glass:complete`) |
| `glass-search.css` | Search field that looks in several layers, buds them off as droplets and grows into its results (`LiquidGlass.search()`) |
| `glass-segmented.css` | Segmented control with sliding indicator |
| `glass-stepper.css` | Stepper: minus, value and plus in one pill; the number rolls |
| `glass-badge.css` | Badge that buds off its control and pops on each count |
| `glass-context-menu.css` | Context menu that wells up from the press point |
| `glass-page-control.css` | Page dots whose current dot travels like a worm |
| `glass-chip.css` | Filter chip that floods with colour from the press point |
| `glass-checkbox.css` | Native checkbox: the fill wells up and the tick draws itself |
| `glass-progress.css` | Progress bar whose fill surges; indeterminate without `aria-valuenow` |
| `glass-radio.css` | Native radio whose fill flows from the old choice to the new one |
| `glass-select.css` | Select whose list stretches out of its button on a liquid neck |
| `glass-spinner.css` | Spinner: a drop that stretches as it runs a ring |
| `glass-sweep.css` | Sweep: the page turns behind a wave of colour (`LiquidGlass.sweep()`) |
| `glass-sidebar.css` | Navigation sidebar whose indicator trails like gel; `--rail` opens from icons into words |
| `glass-slider.css` | Slider with lens thumb |
| `glass-range.css` | Range slider with two thumbs that fuse when they meet (`glass:change`) |
| `glass-tab-bar.css` | Tab bar whose indicator magnifies (`--minimize` folds it to icons on scroll), and text tabs with panels (`--inline`) |
| `glass-toast.css` | Toasts that pile up and open into a list (`LiquidGlass.toast()`) |
| `glass-toggle.css` | Switch with lens thumb |
| `glass-toolbar.css` | Tool pill with budding contextual tools (`--bud`), and the website header (`--fixed`, `--condense` splits it on scroll) |

Each snippet includes example markup, hover, active, focus-visible and disabled states, and
all four accessibility fallbacks.

## What each component needs

From `catalog.json`, which is the source: read a component's `css`, `js` and `usage` there
rather than guessing a file name. Stylesheets come after `tokens.css`; engine modules come
after `js/core.js` (or load the whole `liquid-glass.js`). "Without the engine" is the script
its static copy needs to open or keep its state. Search, Date Picker, Toast and Sweep have no static copy:
they are the engine's API. A script outside `.static.js` also runs with the engine.

The basic components come first, one piece with one job each. From `nav-bar` on they are
compositions: several pieces already put together for a part of a page (`group` and `parts` in
`catalog.json`). Before building a part of a page from basic components, check that no
composition already does it.

| Component | Stylesheets | Without the engine | With the engine |
|---|---|---|---|
| `button` | `glass-button.css` | No script | Core only |
| `icon-button` | `glass-button.css` | No script | Core only |
| `reveal-button` | `glass-button.css` | No script | `reveal.js` |
| `submit-button` | `glass-submit.css`, `glass-button.css` | `usage/submit.static.js` | `submit.js`; `usage/submit.animated.js` |
| `hold-button` | `glass-hold.css`, `glass-button.css` | `usage/hold.static.js` | `hold.js` |
| `fab` | `glass-fab.css` | `usage/fab.static.js` | `fab.js` |
| `input` | `glass-input.css` | No script | `input.js` |
| `password` | `glass-input.css` | `usage/input.static.js` | `input.js` |
| `code-field` | `glass-code.css` | `usage/code.static.js` | `code.js` |
| `textarea` | `glass-input.css` | No script | `input.js` |
| `search-bar` | `glass-input.css` | `usage/input.static.js` | `input.js` |
| `search` | `glass-search.css` | No static copy | `popup.js`, `search.js`; `usage/search.animated.js` |
| `file-upload` | `glass-upload.css`, `glass-surface.css` | `usage/upload.static.js` | `upload.js` |
| `select` | `glass-select.css` | `usage/select.static.js` | `popup.js`, `select.js` |
| `date-picker` | `glass-date.css`, `glass-popover.css` | No static copy | `popup.js`, `popover.js`, `date.js` |
| `segmented` | `glass-segmented.css` | `usage/segmented.static.js` | `indicator.js` |
| `checkbox` | `glass-checkbox.css` | No script | No engine |
| `radio` | `glass-radio.css` | No script | `radio.js` |
| `toggle` | `glass-toggle.css` | `usage/toggle.static.js` | `toggle.js` |
| `chip` | `glass-chip.css` | No script | Core only |
| `slider` | `glass-slider.css` | `usage/slider.static.js` | `slider.js` |
| `range-slider` | `glass-range.css`, `glass-slider.css` | `usage/range.static.js` | `range.js` |
| `stepper` | `glass-stepper.css` | `usage/stepper.static.js` | `stepper.js` |
| `tabs` | `glass-tab-bar.css` | `usage/tab-bar.static.js` | `indicator.js` |
| `breadcrumb` | `glass-breadcrumb.css`, `glass-surface.css` | No script | Core only |
| `pagination` | `glass-pagination.css`, `glass-surface.css` | `usage/pagination.static.js` | `indicator.js`, `pagination.js` |
| `page-control` | `glass-page-control.css` | `usage/page-control.static.js` | `page-control.js` |
| `menu` | `glass-menu.css` | `usage/popup.static.js` | `popup.js`, `menu.js` |
| `context-menu` | `glass-context-menu.css` | `usage/context-menu.static.js` | `context-menu.js` |
| `popover` | `glass-popover.css` | `usage/popup.static.js` | `popup.js`, `popover.js` |
| `modal` | `glass-modal.css`, `glass-button.css` | `usage/dialog.js` | `modal.js`; `usage/dialog.js` |
| `tooltip` | `glass-tooltip.css`, `glass-button.css` | `usage/tooltip.static.js` | `tooltip.js` |
| `alert` | `glass-modal.css`, `glass-button.css` | `usage/dialog.js` | Core only; `usage/dialog.js` |
| `sheet` | `glass-modal.css`, `glass-button.css` | `usage/dialog.js` | `modal.js`; `usage/dialog.js` |
| `sweep` | `glass-sweep.css`, `glass-button.css` | No static copy | `sweep.js`; `usage/sweep.animated.js` |
| `toast` | `glass-toast.css`, `glass-button.css` | No static copy | `toast.js`; `usage/toast.animated.js` |
| `banner` | `glass-banner.css`, `glass-surface.css` | `usage/banner.static.js` | `banner.js` |
| `badge` | `glass-badge.css`, `glass-button.css` | No script | `badge.js` |
| `progress` | `glass-progress.css` | `usage/progress.static.js` | `progress.js` |
| `spinner` | `glass-spinner.css` | No script | No engine |
| `skeleton` | `glass-skeleton.css` | No script | No engine |
| `surface` | `glass-surface.css` | No script | Core only |
| `avatar` | `glass-avatar.css` | No script | No engine |
| `accordion` | `glass-accordion.css`, `glass-surface.css` | No script | Core only |
| `nav-bar` | `glass-nav-bar.css` | No script | `nav-bar.js` |
| `tab-bar` | `glass-tab-bar.css` | `usage/tab-bar.static.js` | `indicator.js` |
| `sidebar` | `glass-sidebar.css` | No script | `indicator.js` |
| `dock` | `glass-dock.css` | No script | `dock.js` |
| `composer` | `glass-composer.css`, `glass-surface.css` | `usage/composer.static.js` | `composer.js` |
| `toolbar` | `glass-toolbar.css` | `usage/toolbar.static.js` | `toolbar.js` |
| `command-palette` | `glass-command.css`, `glass-modal.css`, `glass-button.css` | `usage/command.static.js`, `usage/dialog.js` | `modal.js`, `command.js`; `usage/dialog.js` |
| `live-activity` | `glass-activity.css`, `glass-surface.css`, `glass-progress.css` | `usage/activity.static.js`, `usage/progress.static.js` | `progress.js`, `activity.js` |
| `settings-list` | `glass-list.css`, `glass-surface.css`, `glass-toggle.css` | `usage/toggle.static.js` | `toggle.js` |

## Before you finish

Go through this list before calling the work done:

1. `tokens.css` loads first, then each component's stylesheets from its `css` in
   `catalog.json` (or `liquid-glass.css` alone, never both).
2. No glass inside glass, and at most three glass surfaces visible at once on a phone (a
   toolbar, a tab bar and a floating button already make three).
3. Any CSS you wrote for glass has the four fallbacks (reduced transparency, increased
   contrast, reduced motion, forced colours); `data-refract` sits on a few prominent surfaces
   only.
4. No placeholder content is left: example labels, links, icons and counts are the project's
   own.
5. In DevTools, emulate `prefers-reduced-transparency`, `prefers-contrast: more` and
   `forced-colors: active` and check every screen still reads; open it once in a browser that
   is not Chromium (no refraction there).
6. Text contrast is checked over the real backdrop the glass sits on (4.5:1 for body text),
   including its brightest part, and `data-glass-scheme` matches that backdrop.

## Do and don't

### Do
- Reserve glass for the chrome layer, over content worth seeing through.
- Adapt the snippets to the project: its content, its framework, its extra elements.
- Include every accessibility fallback, with `!important` on `backdrop-filter: none`.
- Pair `-webkit-backdrop-filter` with `backdrop-filter`.
- Make pressed controls grow; let selections slide.
- Keep text at weight 500 or more.

### Don't
- Don't ship the example content from a docblock (placeholder labels, "Brand", demo icons).
- Don't use `glass-nav-bar` as a website header; that is `glass-toolbar--fixed`.
- Don't apply glass to content, and don't stack glass on glass.
- Don't rely on refraction: it is Chromium only.
- Don't use a heavy blur (20px or more): that is frosted glass, not Liquid Glass.
- Don't use `will-change: backdrop-filter` or animate `backdrop-filter`.
- Don't use `border-image` with `border-radius`, or `mix-blend-mode` on text.
- Don't use WebGL for UI components.
