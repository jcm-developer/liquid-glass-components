/**
 * Range slider: two thumbs on one track that fuse like drops, for .glass-range.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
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
