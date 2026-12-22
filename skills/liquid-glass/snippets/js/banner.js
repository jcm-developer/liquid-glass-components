/**
 * Banner: a .glass-banner that draws into its close button when it is dismissed.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion } = C;

  /* ── Banner ── */

  /** How long the banner takes to leave (ms); it covers the transitions of .is-closing. */
  const BANNER_EXIT = 480;

  /**
   * Dismisses a .glass-banner from its close button: fires 'glass:close', which can be
   * cancelled, then lets the CSS draw it into the button (.is-closing) and hides it.
   *
   * @param {HTMLElement} el - The .glass-banner.
   */
  function initBanner(el) {
    if (el.__glassBanner) return;
    const close = el.querySelector('.glass-banner__close');
    if (!close) return;
    el.__glassBanner = true;
    let leaving = false;
    const done = () => {
      el.hidden = true;
      el.classList.remove('is-closing');
      el.style.height = '';
      leaving = false;
    };
    close.addEventListener('click', () => {
      if (leaving) return;
      if (!el.dispatchEvent(new CustomEvent('glass:close', { bubbles: true, cancelable: true }))) return;
      if (!liquidMotion()) {
        done();
        return;
      }
      leaving = true;
      // A height in pixels is what the transition to 0 starts from.
      el.style.height = el.offsetHeight + 'px';
      void el.offsetHeight;
      el.classList.add('is-closing');
      el.style.height = '0px';
      setTimeout(done, BANNER_EXIT);
    });
  }

  C.register('.glass-banner', initBanner);
})(typeof window !== 'undefined' ? window : this);
