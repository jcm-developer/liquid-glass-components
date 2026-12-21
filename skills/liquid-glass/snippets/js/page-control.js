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
