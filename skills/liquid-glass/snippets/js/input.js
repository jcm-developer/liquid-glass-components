/**
 * Input: a .glass-input that shakes off a wrong entry like gel, and the password eye.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, animate } = C;

  /* ── Input ── */

  /** The shake: quick and barely damped, so the field swings a few times like gel. */
  const SPRING_INPUT_SHAKE = { w: 38, z: 0.2 };
  /** The sideways kick a wrong entry gives the field (px/s). */
  const INPUT_KICK = 330;
  /** How much the field squashes per px/s of speed: it stretches along its swing. */
  const INPUT_SQUASH = 1 / 5000;

  /**
   * Finds the error message of a field: the .glass-field__error that aria-describedby or
   * aria-errormessage names.
   *
   * @param {HTMLElement} input - The .glass-input.
   * @return {?HTMLElement} The message, or null.
   */
  function errorOf(input) {
    const ids = ((input.getAttribute('aria-errormessage') || '') + ' ' + (input.getAttribute('aria-describedby') || '')).trim();
    if (!ids) return null;
    for (const id of ids.split(/\s+/)) {
      const el = document.getElementById(id);
      if (el && el.classList.contains('glass-field__error')) return el;
    }
    return null;
  }

  /**
   * Shakes a field once, and condenses its error message again. Runs each time the page sets
   * aria-invalid="true", even when it was already true, so every refused try answers.
   *
   * @param {HTMLElement} input - The .glass-input.
   */
  function refuse(input) {
    const error = errorOf(input);
    if (error) {
      // Replays the CSS condense: drop the animation for one style pass, then give it back.
      error.style.animation = 'none';
      void error.offsetWidth;
      error.style.animation = '';
    }
    if (!liquidMotion()) return;
    // A password field shakes with its eye: the shared box moves, not the input alone.
    const box = input.closest('.glass-field__control') || input;
    const st = box.__glassShake || (box.__glassShake = { frame: 0, x: spring(0, SPRING_INPUT_SHAKE) });
    st.x.v -= INPUT_KICK;
    const render = () => {
      const squash = Math.min(0.05, Math.abs(st.x.v) * INPUT_SQUASH);
      box.style.setProperty('--glass-input-x', st.x.x.toFixed(2) + 'px');
      box.style.setProperty('--glass-input-sx', (1 + squash).toFixed(4));
      box.style.setProperty('--glass-input-sy', (1 - squash * 0.8).toFixed(4));
    };
    box.classList.add('is-liquid');
    render();
    animate(st, [st.x], render, () => {
      box.classList.remove('is-liquid');
      ['--glass-input-x', '--glass-input-sx', '--glass-input-sy'].forEach((p) => box.style.removeProperty(p));
    });
  }

  let watcher = null;

  /**
   * Watches a field's aria-invalid: setting it to "true" shakes the field. One observer serves
   * every field.
   *
   * @param {HTMLElement} input - The .glass-input.
   */
  function initInput(input) {
    if (input.__glassInput) return;
    input.__glassInput = true;
    if (!watcher) {
      watcher = new MutationObserver((records) => {
        records.forEach((r) => {
          if (r.target.getAttribute('aria-invalid') === 'true') refuse(r.target);
        });
      });
    }
    watcher.observe(input, { attributes: true, attributeFilter: ['aria-invalid'] });
  }

  /**
   * Makes a .glass-field__reveal button show and hide the password in its field: it flips
   * the input between type="password" and type="text" and sets aria-pressed, which opens
   * the eye in CSS. The caret stays where it was.
   *
   * @param {HTMLElement} button - The .glass-field__reveal.
   */
  function initReveal(button) {
    if (button.__glassReveal) return;
    const input = button.parentElement && button.parentElement.querySelector('.glass-input');
    if (!input) return;
    button.__glassReveal = true;
    button.addEventListener('click', () => {
      const shown = button.getAttribute('aria-pressed') !== 'true';
      const focused = document.activeElement === input;
      const start = input.selectionStart;
      const end = input.selectionEnd;
      input.type = shown ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(shown));
      if (focused && start != null) input.setSelectionRange(start, end);
    });
  }

  /**
   * Makes a .glass-field__clear button empty its field and hand the caret back to it, since
   * the button goes away. The page hears a normal 'input' event, as if the text had been deleted.
   *
   * @param {HTMLElement} button - The .glass-field__clear.
   */
  function initClear(button) {
    if (button.__glassClear) return;
    const input = button.parentElement && button.parentElement.querySelector('.glass-input');
    if (!input) return;
    button.__glassClear = true;
    button.addEventListener('click', () => {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    });
  }

  C.register('.glass-input', initInput);
  C.register('.glass-field__reveal', initReveal);
  C.register('.glass-field__clear', initClear);
})(typeof window !== 'undefined' ? window : this);
