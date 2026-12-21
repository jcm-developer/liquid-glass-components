/**
 * Menus: the dropdown that stretches out and the menu that grows.
 *
 * Liquid Glass Components v2.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { createPopup, placePanel, dismissOutside, typeahead } = C;

  /* ── Menus ── */

  /** The rows of a menu. */
  const MENU_ITEMS = '[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]';

  /**
   * Turns a .glass-dropdown (the list stretches out of its button on a neck) or a .glass-menu
   * (the button's glass grows into the menu) into a menu button: keyboard, typeahead,
   * checkbox and radio rows, and 'glass:select' when a row is chosen.
   *
   * @param {HTMLElement} el - The .glass-dropdown or .glass-menu.
   * @param {string} block - 'glass-dropdown' or 'glass-menu'.
   * @param {string} opening - 'stretch' or 'grow'.
   */
  function initMenu(el, block, opening) {
    if (el.__glassPopup) return;
    const trigger = el.querySelector('.' + block + '__trigger');
    const list = el.querySelector('.' + block + '__list');
    if (!trigger || !list) return;
    const rows = [...list.querySelectorAll(MENU_ITEMS)];
    rows.forEach((r) => { r.tabIndex = -1; });
    if (!list.hasAttribute('tabindex')) list.tabIndex = -1;
    const enabled = () => rows.filter((r) => r.getAttribute('aria-disabled') !== 'true');
    const popup = createPopup({ root: el, field: el, trigger, panel: list, block, opening, queue: [...list.children] });
    el.__glassPopup = popup;
    const isOpen = () => popup.isOpen() && popup.goal();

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
     * Opens the menu.
     *
     * @param {boolean} [byKey] - From the keyboard: no motion, and focus on a row.
     * @param {boolean} [last] - Focus the last row instead of the first.
     */
    function openMenu(byKey, last) {
      if (!isOpen()) {
        placePanel(el, el, list, block);
        trigger.setAttribute('aria-expanded', 'true');
        popup.show(byKey);
      }
      const pool = enabled();
      if (byKey) activate(last ? pool[pool.length - 1] : pool[0]);
      else list.focus({ preventScroll: true });
    }

    /**
     * Closes the menu.
     *
     * @param {boolean} [refocus] - Whether to give focus back to the trigger.
     * @param {boolean} [byKey] - From the keyboard: no motion.
     */
    function closeMenu(refocus, byKey) {
      if (!popup.isOpen()) return;
      trigger.setAttribute('aria-expanded', 'false');
      rows.forEach((r) => r.classList.remove('is-active'));
      if (refocus) trigger.focus();
      popup.hide(byKey);
    }

    /**
     * Chooses a row: a checkbox toggles and stays open, a radio takes its group's choice, an
     * action closes the menu. Fires 'glass:select' ({ value, item, checked }).
     *
     * @param {HTMLElement} row - The row.
     * @param {boolean} [byKey] - Chosen from the keyboard.
     */
    function choose(row, byKey) {
      if (!row || row.getAttribute('aria-disabled') === 'true') return;
      const role = row.getAttribute('role');
      let checked;
      if (role === 'menuitemcheckbox') {
        checked = row.getAttribute('aria-checked') !== 'true';
        row.setAttribute('aria-checked', String(checked));
      } else if (role === 'menuitemradio') {
        const group = row.closest('[role="group"]') || list;
        group.querySelectorAll('[role="menuitemradio"]').forEach((r) => r.setAttribute('aria-checked', String(r === row)));
        checked = true;
      }
      const value = row.dataset.value != null ? row.dataset.value : row.textContent.trim();
      el.dispatchEvent(new CustomEvent('glass:select', { bubbles: true, detail: { value, item: row, checked } }));
      if (role !== 'menuitemcheckbox') closeMenu(true, byKey);
    }

    trigger.addEventListener('click', (e) => {
      const byKey = e.detail === 0;
      if (isOpen()) closeMenu(false, byKey);
      else openMenu(byKey);
    });
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu(true, e.key === 'ArrowUp');
      } else if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        closeMenu(false, true);
      }
    });
    list.addEventListener('click', (e) => {
      const row = e.target.closest && e.target.closest(MENU_ITEMS);
      if (row && rows.includes(row)) choose(row, e.detail === 0);
    });
    list.addEventListener('pointermove', (e) => {
      const row = e.target.closest && e.target.closest(MENU_ITEMS);
      if (row && row.getAttribute('aria-disabled') !== 'true' && !row.classList.contains('is-active')) activate(row);
    });
    const find = typeahead();
    list.addEventListener('keydown', (e) => {
      const pool = enabled();
      const index = pool.indexOf(document.activeElement);
      // Arrows wrap round, as in a native menu.
      if (e.key === 'ArrowDown') activate(pool[(index + 1) % pool.length]);
      else if (e.key === 'ArrowUp') activate(pool[(index - 1 + pool.length) % pool.length]);
      else if (e.key === 'Home') activate(pool[0]);
      else if (e.key === 'End') activate(pool[pool.length - 1]);
      else if (e.key === 'Enter' || e.key === ' ') choose(document.activeElement, true);
      else if (e.key === 'Escape') closeMenu(true, true);
      else if (e.key === 'Tab') {
        closeMenu(false);
        return;
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) activate(find(e.key, pool));
      else return;
      e.preventDefault();
    });
    dismissOutside(el, popup, () => closeMenu(false));
  }

  C.register('.glass-dropdown', (el) => initMenu(el, 'glass-dropdown', 'stretch'));
  C.register('.glass-menu', (el) => initMenu(el, 'glass-menu', 'grow'));
})(typeof window !== 'undefined' ? window : this);
