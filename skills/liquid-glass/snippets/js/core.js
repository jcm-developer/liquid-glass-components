/**
 * Refraction engine and interaction behaviours for Liquid Glass Components.
 *
 * This is core.js: the engine, springs, press and pointer, and the registry the behaviour
 * modules in js/ add themselves to. liquid-glass.js is core.js followed by every module, so
 * one file still does everything; load the modules on their own to ship only what you use.
 *
 * Liquid Glass Components v3.1.0. Zero dependencies. MIT.
 * https://github.com/jcm-developer/liquid-glass-components
 *
 * Usage:
 *   <script src="liquid-glass.js" defer></script>
 *
 * Refraction: any element with [data-refract] gets an SVG displacement filter generated
 * from its own rounded shape, so the backdrop bends at the bezel like a lens. Strength,
 * bezel, frost and dispersion come from the CSS tokens (--glass-refraction, --glass-bezel,
 * --glass-blur, --glass-chroma) and can be overridden per element with
 * data-refract-strength, data-refract-bezel, data-refract-blur and data-refract-chroma.
 * It is a progressive enhancement: Chromium only (backdrop-filter: url()). Everywhere else,
 * and under reduced transparency, increased contrast or forced colours, the CSS blur
 * fallback from the snippets stays in place.
 *
 * Behaviours, initialised automatically:
 *   .glass-tabs, .glass-segmented, .glass-sidebar__nav, [data-glass-indicator]
 *       spring-driven selection indicator that stretches with its speed and turns into a
 *       clear lens (is-lens) while held or travelling; horizontal bars can be scrubbed by
 *       dragging it; roving focus and arrow keys for tabs and radios, while links
 *       (aria-current="page") keep the tab order and a scrub released on one follows it.
 *       A tab with aria-controls shows its role="tabpanel" and hides the others'.
 *       A tab bar's lens magnifies the tab under it; a sidebar's indicator trails like gel
 *   .glass-tabs--minimize  folds to icons while the page scrolls down (is-minimized)
 *   .glass-btn, [data-glass-press]
 *       liquid press: swells, follows a drag like a rubber band, wobbles back like gel
 *   .glass-btn--reveal icon button that opens into its word on a spring; a finger keeps it a moment
 *   .glass-hold        confirms by being held: fills while it is, empties if it is let go
 *   .glass-tooltip     text tip that buds off its trigger as a droplet; Escape closes it
 *   .glass-fab         floating button whose actions bud off upward as a chain of droplets
 *   .glass-select
 *       listbox whose list stretches out of its button as one body of liquid glass, on a
 *       neck that thins and snaps (ported from Liquid Glass UI, MIT); keyboard and typeahead
 *   .glass-menu        menu its button's glass grows into, thrown past its place and settled;
 *       .glass-menu--stretch stretches out of its button like the select
 *   .glass-popover     button that unfolds into its panel; the label comes back letter by letter
 *       (menus: arrow keys, Home and End, typeahead, checkbox and radio rows)
 *   .glass-date        date picker: a month grid inside a popover, with the ARIA grid keys
 *   .glass-toggle      aria-checked switching
 *   .glass-input       shakes like gel each time aria-invalid turns "true"; .glass-field__reveal
 *       shows and hides a password, .glass-field__clear empties a search bar
 *   .glass-code        one-time code whose digits drop into their cells; shakes when refused
 *   .glass-upload      lists the files its input holds and swells while some are dragged over it
 *   .glass-pagination  arrows that press the page beside the current one; its mark is an indicator
 *   .glass-banner      draws into its close button when dismissed
 *   .glass-composer    message field that grows like gel; Enter sends, suggestions fill it
 *   .glass-radio       the fill travels from the old choice to the new one
 *   .glass-slider      fill percentage and linked <output>
 *   .glass-range       two values on one track; its thumbs fuse like drops when they meet
 *   .glass-progress    the fill follows aria-valuenow on a spring and its head swells
 *   .glass-stepper     the number rolls, press and hold repeats, the pill gives at a limit
 *   .glass-page-control the current dot travels as a worm; arrow keys
 *   .glass-badge       buds off its control, pops on a new count, sinks back when emptied
 *   .glass-context     context menu that wells up from the press point; long press, keys
 *   .glass-modal       a centred dialog grows out of the button that opened it and goes back
 *       into it; a sheet drags between detents, and its top bulges when pulled past its top
 *   .glass-command     command palette: filters its rows, arrow keys and Enter, Command K opens it
 *   .glass-toolbar--bud  contextual tools that bud off their pill on a neck while .is-open;
 *       buttons with aria-controls toggle them
 *   .glass-toolbar--condense  a header that splits into two drops, brand and actions, on scroll
 *   .glass-dock        proximity magnification
 *   .glass-nav-bar     scroll edge and collapsing title (is-scrolled, is-collapsed)
 *   .glass-sheen       pointer-reactive highlight
 *   .glass-chip        the colour floods in from the press point (--glass-mx, --glass-my)
 *   .glass-list__row   a settings row lights up from the press point, the same way
 *   LiquidGlass.sweep({ change, work, from, control, colors })
 *       a page that turns behind a wave of colour, inside a view transition (glass-sweep.css;
 *       ported from Liquid Glass UI and Distortion Waves, MIT); returns false when nothing plays
 *   LiquidGlass.submit(el, work)
 *       a .glass-submit that draws into a drop while work() is pending and opens with a tick
 *   LiquidGlass.search(el, { layers, onAction })
 *       a .glass-search that looks in several layers, buds them off its end as droplets and
 *       grows into its results (glass-search.css; ported from Liquid Glass UI, MIT)
 *   .glass-activity    a pill for something under way that swells into its details and back;
 *       LiquidGlass.activity(el, { open, for }) opens it for a moment when there is news
 *   LiquidGlass.toast(title, options), .success/.info/.warning/.error/.loading/.promise/.dismiss
 *       toasts that arrive on a spring, pile up and open into a list (glass-toast.css; ported
 *       from Liquid Glass UI, MIT); LiquidGlass.toaster(options) sets where they stand
 *
 * Motion uses damped springs solved exactly, so it looks the same at any frame rate. It
 * stands down under prefers-reduced-motion, where the CSS states take over.
 *
 * Options on <html>:
 *   data-glass-refract="off"     disables refraction
 *   data-glass-refract="always"  also refracts on touch devices (off there by default)
 *   data-glass-liquid="off"      disables spring physics; the CSS transitions take over
 *   data-glass-auto="off"        skips auto-init; call LiquidGlass.init() yourself
 *
 * Events: 'glass:change' bubbles from indicators ({ item, value, index }), toggles
 * ({ checked }), range sliders ({ low, high }), selects ({ value, item }) and date pickers ({ value }); 'glass:select' from menus ({ value, item, checked })
 * and command palettes ({ value, item }), and floating action buttons ({ item, index }); 'glass:send' from composers ({ value }), which
 * keep their text when it is cancelled; 'glass:hold' from hold buttons; 'glass:complete' from code fields ({ value }); 'glass:close' from banners, which stay when it is cancelled. Live activities fire 'glass:change' ({ open }).
 */
(function (global) {
  'use strict';
  if (typeof document === 'undefined') return;

  /** Library version, kept in step with the snippet headers. */
  const VERSION = '3.1.0';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const html = document.documentElement;
  const mq = (query) => global.matchMedia(query);
  /** Preferences under which refraction must stand down for the solid fallbacks. */
  const blockers = [
    mq('(prefers-reduced-transparency: reduce)'),
    mq('(forced-colors: active)'),
    mq('(prefers-contrast: more)'),
  ];
  const coarse = mq('(pointer: coarse)');
  const reducedMotion = mq('(prefers-reduced-motion: reduce)');
  const brands = navigator.userAgentData && navigator.userAgentData.brands;
  // backdrop-filter: url() only renders in Chromium; Safari and Firefox ignore it.
  const isChromium = !!(brands && brands.some((b) => b.brand === 'Chromium'));

  /* ── Refraction engine ── */

  const records = new Map();
  const mapCache = new Map();
  /** Maximum number of displacement maps kept in memory. */
  const MAP_CACHE_SIZE = 48;
  let defs = null;
  let uid = 0;
  let active = false;

  /**
   * Checks whether refraction may run with the current browser and preferences.
   *
   * @return {boolean} True when the SVG filter path is allowed.
   */
  function canRefract() {
    const mode = html.dataset.glassRefract;
    if (mode === 'off' || !isChromium) return false;
    if (blockers.some((m) => m.matches)) return false;
    // Touch devices skip it by default: one filter per surface costs battery.
    if (coarse.matches && mode !== 'always') return false;
    return true;
  }

  /**
   * Returns the shared hidden <defs> that holds every filter, creating it on first use.
   *
   * @return {SVGDefsElement} The defs element.
   */
  function svgDefs() {
    if (defs && defs.isConnected) return defs;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    defs = document.createElementNS(SVG_NS, 'defs');
    svg.appendChild(defs);
    document.body.appendChild(svg);
    return defs;
  }

  /**
   * Builds the displacement map of a rounded rectangle as a PNG data URL.
   *
   * Inside the bezel each pixel samples the backdrop further inward along the edge normal,
   * which is how the rim of a convex lens bends light. The bezel is a quarter circle in
   * section, so the bend is strongest at the very edge. Red encodes the x offset, green the
   * y offset; 128 means no displacement. Maps are cached by geometry (least recently used).
   *
   * @param {number} w - The width in CSS pixels.
   * @param {number} h - The height in CSS pixels.
   * @param {number} r - The corner radius in CSS pixels.
   * @param {number} bezel - The width of the curved edge in CSS pixels.
   * @return {string} The map as a data URL.
   */
  function displacementMap(w, h, r, bezel) {
    const key = w + 'x' + h + 'r' + r + 'b' + bezel;
    if (mapCache.has(key)) {
      const hit = mapCache.get(key);
      mapCache.delete(key);
      mapCache.set(key, hit);
      return hit;
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const hw = w / 2;
    const hh = h / 2;
    const field = Math.max(r, Math.min(bezel, hw, hh));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - hw;
        const py = y + 0.5 - hh;
        const qx = Math.abs(px) - (hw - r);
        const qy = Math.abs(py) - (hh - r);
        const dist = qx > 0 && qy > 0 ? r - Math.hypot(qx, qy) : r - Math.max(qx, qy);
        // The bend direction comes from a shape whose corners are at least as round as the
        // bezel: with the real, tighter corner the normal would flip along the diagonal and
        // crease the image there.
        const fx = Math.abs(px) - (hw - field);
        const fy = Math.abs(py) - (hh - field);
        let nx = 0;
        let ny = 0;
        if (fx > 0 && fy > 0) {
          const l = Math.hypot(fx, fy);
          nx = (fx / l) * Math.sign(px);
          ny = (fy / l) * Math.sign(py);
        } else if (fx > fy) {
          nx = Math.sign(px);
        } else {
          ny = Math.sign(py);
        }
        let mag = 0;
        if (dist > 0 && dist < bezel) {
          // Convex circular bezel: the slope, and so the bend, peaks at the rim and fades
          // smoothly into the flat centre.
          const t = 1 - dist / bezel;
          mag = 1 - Math.sqrt(1 - t * t);
        }
        const i = (y * w + x) * 4;
        d[i] = 128 - nx * mag * 127;
        d[i + 1] = 128 - ny * mag * 127;
        d[i + 2] = 128;
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL();
    mapCache.set(key, url);
    if (mapCache.size > MAP_CACHE_SIZE) mapCache.delete(mapCache.keys().next().value);
    return url;
  }

  /**
   * Creates the SVG filter for one element.
   *
   * The backdrop is displaced three times with slightly different strengths, one per colour
   * channel, and recombined: that small split is the chromatic fringe at the edge.
   *
   * @param {string} id - The filter id.
   * @return {Object} The filter element and the primitives the engine updates.
   */
  function createFilter(id) {
    svgDefs().insertAdjacentHTML('beforeend',
      '<filter id="' + id + '" x="0" y="0" width="1" height="1" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">' +
        '<feImage x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/>' +
        '<feGaussianBlur in="SourceGraphic" stdDeviation="2" edgeMode="duplicate" result="src"/>' +
        '<feDisplacementMap in="src" in2="map" xChannelSelector="R" yChannelSelector="G" result="dr"/>' +
        '<feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
        '<feDisplacementMap in="src" in2="map" xChannelSelector="R" yChannelSelector="G" result="dg"/>' +
        '<feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>' +
        '<feDisplacementMap in="src" in2="map" xChannelSelector="R" yChannelSelector="G" result="db"/>' +
        '<feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>' +
        '<feBlend in="r" in2="g" mode="screen" result="rg"/>' +
        '<feBlend in="rg" in2="b" mode="screen" result="rgb"/>' +
        '<feColorMatrix in="rgb" type="saturate" values="1.8"/>' +
      '</filter>');
    const filter = document.getElementById(id);
    return {
      filter,
      img: filter.getElementsByTagName('feImage')[0],
      blur: filter.getElementsByTagName('feGaussianBlur')[0],
      disp: filter.getElementsByTagName('feDisplacementMap'),
      sat: filter.querySelector('[type="saturate"]'),
    };
  }

  /**
   * Parses a number, falling back when the value is empty or invalid.
   *
   * @param {*} value - The value to parse.
   * @param {number} fallback - The value used when parsing fails.
   * @return {number} The parsed number or the fallback.
   */
  function num(value, fallback) {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n : fallback;
  }

  /**
   * Resolves an element's refraction options: data attributes win over CSS tokens, and
   * values passed to update() win over both.
   *
   * @param {HTMLElement} el - The glass element.
   * @param {Object} rec - The element's engine record.
   * @return {Object} The strength, bezel, blur, chroma and saturate values.
   */
  function readOptions(el, rec) {
    const cs = getComputedStyle(el);
    const d = el.dataset;
    return Object.assign({
      strength: num(d.refractStrength, num(cs.getPropertyValue('--glass-refraction'), 48)),
      bezel: num(d.refractBezel, num(cs.getPropertyValue('--glass-bezel'), 22)),
      blur: num(d.refractBlur, num(cs.getPropertyValue('--glass-blur'), 2)),
      chroma: num(d.refractChroma, num(cs.getPropertyValue('--glass-chroma'), 0.5)),
      saturate: num(cs.getPropertyValue('--glass-saturation'), 180) / 100,
    }, rec.overrides);
  }

  /**
   * Writes the current options into the filter primitives.
   *
   * @param {Object} rec - The element's engine record.
   */
  function writeParams(rec) {
    const o = rec.opts;
    rec.nodes.blur.setAttribute('stdDeviation', o.blur);
    [1, 1 - 0.07 * o.chroma, 1 - 0.14 * o.chroma].forEach((k, i) => {
      rec.nodes.disp[i].setAttribute('scale', (o.strength * k).toFixed(2));
    });
    rec.nodes.sat.setAttribute('values', o.saturate);
  }

  /**
   * Sizes the filter region and its map image to the element.
   *
   * @param {Object} rec - The element's engine record.
   * @param {number} w - The width in CSS pixels.
   * @param {number} h - The height in CSS pixels.
   */
  function sizeFilter(rec, w, h) {
    [rec.nodes.filter, rec.nodes.img].forEach((node) => {
      node.setAttribute('width', w);
      node.setAttribute('height', h);
    });
  }

  /**
   * Removes the inline filter so the snippet's CSS fallback takes over again.
   *
   * @param {HTMLElement} el - The glass element.
   */
  function clearStyle(el) {
    el.style.removeProperty('backdrop-filter');
    el.style.removeProperty('-webkit-backdrop-filter');
    el.classList.remove('is-refracting');
  }

  /**
   * Returns the element's top-left corner radius in pixels, resolving percentages.
   *
   * @param {HTMLElement} el - The glass element.
   * @param {number} w - The width in CSS pixels.
   * @param {number} h - The height in CSS pixels.
   * @return {number} The radius, clamped to half the shorter side.
   */
  function radiusOf(el, w, h) {
    const raw = getComputedStyle(el).borderTopLeftRadius || '0';
    const value = parseFloat(raw) || 0;
    const r = raw.trim().endsWith('%') ? (value / 100) * Math.min(w, h) : value;
    return Math.round(Math.min(r, w / 2, h / 2));
  }

  /**
   * Builds or rebuilds an element's refraction, or removes it when it is not allowed.
   *
   * @param {HTMLElement} el - The glass element.
   */
  function apply(el) {
    const rec = records.get(el);
    if (!rec) return;
    if (!active || !rec.enabled) {
      clearStyle(el);
      rec.applied = false;
      return;
    }
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    // Hidden elements report zero; the resize observer applies them once they show.
    if (!w || !h) return;
    rec.opts = readOptions(el, rec);
    if (rec.opts.strength <= 0) {
      clearStyle(el);
      rec.applied = false;
      return;
    }
    const bezel = Math.max(1, Math.round(Math.min(rec.opts.bezel, w / 2, h / 2)));
    sizeFilter(rec, w, h);
    rec.nodes.img.setAttribute('href', displacementMap(w, h, radiusOf(el, w, h), bezel));
    writeParams(rec);
    const value = 'url(#' + rec.id + ')';
    // Inline style is required to point at a per-element filter; it also beats the
    // snippet's blur fallback, which is why every blocker has to call clearStyle().
    el.style.setProperty('backdrop-filter', value);
    el.style.setProperty('-webkit-backdrop-filter', value);
    el.classList.add('is-refracting');
    rec.applied = true;
  }

  /**
   * Handles a size change. While the element is still resizing (a spring width animation,
   * for example) the current map is stretched; the exact map is rebuilt once it settles,
   * because building one on every frame would stall the animation.
   *
   * @param {HTMLElement} el - The glass element.
   */
  function onResize(el) {
    const rec = records.get(el);
    if (!rec) return;
    if (rec.applied) sizeFilter(rec, Math.round(el.offsetWidth), Math.round(el.offsetHeight));
    clearTimeout(rec.timer);
    rec.timer = setTimeout(() => apply(el), rec.applied ? 140 : 0);
  }

  const resizeObserver = 'ResizeObserver' in global
    ? new ResizeObserver((entries) => entries.forEach((e) => onResize(e.target)))
    : null;

  /**
   * Gives an element real refraction. Safe to call twice; the second call is ignored.
   *
   * @param {HTMLElement} el - The glass element.
   * @param {Object} [overrides] - Options that win over CSS tokens and data attributes:
   *     strength, bezel, blur, chroma.
   */
  function refract(el, overrides) {
    if (!el || records.has(el)) return;
    const id = 'glass-refract-' + (++uid);
    records.set(el, {
      id,
      nodes: createFilter(id),
      overrides: Object.assign({}, overrides),
      opts: null,
      enabled: true,
      applied: false,
      timer: 0,
    });
    if (resizeObserver) resizeObserver.observe(el);
    else apply(el);
  }

  /**
   * Changes an element's refraction options. Strength, blur and chroma only rewrite filter
   * attributes; a bezel change rebuilds the displacement map.
   *
   * @param {HTMLElement} el - The glass element.
   * @param {Object} overrides - The options to change: strength, bezel, blur, chroma.
   */
  function update(el, overrides) {
    const rec = records.get(el);
    if (!rec) return;
    Object.assign(rec.overrides, overrides);
    const wasOn = !!(rec.opts && rec.opts.strength > 0);
    const isOn = !('strength' in overrides) || overrides.strength > 0;
    if ('bezel' in overrides || !rec.applied || wasOn !== isOn) {
      apply(el);
      return;
    }
    rec.opts = readOptions(el, rec);
    writeParams(rec);
  }

  /**
   * Re-reads the CSS tokens of one element, or of every refracting element, and rebuilds.
   * Call it after changing a --glass-* custom property: style changes do not trigger
   * the resize observer.
   *
   * @param {HTMLElement} [el] - The element to refresh; omit to refresh all.
   */
  function refresh(el) {
    if (el) apply(el);
    else records.forEach((rec, node) => apply(node));
  }

  /**
   * Turns refraction on or off for one element without forgetting its options.
   *
   * @param {HTMLElement} el - The glass element.
   * @param {boolean} on - Whether refraction should render.
   */
  function enable(el, on) {
    const rec = records.get(el);
    if (!rec) return;
    rec.enabled = !!on;
    apply(el);
  }

  /**
   * Removes an element's refraction and its filter for good.
   *
   * @param {HTMLElement} el - The glass element.
   */
  function detach(el) {
    const rec = records.get(el);
    if (!rec) return;
    clearTimeout(rec.timer);
    if (resizeObserver) resizeObserver.unobserve(el);
    rec.nodes.filter.remove();
    clearStyle(el);
    records.delete(el);
  }

  /**
   * Re-checks the browser and preferences and applies or removes refraction everywhere.
   * Runs automatically when a blocking preference changes.
   */
  function reevaluate() {
    active = canRefract();
    html.classList.toggle('glass-refraction', active);
    refresh();
  }
  blockers.concat(coarse).forEach((m) => m.addEventListener('change', reevaluate));

  /* ── Springs ── */

  /** Indicator travel: quick, with a small overshoot. */
  const SPRING_SLIDE = { w: 16, z: 0.7 };
  /** A pressed control swelling in. */
  const SPRING_PRESS = { w: 18, z: 0.62 };
  /** Release, horizontal axis. Different from the vertical one so the shape wobbles like gel. */
  const SPRING_JELLY_X = { w: 17, z: 0.42 };
  /** Release, vertical axis. */
  const SPRING_JELLY_Y = { w: 12, z: 0.34 };
  /** Following the pointer while a control is pulled. */
  const SPRING_FOLLOW = { w: 40, z: 1 };

  /**
   * Checks whether spring physics may run: not under reduced motion, and not turned off
   * with data-glass-liquid="off" on <html>.
   *
   * @return {boolean} True when controls may move with springs.
   */
  function liquidMotion() {
    return html.dataset.glassLiquid !== 'off' && !reducedMotion.matches;
  }

  /**
   * Creates a damped spring at rest.
   *
   * @param {number} value - The starting value, which is also the target.
   * @param {Object} params - The angular frequency (w, rad/s) and damping ratio (z).
   * @return {Object} The spring: value x, velocity v, target to, and its parameters.
   */
  function spring(value, params) {
    return { x: value, v: 0, to: value, w: params.w, z: params.z };
  }

  /**
   * Changes a spring's target and, optionally, its character.
   *
   * @param {Object} s - The spring.
   * @param {number} to - The new target.
   * @param {Object} [params] - New angular frequency (w) and damping ratio (z).
   */
  function aim(s, to, params) {
    s.to = to;
    if (params) {
      s.w = params.w;
      s.z = params.z;
    }
  }

  /**
   * Advances a spring with the exact solution of the damped oscillator, so the motion is
   * the same at any frame rate and never explodes after a long frame.
   *
   * @param {Object} s - The spring.
   * @param {number} dt - The elapsed time in seconds.
   */
  function stepSpring(s, dt) {
    const x0 = s.x - s.to;
    const v0 = s.v;
    const e = Math.exp(-s.z * s.w * dt);
    if (s.z < 0.9995) {
      const wd = s.w * Math.sqrt(1 - s.z * s.z);
      const a = s.z * s.w;
      const b = (v0 + a * x0) / wd;
      const c = Math.cos(wd * dt);
      const sn = Math.sin(wd * dt);
      s.x = s.to + e * (x0 * c + b * sn);
      s.v = e * (c * (b * wd - a * x0) - sn * (x0 * wd + a * b));
    } else {
      const b = v0 + s.w * x0;
      s.x = s.to + (x0 + b * dt) * e;
      s.v = (b - s.w * (x0 + b * dt)) * e;
    }
  }

  /**
   * Checks whether a spring has come to rest on its target.
   *
   * @param {Object} s - The spring.
   * @return {boolean} True when it no longer moves visibly.
   */
  function settled(s) {
    return Math.abs(s.x - s.to) < 0.002 && Math.abs(s.v) < 0.002;
  }

  /**
   * Runs springs on animation frames until all of them rest. Calling it again while it
   * runs only swaps the callbacks: changed targets are picked up on the next frame.
   *
   * @param {Object} owner - Holds the running frame between calls.
   * @param {Object[]} springs - The springs to advance.
   * @param {function(): void} render - Writes the current values to the page.
   * @param {function(): void} [done] - Called once everything rests.
   */
  function animate(owner, springs, render, done) {
    owner.render = render;
    owner.done = done;
    if (owner.frame) return;
    let last = performance.now();
    const tick = (now) => {
      // Cap the step so a background tab does not jump to the end in one frame.
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      springs.forEach((s) => stepSpring(s, dt));
      if (springs.every(settled)) {
        springs.forEach((s) => { s.x = s.to; s.v = 0; });
        owner.frame = 0;
        owner.render();
        if (owner.done) owner.done();
        return;
      }
      owner.render();
      owner.frame = global.requestAnimationFrame(tick);
    };
    owner.frame = global.requestAnimationFrame(tick);
  }

  /**
   * Resists a pull like a rubber band: free at first, then ever stiffer up to a limit.
   *
   * @param {number} d - The pointer travel in pixels.
   * @param {number} max - The furthest the element may follow, in pixels.
   * @return {number} How far the element follows, in pixels.
   */
  function rubberBand(d, max) {
    return Math.sign(d) * max * (1 - 1 / ((Math.abs(d) * 0.55) / max + 1));
  }

  /* ── Shared maths ── */

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /**
   * Returns the smoothstep of a value between two edges.
   *
   * @param {number} a - The lower edge.
   * @param {number} b - The upper edge.
   * @param {number} v - The value.
   * @return {number} 0 below a, 1 above b, eased in between.
   */
  function smoothstep(a, b, v) {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  }

  /**
   * Finds the element that scrolls a component: its nearest ancestor with a scrollable
   * overflow, or null when the window scrolls it.
   *
   * @param {HTMLElement} el - The component.
   * @return {?HTMLElement} The scroll container, or null for the window.
   */
  function scrollParent(el) {
    for (let node = el.parentElement; node && node !== document.body && node !== html; node = node.parentElement) {
      const overflow = global.getComputedStyle(node).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') return node;
    }
    return null;
  }

  /* ── Pointer and press ── */

  let pointerBound = false;

  /**
   * Feeds the pointer position to sheen highlights, button press glows, chip floods and settings
   * rows. One delegated listener serves every element, including ones added later.
   */
  function bindPointer() {
    if (pointerBound) return;
    pointerBound = true;
    const feed = (e) => {
      const target = e.target instanceof Element ? e.target.closest('.glass-sheen, .glass-btn, .glass-chip, .glass-list__row') : null;
      if (!target) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty('--glass-mx', (e.clientX - r.left) + 'px');
      target.style.setProperty('--glass-my', (e.clientY - r.top) + 'px');
    };
    document.addEventListener('pointermove', feed, { passive: true });
    // A tap moves nothing before it presses, so the press feeds the position too.
    document.addEventListener('pointerdown', feed, { passive: true });
  }

  /** Controls that swell, stretch and wobble when pressed. */
  const PRESS_SELECTOR = '.glass-btn, [data-glass-press]';
  const presses = new WeakMap();
  let pressBound = false;

  /**
   * Returns a control's press state, made on first use: its scale and drift springs.
   *
   * @param {HTMLElement} el - The control.
   * @return {Object} The state: sx, sy, tx and ty springs, and whether it is held.
   */
  function pressState(el) {
    let st = presses.get(el);
    if (!st) {
      st = {
        sx: spring(1, SPRING_PRESS),
        sy: spring(1, SPRING_PRESS),
        tx: spring(0, SPRING_FOLLOW),
        ty: spring(0, SPRING_FOLLOW),
        frame: 0,
        held: false,
      };
      presses.set(el, st);
    }
    return st;
  }

  /**
   * Returns a scale a control may take, held to the most it may grow: --glass-grow-max px a
   * side, when it sets one (large glass swells by a few pixels, not by a share of its size).
   *
   * @param {HTMLElement} el - The control.
   * @param {number} scale - The scale asked for.
   * @return {number} The scale it takes.
   */
  function growCap(el, scale) {
    const most = num(getComputedStyle(el).getPropertyValue('--glass-grow-max'), 0);
    if (!most) return scale;
    return Math.min(scale, 1 + (2 * most) / Math.max(el.offsetWidth, el.offsetHeight, 1));
  }

  /**
   * Moves a control's springs and writes them each frame until they rest; at rest, at its
   * natural size, it hands its look back to the stylesheet.
   *
   * @param {HTMLElement} el - The control.
   * @param {Object} st - Its press state.
   */
  function runPress(el, st) {
    const springs = [st.sx, st.sy, st.tx, st.ty];
    const render = () => {
      el.style.scale = st.sx.x.toFixed(4) + ' ' + st.sy.x.toFixed(4);
      if (st.movable) el.style.translate = st.tx.x.toFixed(2) + 'px ' + st.ty.x.toFixed(2) + 'px';
    };
    const rest = () => {
      if (st.sx.to !== 1 || st.sy.to !== 1) return;
      el.style.removeProperty('scale');
      el.style.removeProperty('translate');
      el.style.removeProperty('transition');
    };
    el.style.transition = 'background var(--glass-duration-fast) var(--glass-easing-smooth)';
    animate(st, springs, render, rest);
  }

  /**
   * Gives pressed controls their liquid feel: they swell on press, follow a drag like a
   * rubber band while stretching along it, and wobble back like gel on release, its width and
   * height bouncing out of phase like a drop. One delegated listener serves every control,
   * including ones added later. Without it, or under reduced motion, the CSS :active scale stays in charge.
   */
  function bindPress() {
    if (pressBound) return;
    pressBound = true;
    document.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !liquidMotion()) return;
      const el = e.target instanceof Element ? e.target.closest(PRESS_SELECTOR) : null;
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      const st = pressState(el);
      const cs = getComputedStyle(el);
      // Only drift controls that are not already positioned with translate.
      if (!st.frame) st.movable = cs.translate === 'none' || cs.translate === '0px';
      const press = growCap(el, num(cs.getPropertyValue('--glass-press-scale'), 1.08));
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const x0 = e.clientX;
      const y0 = e.clientY;
      st.held = true;
      aim(st.sx, press, SPRING_PRESS);
      aim(st.sy, press, SPRING_PRESS);

      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const ox = rubberBand(ev.clientX - x0, Math.min(4 + 0.15 * w, 14));
        const oy = rubberBand(ev.clientY - y0, Math.min(4 + 0.15 * h, 14));
        const ax = Math.abs(ox) / w;
        const ay = Math.abs(oy) / h;
        aim(st.tx, ox, SPRING_FOLLOW);
        aim(st.ty, oy, SPRING_FOLLOW);
        // Stretch along the pull and thin across it, roughly keeping the volume.
        aim(st.sx, press * (1 + 0.9 * ax - 0.45 * ay));
        aim(st.sy, press * (1 + 0.9 * ay - 0.45 * ax));
        runPress(el, st);
      };
      const release = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', release);
        document.removeEventListener('pointercancel', release);
        st.held = false;
        aim(st.sx, 1, SPRING_JELLY_X);
        aim(st.sy, 1, SPRING_JELLY_Y);
        aim(st.tx, 0, SPRING_JELLY_X);
        aim(st.ty, 0, SPRING_JELLY_Y);
        runPress(el, st);
      };
      document.addEventListener('pointermove', move, { passive: true });
      document.addEventListener('pointerup', release);
      document.addEventListener('pointercancel', release);
      runPress(el, st);
    });
  }

  /* ── Registry and public API ── */

  /** Behaviours the modules registered: [selector, init] pairs, in the order they loaded. */
  const registry = [];
  /** Whether init() has run once, so a module that loads later applies itself at once. */
  let started = false;

  /**
   * Adds a behaviour: init() runs it on every element that matches. Called by the modules in
   * js/; a module that loads after the page was initialised applies itself straight away.
   *
   * @param {string} selector - The elements the behaviour takes.
   * @param {function(HTMLElement): void} initElement - Sets one element up; must be idempotent.
   */
  function register(selector, initElement) {
    registry.push([selector, initElement]);
    if (started) document.querySelectorAll(selector).forEach(initElement);
  }

  /**
   * Adds a function to the public LiquidGlass object (sweep, toast, search…).
   *
   * @param {string} name - Its name on LiquidGlass.
   * @param {*} value - The function or value.
   */
  function expose(name, value) {
    global.LiquidGlass[name] = value;
  }

  /**
   * Initialises every registered behaviour and refraction inside a root, the root included.
   * Safe to call again after adding markup; already initialised elements are skipped.
   *
   * @param {ParentNode} [root=document] - The subtree to scan.
   */
  function init(root) {
    const scope = root || document;
    /**
     * Lists the elements of the subtree that match a selector, the root first when it does.
     *
     * @param {string} selector - The selector.
     * @return {Element[]} The matches.
     */
    const within = (selector) => {
      const found = [...scope.querySelectorAll(selector)];
      if (scope.matches && scope.matches(selector)) found.unshift(scope);
      return found;
    };
    registry.forEach(([selector, initElement]) => within(selector).forEach(initElement));
    within('[data-refract]').forEach((el) => refract(el));
    bindPointer();
    bindPress();
    started = true;
  }

  active = canRefract();
  html.classList.toggle('glass-refraction', active);

  global.LiquidGlass = {
    version: VERSION,
    init,
    refract,
    update,
    refresh,
    enable,
    detach,
    reevaluate,
    /** Whether refraction is currently active. */
    get supported() { return active; },
    /**
     * What the modules in js/ share: not a public API, and it may change in any release.
     * The modules add select, submit, sweep, toast, toaster, activity and search to LiquidGlass.
     */
    _core: {
      html, mq, blockers, coarse, reducedMotion, isChromium, SVG_NS, num, resizeObserver,
      liquidMotion, spring, aim, stepSpring, settled, animate, rubberBand,
      SPRING_SLIDE, SPRING_PRESS, SPRING_FOLLOW, SPRING_JELLY_X, SPRING_JELLY_Y,
      clamp01, lerp, smoothstep, scrollParent, register, expose,
    },
  };

  // After the current script: in liquid-glass.js every module has registered by then; loaded
  // as separate files, the modules that come later apply themselves as they register.
  if (html.dataset.glassAuto !== 'off') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
    else Promise.resolve().then(() => init());
  }
})(typeof window !== 'undefined' ? window : this);
