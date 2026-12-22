## Liquid Glass Components

This project uses Liquid Glass Components (v3.1.0), a design system that implements Apple's
Liquid Glass material on the web. The skill is installed at `.agents/skills/liquid-glass/`;
its `SKILL.md` holds the component chooser and the full rules.

### Key rules

1. **Layer separation.** Glass belongs ONLY to the navigation/chrome layer (tab bars,
   toolbars, sidebars, docks, modals, popovers, toasts, floating buttons). NEVER on content
   (articles, feeds, table cells).
2. **No glass on glass.** Controls inside a glass surface use flat fills
   (`.glass-btn--plain`, `var(--glass-fill)`). Flat controls (toggle, checkbox, radio,
   progress, spinner) sit inside a glass panel; controls with their own glass stand alone. Use one
   `--glass-control-height`, one `--glass-accent` and one `--glass-icon-size`. Concentric radii:
   inner radius = outer radius minus the padding between them.
3. **The material:** low frost (2px with refraction, 8px without), a faint tint, two specular
   rims (`--glass-shadow-rim`). Never a heavy blur of 20px or more. `--glass-bg` and
   `--glass-shadow-rim` exist only on glass elements: give a custom glass root `data-glass` (or
   the `glass-surface` class).
4. **Refraction is an enhancement.** Add `data-refract` and load `liquid-glass.js`; it only
   renders in Chromium on desktop. Components must look complete without it.
5. **Accessibility required** in every component:
   - `prefers-reduced-transparency: reduce`: solid background, `backdrop-filter: none !important`
   - `prefers-contrast: more`: solid background, 2px outline, no shadows
   - `prefers-reduced-motion: reduce`: no transitions or animations
   - `forced-colors: active`: system colours (Canvas, CanvasText, ButtonFace)
   - Focus rings only on `:focus-visible`, set on each focusable part; a text field shows
     focus by widening or brightening, not with a ring
6. **Interaction:** pressed controls grow (`--glass-press-scale`); selections slide; springs
   use `--glass-easing-spring` over 600ms; exits are quicker (`--glass-duration-exit`, no
   bounce).
7. **Performance:** at most 3 glass surfaces visible at once on mobile. Never
   `will-change: backdrop-filter`; never animate `backdrop-filter`.
8. **Typography:** weight 500 or more on glass; 16px body, 14px metadata; no
   `mix-blend-mode` on text.
9. Always pair `-webkit-backdrop-filter` with `backdrop-filter`.
10. **Snippets are references, not templates.** Keep their class names, ARIA attributes and
    `data-*` hooks; replace the example labels, links and icons with the project's own, write
    the markup in the project's framework, and extend a component with new BEM elements in
    the same style when it lacks something.

### Choosing a component

`SKILL.md` has the full chooser. The choices most often got wrong:

- Website header: `glass-toolbar--fixed`. An app screen bar with a back button and a
  collapsing large title: `glass-nav-bar`, never a website header.
- Bottom navigation: `glass-tab-bar` made of links with `aria-current="page"`; `role="tab"`
  only when it switches tab panels in place.
- A question that must be answered (confirm a delete): `glass-modal--alert` with
  `role="alertdialog"`. A list of actions from the bottom: a sheet with
  `glass-modal__actions--stack`.
- Two to five views in place: `glass-segmented`. Filters: `glass-chip`.
- A wait: `glass-progress` with a known amount, `glass-spinner` without; never both.
- Some components are JavaScript APIs, not markup: `LiquidGlass.toast()` for messages
  (`LiquidGlass.toaster()` sets where they stand), `LiquidGlass.search(el, { layers })` for a
  search over several kinds of thing, `LiquidGlass.sweep()` for the one press that changes
  the whole screen.
- Anything else on the chrome layer: `.glass-surface`, or `data-glass` on your own root.
- Inside a dialog, popover, panel, toolbar or sidebar, inputs, selects, menu and popover
  buttons, segmented controls and steppers turn flat by themselves, and their lists and
  tooltips near solid: leave `data-refract` off them. Keep `glass-search` outside glass.

### Backdrop and refraction

- Glass follows what is behind it: the default scheme suits dark or colourful backdrops and
  otherwise follows the OS. Pin `data-glass-scheme="dark"` or `"light"` on `<html>` from what
  the page really shows (and on any area whose backdrop differs), next to the site's own
  theme class.
- On a flat white or single-colour page use the light scheme and keep glass to chrome that
  floats over scrolling content; where nothing moves under it, use a solid surface. Ask
  before adding a wallpaper or photos just to show off the glass.
- Clear glass over bright photos or video gets a `rgba(0, 0, 0, 0.35)` dimming layer behind
  the control.
- Refraction cannot see past an ancestor with `opacity` below 1, `filter`, `mask`,
  `clip-path` or its own `backdrop-filter`: keep glass outside such containers.

### Where the files are

Before writing a component:

1. Read `.agents/skills/liquid-glass/SKILL.md`: the component chooser and the full rules.
2. Find the component in `.agents/skills/liquid-glass/snippets/catalog.json`: `css` lists its
   stylesheets, `js` the engine modules its animated copy uses, `usage` its example files in
   `snippets/usage/`.
3. Read its stylesheet (example markup in the top docblock) and its `usage` files.
4. Copy `.agents/skills/liquid-glass/snippets/tokens.css` into the project's styles first: it
   holds every `--glass-*` custom property, the schemes (`data-glass-scheme="dark|light"`)
   and the accessibility overrides. Then copy the component's stylesheets and, for
   refraction and behaviours, `snippets/liquid-glass.js`. `snippets/glass-surface.css` is the
   base for custom glass elements. Never hand-write the material.
5. In React, Vue, Svelte or another framework, read
   `.agents/skills/liquid-glass/references/frameworks.md`: the engine needs
   `LiquidGlass.init(root)` after mount and owns the ARIA state it changes.

The components need no build step: they are plain CSS plus one optional, dependency-free
JavaScript file, so they fit whatever build the project already has.

### Before you finish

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
