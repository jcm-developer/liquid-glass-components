/**
 * Sweep: a page that turns behind a wave of colour.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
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
