/**
 * Modal and Sheet: a .glass-modal that grows out of the button that opened it, and a
 * .glass-modal--sheet that the hand can drag between detents and pull down to close.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { liquidMotion, spring, aim, animate, rubberBand, lerp, smoothstep } = C;

  /* ── Modal ── */

  /** Growing out of the button, horizontal axis: it inflates a little past its size. */
  const SPRING_MODAL_OPEN_X = { w: 15, z: 0.62 };
  /** Vertical axis: a beat slower, so the panel wobbles like gel as it lands. */
  const SPRING_MODAL_OPEN_Y = { w: 12, z: 0.55 };
  /** Going back into the button: quick, without bounce. */
  const SPRING_MODAL_CLOSE = { w: 26, z: 1 };
  /** How long a closing dialog stays on screen while it goes back into its button (ms). */
  const MODAL_RETURN = 380;
  /** A press this recent (ms) is taken as the one that opened a dialog. */
  const OPENER_GAP = 1000;

  let lastPress = null;
  let lastPressAt = 0;
  let tracking = false;

  /**
   * Remembers the last button or link pressed, the likely opener of a dialog that opens next.
   * One listener serves every dialog.
   */
  function trackPresses() {
    if (tracking) return;
    tracking = true;
    document.addEventListener('click', (e) => {
      const hit = e.target.closest && e.target.closest('button, a, [role="button"]');
      if (!hit) return;
      lastPress = hit;
      lastPressAt = performance.now();
    }, true);
  }

  /**
   * Finds the control that opened a dialog: the only element that names it (data-dialog,
   * commandfor or aria-controls), else the button pressed just before it opened.
   *
   * @param {HTMLDialogElement} dialog - The dialog.
   * @return {?HTMLElement} The opener, or null when there is none to grow from.
   */
  function openerOf(dialog) {
    let found = null;
    if (dialog.id) {
      const id = CSS.escape(dialog.id);
      const named = [...document.querySelectorAll(`[data-dialog="${id}"], [commandfor="${id}"], [aria-controls="${id}"]`)];
      if (named.includes(lastPress)) found = lastPress;
      else if (named.length === 1) found = named[0];
    }
    if (!found && lastPress && performance.now() - lastPressAt < OPENER_GAP && !dialog.contains(lastPress)) found = lastPress;
    return found && found.getBoundingClientRect().width ? found : null;
  }

  /**
   * Makes a centred .glass-modal grow out of the button that opened it: the button's glass
   * travels to the centre and inflates into the panel, its content surfacing last; on close it
   * goes back into the button. With no button to grow from, or under reduced motion, the CSS
   * entrance and exit play.
   *
   * @param {HTMLDialogElement} dialog - The .glass-modal.
   * @param {HTMLElement} panel - Its .glass-modal__panel.
   */
  function initGrow(dialog, panel) {
    const st = { frame: 0, x: spring(0, SPRING_MODAL_OPEN_X), y: spring(0, SPRING_MODAL_OPEN_Y) };
    let opener = null;
    let from = null;
    let to = null;
    let radius = 0;

    /** Writes the panel's place, size, corners and content opacity from the two springs. */
    const render = () => {
      const sx = Math.max(0.01, lerp(from.width / to.width, 1, st.x.x));
      const sy = Math.max(0.01, lerp(from.height / to.height, 1, st.y.x));
      const dx = (from.left + from.width / 2) - (to.left + to.width / 2);
      const dy = (from.top + from.height / 2) - (to.top + to.height / 2);
      // The corners keep their drawn size under the stretch: the button's pill grows into the
      // panel's radius.
      const r = lerp(from.height / 2, radius, Math.min(1, Math.max(0, st.x.x)));
      panel.style.setProperty('--glass-modal-x', (dx * (1 - st.x.x)).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-y', (dy * (1 - st.y.x)).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-sx', sx.toFixed(4));
      panel.style.setProperty('--glass-modal-sy', sy.toFixed(4));
      panel.style.setProperty('--glass-modal-rx', (r / sx).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-ry', (r / sy).toFixed(2) + 'px');
      panel.style.setProperty('--glass-modal-content', smoothstep(0.45, 0.95, st.x.x).toFixed(3));
    };

    /** Puts everything back once the panel is home in its button. */
    const settleClosed = () => {
      dialog.classList.remove('is-liquid');
      dialog.style.removeProperty('transition-duration');
      ['x', 'y', 'sx', 'sy', 'rx', 'ry', 'content'].forEach((p) => panel.style.removeProperty('--glass-modal-' + p));
      if (opener) opener.style.removeProperty('opacity');
      opener = null;
    };

    const open = () => {
      const by = openerOf(dialog);
      if (!liquidMotion() || !by) return;
      if (opener && opener !== by) opener.style.removeProperty('opacity');
      opener = by;
      from = opener.getBoundingClientRect();
      // Measure the panel where it rests: is-liquid drops the CSS entrance first.
      const fresh = !dialog.classList.contains('is-liquid');
      dialog.classList.add('is-liquid');
      dialog.style.transitionDuration = MODAL_RETURN + 'ms';
      if (fresh) {
        ['x', 'y', 'sx', 'sy'].forEach((p) => panel.style.removeProperty('--glass-modal-' + p));
        st.x.x = 0;
        st.x.v = 0;
        st.y.x = 0;
        st.y.v = 0;
      }
      to = panel.getBoundingClientRect();
      if (!fresh) {
        // Reopened on its way back: measure without the transform it still carries.
        const sx = parseFloat(panel.style.getPropertyValue('--glass-modal-sx')) || 1;
        const sy = parseFloat(panel.style.getPropertyValue('--glass-modal-sy')) || 1;
        const w = to.width / sx;
        const h = to.height / sy;
        to = { left: to.left + to.width / 2 - w / 2, top: to.top + to.height / 2 - h / 2, width: w, height: h };
      }
      radius = parseFloat(global.getComputedStyle(panel).borderTopLeftRadius) || 0;
      opener.style.opacity = '0';
      aim(st.x, 1, SPRING_MODAL_OPEN_X);
      aim(st.y, 1, SPRING_MODAL_OPEN_Y);
      render();
      animate(st, [st.x, st.y], render);
    };

    const close = () => {
      if (!dialog.classList.contains('is-liquid') || !opener) return;
      if (!liquidMotion() || !opener.isConnected) {
        settleClosed();
        return;
      }
      from = opener.getBoundingClientRect();
      aim(st.x, 0, SPRING_MODAL_CLOSE);
      aim(st.y, 0, SPRING_MODAL_CLOSE);
      animate(st, [st.x, st.y], render, settleClosed);
    };

    new MutationObserver(() => (dialog.open ? open() : close()))
      .observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }

  /* ── Sheet ── */

  /** Where the sheet settles after a drag or as it opens: a rebound with a small overshoot. */
  const SPRING_SHEET = { w: 16, z: 0.62 };
  /** The bulge of the top edge: soft, so it jiggles back like gel. */
  const SPRING_SHEET_BULGE = { w: 18, z: 0.35 };
  /** Leaving after a drag down: quick, without bounce. */
  const SPRING_SHEET_CLOSE = { w: 22, z: 1 };
  /** How far past its top the sheet can be pulled (px). */
  const SHEET_PULL = 60;
  /** How much of that pull bulges the top edge instead of moving it. */
  const SHEET_BULGE = 0.5;
  /** A flick down faster than this (px/s) closes the sheet. */
  const SHEET_FLICK = 900;
  /** How far into the future a release is projected to pick its detent (s). */
  const SHEET_PROJECT = 0.18;
  /** Dragged down past this share of what shows, the sheet closes. */
  const SHEET_CLOSE_SHARE = 0.35;
  /** The medium detent of a .glass-modal--detents sheet: this share of the viewport shows. */
  const SHEET_MEDIUM = 0.5;
  /** Where a drag can start: the grabber, the header or the panel's own padding. */
  const SHEET_HANDLE = '.glass-modal__grabber, .glass-modal__header';
  /** Controls that keep their press, even inside the header. */
  const SHEET_CONTROLS = 'button, a, input, select, textarea, label, [contenteditable], [tabindex]';

  /**
   * Makes a .glass-modal--sheet draggable. It rises on a spring; a drag down follows the hand
   * and, released far enough or flicked, closes the sheet; a pull past the top resists like a
   * rubber band while the top edge bulges, and lets go with a rebound. A
   * .glass-modal--detents sheet rests at a medium detent first and opens to large on a drag
   * up, a scroll or focus below the fold.
   *
   * @param {HTMLDialogElement} dialog - The .glass-modal--sheet.
   * @param {HTMLElement} panel - Its .glass-modal__panel.
   */
  function initSheet(dialog, panel) {
    const st = { frame: 0, y: spring(0, SPRING_SHEET), b: spring(0, SPRING_SHEET_BULGE) };
    const detented = dialog.classList.contains('glass-modal--detents');
    let drag = null;
    let closing = false;

    /**
     * Returns the offsets the sheet can rest at, smallest (highest) first.
     *
     * @return {number[]} The offsets from fully open, in pixels.
     */
    const detents = () => {
      if (!detented) return [0];
      const medium = Math.max(0, panel.offsetHeight - global.innerHeight * SHEET_MEDIUM);
      return medium > 0 ? [0, medium] : [0];
    };

    const render = () => {
      panel.style.setProperty('--glass-sheet-y', st.y.x.toFixed(2) + 'px');
      panel.style.setProperty('--glass-sheet-bulge', Math.max(0, st.b.x).toFixed(2) + 'px');
    };

    const reset = () => {
      dialog.classList.remove('is-liquid');
      panel.style.removeProperty('--glass-sheet-y');
      panel.style.removeProperty('--glass-sheet-bulge');
    };

    /**
     * Springs the sheet to an offset.
     *
     * @param {number} y - The offset from fully open, in pixels.
     * @param {number} [v] - The velocity to leave with, in px/s.
     */
    const settle = (y, v) => {
      aim(st.y, y, SPRING_SHEET);
      if (v != null) st.y.v = v;
      aim(st.b, 0, SPRING_SHEET_BULGE);
      animate(st, [st.y, st.b], render);
    };

    const open = () => {
      closing = false;
      if (!liquidMotion()) return;
      dialog.classList.add('is-liquid');
      const rest = detents();
      st.y.x = panel.offsetHeight;
      st.y.v = 0;
      st.b.x = 0;
      render();
      settle(rest[rest.length - 1]);
    };

    /** Opens a detented sheet all the way. */
    const expand = () => {
      if (dialog.classList.contains('is-liquid') && !drag && st.y.to > 0) settle(0);
    };

    new MutationObserver(() => {
      if (dialog.open) open();
      else if (!closing) reset();
    }).observe(dialog, { attributes: true, attributeFilter: ['open'] });

    panel.addEventListener('pointerdown', (e) => {
      if (!dialog.open || e.button !== 0 || !liquidMotion()) return;
      if (e.target.closest(SHEET_CONTROLS) && e.target !== panel) return;
      if (e.target !== panel && !e.target.closest(SHEET_HANDLE)) return;
      dialog.classList.add('is-liquid');
      drag = { id: e.pointerId, y0: e.clientY, from: st.y.x, last: e.clientY, at: performance.now(), v: 0 };
      panel.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    panel.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      const dt = Math.max(1, now - drag.at) / 1000;
      // Smoothed, so one jittery event does not decide a flick.
      drag.v = drag.v * 0.6 + ((e.clientY - drag.last) / dt) * 0.4;
      drag.last = e.clientY;
      drag.at = now;
      const raw = drag.from + e.clientY - drag.y0;
      let y = raw;
      let bulge = 0;
      if (raw < 0) {
        const pulled = rubberBand(-raw, SHEET_PULL);
        y = -pulled * (1 - SHEET_BULGE);
        bulge = pulled * SHEET_BULGE;
      }
      st.y.x = st.y.to = y;
      st.b.x = st.b.to = bulge;
      st.y.v = st.b.v = 0;
      render();
    });

    /**
     * Ends a drag: closes the sheet, or sends it to the nearest detent.
     *
     * @param {PointerEvent} e - The pointerup or pointercancel.
     */
    const release = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const v = drag.v;
      drag = null;
      const rest = detents();
      const lowest = rest[rest.length - 1];
      const shown = panel.offsetHeight - lowest;
      const projected = st.y.x + v * SHEET_PROJECT;
      if (e.type === 'pointerup' && ((v > SHEET_FLICK && st.y.x > 0) || projected > lowest + shown * SHEET_CLOSE_SHARE)) {
        closing = true;
        aim(st.y, panel.offsetHeight + 24, SPRING_SHEET_CLOSE);
        st.y.v = Math.max(v, 0);
        aim(st.b, 0, SPRING_SHEET_BULGE);
        animate(st, [st.y, st.b], render, () => {
          dialog.close();
          closing = false;
          reset();
        });
        return;
      }
      const target = rest.reduce((best, d) => (Math.abs(d - projected) < Math.abs(best - projected) ? d : best), rest[0]);
      settle(target, v);
    };
    panel.addEventListener('pointerup', release);
    panel.addEventListener('pointercancel', release);

    if (detented) {
      panel.addEventListener('wheel', (e) => { if (e.deltaY > 0) expand(); }, { passive: true });
      panel.addEventListener('focusin', (e) => {
        if (e.target.getBoundingClientRect().bottom > global.innerHeight) expand();
      });
    }
  }

  /**
   * Gives a dialog its motion: the centred modal grows from its button, the sheet drags.
   * Alerts keep their CSS pop: they are not waved or dragged away.
   *
   * @param {HTMLElement} dialog - The .glass-modal.
   */
  function initModal(dialog) {
    if (dialog.__glassModal || dialog.tagName !== 'DIALOG') return;
    const panel = dialog.querySelector('.glass-modal__panel');
    if (!panel || dialog.classList.contains('glass-modal--alert')) return;
    dialog.__glassModal = true;
    trackPresses();
    if (dialog.classList.contains('glass-modal--sheet')) initSheet(dialog, panel);
    else initGrow(dialog, panel);
  }

  C.register('.glass-modal', initModal);
})(typeof window !== 'undefined' ? window : this);
