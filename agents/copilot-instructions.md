---
description: "Liquid Glass design system for refractive, accessible glass UI components"
applyTo: "**/*.css, **/*.html, **/*.tsx, **/*.jsx, **/*.vue, **/*.svelte"
---

# Liquid Glass component guidelines (v3.1.0)

When generating UI components with a glass aesthetic:

## Rules
1. Low frost: `backdrop-filter: blur(8px) saturate(180%)` with the `-webkit-` prefix; never 20px+
2. Specular light from two inset rim shadows (`var(--glass-shadow-rim)`), not a `::before` mask border. `--glass-bg` and `--glass-shadow-rim` exist only on glass elements: give a custom glass root `data-glass` (or `glass-surface`)
3. Real refraction: add `data-refract` and load `liquid-glass.js` (Chromium only); the component must look complete without it
4. Glass ONLY on the navigation layer (tab bars, toolbars, sidebars, docks, modals, popovers, toasts, floating buttons), never on content
5. Never stack glass on glass; controls inside glass use flat fills (`.glass-btn--plain`). Flat controls (toggle, checkbox, radio, progress) sit inside a glass panel; controls with their own glass stand alone. One `--glass-control-height`, one `--glass-accent`, one `--glass-icon-size`
6. Include accessibility fallbacks for:
   - `prefers-reduced-transparency: reduce` (with `backdrop-filter: none !important`)
   - `prefers-reduced-motion: reduce`
   - `prefers-contrast: more`
   - `forced-colors: active`
   - Focus rings only on `:focus-visible`, set on each focusable part; text fields show focus by widening or brightening, not a ring
7. Pressed controls grow (`var(--glass-press-scale)`); selections slide; `linear()` springs over 600ms; exits quicker (`--glass-duration-exit`), no bounce
8. Min font-weight 500 on glass surfaces
9. At most 3 glass surfaces visible on a mobile viewport
10. Never use `will-change: backdrop-filter` (causes iOS crashes) or animate `backdrop-filter`
11. Never use `border-image` with `border-radius` (incompatible per spec)
12. Never use `mix-blend-mode` on text over glass
13. Snippets are references, not templates: keep class names, ARIA and `data-*` hooks; replace example labels, links and icons with the project's own and write the markup in the project's framework
14. Website header: `glass-toolbar--fixed`; `glass-nav-bar` is an app screen bar (back button, collapsing title), not a website header

## Where the files are

The skill is installed at `.github/skills/liquid-glass/`. Before writing a component:

1. Read `.github/skills/liquid-glass/SKILL.md`: the component chooser and the full rules.
2. Find the component in `snippets/catalog.json` there: `css` lists its stylesheets, `js` the
   engine modules its animated copy uses, `usage` its example files in `snippets/usage/`.
3. Read its stylesheet (example markup in the top docblock) and its `usage` files.
4. Copy `snippets/tokens.css` into the project's styles first, then the component's
   stylesheets and, for refraction and behaviours, `snippets/liquid-glass.js`. Never
   hand-write the material.
5. In React, Vue, Svelte or another framework, read `references/frameworks.md` there: the
   engine needs `LiquidGlass.init(root)` after mount and owns the ARIA state it changes.
