/**
 * Pagination: the arrows of a .glass-pagination. Its sliding mark comes from indicator.js.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Pagination ── */

  /**
   * Makes the arrow buttons of a .glass-pagination press the page next to the current one, so
   * its link is followed and its mark slides as if it had been pressed, and marks an arrow with
   * nowhere to go as disabled. Arrows that are links are left alone.
   *
   * @param {HTMLElement} el - The .glass-pagination.
   */
  function initPagination(el) {
    if (el.__glassPagination) return;
    el.__glassPagination = true;
    const pages = [...el.querySelectorAll('.glass-pagination__page')];
    const steps = [...el.querySelectorAll('button.glass-pagination__step[data-step]')];
    const beside = (step) => pages[pages.findIndex((p) => p.getAttribute('aria-current') === 'page') + Number(step.dataset.step)];
    const sync = () => steps.forEach((step) => {
      if (beside(step)) step.removeAttribute('aria-disabled');
      else step.setAttribute('aria-disabled', 'true');
    });
    steps.forEach((step) => step.addEventListener('click', () => {
      const page = beside(step);
      if (page) page.click();
    }));
    el.addEventListener('glass:change', sync);
    sync();
  }

  C.register('.glass-pagination', initPagination);
})(typeof window !== 'undefined' ? window : this);
