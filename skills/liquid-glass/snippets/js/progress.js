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
