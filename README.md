<div align="center">

<a href="https://jcm-developer.github.io/liquid-glass-components/">
  <img src=".github/assets/banner.png" alt="Liquid Glass Components: a glass lens refracting a striped wallpaper next to a glass segmented control, settings card and tab bar" width="100%">
</a>

<h3>Liquid Glass for the web, inspired by Apple's design language.</h3>

<p>Real refraction, specular light and spring motion in copy-paste CSS components,<br>plus an AI skill that teaches your coding agent to use them right.</p>

[![Live demo](https://img.shields.io/badge/live_demo-open-7c5cff?style=flat-square)](https://jcm-developer.github.io/liquid-glass-components/)
[![MIT License](https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square)](LICENSE)
[![Version](https://img.shields.io/badge/version-3.1.0-4f7cff?style=flat-square)](docs/operations.md#versioning)
[![Components](https://img.shields.io/badge/components-43-19c6e6?style=flat-square)](#basic-components)
[![Dependencies](https://img.shields.io/badge/dependencies-0-ff6fae?style=flat-square)](#quick-start)
[![CI](https://img.shields.io/github/actions/workflow/status/jcm-developer/liquid-glass-components/ci.yml?branch=main&label=docs%20check&style=flat-square)](.github/workflows/ci.yml)

**[Live demo](https://jcm-developer.github.io/liquid-glass-components/)** ·
[Components](#components) ·
[Quick start](#quick-start) ·
[AI skill](#install-as-an-ai-skill) ·
[Playground](https://jcm-developer.github.io/liquid-glass-components/#playground)

</div>

<br>

## Why Liquid Glass Components

Most "glassmorphism" on the web is a blurred, semi-transparent box. Liquid Glass is a
different material: it **bends** what is behind it at the edges, catches light on both sides
of the bezel and reacts to touch. This project reproduces that material with web standards
only, and keeps every component usable when the effect is not available.

<table>
  <tr>
    <td width="33%" valign="top">
      <h4>Real refraction</h4>
      An SVG displacement map generated from each element's own shape bends the backdrop at
      the bezel like a lens, with a faint chromatic fringe.
    </td>
    <td width="33%" valign="top">
      <h4>The actual material</h4>
      Low frost, two specular rims and a pointer-reactive sheen, instead of a heavy frosted
      blur that hides the content.
    </td>
    <td width="33%" valign="top">
      <h4>Fluid interaction</h4>
      Pressed controls swell, switch and slider thumbs turn into lenses, selections slide and
      stretch on native CSS <code>linear()</code> springs.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>Accessible by default</h4>
      Reduced transparency, increased contrast, reduced motion and forced colours fallbacks
      in every component, plus WCAG AA text.
    </td>
    <td valign="top">
      <h4>Zero dependencies</h4>
      Plain CSS and one optional vanilla JavaScript file. No framework, no bundler, no build
      step. Copy, paste, ship.
    </td>
    <td valign="top">
      <h4>AI-ready</h4>
      Installs as a skill for Claude Code, Cursor, Copilot, Codex, Gemini CLI and Windsurf,
      so your agent writes glass that follows the rules.
    </td>
  </tr>
</table>

## Components

Every component lives on the chrome layer: the bars, controls and overlays that float above
content. Try them on the [live demo](https://jcm-developer.github.io/liquid-glass-components/#components).
Rows marked "not on the demo yet" ship in the skill but are left out of the demo and the count.
For whole screens that combine them (a website shell, an app screen, a settings sheet), see
[`skills/liquid-glass/examples/`](skills/liquid-glass/examples/).

### Basic components

One piece with one job, in a plain version and in richer ones.

| Component | File | Highlights |
|---|---|---|
| Button | `glass-button.css` | Regular, prominent, small and plain variants |
| Icon Button | `glass-button.css` | Round icon action, one control tall (48px) |
| Reveal Button | `glass-button.css` | An icon that opens into its word under the pointer, a press or focus |
| Submit Button | `glass-submit.css` | Draws into a drop with a running ring while it works, then opens again with a tick, or shakes |
| Hold Button | `glass-hold.css` | Confirms by being held: the glass fills, and runs back if you let go |
| Floating Action Button | `glass-fab.css` | A round button whose actions bud off upward as a chain of droplets |
| Input | `glass-input.css` | Text field with label, hint and error; a wrong entry shakes it like gel |
| Password | `glass-input.css` | The same field with an eye that opens like a drop |
| Code Field | `glass-code.css` | One-time code: each digit drops into its cell, and a wrong code shakes them one after another |
| Textarea | `glass-input.css` | Several lines; `--grow` makes it as tall as its text |
| Search Bar | `glass-input.css` | A plain search field: an icon, and a clear button that wells up as you type |
| Live Search | `glass-search.css` | Looks in several layers; they bud off its end as droplets, and it grows into its results |
| File Upload | `glass-upload.css` | A well that swells under dragged files and lists what fell in; a native file input |
| Select | `glass-select.css` | List that stretches out of its button on a liquid neck |
| Date Picker | `glass-date.css` | The button unfolds into a month grid; months slide, the chosen day wells up like a drop |
| Segmented Control | `glass-segmented.css` | Selection that slides and stretches |
| Checkbox | `glass-checkbox.css` | Native checkbox whose fill wells up as a drop while the tick draws itself |
| Radio | `glass-radio.css` | Native radio whose fill flows from the old choice to the new one |
| Toggle | `glass-toggle.css` | Thumb that becomes a lens while pressed |
| Chip | `glass-chip.css` | Filter chip that floods with colour from the point you pressed |
| Slider | `glass-slider.css` | Capsule thumb that becomes a lens while dragged |
| Range Slider | `glass-range.css` | A lowest and a highest value on one track; the thumbs fuse like drops when they meet |
| Stepper | `glass-stepper.css` | Minus, value and plus in one pill; the number rolls and the pill gives at its limit |
| Tabs | `glass-tab-bar.css` | Text tabs whose mark slides, with panels that come in from their side (`--inline`) |
| Breadcrumb | `glass-breadcrumb.css` | The path in one pill; the steps in the middle fold to dots and open into their word |
| Pagination | `glass-pagination.css` | Page numbers whose mark slides like a drop and can be dragged; arrows at both ends |
| Page Control | `glass-page-control.css` | Carousel dots whose current dot travels like a worm |
| Menu | `glass-menu.css` | The button's glass grows into the menu: shortcuts, checkbox and radio rows |
| Context Menu | `glass-context-menu.css` | Right click or a long press lifts the target and the menu wells up from that point |
| Popover | `glass-popover.css` | The button unfolds into a panel; its label returns letter by letter |
| Modal | `glass-modal.css` | Centred dialog on the native `<dialog>` that grows out of its button |
| Tooltip | `glass-tooltip.css` | A text tip that buds off its trigger as a droplet, on hover and focus |
| Alert | `glass-modal.css` | Pops in and refuses a press outside with a wobble; stacked actions make an action sheet |
| Sheet | `glass-modal.css` | Panel that rises from the bottom edge and drags between detents (`glass-modal--sheet`) |
| Sweep | `glass-sweep.css` | The page turns behind a wave of colour, from a button or an edge (not on the demo yet) |
| Toast | `glass-toast.css` | Arrives on a spring, piles up, opens into a list; swipe to dismiss |
| Banner | `glass-banner.css` | A message that stays in the page, with an action; dismissed, it draws into its button |
| Badge | `glass-badge.css` | A count that buds off its control, pops on each change and sinks back when cleared |
| Progress | `glass-progress.css` | Bar whose fill surges like liquid in a tube; a running drop while the amount is unknown |
| Spinner | `glass-spinner.css` | A drop that runs around a ring, stretching and gathering |
| Skeleton | `glass-skeleton.css` | The shape of what is coming, with one light flowing through it |
| Card | `glass-surface.css` | The base glass as a padded panel, or as any shape of your own |
| Avatar | `glass-avatar.css` | A photo or initials with a status dot; a group overlaps like drops and parts on hover |
| Accordion | `glass-accordion.css` | Native `<details>` in one glass that stretches to hold each answer |

### Compositions

Several pieces working as one, for a whole part of a page.

| Composition | File | Highlights |
|---|---|---|
| Navigation Bar | `glass-nav-bar.css` | Glass button groups, a large title that collapses on scroll (not on the demo yet) |
| Tab Bar | `glass-tab-bar.css` | Icon and label tabs; the indicator magnifies what it crosses, and `--minimize` shrinks the bar on scroll (not on the demo yet) |
| Sidebar | `glass-sidebar.css` | Navigation whose indicator trails like gel; `--rail` opens from icons into words (not on the demo yet) |
| Dock | `glass-dock.css` | Proximity magnification (not on the demo yet) |
| Composer | `glass-composer.css` | Message field that grows like gel, with attach, suggestions and a send button that wells up once there is text (not on the demo yet) |
| Toolbar | `glass-toolbar.css` | Floating pill of tools that buds contextual tools; a header that splits in two on scroll (not on the demo yet) |
| Command Palette | `glass-command.css` | ⌘K dialog that filters grouped commands from the keyboard; it grows from its button and springs to its results (not on the demo yet) |
| Live Activity | `glass-activity.css` | A pill at the top with something under way; it swells into its details, or opens for a moment when there is news (not on the demo yet) |
| Settings List | `glass-list.css` | Grouped rows in one panel: a value, a switch or a chevron; a pressed row lights up from the press point (not on the demo yet) |

## Quick start

1. Copy `skills/liquid-glass/snippets/tokens.css` and the component files you need, or
   `liquid-glass.css`, which holds the tokens and every component in one file.
2. Optionally copy `liquid-glass.js` for refraction and behaviours, or only the modules you
   use from `snippets/js/` (`core.js` first, see below).
3. Use the markup from the docblock at the top of each CSS file.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="glass-tab-bar.css">
<script src="liquid-glass.js" defer></script>

<nav class="glass-tabs" aria-label="Main" data-refract>
  <a class="glass-tabs__tab" href="/" aria-current="page">
    <span class="glass-tabs__label">Home</span>
  </a>
  <a class="glass-tabs__tab" href="/search">
    <span class="glass-tabs__label">Search</span>
  </a>
</nav>
```

`data-refract` opts an element into refraction. Glass needs something to look through: place
it over photos, video, wallpapers or scrolling content.

<!-- engine-sizes:start -->
`liquid-glass.js` (355.7 KB, 95.0 KB gzipped) holds every behaviour. To ship less, load
`js/core.js` (refraction, springs, press) and then only the modules you use, in this order:
`indicator`, `toggle`, `input`, `code`, `upload`, `composer`, `radio`, `slider`, `range`, `progress`, `stepper`, `dock`, `nav-bar`, `page-control`, `pagination`, `reveal`, `submit`, `hold`, `tooltip`, `fab`, `badge`, `banner`, `context-menu`, `modal`, `command`, `toolbar`, `popup`, `select`, `menu`, `popover`, `date`, `sweep`, `activity`, `toast`, `search`. The select, menus, popover and search also need
`popup.js` before them.

```html
<script src="js/core.js" defer></script>
<script src="js/indicator.js" defer></script>
```

Sizes at v3.1.0, unminified and gzipped:

| Module | Size | Gzip | Needed by |
|---|---|---|---|
| `core.js` | 36.3 KB | 12.0 KB | Everything: refraction, springs, the liquid press |
| `indicator.js` | 17.5 KB | 5.6 KB | Segmented Control, Tabs, Pagination, Tab Bar, Sidebar |
| `toggle.js` | 1.1 KB | 0.6 KB | Toggle, Settings List |
| `input.js` | 5.2 KB | 2.0 KB | Input, Password, Textarea, Search Bar |
| `code.js` | 3.5 KB | 1.4 KB | Code Field |
| `upload.js` | 2.5 KB | 1.1 KB | File Upload |
| `composer.js` | 5.9 KB | 2.3 KB | Composer |
| `radio.js` | 4.3 KB | 1.7 KB | Radio |
| `slider.js` | 1.3 KB | 0.7 KB | Slider |
| `range.js` | 7.9 KB | 2.9 KB | Range Slider |
| `progress.js` | 3.1 KB | 1.3 KB | Progress, Live Activity |
| `stepper.js` | 6.1 KB | 2.3 KB | Stepper |
| `dock.js` | 2.3 KB | 1.0 KB | Dock |
| `nav-bar.js` | 1.7 KB | 0.8 KB | Navigation Bar |
| `page-control.js` | 5.1 KB | 2.0 KB | Page Control |
| `pagination.js` | 1.6 KB | 0.8 KB | Pagination |
| `reveal.js` | 3.5 KB | 1.4 KB | Reveal Button |
| `submit.js` | 3.1 KB | 1.3 KB | Submit Button |
| `hold.js` | 4.5 KB | 1.7 KB | Hold Button |
| `tooltip.js` | 4.7 KB | 1.8 KB | Tooltip |
| `fab.js` | 5.1 KB | 2.0 KB | Floating Action Button |
| `badge.js` | 3.1 KB | 1.3 KB | Badge |
| `banner.js` | 1.8 KB | 0.8 KB | Banner |
| `context-menu.js` | 9.0 KB | 2.9 KB | Context Menu |
| `modal.js` | 13.8 KB | 4.5 KB | Modal, Sheet, Command Palette |
| `command.js` | 9.6 KB | 3.4 KB | Command Palette |
| `toolbar.js` | 6.4 KB | 2.3 KB | Toolbar |
| `popup.js` | 44.7 KB | 13.6 KB | Live Search, Select, Date Picker, Menu, Popover |
| `select.js` | 6.1 KB | 1.9 KB | Select |
| `menu.js` | 6.0 KB | 2.0 KB | Menu |
| `popover.js` | 3.1 KB | 1.2 KB | Date Picker, Popover |
| `date.js` | 12.3 KB | 4.2 KB | Date Picker |
| `sweep.js` | 49.1 KB | 15.5 KB | Sweep |
| `activity.js` | 6.0 KB | 2.2 KB | Live Activity |
| `toast.js` | 27.5 KB | 8.2 KB | Toast |
| `search.js` | 30.8 KB | 9.5 KB | Live Search |
| `liquid-glass.js` | 355.7 KB | 95.0 KB | All of the above in one file |
<!-- engine-sizes:end -->

> [!TIP]
> Glass belongs on the chrome layer only, and never on top of other glass. Controls inside a
> glass surface are flat fills. The skill enforces both rules for your agent.

## Install as an AI skill

### Universal prompt

Copy this prompt into any AI coding agent:

```
Install the "liquid-glass" skill from https://github.com/jcm-developer/liquid-glass-components and use it in this project.

1. Detect which agent/environment you are (Claude Code, Cursor, Codex, Gemini CLI, Windsurf, Copilot) and choose the corresponding installation method from the repo's README.
2. Copy the `skills/liquid-glass` folder to the appropriate skills/rules location for your agent (project-level unless told otherwise). If your agent uses a proprietary format (.mdc, .instructions.md, AGENTS.md), use the corresponding adapter from the `agents/` folder; if that file already exists, append the adapter to it instead of replacing it.
3. Read SKILL.md and `snippets/catalog.json`, then only the stylesheets and `usage/` files of the components you build (and `references/frameworks.md` in a framework project). Never read `liquid-glass.css` or `liquid-glass.js`: they are generated bundles of the same files.
4. Review the current project stack (framework, styling system, existing tokens) and integrate the skill's tokens without breaking existing styles.
5. Confirm the installation path and give me a 3-line summary of the main rules.
6. Then ask me which component I want to create or restyle first with Liquid Glass.

Always respect: WCAG AA contrast (≥4.5:1), all four fallbacks (prefers-reduced-transparency, prefers-contrast: more, prefers-reduced-motion, forced-colors), refraction as an enhancement (components look right without liquid-glass.js), no glass on content layer, no glass on glass, min font-weight 500 on glass, at most 3 glass surfaces visible at once on mobile.
```

### By agent

<details>
<summary><strong>Claude Code</strong></summary>

```bash
# Option A: npx skills (recommended)
npx skills add jcm-developer/liquid-glass-components

# Option B: Manual clone
git clone https://github.com/jcm-developer/liquid-glass-components /tmp/lgc
mkdir -p .claude/skills
cp -r /tmp/lgc/skills/liquid-glass .claude/skills/
rm -rf /tmp/lgc
```

Skill location: `.claude/skills/liquid-glass/SKILL.md`
</details>

<details>
<summary><strong>Cursor</strong></summary>

```bash
# Copy the skill and the Cursor rule that points to it
git clone https://github.com/jcm-developer/liquid-glass-components /tmp/lgc
mkdir -p .cursor/skills .cursor/rules
cp -r /tmp/lgc/skills/liquid-glass .cursor/skills/
cp /tmp/lgc/agents/cursor-rule.mdc .cursor/rules/liquid-glass.mdc
rm -rf /tmp/lgc

# Or paste the "Any agent" prompt into Cursor's agent
```
</details>

<details>
<summary><strong>GitHub Copilot</strong></summary>

```bash
# Copy the skill and the Copilot instructions that point to it
git clone https://github.com/jcm-developer/liquid-glass-components /tmp/lgc
mkdir -p .github/skills .github/instructions
cp -r /tmp/lgc/skills/liquid-glass .github/skills/
cp /tmp/lgc/agents/copilot-instructions.md .github/instructions/liquid-glass.instructions.md
rm -rf /tmp/lgc
```
</details>

<details>
<summary><strong>OpenAI Codex</strong></summary>

```bash
# Copy the skill and append the Codex instructions to AGENTS.md
git clone https://github.com/jcm-developer/liquid-glass-components /tmp/lgc
mkdir -p .agents/skills
cp -r /tmp/lgc/skills/liquid-glass .agents/skills/
[ -s AGENTS.md ] && echo >> AGENTS.md
cat /tmp/lgc/agents/AGENTS.md >> AGENTS.md
rm -rf /tmp/lgc
```
</details>

<details>
<summary><strong>Gemini CLI / Antigravity</strong></summary>

```bash
# Option A: CLI install
gemini skills install https://github.com/jcm-developer/liquid-glass-components

# Option B: Manual clone
git clone https://github.com/jcm-developer/liquid-glass-components /tmp/lgc
mkdir -p .gemini/skills
cp -r /tmp/lgc/skills/liquid-glass .gemini/skills/
rm -rf /tmp/lgc

# Option C: npx skills
npx skills add jcm-developer/liquid-glass-components
```
</details>

<details>
<summary><strong>Windsurf</strong></summary>

```bash
# Copy the skill and the Windsurf rule that points to it
git clone https://github.com/jcm-developer/liquid-glass-components /tmp/lgc
mkdir -p .windsurf/skills .windsurf/rules
cp -r /tmp/lgc/skills/liquid-glass .windsurf/skills/
cp /tmp/lgc/agents/windsurf-rule.md .windsurf/rules/liquid-glass.md
rm -rf /tmp/lgc
```
</details>

## Design tokens

Every optical parameter is a CSS custom property. Override them globally or on one element:

```css
:root {
  --glass-tint: 0.08;          /* surface fill opacity */
  --glass-rim: 0.6;            /* specular rim intensity, 0 to 1 */
  --glass-blur: 2px;           /* frost while refraction is active */
  --glass-blur-fallback: 8px;  /* frost without refraction */
  --glass-refraction: 48;      /* displacement strength in px */
  --glass-bezel: 22px;         /* width of the curved lens edge */
  --glass-chroma: 0.5;         /* chromatic dispersion, 0 to 1 */

  --glass-accent-rgb: 0 113 227;    /* the one accent, AA with white text */
  --glass-control-height: 48px;     /* buttons, fields, Search, Select, triggers */
  --glass-control-radius: 9999px;   /* their shape */
  --glass-control-padding: 20px;    /* their inline padding */
  --glass-icon-size: 20px;          /* icons in controls and rows (24px: --glass-icon-size-lg) */
}
```

The [playground](https://jcm-developer.github.io/liquid-glass-components/#playground) on the
live demo exports these values. See [`tokens.css`](skills/liquid-glass/snippets/tokens.css)
for the full set, including the light and dark schemes (`data-glass-scheme`) and every
accessibility override.

## Accessibility

Accessibility is part of each component, not an add-on:

| User preference | What the components do |
|---|---|
| `prefers-reduced-transparency` | Solid, opaque surfaces; refraction off |
| `prefers-contrast: more` | Full-strength rims, no text shadow; refraction off |
| `prefers-reduced-motion` | Springs and animations become instant |
| `forced-colors: active` | System colours; outlines become visible |

Text on glass meets WCAG AA (4.5:1) over typical backdrops; over bright photos and video the
skill adds a dimming layer behind the control to keep it there. Controls default to 44 pixel touch targets
(`--glass-target`), and every
interactive component ships with the ARIA roles and keyboard support from its docblock.

## Browser support

| Feature | Chrome / Edge | Safari | Firefox |
|---|---|---|---|
| Glass material (`backdrop-filter`) | 76+ | 9+ (`-webkit-`) | 103+ |
| Real refraction (`backdrop-filter: url()`) | Yes | Blur fallback | Blur fallback |
| CSS `linear()` springs | 113+ | 17.2+ | 112+ |
| View Transitions (landing only) | 111+ | 18+ | 144+ |

Refraction also stays off on touch devices by default (battery), under reduced transparency,
increased contrast and forced colours.

## Repository structure

```
liquid-glass-components/
├── skills/liquid-glass/   # The skill: SKILL.md, references/, snippets/
├── agents/                # Adapters for Cursor, Copilot, Codex, Windsurf
├── site/                  # Landing page (GitHub Pages)
├── docs/                  # Contributor documentation
├── scripts/               # check-docs.mjs, check-engine.mjs
├── AGENTS.md              # Rules for agents working on this repo
└── CONTRIBUTING.md
```

## Contributing

Contributions are welcome, from bug reports to new components. Start with
[CONTRIBUTING.md](CONTRIBUTING.md); contributor docs live in [`docs/`](docs/):
[code style](docs/code-style.md), [component contract](docs/domains/components.md),
[refraction engine](docs/domains/refraction-engine.md), [operations](docs/operations.md) and
the [decision log](docs/decisions.md).

If this project helps you, a star on GitHub helps other people find it.

## License

[MIT](LICENSE). Free for personal and commercial use.

---

## Legal disclaimer and trademark notice

**Liquid Glass Components** is an independent, community-driven open-source project.

This project is **not** affiliated, associated, authorized, endorsed by, or in any way officially connected with **Apple Inc.**, or any of its subsidiaries or its affiliates. The official Apple website can be found at [apple.com](https://www.apple.com).

The names **Apple**, **Liquid Glass**, **macOS**, **iOS**, **iPadOS**, **watchOS**, **visionOS**, **SF Pro**, and **SF Symbols**, as well as related names, marks, emblems, and images, are registered trademarks or trademarks of Apple Inc. in the United States and/or other countries and regions.

Any reference to Apple's design terminology (including "Liquid Glass") is made solely for descriptive, comparative, and nominative purposes under fair use principles to communicate the aesthetic inspiration and technical intent of these web components. All trademarks and registered trademarks remain the property of their respective holders.
