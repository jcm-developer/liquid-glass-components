/**
 * Submit button: runs a piece of work and shows it on a .glass-submit.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── Submit button ── */

  /** The least time the ring shows (ms), so quick work does not flash. */
  const SUBMIT_BUSY_MIN = 600;
  /** How long the tick stays before the button is itself again (ms). */
  const SUBMIT_DONE_HOLD = 1500;
  /** How long the shake of a refused try lasts (ms), as in glass-submit.css. */
  const SUBMIT_REFUSE = 560;
  /** How long the button takes to open again (ms): the CSS spring, settled. */
  const SUBMIT_OPEN = 650;

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  /**
   * Runs some work and shows it on a submit button: it draws into a drop while the work is
   * pending, then opens again with a tick, or with a shake when it fails. While it works, a
   * second call does nothing but return the first one's promise.
   *
   * @param {HTMLElement} el - The .glass-submit, or anything inside it.
   * @param {function(): (Promise|*)} work - Starts the work; its promise is waited for.
   * @return {Promise<boolean>} Resolves when the work ends: true if it went well.
   */
  function submit(el, work) {
    const root = el.closest('.glass-submit');
    if (root.__glassSubmit) return root.__glassSubmit;
    const button = root.querySelector('.glass-submit__btn');
    const status = root.querySelector('.glass-submit__status');
    const say = (text) => { if (status) status.textContent = text || ''; };

    // The measured width goes in at once and is laid out: it is where the spring starts from.
    root.style.transition = 'none';
    root.style.setProperty('--glass-submit-w', button.offsetWidth + 'px');
    root.classList.add('is-sized');
    void button.offsetWidth;
    root.style.removeProperty('transition');
    root.classList.add('is-busy');
    button.setAttribute('aria-disabled', 'true');
    say(root.dataset.busy);

    const rest = async (ok) => {
      if (ok) {
        await wait(SUBMIT_DONE_HOLD);
        root.classList.remove('is-done');
      } else {
        await wait(SUBMIT_REFUSE);
        root.classList.remove('is-refused');
      }
      await wait(SUBMIT_OPEN);
      root.classList.remove('is-sized');
      root.style.removeProperty('--glass-submit-w');
      button.removeAttribute('aria-disabled');
      say('');
      root.__glassSubmit = null;
    };

    root.__glassSubmit = Promise.all([new Promise((done) => done(work())), wait(SUBMIT_BUSY_MIN)])
      .then(() => true, () => false)
      .then((ok) => {
        root.classList.remove('is-busy');
        root.classList.add(ok ? 'is-done' : 'is-refused');
        say(ok ? root.dataset.done : root.dataset.error);
        rest(ok);
        return ok;
      });
    return root.__glassSubmit;
  }

  C.expose('submit', submit);
})(typeof window !== 'undefined' ? window : this);
