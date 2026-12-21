/**
 * Button group: keys and words that open for .glass-btn-group.
 *
 * Liquid Glass Components v2.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Button group ── */

  /** How long a word a finger brought stays after the finger has lifted (ms). */
  const REVEAL_TOUCH_HOLD = 1200;

  /**
   * Turns a .glass-btn-group into a toolbar: one tab stop, the arrow keys (Home and End too)
   * between its items, nested groups as groups of it, and [data-reveal] items that open into
   * their word under the pointer or keyboard focus. Only the outermost group is the toolbar.
   *
   * @param {HTMLElement} el - The .glass-btn-group.
   */
  function initButtonGroup(el) {
    if (el.__glassGroup || (el.parentElement && el.parentElement.closest('.glass-btn-group'))) return;
    el.__glassGroup = true;
    if (!el.hasAttribute('role')) el.setAttribute('role', 'toolbar');
    el.querySelectorAll('.glass-btn-group').forEach((inner) => {
      if (!inner.hasAttribute('role')) inner.setAttribute('role', 'group');
    });
    const vertical = el.classList.contains('glass-btn-group--vertical');
    if (vertical) el.setAttribute('aria-orientation', 'vertical');
    const items = () => Array.from(el.querySelectorAll('.glass-btn-group__item'));
    const all = items();
    all.forEach((item, i) => { item.tabIndex = i === 0 ? 0 : -1; });

    el.addEventListener('focusin', (e) => {
      const item = e.target.closest('.glass-btn-group__item');
      if (!item) return;
      items().forEach((other) => { other.tabIndex = other === item ? 0 : -1; });
    });
    el.addEventListener('keydown', (e) => {
      const list = items();
      const at = list.indexOf(document.activeElement);
      if (at < 0) return;
      const back = vertical ? 'ArrowUp' : 'ArrowLeft';
      const next = vertical ? 'ArrowDown' : 'ArrowRight';
      const rtl = !vertical && getComputedStyle(el).direction === 'rtl';
      let to = -1;
      if (e.key === (rtl ? back : next)) to = (at + 1) % list.length;
      else if (e.key === (rtl ? next : back)) to = (at - 1 + list.length) % list.length;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = list.length - 1;
      if (to < 0) return;
      e.preventDefault();
      list[to].focus();
    });

    all.filter((item) => item.hasAttribute('data-reveal')).forEach((item) => {
      const text = item.getAttribute('data-reveal');
      if (!item.hasAttribute('aria-label')) item.setAttribute('aria-label', text);
      let word = item.querySelector('.glass-btn-group__word');
      if (!word) {
        word = document.createElement('span');
        word.className = 'glass-btn-group__word';
        word.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span');
        inner.textContent = text;
        word.append(inner);
        item.append(word);
      }
      // The word's own width, so it opens at an even pace (the style's width: a pressed body is scaled).
      const measure = () => {
        const w = word.firstElementChild ? word.firstElementChild.offsetWidth : 0;
        if (w > 0) word.style.setProperty('--glass-word', w + 'px');
      };
      measure();
      if (global.ResizeObserver && word.firstElementChild) new ResizeObserver(measure).observe(word.firstElementChild);
      let timer = 0;
      const turn = (on, after) => {
        global.clearTimeout(timer);
        const go = () => item.style.setProperty('--glass-shown', on ? '1' : '0');
        if (after) timer = global.setTimeout(go, after);
        else go();
      };
      item.addEventListener('pointerenter', () => turn(true, 0));
      item.addEventListener('pointerleave', (e) => turn(false, e.pointerType === 'touch' ? REVEAL_TOUCH_HOLD : 0));
      item.addEventListener('focus', () => { if (item.matches(':focus-visible')) turn(true, 0); });
      item.addEventListener('blur', () => turn(false, 0));
    });
  }

  C.register('.glass-btn-group', initButtonGroup);
})(typeof window !== 'undefined' ? window : this);
