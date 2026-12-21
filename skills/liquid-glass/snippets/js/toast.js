/**
 * Toasts: the toaster behind LiquidGlass.toast().
 *
 * Liquid Glass Components v2.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { html, SVG_NS, spring, rubberBand } = C;

  /* ── Toasts ──
   *
   * Ported from Liquid Glass UI's GlassToast (MIT License, Copyright (c) 2026 Bilal Abdullah
   * Gürşen, https://github.com/bilalgursen/liquid-glass), with its numbers: ARRIVE, LEAVE,
   * HAZE, the gap and the header. The original leans the page in towards a toast as it arrives,
   * drawing the page into WebGL; here the page stays still, as the original does without WebGL.
   * The queue, the timers, the stack's measures and the swipe are the toaster's own (UI SDK's in
   * the original).
   */

  /** A toast grows from `from` of its size on this spring as it fades up (Dialog's pane spring). */
  const TOAST_ARRIVE = { from: 0.8, mass: 1, stiffness: 256, damping: 19.2 };
  /** A toast goes where it stands: what it says blurs away and the glass fades as it grows. */
  const TOAST_LEAVE = { time: 0.15, blur: 10, scale: 1.03 };
  /** The header's frost: how far it reaches past the row, its ramps, its layers and its peak. */
  const TOAST_HAZE = { x: 40, top: 50, bottom: 40, rampX: 143, rampTop: 120, rampBottom: 0, layers: 4, peak: 2 };
  /** The toasts' frost (px), which the header's frost is measured against. */
  const TOAST_BLUR = 10.25;
  /** The gap between the toasts of an open list, and the header's row and room (px). */
  const TOAST_GAP = 10;
  const TOAST_ROW = 44;
  const TOAST_HEAD = TOAST_ROW + 10;
  /** How far a swipe must go (px), or how fast (px/ms), to send a toast away. */
  const TOAST_SWIPE = { distance: 45, speed: 0.11 };
  const TOAST_TYPES = ['success', 'info', 'warning', 'error', 'loading'];
  const TOAST_ICONS = {
    success: '<circle cx="12" cy="12" r="9" opacity="0.35"/><path data-glass-draw d="M8 12.5l2.75 2.75L16 9.5"/>',
    info: '<circle cx="12" cy="12" r="9" opacity="0.35"/><path d="M12 11v5.5M12 7.75v.01"/>',
    warning: '<path d="M12 4.5l8.5 14.5h-17z" opacity="0.35"/><path d="M12 10.5v3.75M12 16.9v.01"/>',
    error: '<circle cx="12" cy="12" r="9" opacity="0.35"/><path d="M9 9l6 6M15 9l-6 6"/>',
    loading: '<circle cx="12" cy="12" r="9" opacity="0.2"/><path d="M21 12a9 9 0 0 0-9-9"/>',
  };
  const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /**
   * Returns a spring from 0 to 1 as a CSS linear() easing and the time it is sampled over, so
   * CSS runs it and the toast needs no frame of script to arrive.
   *
   * @param {Object} s - mass, stiffness and damping.
   * @return {Object} time in seconds and the easing.
   */
  function springEasing(s) {
    const omega = Math.sqrt(Math.max(1, s.stiffness) / Math.max(0.05, s.mass));
    const zeta = Math.max(0.05, s.damping / (2 * Math.sqrt(Math.max(1, s.stiffness) * Math.max(0.05, s.mass))));
    const time = Math.min(3, Math.max(0.15, Math.log(500) / (Math.min(zeta, 1) * omega)));
    const at = (t) => {
      if (zeta < 1) {
        const wd = omega * Math.sqrt(1 - zeta * zeta);
        return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
      }
      return 1 - Math.exp(-omega * t) * (1 + omega * t);
    };
    const steps = 24;
    const points = [];
    for (let i = 0; i <= steps; i++) points.push(i === steps ? 1 : Number(at((time * i) / steps).toFixed(3)));
    return { time, easing: 'linear(' + points.join(',') + ')' };
  }

  /**
   * Returns the header frost's layers: each more blurred than the one before and begun a step
   * further in, so the blur grows from nothing instead of a blurred page fading in.
   *
   * @param {{left: number, right: number}} cut - How much of the frost the screen's edges cut (px).
   * @return {Array<Object>} blur and mask of each layer.
   */
  function hazeLayers(cut) {
    const n = Math.max(1, Math.round(TOAST_HAZE.layers));
    const squares = (n * (n + 1) * (2 * n + 1)) / 6;
    const most = Math.max(0, TOAST_BLUR * TOAST_HAZE.peak);
    const out = [];
    for (let i = 0; i < n; i++) {
      const at = (length, step, less) => ((Math.max(0, length) * step) / n - (less || 0)).toFixed(1) + 'px';
      const across = 'linear-gradient(to right, transparent ' + at(TOAST_HAZE.rampX, i, cut.left) + ', #000 ' + at(TOAST_HAZE.rampX, i + 1, cut.left) +
        ', #000 calc(100% - ' + at(TOAST_HAZE.rampX, i + 1, cut.right) + '), transparent calc(100% - ' + at(TOAST_HAZE.rampX, i, cut.right) + '))';
      const down = 'linear-gradient(to bottom, transparent ' + at(TOAST_HAZE.rampTop, i) + ', #000 ' + at(TOAST_HAZE.rampTop, i + 1) +
        ', #000 calc(100% - ' + at(TOAST_HAZE.rampBottom, i + 1) + '), transparent calc(100% - ' + at(TOAST_HAZE.rampBottom, i) + '))';
      out.push({ blur: 'blur(' + ((most * (i + 1)) / Math.sqrt(squares)).toFixed(2) + 'px)', mask: across + ', ' + down });
    }
    return out;
  }

  let toastUid = 0;
  let toaster = null;
  const toasterOptions = { side: 'top', align: 'end', offset: 16, maxVisible: 3, duration: 5000, title: '', labels: { less: 'Show less', clear: 'Clear' }, label: 'Notifications' };

  /**
   * Sets where the toaster stands and how it reads: side ('top' or 'bottom'), align ('start',
   * 'center' or 'end'), offset (px), maxVisible, duration (ms), title (the open list's name),
   * labels ({ less, clear }) and label (its accessible name).
   *
   * @param {Object} [options] - Any of them.
   * @return {Object} The options in force.
   */
  function configureToaster(options) {
    Object.assign(toasterOptions, options || {});
    if (options && options.labels) toasterOptions.labels = Object.assign({ less: 'Show less', clear: 'Clear' }, options.labels);
    if (toaster) toaster.place();
    return toasterOptions;
  }

  /**
   * Makes a word-or-icon face for a header button: the two lie one over the other and fade
   * through each other while the face's width follows the one shown.
   *
   * @param {string} word - The word.
   * @param {string} icon - The icon's SVG path data.
   * @return {Object} el, and show(isWord).
   */
  function toastFace(word, icon) {
    const face = document.createElement('span');
    face.className = 'glass-toaster__face';
    face.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon + '"/></svg>';
    const text = document.createElement('span');
    text.className = 'glass-toaster__word';
    text.setAttribute('aria-hidden', 'true');
    text.textContent = word;
    face.append(text);
    const show = (isWord) => {
      face.toggleAttribute('data-word', isWord);
      const w = isWord ? text.offsetWidth : face.firstElementChild.getBoundingClientRect().width;
      if (w > 0) face.style.setProperty('--glass-face-w', w + 'px');
    };
    return { el: face, show };
  }

  /**
   * Builds the toaster on first use: the region, its list and the open list's header.
   *
   * @return {Object} The toaster.
   */
  function getToaster() {
    if (toaster && toaster.region.isConnected) return toaster;
    const region = document.createElement('section');
    region.className = 'glass-toaster';
    region.tabIndex = -1;
    const list = document.createElement('ol');
    list.className = 'glass-toaster__list';
    list.setAttribute('aria-live', 'polite');
    region.append(list);

    const head = document.createElement('div');
    head.className = 'glass-toaster__head';
    head.inert = true;
    const haze = document.createElement('span');
    haze.className = 'glass-toaster__haze';
    haze.setAttribute('aria-hidden', 'true');
    const row = document.createElement('div');
    row.className = 'glass-toaster__row';
    const name = document.createElement('span');
    name.className = 'glass-toaster__name';
    const less = document.createElement('button');
    less.type = 'button';
    less.className = 'glass-toaster__button';
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'glass-toaster__button';
    row.append(name, less, clear);
    head.append(haze, row);
    region.append(head);
    document.body.append(region);
    if (region.showPopover) {
      region.setAttribute('popover', 'manual');
      try { region.showPopover(); } catch (e) { /* not in the top layer: it stands fixed all the same */ }
    }

    const t = {
      region, list, head, items: [], queue: [], listed: false, hovered: false, focused: false,
      lessFace: null, clearFace: null, clearing: false,
    };

    /** Writes where the region stands, its name and its header's words. */
    t.place = () => {
      const o = toasterOptions;
      const edge = Math.max(0, o.offset) + 'px';
      region.dataset.side = o.side === 'bottom' ? 'bottom' : 'top';
      region.setAttribute('aria-label', o.label);
      const s = region.style;
      s.inset = 'auto';
      s.translate = '';
      if (o.side === 'bottom') s.bottom = 'calc(env(safe-area-inset-bottom, 0px) + ' + edge + ')';
      else s.top = 'calc(env(safe-area-inset-top, 0px) + ' + edge + ')';
      if (o.align === 'center') { s.left = '50%'; s.translate = '-50% 0'; }
      else if (o.align === 'start') s.insetInlineStart = 'calc(env(safe-area-inset-left, 0px) + ' + edge + ')';
      else s.insetInlineEnd = 'calc(env(safe-area-inset-right, 0px) + ' + edge + ')';
      name.textContent = o.title || '';
      less.setAttribute('aria-label', o.labels.less);
      clear.setAttribute('aria-label', o.labels.clear);
      const up = o.side === 'bottom' ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6';
      less.replaceChildren();
      clear.replaceChildren();
      t.lessFace = toastFace(o.labels.less, up);
      t.clearFace = toastFace(o.labels.clear, 'M6 6l12 12M18 6L6 18');
      less.append(t.lessFace.el);
      clear.append(t.clearFace.el);
      t.reach(t.clearing);
      t.haze();
    };

    /** Writes the header frost, cut where the screen ends. */
    t.haze = () => {
      const box = region.getBoundingClientRect();
      const cut = {
        left: Math.max(0, Math.ceil(TOAST_HAZE.x - box.left)),
        right: Math.max(0, Math.ceil(TOAST_HAZE.x - (html.clientWidth - box.right))),
      };
      haze.style.inset = -TOAST_HAZE.top + 'px ' + (cut.right - TOAST_HAZE.x) + 'px ' + -TOAST_HAZE.bottom + 'px ' + (cut.left - TOAST_HAZE.x) + 'px';
      haze.replaceChildren(...hazeLayers(cut).map((layer) => {
        const span = document.createElement('span');
        span.style.backdropFilter = layer.blur;
        span.style.webkitBackdropFilter = layer.blur;
        span.style.maskImage = layer.mask;
        span.style.webkitMaskImage = layer.mask;
        return span;
      }));
    };

    /**
     * Turns the header's buttons: the clear button opens into its word while reached for, and
     * the other folds into its arrow.
     *
     * @param {boolean} on - Whether the clear button is reached for.
     */
    t.reach = (on) => {
      t.clearing = on;
      less.style.setProperty('--glass-toast-pad', on ? '10px' : '14px');
      clear.style.setProperty('--glass-toast-pad', on ? '14px' : '10px');
      if (t.lessFace) t.lessFace.show(!on);
      if (t.clearFace) t.clearFace.show(on);
    };
    clear.addEventListener('pointerenter', () => t.reach(true));
    clear.addEventListener('pointerleave', () => t.reach(false));
    clear.addEventListener('focus', () => { if (clear.matches(':focus-visible')) t.reach(true); });
    clear.addEventListener('blur', () => t.reach(false));
    less.addEventListener('click', () => { t.listed = false; t.layout(); });
    clear.addEventListener('click', () => dismissToast());

    /** Lays the stack out: the measures the CSS mixes from pile to list. */
    t.layout = () => {
      const staying = t.items.filter((item) => !item.ending);
      const count = staying.length;
      if (count < 2) t.listed = false;
      const open = t.listed && count > 1;
      let offset = 0;
      staying.forEach((item, i) => {
        const el = item.el;
        const h = item.height;
        el.style.setProperty('--toast-index', i);
        el.style.setProperty('--toast-offset', offset + 'px');
        el.style.setProperty('--toast-height', h + 'px');
        el.toggleAttribute('data-front', i === 0);
        offset += h;
      });
      const front = staying[0] ? staying[0].height : 0;
      const rs = region.style;
      rs.setProperty('--toast-front-height', front + 'px');
      rs.setProperty('--toast-count', Math.max(count, 1));
      rs.setProperty('--toast-stack-height', offset + 'px');
      rs.setProperty('--glass-toast-gap', TOAST_GAP + 'px');
      rs.setProperty('--glass-toast-open', open ? 1 : 0);
      rs.setProperty('--glass-toast-head', open ? TOAST_HEAD + 'px' : '0px');
      rs.setProperty('--glass-toast-behind', open ? 'visible' : 'hidden');
      region.toggleAttribute('data-listed', open);
      const shown = open && count > 1;
      head.toggleAttribute('data-shown', shown);
      head.inert = !shown;
      if (!shown && t.clearing) t.reach(false);
      region.toggleAttribute('data-empty', t.items.length === 0);
      t.timers();
    };

    /** Runs the toasts' timers, or holds them while the stack is pointed at, focused or hidden. */
    t.timers = () => {
      const hold = t.hovered || t.focused || document.hidden;
      t.items.forEach((item) => {
        if (item.ending || !isFinite(item.duration)) return;
        if (hold) {
          if (item.timer) {
            global.clearTimeout(item.timer);
            item.timer = 0;
            item.left -= performance.now() - item.since;
          }
        } else if (!item.timer) {
          item.since = performance.now();
          item.timer = global.setTimeout(() => dismissToast(item.id), Math.max(0, item.left));
        }
      });
    };

    region.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { t.hovered = true; t.timers(); } });
    region.addEventListener('pointerleave', () => { t.hovered = false; t.timers(); });
    region.addEventListener('focusin', (e) => {
      t.focused = true;
      t.timers();
      // The keyboard's focus coming in opens the pile: the toasts behind the newest can then be reached.
      if (!t.listed && t.items.length > 1 && e.target.matches(':focus-visible')) { t.listed = true; t.layout(); }
    });
    region.addEventListener('focusout', (e) => {
      if (region.contains(e.relatedTarget)) return;
      t.focused = false;
      t.timers();
    });
    // A press on the pile opens it: on a toast, not on one of its buttons, and not at the end of a swipe.
    let down = { x: 0, y: 0 };
    region.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    region.addEventListener('click', (e) => {
      if (t.listed || t.items.filter((item) => !item.ending).length < 2) return;
      if (e.target.closest('button, a, input, textarea, select') || !e.target.closest('.glass-toast')) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      t.listed = true;
      t.layout();
    });
    region.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const item = t.items.find((it) => it.el.contains(document.activeElement)) || t.items.find((it) => !it.ending);
      if (item) dismissToast(item.id);
    });
    document.addEventListener('visibilitychange', () => t.timers());
    global.addEventListener('resize', () => t.haze());
    toaster = t;
    t.place();
    return t;
  }

  // F6 brings the keyboard to the toasts.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'F6' || !toaster || !toaster.items.length) return;
    e.preventDefault();
    const front = toaster.items.find((item) => !item.ending);
    (front ? front.el : toaster.region).focus();
  });

  /**
   * Fills a toast's content: its type's icon, its title and description, and its buttons.
   *
   * @param {Object} item - The toast.
   */
  function paintToast(item) {
    const el = item.el;
    if (item.type) el.dataset.type = item.type;
    else delete el.dataset.type;
    el.setAttribute('role', item.type === 'error' ? 'alert' : 'status');
    const content = el.querySelector('.glass-toast__content');
    content.replaceChildren();
    if (item.icon !== null && (item.icon || TOAST_ICONS[item.type])) {
      if (item.icon instanceof Node) content.append(item.icon);
      else {
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('class', 'glass-toast__icon');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        if (item.type === 'loading') svg.setAttribute('data-glass-spin', '');
        svg.innerHTML = item.icon || TOAST_ICONS[item.type];
        content.append(svg);
      }
    }
    const text = document.createElement('div');
    text.className = 'glass-toast__text';
    const title = document.createElement('div');
    title.className = 'glass-toast__title';
    title.textContent = item.title;
    text.append(title);
    if (item.description) {
      const description = document.createElement('div');
      description.className = 'glass-toast__description';
      description.textContent = item.description;
      text.append(description);
    }
    content.append(text);
    if (item.cancel) {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'glass-toast__cancel';
      cancel.textContent = item.cancel.label;
      cancel.addEventListener('click', () => {
        Promise.resolve(item.cancel.onCancel && item.cancel.onCancel()).finally(() => dismissToast(item.id));
      });
      content.append(cancel);
    }
    if (item.action) {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'glass-toast__action';
      action.textContent = item.action.label;
      action.addEventListener('click', () => {
        const result = item.action.onAction && item.action.onAction();
        // A promise keeps the toast open and the button pending until it settles.
        if (result && typeof result.then === 'function') {
          action.setAttribute('data-pending', '');
          action.disabled = true;
          result.then(() => dismissToast(item.id), () => { action.removeAttribute('data-pending'); action.disabled = false; });
        } else dismissToast(item.id);
      });
      content.append(action);
    }
  }

  /**
   * Measures a toast's own height: what it says, with its padding.
   *
   * @param {Object} item - The toast.
   * @return {number} Its height in px.
   */
  function measureToast(item) {
    const body = item.el.querySelector('.glass-toast__body');
    const content = item.el.querySelector('.glass-toast__content');
    const cs = getComputedStyle(body);
    return Math.ceil(content.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
  }

  /**
   * Lets a toast be swiped away: sideways, or towards the edge it stands at.
   *
   * @param {Object} item - The toast.
   * @param {Object} t - The toaster.
   */
  function swipeToast(item, t) {
    const el = item.el;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, a') || item.ending) return;
      const x0 = e.clientX;
      const y0 = e.clientY;
      const t0 = performance.now();
      let axis = '';
      const up = t.region.dataset.side === 'top' ? -1 : 1;
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - x0;
        const dy = ev.clientY - y0;
        if (!axis && Math.hypot(dx, dy) > 4) {
          axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
          el.setAttribute('data-swiping', '');
          try { el.setPointerCapture(e.pointerId); } catch (err) { /* already released */ }
        }
        if (axis === 'x') el.style.setProperty('--toast-swipe-x', dx + 'px');
        // Towards the edge freely; away from it, against a rubber band.
        if (axis === 'y') el.style.setProperty('--toast-swipe-y', (dy * up > 0 ? dy : rubberBand(dy, 12)) + 'px');
      };
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', end);
        el.removeEventListener('pointercancel', end);
        el.removeAttribute('data-swiping');
        const dx = ev.clientX - x0;
        const dy = ev.clientY - y0;
        const speed = (axis === 'x' ? Math.abs(dx) : Math.abs(dy)) / Math.max(1, performance.now() - t0);
        const far = axis === 'x' ? Math.abs(dx) : dy * up;
        if (axis && ev.type === 'pointerup' && (far > TOAST_SWIPE.distance || (speed > TOAST_SWIPE.speed && far > 8))) {
          el.dataset.swipeDirection = axis === 'x' ? (dx > 0 ? 'right' : 'left') : up < 0 ? 'up' : 'down';
          dismissToast(item.id);
        } else {
          el.style.removeProperty('--toast-swipe-x');
          el.style.removeProperty('--toast-swipe-y');
        }
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    });
  }

  /**
   * Shows a queued toast: it is laid out behind nothing, then fades up and grows on a spring.
   *
   * @param {Object} item - The toast.
   * @param {Object} t - The toaster.
   */
  function mountToast(item, t) {
    const el = document.createElement('li');
    el.className = 'glass-toast';
    el.tabIndex = 0;
    el.setAttribute('aria-atomic', 'true');
    el.innerHTML = '<div class="glass-toast__body"><div class="glass-toast__content"></div></div>' +
      '<button class="glass-toast__close" type="button" aria-label="Close">' + CROSS + '</button>';
    item.el = el;
    paintToast(item);
    el.querySelector('.glass-toast__close').addEventListener('click', () => dismissToast(item.id));
    const spring = springEasing(TOAST_ARRIVE);
    el.style.setProperty('--glass-toast-from', String(TOAST_ARRIVE.from));
    el.style.setProperty('--glass-toast-time', spring.time.toFixed(3) + 's');
    el.style.setProperty('--glass-toast-spring', spring.easing);
    el.style.setProperty('--glass-toast-wait', '0ms');
    el.style.setProperty('--glass-toast-leave', TOAST_LEAVE.time + 's');
    el.style.setProperty('--glass-toast-leave-blur', TOAST_LEAVE.blur + 'px');
    el.style.setProperty('--glass-toast-leave-scale', String(TOAST_LEAVE.scale));
    el.setAttribute('data-starting', '');
    t.list.prepend(el);
    item.height = measureToast(item);
    t.items.unshift(item);
    swipeToast(item, t);
    t.layout();
    // The next frame it arrives: its starting look goes and the spring runs.
    global.requestAnimationFrame(() => global.requestAnimationFrame(() => {
      el.setAttribute('data-arriving', '');
      el.removeAttribute('data-starting');
      global.setTimeout(() => el.removeAttribute('data-arriving'), spring.time * 1000 + 50);
    }));
    if (global.ResizeObserver) {
      new ResizeObserver(() => {
        const h = measureToast(item);
        if (h > 0 && h !== item.height && !item.ending) { item.height = h; t.layout(); }
      }).observe(el.querySelector('.glass-toast__content'));
    }
  }

  /** Brings queued toasts in while there is room. */
  function fillToaster() {
    const t = getToaster();
    while (t.queue.length && t.items.filter((item) => !item.ending).length < Math.max(1, toasterOptions.maxVisible)) {
      mountToast(t.queue.shift(), t);
    }
  }

  /**
   * Shows a toast, or updates the one with the same id.
   *
   * @param {string} title - What it says.
   * @param {Object} [options] - description, type, icon (SVG markup or a node; null for none),
   *     action { label, onAction }, cancel { label, onCancel }, duration (ms) and id.
   * @return {string|number} The toast's id.
   */
  function toast(title, options) {
    const o = options || {};
    const t = getToaster();
    const id = o.id !== undefined ? o.id : ++toastUid;
    const type = TOAST_TYPES.includes(o.type) ? o.type : '';
    const duration = o.duration !== undefined ? o.duration : type === 'loading' ? Infinity : toasterOptions.duration;
    const existing = t.items.find((item) => item.id === id && !item.ending) || t.queue.find((item) => item.id === id);
    if (existing) {
      Object.assign(existing, { title: String(title), description: o.description || '', type, icon: o.icon, action: o.action, cancel: o.cancel, duration, left: duration });
      if (existing.el) {
        paintToast(existing);
        if (existing.timer) global.clearTimeout(existing.timer);
        existing.timer = 0;
        t.layout();
      }
      return id;
    }
    t.queue.push({ id, title: String(title), description: o.description || '', type, icon: o.icon, action: o.action, cancel: o.cancel, duration, left: duration, timer: 0, since: 0, ending: false });
    fillToaster();
    return id;
  }

  /**
   * Sends a toast away where it stands, or every toast.
   *
   * @param {string|number} [id] - The toast; left out, all of them.
   */
  function dismissToast(id) {
    if (!toaster) return;
    const t = toaster;
    if (id === undefined) t.queue.length = 0;
    else t.queue = t.queue.filter((item) => item.id !== id);
    t.items.filter((item) => !item.ending && (id === undefined || item.id === id)).forEach((item) => {
      // It keeps the place it had while the others close up.
      const el = item.el;
      ['--toast-index', '--toast-offset'].forEach((p) => el.style.setProperty(p.replace('--toast', '--glass-toast'), el.style.getPropertyValue(p)));
      el.style.setProperty('--glass-toast-count', t.region.style.getPropertyValue('--toast-count'));
      el.style.setProperty('--glass-toast-stack', t.region.style.getPropertyValue('--toast-stack-height'));
      item.ending = true;
      global.clearTimeout(item.timer);
      const focused = el.contains(document.activeElement);
      el.setAttribute('data-ending', '');
      el.removeAttribute('data-arriving');
      el.inert = true;
      global.setTimeout(() => {
        el.remove();
        t.items = t.items.filter((other) => other !== item);
        t.layout();
        fillToaster();
      }, 320);
      if (focused) {
        const next = t.items.find((other) => !other.ending);
        (next ? next.el : t.region).focus({ preventScroll: true });
      }
    });
    t.layout();
    fillToaster();
  }

  // The types, the dismissal and a promise's three messages hang off toast() itself.
  toast.success = (title, o) => toast(title, Object.assign({}, o, { type: 'success' }));
  toast.info = (title, o) => toast(title, Object.assign({}, o, { type: 'info' }));
  toast.warning = (title, o) => toast(title, Object.assign({}, o, { type: 'warning' }));
  toast.error = (title, o) => toast(title, Object.assign({}, o, { type: 'error' }));
  toast.loading = (title, o) => toast(title, Object.assign({}, o, { type: 'loading' }));
  toast.dismiss = dismissToast;
  /**
   * Shows a loading toast for a promise, then its success or its error in the same place.
   *
   * @param {Promise} promise - What runs.
   * @param {Object} messages - loading, success and error: text, or a function of the result.
   * @return {Promise} The promise.
   */
  toast.promise = (promise, messages) => {
    const m = messages || {};
    const id = toast(m.loading || 'Loading…', { type: 'loading' });
    const say = (what, value, fallback) => (typeof what === 'function' ? what(value) : what || fallback);
    Promise.resolve(promise).then(
      (value) => toast(say(m.success, value, 'Done'), { id, type: 'success' }),
      (error) => toast(say(m.error, error, 'Something went wrong'), { id, type: 'error' }),
    );
    return promise;
  };

  C.expose('toast', toast);
  C.expose('toaster', configureToaster);
})(typeof window !== 'undefined' ? window : this);
