/**
 * Floating action button: a .glass-fab whose actions bud off upward as a chain of droplets.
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

  /* ── Floating action button ── */

  /** How long after one droplet the next one leaves, opening (ms). */
  const FAB_STAGGER_OPEN = 70;
  /** The same closing, from the farthest back to the nearest (ms). */
  const FAB_STAGGER_CLOSE = 35;
  /** Opening: each droplet overshoots its place and settles. */
  const SPRING_FAB_OPEN = { w: 15, z: 0.55 };
  /** Closing: quick and without bounce, so a droplet never pops back out. */
  const SPRING_FAB_CLOSE = { w: 24, z: 1 };

  /**
   * Turns a .glass-fab into a button that opens its actions: click, Escape, a press outside
   * and focus leaving close it; the arrow keys move between actions; choosing one fires
   * 'glass:select' ({ item, index }) and closes it. It toggles .is-open and, with spring
   * physics, drives one spring per action (--glass-fab-p, --glass-fab-o) started one after
   * another, and one for the trigger's icon (--glass-fab-turn); the CSS turns them into the
   * droplets and their necks. Without spring physics only .is-open changes.
   *
   * @param {HTMLElement} el - The .glass-fab.
   */
  function initFab(el) {
    if (el.__glassFab) return;
    const trigger = el.querySelector('.glass-fab__trigger');
    const actions = [...el.querySelectorAll('.glass-fab__action')];
    if (!trigger || !actions.length) return;
    const st = { frame: 0, turn: spring(0, SPRING_FAB_CLOSE), drops: actions.map(() => spring(0, SPRING_FAB_CLOSE)) };
    el.__glassFab = st;
    const all = [st.turn].concat(st.drops);
    let open = false;
    let timers = [];

    const render = () => {
      el.style.setProperty('--glass-fab-turn', st.turn.x.toFixed(4));
      actions.forEach((action, i) => {
        const x = st.drops[i].x;
        action.style.setProperty('--glass-fab-p', x.toFixed(4));
        action.style.setProperty('--glass-fab-o', Math.min(1, Math.max(0, x)).toFixed(4));
      });
    };
    const run = () => animate(st, all, render, () => el.classList.remove('is-closing'));

    /**
     * Opens or closes the actions.
     *
     * @param {boolean} on - Whether to open.
     * @param {boolean} [refocus] - Closing: whether to give focus back to the trigger.
     */
    function setOpen(on, refocus) {
      if (on === open) return;
      open = on;
      el.classList.toggle('is-open', on);
      trigger.setAttribute('aria-expanded', String(on));
      if (!on && refocus) trigger.focus({ preventScroll: true });
      timers.forEach((t) => global.clearTimeout(t));
      timers = [];
      if (!liquidMotion()) {
        el.classList.remove('is-liquid', 'is-closing');
        if (st.frame) global.cancelAnimationFrame(st.frame);
        st.frame = 0;
        all.forEach((s) => { s.x = s.to = on ? 1 : 0; s.v = 0; });
        return;
      }
      el.classList.add('is-liquid');
      el.classList.toggle('is-closing', !on);
      const params = on ? SPRING_FAB_OPEN : SPRING_FAB_CLOSE;
      aim(st.turn, on ? 1 : 0, params);
      st.drops.forEach((drop, i) => {
        // Opening, the nearest leaves first; closing, the farthest goes back first.
        const wait = on ? i * FAB_STAGGER_OPEN : (st.drops.length - 1 - i) * FAB_STAGGER_CLOSE;
        timers.push(global.setTimeout(() => {
          aim(drop, on ? 1 : 0, params);
          run();
        }, wait));
      });
      run();
    }

    trigger.addEventListener('click', (e) => {
      setOpen(!open);
      // From the keyboard, focus goes to the first action so the arrows work at once.
      if (open && e.detail === 0) actions[0].focus({ preventScroll: true });
    });
    actions.forEach((action, index) => {
      action.addEventListener('click', () => {
        el.dispatchEvent(new CustomEvent('glass:select', { bubbles: true, detail: { item: action, index } }));
        setOpen(false, true);
      });
    });
    el.addEventListener('keydown', (e) => {
      if (!open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false, true);
        return;
      }
      // The actions rise from the trigger, so Up goes further from it.
      const step = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const at = actions.indexOf(document.activeElement);
      const next = at + step;
      if (next < 0) trigger.focus({ preventScroll: true });
      else actions[Math.min(actions.length - 1, next)].focus({ preventScroll: true });
    });
    el.addEventListener('focusout', (e) => {
      if (open && e.relatedTarget && !el.contains(e.relatedTarget)) setOpen(false);
    });
    document.addEventListener('pointerdown', (e) => {
      if (open && !el.contains(e.target)) setOpen(false);
    });
  }

  C.register('.glass-fab', initFab);
})(typeof window !== 'undefined' ? window : this);
