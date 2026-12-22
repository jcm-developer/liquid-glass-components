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

/**
 * Selection indicator: tabs, segmented controls and sidebars whose
 * selection slides, stretches and turns into a lens.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { html, blockers, resizeObserver, liquidMotion, spring, aim, animate, scrollParent,
    SPRING_SLIDE, SPRING_PRESS, SPRING_JELLY_X } = C;

  /* ── Selection indicator ── */

  /** Items an indicator can move between. */
  const ITEM_SELECTOR = '[role="tab"], [role="radio"], [data-glass-item], .glass-tabs__tab, .glass-sidebar__link';
  /** Containers that get an indicator. */
  const INDICATOR_SELECTOR = '.glass-tabs, .glass-segmented, .glass-sidebar__nav, [data-glass-indicator]';
  /** A sidebar indicator's tail: slower than its head, so it trails behind like gel. */
  const SPRING_TRAIL = { w: 9, z: 0.85 };
  /** The indicator speed (px/s) at which a tab bar's lens magnifies fully. */
  const MAGNIFY_SPEED = 600;
  /** How far a page scrolls one way (px) before a minimizing tab bar changes. */
  const MINIMIZE_TRAVEL = 12;
  /** Within this distance of the top (px) a minimizing tab bar always shows its labels. */
  const MINIMIZE_TOP = 24;

  /**
   * Returns the ARIA attribute that marks an item as selected.
   *
   * @param {Element} item - The tab, radio or link.
   * @return {string} The attribute name.
   */
  function stateAttr(item) {
    const role = item.getAttribute('role');
    if (role === 'radio') return 'aria-checked';
    if (role === 'tab') return 'aria-selected';
    return 'aria-current';
  }

  /**
   * Shows the panel of the chosen tab and hides the others', when the tabs name their panels
   * with aria-controls. The panel comes in from the side its tab is on.
   *
   * @param {HTMLElement[]} tabs - The tabs of one tablist.
   * @param {HTMLElement} tab - The chosen tab.
   * @param {boolean} forward - Whether it comes after the tab it replaces.
   */
  function showPanel(tabs, tab, forward) {
    tabs.forEach((other) => {
      const id = other.getAttribute('aria-controls');
      const panel = id && document.getElementById(id);
      if (!panel || panel.getAttribute('role') !== 'tabpanel') return;
      if (other === tab && liquidMotion()) {
        panel.style.setProperty('--glass-tabs-from', forward ? '28px' : '-28px');
        panel.style.setProperty('--glass-tabs-o', '0');
        panel.style.setProperty('--glass-tabs-blur', '4px');
      }
      panel.hidden = other !== tab;
    });
  }

  /**
   * Adds a sliding selection indicator to a tab bar, segmented control or sidebar, with
   * roving focus and arrow keys for tab and radio groups.
   *
   * @param {HTMLElement} el - The container.
   */
  function initIndicator(el) {
    if (el.__glassIndicator) return;
    const items = [...el.querySelectorAll(ITEM_SELECTOR)]
      .filter((item) => item.closest(INDICATOR_SELECTOR) === el);
    if (!items.length) return;

    // v1 markup marked selection with a class; keep it in sync so old CSS still works.
    const activeClass = (() => {
      for (const item of items) {
        for (const c of item.classList) if (c === 'active' || c.endsWith('--active')) return c;
      }
      return null;
    })();
    const isOn = (item) => {
      const attr = stateAttr(item);
      const v = item.getAttribute(attr);
      if (attr === 'aria-current') return (!!v && v !== 'false') || (!!activeClass && item.classList.contains(activeClass));
      return v === 'true';
    };
    const setOn = (item, on) => {
      const attr = stateAttr(item);
      if (attr === 'aria-current') {
        if (on) item.setAttribute(attr, 'page');
        else item.removeAttribute(attr);
      } else {
        item.setAttribute(attr, String(on));
      }
      if (activeClass) item.classList.toggle(activeClass, on);
    };
    const current = () => items.find(isOn) || null;
    const roving = items.every((item) => /^(tab|radio)$/.test(item.getAttribute('role') || ''));
    const vertical = el.getAttribute('aria-orientation') === 'vertical' || el.classList.contains('glass-sidebar__nav');
    // A tab bar's lens magnifies what it passes over: icon and label tabs only.
    const magnify = el.classList.contains('glass-tabs') && !el.classList.contains('glass-tabs--inline');

    const indicator = document.createElement('span');
    indicator.className = 'glass-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    el.prepend(indicator);
    el.classList.add('is-enhanced');

    // Spring mode: the script moves the indicator frame by frame, so the CSS transitions on
    // its geometry would only add lag. Paint properties keep their transitions.
    const springy = html.dataset.glassLiquid !== 'off';
    const geo = {
      x: spring(0, SPRING_SLIDE),
      y: spring(0, SPRING_SLIDE),
      w: spring(0, SPRING_SLIDE),
      h: spring(0, SPRING_SLIDE),
    };
    const swell = spring(1, SPRING_PRESS);
    // A sidebar's indicator leaves a gel trail: its leading edge follows geo.y, its trailing
    // edge this slower spring, so it stretches from where it left and then catches up.
    const trail = el.classList.contains('glass-sidebar__nav') ? spring(0, SPRING_TRAIL) : null;
    const springs = [geo.x, geo.y, geo.w, geo.h, swell].concat(trail ? [trail] : []);
    const motion = { frame: 0 };
    let held = false;
    if (springy) {
      indicator.style.transition = 'opacity var(--glass-duration-fast), background var(--glass-duration-fast), box-shadow var(--glass-duration-fast)';
    }

    /**
     * Writes the spring values onto the indicator. It stretches along its travel in
     * proportion to its speed, and turns into a clear lens while held or moving fast.
     */
    function render() {
      indicator.style.setProperty('--glass-ind-x', geo.x.x + 'px');
      indicator.style.setProperty('--glass-ind-w', Math.max(0, geo.w.x) + 'px');
      const speed = Math.abs(vertical ? geo.y.v : geo.x.v);
      if (trail) {
        const h = Math.max(0, geo.h.x);
        const top = Math.min(geo.y.x, trail.x);
        const length = Math.max(geo.y.x, trail.x) + h - top;
        indicator.style.setProperty('--glass-ind-y', top + 'px');
        indicator.style.setProperty('--glass-ind-h', length + 'px');
        // The longer the trail, the thinner it gets, as gel does when pulled.
        const thin = h ? Math.min(0.14, ((length - h) / h) * 0.07) : 0;
        indicator.style.scale = (1 - thin).toFixed(4) + ' 1';
        indicator.classList.toggle('is-lens', speed > 300 && !blockers.some((m) => m.matches));
        return;
      }
      indicator.style.setProperty('--glass-ind-y', geo.y.x + 'px');
      indicator.style.setProperty('--glass-ind-h', Math.max(0, geo.h.x) + 'px');
      const k = Math.min(speed / 2400, 0.16);
      const along = ((1 + k) * swell.x).toFixed(4);
      const across = ((1 - k * 0.6) * swell.x).toFixed(4);
      indicator.style.scale = vertical ? across + ' ' + along : along + ' ' + across;
      // The clear lens look stands down under the preferences that need solid fills.
      const lens = (held || speed > 300) && !blockers.some((m) => m.matches);
      indicator.classList.toggle('is-lens', lens);
      if (magnify) magnifyUnder(held ? 1 : Math.min(1, speed / MAGNIFY_SPEED));
    }

    /**
     * Grows the content of the tabs under the lens: --glass-tab-mag is 1 for a tab centred
     * under it and falls to 0 one tab away, scaled by how much of a lens it is.
     *
     * @param {number} amount - How much of a lens the indicator is, from 0 to 1.
     */
    function magnifyUnder(amount) {
      const centre = geo.x.x + geo.w.x / 2;
      // Read every position first, then write, so the frame lays out once.
      const near = items.map((item) => Math.max(0, 1 - Math.abs(item.offsetLeft + item.offsetWidth / 2 - centre) / item.offsetWidth));
      items.forEach((item, i) => {
        const mag = near[i] * amount;
        if (mag > 0.001) item.style.setProperty('--glass-tab-mag', mag.toFixed(3));
        else item.style.removeProperty('--glass-tab-mag');
      });
    }

    /**
     * Sends the indicator springing towards a box inside the container.
     *
     * @param {Object} box - The target x, y, w and h in pixels.
     * @param {boolean} smooth - Whether to spring there or jump instantly.
     */
    function travel(box, smooth) {
      const jump = !smooth || !liquidMotion();
      Object.keys(geo).forEach((key) => {
        aim(geo[key], box[key]);
        if (jump) {
          geo[key].x = box[key];
          geo[key].v = 0;
        }
      });
      if (trail) {
        aim(trail, box.y);
        if (jump) {
          trail.x = box.y;
          trail.v = 0;
        }
      }
      if (jump) render();
      else animate(motion, springs, render);
    }

    /**
     * Returns an item's box relative to the container.
     *
     * @param {HTMLElement} item - The item.
     * @return {Object} Its x, y, w and h in pixels.
     */
    function boxOf(item) {
      return { x: item.offsetLeft, y: item.offsetTop, w: item.offsetWidth, h: item.offsetHeight };
    }

    /**
     * Moves the indicator onto an item.
     *
     * @param {?HTMLElement} item - The selected item, or null to hide the indicator.
     * @param {boolean} animate - Whether to spring there or jump instantly.
     */
    function place(item, animate) {
      if (!item) {
        indicator.style.opacity = '0';
        return;
      }
      indicator.style.opacity = '';
      if (springy) {
        travel(boxOf(item), animate);
        return;
      }
      if (!animate) indicator.classList.add('is-instant');
      indicator.style.setProperty('--glass-ind-x', item.offsetLeft + 'px');
      indicator.style.setProperty('--glass-ind-y', item.offsetTop + 'px');
      indicator.style.setProperty('--glass-ind-w', item.offsetWidth + 'px');
      indicator.style.setProperty('--glass-ind-h', item.offsetHeight + 'px');
      if (!animate) {
        void indicator.offsetWidth;
        indicator.classList.remove('is-instant');
        return;
      }
      // Restart the stretch so quick successive taps each get their squash.
      indicator.classList.remove('is-stretching');
      void indicator.offsetWidth;
      indicator.classList.add('is-stretching');
      clearTimeout(indicator._timer);
      indicator._timer = setTimeout(() => indicator.classList.remove('is-stretching'), 200);
    }

    /**
     * Selects an item, updates ARIA and announces the change.
     *
     * @param {HTMLElement} item - The item to select.
     * @param {boolean} [focus] - Whether to move focus to it.
     */
    function select(item, focus) {
      if (!item || item === current()) return;
      const forward = items.indexOf(item) > items.indexOf(current());
      if (item.getAttribute('role') === 'tab') showPanel(items, item, forward);
      items.forEach((other) => {
        setOn(other, other === item);
        if (roving) other.tabIndex = other === item ? 0 : -1;
      });
      place(item, true);
      if (focus) item.focus();
      el.dispatchEvent(new CustomEvent('glass:change', {
        bubbles: true,
        detail: { item, value: item.dataset.value, index: items.indexOf(item) },
      }));
    }

    if (roving) items.forEach((item) => { item.tabIndex = isOn(item) ? 0 : -1; });
    let dragged = false;
    el.addEventListener('click', (e) => {
      // A drag already chose its item on release; the click that follows it must not.
      if (dragged) return;
      const item = e.target.closest && e.target.closest(ITEM_SELECTOR);
      if (item && items.includes(item)) select(item);
    });

    /**
     * Returns the item whose centre is closest to a point along the container's axis.
     *
     * @param {number} at - The point in pixels from the container's left edge.
     * @return {HTMLElement} The nearest item.
     */
    function nearest(at) {
      let best = items[0];
      let gap = Infinity;
      items.forEach((item) => {
        const d = Math.abs(item.offsetLeft + item.offsetWidth / 2 - at);
        if (d < gap) {
          gap = d;
          best = item;
        }
      });
      return best;
    }

    // Horizontal bars can be scrubbed: press, drag the lens across, release on an item.
    if (springy && !vertical) {
      el.style.touchAction = 'pan-y';
      // A link would start the browser's own drag and cancel the scrub.
      items.forEach((item) => { if (item.matches('a[href]')) item.draggable = false; });
      let drag = null;

      /**
       * Ends a press or drag, selecting the item under the lens when it was dragged.
       *
       * @param {boolean} commit - Whether to select the item under the lens.
       */
      const finish = (commit) => {
        if (!drag) return;
        const moved = drag.moved;
        drag = null;
        held = false;
        aim(swell, 1, SPRING_JELLY_X);
        if (moved) {
          dragged = true;
          setTimeout(() => { dragged = false; }, 0);
          const target = commit ? nearest(geo.x.to + geo.w.to / 2) : current();
          if (target && target !== current()) {
            select(target, roving);
            // A link bar navigates: released on a link, follow it as a click would.
            if (target.matches('a[href]')) target.click();
          } else place(current(), true);
        }
        animate(motion, springs, render);
      };

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !liquidMotion()) return;
        const item = e.target.closest && e.target.closest(ITEM_SELECTOR);
        if (!item || !items.includes(item)) return;
        drag = { id: e.pointerId, x0: e.clientX, moved: false };
        // Pressing the selected item lifts it into a lens straight away.
        if (item === current()) {
          held = true;
          aim(swell, 1.12, SPRING_PRESS);
          animate(motion, springs, render);
        }
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved) {
          if (Math.abs(e.clientX - drag.x0) < 6) return;
          drag.moved = true;
          held = true;
          aim(swell, 1.12, SPRING_PRESS);
          el.setPointerCapture(e.pointerId);
        }
        const at = e.clientX - el.getBoundingClientRect().left - el.clientLeft;
        const under = nearest(at);
        const first = items[0];
        const last = items[items.length - 1];
        const w = under.offsetWidth;
        const x = Math.max(first.offsetLeft, Math.min(last.offsetLeft + last.offsetWidth - w, at - w / 2));
        travel({ x, y: under.offsetTop, w, h: under.offsetHeight }, true);
      });
      el.addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) finish(true); });
      el.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) finish(false); });
      el.addEventListener('lostpointercapture', (e) => { if (drag && e.pointerId === drag.id) finish(true); });
    }
    if (roving) {
      el.addEventListener('keydown', (e) => {
        const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
        const next = vertical ? 'ArrowDown' : 'ArrowRight';
        const index = items.indexOf(current());
        let target = null;
        if (e.key === prev) target = items[(index - 1 + items.length) % items.length];
        else if (e.key === next) target = items[(index + 1) % items.length];
        else if (e.key === 'Home') target = items[0];
        else if (e.key === 'End') target = items[items.length - 1];
        if (!target) return;
        e.preventDefault();
        select(target, true);
      });
    }

    const sync = () => place(current(), false);
    if (resizeObserver) new ResizeObserver(sync).observe(el);
    // Item widths change once web fonts load.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
    sync();
    el.__glassIndicator = { select, sync, items, current };
  }

  /**
   * Minimizes a .glass-tabs--minimize tab bar to its icons while the page scrolls down, and
   * opens its labels again when it scrolls back up, reaches the top or the bar takes focus.
   * It follows its nearest scrolling ancestor, else the window.
   *
   * @param {HTMLElement} el - The tab bar.
   */
  function initMinimize(el) {
    if (el.__glassMinimize) return;
    el.__glassMinimize = true;
    const scroller = scrollParent(el);
    const top = () => (scroller ? scroller.scrollTop : global.scrollY);
    let last = top();
    let run = 0;
    const set = (on) => el.classList.toggle('is-minimized', on);
    (scroller || global).addEventListener('scroll', () => {
      const y = top();
      const d = y - last;
      last = y;
      // Distance travelled in one direction: a change of direction starts it again.
      run = Math.sign(d) === Math.sign(run) ? run + d : d;
      if (y <= MINIMIZE_TOP) set(false);
      else if (run > MINIMIZE_TRAVEL) set(true);
      else if (run < -MINIMIZE_TRAVEL) set(false);
    }, { passive: true });
    el.addEventListener('focusin', () => set(false));
  }

  /**
   * Selects an item of an initialised tab bar, segmented control or sidebar.
   *
   * @param {HTMLElement} container - The indicator container.
   * @param {number|HTMLElement} target - The item or its index.
   */
  function select(container, target) {
    const api = container && container.__glassIndicator;
    if (!api) return;
    api.select(typeof target === 'number' ? api.items[target] : target);
  }

  C.register(INDICATOR_SELECTOR, initIndicator);
  C.register('.glass-tabs--minimize', initMinimize);
  C.expose('select', select);
})(typeof window !== 'undefined' ? window : this);

/**
 * Toggle: aria-checked switching for .glass-toggle.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Toggle ── */

  /**
   * Makes a button switch flip its aria-checked state on click.
   *
   * @param {HTMLElement} el - The .glass-toggle button.
   */
  function initToggle(el) {
    if (el.__glassToggle || el.tagName === 'INPUT') return;
    el.__glassToggle = true;
    el.addEventListener('click', () => {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      const on = el.getAttribute('aria-checked') !== 'true';
      el.setAttribute('aria-checked', String(on));
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { checked: on } }));
    });
  }

  C.register('.glass-toggle', initToggle);
})(typeof window !== 'undefined' ? window : this);

/**
 * Input: a .glass-input that shakes off a wrong entry like gel, and the password eye.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, animate } = C;

  /* ── Input ── */

  /** The shake: quick and barely damped, so the field swings a few times like gel. */
  const SPRING_INPUT_SHAKE = { w: 38, z: 0.2 };
  /** The sideways kick a wrong entry gives the field (px/s). */
  const INPUT_KICK = 330;
  /** How much the field squashes per px/s of speed: it stretches along its swing. */
  const INPUT_SQUASH = 1 / 5000;

  /**
   * Finds the error message of a field: the .glass-field__error that aria-describedby or
   * aria-errormessage names.
   *
   * @param {HTMLElement} input - The .glass-input.
   * @return {?HTMLElement} The message, or null.
   */
  function errorOf(input) {
    const ids = ((input.getAttribute('aria-errormessage') || '') + ' ' + (input.getAttribute('aria-describedby') || '')).trim();
    if (!ids) return null;
    for (const id of ids.split(/\s+/)) {
      const el = document.getElementById(id);
      if (el && el.classList.contains('glass-field__error')) return el;
    }
    return null;
  }

  /**
   * Shakes a field once, and condenses its error message again. Runs each time the page sets
   * aria-invalid="true", even when it was already true, so every refused try answers.
   *
   * @param {HTMLElement} input - The .glass-input.
   */
  function refuse(input) {
    const error = errorOf(input);
    if (error) {
      // Replays the CSS condense: drop the animation for one style pass, then give it back.
      error.style.animation = 'none';
      void error.offsetWidth;
      error.style.animation = '';
    }
    if (!liquidMotion()) return;
    // A password field shakes with its eye: the shared box moves, not the input alone.
    const box = input.closest('.glass-field__control') || input;
    const st = box.__glassShake || (box.__glassShake = { frame: 0, x: spring(0, SPRING_INPUT_SHAKE) });
    st.x.v -= INPUT_KICK;
    const render = () => {
      const squash = Math.min(0.05, Math.abs(st.x.v) * INPUT_SQUASH);
      box.style.setProperty('--glass-input-x', st.x.x.toFixed(2) + 'px');
      box.style.setProperty('--glass-input-sx', (1 + squash).toFixed(4));
      box.style.setProperty('--glass-input-sy', (1 - squash * 0.8).toFixed(4));
    };
    box.classList.add('is-liquid');
    render();
    animate(st, [st.x], render, () => {
      box.classList.remove('is-liquid');
      ['--glass-input-x', '--glass-input-sx', '--glass-input-sy'].forEach((p) => box.style.removeProperty(p));
    });
  }

  let watcher = null;

  /**
   * Watches a field's aria-invalid: setting it to "true" shakes the field. One observer serves
   * every field.
   *
   * @param {HTMLElement} input - The .glass-input.
   */
  function initInput(input) {
    if (input.__glassInput) return;
    input.__glassInput = true;
    if (!watcher) {
      watcher = new MutationObserver((records) => {
        records.forEach((r) => {
          if (r.target.getAttribute('aria-invalid') === 'true') refuse(r.target);
        });
      });
    }
    watcher.observe(input, { attributes: true, attributeFilter: ['aria-invalid'] });
  }

  /**
   * Makes a .glass-field__reveal button show and hide the password in its field: it flips
   * the input between type="password" and type="text" and sets aria-pressed, which opens
   * the eye in CSS. The caret stays where it was.
   *
   * @param {HTMLElement} button - The .glass-field__reveal.
   */
  function initReveal(button) {
    if (button.__glassReveal) return;
    const input = button.parentElement && button.parentElement.querySelector('.glass-input');
    if (!input) return;
    button.__glassReveal = true;
    button.addEventListener('click', () => {
      const shown = button.getAttribute('aria-pressed') !== 'true';
      const focused = document.activeElement === input;
      const start = input.selectionStart;
      const end = input.selectionEnd;
      input.type = shown ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(shown));
      if (focused && start != null) input.setSelectionRange(start, end);
    });
  }

  /**
   * Makes a .glass-field__clear button empty its field and hand the caret back to it, since
   * the button goes away. The page hears a normal 'input' event, as if the text had been deleted.
   *
   * @param {HTMLElement} button - The .glass-field__clear.
   */
  function initClear(button) {
    if (button.__glassClear) return;
    const input = button.parentElement && button.parentElement.querySelector('.glass-input');
    if (!input) return;
    button.__glassClear = true;
    button.addEventListener('click', () => {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    });
  }

  C.register('.glass-input', initInput);
  C.register('.glass-field__reveal', initReveal);
  C.register('.glass-field__clear', initClear);
})(typeof window !== 'undefined' ? window : this);

/**
 * Code field: drops the digits of a .glass-code into their cells.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Code field ── */

  /**
   * Shows what a .glass-code's input holds in its cells, one digit each, and answers a refused
   * code with a shake each time aria-invalid is set. Fires 'glass:complete' when it is full.
   *
   * @param {HTMLElement} el - The .glass-code.
   */
  function initCode(el) {
    if (el.__glassCode) return;
    const input = el.querySelector('.glass-code__input');
    const cells = [...el.querySelectorAll('.glass-code__cell')];
    if (!input || !cells.length) return;
    el.__glassCode = true;
    cells.forEach((cell, i) => cell.style.setProperty('--glass-code-i', i));

    /** Marks the cell the caret is in. */
    const point = () => {
      const at = Math.min(input.selectionStart || 0, cells.length - 1);
      cells.forEach((cell, i) => cell.classList.toggle('is-current', i === at));
    };

    /** Puts each digit in its cell. Only a digit that changed is made anew, so only it falls. */
    const show = () => {
      cells.forEach((cell, i) => {
        const digit = input.value[i] || '';
        if (cell.textContent.trim() === digit && (digit || !cell.firstChild)) return;
        if (!digit) {
          cell.replaceChildren();
          return;
        }
        const drop = document.createElement('span');
        drop.className = 'glass-code__digit';
        drop.textContent = digit;
        cell.replaceChildren(drop);
      });
      point();
    };

    input.addEventListener('input', () => {
      if (input.inputMode === 'numeric' && /\D/.test(input.value)) {
        const at = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
        input.value = input.value.replace(/\D/g, '');
        input.setSelectionRange(at, at);
      }
      input.removeAttribute('aria-invalid');
      el.classList.remove('is-accepted', 'is-refused');
      show();
      if (input.value.length === cells.length) {
        el.dispatchEvent(new CustomEvent('glass:complete', { bubbles: true, detail: { value: input.value } }));
      }
    });
    // The input's own letters do not sit under the cells, so the press picks the digit.
    input.addEventListener('pointerdown', (e) => {
      if (input.disabled || e.button !== 0) return;
      e.preventDefault();
      const at = cells.findIndex((cell) => e.clientX <= cell.getBoundingClientRect().right);
      const from = Math.min(at < 0 ? cells.length : at, input.value.length);
      input.focus();
      input.setSelectionRange(from, Math.min(from + 1, input.value.length));
      point();
    });
    document.addEventListener('selectionchange', () => { if (document.activeElement === input) point(); });
    input.addEventListener('selectionchange', point);
    if (input.form) input.form.addEventListener('reset', () => setTimeout(show, 0));

    new MutationObserver(() => {
      if (input.getAttribute('aria-invalid') !== 'true') return;
      el.classList.remove('is-refused', 'is-accepted');
      void el.offsetWidth;
      el.classList.add('is-refused');
    }).observe(input, { attributes: true, attributeFilter: ['aria-invalid'] });
    show();
  }

  C.register('.glass-code', initCode);
})(typeof window !== 'undefined' ? window : this);

/**
 * File upload: a .glass-upload that swells under dragged files and lists the ones it holds.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── File upload ── */

  /**
   * Writes a file size the way a person reads it.
   *
   * @param {number} bytes - The size in bytes.
   * @return {string} The size in B, KB or MB, in the reader's number format.
   */
  function fileSize(bytes) {
    if (bytes < 1000) return bytes + ' B';
    const kb = bytes / 1000;
    if (kb < 1000) return Math.round(kb).toLocaleString() + ' KB';
    return (kb / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' MB';
  }

  /**
   * Lists the files a .glass-upload's input holds, and sets .is-over while something is
   * dragged over it. The input itself takes the drop, so the files are the form's own.
   *
   * @param {HTMLElement} el - The .glass-upload.
   */
  function initUpload(el) {
    if (el.__glassUpload) return;
    const input = el.querySelector('.glass-upload__input');
    const list = el.querySelector('.glass-upload__list');
    if (!input) return;
    el.__glassUpload = true;
    const over = (on) => el.classList.toggle('is-over', on);
    input.addEventListener('dragenter', () => { if (!input.disabled) over(true); });
    input.addEventListener('dragleave', () => over(false));
    input.addEventListener('drop', () => over(false));

    const show = () => {
      if (!list) return;
      list.replaceChildren(...[...input.files].map((file, i) => {
        const row = document.createElement('li');
        row.className = 'glass-upload__file';
        row.style.setProperty('--glass-upload-i', i);
        const name = document.createElement('span');
        name.className = 'glass-upload__name';
        name.textContent = file.name;
        const size = document.createElement('span');
        size.className = 'glass-upload__size';
        size.textContent = fileSize(file.size);
        row.append(name, size);
        return row;
      }));
    };
    input.addEventListener('change', show);
    // A reset empties the input after its event.
    if (input.form) input.form.addEventListener('reset', () => setTimeout(show, 0));
    show();
  }

  C.register('.glass-upload', initUpload);
})(typeof window !== 'undefined' ? window : this);

/**
 * Composer: a message field that grows like gel, sends on Enter and fires 'glass:send'.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { coarse, liquidMotion, spring, aim, animate } = C;

  /* ── Composer ── */

  /** The field's height, in pixels: it lands on the new line with a small overshoot. */
  const SPRING_COMPOSER_GROW = { w: 20, z: 0.66 };
  /** The glass's own give, as a share of its size: loose, so it jiggles back like gel. */
  const SPRING_COMPOSER_GIVE = { w: 21, z: 0.32 };
  /** How hard an added pixel of height stretches the glass (1/s per px). */
  const COMPOSER_STRETCH = 0.05;
  /** The most added height that counts, so a long paste does not throw the glass (px). */
  const COMPOSER_STRETCH_MAX = 40;
  /** How hard sending squashes it (1/s). */
  const COMPOSER_SQUASH = 1.6;

  /**
   * Runs a .glass-composer: Enter sends (Shift + Enter, or Enter on a touch keyboard, breaks
   * the line), a suggestion fills the field, and sending fires a bubbling, cancelable
   * 'glass:send' ({ value }) and empties the field unless it is cancelled. A form with an action
   * is left to submit; an empty message or aria-busy="true" holds it. With spring physics the
   * field's height rides a spring and the glass stretches with it
   * (--glass-composer-sx, --glass-composer-sy under is-liquid).
   *
   * @param {HTMLFormElement} form - The .glass-composer.
   */
  function initComposer(form) {
    if (form.__glassComposer) return;
    const field = form.querySelector('.glass-composer__field');
    if (!field) return;
    const icon = form.querySelector('.glass-composer__send svg');
    const st = { frame: 0, h: spring(0, SPRING_COMPOSER_GROW), give: spring(0, SPRING_COMPOSER_GIVE) };
    form.__glassComposer = st;

    const render = () => {
      field.style.height = st.h.x.toFixed(2) + 'px';
      form.style.setProperty('--glass-composer-sy', (1 + st.give.x).toFixed(4));
      form.style.setProperty('--glass-composer-sx', (1 - st.give.x * 0.4).toFixed(4));
    };
    const rest = () => {
      form.classList.remove('is-liquid');
      form.style.removeProperty('--glass-composer-sx');
      form.style.removeProperty('--glass-composer-sy');
      field.style.overflowY = '';
    };

    /**
     * Measures the height the text asks for, within the field's own limits.
     *
     * @return {{h: number, full: boolean}} The height in pixels, and whether the text needs more
     *     than the field may take.
     */
    const wanted = () => {
      const now = field.style.height;
      field.style.height = 'auto';
      const max = parseFloat(global.getComputedStyle(field).maxHeight) || Infinity;
      const text = field.scrollHeight;
      field.style.height = now;
      return { h: Math.min(text, max), full: text > max };
    };

    /**
     * Takes the field to the height of its text, on the spring when it may move.
     *
     * @param {number} [kick] - A push on the glass, as a share of its size per second.
     */
    const fit = (kick) => {
      const { h, full } = wanted();
      if (!liquidMotion() || !st.h.to) {
        // No motion, or the first measure: nothing to move from.
        st.h.x = st.h.to = h;
        field.style.height = h + 'px';
        if (!kick || !liquidMotion()) return;
      }
      const by = h - st.h.to;
      if (!by && !kick) return;
      aim(st.h, h);
      st.give.v += Math.max(-COMPOSER_STRETCH_MAX, Math.min(COMPOSER_STRETCH_MAX, by)) * COMPOSER_STRETCH + (kick || 0);
      form.classList.add('is-liquid');
      // A field still growing is shorter than its text for a moment: no scrollbar for that.
      field.style.overflowY = full ? '' : 'hidden';
      render();
      animate(st, [st.h, st.give], render, rest);
    };

    /** Empties the field after a send: the arrow flies off and the glass gives. */
    const sent = () => {
      field.value = '';
      if (icon && liquidMotion()) {
        form.classList.remove('is-sending');
        void form.offsetWidth; // restart the arrow
        form.classList.add('is-sending');
      }
      fit(-COMPOSER_SQUASH);
    };

    field.addEventListener('input', () => fit());
    field.addEventListener('keydown', (e) => {
      // While an input method composes a word, Enter accepts the word.
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || coarse.matches) return;
      e.preventDefault();
      form.requestSubmit();
    });
    form.addEventListener('click', (e) => {
      const suggestion = e.target.closest && e.target.closest('.glass-composer__suggestion');
      if (!suggestion) return;
      field.value = suggestion.textContent.trim();
      field.focus();
      fit();
    });
    form.addEventListener('submit', (e) => {
      const value = field.value.trim();
      if (!value || form.getAttribute('aria-busy') === 'true') {
        e.preventDefault();
        return;
      }
      if (form.hasAttribute('action')) return;
      e.preventDefault();
      const event = new CustomEvent('glass:send', { bubbles: true, cancelable: true, detail: { value } });
      if (form.dispatchEvent(event)) sent();
    });
    form.addEventListener('animationend', (e) => {
      if (e.animationName === 'glass-composer-send') form.classList.remove('is-sending');
    });
    // A new width wraps the text anew; a hidden composer measures once it shows.
    if ('ResizeObserver' in global) {
      let width = 0;
      new ResizeObserver(() => {
        if (!field.clientWidth || field.clientWidth === width) return;
        width = field.clientWidth;
        st.h.x = st.h.to = wanted().h;
        field.style.height = st.h.x + 'px';
      }).observe(field);
    }
  }

  C.register('.glass-composer', initComposer);
})(typeof window !== 'undefined' ? window : this);

/**
 * Radio: the fill of a .glass-radio travels from the old choice to the new one as a drop.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Radio ── */

  /** The drop overshoots the new choice a little and settles. */
  const SPRING_RADIO = { w: 15, z: 0.62 };
  /** How much longer the drop gets along its way, at mid flight (1 = twice as long). */
  const RADIO_STRETCH = 0.55;
  /** How much thinner it gets across at the same moment. */
  const RADIO_SQUEEZE = 0.22;
  /** The part of the way after which the dot starts to grow back (0..1). */
  const RADIO_DOT_FROM = 0.7;
  /** Custom properties the flight writes, cleared when it ends. */
  const RADIO_PROPS = ['--glass-radio-x', '--glass-radio-y', '--glass-radio-sx', '--glass-radio-sy', '--glass-radio-dot'];

  /**
   * Finds where a radio's group keeps its last checked label: radios share a group by name
   * inside the same form, or inside the document when they have none.
   *
   * @param {HTMLInputElement} input - A radio input.
   * @return {Object} The record: group name to the .glass-radio last checked.
   */
  function radioGroups(input) {
    const root = input.form || document;
    if (!root.__glassRadios) root.__glassRadios = {};
    return root.__glassRadios;
  }

  /**
   * Makes a .glass-radio receive its fill from the choice it replaces: on change, the accent
   * disc starts over the old mark, stretches along the way and springs into the new one,
   * and the dot grows back at the end. It sets .is-liquid and the --glass-radio-*
   * properties while it flies. Without spring physics, or with no earlier choice in sight,
   * the CSS fills the mark in place.
   *
   * @param {HTMLElement} el - The .glass-radio label.
   */
  function initRadio(el) {
    if (el.__glassRadio) return;
    const input = el.querySelector('.glass-radio__input');
    const mark = el.querySelector('.glass-radio__mark');
    if (!input || !mark) return;
    const st = { frame: 0, p: spring(1, SPRING_RADIO) };
    el.__glassRadio = st;
    if (input.checked) radioGroups(input)[input.name] = el;

    /** Ends the flight and hands the mark back to the CSS. */
    const land = () => {
      el.classList.remove('is-liquid');
      RADIO_PROPS.forEach((prop) => el.style.removeProperty(prop));
    };

    input.addEventListener('change', () => {
      if (!input.checked) return;
      const groups = radioGroups(input);
      const from = groups[input.name];
      groups[input.name] = el;
      const fromMark = from && from !== el && from.isConnected && from.querySelector('.glass-radio__mark');
      if (!fromMark || !liquidMotion()) return;
      const a = fromMark.getBoundingClientRect();
      const b = mark.getBoundingClientRect();
      if (!a.width || !b.width) return;
      // Centres, so a mark still swollen from the press does not shift the path.
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const sideways = Math.abs(dx) > Math.abs(dy);
      st.p.x = 0;
      st.p.v = 0;
      aim(st.p, 1, SPRING_RADIO);
      const render = () => {
        const p = st.p.x;
        const mid = Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
        const along = 1 + RADIO_STRETCH * mid;
        const across = 1 - RADIO_SQUEEZE * mid;
        el.style.setProperty('--glass-radio-x', (dx * (1 - p)).toFixed(2) + 'px');
        el.style.setProperty('--glass-radio-y', (dy * (1 - p)).toFixed(2) + 'px');
        el.style.setProperty('--glass-radio-sx', (sideways ? along : across).toFixed(4));
        el.style.setProperty('--glass-radio-sy', (sideways ? across : along).toFixed(4));
        el.style.setProperty('--glass-radio-dot', Math.min(1.15, Math.max(0, (p - RADIO_DOT_FROM) / (1 - RADIO_DOT_FROM))).toFixed(4));
      };
      el.classList.add('is-liquid');
      render();
      animate(st, [st.p], render, land);
    });
  }

  C.register('.glass-radio', initRadio);
})(typeof window !== 'undefined' ? window : this);

/**
 * Slider: fill percentage and linked <output> for input.glass-slider.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { num } = C;

  /* ── Slider ── */

  /**
   * Keeps a slider's filled track and its linked <output> in sync with its value.
   *
   * @param {HTMLInputElement} el - The .glass-slider range input.
   */
  function initSlider(el) {
    if (el.__glassSlider) return;
    el.__glassSlider = true;
    const output = el.id ? document.querySelector('output[for~="' + el.id + '"]') : null;
    const suffix = el.dataset.suffix != null ? el.dataset.suffix : '';
    const sync = () => {
      const min = num(el.min, 0);
      const max = num(el.max, 100);
      const pct = ((num(el.value, 0) - min) / (max - min || 1)) * 100;
      el.style.setProperty('--glass-slider-pct', pct + '%');
      if (output) output.textContent = el.value + suffix;
    };
    el.addEventListener('input', sync);
    sync();
  }

  C.register('input.glass-slider', initSlider);
})(typeof window !== 'undefined' ? window : this);

/**
 * Range slider: two thumbs on one track that fuse like drops, for .glass-range.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { num, liquidMotion, spring, aim, animate, clamp01, SVG_NS } = C;

  /* ── Range slider ── */

  /** Each thumb after its value: quick, with a touch of overshoot. */
  const SPRING_RANGE = { w: 34, z: 0.72 };
  /** Track shares per second at which a thumb is stretched the most. */
  const RANGE_FAST = 3;
  /** The most a thumb stretches along its way. */
  const RANGE_STRETCH = 0.3;
  /** How far the pointer must move (px) to tell which of two thumbs in one place it takes. */
  const RANGE_PART = 2;
  const GOO_ID = 'glass-range-goo';

  /** Adds the filter that melts near thumbs into one and opens the held one, once per page. */
  function addGoo() {
    if (document.getElementById(GOO_ID)) return;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    // Blurred, two near shapes overlap; the steep alpha curve gives the sum a hard edge again:
    // that is the neck, and the sharp thumbs go back on top of it. A held thumb is painted red
    // (alpha without green), and its shape is cut out of the white for the lens to show in.
    svg.innerHTML = '<filter id="' + GOO_ID + '" x="-10%" y="-60%" width="120%" height="220%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="4"/>' +
      '<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 20 -8" result="neck"/>' +
      '<feColorMatrix in="SourceAlpha" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0" result="thumbs"/>' +
      '<feMerge result="white"><feMergeNode in="neck"/><feMergeNode in="thumbs"/></feMerge>' +
      '<feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -1 0 1 0"/>' +
      '<feMorphology operator="dilate" radius="1" result="held"/>' +
      '<feComposite in="white" in2="held" operator="out"/>' +
      '</filter>';
    document.body.appendChild(svg);
  }

  /**
   * Runs a .glass-range: keeps its two inputs in order, its fill, thumbs and <output> in step
   * with them, and lets a press anywhere on the track take the nearest thumb.
   *
   * @param {HTMLElement} el - The .glass-range.
   */
  function initRange(el) {
    if (el.__glassRange) return;
    const inputs = [...el.querySelectorAll('.glass-range__input')];
    const thumbs = [...el.querySelectorAll('.glass-range__thumb')];
    if (inputs.length !== 2 || thumbs.length !== 2) return;
    el.__glassRange = true;
    const wrap = el.closest('.glass-slider-wrap');
    const output = wrap && wrap.querySelector('output');
    const min = num(inputs[0].min, 0);
    const span = num(inputs[0].max, 100) - min || 1;
    const gap = num(el.dataset.gap, 0);
    const share = (i) => (num(inputs[i].value, min) - min) / span;
    const st = { frame: 0, springs: [spring(share(0), SPRING_RANGE), spring(share(1), SPRING_RANGE)] };

    // The clear lens of the held thumb, over the filter. It stays with it while it fades.
    const lens = document.createElement('span');
    lens.className = 'glass-range__lens';
    lens.setAttribute('aria-hidden', 'true');
    el.append(lens);
    let lensAt = 0;

    const render = () => {
      st.springs.forEach((s, i) => {
        el.style.setProperty(i ? '--glass-range-hi' : '--glass-range-lo', clamp01(s.x).toFixed(4));
        const pull = Math.min(1, Math.abs(s.v) / RANGE_FAST) * RANGE_STRETCH;
        (i === lensAt ? [thumbs[i], lens] : [thumbs[i]]).forEach((t) => {
          t.style.setProperty('--glass-range-sx', (1 + pull).toFixed(3));
          t.style.setProperty('--glass-range-sy', (1 - pull * 0.5).toFixed(3));
        });
        if (i === lensAt) lens.style.setProperty('--glass-range-at', clamp01(s.x).toFixed(4));
      });
    };

    /** Follows the inputs' values, on springs where motion is allowed. */
    const sync = () => {
      if (output) {
        const dress = (v) => (el.dataset.prefix || '') + v + (el.dataset.suffix || '');
        output.textContent = dress(inputs[0].value) + ' \u2013 ' + dress(inputs[1].value);
      }
      el.classList.toggle('is-far', share(0) > 0.5);
      st.springs.forEach((s, i) => aim(s, share(i)));
      if (liquidMotion()) {
        animate(st, st.springs, render);
        return;
      }
      st.springs.forEach((s) => { s.x = s.to; s.v = 0; });
      render();
    };

    /** Holds an input on its own side of the other one. */
    const hold = (i) => {
      const other = num(inputs[1 - i].value, min);
      const value = num(inputs[i].value, min);
      if (i === 0 && value > other - gap) inputs[0].value = other - gap;
      if (i === 1 && value < other + gap) inputs[1].value = other + gap;
    };

    inputs.forEach((input, i) => input.addEventListener('input', () => {
      hold(i);
      sync();
      el.dispatchEvent(new CustomEvent('glass:change', {
        bubbles: true,
        detail: { low: num(inputs[0].value, min), high: num(inputs[1].value, min) },
      }));
    }));

    el.addEventListener('keydown', () => el.classList.remove('is-pointed'));
    el.addEventListener('focusout', () => el.classList.remove('is-pointed'));
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || inputs[0].disabled) return;
      e.preventDefault();
      const box = el.getBoundingClientRect();
      const w = thumbs[0].offsetWidth;
      const at = (x) => clamp01((x - box.left - w / 2) / (box.width - w));
      const near = [0, 1].map((i) => Math.abs(at(e.clientX) - share(i)));
      // Two thumbs in one place: which one it is depends on where the pointer goes.
      let held = share(0) === share(1) ? -1 : (near[0] <= near[1] ? 0 : 1);
      const take = () => {
        lensAt = held;
        render();
        thumbs[held].classList.add('is-held');
        lens.classList.add('is-held');
        inputs[held].focus({ preventScroll: true });
        el.classList.add('is-pointed');
      };
      const move = (x) => {
        if (held < 0) {
          if (Math.abs(x - e.clientX) < RANGE_PART) return;
          held = x < e.clientX ? 0 : 1;
          take();
        }
        const before = inputs[held].value;
        inputs[held].value = min + at(x) * span;
        hold(held);
        if (inputs[held].value !== before) inputs[held].dispatchEvent(new Event('input', { bubbles: true }));
      };
      if (held >= 0) {
        take();
        move(e.clientX);
      } else if (near[0] * (box.width - w) > w / 2) {
        // Pressed away from both: the one on that side comes.
        held = at(e.clientX) < share(0) ? 0 : 1;
        take();
        move(e.clientX);
      }
      const follow = (ev) => { if (ev.pointerId === e.pointerId) move(ev.clientX); };
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        document.removeEventListener('pointermove', follow);
        document.removeEventListener('pointerup', end);
        document.removeEventListener('pointercancel', end);
        if (held < 0) return;
        thumbs[held].classList.remove('is-held');
        lens.classList.remove('is-held');
        inputs[held].dispatchEvent(new Event('change', { bubbles: true }));
      };
      document.addEventListener('pointermove', follow);
      document.addEventListener('pointerup', end);
      document.addEventListener('pointercancel', end);
    });
    if (inputs[0].form) inputs[0].form.addEventListener('reset', () => setTimeout(sync, 0));

    addGoo();
    el.classList.add('is-driven', 'is-liquid');
    sync();
  }

  C.register('.glass-range', initRange);
})(typeof window !== 'undefined' ? window : this);

/**
 * Progress: the fill of a .glass-progress follows aria-valuenow on a spring.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Progress ── */

  /** Soft and a little loose, so a jump in the value surges past and settles. */
  const SPRING_PROGRESS = { w: 9, z: 0.62 };
  /** Fill speed (track lengths per second) at which the head is fully swollen. */
  const PROGRESS_SURGE_SPEED = 1.1;

  /**
   * Reads how full a progress bar is from its ARIA values.
   *
   * @param {HTMLElement} el - The .glass-progress.
   * @return {?number} The share from 0 to 1, or null while the amount is unknown.
   */
  function progressShare(el) {
    if (!el.hasAttribute('aria-valuenow')) return null;
    const min = Number(el.getAttribute('aria-valuemin') || 0);
    const max = Number(el.getAttribute('aria-valuemax') || 100);
    const now = Number(el.getAttribute('aria-valuenow'));
    if (!(max > min) || Number.isNaN(now)) return 0;
    return Math.min(1, Math.max(0, (now - min) / (max - min)));
  }

  /**
   * Keeps a .glass-progress in step with aria-valuenow: whenever the attribute changes, a
   * spring moves --glass-progress (0 to 1) to the new share and --glass-progress-surge
   * (0 to 1, from the fill's speed) swells the head of the fill; .is-liquid is set while it
   * moves. Without spring physics the value is written at once and the CSS transition moves
   * the fill. Removing aria-valuenow hands the bar to its indeterminate animation.
   *
   * @param {HTMLElement} el - The .glass-progress.
   */
  function initProgress(el) {
    if (el.__glassProgress) return;
    const first = progressShare(el);
    const st = { frame: 0, p: spring(first || 0, SPRING_PROGRESS) };
    el.__glassProgress = st;

    const render = () => {
      el.style.setProperty('--glass-progress', Math.min(1, Math.max(0, st.p.x)).toFixed(4));
      el.style.setProperty('--glass-progress-surge', Math.min(1, Math.abs(st.p.v) / PROGRESS_SURGE_SPEED).toFixed(3));
    };
    const rest = () => {
      el.classList.remove('is-liquid');
      el.style.removeProperty('--glass-progress-surge');
    };
    const sync = () => {
      const to = progressShare(el);
      if (to === null) return;
      if (!liquidMotion()) {
        st.p.x = st.p.to = to;
        st.p.v = 0;
        rest();
        el.style.setProperty('--glass-progress', to.toFixed(4));
        return;
      }
      aim(st.p, to);
      el.classList.add('is-liquid');
      animate(st, [st.p], render, rest);
    };

    if (first !== null) el.style.setProperty('--glass-progress', first.toFixed(4));
    new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'] });
  }

  C.register('.glass-progress', initProgress);
})(typeof window !== 'undefined' ? window : this);

/**
 * Stepper: a .glass-stepper whose number rolls like a counter and whose pill gives at a limit.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Stepper ── */

  /** The number rolls in and settles with a small overshoot. */
  const SPRING_STEPPER_ROLL = { w: 22, z: 0.7 };
  /** The pill's give at a limit: loose, so it wobbles back like gel. */
  const SPRING_STEPPER_GIVE = { w: 30, z: 0.32 };
  /** How fast the pill is pushed when a press goes past a limit (px/s). */
  const STEPPER_GIVE_PUSH = 340;
  /** How long a button is held before it starts to repeat (ms). */
  const STEPPER_HOLD = 420;
  /** The time between repeats while it is held (ms). */
  const STEPPER_REPEAT = 90;

  /**
   * Reads a number from a data attribute.
   *
   * @param {HTMLElement} el - The element.
   * @param {string} name - The data key.
   * @param {number} fallback - The value when it is missing or not a number.
   * @return {number} The number.
   */
  function dataNumber(el, name, fallback) {
    const v = parseFloat(el.dataset[name]);
    return Number.isFinite(v) ? v : fallback;
  }

  /**
   * Turns a .glass-stepper into a working stepper. Its buttons ([data-glass-step] = -1 or 1)
   * move the value by data-step within data-min and data-max; at a limit the button gets
   * aria-disabled. With spring physics the old number rolls out as the new one rolls in
   * (--glass-stepper-roll, --glass-stepper-dir), a press past a limit pushes the pill
   * (--glass-stepper-give), and holding a button repeats it. Fires 'glass:change'
   * ({ value }) on the stepper.
   *
   * @param {HTMLElement} el - The .glass-stepper.
   */
  function initStepper(el) {
    if (el.__glassStepper) return;
    const output = el.querySelector('.glass-stepper__value');
    const buttons = [...el.querySelectorAll('[data-glass-step]')];
    if (!output || !buttons.length) return;
    const st = { frame: 0, roll: spring(0, SPRING_STEPPER_ROLL), give: spring(0, SPRING_STEPPER_GIVE) };
    el.__glassStepper = st;
    const min = dataNumber(el, 'min', -Infinity);
    const max = dataNumber(el, 'max', Infinity);
    const step = dataNumber(el, 'step', 1);
    // Decimal places of the step, so 0.1 + 0.2 shows as 0.3.
    const places = (String(step).split('.')[1] || '').length;
    let value = parseFloat(output.textContent) || 0;
    let repeat = 0;

    const show = (v) => v.toFixed(places);

    /** Marks the button at a limit as unavailable. */
    const limits = () => {
      buttons.forEach((b) => {
        const dir = Number(b.dataset.glassStep);
        const stuck = dir < 0 ? value - step < min : value + step > max;
        if (stuck) b.setAttribute('aria-disabled', 'true');
        else b.removeAttribute('aria-disabled');
      });
    };

    const render = () => {
      output.style.setProperty('--glass-stepper-roll', st.roll.x.toFixed(4));
      el.style.setProperty('--glass-stepper-give', st.give.x.toFixed(2) + 'px');
    };
    const rest = () => {
      el.classList.remove('is-liquid');
      el.style.removeProperty('--glass-stepper-give');
      output.style.removeProperty('--glass-stepper-roll');
      output.textContent = show(value);
    };
    const run = () => {
      el.classList.add('is-liquid');
      animate(st, [st.roll, st.give], render, rest);
    };

    /**
     * Moves the value one step.
     *
     * @param {number} dir - -1 or 1.
     * @return {boolean} False when the value was already at its limit.
     */
    function move(dir) {
      const next = Math.round((value + dir * step) * 1e6) / 1e6;
      if (next < min || next > max) {
        if (liquidMotion()) {
          // A push in the direction of the press; the spring brings the pill back.
          st.give.v += dir * STEPPER_GIVE_PUSH;
          run();
        }
        return false;
      }
      const was = value;
      value = next;
      limits();
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { value } }));
      if (!liquidMotion()) {
        output.textContent = show(value);
        return true;
      }
      // The old number leaves the way the value went; the new one comes from the other side.
      output.style.setProperty('--glass-stepper-dir', String(dir > 0 ? 1 : -1));
      output.innerHTML = '';
      const now = document.createElement('span');
      now.className = 'glass-stepper__now';
      now.textContent = show(value);
      const old = document.createElement('span');
      old.className = 'glass-stepper__was';
      old.setAttribute('aria-hidden', 'true');
      old.textContent = show(was);
      output.append(now, old);
      st.roll.x = 1;
      st.roll.v = 0;
      aim(st.roll, 0);
      render();
      run();
      return true;
    }

    const stop = () => {
      global.clearTimeout(repeat);
      repeat = 0;
    };

    buttons.forEach((b) => {
      const dir = Number(b.dataset.glassStep) < 0 ? -1 : 1;
      let held = false;
      b.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        held = false;
        stop();
        const again = () => {
          held = true;
          if (move(dir)) repeat = global.setTimeout(again, STEPPER_REPEAT);
        };
        repeat = global.setTimeout(again, STEPPER_HOLD);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => b.addEventListener(type, stop));
      b.addEventListener('click', () => {
        // A hold already stepped; its click only ends it.
        if (held) {
          held = false;
          return;
        }
        move(dir);
      });
    });
    el.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      move(dir);
    });
    limits();
  }

  C.register('.glass-stepper', initStepper);
})(typeof window !== 'undefined' ? window : this);

/**
 * Dock: proximity magnification for .glass-dock.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { reducedMotion } = C;

  /* ── Dock ── */

  /**
   * Magnifies dock items by their distance to the pointer, like the macOS dock.
   *
   * @param {HTMLElement} el - The .glass-dock container.
   */
  function initDock(el) {
    if (el.__glassDock) return;
    el.__glassDock = true;
    const items = [...el.querySelectorAll('.glass-dock__item')];
    /** Each item's centre at rest, from the dock's centre: magnified items move, these do not. */
    let rest = null;
    el.addEventListener('pointermove', (e) => {
      if (reducedMotion.matches || e.pointerType === 'touch') return;
      const dock = el.getBoundingClientRect();
      const middle = dock.left + dock.width / 2;
      if (!rest) {
        rest = items.map((item) => {
          const r = item.getBoundingClientRect();
          return r.left + r.width / 2 - middle;
        });
      }
      el.classList.add('is-magnifying');
      items.forEach((item, i) => {
        // Measured against the resting places: the icons make room as they grow, and a
        // distance to where they are now would chase its own result.
        const d = Math.min(1, Math.abs(e.clientX - (middle + rest[i])) / 140);
        // Cosine falloff: flat at the pointer and at the edge of its reach, so neighbours
        // grow in a smooth wave instead of a tent.
        const k = (1 + Math.cos(Math.PI * d)) / 2;
        item.style.setProperty('--glass-dock-scale', (1 + k * 0.45).toFixed(3));
        item.style.setProperty('--glass-dock-lift', (-k * 8).toFixed(1) + 'px');
      });
    });
    el.addEventListener('pointerleave', () => {
      rest = null;
      el.classList.remove('is-magnifying');
      items.forEach((item) => {
        item.style.removeProperty('--glass-dock-scale');
        item.style.removeProperty('--glass-dock-lift');
      });
    });
  }

  C.register('.glass-dock', initDock);
})(typeof window !== 'undefined' ? window : this);

/**
 * Navigation bar: scroll edge and collapsing title for .glass-nav-bar.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { scrollParent } = C;

  /* ── Navigation bar ── */

  /**
   * Shows the scroll edge once content moves under a navigation bar, and moves the title
   * into the bar once the large title has scrolled beneath it.
   *
   * @param {HTMLElement} el - The .glass-nav-bar.
   */
  function initNavBar(el) {
    if (el.__glassNavBar) return;
    el.__glassNavBar = true;
    el.classList.add('is-enhanced');
    const scroller = scrollParent(el);
    const target = scroller || global;
    const largeTitle = (scroller || document).querySelector('.glass-nav-bar__large-title');
    let frame = 0;

    /** Recomputes both states from the current scroll position. */
    function sync() {
      frame = 0;
      const top = scroller ? scroller.scrollTop : global.scrollY;
      el.classList.toggle('is-scrolled', top > 0);
      const collapsed = largeTitle
        ? largeTitle.getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom
        : top > 0;
      el.classList.toggle('is-collapsed', collapsed);
    }
    target.addEventListener('scroll', () => {
      if (!frame) frame = global.requestAnimationFrame(sync);
    }, { passive: true });
    sync();
  }

  C.register('.glass-nav-bar', initNavBar);
})(typeof window !== 'undefined' ? window : this);

/**
 * Page control: the current dot of a .glass-page-control travels like a worm.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Page control ── */

  /** The end that leads: quick, so it reaches out first. */
  const SPRING_WORM_HEAD = { w: 26, z: 0.78 };
  /** The end that trails: slower, so it catches up and the worm shrinks back to a dot. */
  const SPRING_WORM_TAIL = { w: 13, z: 0.9 };

  /**
   * Turns a .glass-page-control into a working control with a travelling worm. It adds a
   * .glass-page-control__worm and two springs for its ends (--glass-page-l, --glass-page-r):
   * the end on the side it travels to is the head and moves first, the other follows. A click
   * or the arrow keys, Home and End move aria-current and fire 'glass:change' ({ index });
   * moving aria-current from script moves the worm too. The dots get one tab stop.
   *
   * @param {HTMLElement} el - The .glass-page-control.
   */
  function initPageControl(el) {
    if (el.__glassPage) return;
    const dots = [...el.querySelectorAll('.glass-page-control__dot')];
    if (!dots.length) return;
    const worm = document.createElement('span');
    worm.className = 'glass-page-control__worm';
    worm.setAttribute('aria-hidden', 'true');
    el.prepend(worm);
    el.classList.add('is-enhanced');
    const st = { frame: 0, l: spring(0, SPRING_WORM_TAIL), r: spring(0, SPRING_WORM_TAIL) };
    el.__glassPage = st;
    let current = Math.max(0, dots.findIndex((d) => d.getAttribute('aria-current') === 'true'));

    /**
     * Returns the left and right edge of a dot (drawn in the middle of its button), in pixels
     * from the control's left edge.
     *
     * @param {number} i - The dot's index.
     * @return {number[]} Its left and right edge.
     */
    const edges = (i) => {
      const size = parseFloat(getComputedStyle(el).getPropertyValue('--glass-page-dot')) || 8;
      const middle = dots[i].offsetLeft + dots[i].offsetWidth / 2;
      return [middle - size / 2, middle + size / 2];
    };

    const render = () => {
      el.style.setProperty('--glass-page-l', st.l.x.toFixed(2) + 'px');
      el.style.setProperty('--glass-page-r', Math.max(st.l.x, st.r.x).toFixed(2) + 'px');
    };

    /** Puts the worm on the current dot at once. */
    const place = () => {
      const [l, r] = edges(current);
      st.l.x = st.l.to = l;
      st.r.x = st.r.to = r;
      st.l.v = st.r.v = 0;
      render();
    };

    /**
     * Moves the worm to a dot.
     *
     * @param {number} to - The dot's index.
     */
    function travel(to) {
      const [l, r] = edges(to);
      if (!liquidMotion()) {
        current = to;
        place();
        return;
      }
      // Going right, the right end leads; going left, the left end does.
      const right = to > current;
      aim(st.r, r, right ? SPRING_WORM_HEAD : SPRING_WORM_TAIL);
      aim(st.l, l, right ? SPRING_WORM_TAIL : SPRING_WORM_HEAD);
      current = to;
      animate(st, [st.l, st.r], render);
    }

    /**
     * Makes a dot the current page.
     *
     * @param {number} i - The dot's index.
     * @param {boolean} [focus] - Whether to move focus to it (keyboard).
     */
    function select(i, focus) {
      if (i < 0 || i >= dots.length) return;
      dots.forEach((d, j) => {
        if (j === i) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
        d.tabIndex = j === i ? 0 : -1;
      });
      if (focus) dots[i].focus({ preventScroll: true });
      if (i !== current) {
        travel(i);
        el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { index: i } }));
      }
    }

    dots.forEach((d, i) => {
      d.tabIndex = i === current ? 0 : -1;
      d.addEventListener('click', () => select(i));
    });
    el.addEventListener('keydown', (e) => {
      const at = dots.indexOf(document.activeElement);
      if (at < 0) return;
      const to = e.key === 'ArrowRight' ? at + 1 : e.key === 'ArrowLeft' ? at - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? dots.length - 1 : null;
      if (to === null) return;
      e.preventDefault();
      select(Math.max(0, Math.min(dots.length - 1, to)), true);
    });
    // A carousel that moves aria-current itself moves the worm too.
    new MutationObserver(() => {
      const i = dots.findIndex((d) => d.getAttribute('aria-current') === 'true');
      if (i >= 0 && i !== current) {
        dots.forEach((d, j) => { d.tabIndex = j === i ? 0 : -1; });
        travel(i);
      }
    }).observe(el, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    // Fonts and layout can move the dots after start, so place the worm once they settle.
    place();
    if (global.ResizeObserver) new ResizeObserver(place).observe(el);
  }

  C.register('.glass-page-control', initPageControl);
})(typeof window !== 'undefined' ? window : this);

/**
 * Pagination: the arrows of a .glass-pagination. Its sliding mark comes from indicator.js.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Pagination ── */

  /**
   * Makes the arrow buttons of a .glass-pagination press the page next to the current one, so
   * its link is followed and its mark slides as if it had been pressed, and marks an arrow with
   * nowhere to go as disabled. Arrows that are links are left alone.
   *
   * @param {HTMLElement} el - The .glass-pagination.
   */
  function initPagination(el) {
    if (el.__glassPagination) return;
    el.__glassPagination = true;
    const pages = [...el.querySelectorAll('.glass-pagination__page')];
    const steps = [...el.querySelectorAll('button.glass-pagination__step[data-step]')];
    const beside = (step) => pages[pages.findIndex((p) => p.getAttribute('aria-current') === 'page') + Number(step.dataset.step)];
    const sync = () => steps.forEach((step) => {
      if (beside(step)) step.removeAttribute('aria-disabled');
      else step.setAttribute('aria-disabled', 'true');
    });
    steps.forEach((step) => step.addEventListener('click', () => {
      const page = beside(step);
      if (page) page.click();
    }));
    el.addEventListener('glass:change', sync);
    sync();
  }

  C.register('.glass-pagination', initPagination);
})(typeof window !== 'undefined' ? window : this);

/**
 * Reveal button: an icon .glass-btn--reveal that opens into its word on a spring, and keeps it a
 * moment after a finger lifts.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Reveal button ── */

  /** How long a word a finger brought stays after the finger has lifted (ms). */
  const REVEAL_TOUCH_HOLD = 1200;
  /** Opening: quick, the word overshoots a little and settles. */
  const SPRING_REVEAL_OPEN = { w: 15, z: 0.62 };
  /** Closing: no bounce, so the word never flashes back out. */
  const SPRING_REVEAL_CLOSE = { w: 20, z: 1 };

  /**
   * Opens a .glass-btn--reveal into its word under the pointer, a press or keyboard focus, on a
   * spring that writes --glass-reveal (0 to 1, may overshoot) and --glass-reveal-o (the same,
   * held to 0..1). Without spring physics (reduced motion, data-glass-liquid="off") it only
   * toggles .is-revealed and the CSS shows the word.
   *
   * @param {HTMLElement} el - The .glass-btn--reveal.
   */
  function initReveal(el) {
    if (el.__glassReveal) return;
    const word = el.querySelector('.glass-btn__word');
    if (!word) return;
    const st = { open: spring(0, SPRING_REVEAL_CLOSE), frame: 0 };
    el.__glassReveal = st;
    let pointer = false;
    let focused = false;
    let timer = 0;

    const render = () => {
      el.style.setProperty('--glass-reveal', st.open.x.toFixed(4));
      el.style.setProperty('--glass-reveal-o', Math.min(1, Math.max(0, st.open.x)).toFixed(4));
    };
    const update = () => {
      const on = pointer || focused;
      el.classList.toggle('is-revealed', on);
      if (!liquidMotion()) {
        el.classList.remove('is-liquid');
        if (st.frame) global.cancelAnimationFrame(st.frame);
        st.frame = 0;
        st.open.x = st.open.to = on ? 1 : 0;
        st.open.v = 0;
        return;
      }
      // The word's natural width, measured each time: fonts and text may have changed.
      el.style.setProperty('--glass-word', word.scrollWidth + 'px');
      el.classList.add('is-liquid');
      aim(st.open, on ? 1 : 0, on ? SPRING_REVEAL_OPEN : SPRING_REVEAL_CLOSE);
      animate(st, [st.open], render);
    };
    const setPointer = (on, after) => {
      global.clearTimeout(timer);
      if (after) {
        timer = global.setTimeout(() => { pointer = on; update(); }, after);
        return;
      }
      pointer = on;
      update();
    };

    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') setPointer(true, 0); });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') setPointer(false, 0); });
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') setPointer(true, 0); });
    const lift = (e) => { if (e.pointerType === 'touch') setPointer(false, REVEAL_TOUCH_HOLD); };
    el.addEventListener('pointerup', lift);
    el.addEventListener('pointercancel', lift);
    el.addEventListener('focus', () => {
      if (!el.matches(':focus-visible')) return;
      focused = true;
      update();
    });
    el.addEventListener('blur', () => {
      if (!focused) return;
      focused = false;
      update();
    });
  }

  C.register('.glass-btn--reveal', initReveal);
})(typeof window !== 'undefined' ? window : this);

/**
 * Submit button: runs a piece of work and shows it on a .glass-submit.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Submit button ── */

  /** The least time the ring shows (ms), so quick work does not flash. */
  const SUBMIT_BUSY_MIN = 600;
  /** How long the tick stays before the button is itself again (ms). */
  const SUBMIT_DONE_HOLD = 1500;
  /** How long the shake of a refused try lasts (ms), as in glass-submit.css. */
  const SUBMIT_REFUSE = 560;
  /** How long the button takes to open again (ms): the CSS spring, settled. */
  const SUBMIT_OPEN = 650;

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  /**
   * Runs some work and shows it on a submit button: it draws into a drop while the work is
   * pending, then opens again with a tick, or with a shake when it fails. While it works, a
   * second call does nothing but return the first one's promise.
   *
   * @param {HTMLElement} el - The .glass-submit, or anything inside it.
   * @param {function(): (Promise|*)} work - Starts the work; its promise is waited for.
   * @return {Promise<boolean>} Resolves when the work ends: true if it went well.
   */
  function submit(el, work) {
    const root = el.closest('.glass-submit');
    if (root.__glassSubmit) return root.__glassSubmit;
    const button = root.querySelector('.glass-submit__btn');
    const status = root.querySelector('.glass-submit__status');
    const say = (text) => { if (status) status.textContent = text || ''; };

    // The measured width goes in at once and is laid out: it is where the spring starts from.
    root.style.transition = 'none';
    root.style.setProperty('--glass-submit-w', button.offsetWidth + 'px');
    root.classList.add('is-sized');
    void button.offsetWidth;
    root.style.removeProperty('transition');
    root.classList.add('is-busy');
    button.setAttribute('aria-disabled', 'true');
    say(root.dataset.busy);

    const rest = async (ok) => {
      if (ok) {
        await wait(SUBMIT_DONE_HOLD);
        root.classList.remove('is-done');
      } else {
        await wait(SUBMIT_REFUSE);
        root.classList.remove('is-refused');
      }
      await wait(SUBMIT_OPEN);
      root.classList.remove('is-sized');
      root.style.removeProperty('--glass-submit-w');
      button.removeAttribute('aria-disabled');
      say('');
      root.__glassSubmit = null;
    };

    root.__glassSubmit = Promise.all([new Promise((done) => done(work())), wait(SUBMIT_BUSY_MIN)])
      .then(() => true, () => false)
      .then((ok) => {
        root.classList.remove('is-busy');
        root.classList.add(ok ? 'is-done' : 'is-refused');
        say(ok ? root.dataset.done : root.dataset.error);
        rest(ok);
        return ok;
      });
    return root.__glassSubmit;
  }

  C.expose('submit', submit);
})(typeof window !== 'undefined' ? window : this);

/**
 * Hold button: a .glass-hold that confirms when it is held long enough.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Hold button ── */

  /** How far outside the button a held pointer may wander (px) before the hold is dropped. */
  const HOLD_SLACK = 24;
  /** How long a press with no hold behind it waits for its second press (ms). */
  const HOLD_ARMED = 5000;
  /** How long the button stays full, saying it is done (ms). */
  const HOLD_DONE = 1400;

  /**
   * Reads how long a hold takes from the button's --glass-hold-time.
   *
   * @param {HTMLElement} el - The .glass-hold.
   * @return {number} The time in milliseconds.
   */
  function holdTime(el) {
    const raw = getComputedStyle(el).getPropertyValue('--glass-hold-time').trim();
    const n = C.num(raw, 1200);
    return /[^m]s$/.test(raw) ? n * 1000 : n;
  }

  /**
   * Times the hold of a .glass-hold, from a pointer or from Enter and Space, and fires
   * 'glass:hold' when it is complete. A click with no hold behind it, as a screen reader or a
   * switch sends, asks first and confirms on the second one.
   *
   * @param {HTMLButtonElement} el - The .glass-hold.
   */
  function initHold(el) {
    if (el.__glassHold) return;
    el.__glassHold = true;
    const texts = [...el.querySelectorAll('.glass-hold__label, .glass-hold__fill')];
    const label = texts.length ? texts[0].textContent : '';
    let timer = 0;
    let key = '';
    let busy = false;

    const say = (text) => texts.forEach((t) => { t.textContent = text || label; });
    const off = () => el.disabled || el.getAttribute('aria-disabled') === 'true';

    const drop = () => {
      clearTimeout(timer);
      key = '';
      el.classList.remove('is-holding', 'is-armed');
      el.style.removeProperty('min-width');
      say('');
    };

    const complete = () => {
      drop();
      busy = true;
      // The words change; the button keeps its size.
      el.style.minWidth = el.offsetWidth + 'px';
      el.classList.add('is-held');
      say(el.dataset.done);
      timer = setTimeout(() => {
        busy = false;
        el.classList.remove('is-held');
        drop();
      }, HOLD_DONE);
      el.dispatchEvent(new CustomEvent('glass:hold', { bubbles: true }));
    };

    const start = () => {
      drop();
      el.classList.add('is-holding');
      timer = setTimeout(complete, holdTime(el));
    };

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || busy || off()) return;
      const box = el.getBoundingClientRect();
      start();
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        if (ev.type === 'pointermove' &&
            ev.clientX > box.left - HOLD_SLACK && ev.clientX < box.right + HOLD_SLACK &&
            ev.clientY > box.top - HOLD_SLACK && ev.clientY < box.bottom + HOLD_SLACK) return;
        ['pointermove', 'pointerup', 'pointercancel'].forEach((t) => document.removeEventListener(t, end));
        if (!busy) drop();
      };
      ['pointermove', 'pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, end));
    });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      // Without this the key would click: at once, or as it lifts.
      e.preventDefault();
      if (e.repeat || busy || key || off()) return;
      start();
      key = e.key;
    });
    el.addEventListener('keyup', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (e.key === key && !busy) drop();
    });
    el.addEventListener('blur', () => { if (!busy) drop(); });
    // A long press on a touch screen would open the system's menu over the button.
    el.addEventListener('contextmenu', (e) => { if (el.classList.contains('is-holding')) e.preventDefault(); });
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (e.detail !== 0 || busy || off()) return;
      if (el.classList.contains('is-armed')) {
        complete();
        return;
      }
      drop();
      el.classList.add('is-armed');
      say(el.dataset.confirm);
      timer = setTimeout(drop, HOLD_ARMED);
    });
  }

  C.register('.glass-hold', initHold);
})(typeof window !== 'undefined' ? window : this);

/**
 * Tooltip: a .glass-tooltip whose tip buds off its trigger as a droplet on a spring.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Tooltip ── */

  /** How long the pointer rests on a trigger before its tip opens (ms). */
  const TOOLTIP_DELAY = 350;
  /** After a tip closes, the next one opens at once for this long (ms): reading along a toolbar. */
  const TOOLTIP_WARM = 400;
  /** How long a tip a finger brought stays after the finger has lifted (ms). */
  const TOOLTIP_TOUCH_HOLD = 1200;
  /** Opening: the droplet overshoots its place and settles. */
  const SPRING_TOOLTIP_OPEN = { w: 16, z: 0.55 };
  /** Closing: quick and without bounce, so the droplet never pops back out. */
  const SPRING_TOOLTIP_CLOSE = { w: 24, z: 1 };

  /** When the last tip closed, for the warm period. */
  let lastClosed = -Infinity;
  /** The tooltips now open, so Escape reaches one the pointer opened without focus. */
  const openTips = new Set();

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !openTips.size) return;
    [...openTips].forEach((dismiss) => dismiss());
  });

  /**
   * Opens the tip of a .glass-tooltip under a resting pointer, keyboard focus or a finger, on
   * a spring that writes --glass-tip (0 to 1, may overshoot) and --glass-tip-o (the same, held
   * to 0..1); the CSS turns them into the droplet and its neck. Escape closes it until the
   * pointer or focus leaves. Without spring physics (reduced motion, data-glass-liquid="off")
   * it only toggles .is-open and the CSS shows the tip.
   *
   * @param {HTMLElement} el - The .glass-tooltip.
   */
  function initTooltip(el) {
    if (el.__glassTooltip) return;
    if (!el.querySelector('.glass-tooltip__tip')) return;
    const st = { open: spring(0, SPRING_TOOLTIP_CLOSE), frame: 0 };
    el.__glassTooltip = st;
    el.classList.add('is-enhanced');
    let pointer = false;
    let focused = false;
    let dismissed = false;
    let shown = false;
    let timer = 0;

    const render = () => {
      el.style.setProperty('--glass-tip', st.open.x.toFixed(4));
      el.style.setProperty('--glass-tip-o', Math.min(1, Math.max(0, st.open.x)).toFixed(4));
    };
    const dismiss = () => {
      dismissed = true;
      update();
    };
    const update = () => {
      const on = (pointer || focused) && !dismissed;
      if (on === shown) return;
      shown = on;
      el.classList.toggle('is-open', on);
      if (on) {
        openTips.add(dismiss);
      } else {
        openTips.delete(dismiss);
        lastClosed = performance.now();
      }
      if (!liquidMotion()) {
        el.classList.remove('is-liquid', 'is-closing');
        if (st.frame) global.cancelAnimationFrame(st.frame);
        st.frame = 0;
        st.open.x = st.open.to = on ? 1 : 0;
        st.open.v = 0;
        return;
      }
      el.classList.add('is-liquid');
      el.classList.toggle('is-closing', !on);
      aim(st.open, on ? 1 : 0, on ? SPRING_TOOLTIP_OPEN : SPRING_TOOLTIP_CLOSE);
      animate(st, [st.open], render, () => el.classList.remove('is-closing'));
    };
    const setPointer = (on, after) => {
      global.clearTimeout(timer);
      if (after) {
        timer = global.setTimeout(() => { pointer = on; update(); }, after);
        return;
      }
      pointer = on;
      update();
    };

    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      setPointer(true, performance.now() - lastClosed < TOOLTIP_WARM ? 0 : TOOLTIP_DELAY);
    });
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      dismissed = false;
      setPointer(false, 0);
    });
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      dismissed = false;
      setPointer(true, 0);
    });
    const lift = (e) => { if (e.pointerType === 'touch') setPointer(false, TOOLTIP_TOUCH_HOLD); };
    el.addEventListener('pointerup', lift);
    el.addEventListener('pointercancel', lift);
    el.addEventListener('focusin', (e) => {
      if (!e.target.matches(':focus-visible')) return;
      focused = true;
      update();
    });
    el.addEventListener('focusout', () => {
      focused = false;
      // Escape holds only while the pointer or focus stays; with both gone it is forgotten.
      if (!pointer) dismissed = false;
      update();
    });
  }

  C.register('.glass-tooltip', initTooltip);
})(typeof window !== 'undefined' ? window : this);

/**
 * Floating action button: a .glass-fab whose actions bud off upward as a chain of droplets.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Floating action button ── */

  /** How long after one droplet the next one leaves, opening (ms). */
  const FAB_STAGGER_OPEN = 70;
  /** The same closing, from the farthest back to the nearest (ms). */
  const FAB_STAGGER_CLOSE = 35;
  /** Opening: each droplet overshoots its place and settles. */
  const SPRING_FAB_OPEN = { w: 15, z: 0.55 };
  /** Closing: quick and without bounce, so a droplet never pops back out. */
  const SPRING_FAB_CLOSE = { w: 24, z: 1 };

  /**
   * Turns a .glass-fab into a button that opens its actions: click, Escape, a press outside
   * and focus leaving close it; the arrow keys move between actions; choosing one fires
   * 'glass:select' ({ item, index }) and closes it. It toggles .is-open and, with spring
   * physics, drives one spring per action (--glass-fab-p, --glass-fab-o) started one after
   * another, and one for the trigger's icon (--glass-fab-turn); the CSS turns them into the
   * droplets and their necks. Without spring physics only .is-open changes.
   *
   * @param {HTMLElement} el - The .glass-fab.
   */
  function initFab(el) {
    if (el.__glassFab) return;
    const trigger = el.querySelector('.glass-fab__trigger');
    const actions = [...el.querySelectorAll('.glass-fab__action')];
    if (!trigger || !actions.length) return;
    const st = { frame: 0, turn: spring(0, SPRING_FAB_CLOSE), drops: actions.map(() => spring(0, SPRING_FAB_CLOSE)) };
    el.__glassFab = st;
    const all = [st.turn].concat(st.drops);
    let open = false;
    let timers = [];

    const render = () => {
      el.style.setProperty('--glass-fab-turn', st.turn.x.toFixed(4));
      actions.forEach((action, i) => {
        const x = st.drops[i].x;
        action.style.setProperty('--glass-fab-p', x.toFixed(4));
        action.style.setProperty('--glass-fab-o', Math.min(1, Math.max(0, x)).toFixed(4));
      });
    };
    const run = () => animate(st, all, render, () => el.classList.remove('is-closing'));

    /**
     * Opens or closes the actions.
     *
     * @param {boolean} on - Whether to open.
     * @param {boolean} [refocus] - Closing: whether to give focus back to the trigger.
     */
    function setOpen(on, refocus) {
      if (on === open) return;
      open = on;
      el.classList.toggle('is-open', on);
      trigger.setAttribute('aria-expanded', String(on));
      if (!on && refocus) trigger.focus({ preventScroll: true });
      timers.forEach((t) => global.clearTimeout(t));
      timers = [];
      if (!liquidMotion()) {
        el.classList.remove('is-liquid', 'is-closing');
        if (st.frame) global.cancelAnimationFrame(st.frame);
        st.frame = 0;
        all.forEach((s) => { s.x = s.to = on ? 1 : 0; s.v = 0; });
        return;
      }
      el.classList.add('is-liquid');
      el.classList.toggle('is-closing', !on);
      const params = on ? SPRING_FAB_OPEN : SPRING_FAB_CLOSE;
      aim(st.turn, on ? 1 : 0, params);
      st.drops.forEach((drop, i) => {
        // Opening, the nearest leaves first; closing, the farthest goes back first.
        const wait = on ? i * FAB_STAGGER_OPEN : (st.drops.length - 1 - i) * FAB_STAGGER_CLOSE;
        timers.push(global.setTimeout(() => {
          aim(drop, on ? 1 : 0, params);
          run();
        }, wait));
      });
      run();
    }

    trigger.addEventListener('click', (e) => {
      setOpen(!open);
      // From the keyboard, focus goes to the first action so the arrows work at once.
      if (open && e.detail === 0) actions[0].focus({ preventScroll: true });
    });
    actions.forEach((action, index) => {
      action.addEventListener('click', () => {
        el.dispatchEvent(new CustomEvent('glass:select', { bubbles: true, detail: { item: action, index } }));
        setOpen(false, true);
      });
    });
    el.addEventListener('keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false, true);
        return;
      }
      // The actions rise from the trigger, so Up goes further from it.
      const step = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const at = actions.indexOf(document.activeElement);
      const next = at + step;
      if (next < 0) trigger.focus({ preventScroll: true });
      else actions[Math.min(actions.length - 1, next)].focus({ preventScroll: true });
    });
    el.addEventListener('focusout', (e) => {
      if (open && e.relatedTarget && !el.contains(e.relatedTarget)) setOpen(false);
    });
    document.addEventListener('pointerdown', (e) => {
      if (open && !el.contains(e.target)) setOpen(false);
    });
  }

  C.register('.glass-fab', initFab);
})(typeof window !== 'undefined' ? window : this);

/**
 * Badge: a .glass-badge buds off its control, pops on a new count and sinks back when emptied.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Badge ── */

  /** Budding out: a clear overshoot, like a drop that breaks free. */
  const SPRING_BADGE_IN = { w: 16, z: 0.45 };
  /** Sinking back: quick and without bounce. */
  const SPRING_BADGE_OUT = { w: 26, z: 1 };
  /** The pop on a new count: stiff and loose, so it wobbles a few times. */
  const SPRING_BADGE_POP = { w: 34, z: 0.3 };
  /** How hard a new count kicks the pop spring (1/s). */
  const BADGE_POP_KICK = 9;

  /**
   * Watches a .glass-badge's text. When it fills from empty the badge buds off the control
   * (--glass-badge from 0 to 1 on a spring), when the count changes it pops
   * (--glass-badge-pop), and when it empties it sinks back. .is-liquid is set while it moves;
   * without spring physics the CSS shows and hides it. A .glass-badge--dot only pops.
   *
   * @param {HTMLElement} el - The .glass-badge.
   */
  function initBadge(el) {
    if (el.__glassBadge) return;
    const dot = el.classList.contains('glass-badge--dot');
    const st = { frame: 0, b: spring(1, SPRING_BADGE_IN), pop: spring(0, SPRING_BADGE_POP) };
    el.__glassBadge = st;
    let text = el.textContent.trim();

    const render = () => {
      el.style.setProperty('--glass-badge', st.b.x.toFixed(4));
      el.style.setProperty('--glass-badge-pop', st.pop.x.toFixed(4));
    };
    const rest = () => {
      el.classList.remove('is-liquid');
      el.style.removeProperty('--glass-badge');
      el.style.removeProperty('--glass-badge-pop');
    };
    const run = () => {
      el.classList.add('is-liquid');
      render();
      animate(st, [st.b, st.pop], render, rest);
    };

    new MutationObserver(() => {
      const next = el.textContent.trim();
      if (next === text) return;
      const was = text;
      text = next;
      if (!liquidMotion()) return;
      if (!dot && !was && next) {
        // Appearing: it starts inside the control and breaks out.
        if (!st.frame) {
          st.b.x = 0;
          st.b.v = 0;
        }
        aim(st.b, 1, SPRING_BADGE_IN);
      } else if (!dot && was && !next) {
        // Emptied: the CSS hides it once it rests, so hold it visible while it sinks.
        if (!st.frame) st.b.x = 1;
        aim(st.b, 0, SPRING_BADGE_OUT);
        el.classList.add('is-liquid');
        animate(st, [st.b, st.pop], render, () => {
          st.b.x = st.b.to = 1;
          rest();
        });
        render();
        return;
      } else st.pop.v += BADGE_POP_KICK;
      run();
    }).observe(el, { childList: true, characterData: true, subtree: true });
  }

  C.register('.glass-badge', initBadge);
})(typeof window !== 'undefined' ? window : this);

/**
 * Banner: a .glass-banner that draws into its close button when it is dismissed.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion } = C;

  /* ── Banner ── */

  /** How long the banner takes to leave (ms); it covers the transitions of .is-closing. */
  const BANNER_EXIT = 480;

  /**
   * Dismisses a .glass-banner from its close button: fires 'glass:close', which can be
   * cancelled, then lets the CSS draw it into the button (.is-closing) and hides it.
   *
   * @param {HTMLElement} el - The .glass-banner.
   */
  function initBanner(el) {
    if (el.__glassBanner) return;
    const close = el.querySelector('.glass-banner__close');
    if (!close) return;
    el.__glassBanner = true;
    let leaving = false;
    const done = () => {
      el.hidden = true;
      el.classList.remove('is-closing');
      el.style.height = '';
      leaving = false;
    };
    close.addEventListener('click', () => {
      if (leaving) return;
      if (!el.dispatchEvent(new CustomEvent('glass:close', { bubbles: true, cancelable: true }))) return;
      if (!liquidMotion()) {
        done();
        return;
      }
      leaving = true;
      // A height in pixels is what the transition to 0 starts from.
      el.style.height = el.offsetHeight + 'px';
      void el.offsetHeight;
      el.classList.add('is-closing');
      el.style.height = '0px';
      setTimeout(done, BANNER_EXIT);
    });
  }

  C.register('.glass-banner', initBanner);
})(typeof window !== 'undefined' ? window : this);

/**
 * Context menu: a .glass-context whose menu wells up from the press point.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Context menu ── */

  /** Opening: the drop overshoots its size a little and settles. */
  const SPRING_CONTEXT_OPEN = { w: 17, z: 0.6 };
  /** Closing: quick and without bounce. */
  const SPRING_CONTEXT_CLOSE = { w: 28, z: 1 };
  /** How long a finger holds before the menu opens (ms). */
  const CONTEXT_HOLD = 480;
  /** How far a finger may move while holding before it counts as a scroll (px). */
  const CONTEXT_SLOP = 10;
  /** The gap kept between the menu and the edges of its box (px). */
  const CONTEXT_MARGIN = 8;
  /** A contextmenu event later than this after a press (ms) came from the keyboard. */
  const CONTEXT_KEY_GAP = 1500;
  /** The rows of a context menu. */
  const CONTEXT_ITEMS = '[role="menuitem"]';

  /**
   * Turns a .glass-context into an area with a context menu. Right click, a long press and the
   * menu key (or Shift F10) open .glass-context__menu at the press point, kept inside the
   * box; the target sinks while a finger holds (.is-holding) and lifts while the menu is open
   * (.is-lifted). With spring physics --glass-context grows the menu from the point. Arrows,
   * Home and End move between rows; Enter, Space or a click chooses one and fires
   * 'glass:select' ({ value, item }); Escape, Tab, a press outside, a scroll or a resize close it.
   *
   * @param {HTMLElement} el - The .glass-context.
   */
  function initContext(el) {
    if (el.__glassContext) return;
    const menu = el.querySelector('.glass-context__menu');
    if (!menu) return;
    const target = el.querySelector('.glass-context__target') || el;
    const rows = [...menu.querySelectorAll(CONTEXT_ITEMS)];
    rows.forEach((r) => { r.tabIndex = -1; });
    if (!menu.hasAttribute('tabindex')) menu.tabIndex = -1;
    const st = { frame: 0, p: spring(0, SPRING_CONTEXT_CLOSE) };
    el.__glassContext = st;
    const enabled = () => rows.filter((r) => r.getAttribute('aria-disabled') !== 'true');
    let open = false;
    let hold = 0;
    let held = false;
    // When a pointer last pressed the target: a contextmenu soon after it came from a pointer.
    let pressed = -Infinity;

    const render = () => {
      menu.style.setProperty('--glass-context', st.p.x.toFixed(4));
      menu.style.setProperty('--glass-context-o', Math.min(1, Math.max(0, st.p.x)).toFixed(4));
    };
    const rest = () => {
      menu.classList.remove('is-liquid');
      menu.style.removeProperty('--glass-context');
      menu.style.removeProperty('--glass-context-o');
    };

    /**
     * Moves the highlight, and focus, to a row.
     *
     * @param {?HTMLElement} row - The row.
     */
    function activate(row) {
      if (!row) return;
      rows.forEach((r) => r.classList.toggle('is-active', r === row));
      row.focus({ preventScroll: true });
    }

    /**
     * Opens the menu at a point.
     *
     * @param {number} x - The point, in viewport pixels.
     * @param {number} y - The point, in viewport pixels.
     * @param {boolean} byKey - From the keyboard: focus goes to the first row.
     */
    function show(x, y, byKey) {
      const box = el.getBoundingClientRect();
      // Measure the menu at its full size, without showing it.
      menu.style.setProperty('--glass-context-x', '0px');
      menu.style.setProperty('--glass-context-y', '0px');
      const w = menu.offsetWidth;
      const h = menu.offsetHeight;
      const left = Math.max(CONTEXT_MARGIN, Math.min(x - box.left, box.width - w - CONTEXT_MARGIN));
      const top = Math.max(CONTEXT_MARGIN, Math.min(y - box.top, box.height - h - CONTEXT_MARGIN));
      menu.style.setProperty('--glass-context-x', left + 'px');
      menu.style.setProperty('--glass-context-y', top + 'px');
      // The point it grows from, inside the menu.
      menu.style.setProperty('--glass-context-ox', Math.max(0, Math.min(w, x - box.left - left)) + 'px');
      menu.style.setProperty('--glass-context-oy', Math.max(0, Math.min(h, y - box.top - top)) + 'px');
      open = true;
      target.classList.remove('is-holding');
      if (target !== el) target.classList.add('is-lifted');
      menu.classList.add('is-open');
      if (liquidMotion()) {
        if (!st.frame) {
          st.p.x = 0;
          st.p.v = 0;
        }
        aim(st.p, 1, SPRING_CONTEXT_OPEN);
        menu.classList.add('is-liquid');
        render();
        animate(st, [st.p], render, rest);
      }
      if (byKey) activate(enabled()[0]);
      else menu.focus({ preventScroll: true });
    }

    /**
     * Closes the menu.
     *
     * @param {boolean} [refocus] - Whether to give focus back to the target.
     */
    function hide(refocus) {
      if (!open) return;
      open = false;
      rows.forEach((r) => r.classList.remove('is-active'));
      target.classList.remove('is-lifted');
      menu.classList.remove('is-open');
      if (refocus && target.tabIndex >= 0) target.focus({ preventScroll: true });
      if (liquidMotion() && menu.classList.contains('is-liquid')) {
        aim(st.p, 0, SPRING_CONTEXT_CLOSE);
        animate(st, [st.p], render, rest);
      } else rest();
    }

    /**
     * Chooses a row and closes the menu.
     *
     * @param {?HTMLElement} row - The row.
     */
    function choose(row) {
      if (!row || row.getAttribute('aria-disabled') === 'true') return;
      const value = row.dataset.value != null ? row.dataset.value : row.textContent.trim();
      el.dispatchEvent(new CustomEvent('glass:select', { bubbles: true, detail: { value, item: row } }));
      hide(true);
    }

    const cancelHold = () => {
      global.clearTimeout(hold);
      hold = 0;
      target.classList.remove('is-holding');
    };

    target.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      // A finger's long press is ours; the browser's own contextmenu for it is ignored.
      if (held) return;
      cancelHold();
      // The menu key and Shift F10 come with no press before them: open at the target's corner.
      if (performance.now() - pressed > CONTEXT_KEY_GAP) {
        const r = target.getBoundingClientRect();
        show(r.left + 16, r.top + 16, true);
      } else show(e.clientX, e.clientY, false);
    });
    target.addEventListener('pointerdown', (e) => {
      held = false;
      pressed = performance.now();
      if (e.pointerType !== 'touch' || open) return;
      const x0 = e.clientX;
      const y0 = e.clientY;
      target.classList.add('is-holding');
      hold = global.setTimeout(() => {
        hold = 0;
        held = true;
        show(x0, y0, false);
      }, CONTEXT_HOLD);
      const move = (ev) => {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > CONTEXT_SLOP) end();
      };
      const end = () => {
        cancelHold();
        target.removeEventListener('pointermove', move);
        target.removeEventListener('pointerup', end);
        target.removeEventListener('pointercancel', end);
      };
      target.addEventListener('pointermove', move);
      target.addEventListener('pointerup', end);
      target.addEventListener('pointercancel', end);
    });
    target.addEventListener('click', (e) => {
      // The lift of a long press ends in a click; it must not open what the target links to.
      if (held) e.preventDefault();
    });

    menu.addEventListener('click', (e) => {
      const row = e.target.closest && e.target.closest(CONTEXT_ITEMS);
      if (row && rows.includes(row)) choose(row);
    });
    menu.addEventListener('pointermove', (e) => {
      const row = e.target.closest && e.target.closest(CONTEXT_ITEMS);
      if (row && row.getAttribute('aria-disabled') !== 'true' && !row.classList.contains('is-active')) activate(row);
    });
    menu.addEventListener('keydown', (e) => {
      const pool = enabled();
      const index = pool.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') activate(pool[(index + 1) % pool.length]);
      else if (e.key === 'ArrowUp') activate(pool[(index - 1 + pool.length) % pool.length]);
      else if (e.key === 'Home') activate(pool[0]);
      else if (e.key === 'End') activate(pool[pool.length - 1]);
      else if (e.key === 'Enter' || e.key === ' ') choose(document.activeElement);
      else if (e.key === 'Escape') hide(true);
      else if (e.key === 'Tab') {
        hide(false);
        return;
      } else return;
      e.preventDefault();
    });
    document.addEventListener('pointerdown', (e) => {
      if (open && !menu.contains(e.target)) hide(false);
    });
    global.addEventListener('scroll', () => hide(false), { passive: true, capture: true });
    global.addEventListener('resize', () => hide(false));
    global.addEventListener('blur', () => hide(false));
  }

  C.register('.glass-context', initContext);
})(typeof window !== 'undefined' ? window : this);

/**
 * Modal and Sheet: a .glass-modal that grows out of the button that opened it, and a
 * .glass-modal--sheet that the hand can drag between detents and pull down to close.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate, rubberBand, lerp, smoothstep } = C;

  /* ── Modal ── */

  /** Growing out of the button, horizontal axis: it inflates a little past its size. */
  const SPRING_MODAL_OPEN_X = { w: 15, z: 0.62 };
  /** Vertical axis: a beat slower, so the panel wobbles like gel as it lands. */
  const SPRING_MODAL_OPEN_Y = { w: 12, z: 0.55 };
  /** Going back into the button: quick, without bounce. */
  const SPRING_MODAL_CLOSE = { w: 26, z: 1 };
  /** How long a closing dialog stays on screen while it goes back into its button (ms). */
  const MODAL_RETURN = 380;
  /** A press this recent (ms) is taken as the one that opened a dialog. */
  const OPENER_GAP = 1000;

  let lastPress = null;
  let lastPressAt = 0;
  let tracking = false;

  /**
   * Remembers the last button or link pressed, the likely opener of a dialog that opens next.
   * One listener serves every dialog.
   */
  function trackPresses() {
    if (tracking) return;
    tracking = true;
    document.addEventListener('click', (e) => {
      const hit = e.target.closest && e.target.closest('button, a, [role="button"]');
      if (!hit) return;
      lastPress = hit;
      lastPressAt = performance.now();
    }, true);
  }

  /**
   * Finds the control that opened a dialog: the only element that names it (data-dialog,
   * commandfor or aria-controls), else the button pressed just before it opened.
   *
   * @param {HTMLDialogElement} dialog - The dialog.
   * @return {?HTMLElement} The opener, or null when there is none to grow from.
   */
  function openerOf(dialog) {
    let found = null;
    if (dialog.id) {
      const id = CSS.escape(dialog.id);
      const named = [...document.querySelectorAll(`[data-dialog="${id}"], [commandfor="${id}"], [aria-controls="${id}"]`)];
      if (named.includes(lastPress)) found = lastPress;
      else if (named.length === 1) found = named[0];
    }
    if (!found && lastPress && performance.now() - lastPressAt < OPENER_GAP && !dialog.contains(lastPress)) found = lastPress;
    return found && found.getBoundingClientRect().width ? found : null;
  }

  /**
   * Makes a centred .glass-modal grow out of the button that opened it: the button's glass
   * travels to the centre and inflates into the panel, its content surfacing last; on close it
   * goes back into the button. With no button to grow from, or under reduced motion, the CSS
   * entrance and exit play.
   *
   * @param {HTMLDialogElement} dialog - The .glass-modal.
   * @param {HTMLElement} panel - Its .glass-modal__panel.
   */
  function initGrow(dialog, panel) {
    const st = { frame: 0, x: spring(0, SPRING_MODAL_OPEN_X), y: spring(0, SPRING_MODAL_OPEN_Y) };
    let opener = null;
    let from = null;
    let to = null;
    let radius = 0;

    /** Writes the panel's place, size, corners and content opacity from the two springs. */
    const render = () => {
      const sx = Math.max(0.01, lerp(from.width / to.width, 1, st.x.x));
      const sy = Math.max(0.01, lerp(from.height / to.height, 1, st.y.x));
      const dx = (from.left + from.width / 2) - (to.left + to.width / 2);
      const dy = (from.top + from.height / 2) - (to.top + to.height / 2);
      // The corners keep their drawn size under the stretch: the button's pill grows into the
      // panel's radius.
      const r = lerp(from.height / 2, radius, Math.min(1, Math.max(0, st.x.x)));
      panel.style.setProperty('--glass-modal-x', (dx * (1 - st.x.x)).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-y', (dy * (1 - st.y.x)).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-sx', sx.toFixed(4));
      panel.style.setProperty('--glass-modal-sy', sy.toFixed(4));
      panel.style.setProperty('--glass-modal-rx', (r / sx).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-ry', (r / sy).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-content', smoothstep(0.45, 0.95, st.x.x).toFixed(3));
    };

    /** Puts everything back once the panel is home in its button. */
    const settleClosed = () => {
      dialog.classList.remove('is-liquid');
      dialog.style.removeProperty('transition-duration');
      ['x', 'y', 'sx', 'sy', 'rx', 'ry', 'content'].forEach((p) => panel.style.removeProperty('--glass-modal-' + p));
      if (opener) opener.style.removeProperty('opacity');
      opener = null;
    };

    const open = () => {
      const by = openerOf(dialog);
      if (!liquidMotion() || !by) return;
      if (opener && opener !== by) opener.style.removeProperty('opacity');
      opener = by;
      from = opener.getBoundingClientRect();
      // Measure the panel where it rests: is-liquid drops the CSS entrance first.
      const fresh = !dialog.classList.contains('is-liquid');
      dialog.classList.add('is-liquid');
      dialog.style.transitionDuration = MODAL_RETURN + 'ms';
      if (fresh) {
        ['x', 'y', 'sx', 'sy'].forEach((p) => panel.style.removeProperty('--glass-modal-' + p));
        st.x.x = 0;
        st.x.v = 0;
        st.y.x = 0;
        st.y.v = 0;
      }
      to = panel.getBoundingClientRect();
      if (!fresh) {
        // Reopened on its way back: measure without the transform it still carries.
        const sx = parseFloat(panel.style.getPropertyValue('--glass-modal-sx')) || 1;
        const sy = parseFloat(panel.style.getPropertyValue('--glass-modal-sy')) || 1;
        const w = to.width / sx;
        const h = to.height / sy;
        to = { left: to.left + to.width / 2 - w / 2, top: to.top + to.height / 2 - h / 2, width: w, height: h };
      }
      radius = parseFloat(global.getComputedStyle(panel).borderTopLeftRadius) || 0;
      opener.style.opacity = '0';
      aim(st.x, 1, SPRING_MODAL_OPEN_X);
      aim(st.y, 1, SPRING_MODAL_OPEN_Y);
      render();
      animate(st, [st.x, st.y], render);
    };

    const close = () => {
      if (!dialog.classList.contains('is-liquid') || !opener) return;
      if (!liquidMotion() || !opener.isConnected) {
        settleClosed();
        return;
      }
      from = opener.getBoundingClientRect();
      aim(st.x, 0, SPRING_MODAL_CLOSE);
      aim(st.y, 0, SPRING_MODAL_CLOSE);
      animate(st, [st.x, st.y], render, settleClosed);
    };

    new MutationObserver(() => (dialog.open ? open() : close()))
      .observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }

  /* ── Sheet ── */

  /** Where the sheet settles after a drag or as it opens: a rebound with a small overshoot. */
  const SPRING_SHEET = { w: 16, z: 0.62 };
  /** The bulge of the top edge: soft, so it jiggles back like gel. */
  const SPRING_SHEET_BULGE = { w: 18, z: 0.35 };
  /** Leaving after a drag down: quick, without bounce. */
  const SPRING_SHEET_CLOSE = { w: 22, z: 1 };
  /** How far past its top the sheet can be pulled (px). */
  const SHEET_PULL = 60;
  /** How much of that pull bulges the top edge instead of moving it. */
  const SHEET_BULGE = 0.5;
  /** A flick down faster than this (px/s) closes the sheet. */
  const SHEET_FLICK = 900;
  /** How far into the future a release is projected to pick its detent (s). */
  const SHEET_PROJECT = 0.18;
  /** Dragged down past this share of what shows, the sheet closes. */
  const SHEET_CLOSE_SHARE = 0.35;
  /** The medium detent of a .glass-modal--detents sheet: this share of the viewport shows. */
  const SHEET_MEDIUM = 0.5;
  /** Where a drag can start: the grabber, the header or the panel's own padding. */
  const SHEET_HANDLE = '.glass-modal__grabber, .glass-modal__header';
  /** Controls that keep their press, even inside the header. */
  const SHEET_CONTROLS = 'button, a, input, select, textarea, label, [contenteditable], [tabindex]';

  /**
   * Makes a .glass-modal--sheet draggable. It rises on a spring; a drag down follows the hand
   * and, released far enough or flicked, closes the sheet; a pull past the top resists like a
   * rubber band while the top edge bulges, and lets go with a rebound. A
   * .glass-modal--detents sheet rests at a medium detent first and opens to large on a drag
   * up, a scroll or focus below the fold.
   *
   * @param {HTMLDialogElement} dialog - The .glass-modal--sheet.
   * @param {HTMLElement} panel - Its .glass-modal__panel.
   */
  function initSheet(dialog, panel) {
    const st = { frame: 0, y: spring(0, SPRING_SHEET), b: spring(0, SPRING_SHEET_BULGE) };
    const detented = dialog.classList.contains('glass-modal--detents');
    let drag = null;
    let closing = false;

    /**
     * Returns the offsets the sheet can rest at, smallest (highest) first.
     *
     * @return {number[]} The offsets from fully open, in pixels.
     */
    const detents = () => {
      if (!detented) return [0];
      const medium = Math.max(0, panel.offsetHeight - global.innerHeight * SHEET_MEDIUM);
      return medium > 0 ? [0, medium] : [0];
    };

    const render = () => {
      panel.style.setProperty('--glass-sheet-y', st.y.x.toFixed(2) + 'px');
      panel.style.setProperty('--glass-sheet-bulge', Math.max(0, st.b.x).toFixed(2) + 'px');
    };

    const reset = () => {
      dialog.classList.remove('is-liquid');
      panel.style.removeProperty('--glass-sheet-y');
      panel.style.removeProperty('--glass-sheet-bulge');
    };

    /**
     * Springs the sheet to an offset.
     *
     * @param {number} y - The offset from fully open, in pixels.
     * @param {number} [v] - The velocity to leave with, in px/s.
     */
    const settle = (y, v) => {
      aim(st.y, y, SPRING_SHEET);
      if (v != null) st.y.v = v;
      aim(st.b, 0, SPRING_SHEET_BULGE);
      animate(st, [st.y, st.b], render);
    };

    const open = () => {
      closing = false;
      if (!liquidMotion()) return;
      dialog.classList.add('is-liquid');
      const rest = detents();
      st.y.x = panel.offsetHeight;
      st.y.v = 0;
      st.b.x = 0;
      render();
      settle(rest[rest.length - 1]);
    };

    /** Opens a detented sheet all the way. */
    const expand = () => {
      if (dialog.classList.contains('is-liquid') && !drag && st.y.to > 0) settle(0);
    };

    new MutationObserver(() => {
      if (dialog.open) open();
      else if (!closing) reset();
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });

    panel.addEventListener('pointerdown', (e) => {
      if (!dialog.open || e.button !== 0 || !liquidMotion()) return;
      if (e.target.closest(SHEET_CONTROLS) && e.target !== panel) return;
      if (e.target !== panel && !e.target.closest(SHEET_HANDLE)) return;
      dialog.classList.add('is-liquid');
      drag = { id: e.pointerId, y0: e.clientY, from: st.y.x, last: e.clientY, at: performance.now(), v: 0 };
      panel.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    panel.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.at) / 1000;
      // Smoothed, so one jittery event does not decide a flick.
      drag.v = drag.v * 0.6 + ((e.clientY - drag.last) / dt) * 0.4;
      drag.last = e.clientY;
      drag.at = now;
      const raw = drag.from + e.clientY - drag.y0;
      let y = raw;
      let bulge = 0;
      if (raw < 0) {
        const pulled = rubberBand(-raw, SHEET_PULL);
        y = -pulled * (1 - SHEET_BULGE);
        bulge = pulled * SHEET_BULGE;
      }
      st.y.x = st.y.to = y;
      st.b.x = st.b.to = bulge;
      st.y.v = st.b.v = 0;
      render();
    });

    /**
     * Ends a drag: closes the sheet, or sends it to the nearest detent.
     *
     * @param {PointerEvent} e - The pointerup or pointercancel.
     */
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const v = drag.v;
      drag = null;
      const rest = detents();
      const lowest = rest[rest.length - 1];
      const shown = panel.offsetHeight - lowest;
      const projected = st.y.x + v * SHEET_PROJECT;
      if (e.type === 'pointerup' && ((v > SHEET_FLICK && st.y.x > 0) || projected > lowest + shown * SHEET_CLOSE_SHARE)) {
        closing = true;
        aim(st.y, panel.offsetHeight + 24, SPRING_SHEET_CLOSE);
        st.y.v = Math.max(v, 0);
        aim(st.b, 0, SPRING_SHEET_BULGE);
        animate(st, [st.y, st.b], render, () => {
          dialog.close();
          closing = false;
          reset();
        });
        return;
      }
      const target = rest.reduce((best, d) => (Math.abs(d - projected) < Math.abs(best - projected) ? d : best), rest[0]);
      settle(target, v);
    };
    panel.addEventListener('pointerup', release);
    panel.addEventListener('pointercancel', release);

    if (detented) {
      panel.addEventListener('wheel', (e) => { if (e.deltaY > 0) expand(); }, { passive: true });
      panel.addEventListener('focusin', (e) => {
        if (e.target.getBoundingClientRect().bottom > global.innerHeight) expand();
      });
    }
  }

  /**
   * Gives a dialog its motion: the centred modal grows from its button, the sheet drags.
   * Alerts keep their CSS pop: they are not waved or dragged away.
   *
   * @param {HTMLElement} dialog - The .glass-modal.
   */
  function initModal(dialog) {
    if (dialog.__glassModal || dialog.tagName !== 'DIALOG') return;
    const panel = dialog.querySelector('.glass-modal__panel');
    if (!panel || dialog.classList.contains('glass-modal--alert')) return;
    dialog.__glassModal = true;
    trackPresses();
    if (dialog.classList.contains('glass-modal--sheet')) initSheet(dialog, panel);
    else initGrow(dialog, panel);
  }

  C.register('.glass-modal', initModal);
})(typeof window !== 'undefined' ? window : this);

/**
 * Command palette: filtering, keys and shortcut for a .glass-command, whose panel springs to
 * its results while one light glides between the rows.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Command palette ── */

  /** The light on its way to another row: quick, with a small overshoot. */
  const SPRING_COMMAND_LIGHT = { w: 26, z: 0.72 };
  /** The list's height as its results change: it gives a little, like gel. */
  const SPRING_COMMAND_FIT = { w: 20, z: 0.68 };
  /** Speed of the light, in px/s, that stretches it by COMMAND_STRETCH. */
  const COMMAND_STRETCH_SPEED = 2400;
  /** The most the light stretches along its way, as a share of its height. */
  const COMMAND_STRETCH = 0.35;
  /** How long a closed palette keeps its results while the dialog goes back into its button (ms). */
  const COMMAND_RESET = 420;

  let count = 0;

  /**
   * Runs a .glass-command, a dialog or an inline palette. Typing filters the rows on their text
   * and data-keywords, the arrows move the active row (aria-activedescendant; focus stays in
   * the field), Enter or a press picks it: a bubbling, cancelable 'glass:select'
   * ({ value, item }), after which a dialog closes. data-glass-shortcut="k" opens and closes it
   * with Command K or Control K. With spring physics the list's height rides a spring and a
   * .glass-command__light travels between the rows (--glass-command-y, -h, -sx, -sy).
   *
   * @param {HTMLElement} root - The .glass-command.
   */
  function initCommand(root) {
    if (root.__glassCommand) return;
    const field = root.querySelector('.glass-command__field');
    const list = root.querySelector('.glass-command__list');
    if (!field || !list) return;
    const empty = root.querySelector('.glass-command__empty');
    const items = [...list.querySelectorAll('.glass-command__item')];
    const name = 'glass-command-' + (count += 1);
    const st = {
      frame: 0,
      y: spring(0, SPRING_COMMAND_LIGHT),
      h: spring(0, SPRING_COMMAND_FIT),
      fitting: false,
      end: 0,
      size: 1,
    };
    root.__glassCommand = st;
    let active = null;
    let resetting = 0;

    const light = document.createElement('span');
    light.className = 'glass-command__light';
    light.setAttribute('aria-hidden', 'true');
    light.hidden = true;
    list.prepend(light);
    list.classList.add('is-enhanced');
    items.forEach((item, i) => { if (!item.id) item.id = name + '-' + i; });

    /**
     * Lists the rows that can be picked now.
     *
     * @return {HTMLElement[]} The rows, in order.
     */
    const live = () => items.filter((item) => !item.hidden && item.getAttribute('aria-disabled') !== 'true');

    const render = () => {
      // Volume is kept: what the light gains along its way it loses across.
      const pull = Math.min(1, Math.abs(st.y.v) / COMMAND_STRETCH_SPEED) * COMMAND_STRETCH;
      // It never passes the last row: past it, the light would give the list a scrollbar.
      const y = Math.min(st.y.x, st.end);
      const over = Math.min((st.size * pull) / 2, st.end - y);
      light.style.setProperty('--glass-command-y', y.toFixed(2) + 'px');
      light.style.setProperty('--glass-command-sy', (1 + (2 * over) / st.size).toFixed(4));
      light.style.setProperty('--glass-command-sx', (1 - pull * 0.12).toFixed(4));
      if (st.fitting) list.style.height = Math.max(0, st.h.x).toFixed(2) + 'px';
    };
    const rest = () => {
      st.fitting = false;
      list.style.height = '';
      list.style.overflowY = '';
    };

    /**
     * Moves the light to a row.
     *
     * @param {?HTMLElement} item - The row, or null when nothing matches.
     * @param {boolean} [still] - Put it there at once, as when the rows themselves moved.
     */
    const select = (item, still) => {
      active = item || null;
      items.forEach((other) => other.setAttribute('aria-selected', String(other === active)));
      const jump = light.hidden || still || !liquidMotion();
      light.hidden = !active;
      if (!active) {
        field.removeAttribute('aria-activedescendant');
        return;
      }
      field.setAttribute('aria-activedescendant', active.id);
      const rows = live();
      st.end = rows[rows.length - 1].offsetTop;
      st.size = active.offsetHeight || 1;
      light.style.setProperty('--glass-command-h', st.size + 'px');
      aim(st.y, active.offsetTop);
      if (jump) {
        st.y.x = st.y.to;
        st.y.v = 0;
        render();
      } else animate(st, [st.y, st.h], render, rest);
    };

    /**
     * Scrolls the list just enough to show the active row, its group's heading included when it
     * is the first of the group. Only the list scrolls, never the page around an inline palette.
     */
    const reveal = () => {
      if (!active) return;
      const first = active.parentElement.querySelector('.glass-command__item:not([hidden])') === active;
      const top = first ? active.parentElement.offsetTop : active.offsetTop;
      const bottom = active.offsetTop + active.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    };

    /**
     * Shows the rows that hold every word typed, and lights the first.
     *
     * @param {boolean} [still] - Without motion, as when nobody is looking.
     */
    const filter = (still) => {
      const before = list.getBoundingClientRect().height;
      const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
      items.forEach((item) => {
        const text = (item.textContent + ' ' + (item.dataset.keywords || '')).toLowerCase();
        item.hidden = !words.every((word) => text.includes(word));
      });
      list.querySelectorAll('.glass-command__group').forEach((group) => {
        group.hidden = !group.querySelector('.glass-command__item:not([hidden])');
      });
      const none = items.every((item) => item.hidden);
      if (empty) empty.textContent = none ? empty.dataset.text || '' : '';
      list.scrollTop = 0;
      select(live()[0], true);
      if (still || !before || !liquidMotion()) {
        rest();
        return;
      }
      // Measure where the list wants to be, then ride there from where it is.
      const speed = st.fitting ? st.h.v : 0;
      list.style.height = '';
      const after = list.getBoundingClientRect().height;
      if (Math.abs(after - before) < 1 && !st.fitting) return;
      st.fitting = true;
      st.h.x = before;
      st.h.v = speed;
      aim(st.h, after);
      list.style.overflowY = 'hidden';
      render();
      animate(st, [st.y, st.h], render, rest);
    };

    /**
     * Picks a row: tells the page, then closes the dialog.
     *
     * @param {HTMLElement} item - The row.
     */
    const pick = (item) => {
      const label = item.querySelector('.glass-command__label') || item;
      const detail = { value: item.dataset.value || label.textContent.trim(), item };
      const event = new CustomEvent('glass:select', { bubbles: true, cancelable: true, detail });
      if (root.dispatchEvent(event) && root.open) root.close();
    };

    /** Empties the field and shows every row again. */
    const reset = () => {
      global.clearTimeout(resetting);
      resetting = 0;
      if (field.value) field.value = '';
      filter(true);
    };

    field.addEventListener('input', () => filter());
    field.addEventListener('keydown', (e) => {
      const rows = live();
      if (e.isComposing || !rows.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        select(rows[(rows.indexOf(active) + step + rows.length) % rows.length]);
        reveal();
      } else if (e.key === 'Enter' && active) {
        e.preventDefault();
        pick(active);
      }
    });
    // Moves, not enters: rows that slide under a still pointer do not steal the light.
    list.addEventListener('pointermove', (e) => {
      const item = e.target.closest('.glass-command__item');
      if (item && item !== active && live().includes(item)) select(item);
    });
    list.addEventListener('click', (e) => {
      const item = e.target.closest('.glass-command__item');
      if (item && live().includes(item)) pick(item);
    });

    if (root.tagName === 'DIALOG') {
      root.addEventListener('close', () => {
        // The dialog is still on its way back into the button: its height must not jump.
        global.clearTimeout(resetting);
        resetting = global.setTimeout(reset, COMMAND_RESET);
      });
      // The rows measure zero until the dialog shows.
      new MutationObserver(() => {
        if (!root.open) return;
        if (resetting) reset();
        else filter(true);
      }).observe(root, { attributes: true, attributeFilter: ['open'] });
      if (root.dataset.glassShortcut) {
        document.addEventListener('keydown', (e) => {
          if (!root.isConnected || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
          if (e.key.toLowerCase() !== root.dataset.glassShortcut.toLowerCase()) return;
          if (!root.open && document.querySelector('dialog[open]')) return;
          e.preventDefault();
          if (root.open) root.close();
          else root.showModal();
        });
      }
    }
    filter(true);
  }

  C.register('.glass-command', initCommand);
})(typeof window !== 'undefined' ? window : this);

/**
 * Toolbar: contextual tools that bud off the pill on a neck, and a header that splits into
 * two drops once the page scrolls.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate, lerp, clamp01, scrollParent } = C;

  /* ── Budding tools ── */

  /** Budding off: it overshoots its size a little as the neck lets go. */
  const SPRING_BUD_OPEN = { w: 16, z: 0.55 };
  /** Merging back: quick and without bounce. */
  const SPRING_BUD_CLOSE = { w: 24, z: 1 };
  /** Where the neck snaps, as a share of the way out. */
  const BUD_SNAP = 0.82;

  /**
   * Makes a .glass-toolbar--bud bud off the pill before it while .is-open, and merge back
   * into it when it closes. Any button with aria-controls naming the bud toggles it and keeps
   * its aria-expanded in step.
   *
   * @param {HTMLElement} bud - The .glass-toolbar--bud.
   */
  function initBud(bud) {
    if (bud.__glassBud) return;
    bud.__glassBud = true;
    const st = { frame: 0, p: spring(bud.classList.contains('is-open') ? 1 : 0, SPRING_BUD_OPEN) };
    let open = bud.classList.contains('is-open');

    const render = () => {
      const p = st.p.x;
      // Thick while the drop is still part of the pill, thinner as it leaves, gone once it snaps.
      const neck = p < BUD_SNAP ? lerp(0.7, 0.22, clamp01(p / BUD_SNAP)) : 0;
      bud.style.setProperty('--glass-bud', p.toFixed(4));
      bud.style.setProperty('--glass-bud-neck', neck.toFixed(3));
    };
    const rest = () => {
      bud.classList.remove('is-liquid');
      bud.style.removeProperty('--glass-bud');
      bud.style.removeProperty('--glass-bud-neck');
    };

    /**
     * Springs the bud out or back in.
     *
     * @param {boolean} on - Whether it is opening.
     */
    const move = (on) => {
      if (!liquidMotion()) {
        st.p.x = st.p.to = on ? 1 : 0;
        rest();
        return;
      }
      bud.classList.add('is-liquid');
      aim(st.p, on ? 1 : 0, on ? SPRING_BUD_OPEN : SPRING_BUD_CLOSE);
      render();
      animate(st, [st.p], render, rest);
    };

    new MutationObserver(() => {
      const now = bud.classList.contains('is-open');
      if (now === open) return;
      open = now;
      move(now);
    }).observe(bud, { attributes: true, attributeFilter: ['class'] });

    if (!bud.id) return;
    document.querySelectorAll(`[aria-controls="${CSS.escape(bud.id)}"]`).forEach((button) => {
      button.setAttribute('aria-expanded', String(open));
      button.addEventListener('click', () => {
        const on = !bud.classList.contains('is-open');
        bud.classList.toggle('is-open', on);
        document.querySelectorAll(`[aria-controls="${CSS.escape(bud.id)}"]`)
          .forEach((b) => b.setAttribute('aria-expanded', String(on)));
      });
    });
  }

  /* ── Condensing header ── */

  /** Parting: the drops overshoot their size a little, like gel letting go. */
  const SPRING_SPLIT = { w: 14, z: 0.6 };
  /** Joining again: quicker, so the bar is whole by the time the page is at the top. */
  const SPRING_JOIN = { w: 20, z: 0.9 };
  /** How far the page scrolls (px) before the header splits. */
  const CONDENSE_AT = 24;
  /** Room the brand's drop leaves after the brand, and the actions' drop around them (px). */
  const DROP_PAD = 16;

  /**
   * Makes a .glass-toolbar--condense header split into two drops, brand and actions, once its
   * scroll container leaves the top, and join again at the top. While split the header lends
   * its glass to the drops: its own refraction is switched off.
   *
   * @param {HTMLElement} el - The header.
   */
  function initCondense(el) {
    if (el.__glassCondense) return;
    const brand = el.querySelector('.glass-toolbar__brand');
    const actions = el.querySelector('.glass-toolbar__actions');
    if (!brand || !actions) return;
    el.__glassCondense = true;
    const scroller = scrollParent(el);
    const st = { frame: 0, p: spring(0, SPRING_SPLIT) };
    let split = false;
    let ends = null;

    /** Measures how wide each drop is once apart, from the header's left and right edges. */
    const measure = () => {
      const box = el.getBoundingClientRect();
      const b = brand.getBoundingClientRect();
      const a = actions.getBoundingClientRect();
      const inset = box.right - a.right;
      ends = { half: box.width / 2, left: b.right - box.left + DROP_PAD, right: box.right - a.left + inset };
    };

    const render = () => {
      const p = st.p.x;
      el.style.setProperty('--glass-toolbar-l', lerp(ends.half, ends.left, p).toFixed(2) + 'px');
      el.style.setProperty('--glass-toolbar-r', lerp(ends.half, ends.right, p).toFixed(2) + 'px');
    };

    /** Gives the glass back to the header once the drops have joined. */
    const joined = () => {
      if (split) return;
      el.classList.remove('is-split');
      el.style.removeProperty('--glass-toolbar-l');
      el.style.removeProperty('--glass-toolbar-r');
      global.LiquidGlass.enable(el, true);
    };

    /**
     * Splits the header or joins it again.
     *
     * @param {boolean} on - Whether to split.
     */
    const set = (on) => {
      if (on === split) return;
      split = on;
      measure();
      if (on) {
        el.classList.add('is-split');
        // After init: its refraction may not be attached yet when the page loads scrolled.
        Promise.resolve().then(() => { if (split) global.LiquidGlass.enable(el, false); });
      }
      if (!liquidMotion()) {
        st.p.x = st.p.to = on ? 1 : 0;
        st.p.v = 0;
        render();
        if (!on) joined();
        return;
      }
      aim(st.p, on ? 1 : 0, on ? SPRING_SPLIT : SPRING_JOIN);
      render();
      animate(st, [st.p], render, joined);
    };

    const top = () => (scroller ? scroller.scrollTop : global.scrollY);
    (scroller || global).addEventListener('scroll', () => set(top() > CONDENSE_AT), { passive: true });
    global.addEventListener('resize', () => {
      if (!split) return;
      measure();
      render();
    });
    set(top() > CONDENSE_AT);
  }

  C.register('.glass-toolbar--bud', initBud);
  C.register('.glass-toolbar--condense', initCondense);
})(typeof window !== 'undefined' ? window : this);

/**
 * Liquid popups: the melting, growing and morphing openings shared by the
 * select, the menus, the popover and the search.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { blockers, SVG_NS, liquidMotion, spring, aim, stepSpring, settled, clamp01, lerp,
    smoothstep } = C;

  /* ── Liquid popup: shape ── */

  // Ported from Liquid Glass UI: the stretching GlassPopup (glass-popup.tsx) and the shape of
  // its shader (engine.ts: roundRect, melt, blobSoft). MIT License, Copyright (c) 2026 Bilal
  // Abdullah Gürşen. https://github.com/bilalgursen/liquid-glass
  // The shader draws the melted outline per pixel in WebGL; here the same distance field is
  // traced into a path, and a glass element clipped to it bends the real page behind.

  /** Tuning of the stretching popup, as in Liquid Glass UI's GOOEY. */
  const GOOEY = {
    weight: 6,
    openSpeed: 11,
    openDamping: 1,
    closeSpeed: 26,
    detachAt: 0.1,
    snapSpeed: 5.6,
    neckSoftness: 50,
    neckPull: 11,
    kick: 6,
    recoilSpeed: 4,
    recoilDamping: 1,
    triggerSag: 6,
    itemsAt: 0.85,
    itemsGap: 0.06,
    itemsFade: 0.22,
    smallNeckSoftness: 14,
    smallEdgeFade: 1,
    smallEdgeReach: 0.5,
    smallNeck: 0.6,
    smallNeckWide: 1.2,
  };
  /** The bridge forming while the two halves are attached. */
  const GOO_ATTACH = { w: 28, z: 1 };
  /** The bridge giving way once it has snapped. */
  const GOO_LET_GO = { w: 16, z: 1 };
  /** Share of the opening by which the panel's near edge has crossed the gap. */
  const GOO_NEAR_EDGE = 0.3;
  /** Seconds the list takes to fade when the popup starts to close. */
  const GOO_LIST_OUT = 0.07;
  /** Grid step, in px, of the traced outline. */
  const GOO_CELL = 3;
  /** Options after this place in the queue rise together. */
  const GOO_LAST_PLACE = 7;

  /**
   * Returns the signed distance from a point to a rounded box centred on the origin.
   *
   * @param {number} px - The point's x relative to the box centre.
   * @param {number} py - The point's y relative to the box centre.
   * @param {number} bx - The half width.
   * @param {number} by - The half height.
   * @param {number} r - The corner radius.
   * @return {number} Negative inside, positive outside, in px.
   */
  function roundRect(px, py, bx, by, r) {
    const qx = Math.abs(px) - bx + r;
    const qy = Math.abs(py) - by + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  }

  /**
   * Joins two distance fields with a smooth minimum, which is what melts two drops into one.
   *
   * @param {number} a - The first distance.
   * @param {number} b - The second distance.
   * @param {number} k - The softness in px: how far apart the two still bridge.
   * @return {number} The joined distance.
   */
  function melt(a, b, k) {
    const h = clamp01(0.5 + (0.5 * (a - b)) / k);
    return lerp(a, b, h) - k * h * (1 - h);
  }

  /**
   * Returns the distance from a point to the melted body: the trigger, and the panel joined
   * to it by a bridge that gathers into a neck.
   *
   * @param {number} x - The point's x.
   * @param {number} y - The point's y.
   * @param {Object} g - The geometry from stretchGeometry().
   * @return {number} Negative inside the glass.
   */
  function gooField(x, y, g) {
    const b = g.body;
    const s = roundRect(x - b.cx, y - b.cy, b.hx, b.hy, b.r);
    const p = g.blob;
    let k = p.k;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    const n = (x - b.cx - p.neck.x) / p.neck.w;
    k *= Math.exp(0.2 - Math.sqrt(n * n + 0.04));
    // On a small control the bridge belongs to the side facing the panel, or it raises a ridge.
    if (p.fade.amount > 0) {
      const back = smoothstep(-b.hy, -b.hy + 2 * b.hy * Math.max(p.fade.reach, 0.01), (y - b.cy) * Math.sign(p.cy - b.cy));
      k *= lerp(1, back, p.fade.amount);
    }
    return melt(roundRect(x - p.cx, y - p.cy, p.hx, p.hy, p.r), s, Math.max(k, 1e-3));
  }

  /**
   * Traces the zero line of a distance field into an SVG path with marching squares.
   *
   * @param {function(number, number): number} field - The distance field.
   * @param {number} x0 - The left of the area to trace.
   * @param {number} y0 - The top of the area to trace.
   * @param {number} w - The width of the area.
   * @param {number} h - The height of the area.
   * @return {string} Path data relative to (x0, y0), one closed loop per piece of glass.
   */
  function traceOutline(field, x0, y0, w, h) {
    const nx = Math.ceil(w / GOO_CELL);
    const ny = Math.ceil(h / GOO_CELL);
    const row = nx + 1;
    const vals = new Float32Array(row * (ny + 1));
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) vals[j * row + i] = field(x0 + i * GOO_CELL, y0 + j * GOO_CELL);
    }
    const points = new Map();
    const links = new Map();
    // A point where the zero line crosses a grid edge, interpolated between its two samples.
    const point = (id) => {
      if (points.has(id)) return id;
      const v = id >> 1;
      const i = v % row;
      const j = (v - i) / row;
      const a = vals[v];
      const horizontal = (id & 1) === 0;
      const b = horizontal ? vals[v + 1] : vals[v + row];
      const t = a / (a - b);
      points.set(id, horizontal ? [i + t, j] : [i, j + t]);
      return id;
    };
    const link = (p, q) => {
      if (!links.has(p)) links.set(p, []);
      if (!links.has(q)) links.set(q, []);
      links.get(p).push(q);
      links.get(q).push(p);
    };
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const v = j * row + i;
        const tl = vals[v];
        const tr = vals[v + 1];
        const br = vals[v + row + 1];
        const bl = vals[v + row];
        const c = (tl < 0 ? 8 : 0) | (tr < 0 ? 4 : 0) | (br < 0 ? 2 : 0) | (bl < 0 ? 1 : 0);
        if (c === 0 || c === 15) continue;
        const top = () => point(v * 2);
        const bottom = () => point((v + row) * 2);
        const left = () => point(v * 2 + 1);
        const right = () => point((v + 1) * 2 + 1);
        const centreIn = tl + tr + br + bl < 0;
        switch (c) {
          case 1: case 14: link(left(), bottom()); break;
          case 2: case 13: link(bottom(), right()); break;
          case 3: case 12: link(left(), right()); break;
          case 4: case 11: link(top(), right()); break;
          case 6: case 9: link(top(), bottom()); break;
          case 7: case 8: link(left(), top()); break;
          case 5:
            if (centreIn) { link(left(), top()); link(bottom(), right()); }
            else { link(top(), right()); link(left(), bottom()); }
            break;
          case 10:
            if (centreIn) { link(top(), right()); link(left(), bottom()); }
            else { link(left(), top()); link(bottom(), right()); }
            break;
          default: break;
        }
      }
    }
    let d = '';
    const seen = new Set();
    links.forEach((_, start) => {
      if (seen.has(start)) return;
      let prev = -1;
      let at = start;
      let loop = '';
      while (at !== undefined && !seen.has(at)) {
        seen.add(at);
        const [px, py] = points.get(at);
        loop += (loop ? 'L' : 'M') + (px * GOO_CELL).toFixed(1) + ' ' + (py * GOO_CELL).toFixed(1);
        const next = links.get(at).find((q) => q !== prev && !seen.has(q));
        prev = at;
        at = next;
      }
      d += loop + 'Z';
    });
    return d;
  }

  /* ── Liquid popups ── */

  // Ported from Liquid Glass UI's GlassPopup (glass-popup.tsx) and its tuning (engine.ts: MORPH,
  // MENU). MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen.
  // https://github.com/bilalgursen/liquid-glass
  // Three ways out of a control: 'stretch' (Select, the stretch Menu: the list swells out on a neck),
  // 'morph' (Popover: the control becomes the surface) and 'grow' (Menu: the control's outline
  // grows into the menu). The original draws them in WebGL; here a glass element takes the shape.

  /** Tuning of the morphing popup, as in Liquid Glass UI's MORPH (closeSoft on). */
  const MORPH = {
    openSpeed: 30,
    crossSpeed: 16,
    crossDamping: 0.58,
    calmSpeed: 12,
    labelOut: 0.02,
    contentFade: 0.75,
    contentBlur: 5.5,
    cornersFrom: 0.3,
    weight: 8,
    kick: 8,
    swingSpeed: 17.5,
    swingDamping: 0.6,
    throw: 80,
    openDelay: 0.1,
    drop: 60,
    dropDelay: 0.2,
    dropSpeed: 9,
    closeSpeed: 14,
    closeFade: 0.12,
  };
  /** A morphing surface's content follows each side of the glass, at most this much off its even size. */
  const MORPH_STRETCH = 1.06;
  /**
   * Tuning of the growing popup, as in Liquid Glass UI's MENU: spring periods in seconds and
   * their bounce, and the points of the way (0 to 1) where the label, content and corners change.
   */
  const GROW = {
    open: 0.94,
    openBounce: 0.18,
    close: 0.56,
    closeBounce: 0.1,
    reach: 0.43,
    reachBounce: 0.47,
    size: 0.33,
    sizeBounce: 0,
    reachAcross: 0.54,
    reachAcrossBounce: 0.28,
    sizeAcross: 0.58,
    sizeAcrossBounce: 0.2,
    roundFrom: 0.55,
    roundUntil: 0.85,
    labelFrom: 0.01,
    labelTo: 0.12,
    labelBlur: 3,
    contentFrom: 0.3,
    contentTo: 0.7,
    closeFade: 0.12,
    contentBlur: 8,
    contentZoom: 0.22,
    contentZoomFrom: 0.45,
  };
  /** A label that comes back letter by letter: each letter's fade, and the gap between letters (s). */
  const LETTER = { duration: 0.4, gap: 0.01 };
  /** The content's blur stops here (CSS px) instead of thinning to nothing. */
  const SOFT_MIN = 0.75;

  /**
   * Returns spring parameters from a period and a bounce, as Liquid Glass UI writes them.
   *
   * @param {number} period - Seconds per oscillation.
   * @param {number} bounce - 0 for none, up to 0.95.
   * @return {Object} The angular frequency (w) and damping ratio (z).
   */
  function periodic(period, bounce) {
    return { w: (2 * Math.PI) / Math.max(period, 0.05), z: 1 - Math.min(Math.max(bounce, 0), 0.95) };
  }

  /**
   * Returns how much (0 to 1) a box must shrink to lie inside a rounded glass.
   *
   * @param {Object} g - The glass: half sizes hx, hy and corner radius r.
   * @param {number} ox - The box's x offset from the glass's middle.
   * @param {number} oy - The box's y offset from the glass's middle.
   * @param {number} w - The box's half width.
   * @param {number} h - The box's half height.
   * @return {number} The scale that fits it.
   */
  function fitIn(g, ox, oy, w, h) {
    const r = Math.min(g.r, g.hx, g.hy);
    const inside = (k) => {
      const dx = Math.abs(ox * k) + w * k;
      const dy = Math.abs(oy * k) + h * k;
      if (dx > g.hx + 0.5 || dy > g.hy + 0.5) return false;
      const qx = dx - (g.hx - r);
      const qy = dy - (g.hy - r);
      return qx <= 0 || qy <= 0 || qx * qx + qy * qy <= (r + 0.5) * (r + 0.5);
    };
    if (inside(1)) return 1;
    let lo = 0.2;
    let hi = 1;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (inside(mid)) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  let gooUid = 0;

  /**
   * Builds the elements that draw a melting body: a glass layer masked to the outline, with a
   * rim along it, and a shadow outside it.
   *
   * @param {HTMLElement} host - The element they go into.
   * @param {string} block - The component's BEM block, which names them.
   * @return {Object} The goo element, its rim path, and the shadow svg and path.
   */
  function createGoo(host, block) {
    const id = 'glass-goo-' + (++gooUid);
    const goo = document.createElement('div');
    goo.className = block + '__goo';
    goo.setAttribute('aria-hidden', 'true');
    // The rim: top-left strong and bottom-right softer, like --glass-shadow-rim. The path is
    // stroked 2px and masked by the glass, so 1px shows inside the edge.
    goo.innerHTML =
      '<svg><defs><linearGradient id="' + id + '-rim" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0" style="stop-color: rgb(255 255 255 / var(--glass-rim))"/>' +
        '<stop offset="0.5" style="stop-color: rgb(255 255 255 / calc(var(--glass-rim) * 0.16))"/>' +
        '<stop offset="1" style="stop-color: rgb(255 255 255 / calc(var(--glass-rim) * 0.65))"/>' +
      '</linearGradient></defs><path fill="none" stroke="url(#' + id + '-rim)" stroke-width="2"/></svg>';
    const shadow = document.createElementNS(SVG_NS, 'svg');
    shadow.setAttribute('class', block + '__goo-shadow');
    shadow.setAttribute('aria-hidden', 'true');
    // Only the part of the shadow outside the glass, so it never darkens what shows through.
    shadow.innerHTML =
      '<defs><filter id="' + id + '-shadow" x="-50%" y="-50%" width="200%" height="200%">' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="16"/><feOffset dy="12" result="blur"/>' +
        '<feFlood style="flood-color: rgb(var(--glass-shadow-color) / 0.45)"/>' +
        '<feComposite in2="blur" operator="in"/><feComposite in2="SourceAlpha" operator="out"/>' +
      '</filter></defs><path filter="url(#' + id + '-shadow)"/>';
    host.prepend(goo);
    host.prepend(shadow);
    return { goo, rim: goo.querySelector('path'), shadow, shade: shadow.querySelector('path') };
  }

  /**
   * Traces a distance field and gives its outline to the elements from createGoo(): the glass's
   * mask, its rim and its shadow.
   *
   * @param {Object} goo - The elements from createGoo().
   * @param {function(number, number): number} field - The distance field, negative inside.
   * @param {number} x0 - The left of the area to trace.
   * @param {number} y0 - The top of the area to trace.
   * @param {number} x1 - The right of the area.
   * @param {number} y1 - The bottom of the area.
   */
  function paintGoo(goo, field, x0, y0, x1, y1) {
    const d = traceOutline(field, x0, y0, x1 - x0, y1 - y0);
    const s = goo.goo.style;
    s.left = x0 + 'px';
    s.top = y0 + 'px';
    s.width = x1 - x0 + 'px';
    s.height = y1 - y0 + 'px';
    // A mask, not clip-path: Chromium leaves backdrop-filter unclipped by clip-path inside
    // an ancestor with overflow hidden and rounded corners, which drew the glass's whole box.
    const mask = 'url("data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (x1 - x0) + ' ' + (y1 - y0) +
      '" preserveAspectRatio="none"><path d="' + d + '"/></svg>') + '")';
    s.webkitMaskImage = mask;
    s.maskImage = mask;
    goo.rim.setAttribute('d', d);
    goo.shade.setAttribute('d', d);
    goo.shadow.style.left = x0 + 'px';
    goo.shadow.style.top = y0 + 'px';
    goo.shadow.setAttribute('width', x1 - x0);
    goo.shadow.setAttribute('height', y1 - y0);
  }

  /**
   * Splits a label into letters that can come back one after another, keeping its text for
   * assistive technology on the control.
   *
   * @param {?HTMLElement} label - The label element.
   * @param {HTMLElement} control - The control it names.
   * @param {string} block - The component's BEM block.
   * @return {number} How many letters it has.
   */
  function spellOut(label, control, block) {
    if (!label || label.dataset.glassSpelled) return label ? label.childElementCount : 0;
    const text = label.textContent;
    if (!control.hasAttribute('aria-label') && !control.hasAttribute('aria-labelledby')) {
      control.setAttribute('aria-label', text.trim());
    }
    label.setAttribute('aria-hidden', 'true');
    label.textContent = '';
    Array.from(text).forEach((char, i) => {
      const span = document.createElement('span');
      span.className = block + '__char';
      span.style.setProperty('--glass-c', i);
      span.textContent = char;
      label.append(span);
    });
    label.dataset.glassSpelled = '';
    return text.length;
  }

  /**
   * Drives one liquid popup: its springs, the glass that takes its shape, and what lies on it.
   * The component around it owns the behaviour (keys, focus, ARIA) and calls show and hide.
   *
   * @param {Object} cfg - The popup.
   * @param {HTMLElement} cfg.root - Gets is-open and is-melting.
   * @param {HTMLElement} cfg.field - The positioned box the trigger and the panel lie in.
   * @param {HTMLElement} cfg.trigger - The control.
   * @param {HTMLElement} cfg.panel - The surface.
   * @param {string} cfg.block - The component's BEM block.
   * @param {string} cfg.opening - 'stretch', 'morph' or 'grow'.
   * @param {HTMLElement[]} [cfg.queue] - Stretch: what rises into the list one after another.
   * @param {string} [cfg.from] - Morph: 'bottom' (default) comes up from below, 'top' down from above.
   * @param {HTMLElement} [cfg.label] - Morph: the label that comes back letter by letter.
   * @return {Object} show(byKey), hide(byKey), isOpen() and goal().
   */
  function createPopup(cfg) {
    const { root, field, trigger, panel, block, opening } = cfg;
    const stretches = opening === 'stretch';
    const morphs = opening === 'morph';
    const grows = opening === 'grow';
    // Which way a morphing surface comes into place: 1 from above, -1 from below.
    const way = cfg.from === 'top' ? 1 : -1;
    const queue = cfg.queue || [];
    queue.forEach((item, i) => item.style.setProperty('--glass-i', i));
    const letters = morphs ? spellOut(cfg.label, trigger, block) : 0;

    const open = spring(0, { w: 1, z: 1 });
    const bridge = spring(0, GOO_ATTACH);
    const recoil = spring(0, { w: 1, z: 1 });
    const cross = spring(0, { w: 1, z: 1 });
    const calm = spring(0, { w: 1, z: 1 });
    const drop = spring(0, { w: 1, z: 1 });
    const edgeA = spring(0, { w: 1, z: 1 });
    const sizeA = spring(0, { w: 1, z: 1 });
    const edgeX = spring(0, { w: 1, z: 1 });
    const sizeX = spring(0, { w: 1, z: 1 });
    const shapeSprings = [edgeA, sizeA, edgeX, sizeX];
    const state = { goal: 0, reveal: 0, out: 0, pushed: false, snapped: false, joined: false, wasJoined: false, waited: 0 };
    let rec = [];
    let recT = 0;
    let rewind = null;
    let frame = 0;
    let goo = null;
    let panelBox = null;
    let spellTimer = 0;

    const lastPlace = Math.max(0, queue.length - 1);
    const revealEnd = Math.min(lastPlace, GOO_LAST_PLACE) * GOOEY.itemsGap + Math.max(GOOEY.itemsFade, 0.01);
    const isOpen = () => root.classList.contains('is-open');
    const melting = () => liquidMotion() && !blockers.some((m) => m.matches);

    /** Writes the list's reveal and fade. */
    function writeItems() {
      panel.style.setProperty('--glass-items', state.reveal.toFixed(3));
      panel.style.setProperty('--glass-out', state.out.toFixed(3));
    }

    /**
     * Advances what lies on the surface. Stretching, the items rise one after another once the
     * panel is far enough open; morphing or growing, the whole content comes into focus with the
     * glass. Closing, it fades ahead of the glass.
     *
     * @param {number} dt - The elapsed time in seconds.
     * @param {number} [fixed] - Stretch, while rewinding: the reveal of the recorded frame.
     * @return {boolean} Whether the items are still changing.
     */
    function stepItems(dt, fixed) {
      if (grows || morphs) {
        const follows = grows
          ? smoothstep(GROW.contentFrom, GROW.contentTo, clamp01(open.x))
          : smoothstep(0, MORPH.contentFade, clamp01(calm.x));
        const fade = grows ? GROW.closeFade : MORPH.closeFade;
        state.out = state.goal ? follows : Math.min(follows, Math.max(0, state.out - dt / fade));
        state.reveal = state.out > 0 ? 99 : 0;
        writeItems();
        return false;
      }
      if (fixed !== undefined) {
        state.reveal = fixed;
        state.out = Math.max(0, state.out - dt / GOO_LIST_OUT);
      } else if (state.goal) {
        state.out = 1;
        if (open.x > GOOEY.itemsAt) state.reveal = Math.min(state.reveal + dt, 99);
      } else {
        state.out = Math.max(0, state.out - dt / GOO_LIST_OUT);
        if (!state.out) state.reveal = 0;
      }
      writeItems();
      return state.goal ? state.reveal < revealEnd : state.out > 0;
    }

    /**
     * Stretch: measures the trigger and the list and returns the melted body.
     *
     * @return {Object} The body (trigger glass) and blob (panel glass) in field coordinates.
     */
    function stretchGeometry() {
      const a = { x: trigger.offsetLeft, y: trigger.offsetTop, w: trigger.offsetWidth, h: trigger.offsetHeight };
      // The panel by its box (a centred panel is placed with translate, which offsets ignore);
      // while melting it carries no scale or transition, so the box is its resting one.
      const f = field.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const c = { x: p.left - f.left, y: p.top - f.top, w: p.width, h: p.height };
      const dir = c.y < a.y ? -1 : 1;
      const b = Math.min(Math.max(bridge.x, 0), 1.1);
      // The jolt in steps of 1/128: its long, slow tail would otherwise redraw every frame.
      const rc = Math.round(recoil.x * 128) / 128;
      const hold = b * smoothstep(0, 0.6, clamp01(open.x));
      const triggerRadius = parseFloat(getComputedStyle(trigger).borderTopLeftRadius) || 0;
      const panelRadius = parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0;
      // The trigger sags towards the panel while they hold on.
      const body = {
        cx: a.x + a.w / 2,
        cy: a.y + a.h / 2 + dir * GOOEY.triggerSag * hold,
        hx: a.w / 2 - 1.5 * hold + 3.2 * rc,
        hy: a.h / 2 + hold - 2 * rc,
      };
      body.r = Math.min(triggerRadius, body.hx, body.hy);
      const y = Math.min(Math.max(open.x, -0.04), 1.08);
      const t = clamp01(y);
      const edge = dir < 0 ? a.y : a.y + a.h;
      const panelNear = dir < 0 ? c.y + c.h : c.y;
      const panelFar = dir < 0 ? c.y : c.y + c.h;
      // The panel starts inside the trigger. Its near edge crosses the gap first and leans
      // back towards the trigger while the bridge holds.
      const near = lerp(edge - dir * 6, panelNear - dir * GOOEY.neckPull * b, smoothstep(0, GOO_NEAR_EDGE, t));
      const far = lerp(edge - dir, panelFar, y);
      const hx = lerp(a.w * 0.3, c.w / 2, y) * (1 - 0.012 * rc);
      const hy = Math.max(Math.abs(far - near) / 2, 0.5);
      // 1 for an icon or a short label (up to twice as wide as tall), 0 from 2.4 times.
      const small = 1 - smoothstep(2, 2.4, a.w / a.h);
      const k = Math.max(lerp(GOOEY.neckSoftness, GOOEY.smallNeckSoftness, small) * b * smoothstep(0, 90, dir * (far - edge)), 0.05);
      // Two facing edges stay bridged while the softness is over twice the gap between them.
      state.joined = k > 2 * Math.max(dir * (near - (body.cy + dir * body.hy)), 0);
      return {
        body,
        blob: {
          cx: lerp(body.cx, c.x + c.w / 2, t),
          cy: (near + far) / 2,
          hx,
          hy,
          // Still attached, the panel is rounder: surface tension lets go as the neck does.
          r: Math.min(lerp(panelRadius, panelRadius * 1.8, b), hx, hy),
          k,
          // The bridge spans the whole trigger at first and gathers into a neck at its middle.
          neck: { x: 0, w: Math.max(a.w * lerp(0.2, 0.6, clamp01(b)), small * a.h * lerp(GOOEY.smallNeck, GOOEY.smallNeckWide, clamp01(b))) },
          fade: { amount: clamp01(GOOEY.smallEdgeFade) * small, reach: GOOEY.smallEdgeReach },
        },
      };
    }

    /**
     * Morph and grow: the trigger's box now, and the panel's resting box (measured once per
     * opening, with nothing of the motion on it), in field coordinates.
     *
     * @return {Object} The boxes a (trigger) and c (panel), and the panel's corner radius.
     */
    function boxes() {
      const f = field.getBoundingClientRect();
      if (!panelBox) {
        panel.style.removeProperty('transform');
        panel.style.removeProperty('clip-path');
        const c = panel.getBoundingClientRect();
        panelBox = {
          x: c.left - f.left,
          y: c.top - f.top,
          w: c.width,
          h: c.height,
          r: parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0,
        };
      }
      const t = trigger.getBoundingClientRect();
      return { a: { x: t.left - f.left, y: t.top - f.top, w: t.width, h: t.height }, c: panelBox };
    }

    /**
     * Morph: the control becomes the surface. The side with further to go leads on `open`, the
     * other follows on `cross`; corners, frost and focus follow on `calm`; the surface rises
     * into place on `drop`, and the control is thrown by `recoil`.
     *
     * @return {Object} The glass (cx, cy, hx, hy, r), the boxes, and the control's sway.
     */
    function morphGeometry() {
      const { a, c } = boxes();
      const thrown = Math.round(recoil.x * 128) / 128;
      const body = { cx: a.x + a.w / 2, cy: a.y + a.h / 2 + way * MORPH.throw * thrown, hx: a.w / 2, hy: a.h / 2 };
      const tall = Math.abs(c.h - a.h) >= Math.abs(c.w - a.w);
      const lead = open.x;
      const follow = cross.x;
      const hx = Math.max(lerp(body.hx, c.w / 2, tall ? follow : lead), 1);
      const hy = Math.max(lerp(body.hy, c.h / 2, tall ? lead : follow), 1);
      const cx = lerp(body.cx, c.x + c.w / 2, tall ? follow : lead);
      // As it grows it is carried MORPH.drop px off its place, and comes into it on its own spring.
      const cy = lerp(body.cy, c.y + c.h / 2, tall ? lead : follow) - way * MORPH.drop * (clamp01(lead) - Math.min(drop.x, clamp01(lead)));
      // Round all the way while it grows; the surface's own corners as it settles.
      const r = Math.min(lerp(Math.min(hx, hy), c.r, smoothstep(MORPH.cornersFrom, 1, clamp01(calm.x))), hx, hy);
      return { cx, cy, hx, hy, r, a, c, sway: body.cy - (a.y + a.h / 2), label: 1 - smoothstep(0, MORPH.labelOut, clamp01(open.x)) };
    }

    /**
     * Grow: one shape. The control's outline grows into the panel's box, thrown towards the
     * side the panel lies on: along the way the edge that leads and the size run on springs of
     * their own, and the same across it.
     *
     * @return {Object} The glass (cx, cy, hx, hy, r), the boxes, the axis and its direction.
     */
    function growGeometry() {
      const { a, c } = boxes();
      const body = { cx: a.x + a.w / 2, cy: a.y + a.h / 2, hx: a.w / 2, hy: a.h / 2 };
      const ccx = c.x + c.w / 2;
      const ccy = c.y + c.h / 2;
      const apartY = c.y >= a.y + a.h - 0.5 || c.y + c.h <= a.y + 0.5;
      const apartX = c.x >= a.x + a.w - 0.5 || c.x + c.w <= a.x + 0.5;
      const offX = Math.abs(ccx - body.cx) / Math.max(c.w, 1);
      const offY = Math.abs(ccy - body.cy) / Math.max(c.h, 1);
      const alongY = apartY === apartX ? offY >= offX : apartY;
      // One axis: the edge on the panel's side goes by `e` and the size by `s`, so the edge on
      // the control's side is carried along, then comes back.
      const axis = (c0, h0, c1, h1, e, s) => {
        const dh = h1 - h0;
        const w = clamp01(Math.abs(c1 - c0) / Math.max(Math.abs(dh), 1));
        const q = lerp(e, s, w);
        return { half: Math.max(h0 + dh * q, 0.5), mid: c0 + (c1 - c0) * e + w * Math.sign(c1 - c0) * dh * (e - q) };
      };
      const X = axis(body.cx, body.hx, ccx, c.w / 2, alongY ? edgeX.x : edgeA.x, alongY ? sizeX.x : sizeA.x);
      const Y = axis(body.cy, body.hy, ccy, c.h / 2, alongY ? edgeA.x : edgeX.x, alongY ? sizeA.x : sizeX.x);
      const hx = X.half;
      const hy = Y.half;
      // Corners: a pill on the way, the panel's own once it is there.
      const half = Math.min(hx, hy);
      const far = clamp01(open.x);
      const own = lerp(Math.min(body.hx, body.hy), Math.min(c.r, half), far);
      const r = Math.min(half, lerp(own, half, 1 - smoothstep(GROW.roundFrom, GROW.roundUntil, far)));
      const dir = Math.sign(alongY ? ccy - body.cy : ccx - body.cx) || 1;
      const away = smoothstep(GROW.labelFrom, GROW.labelTo, far);
      return { cx: X.mid, cy: Y.mid, hx, hy, r, a, c, alongY, dir, label: 1 - away, blur: GROW.labelBlur * away };
    }

    /**
     * Writes the content's ride on the glass: moved, scaled, cut to the glass and softened.
     *
     * @param {number} x - Horizontal offset in px.
     * @param {number} y - Vertical offset in px.
     * @param {number} kx - Horizontal scale.
     * @param {number} ky - Vertical scale.
     * @param {?string} clip - The clip-path, or null for none.
     * @param {number} soft - The blur in px.
     */
    function ride(x, y, kx, ky, clip, soft) {
      const s = panel.style;
      s.transform = 'translate(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px) scale(' + kx.toFixed(4) + ', ' + ky.toFixed(4) + ')';
      if (clip) s.clipPath = clip;
      else s.removeProperty('clip-path');
      if (soft >= SOFT_MIN) s.filter = 'blur(' + soft.toFixed(2) + 'px)';
      else s.removeProperty('filter');
    }

    /** Clears everything the motion wrote on the panel and the trigger. */
    function unride() {
      ['transform', 'clip-path', 'filter', '--glass-items', '--glass-out'].forEach((p) => panel.style.removeProperty(p));
      ['--glass-label', '--glass-label-blur', '--glass-sway-y'].forEach((p) => trigger.style.removeProperty(p));
    }

    /** Draws the current frame: the glass's shape and what lies on it. */
    function draw() {
      if (stretches) {
        const geo = stretchGeometry();
        if (!goo) goo = createGoo(field, block);
        const { body, blob } = geo;
        const pad = blob.k / 4 + GOO_CELL * 2;
        const x0 = Math.floor(Math.min(body.cx - body.hx, blob.cx - blob.hx) - pad);
        const y0 = Math.floor(Math.min(body.cy - body.hy, blob.cy - blob.hy) - pad);
        const x1 = Math.ceil(Math.max(body.cx + body.hx, blob.cx + blob.hx) + pad);
        const y1 = Math.ceil(Math.max(body.cy + body.hy, blob.cy + blob.hy) + pad);
        paintGoo(goo, (x, y) => gooField(x, y, geo), x0, y0, x1, y1);
        return;
      }
      // Morph and grow: one rounded shape, so a rounded glass element draws it whole.
      const g = morphs ? morphGeometry() : growGeometry();
      if (!goo) {
        goo = { goo: document.createElement('div') };
        goo.goo.className = block + '__goo';
        goo.goo.setAttribute('aria-hidden', 'true');
        field.prepend(goo.goo);
      }
      const s = goo.goo.style;
      s.left = (g.cx - g.hx).toFixed(2) + 'px';
      s.top = (g.cy - g.hy).toFixed(2) + 'px';
      s.width = (2 * g.hx).toFixed(2) + 'px';
      s.height = (2 * g.hy).toFixed(2) + 'px';
      s.borderRadius = g.r.toFixed(2) + 'px';
      trigger.style.setProperty('--glass-label', g.label.toFixed(3));
      const c = g.c;
      if (morphs) {
        trigger.style.setProperty('--glass-sway-y', g.sway.toFixed(2) + 'px');
        // The content is as large as the glass is far along, side by side within MORPH_STRETCH,
        // shrunk a little more while the glass is still round, and cut to it.
        const fx = g.hx / (c.w / 2);
        const fy = g.hy / (c.h / 2);
        const even = Math.sqrt(fx * fy);
        const zx = Math.min(Math.max(even * Math.min(Math.max(fx / even, 1 / MORPH_STRETCH), MORPH_STRETCH), 0.1), 1.5);
        const zy = Math.min(Math.max(even * Math.min(Math.max(fy / even, 1 / MORPH_STRETCH), MORPH_STRETCH), 0.1), 1.5);
        const fit = fitIn(g, 0, 0, (c.w / 2) * zx, (c.h / 2) * zy);
        const kx = zx * fit;
        const ky = zy * fit;
        const ix = c.w / 2 - g.hx / kx;
        const iy = c.h / 2 - g.hy / ky;
        const clip = 'inset(' + iy.toFixed(1) + 'px ' + ix.toFixed(1) + 'px round ' + (g.r / kx).toFixed(1) + 'px / ' + (g.r / ky).toFixed(1) + 'px)';
        ride(g.cx - (c.x + c.w / 2), g.cy - (c.y + c.h / 2), kx, ky, clip, MORPH.contentBlur * (1 - smoothstep(0, 1, clamp01(calm.x))));
      } else {
        trigger.style.setProperty('--glass-label-blur', g.blur.toFixed(2) + 'px');
        // The content lies under the glass a little larger than it is, from the edge by the
        // control, and settles to its size; it is cut to the glass while the glass is smaller.
        const far = clamp01((clamp01(open.x) - GROW.contentZoomFrom) / (1 - GROW.contentZoomFrom));
        const z = state.out > 0 ? 1 + GROW.contentZoom * Math.pow(1 - far, 1.5) : 1;
        const rx = g.alongY ? 0 : (g.dir * (z - 1) * c.w) / 2;
        const ry = g.alongY ? (g.dir * (z - 1) * c.h) / 2 : 0;
        const lx = c.x + c.w / 2;
        const ly = c.y + c.h / 2;
        const inset = [
          c.h / 2 + (g.cy - g.hy - ry - ly) / z,
          c.w / 2 - (g.cx + g.hx - rx - lx) / z,
          c.h / 2 - (g.cy + g.hy - ry - ly) / z,
          c.w / 2 + (g.cx - g.hx - rx - lx) / z,
        ];
        const cut = state.out > 0 && inset.some((v) => v > 0.5);
        const clip = cut ? 'inset(' + inset.map((v) => v.toFixed(1) + 'px').join(' ') + ' round ' + (g.r / z).toFixed(1) + 'px)' : null;
        const soft = state.out > 0 && state.out < 1 ? GROW.contentBlur * (1 - state.out) : 0;
        ride(rx, ry, z, z, clip, soft);
      }
    }

    /**
     * Advances the popup by one frame.
     *
     * @param {number} dt - The elapsed time in seconds.
     * @return {boolean} Whether anything still moves.
     */
    function advance(dt) {
      const goal = state.goal;
      if (grows) {
        // One spring, both ways: turned round half way, it carries on from where it is.
        const pace = goal ? periodic(GROW.open, GROW.openBounce) : periodic(GROW.close, GROW.closeBounce);
        const own = (period, bounce) => (goal ? periodic(period, bounce) : pace);
        aim(open, goal, pace);
        aim(edgeA, goal, own(GROW.reach, GROW.reachBounce));
        aim(sizeA, goal, own(GROW.size, GROW.sizeBounce));
        aim(edgeX, goal, own(GROW.reachAcross, GROW.reachAcrossBounce));
        aim(sizeX, goal, own(GROW.sizeAcross, GROW.sizeAcrossBounce));
        [open].concat(shapeSprings).forEach((s) => stepSpring(s, dt));
        stepItems(dt);
        if (!goal && open.x <= 0.012 && Math.abs(open.v) <= 0.15) {
          [open].concat(shapeSprings).forEach((s) => { s.x = s.v = 0; });
          return false;
        }
        return !(goal && [open].concat(shapeSprings).every(settled));
      }
      if (morphs) {
        // The control becomes the surface; closing, it goes back in on one spring, slowing as it lands.
        const back = { w: MORPH.closeSpeed, z: 1 };
        const heavy = Math.max(MORPH.weight, 0.1);
        if (goal && !state.pushed) {
          state.pushed = true;
          // Reopened on its way back in: it carries on from where it is, with no throw or wait.
          if (open.x > 0.02) state.waited = Math.max(MORPH.openDelay, MORPH.dropDelay);
          else {
            state.waited = 0;
            recoil.v += MORPH.kick / heavy;
          }
        }
        if (!goal) state.pushed = false;
        // The surface waits for the throw, then opens out of the control.
        const held = goal === 1 && state.waited < MORPH.openDelay;
        if (goal) state.waited += dt;
        if (!held) {
          aim(open, goal, goal ? { w: MORPH.openSpeed, z: 1 } : back);
          aim(cross, goal, goal ? { w: MORPH.crossSpeed, z: MORPH.crossDamping } : back);
          aim(calm, goal, goal ? { w: MORPH.calmSpeed, z: 1 } : back);
          [open, cross, calm].forEach((s) => stepSpring(s, dt));
        }
        const falls = goal === 1 && state.waited >= MORPH.dropDelay;
        if (!(goal === 1 && !falls)) {
          aim(drop, falls ? 1 : goal, goal ? { w: MORPH.dropSpeed, z: 1 } : back);
          stepSpring(drop, dt);
        }
        aim(recoil, 0, goal ? { w: MORPH.swingSpeed / Math.sqrt(heavy), z: MORPH.swingDamping } : back);
        stepSpring(recoil, dt);
        if (Math.abs(recoil.x) < 0.006 && Math.abs(recoil.v) < 0.02) recoil.x = recoil.v = 0;
        stepItems(dt);
        if (!goal && Math.max(open.x, cross.x, calm.x) < 0.004) {
          [open, cross, calm, drop, recoil].forEach((s) => { s.x = s.v = 0; });
          return false;
        }
        return !(goal && !held && [open, cross, calm, drop].every(settled) && recoil.x === 0);
      }
      // Stretch.
      if (goal && rewind !== null) {
        // Reopened on the way back: the opening carries on from this very frame.
        const at = rewind;
        rec = rec.filter((f) => f.t <= at);
        recT = at;
        rewind = null;
        open.v = bridge.v = recoil.v = 0;
        state.pushed = open.x > 0.02;
      }
      if (!goal && rewind === null && rec.length > 1 && open.x > 0.004) {
        // Closing is the opening played backwards; skip the settled tail, where nothing
        // visible is left to undo.
        let i = rec.length - 1;
        const rested = (f) => f.open >= 0.995 && f.bridge <= 0.02 && f.reveal >= revealEnd;
        while (i > 0 && rested(rec[i])) i--;
        rewind = rec[Math.min(i + 1, rec.length - 1)].t;
      }
      if (rewind !== null) {
        rewind -= dt * (GOOEY.closeSpeed / GOOEY.openSpeed);
        if (rewind <= 0) {
          rewind = null;
          rec = [];
          open.x = open.v = bridge.x = bridge.v = recoil.x = recoil.v = 0;
          state.pushed = state.snapped = state.wasJoined = false;
          return false;
        }
        let j = rec.length - 2;
        while (j > 0 && rec[j].t > rewind) j--;
        const f0 = rec[j];
        const f1 = rec[j + 1];
        const u = clamp01((rewind - f0.t) / Math.max(f1.t - f0.t, 1e-4));
        open.x = lerp(f0.open, f1.open, u);
        bridge.x = lerp(f0.bridge, f1.bridge, u);
        recoil.x = lerp(f0.rc, f1.rc, u);
        open.v = bridge.v = recoil.v = 0;
        state.snapped = f0.snapped;
        state.wasJoined = state.joined;
        stepItems(dt, lerp(f0.reveal, f1.reveal, u));
        return true;
      }
      const weight = Math.max(GOOEY.weight, 0.1);
      const kick = GOOEY.kick / weight;
      aim(open, goal, goal ? { w: GOOEY.openSpeed, z: GOOEY.openDamping } : { w: GOOEY.closeSpeed, z: 0.7 });
      stepSpring(open, dt);
      const attached = goal ? open.x < GOOEY.detachAt : true;
      aim(bridge, attached ? 1 : 0, attached || !goal ? GOO_ATTACH : state.snapped ? GOO_LET_GO : { w: GOOEY.snapSpeed, z: 1 });
      stepSpring(bridge, dt);
      // Jolts: the panel pushing out, the neck snapping, the panel bumping back in.
      if (goal && !state.pushed && open.x > 0.02) {
        state.pushed = true;
        recoil.v += kick * 0.5;
      }
      if (!goal) state.pushed = state.snapped = false;
      if (state.wasJoined && !state.joined && goal && !state.snapped) {
        state.snapped = true;
        recoil.v += kick;
      }
      if (!state.wasJoined && state.joined && !goal) recoil.v += kick * 0.5;
      state.wasJoined = state.joined;
      aim(recoil, 0, { w: GOOEY.recoilSpeed / Math.sqrt(weight), z: Math.min(GOOEY.recoilDamping, 0.999) });
      stepSpring(recoil, dt);
      const items = stepItems(dt);
      if (goal) {
        recT += dt;
        if (rec.length < 1500) rec.push({ t: recT, open: open.x, bridge: bridge.x, rc: recoil.x, reveal: state.reveal, snapped: state.snapped });
        // At rest once the panel is open, the neck gone, the list in, and the jolt moving the
        // glass by under a third of a pixel; its long tail is not worth drawing.
        return !(Math.abs(open.x - 1) < 0.005 && Math.abs(open.v) < 0.02 && bridge.x < 0.01 && Math.abs(recoil.x) < 0.1 && !items);
      }
      return open.x >= 0.004;
    }

    /** Runs the popup on animation frames until it rests open or has closed. */
    function run() {
      if (frame) return;
      let last = performance.now();
      const tick = (now) => {
        const dt = Math.min((now - last) / 1000, 1 / 30);
        last = now;
        if (advance(dt)) {
          draw();
          frame = global.requestAnimationFrame(tick);
          return;
        }
        frame = 0;
        if (state.goal) {
          // Open and still: the trigger and the panel take their own glass back.
          recoil.x = recoil.v = 0;
          root.classList.remove('is-melting');
          unride();
          writeItems();
        } else {
          finish(true);
        }
      };
      frame = global.requestAnimationFrame(tick);
    }

    /**
     * Leaves the closed state behind once the panel is back inside the trigger.
     *
     * @param {boolean} moved - Closed by the motion: a morphing label comes back letter by letter.
     */
    function finish(moved) {
      root.classList.remove('is-open', 'is-melting', 'is-leaving');
      state.reveal = 0;
      state.out = 0;
      panelBox = null;
      unride();
      if (morphs && moved && letters) {
        root.classList.add('is-spelling');
        global.clearTimeout(spellTimer);
        spellTimer = global.setTimeout(() => root.classList.remove('is-spelling'), (LETTER.duration + letters * LETTER.gap) * 1000 + 50);
      }
    }

    /**
     * Puts the popup where a motion would end, at once: what a key does, as in GlassPopup.
     *
     * @param {number} goal - 1 for open, 0 for closed.
     */
    function snap(goal) {
      if (frame) global.cancelAnimationFrame(frame);
      frame = 0;
      [open, cross, calm, drop].forEach((s) => { s.x = goal; s.v = 0; });
      shapeSprings.forEach((s) => { s.x = goal; s.v = 0; });
      bridge.x = bridge.v = recoil.x = recoil.v = 0;
      rec = [];
      rewind = null;
      state.pushed = state.snapped = state.wasJoined = false;
      if (goal) {
        state.reveal = 99;
        state.out = 1;
        root.classList.add('is-open');
        root.classList.remove('is-melting');
        unride();
        writeItems();
      } else {
        finish(false);
      }
    }

    /**
     * Opens the popup.
     *
     * @param {boolean} [byKey] - Opened from the keyboard: no motion, as in GlassPopup.
     */
    function show(byKey) {
      if (isOpen() && state.goal) return;
      state.goal = 1;
      global.clearTimeout(spellTimer);
      root.classList.remove('is-spelling', 'is-leaving');
      if (melting() && !byKey) {
        if (!isOpen()) {
          // From closed: the panel starts hidden inside the trigger.
          rec = [];
          recT = 0;
          state.reveal = 0;
          state.out = stretches ? 1 : 0;
          writeItems();
        }
        root.classList.add('is-open', 'is-melting');
        panelBox = null;
        draw();
        run();
      } else {
        snap(1);
      }
    }

    /**
     * Closes the popup.
     *
     * @param {boolean} [byKey] - Closed from the keyboard: no motion, as in GlassPopup.
     */
    function hide(byKey) {
      if (!isOpen()) return;
      state.goal = 0;
      const out = stretches ? open.x > 0.004 : Math.max(open.x, cross.x, calm.x, edgeA.x) > 0.004;
      if (melting() && !byKey && out) {
        // On its way back in, the panel lets presses through to the trigger, which reopens it.
        root.classList.add('is-melting', 'is-leaving');
        draw();
        run();
      } else {
        snap(0);
      }
    }

    return { show, hide, isOpen, goal: () => state.goal };
  }

  /**
   * Places a panel on the side of its trigger with room for it, with the block's --up modifier.
   * The room is what can show the panel: the viewport, narrowed by every ancestor that clips
   * (a card or a scroller with overflow), since the panel is cut at their edges too.
   *
   * @param {HTMLElement} root - The component.
   * @param {HTMLElement} field - The box the trigger and the panel lie in.
   * @param {HTMLElement} panel - The panel.
   * @param {string} block - The component's BEM block.
   */
  function placePanel(root, field, panel, block) {
    let top = 0;
    let bottom = global.innerHeight;
    for (let a = root.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).overflowY === 'visible') continue;
      const box = a.getBoundingClientRect();
      top = Math.max(top, box.top);
      bottom = Math.min(bottom, box.bottom);
    }
    const r = field.getBoundingClientRect();
    const below = bottom - r.bottom;
    root.classList.toggle(block + '--up', below < panel.offsetHeight + 24 && r.top - top > below);
  }

  /**
   * Closes a popup when a press lands outside it or focus leaves it.
   *
   * @param {HTMLElement} root - The component.
   * @param {Object} popup - The popup from createPopup().
   * @param {function(): void} close - Closes it.
   */
  function dismissOutside(root, popup, close) {
    document.addEventListener('pointerdown', (e) => {
      if (popup.isOpen() && popup.goal() && !root.contains(e.target)) close();
    });
    root.addEventListener('focusout', (e) => {
      if (popup.isOpen() && popup.goal() && e.relatedTarget && !root.contains(e.relatedTarget)) close();
    });
  }

  /**
   * Builds typeahead over a list of items: letters typed within half a second build one search.
   *
   * @return {function(string, HTMLElement[]): ?HTMLElement} Takes a key and the items, returns the match.
   */
  function typeahead() {
    let typed = '';
    let at = 0;
    return (key, pool) => {
      const now = performance.now();
      typed = (now - at < 500 ? typed : '') + key.toLowerCase();
      at = now;
      return pool.find((o) => o.textContent.trim().toLowerCase().startsWith(typed)) || null;
    };
  }

  Object.assign(C, { GOO_CELL, roundRect, melt, traceOutline, createGoo, paintGoo, spellOut, createPopup, placePanel, dismissOutside, typeahead });
})(typeof window !== 'undefined' ? window : this);

/**
 * Select: a listbox whose list stretches out of its button.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { createPopup, placePanel, dismissOutside, typeahead } = C;

  /* ── Select ── */

  /**
   * Turns a .glass-select into a listbox whose list stretches out of its button as one body
   * of liquid glass and closes by the same motion played backwards.
   *
   * @param {HTMLElement} el - The .glass-select.
   */
  function initSelect(el) {
    if (el.__glassPopup) return;
    const field = el.querySelector('.glass-select__field');
    const trigger = el.querySelector('.glass-select__trigger');
    const list = el.querySelector('.glass-select__list');
    if (!field || !trigger || !list) return;
    const valueEl = el.querySelector('.glass-select__value');
    const input = el.querySelector('input[type="hidden"]');
    const options = [...list.querySelectorAll('[role="option"]')];
    options.forEach((o) => { o.tabIndex = -1; });
    const enabled = () => options.filter((o) => o.getAttribute('aria-disabled') !== 'true');
    const popup = createPopup({ root: el, field, trigger, panel: list, block: 'glass-select', opening: 'stretch', queue: options });
    el.__glassPopup = popup;
    const isOpen = () => popup.isOpen() && popup.goal();

    /**
     * Moves the active option, and focus, to an option.
     *
     * @param {?HTMLElement} option - The option to activate.
     */
    function activate(option) {
      if (!option) return;
      options.forEach((o) => o.classList.toggle('is-active', o === option));
      option.focus({ preventScroll: true });
      option.scrollIntoView({ block: 'nearest' });
    }

    /**
     * Opens the list towards the side with room for it.
     *
     * @param {boolean} [focusSelected] - Whether to move focus into the list.
     * @param {boolean} [byKey] - Opened from the keyboard: no motion.
     */
    function openList(focusSelected, byKey) {
      if (!isOpen()) {
        placePanel(el, field, list, 'glass-select');
        trigger.setAttribute('aria-expanded', 'true');
        popup.show(byKey);
      }
      if (focusSelected) {
        const chosen = options.find((o) => o.getAttribute('aria-selected') === 'true' && o.getAttribute('aria-disabled') !== 'true');
        activate(options.find((o) => o.classList.contains('is-active')) || chosen || enabled()[0]);
      }
    }

    /**
     * Closes the list.
     *
     * @param {boolean} [refocus] - Whether to give focus back to the trigger.
     * @param {boolean} [byKey] - Closed from the keyboard: no motion.
     */
    function closeList(refocus, byKey) {
      if (!popup.isOpen()) return;
      trigger.setAttribute('aria-expanded', 'false');
      options.forEach((o) => o.classList.remove('is-active'));
      if (refocus) trigger.focus();
      popup.hide(byKey);
    }

    /**
     * Chooses an option: marks it selected, shows its text, fills the hidden input, closes.
     *
     * @param {HTMLElement} option - The option to choose.
     * @param {boolean} [byKey] - Chosen from the keyboard.
     */
    function choose(option, byKey) {
      if (!option || option.getAttribute('aria-disabled') === 'true') return;
      options.forEach((o) => o.setAttribute('aria-selected', String(o === option)));
      if (valueEl) {
        valueEl.textContent = option.textContent.trim();
        valueEl.removeAttribute('data-placeholder');
      }
      const value = option.dataset.value != null ? option.dataset.value : option.textContent.trim();
      if (input) input.value = value;
      closeList(true, byKey);
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { value, item: option } }));
    }

    const initial = options.find((o) => o.getAttribute('aria-selected') === 'true');
    if (initial && valueEl) {
      valueEl.textContent = initial.textContent.trim();
      valueEl.removeAttribute('data-placeholder');
    }

    trigger.addEventListener('click', (e) => {
      // A click with no pointer behind it (detail 0) came from Enter or Space.
      const byKey = e.detail === 0;
      if (isOpen()) closeList(false, byKey);
      else openList(byKey, byKey);
    });
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openList(true, true);
      } else if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        closeList(false, true);
      }
    });
    list.addEventListener('click', (e) => {
      const option = e.target.closest && e.target.closest('[role="option"]');
      if (option && options.includes(option)) choose(option);
    });
    list.addEventListener('pointermove', (e) => {
      const option = e.target.closest && e.target.closest('[role="option"]');
      if (option && option.getAttribute('aria-disabled') !== 'true' && !option.classList.contains('is-active')) activate(option);
    });
    const find = typeahead();
    list.addEventListener('keydown', (e) => {
      const pool = enabled();
      const index = pool.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') activate(pool[Math.min(index + 1, pool.length - 1)]);
      else if (e.key === 'ArrowUp') activate(pool[Math.max(index - 1, 0)]);
      else if (e.key === 'Home') activate(pool[0]);
      else if (e.key === 'End') activate(pool[pool.length - 1]);
      else if (e.key === 'Enter' || e.key === ' ') choose(document.activeElement, true);
      else if (e.key === 'Escape') closeList(true, true);
      else if (e.key === 'Tab') {
        closeList(false);
        return;
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) activate(find(e.key, pool));
      else return;
      e.preventDefault();
    });
    dismissOutside(el, popup, () => closeList(false));
  }

  C.register('.glass-select', initSelect);
})(typeof window !== 'undefined' ? window : this);

/**
 * Menus: the menu its button grows into, and the one that stretches out of it.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { createPopup, placePanel, dismissOutside, typeahead } = C;

  /* ── Menus ── */

  /** The rows of a menu. */
  const MENU_ITEMS = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

  /**
   * Turns a .glass-menu into a menu button: keyboard, typeahead, checkbox and radio rows, and
   * 'glass:select' when a row is chosen. The button's glass grows into the menu, or, with
   * .glass-menu--stretch, the list stretches out of the button on a neck.
   *
   * @param {HTMLElement} el - The .glass-menu.
   */
  function initMenu(el) {
    if (el.__glassPopup) return;
    const block = 'glass-menu';
    const opening = el.classList.contains('glass-menu--stretch') ? 'stretch' : 'grow';
    const trigger = el.querySelector('.' + block + '__trigger');
    const list = el.querySelector('.' + block + '__list');
    if (!trigger || !list) return;
    const rows = [...list.querySelectorAll(MENU_ITEMS)];
    rows.forEach((r) => { r.tabIndex = -1; });
    if (!list.hasAttribute('tabindex')) list.tabIndex = -1;
    const enabled = () => rows.filter((r) => r.getAttribute('aria-disabled') !== 'true');
    const popup = createPopup({ root: el, field: el, trigger, panel: list, block, opening, queue: [...list.children] });
    el.__glassPopup = popup;
    const isOpen = () => popup.isOpen() && popup.goal();

    /**
     * Moves the highlight, and focus, to a row.
     *
     * @param {?HTMLElement} row - The row.
     */
    function activate(row) {
      if (!row) return;
      rows.forEach((r) => r.classList.toggle('is-active', r === row));
      row.focus({ preventScroll: true });
    }

    /**
     * Opens the menu.
     *
     * @param {boolean} [byKey] - From the keyboard: no motion, and focus on a row.
     * @param {boolean} [last] - Focus the last row instead of the first.
     */
    function openMenu(byKey, last) {
      if (!isOpen()) {
        placePanel(el, el, list, block);
        trigger.setAttribute('aria-expanded', 'true');
        popup.show(byKey);
      }
      const pool = enabled();
      if (byKey) activate(last ? pool[pool.length - 1] : pool[0]);
      else list.focus({ preventScroll: true });
    }

    /**
     * Closes the menu.
     *
     * @param {boolean} [refocus] - Whether to give focus back to the trigger.
     * @param {boolean} [byKey] - From the keyboard: no motion.
     */
    function closeMenu(refocus, byKey) {
      if (!popup.isOpen()) return;
      trigger.setAttribute('aria-expanded', 'false');
      rows.forEach((r) => r.classList.remove('is-active'));
      if (refocus) trigger.focus();
      popup.hide(byKey);
    }

    /**
     * Chooses a row: a checkbox toggles and stays open, a radio takes its group's choice, an
     * action closes the menu. Fires 'glass:select' ({ value, item, checked }).
     *
     * @param {HTMLElement} row - The row.
     * @param {boolean} [byKey] - Chosen from the keyboard.
     */
    function choose(row, byKey) {
      if (!row || row.getAttribute('aria-disabled') === 'true') return;
      const role = row.getAttribute('role');
      let checked;
      if (role === 'menuitemcheckbox') {
        checked = row.getAttribute('aria-checked') !== 'true';
        row.setAttribute('aria-checked', String(checked));
      } else if (role === 'menuitemradio') {
        const group = row.closest('[role="group"]') || list;
        group.querySelectorAll('[role="menuitemradio"]').forEach((r) => r.setAttribute('aria-checked', String(r === row)));
        checked = true;
      }
      const value = row.dataset.value != null ? row.dataset.value : row.textContent.trim();
      el.dispatchEvent(new CustomEvent('glass:select', { bubbles: true, detail: { value, item: row, checked } }));
      if (role !== 'menuitemcheckbox') closeMenu(true, byKey);
    }

    trigger.addEventListener('click', (e) => {
      const byKey = e.detail === 0;
      if (isOpen()) closeMenu(false, byKey);
      else openMenu(byKey);
    });
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu(true, e.key === 'ArrowUp');
      } else if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        closeMenu(false, true);
      }
    });
    list.addEventListener('click', (e) => {
      const row = e.target.closest && e.target.closest(MENU_ITEMS);
      if (row && rows.includes(row)) choose(row, e.detail === 0);
    });
    list.addEventListener('pointermove', (e) => {
      const row = e.target.closest && e.target.closest(MENU_ITEMS);
      if (row && row.getAttribute('aria-disabled') !== 'true' && !row.classList.contains('is-active')) activate(row);
    });
    const find = typeahead();
    list.addEventListener('keydown', (e) => {
      const pool = enabled();
      const index = pool.indexOf(document.activeElement);
      // Arrows wrap round, as in a native menu.
      if (e.key === 'ArrowDown') activate(pool[(index + 1) % pool.length]);
      else if (e.key === 'ArrowUp') activate(pool[(index - 1 + pool.length) % pool.length]);
      else if (e.key === 'Home') activate(pool[0]);
      else if (e.key === 'End') activate(pool[pool.length - 1]);
      else if (e.key === 'Enter' || e.key === ' ') choose(document.activeElement, true);
      else if (e.key === 'Escape') closeMenu(true, true);
      else if (e.key === 'Tab') {
        closeMenu(false);
        return;
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) activate(find(e.key, pool));
      else return;
      e.preventDefault();
    });
    dismissOutside(el, popup, () => closeMenu(false));
  }

  C.register('.glass-menu', initMenu);
})(typeof window !== 'undefined' ? window : this);

/**
 * Popover: a button that unfolds into its panel.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { createPopup, dismissOutside } = C;

  /* ── Popover ── */

  /** What can take focus inside a popover. */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  /**
   * Turns a .glass-popover into a button that unfolds into its panel: thrown by its own
   * weight, the panel grows out of it into place, the label goes, and comes back letter by
   * letter when the panel slides back in. [data-glass-close] inside closes it.
   *
   * @param {HTMLElement} el - The .glass-popover.
   */
  function initPopover(el) {
    if (el.__glassPopup) return;
    const trigger = el.querySelector('.glass-popover__trigger');
    const panel = el.querySelector('.glass-popover__panel');
    if (!trigger || !panel) return;
    const label = trigger.querySelector('.glass-popover__label');
    const popup = createPopup({
      root: el,
      field: el,
      trigger,
      panel,
      block: 'glass-popover',
      opening: 'morph',
      from: el.dataset.from === 'top' ? 'top' : 'bottom',
      label,
    });
    el.__glassPopup = popup;
    const isOpen = () => popup.isOpen() && popup.goal();

    /**
     * Opens the panel.
     *
     * @param {boolean} [byKey] - From the keyboard: no motion, and focus moves inside.
     */
    function openPanel(byKey) {
      if (isOpen()) return;
      trigger.setAttribute('aria-expanded', 'true');
      popup.show(byKey);
      const first = panel.querySelector(FOCUSABLE);
      if (byKey && first) first.focus({ preventScroll: true });
      else panel.focus({ preventScroll: true });
    }

    /**
     * Closes the panel.
     *
     * @param {boolean} [refocus] - Whether to give focus back to the trigger.
     * @param {boolean} [byKey] - From the keyboard: no motion.
     */
    function closePanel(refocus, byKey) {
      if (!popup.isOpen()) return;
      trigger.setAttribute('aria-expanded', 'false');
      if (refocus) trigger.focus({ preventScroll: true });
      popup.hide(byKey);
    }

    if (!panel.hasAttribute('tabindex')) panel.tabIndex = -1;
    trigger.addEventListener('click', (e) => {
      if (isOpen()) closePanel(false, e.detail === 0);
      else openPanel(e.detail === 0);
    });
    panel.addEventListener('click', (e) => {
      const close = e.target.closest && e.target.closest('[data-glass-close]');
      if (close && panel.contains(close)) closePanel(true, e.detail === 0);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        closePanel(true, true);
      }
    });
    dismissOutside(el, popup, () => closePanel(false));
  }

  C.register('.glass-popover', initPopover);
})(typeof window !== 'undefined' ? window : this);

/**
 * Date picker: builds the month grid inside a .glass-date popover, and runs its keys.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, popover.js, or use liquid-glass.js,
 * which holds every module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { SVG_NS, spellOut } = C;

  /* ── Date picker ── */

  /** One day, in milliseconds. Days are kept at midnight UTC, where every day is this long. */
  const DAY = 86400000;
  /** Rows of the grid: always six, so the panel keeps its height from month to month. */
  const DATE_WEEKS = 6;

  /**
   * Reads a YYYY-MM-DD date.
   *
   * @param {?string} text - The date.
   * @return {?Date} Midnight UTC of that day, or null when it is not a real date.
   */
  function parseDay(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '');
    if (!m) return null;
    const day = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    return day.toISOString().slice(0, 10) === text ? day : null;
  }

  /**
   * Writes a day as YYYY-MM-DD.
   *
   * @param {Date} day - Midnight UTC of the day.
   * @return {string} The date.
   */
  function isoDay(day) {
    return day.toISOString().slice(0, 10);
  }

  /**
   * Returns the day a number of months away, kept inside the shorter months (31 January plus
   * one is the last of February).
   *
   * @param {Date} day - The day to start from.
   * @param {number} months - How many months to move, negative for back.
   * @return {Date} The day.
   */
  function addMonths(day, months) {
    const y = day.getUTCFullYear();
    const m = day.getUTCMonth() + months;
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day.getUTCDate(), last)));
  }

  /**
   * Returns the first day of the week in a language.
   *
   * @param {string} [lang] - The language tag; the browser's own by default.
   * @return {number} 1 for Monday to 7 for Sunday.
   */
  function weekStart(lang) {
    try {
      const locale = new Intl.Locale(lang || navigator.language);
      const info = locale.getWeekInfo ? locale.getWeekInfo() : locale.weekInfo;
      return (info && info.firstDay) || 1;
    } catch (err) {
      return 1;
    }
  }

  /**
   * Turns a .glass-popover.glass-date into a date picker: fills its panel with a month grid
   * (the ARIA grid pattern, one day in the tab order), writes the chosen date on the button and
   * in data-value, and fires a bubbling 'glass:change' ({ value }). Opening and closing are the
   * popover's own; a day closes it through data-glass-close.
   *
   * @param {HTMLElement} el - The .glass-date.
   */
  function initDate(el) {
    if (el.__glassDate) return;
    const trigger = el.querySelector('.glass-popover__trigger');
    const panel = el.querySelector('.glass-popover__panel');
    const label = el.querySelector('.glass-popover__label');
    if (!trigger || !panel || !label) return;
    el.__glassDate = true;

    const tagged = el.closest('[lang]');
    const lang = (tagged && tagged.lang) || undefined;
    const format = (options) => new Intl.DateTimeFormat(lang, Object.assign({ timeZone: 'UTC' }, options));
    const monthName = format({ month: 'long', year: 'numeric' });
    const dayName = format({ dateStyle: 'full' });
    const shortName = format({ dateStyle: 'medium' });
    const digits = format({ day: 'numeric' });
    const placeholder = label.textContent.trim();
    const first = Number(el.dataset.weekStart) || weekStart(lang);

    let value = null;
    /** The day in the tab order; its month is the one shown. */
    let cursor = null;

    const bar = document.createElement('div');
    bar.className = 'glass-date__bar';
    const title = document.createElement('div');
    title.className = 'glass-date__month';
    title.setAttribute('aria-live', 'polite');
    const grid = document.createElement('table');
    grid.className = 'glass-date__grid';
    grid.setAttribute('role', 'grid');

    /**
     * Builds one of the two month buttons.
     *
     * @param {string} name - Its accessible name.
     * @param {string} path - Its icon.
     * @param {number} step - The months it moves.
     * @return {HTMLButtonElement} The button.
     */
    const nav = (name, path, step) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'glass-date__nav';
      button.setAttribute('aria-label', name);
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.append(document.createElementNS(SVG_NS, 'path'));
      svg.firstChild.setAttribute('d', path);
      button.append(svg);
      button.addEventListener('click', () => show(addMonths(cursor, step)));
      return button;
    };
    const prev = nav(el.dataset.prev || 'Previous month', 'm15 5-7 7 7 7', -1);
    const next = nav(el.dataset.next || 'Next month', 'm9 5 7 7-7 7', 1);
    bar.append(title, prev, next);

    // 1 January 2024 was a Monday: seven days from there name the columns.
    const head = document.createElement('thead');
    const names = document.createElement('tr');
    for (let i = 0; i < 7; i += 1) {
      const day = new Date(Date.UTC(2024, 0, first + i));
      const th = document.createElement('th');
      th.scope = 'col';
      const abbr = document.createElement('abbr');
      abbr.title = format({ weekday: 'long' }).format(day);
      abbr.textContent = format({ weekday: 'narrow' }).format(day);
      th.setAttribute('aria-label', abbr.title);
      th.append(abbr);
      names.append(th);
    }
    head.append(names);
    grid.append(head);
    panel.append(bar, grid);

    const min = () => parseDay(el.dataset.min);
    const max = () => parseDay(el.dataset.max);
    /**
     * Keeps a day inside data-min and data-max.
     *
     * @param {Date} day - The day.
     * @return {Date} The same day, or the nearest one allowed.
     */
    const clamp = (day) => {
      const [lo, hi] = [min(), max()];
      if (lo && day < lo) return lo;
      return hi && day > hi ? hi : day;
    };
    /**
     * Returns the visitor's own today.
     *
     * @return {Date} Midnight UTC of the local calendar day.
     */
    const today = () => {
      const now = new Date();
      return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    };

    /**
     * Shows the month of a day and puts that day in the tab order. A new month slides in from
     * the side it lies on.
     *
     * @param {Date} day - The day.
     * @param {boolean} [focus] - Whether to move focus to it.
     */
    function show(day, focus) {
      const was = cursor;
      cursor = clamp(day);
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth();
      if (was && was.getUTCFullYear() === y && was.getUTCMonth() === m) {
        grid.querySelectorAll('.glass-date__day').forEach((cell) => { cell.tabIndex = cell.dataset.date === isoDay(cursor) ? 0 : -1; });
        if (focus) focusDay();
        return;
      }
      const start = new Date(Date.UTC(y, m, 1));
      const back = (((start.getUTCDay() || 7) - first) + 7) % 7;
      const [lo, hi, now] = [min(), max(), isoDay(today())];
      const body = document.createElement('tbody');
      body.className = 'glass-date__days';
      const months = was ? (y - was.getUTCFullYear()) * 12 + m - was.getUTCMonth() : 0;
      if (months) body.classList.add(months > 0 ? 'is-next' : 'is-prev');
      for (let w = 0; w < DATE_WEEKS; w += 1) {
        const row = document.createElement('tr');
        for (let d = 0; d < 7; d += 1) {
          const at = new Date(start.getTime() + (w * 7 + d - back) * DAY);
          const iso = isoDay(at);
          const cell = document.createElement('td');
          cell.className = 'glass-date__day';
          cell.setAttribute('role', 'gridcell');
          cell.dataset.date = iso;
          cell.textContent = digits.format(at);
          cell.setAttribute('aria-label', dayName.format(at));
          cell.setAttribute('aria-selected', String(iso === value));
          cell.tabIndex = at.getTime() === cursor.getTime() ? 0 : -1;
          if (at.getUTCMonth() !== m) cell.classList.add('glass-date__day--out');
          if (iso === now) cell.setAttribute('aria-current', 'date');
          if ((lo && at < lo) || (hi && at > hi)) cell.setAttribute('aria-disabled', 'true');
          else cell.dataset.glassClose = '';
          row.append(cell);
        }
        body.append(row);
      }
      const old = grid.tBodies[0];
      // The focused day is about to go: focus waits on the panel, or the popover sees it leave.
      if (old && old.contains(document.activeElement)) panel.focus({ preventScroll: true });
      if (old) old.replaceWith(body);
      else grid.append(body);
      title.textContent = monthName.format(start);
      grid.setAttribute('aria-label', title.textContent);
      prev.disabled = !!lo && new Date(start.getTime() - DAY) < lo;
      next.disabled = !!hi && new Date(Date.UTC(y, m + 1, 1)) > hi;
      if (focus) focusDay();
    }

    /** Moves focus to the day in the tab order. */
    function focusDay() {
      const cell = grid.querySelector('[tabindex="0"]');
      if (cell) cell.focus({ preventScroll: true });
    }

    /** Takes data-value as the chosen date: the button says it, and so does the hidden input. */
    function sync() {
      const day = parseDay(el.dataset.value);
      value = day ? isoDay(day) : null;
      const text = day ? shortName.format(day) : placeholder;
      // The popover splits its label into letters; a new label is split again.
      delete label.dataset.glassSpelled;
      label.textContent = text;
      trigger.setAttribute('aria-label', el.dataset.label ? el.dataset.label + ', ' + text : text);
      spellOut(label, trigger, 'glass-popover');
      if (input) input.value = value || '';
      grid.querySelectorAll('.glass-date__day').forEach((cell) => cell.setAttribute('aria-selected', String(cell.dataset.date === value)));
    }

    let input = null;
    if (el.dataset.name) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = el.dataset.name;
      el.append(input);
    }

    // On the way in, before the popover measures its panel: back to the chosen month, or today.
    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') return;
      cursor = null;
      show(parseDay(value) || today());
    }, true);
    // After the popover has opened and taken focus to the panel: on to the day.
    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') focusDay();
    });

    grid.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-glass-close]');
      if (!cell) return;
      cell.classList.add('is-picked');
      if (cell.dataset.date === value) return;
      el.dataset.value = cell.dataset.date;
      sync();
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { value } }));
    });

    grid.addEventListener('keydown', (e) => {
      const cell = e.target.closest('.glass-date__day');
      if (!cell || e.altKey || e.ctrlKey || e.metaKey) return;
      const rtl = global.getComputedStyle(grid).direction === 'rtl' ? -1 : 1;
      const by = (days) => new Date(cursor.getTime() + days * DAY);
      const column = ((cursor.getUTCDay() || 7) - first + 7) % 7;
      const moves = {
        ArrowRight: () => by(rtl),
        ArrowLeft: () => by(-rtl),
        ArrowDown: () => by(7),
        ArrowUp: () => by(-7),
        Home: () => by(-column),
        End: () => by(6 - column),
        PageDown: () => addMonths(cursor, e.shiftKey ? 12 : 1),
        PageUp: () => addMonths(cursor, e.shiftKey ? -12 : -1),
      };
      if (moves[e.key]) {
        e.preventDefault();
        show(moves[e.key](), true);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cell.click();
      }
    });

    new MutationObserver(() => {
      if ((parseDay(el.dataset.value) ? el.dataset.value : null) !== value) sync();
    }).observe(el, { attributes: true, attributeFilter: ['data-value'] });
    show(parseDay(el.dataset.value) || today());
    sync();
  }

  C.register('.glass-date', initDate);
})(typeof window !== 'undefined' ? window : this);

/**
 * Sweep: a page that turns behind a wave of colour.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { html, liquidMotion, clamp01, lerp, smoothstep } = C;

  /* ── Sweep: a page that turns behind a wave of colour ──
   *
   * A port of Liquid Glass UI's glass-sweep (MIT, Copyright (c) 2026 Bilal Abdullah Gürşen) and
   * of the wave it draws, the timeline of Distortion Waves 0.1.0 (libraries.dev/waves), whose
   * notice follows. The timeline (WAVE_*, waveStyle, waveFront, rimLumps, makeParticles,
   * particleAt, oklab) is his, ported line for line. The original draws the wave with a WebGL2
   * shader that also bends and blurs a picture of the page along the front; here the same
   * colour, edges, edge line and particles are drawn per pixel into a 2D canvas, and the bend and
   * the blur are left to a soft cut of the old page (COVER_ZONE either side of the front).
   *
   * MIT License. Copyright (c) 2026 Jakub Antalik.
   * Permission is hereby granted, free of charge, to any person obtaining a copy of this software
   * and associated documentation files (the "Software"), to deal in the Software without
   * restriction, including without limitation the rights to use, copy, modify, merge, publish,
   * distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
   * Software is furnished to do so, subject to the following conditions: The above copyright
   * notice and this permission notice shall be included in all copies or substantial portions of
   * the Software.
   * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
   * BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
   * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
   * DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
   * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
   */

  /** Sweep's defaults: where the wave leaves from, and the palette used without colours of your own. */
  const SWEEP = {
    from: 'top',
    palette: {
      a: [0.3868, 0.4775, 0.9051],
      b: [0.3987, 0.2431, 0.0931],
      c: [0.5, 0.5, 0.5],
      d: [0.4333, 0.0268, 0.7671],
    },
  };
  const SWEEP_FROM = ['top', 'bottom', 'left', 'right', 'center'];
  /** The screen the wave was tuned on: a point is as many CSS px as this screen is larger. */
  const SWEEP_PHONE = 393 * 852;
  /** How long the new page may take to be there inside the transition (ms). */
  const SWEEP_FREEZE = 200;
  /** What ends the transition at once: the page under it is wanted. */
  const SWEEP_INPUT = ['pointerdown', 'wheel', 'keydown'];
  /** Buffer pixels the colour is worked out at, at most, per frame. */
  const SWEEP_PIXELS = 110000;

  const COVER_ZONE = 60;
  const WAVE_ARC_SQUASH = 1.4;
  const WAVE_RELEASE = 0.22;
  const WAVE_GATHERED_GLOW = 0.5;
  const WAVE_OVERSHOOT = 100;
  const WAVE_MAX_TILT = 0.45;
  const WAVE_SETTLE_START = 0.2;
  const WAVE_SETTLE_END = 0.55;
  const WAVE_LUMPS = 7;
  const WAVE_FAN = 0.22;
  const WAVE_BOW = 0.3;
  /** The light surface's look (LIGHT in the original): fainter colour, a shorter trail. */
  const WAVE_LIGHT = { colour: 0.6, blur: 0.35, trail: 0.5 };

  /**
   * Returns the tuned wave style for a type (defaultStyle in the original).
   *
   * @param {string} type - 'vertical', 'horizontal' or 'center'.
   * @return {Object} The style: timing, gravity, swell, colour, edges and particles.
   */
  function waveStyle(type) {
    const base = {
      type, anticipation: 0.5, travel: 2.28, launchGap: 0, linger: -0.35, rimFade: 3.03,
      returnSpeed: 1.45, pull: 24, inhale: 56, gatherGlow: 0.33, gatherDots: 1, amplitude: 34,
      lensWidth: 150, aberration: 0.78, swell: 22, blur: 18, blurAhead: 90, blurBehind: 240,
      lead: 130, tail: 300, strength: 0.92, rimWidth: 14, rimUnevenness: 1, rimStrength: 0.82,
      rimSoftness: 343, cornerRadius: 62, rimPulse: 0.6, hairlineWidth: 1.5, hairlineOpacity: 0.9,
      hairlineWhite: 0.95, hairlineLinger: 0.47, hairlineFade: 3, orientation: 0.5,
      particleCount: 64, particleSize: 1.8, particleReach: 150, particleFlight: 30, particleGap: 24,
      particleLife: 2.19, particleSpread: 1, palette: null,
    };
    if (type !== 'center') return base;
    return Object.assign(base, {
      anticipation: 0.25, travel: 3.43, rimFade: 2.51, hairlineLinger: 0.96, strength: 0.6,
      rimStrength: 0.6, aberration: 0, gatherGlow: 0, gatherDots: 0, particleCount: 89,
      particleLife: 3.93, particleSpread: 0.64, cornerRadius: 48, pull: 14.4, inhale: 33.6,
      amplitude: 20.4, lensWidth: 90, swell: 13.2, blur: 10.8, blurAhead: 54, blurBehind: 144,
      lead: 78, tail: 180, rimSoftness: 205.8, particleReach: 90, particleFlight: 18, particleGap: 11,
    });
  }

  /**
   * Returns how long the whole wave lasts, by when the edges have cleared and the last dot faded.
   *
   * @param {Object} s - The wave style.
   * @return {number} Seconds.
   */
  function waveDuration(s) {
    return s.anticipation + Math.max(s.travel * 0.6, s.linger + s.rimFade, s.linger + s.hairlineLinger + s.hairlineFade, s.particleLife);
  }

  /**
   * Returns a CSS cubic-bezier() as a function, solved by halving as the original does.
   *
   * @param {number} x1 - First control point x.
   * @param {number} y1 - First control point y.
   * @param {number} x2 - Second control point x.
   * @param {number} y2 - Second control point y.
   * @return {function(number): number} The easing.
   */
  function bezierEase(x1, y1, x2, y2) {
    const b = (s, a, c) => {
      const r = 1 - s;
      return 3 * r * r * s * a + 3 * r * s * s * c + s * s * s;
    };
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i++) {
        const s = (lo + hi) / 2;
        if (b(s, x1, x2) < x) lo = s;
        else hi = s;
      }
      return b((lo + hi) / 2, y1, y2);
    };
  }

  const WAVE_EASING = bezierEase(0.22, 1, 0.36, 1);
  const WAVE_RIM_EASING = bezierEase(0.42, 0, 0.58, 1);

  /**
   * Fills in where the wave is at a point of its duration (WaveFront.init in the original).
   *
   * @param {number} progress - 0 to 1 of the wave's duration.
   * @param {Object} source - Where it leaves from: x, y, w, h in points.
   * @param {number} width - The screen's width in points.
   * @param {number} height - The screen's height in points.
   * @param {Object} style - The wave style.
   * @param {Object} f - The front to fill in, kept from frame to frame.
   * @return {Object} The front.
   */
  function waveFront(progress, source, width, height, style, f) {
    const dur = waveDuration(style);
    const t = clamp01(progress) * dur;
    const sinceLaunch = t - style.anticipation;
    const gathered = smoothstep(0, Math.max(style.anticipation, 0.001), t);
    const x = clamp01(sinceLaunch / style.travel);
    const moved = WAVE_EASING(x);
    const ring = style.type === 'center';
    const sideways = style.type === 'horizontal';
    const fullSquash = ring ? 1 : WAVE_ARC_SQUASH;
    const midX = source.x + source.w / 2;
    const midY = source.y + source.h / 2;
    const startRadius = Math.min(source.w, source.h) / 2;
    const length = sideways ? source.h : source.w;
    const startSpine = ring ? 0 : Math.max(0, length / 2 - startRadius);
    const turned = sideways ? Math.PI / 2 : 0;
    const opening = smoothstep(0, 0.45, moved);
    const cs = Math.cos(turned);
    const sn = Math.sin(turned);
    let reach = 0;
    for (let i = 0; i < 4; i++) {
      const dx = (i & 1 ? width : 0) - midX;
      const dy = (i & 2 ? height : 0) - midY;
      reach = Math.max(reach, Math.hypot((cs * dx + sn * dy) * fullSquash, -sn * dx + cs * dy));
    }
    const crossed = reach + (style.swell + COVER_ZONE) * fullSquash;
    const settling = 1 - smoothstep(WAVE_SETTLE_START, WAVE_SETTLE_END, x);
    const launchRadius = startRadius + Math.max(style.launchGap, 0);
    const radius = sinceLaunch < 0
      ? launchRadius + style.inhale * (1 - gathered)
      : launchRadius + (crossed + WAVE_OVERSHOOT - launchRadius) * moved;
    const gatheredGlow = Math.min(WAVE_GATHERED_GLOW * Math.max(style.gatherGlow, 0), 1);
    const clearStart = startRadius - style.rimSoftness;
    const clearEnd = reach + (style.rimSoftness + style.swell) * fullSquash;
    f.ox = midX;
    f.oy = midY;
    f.tilt = turned;
    f.spine = startSpine * (1 - opening);
    f.radius = radius;
    f.moved = moved;
    f.squash = 1 + (fullSquash - 1) * smoothstep(0, 0.5, moved);
    f.time = t;
    f.energy = smoothstep(0, 0.05, x) * settling;
    f.swell = style.swell * smoothstep(0, 0.3, moved);
    f.gravity = style.pull * gathered * (1 - smoothstep(0, WAVE_RELEASE, sinceLaunch));
    f.glow = sinceLaunch < 0
      ? gatheredGlow * gathered
      : (gatheredGlow + (1 - gatheredGlow) * smoothstep(0, 0.07, x)) * settling;
    f.clearRadius = clearStart + (clearEnd - clearStart) * WAVE_RIM_EASING((sinceLaunch - style.linger) / Math.max(style.rimFade, 0.01));
    f.hairClearRadius = clearStart + (clearEnd - clearStart) * WAVE_RIM_EASING((sinceLaunch - style.linger - style.hairlineLinger) / Math.max(style.hairlineFade, 0.01));
    f.rim = style.rimStrength * smoothstep(0, 0.1, x) * (1 - smoothstep(0.9, 1, t / dur));
    f.sparkle = smoothstep(0, Math.max(style.anticipation, 0.001) * 0.35, t);
    f.flying = Math.max(sinceLaunch, 0);
    f.launched = sinceLaunch > 0;
    f.hasCleared = radius > crossed;
    f.ring = ring;
    f.sideways = sideways;
    f.hold = ring ? startRadius : 0;
    return f;
  }

  const LUMP_BUFFER = new Float32Array(WAVE_LUMPS * 3);

  /**
   * Returns a repeatable pseudo-random number for a lump (lumpHash in the original).
   *
   * @param {number} i - The lump.
   * @param {number} a - First salt.
   * @param {number} b - Second salt.
   * @return {number} 0 to 1.
   */
  function lumpHash(i, a, b) {
    const v = Math.sin(i * a + b) * 43758.5453;
    return v - Math.floor(v);
  }

  /**
   * Works out the lumps on the edges for a frame: centre, length and depth of each (WaveRim.lumps).
   *
   * @param {number} time - Seconds into the wave.
   * @param {number} width - The screen's width in points.
   * @param {number} height - The screen's height in points.
   * @param {number} pulse - The style's rimPulse.
   * @return {Float32Array} A shared buffer, read before the next call.
   */
  function rimLumps(time, width, height, pulse) {
    const perimeter = 2 * (width + height);
    for (let i = 0; i < WAVE_LUMPS; i++) {
      const a = lumpHash(i, 12.9898, 1.3);
      const b = lumpHash(i, 78.233, 4.1);
      const c = lumpHash(i, 39.425, 2.7);
      const breath = (0.25 + 0.3 * pulse) * Math.sin(time * (1.1 + 1.2 * a) * (1 + pulse) + i * 2.4);
      LUMP_BUFFER[i * 3] = (perimeter * (i + 0.35 * a)) / WAVE_LUMPS + time * (-22 + 44 * b) * (1 + 2 * pulse);
      LUMP_BUFFER[i * 3 + 1] = (perimeter / WAVE_LUMPS) * (0.2 + 0.25 * c);
      LUMP_BUFFER[i * 3 + 2] = (0.2 + 2.6 * b) * (1 + breath);
    }
    return LUMP_BUFFER;
  }

  /**
   * Returns a repeatable pseudo-random number for a particle (pHash in the original).
   *
   * @param {number} i - The particle.
   * @param {number} n - Which hop.
   * @param {number} salt - Which number of it.
   * @return {number} 0 to 1.
   */
  function particleHash(i, n, salt) {
    const v = Math.sin(i * 12.9898 + n * 78.233 + salt * 37.719) * 43758.5453;
    return v - Math.floor(v);
  }

  /**
   * Makes the wave's particles (WaveParticle in the original).
   *
   * @param {Object} style - The wave style.
   * @return {Array<Object>} The particles.
   */
  function makeParticles(style) {
    const out = [];
    for (let k = 0; k < Math.round(style.particleCount); k++) {
      const i = k + 1;
      const scatter = (step) => (i * step) % 1;
      const small = scatter(0.5497004779);
      out.push({
        index: i,
        column: (scatter(0.7548776662) * 2 - 1) * 0.92,
        heading: scatter(0.7548776662) * 2 * Math.PI,
        pace: 0.35 + 0.72 * Math.sqrt(scatter(0.8191725134)),
        drift: 15 + 50 * scatter(0.6710436067),
        sway: 3 + 11 * scatter(0.4142135624),
        swayRate: 2.5 + 3.5 * scatter(0.7320508076),
        twinkleRate: 8 + 12 * scatter(0.2360679775),
        phase: scatter(0.6180339887) * 2 * Math.PI,
        life: style.particleLife * (0.4 + 0.6 * scatter(0.6457513111)),
        size: style.particleSize * (0.55 + 0.45 * small * small),
        brightness: 0.3 + 0.7 * scatter(0.6055512755),
        hop: 0.16 + 0.14 * scatter(0.1231056256),
        hopOffset: scatter(0.472135955),
      });
    }
    return out;
  }

  /**
   * Fills in a particle's place and opacity at this point of the wave (particleAt).
   *
   * @param {Object} p - The particle.
   * @param {Object} front - The front.
   * @param {Object} source - Where the wave leaves from, in points.
   * @param {Object} style - The wave style.
   * @param {Object} out - The spot to fill in: x, y and a.
   * @return {Object} The spot.
   */
  function particleAt(p, front, source, style, out) {
    const twinkle = 0.5 + 0.5 * Math.sin(front.time * p.twinkleRate + p.phase);
    const glint = p.brightness * (0.7 + 0.3 * twinkle);
    const spread = clamp01(style.particleSpread);
    const midX = source.x + source.w / 2;
    const midY = source.y + source.h / 2;
    if (!front.launched) {
      const hops = front.time / p.hop + p.hopOffset;
      const count = Math.floor(hops);
      const along = hops - count;
      const hopping = smoothstep(0, 0.25, along) * (1 - smoothstep(0.55, 1, along));
      const ending = 1 - smoothstep(style.anticipation * 0.75, style.anticipation, front.time);
      const a = front.sparkle * hopping * ending * glint * style.gatherDots;
      if (front.ring) {
        const angle = particleHash(p.index, count, 1) * 2 * Math.PI;
        const nearest = Math.min(source.w, source.h) / 2 + style.particleGap + style.particleFlight;
        const away = nearest + Math.max(style.particleReach - nearest, 0) * particleHash(p.index, count, 2);
        const d = away - style.particleFlight * along * along;
        out.x = midX + Math.cos(angle) * d;
        out.y = midY + Math.sin(angle) * d;
        out.a = a;
        return out;
      }
      const half = (front.sideways ? source.h : source.w) / 2;
      const face = (front.sideways ? source.w : source.h) / 2;
      const x = (particleHash(p.index, count, 1) * 2 - 1) * (half + 24);
      const nearest = style.particleGap + style.particleFlight;
      const away = nearest + Math.max(style.particleReach - nearest, 0) * particleHash(p.index, count, 2);
      const corner = Math.min(source.w, source.h) / 2;
      const far = face + away;
      const landing = Math.min(Math.max(x, -half + corner), half - corner);
      const startX = front.sideways ? midX + far : midX + x;
      const startY = front.sideways ? midY + x : midY - far;
      const dx = (front.sideways ? midX + face : midX + landing) - startX;
      const dy = (front.sideways ? midY + landing : midY - face) - startY;
      const len = Math.max(Math.hypot(dx, dy), 1);
      const travelled = style.particleFlight * along * along;
      out.x = startX + (dx / len) * travelled;
      out.y = startY + (dy / len) * travelled;
      out.a = a;
      return out;
    }
    const a = (1 - smoothstep(p.life * 0.55, p.life, front.flying)) * glint;
    const swaying = p.sway * Math.sin(p.swayRate * front.flying + p.phase) * Math.min(front.flying / 0.25, 1);
    if (front.ring) {
      const edge = Math.min(source.w, source.h) / 2;
      const d = edge + ((front.radius - edge) * p.pace + p.drift * front.flying) * spread;
      const dx = Math.cos(p.heading);
      const dy = Math.sin(p.heading);
      out.x = front.ox + dx * d - dy * swaying;
      out.y = front.oy + dy * d + dx * swaying;
      out.a = a;
      return out;
    }
    const start = Math.min(source.w, source.h) / 2;
    const widening = 1 + WAVE_FAN * front.moved * p.pace * spread;
    const xx = ((p.column * (front.sideways ? source.h : source.w)) / 2) * widening + swaying;
    const h = (start + (front.radius - start) * p.pace * spread) * (1 - WAVE_BOW * p.column * p.column) + p.drift * front.flying * spread;
    const cs = Math.cos(front.tilt);
    const sn = Math.sin(front.tilt);
    out.x = front.ox + cs * xx + sn * h;
    out.y = front.oy + sn * xx - cs * h;
    out.a = a;
    return out;
  }

  /**
   * Converts an sRGB colour to OKLab.
   *
   * @param {Array<number>} c - Red, green and blue, 0 to 255.
   * @return {Array<number>} L, a and b.
   */
  function oklab(c) {
    const lin = (v) => {
      const x = v / 255;
      return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    const r = lin(c[0]);
    const g = lin(c[1]);
    const b = lin(c[2]);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }

  /** Linear light to an sRGB byte, in 4096 steps: the colour is worked out per pixel. */
  const SRGB_TABLE = new Uint8ClampedArray(4097);
  for (let i = 0; i <= 4096; i++) {
    const v = i / 4096;
    SRGB_TABLE[i] = Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  }

  /**
   * Converts OKLab to sRGB bytes, written into an array.
   *
   * @param {number} L - Lightness.
   * @param {number} A - Green to red.
   * @param {number} B - Blue to yellow.
   * @param {Array<number>} out - Receives red, green and blue, 0 to 255.
   */
  function oklabToSrgb(L, A, B, out) {
    let l = L + 0.3963377774 * A + 0.2158037573 * B;
    let m = L - 0.1055613458 * A - 0.0638541728 * B;
    let s = L - 0.0894841775 * A - 1.291485548 * B;
    l = l * l * l;
    m = m * m * m;
    s = s * s * s;
    const to = (v) => SRGB_TABLE[Math.round(clamp01(v) * 4096)];
    out[0] = to(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
    out[1] = to(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
    out[2] = to(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  }

  /**
   * Reads a hex colour.
   *
   * @param {string} hex - '#rrggbb' or '#rgb'.
   * @return {Array<number>} Red, green and blue, 0 to 255.
   */
  function hexRgb(hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    const v = parseInt(h, 16) || 0;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  /**
   * Mixes two colours.
   *
   * @param {Array<number>} a - The first colour.
   * @param {Array<number>} b - The second colour.
   * @param {number} t - 0 is a, 1 is b.
   * @return {Array<number>} The mix.
   */
  function mixRgb(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  }

  /**
   * Returns the wave's palette: four colours of your own (deep, vivid, light, pale) read as the
   * original reads them, or Sweep's cosine palette read at seven places (paletteOf).
   *
   * @param {Array<string>|null} colors - Four hex colours, or null.
   * @return {Object} colors (seven), ahead and behind, each in OKLab.
   */
  function sweepPalette(colors) {
    let list;
    let ahead;
    let behind;
    if (colors && colors.length) {
      const [deep, vivid, light, pale] = [0, 1, 2, 3].map((i) => hexRgb(colors[i % colors.length]));
      list = [vivid, light, deep, pale, vivid, mixRgb(light, pale, 0.5), mixRgb(vivid, deep, 0.5)];
      ahead = pale;
      behind = deep;
    } else {
      const p = SWEEP.palette;
      const at = (t) => [0, 1, 2].map((i) => clamp01(p.a[i] + p.b[i] * Math.cos(2 * Math.PI * (p.c[i] * t + p.d[i]))) * 255);
      list = [0, 1, 2, 3, 4, 5, 6].map((i) => at(i / 7));
      ahead = mixRgb(at(0.2), [255, 255, 255], 0.45);
      behind = mixRgb(at(0.7), [0, 0, 0], 0.3);
    }
    return { colors: list.map(oklab), ahead: oklab(ahead), behind: oklab(behind) };
  }

  /**
   * Reads the page's own colour, the body's or else the root's.
   *
   * @return {string} A CSS colour.
   */
  function pageColour() {
    for (const el of [document.body, html]) {
      const c = getComputedStyle(el).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) return c;
    }
    return '#ffffff';
  }

  /**
   * Tells whether a colour is a light surface: Distortion Waves' rule, by relative luminance.
   *
   * @param {string} css - A CSS colour.
   * @return {boolean} True on a light surface.
   */
  function onLight(css) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    const lin = (x) => ((x /= 255) <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.3;
  }

  /**
   * Makes the wave's canvas and its painter: the colour on the front and on the edges per pixel
   * (waveBand of the original's shader), the edge line, and the particles.
   *
   * @param {number} W - The window's width in CSS px.
   * @param {number} H - The window's height in CSS px.
   * @param {number} vw - The screen's width in points.
   * @param {number} vh - The screen's height in points.
   * @param {Object} style - The wave style.
   * @param {Object} palette - The palette, in OKLab.
   * @param {boolean} light - Whether the page is a light surface.
   * @return {Object} canvas, and paint(front, lumps, dots).
   */
  function createWaveCanvas(W, H, vw, vh, style, palette, light) {
    const canvas = document.createElement('canvas');
    canvas.className = 'glass-sweep__wave';
    canvas.setAttribute('aria-hidden', 'true');
    const ratio = Math.min(2, global.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(W * ratio));
    canvas.height = Math.max(1, Math.round(H * ratio));
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    const ctx = canvas.getContext('2d');
    // The colour is soft: it is worked out on a coarser grid and drawn smoothed.
    const cell = Math.max(2.5, Math.sqrt((W * H) / SWEEP_PIXELS));
    const buf = document.createElement('canvas');
    buf.width = Math.max(1, Math.round(W / cell));
    buf.height = Math.max(1, Math.round(H / cell));
    const bctx = buf.getContext('2d');
    const image = bctx.createImageData(buf.width, buf.height);
    const px = image.data;
    const BW = buf.width;
    const BH = buf.height;
    const sx = vw / BW;
    const sy = vh / BH;
    const pal = palette.colors;
    const count = pal.length;
    const rgb = [0, 0, 0];
    const lab = [0, 0, 0];
    const rimLab = [0, 0, 0];
    const halfW = vw / 2;
    const halfH = vh / 2;
    const P = 4 * (halfW + halfH);
    const s = style;
    const edgeReach = Math.max(s.rimWidth * 2.2 * (1 + 1.9 * s.rimUnevenness), s.hairlineWidth * 0.5 + 0.75);

    /**
     * Writes the palette's colour at a place along it, in OKLab.
     *
     * @param {number} u - Where along the palette, wrapping.
     * @param {Array<number>} out - Receives L, a and b.
     */
    function paletteAt(u, out) {
      const x = (u - Math.floor(u)) * count;
      const i = Math.min(Math.floor(x), count - 1);
      const j = i + 1 === count ? 0 : i + 1;
      let m = x - Math.floor(x);
      m = m * m * (3 - 2 * m);
      for (let c = 0; c < 3; c++) out[c] = lerp(pal[i][c], pal[j][c], m);
    }

    /**
     * Returns the thickness of the edge colour at a place along the edge (rimThickness).
     *
     * @param {number} at - Points along the edge.
     * @param {Float32Array} lumps - The frame's lumps.
     * @return {number} The thickness, about 1.
     */
    function thicknessAt(at, lumps) {
      if (s.rimUnevenness <= 0) return 1;
      let t = 0.08;
      for (let i = 0; i < WAVE_LUMPS; i++) {
        let ds = at - lumps[i * 3];
        ds -= P * Math.floor(ds / P + 0.5);
        const k = ds / lumps[i * 3 + 1];
        t += lumps[i * 3 + 2] * Math.exp(-k * k);
      }
      return Math.max(1 + (t / 1.0498 - 1) * s.rimUnevenness, 0.04);
    }

    /**
     * Returns how far along the screen's edge the nearest point to a place is (perimeterAt).
     *
     * @param {number} cx - x from the screen's middle, in points.
     * @param {number} cy - y from the screen's middle, in points.
     * @return {number} Points along the edge.
     */
    function perimeterAt(cx, cy) {
      const ax = Math.abs(cx);
      const ay = Math.abs(cy);
      const sideHit = halfW - ax < halfH - ay;
      if (sideHit) return cx >= 0 ? halfW + (cy + halfH) : 3 * halfW + 2 * halfH + (halfH - cy);
      return cy < 0 ? (cx >= 0 ? cx : P + cx) : halfW + 2 * halfH + (halfW - cx);
    }

    const field = { d: 0, qx: 0, qy: 0, g: 1, r: 0 };

    /**
     * Works out the front's distance field at a place (fieldAt).
     *
     * @param {Object} f - The front.
     * @param {number} x - x in points.
     * @param {number} y - y in points.
     * @param {number} cs - cos of the front's tilt.
     * @param {number} sn - sin of the front's tilt.
     */
    function fieldAt(f, x, y, cs, sn) {
      const rx = x - f.ox;
      const ry = y - f.oy;
      const qx = cs * rx + sn * ry;
      const qy = -sn * rx + cs * ry;
      const mx = qx * f.squash;
      const vx = Math.max(Math.abs(mx) - f.spine, 0);
      const l = Math.max(Math.hypot(vx, qy), 1e-3);
      const gx = (vx * Math.sign(qx) * f.squash) / l;
      const gy = qy / l;
      const g = Math.max(Math.hypot(gx, gy), 1e-3);
      let bend;
      if (f.ring) {
        const a = Math.atan2(qy, qx);
        bend = 0.62 * Math.sin(2 * a + f.time * 1.1) + 0.38 * Math.sin(3 * a - f.time * 1.5 + 1.7);
      } else {
        const u = mx * 0.0058;
        bend = 0.62 * Math.sin(u + f.time * 1.1) + 0.38 * Math.sin(u * 2.1 - f.time * 1.5 + 1.7);
      }
      field.d = (l - f.radius) / g + f.swell * bend;
      field.qx = qx;
      field.qy = qy;
      field.g = g;
      field.r = Math.hypot(rx, ry);
    }

    /**
     * Writes the edge colour's OKLab at a place.
     *
     * @param {number} cx - x from the screen's middle.
     * @param {number} cy - y from the screen's middle.
     * @param {number} inset - Distance in from the edge.
     * @param {number} time - Seconds into the wave.
     */
    function rimColour(cx, cy, inset, time) {
      const around = Math.atan2(cy / vh, cx / vw);
      paletteAt(around / (2 * Math.PI) + time * (0.12 + 0.25 * s.rimPulse) + inset * 0.0012, rimLab);
      rimLab[1] *= 1.1;
      rimLab[2] *= 1.1;
    }

    /**
     * Paints one frame of the wave.
     *
     * @param {Object} f - The front.
     * @param {Float32Array} lumps - The frame's lumps.
     * @param {Array<Object>} dots - Particles to draw: x, y, a, size, in points.
     * @param {number} dotCount - How many of them.
     */
    function paint(f, lumps, dots, dotCount) {
      const cs = Math.cos(f.tilt);
      const sn = Math.sin(f.tilt);
      const time = f.time;
      const glow = f.glow;
      const rim = f.rim;
      const reachAhead = s.lead + f.swell + 1;
      const reachBehind = s.tail * 1.3 + f.swell + 1;
      px.fill(0);
      for (let j = 0; j < BH; j++) {
        const y = (j + 0.5) * sy;
        const cy = y - halfH;
        for (let i = 0; i < BW; i++) {
          const x = (i + 0.5) * sx;
          const cx = x - halfW;
          const inset = Math.max(Math.min(halfW - Math.abs(cx), halfH - Math.abs(cy)), 0);
          const nearEdge = rim > 0 && inset < edgeReach;
          if (glow <= 0 && !nearEdge) continue;
          // A cheap bound first: far from the front and the edges, nothing is drawn.
          if (!nearEdge && f.ring) {
            const r = Math.hypot(x - f.ox, y - f.oy) - f.radius;
            if (r > reachAhead || r < -reachBehind) continue;
          }
          fieldAt(f, x, y, cs, sn);
          const d = field.d;
          const held = f.hold <= 0 ? 1 : smoothstep(f.hold * 0.9, f.hold * 1.8, field.r);
          const turn = Math.atan2(field.qy, field.qx);
          const along = field.qx * 0.0068;
          const lobes = f.ring
            ? 0.5 + 0.5 * Math.sin(2 * turn + time * 1.4) * Math.cos(turn - time * 0.7 + 1.2)
            : 0.5 + 0.5 * Math.sin(along * 1.3 + time * 1.4) * Math.cos(along * 0.6 - time * 0.7 + 1.2);
          let bandA = 0;
          if (glow > 0 && d < s.lead) {
            if (d >= 0) {
              const k = 1 - d / s.lead;
              bandA = k * k * k * (k * (k * 6 - 15) + 10);
            } else {
              bandA = Math.pow(1 - clamp01(-d / (s.tail * lerp(0.6, 1.3, lobes))), 2.3);
            }
            bandA *= glow * s.strength * lerp(0.6, 1, Math.exp(-inset / 140)) * held;
          }
          let rimA = 0;
          if (nearEdge) {
            const at = perimeterAt(cx, cy);
            const thickness = thicknessAt(at, lumps);
            const hk = inset / (s.rimWidth * thickness);
            const hug = Math.exp(-hk * hk);
            const reached = 1 - smoothstep(-s.lead * 0.7, s.lead * 0.5, d);
            const kept = smoothstep(-s.rimSoftness, s.rimSoftness, d + (f.radius - f.clearRadius) / field.g);
            const shimmer = 0.5 + 0.5 * Math.sin(time * 3.4 - (at / P) * 4 * Math.PI);
            rimA = hug * reached * kept * rim * lerp(1, 0.7 + 0.3 * shimmer, s.rimPulse);
          }
          const a = 1 - (1 - bandA) * (1 - rimA);
          if (a <= 0.004) continue;
          const flow = 0.62 + (f.ring ? turn / (2 * Math.PI) : along * 0.2) + time * 0.13 + d * 0.0015
            + (f.ring ? 0 : 0.05 * Math.sin(field.qy * 0.009 + time));
          paletteAt(flow, lab);
          const toAhead = 0.5 * Math.exp(-Math.pow((d - 30) / 50, 2));
          const toBehind = 0.5 * Math.exp(-Math.pow((d + 84) / 72, 2));
          for (let c = 0; c < 3; c++) {
            lab[c] = lerp(lab[c], palette.ahead[c], toAhead);
            lab[c] = lerp(lab[c], palette.behind[c], toBehind);
          }
          lab[1] *= 1.22;
          lab[2] *= 1.22;
          // The near-white core just behind the front: a glow on a dark screen, none on a light one.
          if (!light) {
            const core = 0.7 * Math.exp(-Math.pow((d + 8) / 26, 2));
            lab[0] = lerp(lab[0], 0.99, core);
            lab[1] = lerp(lab[1], 0, core);
            lab[2] = lerp(lab[2], 0, core);
          }
          if (rimA > 0) {
            rimColour(cx, cy, inset, time);
            const t = rimA / (rimA + bandA + 1e-4);
            for (let c = 0; c < 3; c++) lab[c] = lerp(lab[c], rimLab[c], t);
          }
          oklabToSrgb(lab[0], lab[1], lab[2], rgb);
          const o = (j * BW + i) * 4;
          px[o] = rgb[0];
          px[o + 1] = rgb[1];
          px[o + 2] = rgb[2];
          px[o + 3] = Math.round(clamp01(a) * 255);
        }
      }
      bctx.putImageData(image, 0, 0);
      const scale = canvas.width / vw;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(buf, 0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      // The edge line, crisp: short pieces along each side, each in its own colour.
      if (rim > 0 && s.hairlineWidth > 0 && s.hairlineOpacity > 0) {
        const wide = s.hairlineWidth * 0.5 + 0.375;
        const step = 6;
        const sides = [[0, 0, vw, 0], [vw, 0, vw, vh], [vw, vh, 0, vh], [0, vh, 0, 0]];
        for (const [x0, y0, x1, y1] of sides) {
          const len = Math.hypot(x1 - x0, y1 - y0);
          const n = Math.ceil(len / step);
          const nx = (y1 - y0) / len;
          const ny = -(x1 - x0) / len;
          for (let k = 0; k < n; k++) {
            const t0 = k / n;
            const t1 = (k + 1) / n;
            const mt = (t0 + t1) / 2;
            const x = lerp(x0, x1, mt) - nx * wide * 0.5;
            const y = lerp(y0, y1, mt) - ny * wide * 0.5;
            fieldAt(f, x, y, cs, sn);
            const d = field.d;
            const reached = 1 - smoothstep(-s.lead * 0.7, s.lead * 0.5, d);
            if (reached <= 0) continue;
            const hairKept = smoothstep(-s.rimSoftness, s.rimSoftness, d + (f.radius - f.hairClearRadius) / field.g);
            const cx = x - halfW;
            const cy = y - halfH;
            const at = perimeterAt(cx, cy);
            const thickness = thicknessAt(at, lumps);
            const shimmer = 0.5 + 0.5 * Math.sin(time * 3.4 - (at / P) * 4 * Math.PI);
            const alpha = reached * hairKept * rim * s.hairlineOpacity
              * lerp(0.5, 1, smoothstep(0.1, 1.5, thickness))
              * lerp(1, 0.55 + 0.45 * shimmer, s.rimPulse);
            if (alpha <= 0.004) continue;
            rimColour(cx, cy, 0, time);
            oklabToSrgb(rimLab[0], rimLab[1], rimLab[2], rgb);
            const toward = s.hairlineWhite * (0.5 + 0.5 * shimmer);
            const end = light ? 13 : 255;
            ctx.fillStyle = `rgba(${Math.round(lerp(rgb[0], end, toward))},${Math.round(lerp(rgb[1], end, toward))},${Math.round(lerp(rgb[2], end, toward))},${clamp01(alpha).toFixed(3)})`;
            const ax = lerp(x0, x1, t0);
            const ay = lerp(y0, y1, t0);
            const bx = lerp(x0, x1, t1);
            const by = lerp(y0, y1, t1);
            ctx.fillRect(Math.min(ax, bx - nx * wide), Math.min(ay, by - ny * wide), Math.abs(bx - ax) || wide, Math.abs(by - ay) || wide);
          }
        }
      }

      // The particles: white on a dark surface, near-black on a light one.
      ctx.fillStyle = light ? 'rgb(13,13,13)' : '#ffffff';
      for (let i = 0; i < dotCount; i++) {
        const dot = dots[i];
        ctx.globalAlpha = dot.a;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.size / 2, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    return { canvas, paint };
  }

  let sweeping = false;
  let sweepRules = null;

  /**
   * Returns the rules a sweep writes each frame, made on the first sweep: the old page's cut,
   * and the blur layer's group while the transition holds the pages.
   *
   * @return {Object|null} cut and blur CSSStyleRules, or null where they cannot be made.
   */
  function sweepRulesOf() {
    if (sweepRules) return sweepRules;
    try {
      const css = document.createElement('style');
      css.setAttribute('data-glass-sweep-cut', '');
      document.head.appendChild(css);
      css.sheet.insertRule('html[data-glass-sweep]::view-transition-old(root) {}', 0);
      css.sheet.insertRule('html[data-glass-sweep]::view-transition-group(glass-sweep-blur) {}', 1);
      sweepRules = { cut: css.sheet.cssRules[0], blur: css.sheet.cssRules[1] };
    } catch (e) {
      sweepRules = null;
    }
    return sweepRules;
  }

  /**
   * Tells whether a sweep can play: view transitions, a visible page, motion allowed and no
   * forced colours.
   *
   * @return {boolean} True when a sweep can play.
   */
  function canSweep() {
    return typeof document.startViewTransition === 'function' && !document.hidden && liquidMotion()
      && !global.matchMedia('(forced-colors: active)').matches;
  }

  /**
   * Gives up the page's own view transition names for the length of a sweep, so that the whole
   * page turns as one picture.
   *
   * @return {function(): void} Puts them back.
   */
  function unnameViewTransitions() {
    const named = [];
    document.querySelectorAll('body *').forEach((el) => {
      const name = getComputedStyle(el).viewTransitionName;
      if (name && name !== 'none' && !el.hasAttribute('data-glass-sweep-band') && !el.hasAttribute('data-glass-sweep-blur') && !el.hasAttribute('data-glass-sweep-kept')) {
        el.setAttribute('data-glass-sweep-unnamed', '');
        named.push(el);
      }
    });
    return () => named.forEach((el) => el.removeAttribute('data-glass-sweep-unnamed'));
  }

  /**
   * Turns the page behind a wave of colour: once `work` is done, `change` runs inside a view
   * transition and the wave crosses the screen from `from`, the new page behind it and the old one
   * ahead. A ring (`from: 'center'`) opens from under `control`, which stays in front until the
   * ring has left it behind. A press, a scroll or a key ends the turn at once.
   *
   * @param {Object} options - The turn.
   * @param {function(): (void|Promise)} options.change - What turns the page; the new page must
   *     be there when it returns or resolves (within 200ms).
   * @param {Promise} [options.work] - What the page waits on first, a request for instance.
   * @param {string} [options.from='top'] - 'top', 'bottom', 'left', 'right' or 'center'.
   * @param {HTMLElement} [options.control] - What was pressed: where a ring opens from.
   * @param {Array<string>} [options.colors] - Four hex colours: deep, vivid, light, pale.
   * @return {boolean} False when nothing plays: then turn the page yourself.
   */
  function sweep(options) {
    const opts = options || {};
    if (sweeping || typeof opts.change !== 'function' || !canSweep()) return false;
    sweeping = true;
    const from = SWEEP_FROM.includes(opts.from) ? opts.from : SWEEP.from;
    const control = opts.control instanceof HTMLElement ? opts.control : null;
    const focused = control && control.contains(document.activeElement) ? document.activeElement : null;
    if (control) control.inert = true;
    const giveBack = () => {
      if (!control || !control.inert) return;
      control.inert = false;
      if (focused && focused.isConnected && document.activeElement === document.body) focused.focus({ preventScroll: true });
    };

    const W = global.innerWidth;
    const H = global.innerHeight;
    const ring = from === 'center';
    const type = ring ? 'center' : from === 'left' || from === 'right' ? 'horizontal' : 'vertical';
    // The wave goes up from the bottom or across from the left; from the top or the right it is
    // the same wave in a mirror.
    const flipX = from === 'right';
    const flipY = from === 'top';
    const k = Math.min(Math.max(Math.sqrt((W * H) / SWEEP_PHONE), 0.6), 2.2);
    const vw = W / k;
    const vh = H / k;
    const base = waveStyle(type);
    base.hairlineWidth /= Math.sqrt(k);
    base.particleSize /= Math.sqrt(k);
    const light = onLight(pageColour());
    const style = base;
    if (light) {
      style.strength *= WAVE_LIGHT.colour;
      style.rimStrength *= WAVE_LIGHT.colour;
      style.hairlineOpacity *= WAVE_LIGHT.colour;
      style.gatherGlow *= WAVE_LIGHT.colour;
    }
    const total = waveDuration(style);
    const particles = makeParticles(style);
    const dots = particles.map(() => ({ x: 0, y: 0, a: 0, size: 0 }));
    const front = {};
    const spot = { x: 0, y: 0, a: 0 };

    // Where it leaves from, in the wave's own (mirrored) screen.
    const box = ring && control ? control.getBoundingClientRect() : null;
    let css;
    if (ring) {
      css = box && box.width > 0
        ? { x: box.left, y: box.top, w: box.width, h: box.height }
        : { x: W / 2 - 29 * k, y: H / 2 - 29 * k, w: 58 * k, h: 58 * k };
      if (flipX) css.x = W - css.x - css.w;
      if (flipY) css.y = H - css.y - css.h;
    } else if (type === 'horizontal') {
      const long = H - 48 * k;
      css = { x: -20 * k, y: (H - long) / 2, w: 40 * k, h: long };
    } else {
      const long = W - 48 * k;
      css = { x: (W - long) / 2, y: H - 20 * k, w: long, h: 40 * k };
    }
    const src = { x: css.x / k, y: css.y / k, w: css.w / k, h: css.h / k };
    const farthest = box ? Math.hypot(box.width, box.height) / 2 : 0;

    const wave = createWaveCanvas(W, H, vw, vh, style, sweepPalette(opts.colors || null), light);
    const canvas = wave.canvas;
    canvas.setAttribute('data-glass-sweep-band', '');
    if (flipX || flipY) canvas.style.transform = `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`;
    const rules = sweepRulesOf();
    const rule = rules && rules.cut;
    const blurRule = rules && rules.blur;
    const blurLayer = document.createElement('div');
    blurLayer.className = 'glass-sweep__blur';
    blurLayer.setAttribute('aria-hidden', 'true');
    blurLayer.setAttribute('data-glass-sweep-blur', '');
    const root = html;
    let transition = null;
    let keptFade = null;
    let renamed = null;
    let frame = 0;
    let started = 0;

    /**
     * Returns mask layers that follow the front's shape (its two rounded ends and its middle,
     * or one circle for a ring) with an alpha that depends on the distance to the front.
     *
     * @param {function(number): number} alphaAt - Alpha at a distance from the front, in points
     *     (negative behind it).
     * @param {Array<number>} marks - Distances where the alpha is sampled.
     * @return {Object} image, size and position lists, one entry per layer.
     */
    const frontMask = (alphaAt, marks) => {
      const real = (x, y) => [(flipX ? vw - x : x) * k, (flipY ? vh - y : y) * k];
      const r = front.radius;
      const far = Math.max(...marks);
      const R = Math.max(r + far, 1);
      const ds = [-r].concat(marks).filter((dd) => r + dd >= 0).sort((m, n) => m - n);
      const across = front.sideways;
      const end = front.spine / front.squash;
      const out = { image: [], size: [], position: [] };
      const rx = (across ? R : R / front.squash) * k;
      const ry = (across ? R / front.squash : R) * k;
      const radial = ds.map((dd) => `rgba(0,0,0,${clamp01(alphaAt(dd)).toFixed(3)}) ${(((r + dd) / R) * 100).toFixed(2)}%`).join(', ');
      for (const side of end > 0.5 ? [-1, 1] : [0]) {
        const [x, y] = real(front.ox + (across ? 0 : side * end), front.oy + (across ? side * end : 0));
        out.image.push(`radial-gradient(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, ${radial}, rgba(0,0,0,0) 100%)`);
        out.size.push('100% 100%');
        out.position.push('0 0');
      }
      if (end > 0.5) {
        // The middle: a band as long as the spine, the same alpha across the front.
        const reach = R * k;
        const [x, y] = real(front.ox, front.oy);
        const stops = ds.map((dd) => [((R - r - dd) / (2 * R)) * 100, alphaAt(dd)])
          .concat(ds.slice().reverse().map((dd) => [((R + r + dd) / (2 * R)) * 100, alphaAt(dd)]))
          .map(([at, al]) => `rgba(0,0,0,${clamp01(al).toFixed(3)}) ${at.toFixed(2)}%`).join(', ');
        const long = 2 * end * k;
        out.image.push(`linear-gradient(${across ? 'to right' : 'to bottom'}, ${stops})`);
        out.size.push(across ? `${(2 * reach).toFixed(1)}px ${long.toFixed(1)}px` : `${long.toFixed(1)}px ${(2 * reach).toFixed(1)}px`);
        out.position.push(across ? `${(x - reach).toFixed(1)}px ${(y - long / 2).toFixed(1)}px` : `${(x - long / 2).toFixed(1)}px ${(y - reach).toFixed(1)}px`);
      }
      return out;
    };
    const MASK_PROPS = ['maskImage', 'maskSize', 'maskPosition', 'maskRepeat', 'maskComposite'];
    /**
     * Writes a mask into a style.
     *
     * @param {CSSStyleDeclaration} target - The style to write.
     * @param {Object|null} m - image, size, position and composite lists, or null to clear it.
     */
    const writeMask = (target, m) => {
      if (!m) {
        for (const p of MASK_PROPS) target[p] = '';
        return;
      }
      target.maskImage = m.image.join(', ');
      target.maskSize = m.size.join(', ');
      target.maskPosition = m.position.join(', ');
      target.maskRepeat = 'no-repeat';
      target.maskComposite = m.composite.join(', ');
    };
    const hole = (dd) => 1 - smoothstep(-COVER_ZONE, COVER_ZONE, dd);
    const HOLE_MARKS = [-COVER_ZONE, -COVER_ZONE / 2, 0, COVER_ZONE / 2, COVER_ZONE];
    const blurAt = (dd) => Math.exp(-Math.pow(dd / (dd > 0 ? style.blurAhead : style.blurBehind), 2));
    const BLUR_MARKS = [-2.5, -2, -1.5, -1, -0.5, 0].map((m) => m * style.blurBehind).concat([0.5, 1, 1.5, 2, 2.5].map((m) => m * style.blurAhead));

    /**
     * Writes where the old page is cut: the screen, less a soft hole around the front (the
     * original's cover), as layers of mask.
     */
    const cut = () => {
      if (!rule) return;
      if (!front.launched) {
        writeMask(rule.style, null);
        return;
      }
      const m = frontMask(hole, HOLE_MARKS);
      m.image.unshift('linear-gradient(#000, #000)');
      m.size.unshift('100% 100%');
      m.position.unshift('0 0');
      m.composite = ['subtract'].concat(m.image.slice(1).map(() => 'add'));
      writeMask(rule.style, m);
    };
    const uncut = () => {
      if (rule) writeMask(rule.style, null);
      if (blurRule) {
        writeMask(blurRule.style, null);
        blurRule.style.backdropFilter = '';
      }
    };

    /**
     * Writes the blur along the front (the original's progressive blur): one backdrop blur, as
     * strong as the wave's energy, masked to fade out ahead of and behind the front. While the
     * transition holds the pages it is written on the blur layer's group, then on the element.
     */
    const blur = () => {
      const radius = front.energy * style.blur * k;
      const live = transition && blurRule ? blurRule.style : blurLayer.style;
      const idle = live === blurLayer.style ? (blurRule ? blurRule.style : null) : blurLayer.style;
      if (idle) {
        writeMask(idle, null);
        idle.backdropFilter = '';
      }
      if (radius < 0.3) {
        writeMask(live, null);
        live.backdropFilter = '';
        live.webkitBackdropFilter = '';
        return;
      }
      const m = frontMask(blurAt, BLUR_MARKS);
      m.composite = m.image.map(() => 'add');
      writeMask(live, m);
      live.backdropFilter = `blur(${radius.toFixed(1)}px)`;
      live.webkitBackdropFilter = live.backdropFilter;
    };

    /** The old page goes: from here on the wave crosses the new page alone. */
    const leave = () => {
      if (transition) transition.skipTransition();
      giveBack();
    };
    const onInput = () => leave();
    const settle = () => {
      transition = null;
      if (keptFade) keptFade.cancel();
      keptFade = null;
      uncut();
      SWEEP_INPUT.forEach((t) => global.removeEventListener(t, onInput, true));
      root.removeAttribute('data-glass-sweep');
      if (control) control.removeAttribute('data-glass-sweep-kept');
      if (renamed) renamed();
      renamed = null;
      giveBack();
    };
    const finish = () => {
      cancelAnimationFrame(frame);
      if (transition) transition.skipTransition();
      canvas.remove();
      blurLayer.remove();
      sweeping = false;
      giveBack();
    };

    const tick = (now) => {
      const p = clamp01((now - started) / (total * 1000));
      if (p >= 1) {
        finish();
        return;
      }
      waveFront(p, src, vw, vh, style, front);
      if (transition) {
        if (front.hasCleared) leave();
        else cut();
        if (keptFade) keptFade.currentTime = smoothstep(0, 1, clamp01((front.radius * k - farthest - 24) / (0.3 * H))) * 1000;
      }
      let n = 0;
      for (const particle of particles) {
        particleAt(particle, front, src, style, spot);
        if (spot.a <= 0.002) continue;
        const dot = dots[n++];
        dot.x = spot.x;
        dot.y = spot.y;
        dot.a = Math.min(spot.a, 1);
        dot.size = particle.size;
      }
      blur();
      wave.paint(front, rimLumps(p * total, vw, vh, style.rimPulse), dots, n);
      frame = requestAnimationFrame(tick);
    };
    const run = () => {
      started = performance.now();
      frame = requestAnimationFrame(tick);
    };
    /** No transition to turn inside: the page turns at once and the wave crosses the new page. */
    const alone = (changed) => Promise.resolve(changed).catch(() => {}).then(() => {
      leave();
      run();
    });

    const turn = () => {
      document.body.appendChild(blurLayer);
      document.body.appendChild(canvas);
      renamed = unnameViewTransitions();
      root.setAttribute('data-glass-sweep', '');
      if (ring && control) control.setAttribute('data-glass-sweep-kept', '');
      let changed = Promise.resolve();
      let late = false;
      try {
        transition = document.startViewTransition(async () => {
          changed = Promise.resolve().then(opts.change);
          late = !(await Promise.race([
            changed.then(() => true, () => true),
            new Promise((done) => setTimeout(() => done(false), SWEEP_FREEZE)),
          ]));
        });
      } catch (e) {
        settle();
        changed = Promise.resolve().then(opts.change);
        alone(changed);
        return;
      }
      const vt = transition;
      vt.finished.catch(() => {}).then(settle);
      vt.ready.then(() => {
        if (late) {
          vt.skipTransition();
          alone(changed);
          return;
        }
        if (ring && control) {
          try {
            keptFade = root.animate({ opacity: [1, 0] }, { duration: 1000, fill: 'both', easing: 'linear', pseudoElement: '::view-transition-old(glass-sweep-keep)' });
            keptFade.pause();
          } catch (e) {
            keptFade = null;
          }
        }
        SWEEP_INPUT.forEach((t) => global.addEventListener(t, onInput, { capture: true, passive: true }));
        run();
      }, () => alone(changed));
    };

    Promise.resolve(opts.work).then(turn, finish);
    return true;
  }

  C.expose('sweep', sweep);
})(typeof window !== 'undefined' ? window : this);

/**
 * Live activity: a .glass-activity pill that swells into its details and shrinks back.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate, clamp01 } = C;

  /* ── Live activity ── */

  /** Swelling, across: the pill spreads first and a little past its size. */
  const SPRING_ACTIVITY_OPEN_W = { w: 17, z: 0.6 };
  /** Swelling, down: a beat later, so the drop sags into its shape. */
  const SPRING_ACTIVITY_OPEN_H = { w: 14, z: 0.62 };
  /** Shrinking back: quicker, with a trace of bounce. */
  const SPRING_ACTIVITY_CLOSE_W = { w: 22, z: 0.72 };
  /** Shrinking back, down. */
  const SPRING_ACTIVITY_CLOSE_H = { w: 26, z: 0.85 };
  /** One face giving way to the other: no bounce, or the text would flicker. */
  const SPRING_ACTIVITY_FACE = { w: 16, z: 1 };

  /**
   * Runs a .glass-activity: a press on its compact face opens the details and takes focus to
   * them; Escape, a press outside or a [data-glass-close] closes them and gives focus back.
   * Fires a bubbling 'glass:change' ({ open }). With spring physics the glass goes from one
   * size to the other on two springs (--glass-activity-w, -h) while the faces trade places
   * (--glass-activity-p) under is-liquid.
   *
   * @param {HTMLElement} el - The .glass-activity.
   */
  function initActivity(el) {
    if (el.__glassActivity) return;
    const compact = el.querySelector('.glass-activity__compact');
    const detail = el.querySelector('.glass-activity__detail');
    if (!compact || !detail) return;
    const st = {
      frame: 0,
      w: spring(0, SPRING_ACTIVITY_OPEN_W),
      h: spring(0, SPRING_ACTIVITY_OPEN_H),
      p: spring(el.classList.contains('is-open') ? 1 : 0, SPRING_ACTIVITY_FACE),
    };
    let timer = 0;
    const isOpen = () => el.classList.contains('is-open');

    const render = () => {
      el.style.setProperty('--glass-activity-w', Math.max(1, st.w.x).toFixed(2) + 'px');
      el.style.setProperty('--glass-activity-h', Math.max(1, st.h.x).toFixed(2) + 'px');
      el.style.setProperty('--glass-activity-p', clamp01(st.p.x).toFixed(4));
    };
    const rest = () => {
      el.classList.remove('is-liquid');
      ['w', 'h', 'p'].forEach((k) => el.style.removeProperty('--glass-activity-' + k));
    };

    /**
     * Opens or closes the details.
     *
     * @param {boolean} on - Whether they show.
     * @param {boolean} [focus] - Whether focus follows, as after a press.
     */
    st.set = (on, focus) => {
      global.clearTimeout(timer);
      timer = 0;
      if (on === isOpen()) return;
      const inside = el.contains(document.activeElement);
      const from = { w: el.offsetWidth, h: el.offsetHeight };
      const moving = el.classList.contains('is-liquid');
      // Measure where it is going: is-liquid holds the size, so it stands aside.
      el.classList.remove('is-liquid');
      el.classList.add('is-settled');
      el.classList.toggle('is-open', on);
      compact.setAttribute('aria-expanded', String(on));
      const to = { w: el.offsetWidth, h: el.offsetHeight };
      if (liquidMotion() && from.w) {
        if (!moving) {
          st.w.x = from.w;
          st.h.x = from.h;
          st.w.v = st.h.v = 0;
          st.p.x = on ? 0 : 1;
          st.p.v = 0;
        }
        aim(st.w, to.w, on ? SPRING_ACTIVITY_OPEN_W : SPRING_ACTIVITY_CLOSE_W);
        aim(st.h, to.h, on ? SPRING_ACTIVITY_OPEN_H : SPRING_ACTIVITY_CLOSE_H);
        aim(st.p, on ? 1 : 0);
        render();
        el.classList.add('is-liquid');
        animate(st, [st.w, st.h, st.p], render, rest);
      } else if (!liquidMotion()) el.classList.remove('is-settled');
      // The face that held focus has gone, so focus goes to the other one.
      if (focus || inside) (on ? detail : compact).focus({ preventScroll: true });
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { open: on } }));
    };

    /**
     * Closes the details after a while, waiting as long as someone is on them.
     *
     * @param {number} ms - The delay.
     */
    st.closeAfter = (ms) => {
      global.clearTimeout(timer);
      timer = global.setTimeout(() => {
        if (el.matches(':hover') || el.contains(document.activeElement)) st.closeAfter(1000);
        else if (el.isConnected) st.set(false);
      }, ms);
    };

    el.__glassActivity = st;
    if (!detail.hasAttribute('tabindex')) detail.tabIndex = -1;
    compact.setAttribute('aria-expanded', String(isOpen()));
    compact.addEventListener('click', () => st.set(true, true));
    detail.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('[data-glass-close]')) st.set(false, true);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      e.preventDefault();
      st.set(false, true);
    });
    document.addEventListener('pointerdown', (e) => {
      // One that opened by itself closes by itself: a press elsewhere is not about it.
      if (isOpen() && !timer && !el.contains(e.target)) st.set(false);
    });
  }

  /**
   * Opens or closes a live activity from the page, without touching focus.
   *
   * @param {HTMLElement} el - The .glass-activity.
   * @param {Object} [options] - What to do.
   * @param {boolean} [options.open=true] - Whether the details show.
   * @param {number} [options.for] - Close again after this many ms, once nobody is on it. Left
   *     alone when the visitor had already opened it.
   */
  function activity(el, options) {
    const { open = true, for: ms = 0 } = options || {};
    initActivity(el);
    const st = el.__glassActivity;
    if (!st) return;
    const was = el.classList.contains('is-open');
    st.set(open);
    if (open && ms && !was) st.closeAfter(ms);
  }

  C.register('.glass-activity', initActivity);
  C.expose('activity', activity);
})(typeof window !== 'undefined' ? window : this);

/**
 * Toasts: the toaster behind LiquidGlass.toast().
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { html, SVG_NS, spring, rubberBand } = C;

  /* ── Toasts ──
   *
   * Ported from Liquid Glass UI's GlassToast (MIT License, Copyright (c) 2026 Bilal Abdullah
   * Gürşen, https://github.com/bilalgursen/liquid-glass), with its numbers: ARRIVE, LEAVE,
   * HAZE, the gap and the header. The original leans the page in towards a toast as it arrives,
   * drawing the page into WebGL; here the page stays still, as the original does without WebGL.
   * The queue, the timers, the stack's measures and the swipe are the toaster's own (UI SDK's in
   * the original).
   */

  /** A toast grows from `from` of its size on this spring as it fades up (Dialog's pane spring). */
  const TOAST_ARRIVE = { from: 0.8, mass: 1, stiffness: 256, damping: 19.2 };
  /** A toast goes where it stands: what it says blurs away and the glass fades as it grows. */
  const TOAST_LEAVE = { time: 0.15, blur: 10, scale: 1.03 };
  /** The header's frost: how far it reaches past the row, its ramps, its layers and its peak. */
  const TOAST_HAZE = { x: 40, top: 50, bottom: 40, rampX: 143, rampTop: 120, rampBottom: 0, layers: 4, peak: 2 };
  /** The toasts' frost (px), which the header's frost is measured against. */
  const TOAST_BLUR = 10.25;
  /** The gap between the toasts of an open list, and the header's row and room (px). */
  const TOAST_GAP = 10;
  const TOAST_ROW = 44;
  const TOAST_HEAD = TOAST_ROW + 10;
  /** How far a swipe must go (px), or how fast (px/ms), to send a toast away. */
  const TOAST_SWIPE = { distance: 45, speed: 0.11 };
  const TOAST_TYPES = ['success', 'info', 'warning', 'error', 'loading'];
  const TOAST_ICONS = {
    success: '<circle cx="12" cy="12" r="9" opacity="0.35"/><path data-glass-draw d="M8 12.5l2.75 2.75L16 9.5"/>',
    info: '<circle cx="12" cy="12" r="9" opacity="0.35"/><path d="M12 11v5.5M12 7.75v.01"/>',
    warning: '<path d="M12 4.5l8.5 14.5h-17z" opacity="0.35"/><path d="M12 10.5v3.75M12 16.9v.01"/>',
    error: '<circle cx="12" cy="12" r="9" opacity="0.35"/><path d="M9 9l6 6M15 9l-6 6"/>',
    loading: '<circle cx="12" cy="12" r="9" opacity="0.2"/><path d="M21 12a9 9 0 0 0-9-9"/>',
  };
  const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /**
   * Returns a spring from 0 to 1 as a CSS linear() easing and the time it is sampled over, so
   * CSS runs it and the toast needs no frame of script to arrive.
   *
   * @param {Object} s - mass, stiffness and damping.
   * @return {Object} time in seconds and the easing.
   */
  function springEasing(s) {
    const omega = Math.sqrt(Math.max(1, s.stiffness) / Math.max(0.05, s.mass));
    const zeta = Math.max(0.05, s.damping / (2 * Math.sqrt(Math.max(1, s.stiffness) * Math.max(0.05, s.mass))));
    const time = Math.min(3, Math.max(0.15, Math.log(500) / (Math.min(zeta, 1) * omega)));
    const at = (t) => {
      if (zeta < 1) {
        const wd = omega * Math.sqrt(1 - zeta * zeta);
        return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
      }
      return 1 - Math.exp(-omega * t) * (1 + omega * t);
    };
    const steps = 24;
    const points = [];
    for (let i = 0; i <= steps; i++) points.push(i === steps ? 1 : Number(at((time * i) / steps).toFixed(3)));
    return { time, easing: 'linear(' + points.join(',') + ')' };
  }

  /**
   * Returns the header frost's layers: each more blurred than the one before and begun a step
   * further in, so the blur grows from nothing instead of a blurred page fading in.
   *
   * @param {{left: number, right: number}} cut - How much of the frost the screen's edges cut (px).
   * @return {Array<Object>} blur and mask of each layer.
   */
  function hazeLayers(cut) {
    const n = Math.max(1, Math.round(TOAST_HAZE.layers));
    const squares = (n * (n + 1) * (2 * n + 1)) / 6;
    const most = Math.max(0, TOAST_BLUR * TOAST_HAZE.peak);
    const out = [];
    for (let i = 0; i < n; i++) {
      const at = (length, step, less) => ((Math.max(0, length) * step) / n - (less || 0)).toFixed(1) + 'px';
      const across = 'linear-gradient(to right, transparent ' + at(TOAST_HAZE.rampX, i, cut.left) + ', #000 ' + at(TOAST_HAZE.rampX, i + 1, cut.left) +
        ', #000 calc(100% - ' + at(TOAST_HAZE.rampX, i + 1, cut.right) + '), transparent calc(100% - ' + at(TOAST_HAZE.rampX, i, cut.right) + '))';
      const down = 'linear-gradient(to bottom, transparent ' + at(TOAST_HAZE.rampTop, i) + ', #000 ' + at(TOAST_HAZE.rampTop, i + 1) +
        ', #000 calc(100% - ' + at(TOAST_HAZE.rampBottom, i + 1) + '), transparent calc(100% - ' + at(TOAST_HAZE.rampBottom, i) + '))';
      out.push({ blur: 'blur(' + ((most * (i + 1)) / Math.sqrt(squares)).toFixed(2) + 'px)', mask: across + ', ' + down });
    }
    return out;
  }

  let toastUid = 0;
  let toaster = null;
  const toasterOptions = { side: 'top', align: 'end', offset: 16, maxVisible: 3, duration: 5000, title: '', labels: { less: 'Show less', clear: 'Clear' }, label: 'Notifications' };

  /**
   * Sets where the toaster stands and how it reads: side ('top' or 'bottom'), align ('start',
   * 'center' or 'end'), offset (px), maxVisible, duration (ms), title (the open list's name),
   * labels ({ less, clear }) and label (its accessible name).
   *
   * @param {Object} [options] - Any of them.
   * @return {Object} The options in force.
   */
  function configureToaster(options) {
    Object.assign(toasterOptions, options || {});
    if (options && options.labels) toasterOptions.labels = Object.assign({ less: 'Show less', clear: 'Clear' }, options.labels);
    if (toaster) toaster.place();
    return toasterOptions;
  }

  /**
   * Makes a word-or-icon face for a header button: the two lie one over the other and fade
   * through each other while the face's width follows the one shown.
   *
   * @param {string} word - The word.
   * @param {string} icon - The icon's SVG path data.
   * @return {Object} el, and show(isWord).
   */
  function toastFace(word, icon) {
    const face = document.createElement('span');
    face.className = 'glass-toaster__face';
    face.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon + '"/></svg>';
    const text = document.createElement('span');
    text.className = 'glass-toaster__word';
    text.setAttribute('aria-hidden', 'true');
    text.textContent = word;
    face.append(text);
    const show = (isWord) => {
      face.toggleAttribute('data-word', isWord);
      const w = isWord ? text.offsetWidth : face.firstElementChild.getBoundingClientRect().width;
      if (w > 0) face.style.setProperty('--glass-face-w', w + 'px');
    };
    return { el: face, show };
  }

  /**
   * Builds the toaster on first use: the region, its list and the open list's header.
   *
   * @return {Object} The toaster.
   */
  function getToaster() {
    if (toaster && toaster.region.isConnected) return toaster;
    const region = document.createElement('section');
    region.className = 'glass-toaster';
    region.tabIndex = -1;
    const list = document.createElement('ol');
    list.className = 'glass-toaster__list';
    list.setAttribute('aria-live', 'polite');
    region.append(list);

    const head = document.createElement('div');
    head.className = 'glass-toaster__head';
    head.inert = true;
    const haze = document.createElement('span');
    haze.className = 'glass-toaster__haze';
    haze.setAttribute('aria-hidden', 'true');
    const row = document.createElement('div');
    row.className = 'glass-toaster__row';
    const name = document.createElement('span');
    name.className = 'glass-toaster__name';
    const less = document.createElement('button');
    less.type = 'button';
    less.className = 'glass-toaster__button';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'glass-toaster__button';
    row.append(name, less, clear);
    head.append(haze, row);
    region.append(head);
    document.body.append(region);
    if (region.showPopover) {
      region.setAttribute('popover', 'manual');
      try { region.showPopover(); } catch (e) { /* not in the top layer: it stands fixed all the same */ }
    }

    const t = {
      region, list, head, items: [], queue: [], listed: false, hovered: false, focused: false,
      lessFace: null, clearFace: null, clearing: false,
    };

    /** Writes where the region stands, its name and its header's words. */
    t.place = () => {
      const o = toasterOptions;
      const edge = Math.max(0, o.offset) + 'px';
      region.dataset.side = o.side === 'bottom' ? 'bottom' : 'top';
      region.setAttribute('aria-label', o.label);
      const s = region.style;
      s.inset = 'auto';
      s.translate = '';
      if (o.side === 'bottom') s.bottom = 'calc(env(safe-area-inset-bottom, 0px) + ' + edge + ')';
      else s.top = 'calc(env(safe-area-inset-top, 0px) + ' + edge + ')';
      if (o.align === 'center') { s.left = '50%'; s.translate = '-50% 0'; }
      else if (o.align === 'start') s.insetInlineStart = 'calc(env(safe-area-inset-left, 0px) + ' + edge + ')';
      else s.insetInlineEnd = 'calc(env(safe-area-inset-right, 0px) + ' + edge + ')';
      name.textContent = o.title || '';
      less.setAttribute('aria-label', o.labels.less);
      clear.setAttribute('aria-label', o.labels.clear);
      const up = o.side === 'bottom' ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6';
      less.replaceChildren();
      clear.replaceChildren();
      t.lessFace = toastFace(o.labels.less, up);
      t.clearFace = toastFace(o.labels.clear, 'M6 6l12 12M18 6L6 18');
      less.append(t.lessFace.el);
      clear.append(t.clearFace.el);
      t.reach(t.clearing);
      t.haze();
    };

    /** Writes the header frost, cut where the screen ends. */
    t.haze = () => {
      const box = region.getBoundingClientRect();
      const cut = {
        left: Math.max(0, Math.ceil(TOAST_HAZE.x - box.left)),
        right: Math.max(0, Math.ceil(TOAST_HAZE.x - (html.clientWidth - box.right))),
      };
      haze.style.inset = -TOAST_HAZE.top + 'px ' + (cut.right - TOAST_HAZE.x) + 'px ' + -TOAST_HAZE.bottom + 'px ' + (cut.left - TOAST_HAZE.x) + 'px';
      haze.replaceChildren(...hazeLayers(cut).map((layer) => {
        const span = document.createElement('span');
        span.style.backdropFilter = layer.blur;
        span.style.webkitBackdropFilter = layer.blur;
        span.style.maskImage = layer.mask;
        span.style.webkitMaskImage = layer.mask;
        return span;
      }));
    };

    /**
     * Turns the header's buttons: the clear button opens into its word while reached for, and
     * the other folds into its arrow.
     *
     * @param {boolean} on - Whether the clear button is reached for.
     */
    t.reach = (on) => {
      t.clearing = on;
      less.style.setProperty('--glass-toast-pad', on ? '10px' : '14px');
      clear.style.setProperty('--glass-toast-pad', on ? '14px' : '10px');
      if (t.lessFace) t.lessFace.show(!on);
      if (t.clearFace) t.clearFace.show(on);
    };
    clear.addEventListener('pointerenter', () => t.reach(true));
    clear.addEventListener('pointerleave', () => t.reach(false));
    clear.addEventListener('focus', () => { if (clear.matches(':focus-visible')) t.reach(true); });
    clear.addEventListener('blur', () => t.reach(false));
    less.addEventListener('click', () => { t.listed = false; t.layout(); });
    clear.addEventListener('click', () => dismissToast());

    /** Lays the stack out: the measures the CSS mixes from pile to list. */
    t.layout = () => {
      const staying = t.items.filter((item) => !item.ending);
      const count = staying.length;
      if (count < 2) t.listed = false;
      const open = t.listed && count > 1;
      let offset = 0;
      staying.forEach((item, i) => {
        const el = item.el;
        const h = item.height;
        el.style.setProperty('--toast-index', i);
        el.style.setProperty('--toast-offset', offset + 'px');
        el.style.setProperty('--toast-height', h + 'px');
        el.toggleAttribute('data-front', i === 0);
        offset += h;
      });
      const front = staying[0] ? staying[0].height : 0;
      const rs = region.style;
      rs.setProperty('--toast-front-height', front + 'px');
      rs.setProperty('--toast-count', Math.max(count, 1));
      rs.setProperty('--toast-stack-height', offset + 'px');
      rs.setProperty('--glass-toast-gap', TOAST_GAP + 'px');
      rs.setProperty('--glass-toast-open', open ? 1 : 0);
      rs.setProperty('--glass-toast-head', open ? TOAST_HEAD + 'px' : '0px');
      rs.setProperty('--glass-toast-behind', open ? 'visible' : 'hidden');
      region.toggleAttribute('data-listed', open);
      const shown = open && count > 1;
      head.toggleAttribute('data-shown', shown);
      head.inert = !shown;
      if (!shown && t.clearing) t.reach(false);
      region.toggleAttribute('data-empty', t.items.length === 0);
      t.timers();
    };

    /** Runs the toasts' timers, or holds them while the stack is pointed at, focused or hidden. */
    t.timers = () => {
      const hold = t.hovered || t.focused || document.hidden;
      t.items.forEach((item) => {
        if (item.ending || !isFinite(item.duration)) return;
        if (hold) {
          if (item.timer) {
            global.clearTimeout(item.timer);
            item.timer = 0;
            item.left -= performance.now() - item.since;
          }
        } else if (!item.timer) {
          item.since = performance.now();
          item.timer = global.setTimeout(() => dismissToast(item.id), Math.max(0, item.left));
        }
      });
    };

    region.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { t.hovered = true; t.timers(); } });
    region.addEventListener('pointerleave', () => { t.hovered = false; t.timers(); });
    region.addEventListener('focusin', (e) => {
      t.focused = true;
      t.timers();
      // The keyboard's focus coming in opens the pile: the toasts behind the newest can then be reached.
      if (!t.listed && t.items.length > 1 && e.target.matches(':focus-visible')) { t.listed = true; t.layout(); }
    });
    region.addEventListener('focusout', (e) => {
      if (region.contains(e.relatedTarget)) return;
      t.focused = false;
      t.timers();
    });
    // A press on the pile opens it: on a toast, not on one of its buttons, and not at the end of a swipe.
    let down = { x: 0, y: 0 };
    region.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    region.addEventListener('click', (e) => {
      if (t.listed || t.items.filter((item) => !item.ending).length < 2) return;
      if (e.target.closest('button, a, input, textarea, select') || !e.target.closest('.glass-toast')) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      t.listed = true;
      t.layout();
    });
    region.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const item = t.items.find((it) => it.el.contains(document.activeElement)) || t.items.find((it) => !it.ending);
      if (item) dismissToast(item.id);
    });
    document.addEventListener('visibilitychange', () => t.timers());
    global.addEventListener('resize', () => t.haze());
    toaster = t;
    t.place();
    return t;
  }

  // F6 brings the keyboard to the toasts.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'F6' || !toaster || !toaster.items.length) return;
    e.preventDefault();
    const front = toaster.items.find((item) => !item.ending);
    (front ? front.el : toaster.region).focus();
  });

  /**
   * Fills a toast's content: its type's icon, its title and description, and its buttons.
   *
   * @param {Object} item - The toast.
   */
  function paintToast(item) {
    const el = item.el;
    if (item.type) el.dataset.type = item.type;
    else delete el.dataset.type;
    el.setAttribute('role', item.type === 'error' ? 'alert' : 'status');
    const content = el.querySelector('.glass-toast__content');
    content.replaceChildren();
    if (item.icon !== null && (item.icon || TOAST_ICONS[item.type])) {
      if (item.icon instanceof Node) content.append(item.icon);
      else {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('class', 'glass-toast__icon');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        if (item.type === 'loading') svg.setAttribute('data-glass-spin', '');
        svg.innerHTML = item.icon || TOAST_ICONS[item.type];
        content.append(svg);
      }
    }
    const text = document.createElement('div');
    text.className = 'glass-toast__text';
    const title = document.createElement('div');
    title.className = 'glass-toast__title';
    title.textContent = item.title;
    text.append(title);
    if (item.description) {
      const description = document.createElement('div');
      description.className = 'glass-toast__description';
      description.textContent = item.description;
      text.append(description);
    }
    content.append(text);
    if (item.cancel) {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'glass-toast__cancel';
      cancel.textContent = item.cancel.label;
      cancel.addEventListener('click', () => {
        Promise.resolve(item.cancel.onCancel && item.cancel.onCancel()).finally(() => dismissToast(item.id));
      });
      content.append(cancel);
    }
    if (item.action) {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'glass-toast__action';
      action.textContent = item.action.label;
      action.addEventListener('click', () => {
        const result = item.action.onAction && item.action.onAction();
        // A promise keeps the toast open and the button pending until it settles.
        if (result && typeof result.then === 'function') {
          action.setAttribute('data-pending', '');
          action.disabled = true;
          result.then(() => dismissToast(item.id), () => { action.removeAttribute('data-pending'); action.disabled = false; });
        } else dismissToast(item.id);
      });
      content.append(action);
    }
  }

  /**
   * Measures a toast's own height: what it says, with its padding.
   *
   * @param {Object} item - The toast.
   * @return {number} Its height in px.
   */
  function measureToast(item) {
    const body = item.el.querySelector('.glass-toast__body');
    const content = item.el.querySelector('.glass-toast__content');
    const cs = getComputedStyle(body);
    return Math.ceil(content.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
  }

  /**
   * Lets a toast be swiped away: sideways, or towards the edge it stands at.
   *
   * @param {Object} item - The toast.
   * @param {Object} t - The toaster.
   */
  function swipeToast(item, t) {
    const el = item.el;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, a') || item.ending) return;
      const x0 = e.clientX;
      const y0 = e.clientY;
      const t0 = performance.now();
      let axis = '';
      const up = t.region.dataset.side === 'top' ? -1 : 1;
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - x0;
        const dy = ev.clientY - y0;
        if (!axis && Math.hypot(dx, dy) > 4) {
          axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          el.setAttribute('data-swiping', '');
          try { el.setPointerCapture(e.pointerId); } catch (err) { /* already released */ }
        }
        if (axis === 'x') el.style.setProperty('--toast-swipe-x', dx + 'px');
        // Towards the edge freely; away from it, against a rubber band.
        if (axis === 'y') el.style.setProperty('--toast-swipe-y', (dy * up > 0 ? dy : rubberBand(dy, 12)) + 'px');
      };
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', end);
        el.removeEventListener('pointercancel', end);
        el.removeAttribute('data-swiping');
        const dx = ev.clientX - x0;
        const dy = ev.clientY - y0;
        const speed = (axis === 'x' ? Math.abs(dx) : Math.abs(dy)) / Math.max(1, performance.now() - t0);
        const far = axis === 'x' ? Math.abs(dx) : dy * up;
        if (axis && ev.type === 'pointerup' && (far > TOAST_SWIPE.distance || (speed > TOAST_SWIPE.speed && far > 8))) {
          el.dataset.swipeDirection = axis === 'x' ? (dx > 0 ? 'right' : 'left') : up < 0 ? 'up' : 'down';
          dismissToast(item.id);
        } else {
          el.style.removeProperty('--toast-swipe-x');
          el.style.removeProperty('--toast-swipe-y');
        }
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    });
  }

  /**
   * Shows a queued toast: it is laid out behind nothing, then fades up and grows on a spring.
   *
   * @param {Object} item - The toast.
   * @param {Object} t - The toaster.
   */
  function mountToast(item, t) {
    const el = document.createElement('li');
    el.className = 'glass-toast';
    el.tabIndex = 0;
    el.setAttribute('aria-atomic', 'true');
    el.innerHTML = '<div class="glass-toast__body"><div class="glass-toast__content"></div></div>' +
      '<button class="glass-toast__close" type="button" aria-label="Close">' + CROSS + '</button>';
    item.el = el;
    paintToast(item);
    el.querySelector('.glass-toast__close').addEventListener('click', () => dismissToast(item.id));
    const spring = springEasing(TOAST_ARRIVE);
    el.style.setProperty('--glass-toast-from', String(TOAST_ARRIVE.from));
    el.style.setProperty('--glass-toast-time', spring.time.toFixed(3) + 's');
    el.style.setProperty('--glass-toast-spring', spring.easing);
    el.style.setProperty('--glass-toast-wait', '0ms');
    el.style.setProperty('--glass-toast-leave', TOAST_LEAVE.time + 's');
    el.style.setProperty('--glass-toast-leave-blur', TOAST_LEAVE.blur + 'px');
    el.style.setProperty('--glass-toast-leave-scale', String(TOAST_LEAVE.scale));
    el.setAttribute('data-starting', '');
    t.list.prepend(el);
    item.height = measureToast(item);
    t.items.unshift(item);
    swipeToast(item, t);
    t.layout();
    // The next frame it arrives: its starting look goes and the spring runs.
    global.requestAnimationFrame(() => global.requestAnimationFrame(() => {
      el.setAttribute('data-arriving', '');
      el.removeAttribute('data-starting');
      global.setTimeout(() => el.removeAttribute('data-arriving'), spring.time * 1000 + 50);
    }));
    if (global.ResizeObserver) {
      new ResizeObserver(() => {
        const h = measureToast(item);
        if (h > 0 && h !== item.height && !item.ending) { item.height = h; t.layout(); }
      }).observe(el.querySelector('.glass-toast__content'));
    }
  }

  /** Brings queued toasts in while there is room. */
  function fillToaster() {
    const t = getToaster();
    while (t.queue.length && t.items.filter((item) => !item.ending).length < Math.max(1, toasterOptions.maxVisible)) {
      mountToast(t.queue.shift(), t);
    }
  }

  /**
   * Shows a toast, or updates the one with the same id.
   *
   * @param {string} title - What it says.
   * @param {Object} [options] - description, type, icon (SVG markup or a node; null for none),
   *     action { label, onAction }, cancel { label, onCancel }, duration (ms) and id.
   * @return {string|number} The toast's id.
   */
  function toast(title, options) {
    const o = options || {};
    const t = getToaster();
    const id = o.id !== undefined ? o.id : ++toastUid;
    const type = TOAST_TYPES.includes(o.type) ? o.type : '';
    const duration = o.duration !== undefined ? o.duration : type === 'loading' ? Infinity : toasterOptions.duration;
    const existing = t.items.find((item) => item.id === id && !item.ending) || t.queue.find((item) => item.id === id);
    if (existing) {
      Object.assign(existing, { title: String(title), description: o.description || '', type, icon: o.icon, action: o.action, cancel: o.cancel, duration, left: duration });
      if (existing.el) {
        paintToast(existing);
        if (existing.timer) global.clearTimeout(existing.timer);
        existing.timer = 0;
        t.layout();
      }
      return id;
    }
    t.queue.push({ id, title: String(title), description: o.description || '', type, icon: o.icon, action: o.action, cancel: o.cancel, duration, left: duration, timer: 0, since: 0, ending: false });
    fillToaster();
    return id;
  }

  /**
   * Sends a toast away where it stands, or every toast.
   *
   * @param {string|number} [id] - The toast; left out, all of them.
   */
  function dismissToast(id) {
    if (!toaster) return;
    const t = toaster;
    if (id === undefined) t.queue.length = 0;
    else t.queue = t.queue.filter((item) => item.id !== id);
    t.items.filter((item) => !item.ending && (id === undefined || item.id === id)).forEach((item) => {
      // It keeps the place it had while the others close up.
      const el = item.el;
      ['--toast-index', '--toast-offset'].forEach((p) => el.style.setProperty(p.replace('--toast', '--glass-toast'), el.style.getPropertyValue(p)));
      el.style.setProperty('--glass-toast-count', t.region.style.getPropertyValue('--toast-count'));
      el.style.setProperty('--glass-toast-stack', t.region.style.getPropertyValue('--toast-stack-height'));
      item.ending = true;
      global.clearTimeout(item.timer);
      const focused = el.contains(document.activeElement);
      el.setAttribute('data-ending', '');
      el.removeAttribute('data-arriving');
      el.inert = true;
      global.setTimeout(() => {
        el.remove();
        t.items = t.items.filter((other) => other !== item);
        t.layout();
        fillToaster();
      }, 320);
      if (focused) {
        const next = t.items.find((other) => !other.ending);
        (next ? next.el : t.region).focus({ preventScroll: true });
      }
    });
    t.layout();
    fillToaster();
  }

  // The types, the dismissal and a promise's three messages hang off toast() itself.
  toast.success = (title, o) => toast(title, Object.assign({}, o, { type: 'success' }));
  toast.info = (title, o) => toast(title, Object.assign({}, o, { type: 'info' }));
  toast.warning = (title, o) => toast(title, Object.assign({}, o, { type: 'warning' }));
  toast.error = (title, o) => toast(title, Object.assign({}, o, { type: 'error' }));
  toast.loading = (title, o) => toast(title, Object.assign({}, o, { type: 'loading' }));
  toast.dismiss = dismissToast;
  /**
   * Shows a loading toast for a promise, then its success or its error in the same place.
   *
   * @param {Promise} promise - What runs.
   * @param {Object} messages - loading, success and error: text, or a function of the result.
   * @return {Promise} The promise.
   */
  toast.promise = (promise, messages) => {
    const m = messages || {};
    const id = toast(m.loading || 'Loading…', { type: 'loading' });
    const say = (what, value, fallback) => (typeof what === 'function' ? what(value) : what || fallback);
    Promise.resolve(promise).then(
      (value) => toast(say(m.success, value, 'Done'), { id, type: 'success' }),
      (error) => toast(say(m.error, error, 'Something went wrong'), { id, type: 'error' }),
    );
    return promise;
  };

  C.expose('toast', toast);
  C.expose('toaster', configureToaster);
})(typeof window !== 'undefined' ? window : this);

/**
 * Search: a field that looks in layers, buds them off as droplets
 * and grows into its results.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { blockers, liquidMotion, spring, aim, stepSpring, settled, clamp01, lerp, smoothstep,
    GOO_CELL, roundRect, melt, createGoo, paintGoo } = C;

  /* ── Search ──
   *
   * Ported from Liquid Glass UI's GlassSearch and the budding of its glass (BUD, SPRINGS.bud* in
   * engine.ts, glass-layer.tsx). MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen.
   * https://github.com/bilalgursen/liquid-glass
   * The original draws the field and its droplets in WebGL; here the field's glass hands over to
   * a __goo element masked to the same melted outline while the droplets move.
   */

  /** The field's own timing and measures, as in the original's SEARCH. */
  const SEARCH = {
    height: 48,
    droplets: 4,
    gap: 8,
    bodyMin: 120,
    opening: { mass: 7, stiffness: 586, damping: 132 },
    closing: { mass: 4, stiffness: 307, damping: 132 },
    meltMs: 91,
    rowMs: 500,
    rowBackMs: 248,
    flowSpeed: 44,
    flowGap: 40,
    arriveMs: 149,
    arriveScale: 1.1,
  };
  /** A row of droplets budding off the field's end, as in the original's BUD. */
  const BUD = { wait: 0.117, lead: 0.05, stagger: 0.02, from: 0.5, seed: 0.35, grown: 0.55, grownStep: 0.05, overshoot: 0.06, softness: 0.26 };
  /** The body pulling back, a droplet on its way out, and all of it going back in (budBody, budOut, budIn). */
  const BUD_BODY = { w: 9, z: 0.6 };
  const BUD_OUT = { w: 10.8, z: 0.75 };
  const BUD_IN = { w: 31.46, z: 1 };
  const SEARCH_LENS = '<svg class="glass-search__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  let searchUid = 0;

  /**
   * Turns a spring given by mass, stiffness and damping into the engine's frequency and ratio.
   *
   * @param {Object} s - mass, stiffness and damping.
   * @return {Object} Angular frequency w and damping ratio z.
   */
  function massSpring(s) {
    const m = Math.max(0.05, s.mass);
    const k = Math.max(1, s.stiffness);
    return { w: Math.sqrt(k / m), z: Math.max(0.05, s.damping) / (2 * Math.sqrt(k * m)) };
  }

  /**
   * Folds text for matching: no case and no accents (ç = c, İ = i).
   *
   * @param {string} text - The text.
   * @return {string} The folded text.
   */
  function fold(text) {
    return String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase();
  }

  /**
   * Scores how well a result answers what was typed: the start of the label counts most, then
   * the start of a word, then anywhere, then a keyword.
   *
   * @param {Object} item - The result.
   * @param {string} typed - What was typed, folded.
   * @return {number} 0 when it does not match at all.
   */
  function rankItem(item, typed) {
    if (!typed) return 1;
    const text = fold(item.label);
    if (text.startsWith(typed)) return 5;
    if (text.split(/[\s\-_./]+/).some((word) => word.startsWith(typed))) return 4;
    if (text.includes(typed)) return 3;
    if (item.keywords && item.keywords.some((word) => fold(word).includes(typed))) return 2;
    return 0;
  }

  /**
   * Makes a copy of an icon given as SVG markup or as a node.
   *
   * @param {string|Node} [icon] - The icon.
   * @return {?Node} Its copy, or null.
   */
  function iconOf(icon) {
    if (!icon) return null;
    if (icon instanceof Node) return icon.cloneNode(true);
    const t = document.createElement('template');
    t.innerHTML = String(icon).trim();
    return t.content;
  }

  /**
   * Makes a small element of a given class, with optional text.
   *
   * @param {string} tag - The tag name.
   * @param {string} className - Its class.
   * @param {string} [text] - Its text.
   * @return {HTMLElement} The element.
   */
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * Turns a .glass-search into a field that looks in several layers at once and opens into its
   * results; its layers bud off its end as droplets while it waits empty.
   *
   * @param {HTMLElement} el - The .glass-search, with its __field, __row and __input.
   * @param {Object} [options] - layers ([{ value, label, icon, items, search }]), onAction(item,
   *     layer), onQueryChange(query), defaultLayer, onLayerChange(layer), layersAfter (ms, 2000),
   *     arrive (boolean), empty (text, 'No results'), limit (50).
   * @return {?Object} The field: clear(), pick(layer) and focus(); null without its parts.
   */
  function search(el, options) {
    if (!el) return null;
    if (el.__glassSearch) return el.__glassSearch;
    const field = el.querySelector('.glass-search__field');
    const row = el.querySelector('.glass-search__row');
    const input = el.querySelector('.glass-search__input');
    if (!field || !row || !input) return null;
    const o = Object.assign({ layers: [], layersAfter: 2000, arrive: false, empty: 'No results', limit: 50, defaultLayer: null }, options);
    const layers = o.layers || [];
    // The field's height at rest: the shared control height, read from the page.
    const H = parseFloat(getComputedStyle(el).getPropertyValue('--glass-control-height')) || SEARCH.height;
    const uid = 'glass-search-' + (++searchUid);
    el.classList.add('is-enhanced');

    // The parts the field grows: what cuts the results, the text's room, the results, the droplets.
    const clip = make('div', 'glass-search__clip');
    field.insertBefore(clip, row);
    clip.append(row);
    if (!row.querySelector('.glass-search__icon')) row.insertAdjacentHTML('afterbegin', SEARCH_LENS);
    const room = make('div', 'glass-search__room');
    input.replaceWith(room);
    room.append(input);
    const placeholder = input.getAttribute('placeholder') || '';
    const shade = make('span', 'glass-search__placeholder');
    shade.setAttribute('aria-hidden', 'true');
    const sizer = make('span', 'glass-search__sizer', placeholder);
    const completion = make('span', 'glass-search__completion');
    completion.setAttribute('aria-hidden', 'true');
    room.append(shade, completion);
    const chosenPill = make('button', 'glass-search__pick');
    chosenPill.type = 'button';
    chosenPill.setAttribute('aria-pressed', 'true');
    chosenPill.hidden = true;
    row.insertBefore(chosenPill, room);
    const topIcon = make('span', 'glass-search__top');
    topIcon.setAttribute('aria-hidden', 'true');
    topIcon.hidden = true;
    row.append(topIcon);
    const results = make('div', 'glass-search__results');
    const line = make('div', 'glass-search__line');
    line.setAttribute('aria-hidden', 'true');
    line.hidden = true;
    const chipRow = make('div', 'glass-search__chips');
    chipRow.hidden = true;
    const list = make('div', 'glass-search__list');
    list.id = uid + '-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', input.getAttribute('aria-label') || 'Results');
    const emptyNote = make('div', 'glass-search__empty', o.empty);
    emptyNote.hidden = true;
    const status = make('div', 'glass-search__status');
    status.setAttribute('role', 'status');
    results.append(line, chipRow, list, emptyNote);
    clip.append(results);
    el.append(status);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('enterkeyhint', 'search');
    input.spellcheck = false;
    if (o.arrive) {
      el.setAttribute('data-glass-arrive', '');
      el.style.setProperty('--glass-search-from', String(SEARCH.arriveScale));
      el.style.setProperty('--glass-search-ms', SEARCH.arriveMs + 'ms');
    }

    let query = input.value || '';
    let layer = o.defaultLayer;
    let revision = 0;
    let remote = {};
    let waiting = 0;
    let asking = null;
    let rows = [];
    let top = null;
    let rest = '';
    let highlight = -1;
    let open = false;
    let leaving = false;
    let focused = false;
    let hovered = false;
    let apart = false;
    let melting = false;
    let restTimer = 0;
    let meltTimer = 0;
    let drops = [];
    let buttons = [];

    const chosen = () => layers.find((l) => l.value === layer) || null;
    const active = () => query !== '' || chosen() !== null;
    const blocked = () => blockers.some((m) => m.matches);

    /** Asks the layers that answer later, and forgets what an earlier question asked. */
    function ask() {
      if (asking) asking.abort();
      asking = null;
      waiting = 0;
      if (!active()) {
        remote = {};
        return;
      }
      const asked = layers.filter((l) => l.search && (!layer || l.value === layer));
      if (!asked.length) return;
      const abort = new AbortController();
      asking = abort;
      waiting = asked.length;
      const q = query;
      asked.forEach((l) => {
        Promise.resolve()
          .then(() => l.search(q, abort.signal))
          .then((items) => { if (asking === abort) remote[l.value] = items || []; }, () => {})
          .finally(() => {
            if (asking !== abort) return;
            waiting--;
            update();
          });
      });
    }

    /**
     * Gathers and ranks what every layer (or the chosen one) has for what is typed.
     *
     * @return {Object} rows (best first) and answered (the layers that had something).
     */
    function collect() {
      if (!active()) return { rows: [], answered: new Set() };
      const typed = fold(query.trim());
      const only = chosen();
      const seen = new Set();
      const found = [];
      layers.forEach((l) => {
        if (only && l !== only) return;
        const own = (l.items || []).map((item) => ({ item, score: rankItem(item, typed) }));
        // A layer that searched for itself has matched already: its results are only ranked.
        const sent = (remote[l.value] || []).map((item) => ({ item, score: Math.max(1, rankItem(item, typed)) }));
        own.concat(sent).forEach(({ item, score }) => {
          const key = l.value + ':' + item.value;
          if (score <= 0 || seen.has(key)) return;
          seen.add(key);
          found.push({ key, item, layer: l, score });
        });
      });
      // The best first; equals keep the layers' order (the sort is stable).
      found.sort((a, b) => b.score - a.score);
      return { rows: found.slice(0, Math.max(1, o.limit)), answered: new Set(found.map((r) => r.layer)) };
    }

    /**
     * Builds a pill that names a layer: the chosen one in the field, or a chip under it.
     *
     * @param {HTMLButtonElement} button - The button to fill.
     * @param {Object} l - The layer.
     */
    function fillPill(button, l) {
      button.replaceChildren();
      const icon = iconOf(l.icon);
      if (icon) button.append(icon);
      button.append(l.label);
    }

    /** Writes the list's options, and its highlight. */
    function paintRows() {
      const root = !chosen();
      list.replaceChildren(...rows.map((r, i) => {
        const option = make('div', 'glass-search__option');
        option.id = uid + '-' + i;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(i === highlight));
        if (r.item.disabled) option.setAttribute('aria-disabled', 'true');
        const icon = make('span', 'glass-search__option-icon');
        icon.setAttribute('aria-hidden', 'true');
        const glyph = iconOf(r.item.icon || r.layer.icon);
        if (glyph) icon.append(glyph);
        const text = make('span', 'glass-search__option-text');
        text.append(make('span', 'glass-search__option-label', r.item.label));
        if (r.item.description) text.append(make('span', 'glass-search__option-description', r.item.description));
        option.append(icon, text);
        if (root) option.append(make('span', 'glass-search__option-layer', r.layer.label));
        option.addEventListener('pointermove', () => setHighlight(i));
        option.addEventListener('mousedown', (e) => e.preventDefault());
        option.addEventListener('click', () => choose(i));
        return option;
      }));
      list.classList.toggle('has-rows', rows.length > 0);
      setHighlight(highlight);
    }

    /**
     * Moves the highlight to a result.
     *
     * @param {number} i - The result's index, or -1 for none.
     */
    function setHighlight(i) {
      highlight = i;
      [...list.children].forEach((option, j) => option.setAttribute('aria-selected', String(j === i)));
      const current = list.children[i];
      if (current && open) {
        input.setAttribute('aria-activedescendant', current.id);
        // Only the list scrolls: scrollIntoView would also scroll what cuts the results.
        if (current.offsetTop < list.scrollTop) list.scrollTop = current.offsetTop - 6;
        else if (current.offsetTop + current.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = current.offsetTop + current.offsetHeight - list.clientHeight + 6;
      } else input.removeAttribute('aria-activedescendant');
    }

    /** Draws the placeholder: still while it fits, flowing without end while it does not. */
    function paintPlaceholder() {
      shade.replaceChildren(sizer);
      shade.classList.remove('is-flowing');
      if (query || !placeholder) return;
      const flow = sizer.offsetWidth > room.clientWidth + 0.5 ? sizer.offsetWidth : 0;
      if (!flow) {
        shade.append(placeholder);
        return;
      }
      shade.classList.add('is-flowing');
      const strip = make('span', 'glass-search__flow');
      strip.style.setProperty('--glass-search-flow', ((flow + SEARCH.flowGap) / SEARCH.flowSpeed).toFixed(2) + 's');
      for (let i = 0; i < 2; i++) {
        const copy = make('span', '', placeholder);
        copy.style.paddingRight = SEARCH.flowGap + 'px';
        strip.append(copy);
      }
      shade.append(strip);
    }

    /** Brings the page up to date with what is typed, the chosen layer and what has answered. */
    function update() {
      const found = collect();
      const only = chosen();
      const chips = only ? [] : layers.filter((l) => found.answered.has(l));
      const loading = waiting > 0;
      const nowOpen = active() && (found.rows.length > 0 || !loading);
      if (nowOpen) {
        leaving = false;
        const before = rows.length ? rows[highlight] && rows[highlight].key : null;
        rows = found.rows;
        const kept = rows.findIndex((r) => r.key === before);
        highlight = kept >= 0 ? kept : rows.findIndex((r) => !r.item.disabled);
        paintRows();
        chipRow.replaceChildren(...chips.map((l) => {
          const chip = make('button', 'glass-search__pick');
          chip.type = 'button';
          chip.setAttribute('aria-pressed', 'false');
          fillPill(chip, l);
          chip.addEventListener('click', () => pick(l.value));
          return chip;
        }));
        chipRow.hidden = chips.length < 2;
        emptyNote.hidden = loading || rows.length > 0;
        list.inert = false;
        list.removeAttribute('aria-hidden');
        line.hidden = false;
        status.textContent = rows.length ? rows.length + (rows.length === 1 ? ' result' : ' results') : o.empty;
      } else if (open) {
        // Closing, the results stay in the glass until it has shut over them: the edge cuts them.
        leaving = true;
        list.inert = true;
        list.setAttribute('aria-hidden', 'true');
        chipRow.inert = true;
        emptyNote.hidden = true;
        status.textContent = '';
      }
      chipRow.inert = !nowOpen;
      open = nowOpen;
      el.classList.toggle('is-open', open);
      el.classList.toggle('is-leaving', leaving && !open);
      input.setAttribute('aria-expanded', String(open));
      if (!open) input.removeAttribute('aria-activedescendant');

      // The best match completes what is typed, when it begins with it.
      top = open ? rows[0] || null : null;
      rest = top && query && query.length < 32 && top.item.label.length > query.length && fold(top.item.label.slice(0, query.length)) === fold(query) ? top.item.label.slice(query.length) : '';
      completion.replaceChildren();
      if (rest) {
        completion.append(make('span', 'glass-search__typed', query), make('span', 'glass-search__rest', rest), make('span', 'glass-search__from', ' \u2013 ' + top.layer.label));
      }
      topIcon.replaceChildren();
      const glyph = top && !melting ? iconOf(top.item.icon || top.layer.icon) : null;
      if (glyph) topIcon.append(glyph);
      topIcon.hidden = !glyph;
      chosenPill.hidden = !only;
      if (only) {
        fillPill(chosenPill, only);
        chosenPill.setAttribute('aria-label', only.label);
      }
      paintPlaceholder();
      wait();
      grow();
    }

    /**
     * Types into the field: what was typed changes, and so does what it finds.
     *
     * @param {string} next - The new text.
     */
    function type(next) {
      revision++;
      query = next;
      // New text, new list: the highlight goes back to the best match.
      highlight = -1;
      if (input.value !== next) input.value = next;
      if (o.onQueryChange) o.onQueryChange(next);
      ask();
      update();
    }

    /**
     * Narrows the search to one layer, or lets it go.
     *
     * @param {?string} next - The layer's value, or null for every layer.
     */
    function pick(next) {
      revision++;
      layer = next;
      highlight = -1;
      if (o.onLayerChange) o.onLayerChange(next);
      input.focus();
      ask();
      update();
    }

    /**
     * Runs a result's action; once it has settled, the field empties.
     *
     * @param {number} i - The result's index.
     */
    function choose(i) {
      const r = rows[i];
      if (!r || r.item.disabled || !open) return;
      const selected = ++revision;
      const result = o.onAction ? o.onAction(r.item, r.layer) : undefined;
      const option = list.children[i];
      if (result && typeof result.then === 'function' && option) option.setAttribute('data-pending', '');
      Promise.resolve(result).then(() => { if (selected === revision) type(''); }, () => { if (option) option.removeAttribute('data-pending'); });
    }

    /* The field's height: it grows into its results on a spring once the droplets are back in. */
    const tall = spring(H, massSpring(SEARCH.opening));
    let tallFrame = 0;
    let tallAt = 0;

    /**
     * Lands the field's height on a goal at once.
     *
     * @param {number} goal - The height in px.
     */
    function land(goal) {
      tall.x = goal;
      tall.v = 0;
      tall.to = goal;
      field.style.height = clip.style.height = goal + 'px';
      if (el.classList.contains('is-melting')) drawBuds();
      if (!open && leaving) finishLeaving();
    }

    /** Sets the field's height where its spring is, or lands it on its goal. */
    function grow() {
      const goal = H + (open && !melting ? results.offsetHeight : 0);
      if (goal === tall.to && (tallFrame || Math.abs(tall.x - goal) < 0.5)) return;
      if (!liquidMotion()) { land(goal); return; }
      // Already open and at rest: a new count of results gives the field its new height at once.
      if (open && Math.abs(tall.v) <= 0.5 && tall.x > H + 0.5 && !tallFrame) { land(goal); return; }
      aim(tall, goal, massSpring(open ? SEARCH.opening : SEARCH.closing));
      if (tallFrame) return;
      tallAt = 0;
      const tick = (now) => {
        const dt = tallAt ? Math.min((now - tallAt) / 1000, 1 / 30) : 1 / 60;
        tallAt = now;
        stepSpring(tall, dt);
        // What cuts the results stays a frame behind the glass, so they never show past it.
        clip.style.height = field.style.height;
        // A swing past the shut field is held just short of it: the field never thins to a line.
        field.style.height = Math.max(H * 0.85, tall.x).toFixed(2) + 'px';
        // While the droplets are still going in, their body follows the field's height.
        if (el.classList.contains('is-melting')) drawBuds();
        if (Math.abs(tall.x - tall.to) < 0.3 && Math.abs(tall.v) < 2) {
          tallFrame = 0;
          land(tall.to);
          return;
        }
        tallFrame = global.requestAnimationFrame(tick);
      };
      tallFrame = global.requestAnimationFrame(tick);
    }

    /** Lets the results it kept go, once the glass has shut over them. */
    function finishLeaving() {
      leaving = false;
      el.classList.remove('is-leaving');
      list.replaceChildren();
      chipRow.replaceChildren();
      chipRow.hidden = true;
      line.hidden = true;
      list.classList.remove('has-rows');
      rows = [];
    }

    if (global.ResizeObserver) {
      new ResizeObserver(() => { if (open) grow(); }).observe(results);
      new ResizeObserver(() => { layout(); paintPlaceholder(); }).observe(field);
    }

    /* ── The droplets ── */

    const body = spring(0, BUD_IN);
    const buds = [];
    let budClock = 0;
    let closing = 1;
    let budFrame = 0;
    let budAt = 0;
    let goo = null;

    /** Builds a droplet for each layer that fits beside the room the field keeps to type in. */
    function layout() {
      const width = field.offsetWidth;
      const fit = Math.min(SEARCH.droplets, Math.floor((width - SEARCH.bodyMin) / (H + SEARCH.gap)));
      const next = layers.length > 1 && fit > 1 ? layers.slice(0, fit) : [];
      if (next.length === drops.length && next.every((l, i) => l === drops[i])) return;
      buttons.forEach((b) => b.remove());
      drops = next;
      buttons = drops.map((l, i) => {
        const button = make('button', 'glass-search__drop');
        button.type = 'button';
        button.setAttribute('aria-label', l.label);
        button.title = l.label;
        button.setAttribute('aria-pressed', 'false');
        button.style.right = (drops.length - 1 - i) * (H + SEARCH.gap) + 'px';
        const icon = make('span', 'glass-search__drop-icon');
        icon.setAttribute('aria-hidden', 'true');
        const glyph = iconOf(l.icon);
        if (glyph) icon.append(glyph);
        button.append(icon);
        button.addEventListener('click', () => pick(l.value));
        field.append(button);
        buds[i] = buds[i] || spring(0, BUD_IN);
        return button;
      });
      buds.length = drops.length;
      setApart(apart && drops.length > 0);
      reach();
    }

    /** The droplets' buttons can be reached only while they are out. */
    function reach() {
      buttons.forEach((b) => {
        b.tabIndex = apart ? 0 : -1;
        if (apart) b.removeAttribute('aria-hidden');
        else b.setAttribute('aria-hidden', 'true');
      });
    }

    /** Lets the layers out once the empty field has been waited on, under focus or the pointer. */
    function wait() {
      const waitable = (focused || hovered) && !active() && drops.length > 0;
      if (!waitable) {
        global.clearTimeout(restTimer);
        restTimer = 0;
        setApart(false);
        return;
      }
      if (!restTimer && !apart) restTimer = global.setTimeout(() => { restTimer = 0; setApart(true); }, Math.max(0, o.layersAfter));
    }

    /**
     * Sends the droplets out or calls them back in.
     *
     * @param {boolean} on - Whether they are out.
     */
    function setApart(on) {
      if (apart === on) return;
      apart = on;
      el.classList.toggle('is-apart', on);
      // Typed in while its droplets are out, the field takes them back in first.
      if (!on) {
        melting = true;
        global.clearTimeout(meltTimer);
        meltTimer = global.setTimeout(() => { melting = false; update(); }, SEARCH.meltMs);
      }
      const roomFor = drops.length * (H + SEARCH.gap);
      row.style.paddingRight = (on ? roomFor + 8 : 14) + 'px';
      row.style.transitionDuration = (on ? SEARCH.rowMs : SEARCH.rowBackMs) + 'ms';
      reach();
      bud();
    }

    /**
     * Places a droplet's button where its droplet is, at its size, and says how far out it is.
     *
     * @param {number} i - The droplet.
     * @param {number} dx - How far it is from its place (px).
     * @param {number} size - Its size (× its own).
     * @param {number} out - How far out it is (0–1).
     */
    function ride(i, dx, size, out) {
      const st = buttons[i].style;
      st.setProperty('--glass-drop-x', dx.toFixed(1) + 'px');
      st.setProperty('--glass-drop-size', size.toFixed(3));
      st.setProperty('--glass-drop-out', out.toFixed(3));
    }

    /** Runs the budding on animation frames until everything rests. */
    function bud() {
      if (blocked()) {
        // No body is drawn: the droplets are round buttons, shown or not.
        el.classList.remove('is-melting');
        buttons.forEach((_, i) => ride(i, 0, 1, apart ? 1 : 0));
        return;
      }
      if (budFrame) return;
      budAt = 0;
      const tick = (now) => {
        const dt = budAt ? Math.min((now - budAt) / 1000, 1 / 30) : 1 / 60;
        budAt = now;
        budFrame = step(dt) ? global.requestAnimationFrame(tick) : 0;
      };
      budFrame = global.requestAnimationFrame(tick);
    }

    /**
     * Advances the budding by one frame and draws it.
     *
     * @param {number} dt - The elapsed time in seconds.
     * @return {boolean} Whether it still moves.
     */
    function step(dt) {
      const motion = liquidMotion();
      // The body pulls back first, then the droplets come out, one a moment after the other.
      aim(body, apart ? 1 : 0, apart ? BUD_BODY : BUD_IN);
      budClock = apart ? budClock + dt : 0;
      let waitingOut = false;
      buds.forEach((s, i) => {
        const out = apart && (!motion || budClock >= BUD.wait + (i ? BUD.lead + (i - 1) * BUD.stagger : 0));
        if (apart && !out) waitingOut = true;
        aim(s, out ? 1 : 0, out ? BUD_OUT : BUD_IN);
      });
      const all = [body].concat(buds);
      all.forEach((s) => {
        if (motion) stepSpring(s, dt);
        else { s.x = s.to; s.v = 0; }
      });
      closing = motion ? clamp01(closing + (apart ? -1 : 1) * dt * 12) : apart ? 0 : 1;
      const moving = waitingOut || all.some((s) => !settled(s));
      const shown = apart || all.some((s) => s.x > 0.001);
      el.classList.toggle('is-melting', shown);
      if (shown) drawBuds();
      else buttons.forEach((_, i) => ride(i, 0, BUD.seed, 0));
      return moving;
    }

    /** Draws the field and its droplets as one body: each droplet melts into what came before. */
    function drawBuds() {
      if (!goo) goo = createGoo(field, 'glass-search');
      const w = field.offsetWidth;
      const n = drops.length;
      const r = H / 2;
      const place = (i) => w - (n - 1 - i) * (H + SEARCH.gap) - r;
      // The body pulls back to one gap short of the first droplet.
      const gap = n > 1 ? Math.max(0, place(1) - r - (place(0) + r)) : 0;
      const end = w - (w - (place(0) - r - gap)) * Math.max(0, body.x);
      const bodyHx = Math.max(r, end / 2);
      const shapes = [];
      buds.forEach((s, i) => {
        const d = Math.min(s.x, 1 + BUD.overshoot);
        const size = lerp(BUD.seed, 1, smoothstep(0, Math.min(1, BUD.grown + i * BUD.grownStep), d));
        const x = lerp(lerp(place(0), place(i), BUD.from), place(i), d);
        ride(i, x - place(i), size, clamp01(d));
        if (d <= 0.001) return;
        // On its way in a droplet is let go of sooner: its bridge would swell the body's end.
        const soft = H * BUD.softness * smoothstep(0, 0.15, d) * (1 - smoothstep(0.8, 1, d));
        shapes.push({ x, r: r * size, k: soft * (1 - 0.6 * closing) });
      });
      // The body is as tall as the field is now: it may already be growing into its results.
      const h = Math.max(H * 0.85, parseFloat(field.style.height) || H);
      const fieldAt = (x, y) => {
        let dist = roundRect(x - bodyHx, y - h / 2, bodyHx, h / 2, r);
        shapes.forEach((sh) => { dist = melt(Math.hypot(x - sh.x, y - r) - sh.r, dist, Math.max(sh.k, 1e-3)); });
        return dist;
      };
      const pad = H * BUD.softness / 4 + GOO_CELL * 2;
      const swing = n ? Math.ceil((place(n - 1) - place(0)) * BUD.overshoot) + 2 : 0;
      paintGoo(goo, fieldAt, Math.floor(-pad), Math.floor(-pad), Math.ceil(w + swing + pad), Math.ceil(Math.max(h, H) + pad));
    }

    /* ── Keys, focus and the pointer ── */

    input.addEventListener('input', () => type(input.value));
    input.addEventListener('keydown', (e) => {
      const atEnd = input.selectionStart === query.length && input.selectionEnd === query.length;
      if (rest && top && ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'ArrowRight' && atEnd))) {
        e.preventDefault();
        type(top.item.label);
      } else if (e.key === 'Backspace' && !query && chosen()) {
        e.preventDefault();
        pick(null);
      } else if (e.key === 'Escape' && (query || chosen())) {
        e.preventDefault();
        if (query) type('');
        else pick(null);
      } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && open && rows.length) {
        e.preventDefault();
        const enabled = rows.map((r, i) => (r.item.disabled ? -1 : i)).filter((i) => i >= 0);
        if (!enabled.length) return;
        const at = enabled.indexOf(highlight);
        const next = e.key === 'ArrowDown' ? (at + 1) % enabled.length : (at <= 0 ? enabled.length : at) - 1;
        setHighlight(enabled[next]);
      } else if (e.key === 'Enter' && open && highlight >= 0) {
        e.preventDefault();
        choose(highlight);
      }
    });
    el.addEventListener('focusin', () => { focused = true; wait(); });
    el.addEventListener('focusout', (e) => {
      if (el.contains(e.relatedTarget)) return;
      focused = false;
      wait();
    });
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; wait(); } });
    el.addEventListener('pointerleave', () => { hovered = false; wait(); });
    // A press on the field's own glass (not on a button or a result) goes to the text.
    field.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, [role="option"]')) return;
      e.preventDefault();
      input.focus();
    });
    blockers.forEach((m) => m.addEventListener('change', () => bud()));

    layout();
    ask();
    update();
    const api = {
      /** Empties the field and lets the chosen layer go. */
      clear() { layer = null; type(''); },
      /**
       * Narrows the search to one layer, or lets it go.
       *
       * @param {?string} value - The layer's value, or null.
       */
      pick,
      /** Brings the keyboard to the field. */
      focus() { input.focus(); },
    };
    el.__glassSearch = api;
    return api;
  }

  C.expose('search', search);
})(typeof window !== 'undefined' ? window : this);
