/**
 * Select: a listbox whose list stretches out of its button.
 *
 * Liquid Glass Components v3.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { createPopup, placePanel, dismissOutside, typeahead } = C;

  /* ── Select ── */

  /**
   * Turns a .glass-select into a listbox whose list stretches out of its button as one body
   * of liquid glass and closes by the same motion played backwards.
   *
   * @param {HTMLElement} el - The .glass-select.
   */
  function initSelect(el) {
    if (el.__glassPopup) return;
    const field = el.querySelector('.glass-select__field');
    const trigger = el.querySelector('.glass-select__trigger');
    const list = el.querySelector('.glass-select__list');
    if (!field || !trigger || !list) return;
    const valueEl = el.querySelector('.glass-select__value');
    const input = el.querySelector('input[type="hidden"]');
    const options = [...list.querySelectorAll('[role="option"]')];
    options.forEach((o) => { o.tabIndex = -1; });
    const enabled = () => options.filter((o) => o.getAttribute('aria-disabled') !== 'true');
    const popup = createPopup({ root: el, field, trigger, panel: list, block: 'glass-select', opening: 'stretch', queue: options });
    el.__glassPopup = popup;
    const isOpen = () => popup.isOpen() && popup.goal();

    /**
     * Moves the active option, and focus, to an option.
     *
     * @param {?HTMLElement} option - The option to activate.
     */
    function activate(option) {
      if (!option) return;
      options.forEach((o) => o.classList.toggle('is-active', o === option));
      option.focus({ preventScroll: true });
      option.scrollIntoView({ block: 'nearest' });
    }

    /**
     * Opens the list towards the side with room for it.
     *
     * @param {boolean} [focusSelected] - Whether to move focus into the list.
     * @param {boolean} [byKey] - Opened from the keyboard: no motion.
     */
    function openList(focusSelected, byKey) {
      if (!isOpen()) {
        placePanel(el, field, list, 'glass-select');
        trigger.setAttribute('aria-expanded', 'true');
        popup.show(byKey);
      }
      if (focusSelected) {
        const chosen = options.find((o) => o.getAttribute('aria-selected') === 'true' && o.getAttribute('aria-disabled') !== 'true');
        activate(options.find((o) => o.classList.contains('is-active')) || chosen || enabled()[0]);
      }
    }

    /**
     * Closes the list.
     *
     * @param {boolean} [refocus] - Whether to give focus back to the trigger.
     * @param {boolean} [byKey] - Closed from the keyboard: no motion.
     */
    function closeList(refocus, byKey) {
      if (!popup.isOpen()) return;
      trigger.setAttribute('aria-expanded', 'false');
      options.forEach((o) => o.classList.remove('is-active'));
      if (refocus) trigger.focus();
      popup.hide(byKey);
    }

    /**
     * Chooses an option: marks it selected, shows its text, fills the hidden input, closes.
     *
     * @param {HTMLElement} option - The option to choose.
     * @param {boolean} [byKey] - Chosen from the keyboard.
     */
    function choose(option, byKey) {
      if (!option || option.getAttribute('aria-disabled') === 'true') return;
      options.forEach((o) => o.setAttribute('aria-selected', String(o === option)));
      if (valueEl) {
        valueEl.textContent = option.textContent.trim();
        valueEl.removeAttribute('data-placeholder');
      }
      const value = option.dataset.value != null ? option.dataset.value : option.textContent.trim();
      if (input) input.value = value;
      closeList(true, byKey);
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { value, item: option } }));
    }

    const initial = options.find((o) => o.getAttribute('aria-selected') === 'true');
    if (initial && valueEl) {
      valueEl.textContent = initial.textContent.trim();
      valueEl.removeAttribute('data-placeholder');
    }

    trigger.addEventListener('click', (e) => {
      // A click with no pointer behind it (detail 0) came from Enter or Space.
      const byKey = e.detail === 0;
      if (isOpen()) closeList(false, byKey);
      else openList(byKey, byKey);
    });
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openList(true, true);
      } else if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        closeList(false, true);
      }
    });
    list.addEventListener('click', (e) => {
      const option = e.target.closest && e.target.closest('[role="option"]');
      if (option && options.includes(option)) choose(option);
    });
    list.addEventListener('pointermove', (e) => {
      const option = e.target.closest && e.target.closest('[role="option"]');
      if (option && option.getAttribute('aria-disabled') !== 'true' && !option.classList.contains('is-active')) activate(option);
    });
    const find = typeahead();
    list.addEventListener('keydown', (e) => {
      const pool = enabled();
      const index = pool.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') activate(pool[Math.min(index + 1, pool.length - 1)]);
      else if (e.key === 'ArrowUp') activate(pool[Math.max(index - 1, 0)]);
      else if (e.key === 'Home') activate(pool[0]);
      else if (e.key === 'End') activate(pool[pool.length - 1]);
      else if (e.key === 'Enter' || e.key === ' ') choose(document.activeElement, true);
      else if (e.key === 'Escape') closeList(true, true);
      else if (e.key === 'Tab') {
        closeList(false);
        return;
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) activate(find(e.key, pool));
      else return;
      e.preventDefault();
    });
    dismissOutside(el, popup, () => closeList(false));
  }

  C.register('.glass-select', initSelect);
})(typeof window !== 'undefined' ? window : this);
