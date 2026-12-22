# Refraction engine

## Purpose

`skills/liquid-glass/snippets/liquid-glass.js` gives glass elements real refraction and adds
the behaviours CSS cannot do alone: sliding selection indicators, switch toggling, slider
fill, dock magnification, the navigation bar's scroll edge and collapsing title, the reveal
button's word, the popups, the sweep, the toasts, the search, the pointer sheen, and the spring
physics that make controls feel liquid. It is optional; every snippet works without it.

## Key files

- `js/*.js`: the source. `core.js` plus one module per behaviour, each a classic script.
- `liquid-glass.js`: the modules joined in load order, a classic script exposing
  `window.LiquidGlass`. Never edited by hand; `scripts/check-engine.mjs --write` rewrites it.
- `tokens.css`: `--glass-refraction`, `--glass-bezel`, `--glass-blur`, `--glass-chroma`,
  `--glass-saturation`, read by the engine.
- `site/index.html`: the biggest consumer (hero toggle and strength slider, playground).

## Flow

1. **Gate.** `canRefract` allows refraction only in Chromium (`navigator.userAgentData`
   brands), on a fine pointer, and without reduced transparency, increased contrast or forced
   colours. `<html data-glass-refract="off|always">` overrides it. The result is mirrored as
   the `glass-refraction` class on `<html>`.
2. **Attach.** `init` scans for `[data-refract]` and calls `refract`, which creates one SVG
   `<filter>` per element inside a shared hidden `<defs>` and starts observing its size.
3. **Build.** On the first resize callback, `apply` reads the options (`readOptions`: data
   attributes, then CSS tokens, then `update` overrides), builds the displacement map for the
   element's size and corner radius (`displacementMap`) and sets
   `backdrop-filter: url(#glass-refract-N)` inline.
4. **Filter graph.** The backdrop is blurred by `--glass-blur`, displaced three times with
   scales `1`, `1 - 0.07 * chroma` and `1 - 0.14 * chroma`, each pass keeping one colour
   channel, recombined with `screen`, then saturated. The channel split is the chromatic
   fringe.
5. **Map.** Inside the bezel, each pixel samples the backdrop further inward along the edge
   normal with magnitude `1 - sqrt(1 - t * t)` (`t` is 1 at the edge, 0 at the inner bezel
   edge): a quarter-circle bezel, so the bend peaks at the rim and fades smoothly into the
   centre. The normal comes from a copy of the shape whose corner radius is at least the
   bezel, so tight corners do not crease along the diagonal. Outside the bezel the map is
   neutral, so the centre of the surface is undistorted.
6. **Live changes.** `update` rewrites filter attributes for strength, blur and chroma, and
   rebuilds the map only for a bezel change. `refresh` re-reads CSS tokens after a custom
   property change. A preference change calls `reevaluate`, which applies or removes every
   filter.

Behaviours (`initIndicator`, `initToggle`, `initRadio`, `initSlider`, `initProgress`, `initStepper`, `initPageControl`, `initBadge`, `initContext`, `initDock`, `initNavBar`,
`bindPointer`) are wired
by the same `init`, are idempotent, and announce changes with a bubbling `glass:change` event.
`initNavBar` marks the bar `is-enhanced`, then on each scroll frame sets `is-scrolled` (any
scroll) and `is-collapsed` (the large title has passed under the bar) on it; it fires no event.

**Springs.** Motion that CSS cannot express runs on damped springs (`spring`, `aim`,
`stepSpring`, `animate`). `stepSpring` uses the exact solution of the damped oscillator, so it
looks the same at any frame rate; `animate` runs a set of springs on animation frames until
they rest. The `SPRING_*` constants give each motion its character (slide, press, follow, and
two jelly springs with different X and Y so a release wobbles).

- `initIndicator` springs the indicator's position and size, stretches it along its travel in
  proportion to its speed, and sets `is-lens` while it is held or fast. On a horizontal bar a
  press and drag scrubs the lens across (`touch-action: pan-y`); releasing selects the item
  under it, and the click that follows is ignored.
  - The selected attribute follows the item's role (`stateAttr`): `aria-selected` for
    `role="tab"`, `aria-checked` for `role="radio"`, `aria-current="page"` for anything else,
    such as the links of a tab bar or sidebar. Only tab and radio groups get roving focus and
    the arrow keys. Links lose their native drag (`draggable = false`), which would cancel
    the scrub, and a scrub released on a link clicks it, so the bar navigates.
  - In a tab bar (not `--inline`) the lens magnifies: each frame `magnifyUnder` writes
    `--glass-tab-mag` on the tabs near its centre, scaled by how much of a lens it is (held, or
    its speed over `MAGNIFY_SPEED`), and clears it once the indicator rests.
  - In a sidebar the indicator trails like gel: its leading edge follows `geo.y` and its
    trailing edge a slower spring (`SPRING_TRAIL`), so it stretches from where it left and
    thins as it does; it is not scrubbed.
  - `initMinimize` (`.glass-tabs--minimize`) adds `is-minimized` once the scroll container
    (`scrollParent`, shared in core) has run `MINIMIZE_TRAVEL` px down, and removes it on as
    much travel up, within `MINIMIZE_TOP` of the top, or on `focusin`. The CSS does the motion.
- `bindPress` is one delegated `pointerdown` listener for `.glass-btn` and `[data-glass-press]`:
  the control swells to `--glass-press-scale` (at most `--glass-grow-max` px each way when it
  sets one, `growCap`), follows a drag through `rubberBand` while stretching along it, and
  wobbles back on release.

Both stand down under reduced motion and with `<html data-glass-liquid="off">` (`liquidMotion`);
the CSS transitions then do the work.

**Tooltips.** `initTooltip` opens a `.glass-tooltip` under a pointer that rests
(`TOOLTIP_DELAY`; at once within `TOOLTIP_WARM` of another tip closing), under
`:focus-visible` focus, or a finger (held `TOOLTIP_TOUCH_HOLD` after it lifts). It toggles
`is-open` and springs `--glass-tip` from 0 to 1 (`SPRING_TOOLTIP_OPEN` overshoots, closing
does not) with `--glass-tip-o` held to 0..1; `is-closing` keeps the tip visible until the
closing spring rests. One document listener closes every open tip on Escape, and the tip
stays closed until the pointer or focus leaves. Without spring physics only `is-open` changes.

**Radios.** `initRadio` remembers the last checked `.glass-radio` of each group (by `name`,
per form or per document, in `radioGroups`). On `change` it measures the centres of the old
and new `__mark`, sets `is-liquid` on the new one and springs one value from 0 to 1
(`SPRING_RADIO`): `--glass-radio-x/y` is the distance left, `--glass-radio-sx/sy` stretch the
disc along the way (`RADIO_STRETCH`, `RADIO_SQUEEZE`) and `--glass-radio-dot` grows the dot
back after `RADIO_DOT_FROM`. When it rests the class and the properties are removed. Without
spring physics, or with no earlier choice, it does nothing and the CSS fills in place.

**Progress bars.** `initProgress` watches `aria-valuenow`, `aria-valuemin` and
`aria-valuemax` on a `.glass-progress` with a `MutationObserver`. `progressShare` turns them
into 0..1 (null when `aria-valuenow` is absent, which leaves the bar to its CSS animation).
A spring (`SPRING_PROGRESS`) moves `--glass-progress` there, clamped to 0..1, and its speed
over `PROGRESS_SURGE_SPEED` becomes `--glass-progress-surge`; `is-liquid` is set while it
runs. Without spring physics the value is written at once.

**Inputs.** `initInput` watches the `aria-invalid` of every `.glass-input` with one
`MutationObserver`, so each time the page sets it to `"true"` (even when it already was)
`refuse` kicks a barely damped spring (`SPRING_INPUT_SHAKE`, `INPUT_KICK`) and writes
`--glass-input-x`, `-sx` and `-sy` under `is-liquid`: the field swings and stretches along
its swing. A password field shakes as one box with its eye (`.glass-field__control`). It
also replays the CSS condense of the `.glass-field__error` that `aria-errormessage` or
`aria-describedby` names. `initReveal` flips the input's `type` and the button's
`aria-pressed` and keeps the caret.

**Submit buttons.** `submit(el, work)` calls `work` only when the button is idle, so a second
press cannot send twice; it takes a function, not a promise, for that reason. It shows the ring
for `SUBMIT_BUSY_MIN` at least, and resolves to whether the work went well.

**Hold buttons.** `initHold` starts the time on a pointer or on Enter and Space, and drops it
when the pointer lifts, wanders `HOLD_SLACK` outside, or focus leaves. It cancels every click,
so a tap on a submit button sends nothing, and fires `glass:hold` when the time is up.

**Code fields.** `initCode` copies the input's value to the cells and remakes only the digits
that changed, so only they fall. A press picks the digit under it (the input's own letters are
not where the cells are), and typing clears `aria-invalid`.

**Range sliders.** `initRange` takes the press itself (`is-driven` turns the native thumbs'
pointer off): the nearest thumb goes to it, and of two in one place the one on the side the
pointer moves to. The thumbs follow their values on `SPRING_RANGE` and stretch with speed.

**Composer.** `initComposer` sends on Enter (`requestSubmit`; not while an input method
composes, not on a touch keyboard), turns the submit of a `.glass-composer` without `action`
into a cancelable `glass:send` (`{ value }`) and then empties the field. The field's height
rides `SPRING_COMPOSER_GROW` to what the text asks for (`wanted`), and the pixels it gains kick
`SPRING_COMPOSER_GIVE`, which stretches the glass from its bottom edge
(`--glass-composer-sx`, `-sy` under `is-liquid`); sending squashes it and plays the arrow
(`is-sending`).

**Command palettes.** `initCommand` keeps focus in the field and moves `aria-activedescendant`
over the rows of a `.glass-command`; a row stays while its text and `data-keywords` hold every
word typed. One `.glass-command__light` rides `SPRING_COMMAND_LIGHT` to the active row and
stretches with its speed, never past the last row (that would give the list a scrollbar), and
the list's height rides `SPRING_COMMAND_FIT` to its results. Picking fires a cancelable
`glass:select` (`{ value, item }`) and closes the dialog, whose field is emptied only after
`COMMAND_RESET`, when it is back in its button. `data-glass-shortcut` is one letter, with Command
or Control; it does nothing while another dialog is open.

**Date pickers.** `initDate` builds the month inside a `.glass-date` popover, which still opens
and closes it (a day carries `data-glass-close`). Days are `Date`s at midnight UTC, so a clock
change never skips one; only `today()` reads local time. `data-value` is the state: a pick writes
it and fires `glass:change` (`{ value }`), and a `MutationObserver` follows a page that sets it.
A new date replaces the popover's label, which is then split into letters again (`spellOut`).
Within a month only the tab stop moves; a new month replaces the `tbody`, and focus waits on the
panel meanwhile, or the popover would take the removed day for focus leaving.

**Live activities.** `initActivity` measures both faces of a `.glass-activity` at their natural
size (`is-liquid` off for the length of the reading), then springs the glass's width and height
(`SPRING_ACTIVITY_OPEN_W`, `_H`) while `--glass-activity-p` trades one face for the other; at
rest nothing is written inline, so new text resizes it. `LiquidGlass.activity(el, { open, for })`
opens it without taking focus, and `closeAfter` waits while the pointer or focus is on it. A
press outside closes only one the visitor opened.

**Steppers.** `initStepper` reads `data-min`, `data-max` and `data-step`, moves the value
on its `[data-glass-step]` buttons and the arrow keys, and fires `glass:change` (`{ value }`).
A change swaps the output for a rolling pair of spans and springs `--glass-stepper-roll` from
1 to 0 (`SPRING_STEPPER_ROLL`); a press past a limit adds `STEPPER_GIVE_PUSH` to the
velocity of the give spring (`SPRING_STEPPER_GIVE`), which wobbles the pill back. Holding a
button repeats it after `STEPPER_HOLD`, every `STEPPER_REPEAT`.

**Page controls.** `initPageControl` adds the worm and two springs for its ends. Travelling
right, the right end takes `SPRING_WORM_HEAD` and the left `SPRING_WORM_TAIL` (and the other
way round), so the head reaches out and the tail catches up. Clicks and the arrow keys
(one tab stop) move `aria-current` and fire `glass:change` (`{ index }`); a
`MutationObserver` follows `aria-current` moved from script, and a `ResizeObserver` places
the worm again when the layout changes.

**Badges.** `initBadge` watches a `.glass-badge` with a `MutationObserver`. Filled from empty,
it springs `--glass-badge` from 0 (`SPRING_BADGE_IN`); a new count kicks `--glass-badge-pop`
(`BADGE_POP_KICK`, `SPRING_BADGE_POP`); emptied, it sinks (`SPRING_BADGE_OUT`) before the
CSS `:empty` rule takes over.

**Context menus.** `initContext` opens `.glass-context__menu` on `contextmenu`, on a touch
held `CONTEXT_HOLD` without moving more than `CONTEXT_SLOP`, and on the menu key or Shift F10
(a `contextmenu` more than `CONTEXT_KEY_GAP` after the last press). It keeps the menu
`CONTEXT_MARGIN` inside the box, springs `--glass-context` (`SPRING_CONTEXT_OPEN`, closing
`SPRING_CONTEXT_CLOSE`), handles the arrow keys, Home, End, Enter, Space, Escape and Tab, fires
`glass:select` (`{ value, item }`) and closes on a press outside, a scroll, a resize or blur.

**Modals.** `initModal` takes every `dialog.glass-modal` but alerts, and watches its `open`
attribute. A centred modal (`initGrow`) finds its opener (`openerOf`: the one element that
names it in `data-dialog`, `commandfor` or `aria-controls`, else the button pressed within
`OPENER_GAP`, which one capturing `click` listener remembers). On open it adds `is-liquid`,
measures the panel at rest and springs two values from the button's box to the panel's
(`SPRING_MODAL_OPEN_X` and a slower `_Y`, so it lands like gel), writing
`--glass-modal-x/y/sx/sy`, corner radii divided by the scale (`-rx`, `-ry`) so the pill
stays round, and `--glass-modal-content`; the opener goes transparent meanwhile. On close it
springs back into the opener (`SPRING_MODAL_CLOSE`); an inline `transition-duration` of
`MODAL_RETURN` keeps the closing dialog rendered that long. With no opener the CSS entrance
plays.

**Sheets.** `initSheet` springs a `.glass-modal--sheet` up on open (`SPRING_SHEET`) and lets a
pointer drag it from the panel's padding, `.glass-modal__grabber` or `.glass-modal__header`
(never from a control). Above its top a drag goes through `rubberBand` (`SHEET_PULL`) and
part of the pull (`SHEET_BULGE`) becomes `--glass-sheet-bulge`, which the CSS turns into a
domed top edge; it jiggles back on `SPRING_SHEET_BULGE`. On release the position is projected
by `SHEET_PROJECT` seconds of velocity: past `SHEET_CLOSE_SHARE` of what shows, or a flick
over `SHEET_FLICK`, it leaves (`SPRING_SHEET_CLOSE`) and then calls `close()`; otherwise it
settles on the nearest detent. `.glass-modal--detents` adds a medium detent where
`SHEET_MEDIUM` of the viewport shows; a wheel down or focus below the fold opens it fully.

**Toolbars.** `initBud` watches the class of a `.glass-toolbar--bud` and springs `--glass-bud`
when `is-open` changes (`SPRING_BUD_OPEN`, `SPRING_BUD_CLOSE`), with `--glass-bud-neck` thick at
first, thinner as it leaves and 0 past `BUD_SNAP`; buttons whose `aria-controls` names the bud
toggle it and keep `aria-expanded`. `initCondense` adds `is-split` to a
`.glass-toolbar--condense` once its scroll container passes `CONDENSE_AT`, switches the
header's refraction off (`LiquidGlass.enable`, a microtask later so it also holds on a page
loaded scrolled) and springs `--glass-toolbar-l` and `-r` from half the header to each drop's
size (`SPRING_SPLIT`); at the top it springs back (`SPRING_JOIN`) and only then gives the
glass back to the header.

**Floating action buttons.** `initFab` toggles `is-open` on a `.glass-fab` (click, Escape, a
press outside, focus leaving) and fires `glass:select` (`{ item, index }`) when an action is
chosen. One spring per action, started `FAB_STAGGER_OPEN` apart from the nearest (closing,
`FAB_STAGGER_CLOSE` apart from the farthest), writes `--glass-fab-p` and `--glass-fab-o` on
that action; another writes `--glass-fab-turn` on the root for the trigger's icon. All run in
one `animate` loop, and `is-closing` keeps the actions visible until it rests.

**Reveal buttons.** `initReveal` opens a `.glass-btn--reveal` into its `__word` under the
pointer, a press or keyboard focus. It measures the word (`--glass-word`) each time it opens and
springs `--glass-reveal` from 0 to 1 (`SPRING_REVEAL_OPEN` overshoots a little, closing does
not), with `--glass-reveal-o` held to 0..1 for the gap and opacity; `is-liquid` hands the
widths to those values. A touch keeps the word for `REVEAL_TOUCH_HOLD` after the finger lifts.
Without spring physics it only toggles `is-revealed` and the CSS transition shows the word.

**Popups.** `createPopup` is a port of Liquid Glass UI's GlassPopup (MIT, credited in the
code) and drives the select, menu and popover. Each picks one of its three openings:

| Opening | Used by | Motion |
|---|---|---|
| `stretch` | `initSelect`, `initMenu` for `.glass-menu--stretch` | The list stretches out of the trigger on a neck, steps below |
| `grow` | `initMenu` for `.glass-menu` | The trigger's glass grows into the menu, each axis on its own spring (`GROW`) |
| `morph` | `initPopover` | The trigger's glass is thrown past the panel and settles; the label comes back letter by letter (`MORPH`, `spellOut`) |

`grow` and `morph` draw one rounded `__goo` element between the trigger's box and the panel's;
the trigger fades its label (`--glass-label`) and the panel rides inside the shape. Menus fire
`glass:select` ({ value, item, checked }); checkbox rows toggle and stay open, radio rows check
themselves in their group. A popover closes on `[data-glass-close]`, Escape and outside presses;
`data-from="top"` opens it downward from the trigger's top edge. While a popup closes it lets
presses through (`is-leaving`), so the trigger reopens it mid-way. `placePanel` opens a select
or menu list upward (`--up`) when it does not fit below; the room it measures is the viewport
narrowed by every ancestor that clips (`overflow` other than `visible`), so a list inside a
card that clips flips by the card's edges, not the window's.

The `stretch` opening draws the trigger and the list as one body while they move:

1. `stretchGeometry` computes the trigger's glass and the panel's from the springs `open`,
   `bridge` (the neck) and `recoil` (the jolts), with the `GOOEY` constants of the original.
2. `gooField` is the original shader's distance field: two rounded boxes joined by `melt`
   (a smooth minimum) whose softness peaks at the neck and fades as the bridge lets go.
3. `traceOutline` traces its zero line with marching squares into a path; `__goo`, a glass
   element masked to that path (an SVG `mask-image`, not `clip-path`: Chromium does not clip
   `backdrop-filter` by `clip-path` inside a rounded `overflow: hidden` ancestor), draws the
   body over the real page, with an SVG rim and an outside-only shadow. The trigger and the list hand it their glass
   (`is-melting`) and keep their content above it.
4. Closing replays the recorded opening backwards at `closeSpeed / openSpeed`. Opened or
   closed from the keyboard, it jumps to the end (`snap`), as the original does.

It stands down under reduced motion, the blocking preferences and `data-glass-liquid="off"`;
the list then fades in and out in CSS.

**Sweep.** `LiquidGlass.sweep({ change, work, from, control, colors })` is a port of Liquid Glass
UI's glass-sweep and of the wave's timeline from Distortion Waves (both MIT, notices in the
code). Once `work` resolves, `change` runs inside `document.startViewTransition`:

1. `waveFront` (the original timeline, line for line) places the front each frame: it gathers
   for `anticipation`, then travels on its own curve; a ring (`from: 'center'`) opens from under
   `control`, a front from a side is the bottom or left wave mirrored (`flipX`, `flipY`).
2. The old page is the transition's picture, held in front of the new one; `cut` masks it with
   a soft hole that follows the front's shape (`frontMask`: two rounded ends and a middle, or one
   circle), written each frame into a rule the engine owns.
3. `createWaveCanvas` paints the colour on the front and on the screen's edges per pixel, as the
   original shader's colour pass does, on a coarse grid drawn smoothed, then the edge line and
   the particles crisp. The canvas is a layer of the transition (`glass-sweep-band`).
4. `blur` stands in for the original lens: one backdrop blur on its own transition layer
   (`glass-sweep-blur`), as strong as the wave's energy and masked to fade ahead of and behind
   the front. The lens's bend is not drawn.

A press, a scroll or a key skips the transition; the wave goes on over the new page. It returns
false, and does nothing, under reduced motion, forced colours, `data-glass-liquid="off"`, a
hidden page, or a browser without view transitions.

**Search.** `LiquidGlass.search(el, { layers, onAction })` is a port of Liquid Glass UI's
GlassSearch and of the budding in its glass layer (`BUD`, the `budBody`, `budOut` and `budIn`
springs), all MIT and credited in the code.

1. It wraps the `.glass-search__row` in `__clip` and adds the drawn placeholder (it flows as a
   marquee when it does not fit), the completion, the results (`__line`, `__chips`, a
   `listbox`) and one `__drop` button per layer that fits (`SEARCH.bodyMin`, four at most). The
   input becomes a `combobox`.
2. Typing ranks every layer's `items` (`fold`, `rankItem`); a layer's `search` is called with
   an `AbortSignal` and joins when it settles. The best match completes the text.
3. The field's height rides a spring (`SEARCH.opening`, `SEARCH.closing`, mass and stiffness
   turned into `w` and `z` by `massSpring`); `__clip` follows a frame behind, so the results are
   cut by the glass, never faded.
4. Left empty `layersAfter` ms under focus or the pointer, the body pulls back and the droplets
   bud off one after another (`drawBuds`): the body and each droplet are melted into one
   distance field and traced by `paintGoo`, as the stretching popups are, while the field hands
   its glass to `__goo` (`is-melting`). Each button rides with its droplet
   (`--glass-drop-x`, `--glass-drop-size`, `--glass-drop-out`).

Typing while the droplets are out melts them back in first (`SEARCH.meltMs`). Under the
blocking preferences no body is drawn and the droplets are plain round buttons; under reduced
motion everything lands at once.

**Toasts.** `LiquidGlass.toast(title, options)` is a port of Liquid Glass UI's GlassToast with
its numbers (`TOAST_ARRIVE`, `TOAST_LEAVE`, `TOAST_HAZE`); the gather of the page towards a
new toast needs WebGL and is left out, as the original does without it.

1. `getToaster` builds one `.glass-toaster` region on first use (a manual popover, so it sits in
   the top layer) with its list and the open list's header; `configureToaster`
   (`LiquidGlass.toaster`) places it.
2. `t.layout` writes the measures the CSS mixes from pile to list (`--toast-index`,
   `--toast-offset`, `--toast-height`, `--toast-front-height`, `--toast-count`,
   `--toast-stack-height`, `--glass-toast-open`): the stack opens and closes as one transition.
3. A toast arrives by dropping `data-starting` for `data-arriving`: CSS runs the spring as a
   `linear()` easing from `springEasing`. It leaves with `data-ending`, keeping its place
   (`--glass-toast-index` and friends) while the others close up.
4. Timers pause while the stack is pointed at, focused or hidden. `toast.promise` shows a
   loading toast and turns it into its success or error in place (same `id`).

`maxVisible` toasts show at once; the rest wait in a queue. F6 brings the keyboard to the
stack, Escape closes the focused toast, a press on the pile opens it, a swipe sends a toast away.

## Modules

`core.js` holds the prelude (version, preference queries, `canRefract`), the refraction engine,
the springs, the shared maths (`clamp01`, `lerp`, `smoothstep`), the pointer sheen and the press,
and a registry. It creates `LiquidGlass` and puts what the modules share on
`LiquidGlass._core`, which is not a public API.

Each module is an IIFE that reads `_core`, keeps its own state, and then either registers a
selector (`C.register(selector, initElement)`) or adds a function to `LiquidGlass`
(`C.expose(name, fn)`):

| Module | Registers or exposes | Needs |
|---|---|---|
| `indicator.js` | `data-glass-indicator` containers, `.glass-tabs--minimize`, `select()` | core |
| `toggle.js` | `.glass-toggle` | core |
| `input.js` | `.glass-input`, `.glass-field__reveal`, `.glass-field__clear` | core |
| `code.js` | `.glass-code` | core |
| `upload.js` | `.glass-upload` | core |
| `composer.js` | `.glass-composer` | core |
| `radio.js` | `.glass-radio` | core |
| `slider.js` | `input.glass-slider` | core |
| `range.js` | `.glass-range` | core |
| `progress.js` | `.glass-progress` | core |
| `stepper.js` | `.glass-stepper` | core |
| `dock.js` | `.glass-dock` | core |
| `nav-bar.js` | `.glass-nav-bar` | core |
| `page-control.js` | `.glass-page-control` | core |
| `pagination.js` | `.glass-pagination` (its arrows) | core (`indicator.js` for the mark) |
| `reveal.js` | `.glass-btn--reveal` | core |
| `submit.js` | `submit()` | core |
| `hold.js` | `.glass-hold` | core |
| `tooltip.js` | `.glass-tooltip` | core |
| `fab.js` | `.glass-fab` | core |
| `badge.js` | `.glass-badge` | core |
| `banner.js` | `.glass-banner` | core |
| `context-menu.js` | `.glass-context` | core |
| `modal.js` | `.glass-modal` | core |
| `command.js` | `.glass-command` | core (`modal.js` for the grow) |
| `toolbar.js` | `.glass-toolbar--bud`, `.glass-toolbar--condense` | core |
| `popup.js` | Adds the liquid popup (`createPopup`, `createGoo`, `paintGoo`, `placePanel`, `dismissOutside`, `typeahead`...) to `_core` | core |
| `select.js` | `.glass-select` | popup |
| `menu.js` | `.glass-menu` | popup |
| `popover.js` | `.glass-popover` | popup |
| `date.js` | `.glass-date` | popup, popover |
| `sweep.js` | `sweep()` | core |
| `activity.js` | `.glass-activity`, `activity()` | core |
| `toast.js` | `toast()`, `toaster()` | core |
| `search.js` | `search()` | popup |

`init(root)` runs every registered selector on the root and its subtree, then `[data-refract]`,
the sheen and the press. The root counts: a page that initialises a `<dialog>` by itself
gets its behaviour too.
Auto-init waits for `DOMContentLoaded`, or one microtask when the document is already parsed,
so every module of the single file has registered first. A module that registers after
`init()` has run applies itself to the document straight away, so late `<script>` tags work.

The order in `MODULES` (`scripts/check-engine.mjs`) is the load order and the order of
`liquid-glass.js`.

## Public API

`LiquidGlass.init(root?)`, `select(container, itemOrIndex)`, `refract(el, overrides?)`,
`update(el, overrides)`, `refresh(el?)`, `enable(el, on)`, `detach(el)`, `reevaluate()`,
`sweep(options)`, `toast(title, options)` (with `.success`, `.info`, `.warning`, `.error`,
`.loading`, `.promise`, `.dismiss`), `toaster(options)`, `search(el, options)`,
`activity(el, options)`, `supported` (getter) and `version`. `select`, `sweep`, `toast`,
`toaster`, `activity` and `search` exist
only when their module is loaded. Each is documented by its docblock in its module.

## Invariants

- `liquid-glass.js` is exactly the modules joined; `check-engine.mjs` fails CI otherwise.
- A module only reaches another through `_core` or `LiquidGlass`, never a shared variable, so
  it runs the same alone and inside the single file.
- The engine only ever adds an inline `backdrop-filter`; removing it (`clearStyle`) must
  always leave a correct CSS fallback behind.
- Every blocking preference removes refraction, including changes after load.
- A map is never rebuilt on every frame: during a resize the old map is stretched and the
  exact one is rebuilt 140ms after the size settles (`onResize`).
- The map cache holds at most `MAP_CACHE_SIZE` entries (least recently used).

## Gotchas

- **Inline style beats the fallbacks.** The filter is set inline, so a stylesheet rule without
  `!important` cannot remove it. That is why the engine itself must stand down under every
  blocking preference, and why the snippets' accessibility blocks use `!important`.
- **Size zero.** Hidden elements (`display: none`, a closed `<dialog>`) measure zero and are
  skipped; the resize observer applies them when they appear.
- **Percentage radii.** `border-radius: 50%` is resolved against the shorter side
  (`radiusOf`).
- **Backdrop roots** limit what the filter can see; see
  [components.md](components.md#gotchas).
- **Touch devices** skip refraction by default for battery; `data-glass-refract="always"`
  opts in.
- **Inline motion styles.** While a spring runs the engine writes `scale`, `translate` and a
  reduced `transition` inline, and removes them when it rests. The indicator keeps an inline
  `transition` for paint properties only, so its CSS geometry transitions never fight the
  frames. A pressed control that is already positioned with `translate` only scales.
- **Sweep and view transition names.** For the length of a sweep every element of the page
  with a `view-transition-name` is marked `data-glass-sweep-unnamed` and loses it, so the page
  turns as one picture; `change` must have the new page there within 200ms
  (`SWEEP_FREEZE`), or the wave plays over the new page with no old one ahead of it.
- **The lens look** is never set while a blocking preference matches, so the solid fallbacks
  keep their fills.

## Related

- [components.md](components.md): the CSS side and the fallback contract.
- [../decisions.md](../decisions.md): D3 and D9.
