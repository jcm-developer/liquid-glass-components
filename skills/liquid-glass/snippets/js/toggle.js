/**
 * Toggle: aria-checked switching for .glass-toggle.
 *
 * Liquid Glass Components v2.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Toggle ── */

  /**
   * Makes a button switch flip its aria-checked state on click.
   *
   * @param {HTMLElement} el - The .glass-toggle button.
   */
  function initToggle(el) {
    if (el.__glassToggle || el.tagName === 'INPUT') return;
    el.__glassToggle = true;
    el.addEventListener('click', () => {
      if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      const on = el.getAttribute('aria-checked') !== 'true';
      el.setAttribute('aria-checked', String(on));
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { checked: on } }));
    });
  }

  C.register('.glass-toggle', initToggle);
})(typeof window !== 'undefined' ? window : this);
