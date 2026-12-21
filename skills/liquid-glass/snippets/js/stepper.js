/**
 * Stepper: a .glass-stepper whose number rolls like a counter and whose pill gives at a limit.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate } = C;

  /* ── Stepper ── */

  /** The number rolls in and settles with a small overshoot. */
  const SPRING_STEPPER_ROLL = { w: 22, z: 0.7 };
  /** The pill's give at a limit: loose, so it wobbles back like gel. */
  const SPRING_STEPPER_GIVE = { w: 30, z: 0.32 };
  /** How fast the pill is pushed when a press goes past a limit (px/s). */
  const STEPPER_GIVE_PUSH = 340;
  /** How long a button is held before it starts to repeat (ms). */
  const STEPPER_HOLD = 420;
  /** The time between repeats while it is held (ms). */
  const STEPPER_REPEAT = 90;

  /**
   * Reads a number from a data attribute.
   *
   * @param {HTMLElement} el - The element.
   * @param {string} name - The data key.
   * @param {number} fallback - The value when it is missing or not a number.
   * @return {number} The number.
   */
  function dataNumber(el, name, fallback) {
    const v = parseFloat(el.dataset[name]);
    return Number.isFinite(v) ? v : fallback;
  }

  /**
   * Turns a .glass-stepper into a working stepper. Its buttons ([data-glass-step] = -1 or 1)
   * move the value by data-step within data-min and data-max; at a limit the button gets
   * aria-disabled. With spring physics the old number rolls out as the new one rolls in
   * (--glass-stepper-roll, --glass-stepper-dir), a press past a limit pushes the pill
   * (--glass-stepper-give), and holding a button repeats it. Fires 'glass:change'
   * ({ value }) on the stepper.
   *
   * @param {HTMLElement} el - The .glass-stepper.
   */
  function initStepper(el) {
    if (el.__glassStepper) return;
    const output = el.querySelector('.glass-stepper__value');
    const buttons = [...el.querySelectorAll('[data-glass-step]')];
    if (!output || !buttons.length) return;
    const st = { frame: 0, roll: spring(0, SPRING_STEPPER_ROLL), give: spring(0, SPRING_STEPPER_GIVE) };
    el.__glassStepper = st;
    const min = dataNumber(el, 'min', -Infinity);
    const max = dataNumber(el, 'max', Infinity);
    const step = dataNumber(el, 'step', 1);
    // Decimal places of the step, so 0.1 + 0.2 shows as 0.3.
    const places = (String(step).split('.')[1] || '').length;
    let value = parseFloat(output.textContent) || 0;
    let repeat = 0;

    const show = (v) => v.toFixed(places);

    /** Marks the button at a limit as unavailable. */
    const limits = () => {
      buttons.forEach((b) => {
        const dir = Number(b.dataset.glassStep);
        const stuck = dir < 0 ? value - step < min : value + step > max;
        if (stuck) b.setAttribute('aria-disabled', 'true');
        else b.removeAttribute('aria-disabled');
      });
    };

    const render = () => {
      output.style.setProperty('--glass-stepper-roll', st.roll.x.toFixed(4));
      el.style.setProperty('--glass-stepper-give', st.give.x.toFixed(2) + 'px');
    };
    const rest = () => {
      el.classList.remove('is-liquid');
      el.style.removeProperty('--glass-stepper-give');
      output.style.removeProperty('--glass-stepper-roll');
      output.textContent = show(value);
    };
    const run = () => {
      el.classList.add('is-liquid');
      animate(st, [st.roll, st.give], render, rest);
    };

    /**
     * Moves the value one step.
     *
     * @param {number} dir - -1 or 1.
     * @return {boolean} False when the value was already at its limit.
     */
    function move(dir) {
      const next = Math.round((value + dir * step) * 1e6) / 1e6;
      if (next < min || next > max) {
        if (liquidMotion()) {
          // A push in the direction of the press; the spring brings the pill back.
          st.give.v += dir * STEPPER_GIVE_PUSH;
          run();
        }
        return false;
      }
      const was = value;
      value = next;
      limits();
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { value } }));
      if (!liquidMotion()) {
        output.textContent = show(value);
        return true;
      }
      // The old number leaves the way the value went; the new one comes from the other side.
      output.style.setProperty('--glass-stepper-dir', String(dir > 0 ? 1 : -1));
      output.innerHTML = '';
      const now = document.createElement('span');
      now.className = 'glass-stepper__now';
      now.textContent = show(value);
      const old = document.createElement('span');
      old.className = 'glass-stepper__was';
      old.setAttribute('aria-hidden', 'true');
      old.textContent = show(was);
      output.append(now, old);
      st.roll.x = 1;
      st.roll.v = 0;
      aim(st.roll, 0);
      render();
      run();
      return true;
    }

    const stop = () => {
      global.clearTimeout(repeat);
      repeat = 0;
    };

    buttons.forEach((b) => {
      const dir = Number(b.dataset.glassStep) < 0 ? -1 : 1;
      let held = false;
      b.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        held = false;
        stop();
        const again = () => {
          held = true;
          if (move(dir)) repeat = global.setTimeout(again, STEPPER_REPEAT);
        };
        repeat = global.setTimeout(again, STEPPER_HOLD);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => b.addEventListener(type, stop));
      b.addEventListener('click', () => {
        // A hold already stepped; its click only ends it.
        if (held) {
          held = false;
          return;
        }
        move(dir);
      });
    });
    el.addEventListener('keydown', (e) => {
      const dir = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      move(dir);
    });
    limits();
  }

  C.register('.glass-stepper', initStepper);
})(typeof window !== 'undefined' ? window : this);
