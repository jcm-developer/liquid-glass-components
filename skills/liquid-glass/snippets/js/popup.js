/**
 * Liquid popups: the melting, growing and morphing openings shared by the
 * select, the menus, the popover and the search.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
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
