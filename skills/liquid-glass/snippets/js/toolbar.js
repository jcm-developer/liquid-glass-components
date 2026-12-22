/**
 * Toolbar: contextual tools that bud off the pill on a neck, and a header that splits into
 * two drops once the page scrolls.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate, lerp, clamp01, scrollParent } = C;

  /* ── Budding tools ── */

  /** Budding off: it overshoots its size a little as the neck lets go. */
  const SPRING_BUD_OPEN = { w: 16, z: 0.55 };
  /** Merging back: quick and without bounce. */
  const SPRING_BUD_CLOSE = { w: 24, z: 1 };
  /** Where the neck snaps, as a share of the way out. */
  const BUD_SNAP = 0.82;

  /**
   * Makes a .glass-toolbar--bud bud off the pill before it while .is-open, and merge back
   * into it when it closes. Any button with aria-controls naming the bud toggles it and keeps
   * its aria-expanded in step.
   *
   * @param {HTMLElement} bud - The .glass-toolbar--bud.
   */
  function initBud(bud) {
    if (bud.__glassBud) return;
    bud.__glassBud = true;
    const st = { frame: 0, p: spring(bud.classList.contains('is-open') ? 1 : 0, SPRING_BUD_OPEN) };
    let open = bud.classList.contains('is-open');

    const render = () => {
      const p = st.p.x;
      // Thick while the drop is still part of the pill, thinner as it leaves, gone once it snaps.
      const neck = p < BUD_SNAP ? lerp(0.7, 0.22, clamp01(p / BUD_SNAP)) : 0;
      bud.style.setProperty('--glass-bud', p.toFixed(4));
      bud.style.setProperty('--glass-bud-neck', neck.toFixed(3));
    };
    const rest = () => {
      bud.classList.remove('is-liquid');
      bud.style.removeProperty('--glass-bud');
      bud.style.removeProperty('--glass-bud-neck');
    };

    /**
     * Springs the bud out or back in.
     *
     * @param {boolean} on - Whether it is opening.
     */
    const move = (on) => {
      if (!liquidMotion()) {
        st.p.x = st.p.to = on ? 1 : 0;
        rest();
        return;
      }
      bud.classList.add('is-liquid');
      aim(st.p, on ? 1 : 0, on ? SPRING_BUD_OPEN : SPRING_BUD_CLOSE);
      render();
      animate(st, [st.p], render, rest);
    };

    new MutationObserver(() => {
      const now = bud.classList.contains('is-open');
      if (now === open) return;
      open = now;
      move(now);
    }).observe(bud, { attributes: true, attributeFilter: ['class'] });

    if (!bud.id) return;
    document.querySelectorAll(`[aria-controls="${CSS.escape(bud.id)}"]`).forEach((button) => {
      button.setAttribute('aria-expanded', String(open));
      button.addEventListener('click', () => {
        const on = !bud.classList.contains('is-open');
        bud.classList.toggle('is-open', on);
        document.querySelectorAll(`[aria-controls="${CSS.escape(bud.id)}"]`)
          .forEach((b) => b.setAttribute('aria-expanded', String(on)));
      });
    });
  }

  /* ── Condensing header ── */

  /** Parting: the drops overshoot their size a little, like gel letting go. */
  const SPRING_SPLIT = { w: 14, z: 0.6 };
  /** Joining again: quicker, so the bar is whole by the time the page is at the top. */
  const SPRING_JOIN = { w: 20, z: 0.9 };
  /** How far the page scrolls (px) before the header splits. */
  const CONDENSE_AT = 24;
  /** Room the brand's drop leaves after the brand, and the actions' drop around them (px). */
  const DROP_PAD = 16;

  /**
   * Makes a .glass-toolbar--condense header split into two drops, brand and actions, once its
   * scroll container leaves the top, and join again at the top. While split the header lends
   * its glass to the drops: its own refraction is switched off.
   *
   * @param {HTMLElement} el - The header.
   */
  function initCondense(el) {
    if (el.__glassCondense) return;
    const brand = el.querySelector('.glass-toolbar__brand');
    const actions = el.querySelector('.glass-toolbar__actions');
    if (!brand || !actions) return;
    el.__glassCondense = true;
    const scroller = scrollParent(el);
    const st = { frame: 0, p: spring(0, SPRING_SPLIT) };
    let split = false;
    let ends = null;

    /** Measures how wide each drop is once apart, from the header's left and right edges. */
    const measure = () => {
      const box = el.getBoundingClientRect();
      const b = brand.getBoundingClientRect();
      const a = actions.getBoundingClientRect();
      const inset = box.right - a.right;
      ends = { half: box.width / 2, left: b.right - box.left + DROP_PAD, right: box.right - a.left + inset };
    };

    const render = () => {
      const p = st.p.x;
      el.style.setProperty('--glass-toolbar-l', lerp(ends.half, ends.left, p).toFixed(2) + 'px');
      el.style.setProperty('--glass-toolbar-r', lerp(ends.half, ends.right, p).toFixed(2) + 'px');
    };

    /** Gives the glass back to the header once the drops have joined. */
    const joined = () => {
      if (split) return;
      el.classList.remove('is-split');
      el.style.removeProperty('--glass-toolbar-l');
      el.style.removeProperty('--glass-toolbar-r');
      global.LiquidGlass.enable(el, true);
    };

    /**
     * Splits the header or joins it again.
     *
     * @param {boolean} on - Whether to split.
     */
    const set = (on) => {
      if (on === split) return;
      split = on;
      measure();
      if (on) {
        el.classList.add('is-split');
        // After init: its refraction may not be attached yet when the page loads scrolled.
        Promise.resolve().then(() => { if (split) global.LiquidGlass.enable(el, false); });
      }
      if (!liquidMotion()) {
        st.p.x = st.p.to = on ? 1 : 0;
        st.p.v = 0;
        render();
        if (!on) joined();
        return;
      }
      aim(st.p, on ? 1 : 0, on ? SPRING_SPLIT : SPRING_JOIN);
      render();
      animate(st, [st.p], render, joined);
    };

    const top = () => (scroller ? scroller.scrollTop : global.scrollY);
    (scroller || global).addEventListener('scroll', () => set(top() > CONDENSE_AT), { passive: true });
    global.addEventListener('resize', () => {
      if (!split) return;
      measure();
      render();
    });
    set(top() > CONDENSE_AT);
  }

  C.register('.glass-toolbar--bud', initBud);
  C.register('.glass-toolbar--condense', initCondense);
})(typeof window !== 'undefined' ? window : this);
