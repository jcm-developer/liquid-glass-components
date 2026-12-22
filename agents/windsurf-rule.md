---
trigger: model-decision
description: Liquid Glass design system rules for refractive, accessible glass UI components with low frost, specular rims and CSS springs.
---

# Liquid Glass design rules (v3.1.0)

## When to apply
Apply when creating navigation bars, tab bars, toolbars, sidebars, docks, modals, popovers,
toasts, floating buttons, switches, sliders or any chrome/control element with a glass look.

## Core rules
1. Glass belongs ONLY to the navigation/chrome layer, never content
2. Never stack glass on glass; controls inside glass use flat fills. Flat controls (toggle, checkbox, radio, progress, spinner) sit inside a glass panel; controls with their own glass stand alone. One `--glass-control-height`, one `--glass-accent`, one `--glass-icon-size`. Concentric radii: inner radius = outer radius minus padding
3. Low frost: `blur(8px) saturate(180%)` with the `-webkit-` prefix (2px when refraction runs); never 20px+
4. Specular light from two inset rims (`--glass-shadow-rim`), not a `::before` mask border. `--glass-bg` and `--glass-shadow-rim` exist only on glass elements: give a custom glass root `data-glass` (or `glass-surface`)
5. Real refraction via `data-refract` + `liquid-glass.js` (Chromium only); components must work without it
6. Include ALL fallbacks: `prefers-reduced-transparency: reduce`, `prefers-contrast: more`, `prefers-reduced-motion: reduce` and `forced-colors: active`, with `backdrop-filter: none !important`; focus rings only on `:focus-visible`, set on each focusable part (text fields widen or brighten instead)
7. Pressed controls grow (`--glass-press-scale`); selections slide; `linear()` springs over 600ms; exits quicker (`--glass-duration-exit`), no bounce
8. Weight 500+, 16px body text on glass
9. At most 3 glass surfaces visible on mobile
10. Never use `will-change: backdrop-filter` or animate `backdrop-filter`
11. Snippets are references: keep class names, ARIA and `data-*` hooks; replace example labels, links and icons with the project's own and use its framework

## Choosing a component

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

## Backdrop and refraction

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

## Where the files are

The skill is installed at `.windsurf/skills/liquid-glass/`. Before writing a component:

1. Read `.windsurf/skills/liquid-glass/SKILL.md`: the component chooser and the full rules.
2. Find the component in `snippets/catalog.json` there: `css` lists its stylesheets, `js` the
   engine modules its animated copy uses, `usage` its example files in `snippets/usage/`.
3. Read its stylesheet (example markup in the top docblock) and its `usage` files.
4. Copy `snippets/tokens.css` into the project's styles first, then the component's
   stylesheets and, for refraction and behaviours, `snippets/liquid-glass.js`. Never
   hand-write the material.
5. In React, Vue, Svelte or another framework, read `references/frameworks.md` there: the
   engine needs `LiquidGlass.init(root)` after mount and owns the ARIA state it changes.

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
