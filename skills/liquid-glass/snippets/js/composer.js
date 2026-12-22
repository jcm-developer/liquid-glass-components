/**
 * Composer: a message field that grows like gel, sends on Enter and fires 'glass:send'.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { coarse, liquidMotion, spring, aim, animate } = C;

  /* ── Composer ── */

  /** The field's height, in pixels: it lands on the new line with a small overshoot. */
  const SPRING_COMPOSER_GROW = { w: 20, z: 0.66 };
  /** The glass's own give, as a share of its size: loose, so it jiggles back like gel. */
  const SPRING_COMPOSER_GIVE = { w: 21, z: 0.32 };
  /** How hard an added pixel of height stretches the glass (1/s per px). */
  const COMPOSER_STRETCH = 0.05;
  /** The most added height that counts, so a long paste does not throw the glass (px). */
  const COMPOSER_STRETCH_MAX = 40;
  /** How hard sending squashes it (1/s). */
  const COMPOSER_SQUASH = 1.6;

  /**
   * Runs a .glass-composer: Enter sends (Shift + Enter, or Enter on a touch keyboard, breaks
   * the line), a suggestion fills the field, and sending fires a bubbling, cancelable
   * 'glass:send' ({ value }) and empties the field unless it is cancelled. A form with an action
   * is left to submit; an empty message or aria-busy="true" holds it. With spring physics the
   * field's height rides a spring and the glass stretches with it
   * (--glass-composer-sx, --glass-composer-sy under is-liquid).
   *
   * @param {HTMLFormElement} form - The .glass-composer.
   */
  function initComposer(form) {
    if (form.__glassComposer) return;
    const field = form.querySelector('.glass-composer__field');
    if (!field) return;
    const icon = form.querySelector('.glass-composer__send svg');
    const st = { frame: 0, h: spring(0, SPRING_COMPOSER_GROW), give: spring(0, SPRING_COMPOSER_GIVE) };
    form.__glassComposer = st;

    const render = () => {
      field.style.height = st.h.x.toFixed(2) + 'px';
      form.style.setProperty('--glass-composer-sy', (1 + st.give.x).toFixed(4));
      form.style.setProperty('--glass-composer-sx', (1 - st.give.x * 0.4).toFixed(4));
    };
    const rest = () => {
      form.classList.remove('is-liquid');
      form.style.removeProperty('--glass-composer-sx');
      form.style.removeProperty('--glass-composer-sy');
      field.style.overflowY = '';
    };

    /**
     * Measures the height the text asks for, within the field's own limits.
     *
     * @return {{h: number, full: boolean}} The height in pixels, and whether the text needs more
     *     than the field may take.
     */
    const wanted = () => {
      const now = field.style.height;
      field.style.height = 'auto';
      const max = parseFloat(global.getComputedStyle(field).maxHeight) || Infinity;
      const text = field.scrollHeight;
      field.style.height = now;
      return { h: Math.min(text, max), full: text > max };
    };

    /**
     * Takes the field to the height of its text, on the spring when it may move.
     *
     * @param {number} [kick] - A push on the glass, as a share of its size per second.
     */
    const fit = (kick) => {
      const { h, full } = wanted();
      if (!liquidMotion() || !st.h.to) {
        // No motion, or the first measure: nothing to move from.
        st.h.x = st.h.to = h;
        field.style.height = h + 'px';
        if (!kick || !liquidMotion()) return;
      }
      const by = h - st.h.to;
      if (!by && !kick) return;
      aim(st.h, h);
      st.give.v += Math.max(-COMPOSER_STRETCH_MAX, Math.min(COMPOSER_STRETCH_MAX, by)) * COMPOSER_STRETCH + (kick || 0);
      form.classList.add('is-liquid');
      // A field still growing is shorter than its text for a moment: no scrollbar for that.
      field.style.overflowY = full ? '' : 'hidden';
      render();
      animate(st, [st.h, st.give], render, rest);
    };

    /** Empties the field after a send: the arrow flies off and the glass gives. */
    const sent = () => {
      field.value = '';
      if (icon && liquidMotion()) {
        form.classList.remove('is-sending');
        void form.offsetWidth; // restart the arrow
        form.classList.add('is-sending');
      }
      fit(-COMPOSER_SQUASH);
    };

    field.addEventListener('input', () => fit());
    field.addEventListener('keydown', (e) => {
      // While an input method composes a word, Enter accepts the word.
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || coarse.matches) return;
      e.preventDefault();
      form.requestSubmit();
    });
    form.addEventListener('click', (e) => {
      const suggestion = e.target.closest && e.target.closest('.glass-composer__suggestion');
      if (!suggestion) return;
      field.value = suggestion.textContent.trim();
      field.focus();
      fit();
    });
    form.addEventListener('submit', (e) => {
      const value = field.value.trim();
      if (!value || form.getAttribute('aria-busy') === 'true') {
        e.preventDefault();
        return;
      }
      if (form.hasAttribute('action')) return;
      e.preventDefault();
      const event = new CustomEvent('glass:send', { bubbles: true, cancelable: true, detail: { value } });
      if (form.dispatchEvent(event)) sent();
    });
    form.addEventListener('animationend', (e) => {
      if (e.animationName === 'glass-composer-send') form.classList.remove('is-sending');
    });
    // A new width wraps the text anew; a hidden composer measures once it shows.
    if ('ResizeObserver' in global) {
      let width = 0;
      new ResizeObserver(() => {
        if (!field.clientWidth || field.clientWidth === width) return;
        width = field.clientWidth;
        st.h.x = st.h.to = wanted().h;
        field.style.height = st.h.x + 'px';
      }).observe(field);
    }
  }

  C.register('.glass-composer', initComposer);
})(typeof window !== 'undefined' ? window : this);
