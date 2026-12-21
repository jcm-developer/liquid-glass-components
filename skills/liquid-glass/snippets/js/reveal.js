/**
 * Reveal button: an icon .glass-btn--reveal that opens into its word on a spring, and keeps it a
 * moment after a finger lifts.
 *
 * Liquid Glass Components v2.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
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
