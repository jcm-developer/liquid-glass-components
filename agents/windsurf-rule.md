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
2. Never stack glass on glass; controls inside glass use flat fills. Flat controls (toggle, checkbox, radio, progress) sit inside a glass panel; controls with their own glass stand alone. One `--glass-control-height`, one `--glass-accent`, one `--glass-icon-size`
3. Low frost: `blur(8px) saturate(180%)` with the `-webkit-` prefix (2px when refraction runs); never 20px+
4. Specular light from two inset rims (`--glass-shadow-rim`), not a `::before` mask border. `--glass-bg` and `--glass-shadow-rim` exist only on glass elements: give a custom glass root `data-glass` (or `glass-surface`)
5. Real refraction via `data-refract` + `liquid-glass.js` (Chromium only); components must work without it
6. Include ALL fallbacks: reduced transparency, increased contrast, reduced motion, forced colours, with `backdrop-filter: none !important`; focus rings only on `:focus-visible`, set on each focusable part (text fields widen or brighten instead)
7. Pressed controls grow; selections slide; `linear()` springs over 600ms; exits quicker (`--glass-duration-exit`), no bounce
8. Weight 500+, 16px body text on glass
9. At most 3 glass surfaces visible on mobile
10. Never use `will-change: backdrop-filter` or animate `backdrop-filter`
11. Snippets are references: keep class names, ARIA and `data-*` hooks; replace example labels, links and icons with the project's own and use its framework
12. Website header: `glass-toolbar--fixed`; `glass-nav-bar` is an app screen bar, not a website header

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
