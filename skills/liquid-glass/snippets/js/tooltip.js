/**
 * Tooltip: a .glass-tooltip whose tip buds off its trigger as a droplet on a spring.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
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
