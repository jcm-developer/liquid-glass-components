/**
 * Selection indicator: tabs, segmented controls and sidebars whose
 * selection slides, stretches and turns into a lens.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { html, blockers, resizeObserver, liquidMotion, spring, aim, animate, scrollParent,
    SPRING_SLIDE, SPRING_PRESS, SPRING_JELLY_X } = C;

  /* ── Selection indicator ── */

  /** Items an indicator can move between. */
  const ITEM_SELECTOR = '[role="tab"], [role="radio"], [data-glass-item], .glass-tabs__tab, .glass-sidebar__link';
  /** Containers that get an indicator. */
  const INDICATOR_SELECTOR = '.glass-tabs, .glass-segmented, .glass-sidebar__nav, [data-glass-indicator]';
  /** A sidebar indicator's tail: slower than its head, so it trails behind like gel. */
  const SPRING_TRAIL = { w: 9, z: 0.85 };
  /** The indicator speed (px/s) at which a tab bar's lens magnifies fully. */
  const MAGNIFY_SPEED = 600;
  /** How far a page scrolls one way (px) before a minimizing tab bar changes. */
  const MINIMIZE_TRAVEL = 12;
  /** Within this distance of the top (px) a minimizing tab bar always shows its labels. */
  const MINIMIZE_TOP = 24;

  /**
   * Returns the ARIA attribute that marks an item as selected.
   *
   * @param {Element} item - The tab, radio or link.
   * @return {string} The attribute name.
   */
  function stateAttr(item) {
    const role = item.getAttribute('role');
    if (role === 'radio') return 'aria-checked';
    if (role === 'tab') return 'aria-selected';
    return 'aria-current';
  }

  /**
   * Shows the panel of the chosen tab and hides the others', when the tabs name their panels
   * with aria-controls. The panel comes in from the side its tab is on.
   *
   * @param {HTMLElement[]} tabs - The tabs of one tablist.
   * @param {HTMLElement} tab - The chosen tab.
   * @param {boolean} forward - Whether it comes after the tab it replaces.
   */
  function showPanel(tabs, tab, forward) {
    tabs.forEach((other) => {
      const id = other.getAttribute('aria-controls');
      const panel = id && document.getElementById(id);
      if (!panel || panel.getAttribute('role') !== 'tabpanel') return;
      if (other === tab && liquidMotion()) {
        panel.style.setProperty('--glass-tabs-from', forward ? '28px' : '-28px');
        panel.style.setProperty('--glass-tabs-o', '0');
        panel.style.setProperty('--glass-tabs-blur', '4px');
      }
      panel.hidden = other !== tab;
    });
  }

  /**
   * Adds a sliding selection indicator to a tab bar, segmented control or sidebar, with
   * roving focus and arrow keys for tab and radio groups.
   *
   * @param {HTMLElement} el - The container.
   */
  function initIndicator(el) {
    if (el.__glassIndicator) return;
    const items = [...el.querySelectorAll(ITEM_SELECTOR)]
      .filter((item) => item.closest(INDICATOR_SELECTOR) === el);
    if (!items.length) return;

    // v1 markup marked selection with a class; keep it in sync so old CSS still works.
    const activeClass = (() => {
      for (const item of items) {
        for (const c of item.classList) if (c === 'active' || c.endsWith('--active')) return c;
      }
      return null;
    })();
    const isOn = (item) => {
      const attr = stateAttr(item);
      const v = item.getAttribute(attr);
      if (attr === 'aria-current') return (!!v && v !== 'false') || (!!activeClass && item.classList.contains(activeClass));
      return v === 'true';
    };
    const setOn = (item, on) => {
      const attr = stateAttr(item);
      if (attr === 'aria-current') {
        if (on) item.setAttribute(attr, 'page');
        else item.removeAttribute(attr);
      } else {
        item.setAttribute(attr, String(on));
      }
      if (activeClass) item.classList.toggle(activeClass, on);
    };
    const current = () => items.find(isOn) || null;
    const roving = items.every((item) => /^(tab|radio)$/.test(item.getAttribute('role') || ''));
    const vertical = el.getAttribute('aria-orientation') === 'vertical' || el.classList.contains('glass-sidebar__nav');
    // A tab bar's lens magnifies what it passes over: icon and label tabs only.
    const magnify = el.classList.contains('glass-tabs') && !el.classList.contains('glass-tabs--inline');

    const indicator = document.createElement('span');
    indicator.className = 'glass-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    el.prepend(indicator);
    el.classList.add('is-enhanced');

    // Spring mode: the script moves the indicator frame by frame, so the CSS transitions on
    // its geometry would only add lag. Paint properties keep their transitions.
    const springy = html.dataset.glassLiquid !== 'off';
    const geo = {
      x: spring(0, SPRING_SLIDE),
      y: spring(0, SPRING_SLIDE),
      w: spring(0, SPRING_SLIDE),
      h: spring(0, SPRING_SLIDE),
    };
    const swell = spring(1, SPRING_PRESS);
    // A sidebar's indicator leaves a gel trail: its leading edge follows geo.y, its trailing
    // edge this slower spring, so it stretches from where it left and then catches up.
    const trail = el.classList.contains('glass-sidebar__nav') ? spring(0, SPRING_TRAIL) : null;
    const springs = [geo.x, geo.y, geo.w, geo.h, swell].concat(trail ? [trail] : []);
    const motion = { frame: 0 };
    let held = false;
    if (springy) {
      indicator.style.transition = 'opacity var(--glass-duration-fast), background var(--glass-duration-fast), box-shadow var(--glass-duration-fast)';
    }

    /**
     * Writes the spring values onto the indicator. It stretches along its travel in
     * proportion to its speed, and turns into a clear lens while held or moving fast.
     */
    function render() {
      indicator.style.setProperty('--glass-ind-x', geo.x.x + 'px');
      indicator.style.setProperty('--glass-ind-w', Math.max(0, geo.w.x) + 'px');
      const speed = Math.abs(vertical ? geo.y.v : geo.x.v);
      if (trail) {
        const h = Math.max(0, geo.h.x);
        const top = Math.min(geo.y.x, trail.x);
        const length = Math.max(geo.y.x, trail.x) + h - top;
        indicator.style.setProperty('--glass-ind-y', top + 'px');
        indicator.style.setProperty('--glass-ind-h', length + 'px');
        // The longer the trail, the thinner it gets, as gel does when pulled.
        const thin = h ? Math.min(0.14, ((length - h) / h) * 0.07) : 0;
        indicator.style.scale = (1 - thin).toFixed(4) + ' 1';
        indicator.classList.toggle('is-lens', speed > 300 && !blockers.some((m) => m.matches));
        return;
      }
      indicator.style.setProperty('--glass-ind-y', geo.y.x + 'px');
      indicator.style.setProperty('--glass-ind-h', Math.max(0, geo.h.x) + 'px');
      const k = Math.min(speed / 2400, 0.16);
      const along = ((1 + k) * swell.x).toFixed(4);
      const across = ((1 - k * 0.6) * swell.x).toFixed(4);
      indicator.style.scale = vertical ? across + ' ' + along : along + ' ' + across;
      // The clear lens look stands down under the preferences that need solid fills.
      const lens = (held || speed > 300) && !blockers.some((m) => m.matches);
      indicator.classList.toggle('is-lens', lens);
      if (magnify) magnifyUnder(held ? 1 : Math.min(1, speed / MAGNIFY_SPEED));
    }

    /**
     * Grows the content of the tabs under the lens: --glass-tab-mag is 1 for a tab centred
     * under it and falls to 0 one tab away, scaled by how much of a lens it is.
     *
     * @param {number} amount - How much of a lens the indicator is, from 0 to 1.
     */
    function magnifyUnder(amount) {
      const centre = geo.x.x + geo.w.x / 2;
      // Read every position first, then write, so the frame lays out once.
      const near = items.map((item) => Math.max(0, 1 - Math.abs(item.offsetLeft + item.offsetWidth / 2 - centre) / item.offsetWidth));
      items.forEach((item, i) => {
        const mag = near[i] * amount;
        if (mag > 0.001) item.style.setProperty('--glass-tab-mag', mag.toFixed(3));
        else item.style.removeProperty('--glass-tab-mag');
      });
    }

    /**
     * Sends the indicator springing towards a box inside the container.
     *
     * @param {Object} box - The target x, y, w and h in pixels.
     * @param {boolean} smooth - Whether to spring there or jump instantly.
     */
    function travel(box, smooth) {
      const jump = !smooth || !liquidMotion();
      Object.keys(geo).forEach((key) => {
        aim(geo[key], box[key]);
        if (jump) {
          geo[key].x = box[key];
          geo[key].v = 0;
        }
      });
      if (trail) {
        aim(trail, box.y);
        if (jump) {
          trail.x = box.y;
          trail.v = 0;
        }
      }
      if (jump) render();
      else animate(motion, springs, render);
    }

    /**
     * Returns an item's box relative to the container.
     *
     * @param {HTMLElement} item - The item.
     * @return {Object} Its x, y, w and h in pixels.
     */
    function boxOf(item) {
      return { x: item.offsetLeft, y: item.offsetTop, w: item.offsetWidth, h: item.offsetHeight };
    }

    /**
     * Moves the indicator onto an item.
     *
     * @param {?HTMLElement} item - The selected item, or null to hide the indicator.
     * @param {boolean} animate - Whether to spring there or jump instantly.
     */
    function place(item, animate) {
      if (!item) {
        indicator.style.opacity = '0';
        return;
      }
      indicator.style.opacity = '';
      if (springy) {
        travel(boxOf(item), animate);
        return;
      }
      if (!animate) indicator.classList.add('is-instant');
      indicator.style.setProperty('--glass-ind-x', item.offsetLeft + 'px');
      indicator.style.setProperty('--glass-ind-y', item.offsetTop + 'px');
      indicator.style.setProperty('--glass-ind-w', item.offsetWidth + 'px');
      indicator.style.setProperty('--glass-ind-h', item.offsetHeight + 'px');
      if (!animate) {
        void indicator.offsetWidth;
        indicator.classList.remove('is-instant');
        return;
      }
      // Restart the stretch so quick successive taps each get their squash.
      indicator.classList.remove('is-stretching');
      void indicator.offsetWidth;
      indicator.classList.add('is-stretching');
      clearTimeout(indicator._timer);
      indicator._timer = setTimeout(() => indicator.classList.remove('is-stretching'), 200);
    }

    /**
     * Selects an item, updates ARIA and announces the change.
     *
     * @param {HTMLElement} item - The item to select.
     * @param {boolean} [focus] - Whether to move focus to it.
     */
    function select(item, focus) {
      if (!item || item === current()) return;
      const forward = items.indexOf(item) > items.indexOf(current());
      if (item.getAttribute('role') === 'tab') showPanel(items, item, forward);
      items.forEach((other) => {
        setOn(other, other === item);
        if (roving) other.tabIndex = other === item ? 0 : -1;
      });
      place(item, true);
      if (focus) item.focus();
      el.dispatchEvent(new CustomEvent('glass:change', {
        bubbles: true,
        detail: { item, value: item.dataset.value, index: items.indexOf(item) },
      }));
    }

    if (roving) items.forEach((item) => { item.tabIndex = isOn(item) ? 0 : -1; });
    let dragged = false;
    el.addEventListener('click', (e) => {
      // A drag already chose its item on release; the click that follows it must not.
      if (dragged) return;
      const item = e.target.closest && e.target.closest(ITEM_SELECTOR);
      if (item && items.includes(item)) select(item);
    });

    /**
     * Returns the item whose centre is closest to a point along the container's axis.
     *
     * @param {number} at - The point in pixels from the container's left edge.
     * @return {HTMLElement} The nearest item.
     */
    function nearest(at) {
      let best = items[0];
      let gap = Infinity;
      items.forEach((item) => {
        const d = Math.abs(item.offsetLeft + item.offsetWidth / 2 - at);
        if (d < gap) {
          gap = d;
          best = item;
        }
      });
      return best;
    }

    // Horizontal bars can be scrubbed: press, drag the lens across, release on an item.
    if (springy && !vertical) {
      el.style.touchAction = 'pan-y';
      // A link would start the browser's own drag and cancel the scrub.
      items.forEach((item) => { if (item.matches('a[href]')) item.draggable = false; });
      let drag = null;

      /**
       * Ends a press or drag, selecting the item under the lens when it was dragged.
       *
       * @param {boolean} commit - Whether to select the item under the lens.
       */
      const finish = (commit) => {
        if (!drag) return;
        const moved = drag.moved;
        drag = null;
        held = false;
        aim(swell, 1, SPRING_JELLY_X);
        if (moved) {
          dragged = true;
          setTimeout(() => { dragged = false; }, 0);
          const target = commit ? nearest(geo.x.to + geo.w.to / 2) : current();
          if (target && target !== current()) {
            select(target, roving);
            // A link bar navigates: released on a link, follow it as a click would.
            if (target.matches('a[href]')) target.click();
          } else place(current(), true);
        }
        animate(motion, springs, render);
      };

      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !liquidMotion()) return;
        const item = e.target.closest && e.target.closest(ITEM_SELECTOR);
        if (!item || !items.includes(item)) return;
        drag = { id: e.pointerId, x0: e.clientX, moved: false };
        // Pressing the selected item lifts it into a lens straight away.
        if (item === current()) {
          held = true;
          aim(swell, 1.12, SPRING_PRESS);
          animate(motion, springs, render);
        }
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved) {
          if (Math.abs(e.clientX - drag.x0) < 6) return;
          drag.moved = true;
          held = true;
          aim(swell, 1.12, SPRING_PRESS);
          el.setPointerCapture(e.pointerId);
        }
        const at = e.clientX - el.getBoundingClientRect().left - el.clientLeft;
        const under = nearest(at);
        const first = items[0];
        const last = items[items.length - 1];
        const w = under.offsetWidth;
        const x = Math.max(first.offsetLeft, Math.min(last.offsetLeft + last.offsetWidth - w, at - w / 2));
        travel({ x, y: under.offsetTop, w, h: under.offsetHeight }, true);
      });
      el.addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) finish(true); });
      el.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) finish(false); });
      el.addEventListener('lostpointercapture', (e) => { if (drag && e.pointerId === drag.id) finish(true); });
    }
    if (roving) {
      el.addEventListener('keydown', (e) => {
        const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
        const next = vertical ? 'ArrowDown' : 'ArrowRight';
        const index = items.indexOf(current());
        let target = null;
        if (e.key === prev) target = items[(index - 1 + items.length) % items.length];
        else if (e.key === next) target = items[(index + 1) % items.length];
        else if (e.key === 'Home') target = items[0];
        else if (e.key === 'End') target = items[items.length - 1];
        if (!target) return;
        e.preventDefault();
        select(target, true);
      });
    }

    const sync = () => place(current(), false);
    if (resizeObserver) new ResizeObserver(sync).observe(el);
    // Item widths change once web fonts load.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
    sync();
    el.__glassIndicator = { select, sync, items, current };
  }

  /**
   * Minimizes a .glass-tabs--minimize tab bar to its icons while the page scrolls down, and
   * opens its labels again when it scrolls back up, reaches the top or the bar takes focus.
   * It follows its nearest scrolling ancestor, else the window.
   *
   * @param {HTMLElement} el - The tab bar.
   */
  function initMinimize(el) {
    if (el.__glassMinimize) return;
    el.__glassMinimize = true;
    const scroller = scrollParent(el);
    const top = () => (scroller ? scroller.scrollTop : global.scrollY);
    let last = top();
    let run = 0;
    const set = (on) => el.classList.toggle('is-minimized', on);
    (scroller || global).addEventListener('scroll', () => {
      const y = top();
      const d = y - last;
      last = y;
      // Distance travelled in one direction: a change of direction starts it again.
      run = Math.sign(d) === Math.sign(run) ? run + d : d;
      if (y <= MINIMIZE_TOP) set(false);
      else if (run > MINIMIZE_TRAVEL) set(true);
      else if (run < -MINIMIZE_TRAVEL) set(false);
    }, { passive: true });
    el.addEventListener('focusin', () => set(false));
  }

  /**
   * Selects an item of an initialised tab bar, segmented control or sidebar.
   *
   * @param {HTMLElement} container - The indicator container.
   * @param {number|HTMLElement} target - The item or its index.
   */
  function select(container, target) {
    const api = container && container.__glassIndicator;
    if (!api) return;
    api.select(typeof target === 'number' ? api.items[target] : target);
  }

  C.register(INDICATOR_SELECTOR, initIndicator);
  C.register('.glass-tabs--minimize', initMinimize);
  C.expose('select', select);
})(typeof window !== 'undefined' ? window : this);
