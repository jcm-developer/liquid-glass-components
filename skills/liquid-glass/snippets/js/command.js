/**
 * Command palette: filtering, keys and shortcut for a .glass-command, whose panel springs to
 * its results while one light glides between the rows.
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

  /* ── Command palette ── */

  /** The light on its way to another row: quick, with a small overshoot. */
  const SPRING_COMMAND_LIGHT = { w: 26, z: 0.72 };
  /** The list's height as its results change: it gives a little, like gel. */
  const SPRING_COMMAND_FIT = { w: 20, z: 0.68 };
  /** Speed of the light, in px/s, that stretches it by COMMAND_STRETCH. */
  const COMMAND_STRETCH_SPEED = 2400;
  /** The most the light stretches along its way, as a share of its height. */
  const COMMAND_STRETCH = 0.35;
  /** How long a closed palette keeps its results while the dialog goes back into its button (ms). */
  const COMMAND_RESET = 420;

  let count = 0;

  /**
   * Runs a .glass-command, a dialog or an inline palette. Typing filters the rows on their text
   * and data-keywords, the arrows move the active row (aria-activedescendant; focus stays in
   * the field), Enter or a press picks it: a bubbling, cancelable 'glass:select'
   * ({ value, item }), after which a dialog closes. data-glass-shortcut="k" opens and closes it
   * with Command K or Control K. With spring physics the list's height rides a spring and a
   * .glass-command__light travels between the rows (--glass-command-y, -h, -sx, -sy).
   *
   * @param {HTMLElement} root - The .glass-command.
   */
  function initCommand(root) {
    if (root.__glassCommand) return;
    const field = root.querySelector('.glass-command__field');
    const list = root.querySelector('.glass-command__list');
    if (!field || !list) return;
    const empty = root.querySelector('.glass-command__empty');
    const items = [...list.querySelectorAll('.glass-command__item')];
    const name = 'glass-command-' + (count += 1);
    const st = {
      frame: 0,
      y: spring(0, SPRING_COMMAND_LIGHT),
      h: spring(0, SPRING_COMMAND_FIT),
      fitting: false,
      end: 0,
      size: 1,
    };
    root.__glassCommand = st;
    let active = null;
    let resetting = 0;

    const light = document.createElement('span');
    light.className = 'glass-command__light';
    light.setAttribute('aria-hidden', 'true');
    light.hidden = true;
    list.prepend(light);
    list.classList.add('is-enhanced');
    items.forEach((item, i) => { if (!item.id) item.id = name + '-' + i; });

    /**
     * Lists the rows that can be picked now.
     *
     * @return {HTMLElement[]} The rows, in order.
     */
    const live = () => items.filter((item) => !item.hidden && item.getAttribute('aria-disabled') !== 'true');

    const render = () => {
      // Volume is kept: what the light gains along its way it loses across.
      const pull = Math.min(1, Math.abs(st.y.v) / COMMAND_STRETCH_SPEED) * COMMAND_STRETCH;
      // It never passes the last row: past it, the light would give the list a scrollbar.
      const y = Math.min(st.y.x, st.end);
      const over = Math.min((st.size * pull) / 2, st.end - y);
      light.style.setProperty('--glass-command-y', y.toFixed(2) + 'px');
      light.style.setProperty('--glass-command-sy', (1 + (2 * over) / st.size).toFixed(4));
      light.style.setProperty('--glass-command-sx', (1 - pull * 0.12).toFixed(4));
      if (st.fitting) list.style.height = Math.max(0, st.h.x).toFixed(2) + 'px';
    };
    const rest = () => {
      st.fitting = false;
      list.style.height = '';
      list.style.overflowY = '';
    };

    /**
     * Moves the light to a row.
     *
     * @param {?HTMLElement} item - The row, or null when nothing matches.
     * @param {boolean} [still] - Put it there at once, as when the rows themselves moved.
     */
    const select = (item, still) => {
      active = item || null;
      items.forEach((other) => other.setAttribute('aria-selected', String(other === active)));
      const jump = light.hidden || still || !liquidMotion();
      light.hidden = !active;
      if (!active) {
        field.removeAttribute('aria-activedescendant');
        return;
      }
      field.setAttribute('aria-activedescendant', active.id);
      const rows = live();
      st.end = rows[rows.length - 1].offsetTop;
      st.size = active.offsetHeight || 1;
      light.style.setProperty('--glass-command-h', st.size + 'px');
      aim(st.y, active.offsetTop);
      if (jump) {
        st.y.x = st.y.to;
        st.y.v = 0;
        render();
      } else animate(st, [st.y, st.h], render, rest);
    };

    /**
     * Scrolls the list just enough to show the active row, its group's heading included when it
     * is the first of the group. Only the list scrolls, never the page around an inline palette.
     */
    const reveal = () => {
      if (!active) return;
      const first = active.parentElement.querySelector('.glass-command__item:not([hidden])') === active;
      const top = first ? active.parentElement.offsetTop : active.offsetTop;
      const bottom = active.offsetTop + active.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    };

    /**
     * Shows the rows that hold every word typed, and lights the first.
     *
     * @param {boolean} [still] - Without motion, as when nobody is looking.
     */
    const filter = (still) => {
      const before = list.getBoundingClientRect().height;
      const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
      items.forEach((item) => {
        const text = (item.textContent + ' ' + (item.dataset.keywords || '')).toLowerCase();
        item.hidden = !words.every((word) => text.includes(word));
      });
      list.querySelectorAll('.glass-command__group').forEach((group) => {
        group.hidden = !group.querySelector('.glass-command__item:not([hidden])');
      });
      const none = items.every((item) => item.hidden);
      if (empty) empty.textContent = none ? empty.dataset.text || '' : '';
      list.scrollTop = 0;
      select(live()[0], true);
      if (still || !before || !liquidMotion()) {
        rest();
        return;
      }
      // Measure where the list wants to be, then ride there from where it is.
      const speed = st.fitting ? st.h.v : 0;
      list.style.height = '';
      const after = list.getBoundingClientRect().height;
      if (Math.abs(after - before) < 1 && !st.fitting) return;
      st.fitting = true;
      st.h.x = before;
      st.h.v = speed;
      aim(st.h, after);
      list.style.overflowY = 'hidden';
      render();
      animate(st, [st.y, st.h], render, rest);
    };

    /**
     * Picks a row: tells the page, then closes the dialog.
     *
     * @param {HTMLElement} item - The row.
     */
    const pick = (item) => {
      const label = item.querySelector('.glass-command__label') || item;
      const detail = { value: item.dataset.value || label.textContent.trim(), item };
      const event = new CustomEvent('glass:select', { bubbles: true, cancelable: true, detail });
      if (root.dispatchEvent(event) && root.open) root.close();
    };

    /** Empties the field and shows every row again. */
    const reset = () => {
      global.clearTimeout(resetting);
      resetting = 0;
      if (field.value) field.value = '';
      filter(true);
    };

    field.addEventListener('input', () => filter());
    field.addEventListener('keydown', (e) => {
      const rows = live();
      if (e.isComposing || !rows.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        select(rows[(rows.indexOf(active) + step + rows.length) % rows.length]);
        reveal();
      } else if (e.key === 'Enter' && active) {
        e.preventDefault();
        pick(active);
      }
    });
    // Moves, not enters: rows that slide under a still pointer do not steal the light.
    list.addEventListener('pointermove', (e) => {
      const item = e.target.closest('.glass-command__item');
      if (item && item !== active && live().includes(item)) select(item);
    });
    list.addEventListener('click', (e) => {
      const item = e.target.closest('.glass-command__item');
      if (item && live().includes(item)) pick(item);
    });

    if (root.tagName === 'DIALOG') {
      root.addEventListener('close', () => {
        // The dialog is still on its way back into the button: its height must not jump.
        global.clearTimeout(resetting);
        resetting = global.setTimeout(reset, COMMAND_RESET);
      });
      // The rows measure zero until the dialog shows.
      new MutationObserver(() => {
        if (!root.open) return;
        if (resetting) reset();
        else filter(true);
      }).observe(root, { attributes: true, attributeFilter: ['open'] });
      if (root.dataset.glassShortcut) {
        document.addEventListener('keydown', (e) => {
          if (!root.isConnected || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
          if (e.key.toLowerCase() !== root.dataset.glassShortcut.toLowerCase()) return;
          if (!root.open && document.querySelector('dialog[open]')) return;
          e.preventDefault();
          if (root.open) root.close();
          else root.showModal();
        });
      }
    }
    filter(true);
  }

  C.register('.glass-command', initCommand);
})(typeof window !== 'undefined' ? window : this);
