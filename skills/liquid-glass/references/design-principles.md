# Liquid Glass design principles

> Reference for AI agents. Read when generating Liquid Glass components. The rules themselves
> are in `../SKILL.md`; this file explains the optics behind them.

## What Liquid Glass is

Liquid Glass is the interface material Apple introduced at WWDC 2025. It behaves like a thin,
curved piece of glass floating above content: it bends what is behind it at its edges, catches
light on its rims, and reacts to touch as if it were fluid.

## Layer hierarchy

| Layer | Material | Examples |
|---|---|---|
| Navigation and controls (top) | Liquid Glass | Tab bars, toolbars, sidebars, docks, popovers, sheets, modals, toasts, floating buttons |
| Content (bottom) | Opaque or plain | Articles, cards in a feed, lists, tables |
| Transitional | Glass while interacting | Switch and slider thumbs while held |

Pick components by role, not by name: a website header is a toolbar on the chrome layer;
the navigation bar is the top bar of an app screen. The chooser is in `../SKILL.md`.

## Optical properties and their web equivalents

| Property | What happens | On the web |
|---|---|---|
| Refraction | The backdrop bends toward the centre near the bezel, most at the rim | SVG `feDisplacementMap` in `backdrop-filter: url()` (`liquid-glass.js`), with a quarter-circle bezel profile |
| Chromatic dispersion | A faint colour fringe at the very edge | Three displacement passes, one per colour channel |
| Clarity | The backdrop stays readable through the surface | Low frost: 2px with refraction, 8px without |
| Specular highlights | Bright rims where light enters and exits the glass | Two inset shadows (`--glass-shadow-rim`) plus a pointer sheen |
| Adaptive tint | The surface takes on what is behind it | `saturate(180%)` on the backdrop and a faint tint |
| Fluidity | Controls swell, stretch and settle like gel | `linear()` springs in CSS; damped springs in `liquid-glass.js` for the press wobble and the indicator lens |

## Variants

| Variant | Tint | Frost | Use |
|---|---|---|---|
| Regular | `0.08` (dark scheme), `0.42` (light scheme) | 2px refracted, 8px fallback | Bars, sidebars, popovers, sheets |
| Clear | `0.02` | Same | Controls over photos, video and maps |
| Prominent | Accent at `0.7` (`--glass-tint-prominent`) | Same | The single primary action |

## The 35% rule

For the clear variant over bright media, add a `rgba(0, 0, 0, 0.35)` dimming layer behind
the control so its content keeps WCAG AA contrast.

## Concentric geometry

```
Inner radius = Outer radius - Padding
```

## One family

Apple's controls read as one set because they share one height, one tint and one symbol
scale. On the web the same comes from shared tokens: `--glass-control-height` (48px, a pill)
for buttons, fields and triggers; `--glass-accent` for every prominent and selected state
and for focus; `--glass-icon-size` (20px) for icons in controls, 24px in tab bars.

Whether a control stands alone follows from the material. A control with glass of its own
(a button, a segmented control, a chip) floats on the content by itself; putting it in a
panel would be glass on glass. A control that is a flat fill (a switch, a checkbox, a
progress bar) has nothing to read against on bare content, so it always sits in a panel,
as in a Settings list.

## Focus

Focus is drawn only when the keyboard put it there (`:focus-visible`), as a soft halo in the
accent colour, the way the system draws it; increased contrast makes it a hard white and black
ring. A click never draws a ring. A text field, which the browser treats as keyboard focus even
when clicked, shows focus the way the system does: the field widens or its glass and rim
brighten.

## Schemes

- **Dark scheme** (default): glass over dark or colourful content. White text, low tint.
- **Light scheme**: glass over light content. Dark text, denser white tint, stronger rims.

Choose the scheme by what is behind the glass, not by the visitor's OS or only the page
theme: pin `data-glass-scheme` on `<html>`, and on any area whose backdrop differs. On a flat
white or single-colour page glass has nothing to refract or frost; use the light scheme on
chrome that floats over scrolling content, a solid surface where nothing moves under it, and
ask before adding a backdrop the design did not have (`SKILL.md`, Schemes).

## Sources

- [Apple Developer: Liquid Glass](https://developer.apple.com/documentation/technologyoverviews/liquid-glass)
- [HIG: Materials](https://developer.apple.com/design/human-interface-guidelines/materials)
- [WWDC25 Session 219](https://developer.apple.com/videos/play/wwdc2025/219/)
