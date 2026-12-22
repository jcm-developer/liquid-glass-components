/**
 * Code field: drops the digits of a .glass-code into their cells.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Code field ── */

  /**
   * Shows what a .glass-code's input holds in its cells, one digit each, and answers a refused
   * code with a shake each time aria-invalid is set. Fires 'glass:complete' when it is full.
   *
   * @param {HTMLElement} el - The .glass-code.
   */
  function initCode(el) {
    if (el.__glassCode) return;
    const input = el.querySelector('.glass-code__input');
    const cells = [...el.querySelectorAll('.glass-code__cell')];
    if (!input || !cells.length) return;
    el.__glassCode = true;
    cells.forEach((cell, i) => cell.style.setProperty('--glass-code-i', i));

    /** Marks the cell the caret is in. */
    const point = () => {
      const at = Math.min(input.selectionStart || 0, cells.length - 1);
      cells.forEach((cell, i) => cell.classList.toggle('is-current', i === at));
    };

    /** Puts each digit in its cell. Only a digit that changed is made anew, so only it falls. */
    const show = () => {
      cells.forEach((cell, i) => {
        const digit = input.value[i] || '';
        if (cell.textContent.trim() === digit && (digit || !cell.firstChild)) return;
        if (!digit) {
          cell.replaceChildren();
          return;
        }
        const drop = document.createElement('span');
        drop.className = 'glass-code__digit';
        drop.textContent = digit;
        cell.replaceChildren(drop);
      });
      point();
    };

    input.addEventListener('input', () => {
      if (input.inputMode === 'numeric' && /\D/.test(input.value)) {
        const at = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
        input.value = input.value.replace(/\D/g, '');
        input.setSelectionRange(at, at);
      }
      input.removeAttribute('aria-invalid');
      el.classList.remove('is-accepted', 'is-refused');
      show();
      if (input.value.length === cells.length) {
        el.dispatchEvent(new CustomEvent('glass:complete', { bubbles: true, detail: { value: input.value } }));
      }
    });
    // The input's own letters do not sit under the cells, so the press picks the digit.
    input.addEventListener('pointerdown', (e) => {
      if (input.disabled || e.button !== 0) return;
      e.preventDefault();
      const at = cells.findIndex((cell) => e.clientX <= cell.getBoundingClientRect().right);
      const from = Math.min(at < 0 ? cells.length : at, input.value.length);
      input.focus();
      input.setSelectionRange(from, Math.min(from + 1, input.value.length));
      point();
    });
    document.addEventListener('selectionchange', () => { if (document.activeElement === input) point(); });
    input.addEventListener('selectionchange', point);
    if (input.form) input.form.addEventListener('reset', () => setTimeout(show, 0));

    new MutationObserver(() => {
      if (input.getAttribute('aria-invalid') !== 'true') return;
      el.classList.remove('is-refused', 'is-accepted');
      void el.offsetWidth;
      el.classList.add('is-refused');
    }).observe(input, { attributes: true, attributeFilter: ['aria-invalid'] });
    show();
  }

  C.register('.glass-code', initCode);
})(typeof window !== 'undefined' ? window : this);
