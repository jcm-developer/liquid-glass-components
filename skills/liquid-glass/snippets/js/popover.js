/**
 * Popover: a button that unfolds into its panel.
 *
 * Liquid Glass Components v3.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { createPopup, dismissOutside } = C;

  /* ── Popover ── */

  /** What can take focus inside a popover. */
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  /**
   * Turns a .glass-popover into a button that unfolds into its panel: thrown by its own
   * weight, the panel grows out of it into place, the label goes, and comes back letter by
   * letter when the panel slides back in. [data-glass-close] inside closes it.
   *
   * @param {HTMLElement} el - The .glass-popover.
   */
  function initPopover(el) {
    if (el.__glassPopup) return;
    const trigger = el.querySelector('.glass-popover__trigger');
    const panel = el.querySelector('.glass-popover__panel');
    if (!trigger || !panel) return;
    const label = trigger.querySelector('.glass-popover__label');
    const popup = createPopup({
      root: el,
      field: el,
      trigger,
      panel,
      block: 'glass-popover',
      opening: 'morph',
      from: el.dataset.from === 'top' ? 'top' : 'bottom',
      label,
    });
    el.__glassPopup = popup;
    const isOpen = () => popup.isOpen() && popup.goal();

    /**
     * Opens the panel.
     *
     * @param {boolean} [byKey] - From the keyboard: no motion, and focus moves inside.
     */
    function openPanel(byKey) {
      if (isOpen()) return;
      trigger.setAttribute('aria-expanded', 'true');
      popup.show(byKey);
      const first = panel.querySelector(FOCUSABLE);
      if (byKey && first) first.focus({ preventScroll: true });
      else panel.focus({ preventScroll: true });
    }

    /**
     * Closes the panel.
     *
     * @param {boolean} [refocus] - Whether to give focus back to the trigger.
     * @param {boolean} [byKey] - From the keyboard: no motion.
     */
    function closePanel(refocus, byKey) {
      if (!popup.isOpen()) return;
      trigger.setAttribute('aria-expanded', 'false');
      if (refocus) trigger.focus({ preventScroll: true });
      popup.hide(byKey);
    }

    if (!panel.hasAttribute('tabindex')) panel.tabIndex = -1;
    trigger.addEventListener('click', (e) => {
      if (isOpen()) closePanel(false, e.detail === 0);
      else openPanel(e.detail === 0);
    });
    panel.addEventListener('click', (e) => {
      const close = e.target.closest && e.target.closest('[data-glass-close]');
      if (close && panel.contains(close)) closePanel(true, e.detail === 0);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        closePanel(true, true);
      }
    });
    dismissOutside(el, popup, () => closePanel(false));
  }

  C.register('.glass-popover', initPopover);
})(typeof window !== 'undefined' ? window : this);
