/**
 * Navigation bar: scroll edge and collapsing title for .glass-nav-bar.
 *
 * Liquid Glass Components v2.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { html } = C;

  /* ── Navigation bar ── */

  /**
   * Finds the element that scrolls a navigation bar: its nearest ancestor with a scrollable
   * overflow, or null when the window scrolls it.
   *
   * @param {HTMLElement} el - The .glass-nav-bar.
   * @return {?HTMLElement} The scroll container, or null for the window.
   */
  function scrollParent(el) {
    for (let node = el.parentElement; node && node !== document.body && node !== html; node = node.parentElement) {
      const overflow = global.getComputedStyle(node).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') return node;
    }
    return null;
  }

  /**
   * Shows the scroll edge once content moves under a navigation bar, and moves the title
   * into the bar once the large title has scrolled beneath it.
   *
   * @param {HTMLElement} el - The .glass-nav-bar.
   */
  function initNavBar(el) {
    if (el.__glassNavBar) return;
    el.__glassNavBar = true;
    el.classList.add('is-enhanced');
    const scroller = scrollParent(el);
    const target = scroller || global;
    const largeTitle = (scroller || document).querySelector('.glass-nav-bar__large-title');
    let frame = 0;

    /** Recomputes both states from the current scroll position. */
    function sync() {
      frame = 0;
      const top = scroller ? scroller.scrollTop : global.scrollY;
      el.classList.toggle('is-scrolled', top > 0);
      const collapsed = largeTitle
        ? largeTitle.getBoundingClientRect().bottom <= el.getBoundingClientRect().bottom
        : top > 0;
      el.classList.toggle('is-collapsed', collapsed);
    }
    target.addEventListener('scroll', () => {
      if (!frame) frame = global.requestAnimationFrame(sync);
    }, { passive: true });
    sync();
  }

  C.register('.glass-nav-bar', initNavBar);
})(typeof window !== 'undefined' ? window : this);
