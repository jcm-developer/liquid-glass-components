/**
 * Radio: the fill of a .glass-radio travels from the old choice to the new one as a drop.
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

  /* ── Radio ── */

  /** The drop overshoots the new choice a little and settles. */
  const SPRING_RADIO = { w: 15, z: 0.62 };
  /** How much longer the drop gets along its way, at mid flight (1 = twice as long). */
  const RADIO_STRETCH = 0.55;
  /** How much thinner it gets across at the same moment. */
  const RADIO_SQUEEZE = 0.22;
  /** The part of the way after which the dot starts to grow back (0..1). */
  const RADIO_DOT_FROM = 0.7;
  /** Custom properties the flight writes, cleared when it ends. */
  const RADIO_PROPS = ['--glass-radio-x', '--glass-radio-y', '--glass-radio-sx', '--glass-radio-sy', '--glass-radio-dot'];

  /**
   * Finds where a radio's group keeps its last checked label: radios share a group by name
   * inside the same form, or inside the document when they have none.
   *
   * @param {HTMLInputElement} input - A radio input.
   * @return {Object} The record: group name to the .glass-radio last checked.
   */
  function radioGroups(input) {
    const root = input.form || document;
    if (!root.__glassRadios) root.__glassRadios = {};
    return root.__glassRadios;
  }

  /**
   * Makes a .glass-radio receive its fill from the choice it replaces: on change, the accent
   * disc starts over the old mark, stretches along the way and springs into the new one,
   * and the dot grows back at the end. It sets .is-liquid and the --glass-radio-*
   * properties while it flies. Without spring physics, or with no earlier choice in sight,
   * the CSS fills the mark in place.
   *
   * @param {HTMLElement} el - The .glass-radio label.
   */
  function initRadio(el) {
    if (el.__glassRadio) return;
    const input = el.querySelector('.glass-radio__input');
    const mark = el.querySelector('.glass-radio__mark');
    if (!input || !mark) return;
    const st = { frame: 0, p: spring(1, SPRING_RADIO) };
    el.__glassRadio = st;
    if (input.checked) radioGroups(input)[input.name] = el;

    /** Ends the flight and hands the mark back to the CSS. */
    const land = () => {
      el.classList.remove('is-liquid');
      RADIO_PROPS.forEach((prop) => el.style.removeProperty(prop));
    };

    input.addEventListener('change', () => {
      if (!input.checked) return;
      const groups = radioGroups(input);
      const from = groups[input.name];
      groups[input.name] = el;
      const fromMark = from && from !== el && from.isConnected && from.querySelector('.glass-radio__mark');
      if (!fromMark || !liquidMotion()) return;
      const a = fromMark.getBoundingClientRect();
      const b = mark.getBoundingClientRect();
      if (!a.width || !b.width) return;
      // Centres, so a mark still swollen from the press does not shift the path.
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const dy = a.top + a.height / 2 - (b.top + b.height / 2);
      const sideways = Math.abs(dx) > Math.abs(dy);
      st.p.x = 0;
      st.p.v = 0;
      aim(st.p, 1, SPRING_RADIO);
      const render = () => {
        const p = st.p.x;
        const mid = Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
        const along = 1 + RADIO_STRETCH * mid;
        const across = 1 - RADIO_SQUEEZE * mid;
        el.style.setProperty('--glass-radio-x', (dx * (1 - p)).toFixed(2) + 'px');
        el.style.setProperty('--glass-radio-y', (dy * (1 - p)).toFixed(2) + 'px');
        el.style.setProperty('--glass-radio-sx', (sideways ? along : across).toFixed(4));
        el.style.setProperty('--glass-radio-sy', (sideways ? across : along).toFixed(4));
        el.style.setProperty('--glass-radio-dot', Math.min(1.15, Math.max(0, (p - RADIO_DOT_FROM) / (1 - RADIO_DOT_FROM))).toFixed(4));
      };
      el.classList.add('is-liquid');
      render();
      animate(st, [st.p], render, land);
    });
  }

  C.register('.glass-radio', initRadio);
})(typeof window !== 'undefined' ? window : this);
