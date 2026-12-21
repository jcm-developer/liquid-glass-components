/**
 * Dock: proximity magnification for .glass-dock.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { reducedMotion } = C;

  /* ── Dock ── */

  /**
   * Magnifies dock items by their distance to the pointer, like the macOS dock.
   *
   * @param {HTMLElement} el - The .glass-dock container.
   */
  function initDock(el) {
    if (el.__glassDock) return;
    el.__glassDock = true;
    const items = [...el.querySelectorAll('.glass-dock__item')];
    /** Each item's centre at rest, from the dock's centre: magnified items move, these do not. */
    let rest = null;
    el.addEventListener('pointermove', (e) => {
      if (reducedMotion.matches || e.pointerType === 'touch') return;
      const dock = el.getBoundingClientRect();
      const middle = dock.left + dock.width / 2;
      if (!rest) {
        rest = items.map((item) => {
          const r = item.getBoundingClientRect();
          return r.left + r.width / 2 - middle;
        });
      }
      el.classList.add('is-magnifying');
      items.forEach((item, i) => {
        // Measured against the resting places: the icons make room as they grow, and a
        // distance to where they are now would chase its own result.
        const d = Math.min(1, Math.abs(e.clientX - (middle + rest[i])) / 140);
        // Cosine falloff: flat at the pointer and at the edge of its reach, so neighbours
        // grow in a smooth wave instead of a tent.
        const k = (1 + Math.cos(Math.PI * d)) / 2;
        item.style.setProperty('--glass-dock-scale', (1 + k * 0.45).toFixed(3));
        item.style.setProperty('--glass-dock-lift', (-k * 8).toFixed(1) + 'px');
      });
    });
    el.addEventListener('pointerleave', () => {
      rest = null;
      el.classList.remove('is-magnifying');
      items.forEach((item) => {
        item.style.removeProperty('--glass-dock-scale');
        item.style.removeProperty('--glass-dock-lift');
      });
    });
  }

  C.register('.glass-dock', initDock);
})(typeof window !== 'undefined' ? window : this);
