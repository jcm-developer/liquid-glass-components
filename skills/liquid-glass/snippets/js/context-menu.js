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
