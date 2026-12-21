# Components

## Purpose

The snippet contract: what every component file contains, how the shared material is built,
and the invariants that keep the components consistent and accessible. How the code is
written (docblocks, banners, naming) lives in [../code-style.md](../code-style.md).

## Key files

All under `skills/liquid-glass/snippets/`.

| File | Component |
|---|---|
| `tokens.css` | Design tokens, schemes, derived tokens, accessibility overrides |
| `glass-surface.css` | Base material (`.glass-surface`), `.glass-sheen`, clear, prominent and elevated variants, and the padded panel (`--panel`) |
| `liquid-glass.js` | Refraction engine and behaviours ([refraction-engine.md](refraction-engine.md)) |
| `js/` | The engine's modules; `liquid-glass.js` is them joined ([refraction-engine.md](refraction-engine.md#modules)) |
| `usage/` | Paste-ready markup and scripts per component ([usage files](#usage-files-and-the-two-copies)) |
| `catalog.json` | The catalogue: one entry per component (see below) |
| `glass-button.css` | Button: regular, prominent, icon, reveal, small, plain |
| `glass-dock.css` | Dock with proximity magnification |
| `glass-nav-bar.css` | Screen navigation bar with glass groups, collapsing title and scroll edge |
| `glass-modal.css` | Modal, bottom sheet, alert and action sheet on `<dialog>` (alert refusal in `usage/dialog.js`) |
| `glass-menu.css` | Menu its button's glass grows into, or stretches out of with `--stretch` (behaviour in the engine) |
| `glass-popover.css` | Button that unfolds into a panel of text and actions (behaviour in the engine) |
| `glass-tooltip.css` | Tooltip: a text tip that buds off its trigger on hover and focus (spring in the engine) |
| `glass-fab.css` | Floating action button and its actions (opened by the engine or `usage/fab.static.js`) |
| `glass-input.css` | Text field and textarea with label, hint and error |
| `glass-stepper.css` | Stepper: glass pill, flat buttons, rolling number (roll, give and hold in the engine) |
| `glass-badge.css` | Badge: count on a control's corner, hidden when empty (bud and pop in the engine) |
| `glass-context-menu.css` | Context menu: target, glass menu and rows (opened by the engine or `usage/context-menu.static.js`) |
| `glass-page-control.css` | Page control: glass pill of dots (worm in the engine) |
| `glass-chip.css` | Filter chip: native input in a glass pill, colour floods from the press point |
| `glass-checkbox.css` | Native checkbox: drop fill and drawn tick, no script |
| `glass-progress.css` | Progress bar: surging fill, running drop while indeterminate (spring in the engine) |
| `glass-radio.css` | Native radio whose fill travels between choices (travel in the engine) |
| `glass-search.css` | Search field, its droplets and results (behaviour in the engine) |
| `glass-segmented.css` | Segmented control with sliding indicator |
| `glass-select.css` | Select: list that stretches out of its button on a liquid neck (behaviour in the engine) |
| `glass-spinner.css` | Spinner: SVG ring with a drop that stretches and gathers, pure CSS |
| `glass-sweep.css` | Sweep: view transition and canvas of the wave a page turns behind (drawn by the engine) |
| `glass-sidebar.css` | Navigation sidebar with sliding indicator |
| `glass-slider.css` | Range slider with lens thumb |
| `glass-tab-bar.css` | Tab bar with sliding indicator |
| `glass-toast.css` | Toasts: the toaster's stack, list header and motion (built by the engine) |
| `glass-toggle.css` | Switch with lens thumb |
| `glass-toolbar.css` | Tool pill and its fixed variant, the website header |

## The catalogue

`catalog.json` is the one list of components. A component is what a user picks, not a file:
Button, Icon Button and Reveal Button share `glass-button.css`, Modal, Sheet and Alert share `glass-modal.css`.
A variant is not an entry: the stretch menu belongs to Menu, the fixed header to Toolbar, the
panel to Surface ([../decisions.md](../decisions.md), D23). Each entry has:

| Field | Meaning |
|---|---|
| `id` | Stable id; the landing card carries it as `data-component` |
| `name` | The name used in the README table and on the landing card |
| `section` | One of `sections`: where the component is grouped |
| `summary` | One line on what its motion or behaviour does; also the landing card's line |
| `css` | Every CSS file it needs besides `tokens.css`, in load order |
| `js` | The engine modules it needs after `js/core.js`, in load order (empty: the core only) |
| `usage` | Its files in `usage/`: see below |
| `static`, `animated` | Whether it has a version without the engine, and one with it |
| `hidden` | Optional. `true` keeps the component out of the landing and out of every stated count; its files, its README row and its `SKILL.md` rows stay. Sweep and Dock are hidden for now |

`check-docs.mjs` holds the catalogue, the snippet files, the engine modules, the `usage/` files,
the landing cards, the README table and the component counts to each other.

## Usage files and the two copies

`usage/` holds the markup a user pastes, once per component, with inline icons so it works in
an empty page: `<id>.html`. A version that needs other markup has its own (`toast.static.html`
wins over `toast.html` for the static copy). Scripts: `<name>.static.js` runs only in the static
copy, `<name>.animated.js` only in the animated one, any other `.js` in both; several
components may share one (`popup.static.js`, `dialog.js`).

- **Static** is HTML plus the component's CSS, and a few lines of motion-free script only where
  state needs it (a toggle's `aria-checked`, a select that opens, a tab that is chosen). It
  keeps the keyboard working. No engine.
- **Animated** is the same markup and CSS plus `js/core.js`, the modules in `js`, and the
  `.animated.js` call where there is one (search, toast, sweep).

`site/copy.js` builds both from the catalogue and these files, for the landing's drawer and for
`site/test.html`, so no copy is kept anywhere else. A snippet's docblock still documents its
classes and options; the usage file is the runnable example.

## Anatomy of a snippet

1. **File docblock** with the usage markup. The markup is the public API: the landing and the
   README copy it verbatim.
2. **Base.** The root element carries the material block, in this order:

   ```css
   position: relative;
   isolation: isolate;
   background: var(--glass-bg);
   -webkit-backdrop-filter: blur(var(--glass-blur-fallback)) saturate(var(--glass-saturation));
   backdrop-filter: blur(var(--glass-blur-fallback)) saturate(var(--glass-saturation));
   box-shadow: var(--glass-shadow-rim), var(--glass-shadow);
   outline: 1px solid transparent;
   outline-offset: -1px;
   color: var(--glass-text-primary);
   text-shadow: var(--glass-text-shadow);
   ```

   Then the elements, states (hover, active, focus-visible, disabled) and selection.

   Exception: in `glass-nav-bar.css` the root bar is clear and each `.glass-nav-bar__group`
   carries the material block, so the groups are what the `:where()` list names.
3. **Variants**, if any, written as token overrides (`--glass-tint`, `--glass-tint-rgb`)
   rather than new declarations.
4. **Accessibility**, all four, in this order:
   - `prefers-reduced-transparency: reduce`: `--glass-solid-bg` background, solid text,
     `backdrop-filter: none !important`.
   - `prefers-contrast: more`: solid background, `outline: 2px solid currentColor`, no shadow.
   - `prefers-reduced-motion: reduce`: transitions and animations off.
   - `forced-colors: active`: system colours, no backdrop filter, visible outline.

## The material

Three layers, all driven by tokens (`tokens.css`, Primitives):

- **Refraction** (`--glass-refraction`, `--glass-bezel`, `--glass-chroma`): added by the engine
  on `[data-refract]` elements. Never required for the component to look right.
- **Frost**: `--glass-blur-fallback` (8px) in CSS; the engine swaps in `--glass-blur` (2px)
  inside its filter when refraction runs, because refraction already separates the surface
  from the backdrop.
- **Light**: `--glass-tint` fill plus `--glass-shadow-rim`, two inset highlights (top-left
  strong, bottom-right softer) and a faint inner glow. `.glass-sheen` adds a highlight that
  follows the pointer.

Selection inside a glass surface uses `--glass-fill`; separators use `--glass-separator`.

## One family

What makes the components read as one set. A new component follows these before anything else.

- **One control size.** Buttons, icon buttons, Input, Search, Select and the Menu and Popover
  triggers take `--glass-control-height` (48px), `--glass-control-radius` (a pill) and
  `--glass-control-padding` (20px). Smaller sizes (`--sm`, chips) are 36px; the FAB (56px) is
  the one larger control. A textarea keeps a rounded rectangle, since a pill cannot grow.
  The Search engine reads the height from the page, so changing the token resizes it too.
- **One accent.** `--glass-accent` (#0071e3) is the colour of the prominent button, the
  toggle (`--glass-switch-on`), the slider and progress fill (`--glass-track-fill`), checked
  marks, chips, the selected text in the light scheme and the focus halo. It keeps white
  text at 4.7:1 (AA) in both schemes. The only other colours are `--glass-danger` and the
  badge red.
- **One icon size.** Icons in controls and rows are `--glass-icon-size` (20px) drawn at
  `--glass-icon-stroke` (1.8); tab bars, the dock and the FAB use `--glass-icon-size-lg`
  (24px). Marks drawn by a control (ticks, chevrons, the radio dot) are sized by it.
- **Bare or in a panel.** A control with glass of its own (Button, Segmented Control,
  Stepper, Chip, Slider in its wrap, Search) stands on the content by itself and is never put
  inside a glass panel. A control that is a flat fill (Toggle, Checkbox, Radio, Progress,
  Spinner) always sits inside one, usually `glass-surface--panel`; on bare content it has
  nothing to read against.

## Interaction

- **Press grows.** Pressed controls scale to `--glass-press-scale` (1.08) and light up from the
  press point; nothing shrinks on press.
- **Lens thumbs.** The toggle and slider thumbs turn into a clear lens while held, in pure
  CSS (`:active`).
- **Native checks.** `glass-checkbox` and `glass-radio` wrap a real `<input>` that stays in
  place at `opacity: 0`, so forms, labels, the arrow keys and screen readers need no script;
  the `__mark` next to it draws every state from `:checked`, `:indeterminate`,
  `:focus-visible` and `:disabled`. They are flat fills, the controls to use inside a glass
  surface. The checkbox is pure CSS. With the engine a radio group moves its fill: the
  newly chosen `.glass-radio` gets `is-liquid` and `--glass-radio-x/y`, `-sx/sy` and `-dot`
  while the accent disc flies in from the old choice; those rules apply only while it is
  `:checked`, so a choice replaced mid flight empties at once.
- **Flooding chip.** A `.glass-chip` is a glass pill around a native checkbox or radio; its
  state comes from `:has(.glass-chip__input:checked)`, with no script. The colour is a
  `::before` clipped to a circle that opens at `--glass-mx`/`--glass-my` (its radius is the
  registered `--glass-chip-flood`, so only the radius animates), which the engine
  writes on pointer move and press (`bindPointer`); without it the circle opens from the
  tick's side. Chips are glass, so they float over content and never sit inside another
  glass surface.
- **Surging progress.** `.glass-progress` reads its fill from `--glass-progress` (0 to 1).
  The engine derives it from `aria-valuenow` and springs it, and `--glass-progress-surge`
  swells the bead at the head of the fill while it moves (`is-liquid` turns the CSS
  transition off). Without the engine the author sets `--glass-progress` (or uses
  `usage/progress.static.js`). No `aria-valuenow` means indeterminate: a CSS keyframe runs
  a drop along the track.
- **Waiting never stands still.** Under reduced motion the spinner keeps turning, slowly
  and with a fixed arc, and the indeterminate bar breathes in place: an indicator that
  stops would read as a frozen page.
- **Rolling stepper.** With the engine a `.glass-stepper` value holds two spans while it
  rolls (`__now`, `__was`), moved by `--glass-stepper-roll` and `--glass-stepper-dir`; at
  rest it is plain text again. A button at a limit gets `aria-disabled` (still focusable),
  and pressing it pushes the pill (`--glass-stepper-give`).
- **Refusing alert.** `glass-modal--alert` pops in from larger (`glass-alert-in`). A press on
  its backdrop adds `is-refusing`, which appends `glass-modal-refuse` to the panel's
  animation list; the entry animation keeps its place in the list so it does not replay.
  The page script owns that click (`usage/dialog.js`), not the engine.
- **Context menu.** `.glass-context__menu` sits inside its `.glass-context` box, placed by
  `--glass-context-x/y` and grown from `--glass-context-ox/oy`. The engine springs
  `--glass-context` under `is-liquid` (round while small, rows surface last); the target
  takes `is-holding` during a long press and `is-lifted` while the menu is open.
- **Worm dots.** The engine adds `.glass-page-control__worm` and `is-enhanced`, which flattens
  the current dot so the worm is its only fill; `--glass-page-l` and `--glass-page-r` are
  its ends. Without the engine the current dot is simply opaque.
- **Budding badge.** `.glass-badge:empty` is scaled to 0 in CSS. The engine moves
  `--glass-badge` (bud out from the control's middle) and `--glass-badge-pop` (a kick on a
  new count). The badge is `aria-hidden`; the count lives in the control's own name.
- **Sliding indicator.** Tab bars, segmented controls and sidebars get a `.glass-indicator`
  from the engine that springs and stretches between items. Without the engine the selected
  item keeps a static `--glass-fill` background (`:not(.is-enhanced)` rules). Each snippet
  styles `.glass-indicator.is-lens`, the clear lens the engine shows while it is held or
  travelling.
- **Budding tip.** A `.glass-tooltip` opens its `__tip` on hover and `:focus-visible` in CSS.
  With the engine (`is-enhanced`) only `.is-open` opens it, so the engine owns the delay and
  Escape; while it springs (`is-liquid`) the CSS reads `--glass-tip` and `--glass-tip-o` to
  move the droplet and draw the neck (`__tip::after`). The tip holds text only, and its
  `::before` bridges the gap so the pointer can reach it (WCAG 1.4.13).
- **Budding actions.** A `.glass-fab` shows its `__action` buttons while `.is-open`, which a
  script must set (the engine, or `usage/fab.static.js`): in CSS they fade in one after
  another by `--glass-fab-i`. While the engine springs (`is-liquid`) each action reads its own
  `--glass-fab-p` and `--glass-fab-o`: it leaves the droplet before it by one
  `--glass-fab-step`, and its `::after` is the neck between them. The trigger and each action
  are separate glass, never one inside another; labels are plain text.
- **Dock magnification.** `--glass-dock-scale` scales an item and also gives it
  `margin-inline` for the room it grows into, so neighbours step aside and the dock widens;
  icons never overlap. The engine measures the pointer against the items' resting centres
  (`rest` in `initDock`), because their live positions move with the magnification.
- **Liquid press.** The engine drives `scale` and `translate` inline while a `.glass-btn` is
  pressed and wobbling; the CSS `:active` scale is the fallback.
- Springs use `--glass-easing-spring` over `--glass-duration-spring` (600ms); shorter
  durations cut the overshoot off.
- **Exits are quicker.** Hidden or closed states transition on `--glass-easing-exit` over
  `--glass-duration-exit`; the open or visible state carries the spring. A transition takes
  its timing from the state it goes to, which is how one rule pair gives the asymmetry.

## Invariants

- No glass on glass: buttons inside a glass panel are `.glass-btn--plain`; toolbar buttons
  and menu items are flat.
- Touch targets are at least `--glass-target` (44px), except inline items inside a larger
  control.
- Selection lives in ARIA (`aria-selected`, `aria-checked`, `aria-current`).
- Every component that uses derived tokens is listed in the `:where()` block of `tokens.css`.

## Gotchas

- **Derived tokens resolve where they are declared.** `--glass-bg` and `--glass-shadow-rim`
  are recomputed on each component through the `:where()` list. A new component missing from
  that list inherits the values computed on `:root` and ignores local overrides such as
  `style="--glass-tint: .2"`. `check-docs.mjs` enforces the list.
- **Backdrop roots.** `backdrop-filter` cannot see past an ancestor with `opacity` below 1,
  `filter`, `mask`, `clip-path`, `mix-blend-mode` or its own `backdrop-filter`. A glass element
  inside a fading or masked container only refracts that container's content.
- **Focus styles leak from the host page.** A page-wide `:focus-visible { outline: ... }` has
  the same specificity as a base class rule and usually comes later, so an `outline: none`
  written only in a part's base rule is overridden (the landing drew a blue box inside the
  search pill this way). Set focus styles on `.part:focus-visible`. Rings appear only on
  `:focus-visible`; a text field, which matches it even when clicked, shows focus by widening
  or brightening instead (SKILL.md, Focus indicators).
- **`<dialog>` display.** `.glass-modal` sets `display: flex` only on `[open]`; setting it on
  the closed dialog would show it.
- **Navigation bar scroll container.** The engine watches the nearest ancestor whose
  `overflow-y` is `auto` or `scroll`, else the window, and looks for
  `.glass-nav-bar__large-title` inside it. A bar inside a custom scroller that is not its
  ancestor never updates. The scroll edge is a fade, not glass ([../decisions.md](../decisions.md), D11).
- **Popups need room, not clipping.** The select, menu and popover panels, and the
  search's results, are
  absolute children of their root and grow past it; an `overflow: hidden` ancestor cuts them.
  Their root (the select's field) rises to `z-index: 50` while open, so give it a stacking context that can sit
  above the content next to it.

## Related

- [refraction-engine.md](refraction-engine.md): the JavaScript side.
- [skill-distribution.md](skill-distribution.md): how these rules reach end users' agents.
