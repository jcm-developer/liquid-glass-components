/**
 * Slider: fill percentage and linked <output> for input.glass-slider.
 *
 * Liquid Glass Components v3.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { num } = C;

  /* ── Slider ── */

  /**
   * Keeps a slider's filled track and its linked <output> in sync with its value.
   *
   * @param {HTMLInputElement} el - The .glass-slider range input.
   */
  function initSlider(el) {
    if (el.__glassSlider) return;
    el.__glassSlider = true;
    const output = el.id ? document.querySelector('output[for~="' + el.id + '"]') : null;
    const suffix = el.dataset.suffix != null ? el.dataset.suffix : '';
    const sync = () => {
      const min = num(el.min, 0);
      const max = num(el.max, 100);
      const pct = ((num(el.value, 0) - min) / (max - min || 1)) * 100;
      el.style.setProperty('--glass-slider-pct', pct + '%');
      if (output) output.textContent = el.value + suffix;
    };
    el.addEventListener('input', sync);
    sync();
  }

  C.register('input.glass-slider', initSlider);
})(typeof window !== 'undefined' ? window : this);
