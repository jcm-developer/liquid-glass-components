/**
 * Live activity: a .glass-activity pill that swells into its details and shrinks back.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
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
