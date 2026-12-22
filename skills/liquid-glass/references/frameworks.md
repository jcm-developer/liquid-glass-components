# Frameworks and single-page apps

How to use Liquid Glass Components in React, Vue, Svelte, Angular, Astro or any app that
renders markup after the page loads. The snippets are plain CSS and work anywhere; only
`liquid-glass.js` needs the care below.

## Styles

- Load **either** `snippets/liquid-glass.css` (tokens and every component in one file) **or**
  `snippets/tokens.css` plus the component stylesheets you use. Never both: the second copy
  repeats every rule.
- Import them once, globally (a root layout, `main.tsx`, `app.vue`). They style by class, so
  CSS modules, scoped styles or CSS-in-JS must not rename `glass-*` classes.
- Never edit `liquid-glass.css` or `liquid-glass.js`: they are generated from the separate
  files. Copy the separate files when you need to change one.

## When the engine runs

`liquid-glass.js` scans the page once, on `DOMContentLoaded`. It does not watch the document,
so markup that a framework renders later (a route change, a conditional, a list) gets no
refraction and no behaviour until you call it:

| Call | When |
|---|---|
| `<html data-glass-auto="off">` | Optional: skip the first scan and start it yourself |
| `LiquidGlass.init(root)` | After the component mounts, with its root element. Safe to repeat: initialised elements are skipped |
| `LiquidGlass.detach(el)` | Before an element with `data-refract` unmounts: removes its SVG filter |
| `LiquidGlass.select(container, indexOrItem)` | When your state changes a tab bar, segmented control or sidebar: moves the indicator. Setting `aria-selected` or `aria-current` yourself does not move it |

Keep glass chrome (headers, tab bars, sidebars) in a layout that stays mounted across routes.
Behaviours have no teardown: a few (the minimizing tab bar, the condensing toolbar, the nav
bar, the FAB, the context menu) keep a window or document listener per element, so mounting
and unmounting them on every route leaves listeners behind.

## Server rendering

The engine touches `document` and `window`. Load it on the client only: a `<script defer>`
in the document, a client-only import (`useEffect`, `onMounted`, `onMount`, a
`client:` directive in Astro), or a dynamic import. The CSS renders on the server as usual, and
the components look right before the engine arrives.

## State

Selection and state live in ARIA attributes, and some behaviours change them:

- `.glass-toggle`: the engine flips `aria-checked` on click and fires `glass:change`
  (`{ checked }`). Let the engine own it and store `detail.checked`; do not also flip your
  state in `onClick`, or a controlled value that refuses the change leaves the DOM out of step.
- Tab bars, segmented controls, sidebars: the engine moves the selection on click and fires
  `glass:change` (`{ item, value, index }`). Store it; when your state changes it from
  elsewhere, call `LiquidGlass.select`. That fires `glass:change` too, with the index you
  already hold, so storing it again changes nothing; do not answer it with another `select`.
- Selects fire `glass:change` (`{ value, item }`); menus fire `glass:select`
  (`{ value, item, checked }`); floating action buttons fire `glass:select` (`{ item, index }`);
  steppers and page controls fire `glass:change` (`{ value }`, `{ index }`).
- Date pickers fire `glass:change` (`{ value }`, `YYYY-MM-DD`) and keep the date in `data-value`:
  store it, and write `data-value` to change it.
- Live activities fire `glass:change` (`{ open }`); open or close one from your state with
  `LiquidGlass.activity(el, { open })`.
- Command palettes fire `glass:select` (`{ value, item }`). The engine reads the rows once, so
  render them all before `init` and let it hide the ones that do not match.
- Composers fire `glass:send` (`{ value }`) and then empty their field. When your state holds the
  text (a controlled field), call `preventDefault()` on the event and clear the state yourself.

Events bubble, so one listener on the component's root is enough. In React, add it with
`addEventListener` in an effect: custom events do not reach `on*` props.

## React

```jsx
import { useEffect, useRef } from 'react';

export function TabBar({ tabs, current, onChange }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    window.LiquidGlass?.init(el);
    const change = (e) => onChange(e.detail.index);
    el.addEventListener('glass:change', change);
    return () => {
      el.removeEventListener('glass:change', change);
      window.LiquidGlass?.detach(el);
    };
  }, [onChange]);

  // A change that did not come from a press (a route change) moves the indicator.
  useEffect(() => { window.LiquidGlass?.select(ref.current, current); }, [current]);

  return (
    <nav ref={ref} className="glass-tabs" aria-label="Main" data-refract>
      {tabs.map((tab, i) => (
        <a key={tab.href} className="glass-tabs__tab" href={tab.href}
           aria-current={i === current ? 'page' : undefined}>
          <span className="glass-tabs__label">{tab.label}</span>
        </a>
      ))}
    </nav>
  );
}
```

## Vue

```vue
<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';

const on = defineModel({ type: Boolean });
const root = ref(null);
const change = (e) => { on.value = e.detail.checked; };

onMounted(() => window.LiquidGlass?.init(root.value));
onBeforeUnmount(() => window.LiquidGlass?.detach(root.value));
</script>

<template>
  <button ref="root" class="glass-toggle" type="button" role="switch"
          :aria-checked="String(on)" aria-label="Wi-Fi" @glass:change="change">
    <span class="glass-toggle__thumb"></span>
  </button>
</template>
```

Vue passes custom events to `@` listeners, so `@glass:change` works on the element.
