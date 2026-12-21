/**
 * Badge: a .glass-badge buds off its control, pops on a new count and sinks back when emptied.
 *
 * Liquid Glass Components v3.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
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
