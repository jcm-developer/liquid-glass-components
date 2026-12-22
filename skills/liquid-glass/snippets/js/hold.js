/**
 * Hold button: a .glass-hold that confirms when it is held long enough.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Hold button ── */

  /** How far outside the button a held pointer may wander (px) before the hold is dropped. */
  const HOLD_SLACK = 24;
  /** How long a press with no hold behind it waits for its second press (ms). */
  const HOLD_ARMED = 5000;
  /** How long the button stays full, saying it is done (ms). */
  const HOLD_DONE = 1400;

  /**
   * Reads how long a hold takes from the button's --glass-hold-time.
   *
   * @param {HTMLElement} el - The .glass-hold.
   * @return {number} The time in milliseconds.
   */
  function holdTime(el) {
    const raw = getComputedStyle(el).getPropertyValue('--glass-hold-time').trim();
    const n = C.num(raw, 1200);
    return /[^m]s$/.test(raw) ? n * 1000 : n;
  }

  /**
   * Times the hold of a .glass-hold, from a pointer or from Enter and Space, and fires
   * 'glass:hold' when it is complete. A click with no hold behind it, as a screen reader or a
   * switch sends, asks first and confirms on the second one.
   *
   * @param {HTMLButtonElement} el - The .glass-hold.
   */
  function initHold(el) {
    if (el.__glassHold) return;
    el.__glassHold = true;
    const texts = [...el.querySelectorAll('.glass-hold__label, .glass-hold__fill')];
    const label = texts.length ? texts[0].textContent : '';
    let timer = 0;
    let key = '';
    let busy = false;

    const say = (text) => texts.forEach((t) => { t.textContent = text || label; });
    const off = () => el.disabled || el.getAttribute('aria-disabled') === 'true';

    const drop = () => {
      clearTimeout(timer);
      key = '';
      el.classList.remove('is-holding', 'is-armed');
      el.style.removeProperty('min-width');
      say('');
    };

    const complete = () => {
      drop();
      busy = true;
      // The words change; the button keeps its size.
      el.style.minWidth = el.offsetWidth + 'px';
      el.classList.add('is-held');
      say(el.dataset.done);
      timer = setTimeout(() => {
        busy = false;
        el.classList.remove('is-held');
        drop();
      }, HOLD_DONE);
      el.dispatchEvent(new CustomEvent('glass:hold', { bubbles: true }));
    };

    const start = () => {
      drop();
      el.classList.add('is-holding');
      timer = setTimeout(complete, holdTime(el));
    };

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || busy || off()) return;
      const box = el.getBoundingClientRect();
      start();
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        if (ev.type === 'pointermove' &&
            ev.clientX > box.left - HOLD_SLACK && ev.clientX < box.right + HOLD_SLACK &&
            ev.clientY > box.top - HOLD_SLACK && ev.clientY < box.bottom + HOLD_SLACK) return;
        ['pointermove', 'pointerup', 'pointercancel'].forEach((t) => document.removeEventListener(t, end));
        if (!busy) drop();
      };
      ['pointermove', 'pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, end));
    });
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      // Without this the key would click: at once, or as it lifts.
      e.preventDefault();
      if (e.repeat || busy || key || off()) return;
      start();
      key = e.key;
    });
    el.addEventListener('keyup', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (e.key === key && !busy) drop();
    });
    el.addEventListener('blur', () => { if (!busy) drop(); });
    // A long press on a touch screen would open the system's menu over the button.
    el.addEventListener('contextmenu', (e) => { if (el.classList.contains('is-holding')) e.preventDefault(); });
    el.addEventListener('click', (e) => {
      e.preventDefault();
      if (e.detail !== 0 || busy || off()) return;
      if (el.classList.contains('is-armed')) {
        complete();
        return;
      }
      drop();
      el.classList.add('is-armed');
      say(el.dataset.confirm);
      timer = setTimeout(drop, HOLD_ARMED);
    });
  }

  C.register('.glass-hold', initHold);
})(typeof window !== 'undefined' ? window : this);
