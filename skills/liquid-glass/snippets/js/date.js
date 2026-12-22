/**
 * Date picker: builds the month grid inside a .glass-date popover, and runs its keys.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, popover.js, or use liquid-glass.js,
 * which holds every module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { SVG_NS, spellOut } = C;

  /* ── Date picker ── */

  /** One day, in milliseconds. Days are kept at midnight UTC, where every day is this long. */
  const DAY = 86400000;
  /** Rows of the grid: always six, so the panel keeps its height from month to month. */
  const DATE_WEEKS = 6;

  /**
   * Reads a YYYY-MM-DD date.
   *
   * @param {?string} text - The date.
   * @return {?Date} Midnight UTC of that day, or null when it is not a real date.
   */
  function parseDay(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || '');
    if (!m) return null;
    const day = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
    return day.toISOString().slice(0, 10) === text ? day : null;
  }

  /**
   * Writes a day as YYYY-MM-DD.
   *
   * @param {Date} day - Midnight UTC of the day.
   * @return {string} The date.
   */
  function isoDay(day) {
    return day.toISOString().slice(0, 10);
  }

  /**
   * Returns the day a number of months away, kept inside the shorter months (31 January plus
   * one is the last of February).
   *
   * @param {Date} day - The day to start from.
   * @param {number} months - How many months to move, negative for back.
   * @return {Date} The day.
   */
  function addMonths(day, months) {
    const y = day.getUTCFullYear();
    const m = day.getUTCMonth() + months;
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day.getUTCDate(), last)));
  }

  /**
   * Returns the first day of the week in a language.
   *
   * @param {string} [lang] - The language tag; the browser's own by default.
   * @return {number} 1 for Monday to 7 for Sunday.
   */
  function weekStart(lang) {
    try {
      const locale = new Intl.Locale(lang || navigator.language);
      const info = locale.getWeekInfo ? locale.getWeekInfo() : locale.weekInfo;
      return (info && info.firstDay) || 1;
    } catch (err) {
      return 1;
    }
  }

  /**
   * Turns a .glass-popover.glass-date into a date picker: fills its panel with a month grid
   * (the ARIA grid pattern, one day in the tab order), writes the chosen date on the button and
   * in data-value, and fires a bubbling 'glass:change' ({ value }). Opening and closing are the
   * popover's own; a day closes it through data-glass-close.
   *
   * @param {HTMLElement} el - The .glass-date.
   */
  function initDate(el) {
    if (el.__glassDate) return;
    const trigger = el.querySelector('.glass-popover__trigger');
    const panel = el.querySelector('.glass-popover__panel');
    const label = el.querySelector('.glass-popover__label');
    if (!trigger || !panel || !label) return;
    el.__glassDate = true;

    const tagged = el.closest('[lang]');
    const lang = (tagged && tagged.lang) || undefined;
    const format = (options) => new Intl.DateTimeFormat(lang, Object.assign({ timeZone: 'UTC' }, options));
    const monthName = format({ month: 'long', year: 'numeric' });
    const dayName = format({ dateStyle: 'full' });
    const shortName = format({ dateStyle: 'medium' });
    const digits = format({ day: 'numeric' });
    const placeholder = label.textContent.trim();
    const first = Number(el.dataset.weekStart) || weekStart(lang);

    let value = null;
    /** The day in the tab order; its month is the one shown. */
    let cursor = null;

    const bar = document.createElement('div');
    bar.className = 'glass-date__bar';
    const title = document.createElement('div');
    title.className = 'glass-date__month';
    title.setAttribute('aria-live', 'polite');
    const grid = document.createElement('table');
    grid.className = 'glass-date__grid';
    grid.setAttribute('role', 'grid');

    /**
     * Builds one of the two month buttons.
     *
     * @param {string} name - Its accessible name.
     * @param {string} path - Its icon.
     * @param {number} step - The months it moves.
     * @return {HTMLButtonElement} The button.
     */
    const nav = (name, path, step) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'glass-date__nav';
      button.setAttribute('aria-label', name);
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.append(document.createElementNS(SVG_NS, 'path'));
      svg.firstChild.setAttribute('d', path);
      button.append(svg);
      button.addEventListener('click', () => show(addMonths(cursor, step)));
      return button;
    };
    const prev = nav(el.dataset.prev || 'Previous month', 'm15 5-7 7 7 7', -1);
    const next = nav(el.dataset.next || 'Next month', 'm9 5 7 7-7 7', 1);
    bar.append(title, prev, next);

    // 1 January 2024 was a Monday: seven days from there name the columns.
    const head = document.createElement('thead');
    const names = document.createElement('tr');
    for (let i = 0; i < 7; i += 1) {
      const day = new Date(Date.UTC(2024, 0, first + i));
      const th = document.createElement('th');
      th.scope = 'col';
      const abbr = document.createElement('abbr');
      abbr.title = format({ weekday: 'long' }).format(day);
      abbr.textContent = format({ weekday: 'narrow' }).format(day);
      th.setAttribute('aria-label', abbr.title);
      th.append(abbr);
      names.append(th);
    }
    head.append(names);
    grid.append(head);
    panel.append(bar, grid);

    const min = () => parseDay(el.dataset.min);
    const max = () => parseDay(el.dataset.max);
    /**
     * Keeps a day inside data-min and data-max.
     *
     * @param {Date} day - The day.
     * @return {Date} The same day, or the nearest one allowed.
     */
    const clamp = (day) => {
      const [lo, hi] = [min(), max()];
      if (lo && day < lo) return lo;
      return hi && day > hi ? hi : day;
    };
    /**
     * Returns the visitor's own today.
     *
     * @return {Date} Midnight UTC of the local calendar day.
     */
    const today = () => {
      const now = new Date();
      return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    };

    /**
     * Shows the month of a day and puts that day in the tab order. A new month slides in from
     * the side it lies on.
     *
     * @param {Date} day - The day.
     * @param {boolean} [focus] - Whether to move focus to it.
     */
    function show(day, focus) {
      const was = cursor;
      cursor = clamp(day);
      const y = cursor.getUTCFullYear();
      const m = cursor.getUTCMonth();
      if (was && was.getUTCFullYear() === y && was.getUTCMonth() === m) {
        grid.querySelectorAll('.glass-date__day').forEach((cell) => { cell.tabIndex = cell.dataset.date === isoDay(cursor) ? 0 : -1; });
        if (focus) focusDay();
        return;
      }
      const start = new Date(Date.UTC(y, m, 1));
      const back = (((start.getUTCDay() || 7) - first) + 7) % 7;
      const [lo, hi, now] = [min(), max(), isoDay(today())];
      const body = document.createElement('tbody');
      body.className = 'glass-date__days';
      const months = was ? (y - was.getUTCFullYear()) * 12 + m - was.getUTCMonth() : 0;
      if (months) body.classList.add(months > 0 ? 'is-next' : 'is-prev');
      for (let w = 0; w < DATE_WEEKS; w += 1) {
        const row = document.createElement('tr');
        for (let d = 0; d < 7; d += 1) {
          const at = new Date(start.getTime() + (w * 7 + d - back) * DAY);
          const iso = isoDay(at);
          const cell = document.createElement('td');
          cell.className = 'glass-date__day';
          cell.setAttribute('role', 'gridcell');
          cell.dataset.date = iso;
          cell.textContent = digits.format(at);
          cell.setAttribute('aria-label', dayName.format(at));
          cell.setAttribute('aria-selected', String(iso === value));
          cell.tabIndex = at.getTime() === cursor.getTime() ? 0 : -1;
          if (at.getUTCMonth() !== m) cell.classList.add('glass-date__day--out');
          if (iso === now) cell.setAttribute('aria-current', 'date');
          if ((lo && at < lo) || (hi && at > hi)) cell.setAttribute('aria-disabled', 'true');
          else cell.dataset.glassClose = '';
          row.append(cell);
        }
        body.append(row);
      }
      const old = grid.tBodies[0];
      // The focused day is about to go: focus waits on the panel, or the popover sees it leave.
      if (old && old.contains(document.activeElement)) panel.focus({ preventScroll: true });
      if (old) old.replaceWith(body);
      else grid.append(body);
      title.textContent = monthName.format(start);
      grid.setAttribute('aria-label', title.textContent);
      prev.disabled = !!lo && new Date(start.getTime() - DAY) < lo;
      next.disabled = !!hi && new Date(Date.UTC(y, m + 1, 1)) > hi;
      if (focus) focusDay();
    }

    /** Moves focus to the day in the tab order. */
    function focusDay() {
      const cell = grid.querySelector('[tabindex="0"]');
      if (cell) cell.focus({ preventScroll: true });
    }

    /** Takes data-value as the chosen date: the button says it, and so does the hidden input. */
    function sync() {
      const day = parseDay(el.dataset.value);
      value = day ? isoDay(day) : null;
      const text = day ? shortName.format(day) : placeholder;
      // The popover splits its label into letters; a new label is split again.
      delete label.dataset.glassSpelled;
      label.textContent = text;
      trigger.setAttribute('aria-label', el.dataset.label ? el.dataset.label + ', ' + text : text);
      spellOut(label, trigger, 'glass-popover');
      if (input) input.value = value || '';
      grid.querySelectorAll('.glass-date__day').forEach((cell) => cell.setAttribute('aria-selected', String(cell.dataset.date === value)));
    }

    let input = null;
    if (el.dataset.name) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = el.dataset.name;
      el.append(input);
    }

    // On the way in, before the popover measures its panel: back to the chosen month, or today.
    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') return;
      cursor = null;
      show(parseDay(value) || today());
    }, true);
    // After the popover has opened and taken focus to the panel: on to the day.
    trigger.addEventListener('click', () => {
      if (trigger.getAttribute('aria-expanded') === 'true') focusDay();
    });

    grid.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-glass-close]');
      if (!cell) return;
      cell.classList.add('is-picked');
      if (cell.dataset.date === value) return;
      el.dataset.value = cell.dataset.date;
      sync();
      el.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { value } }));
    });

    grid.addEventListener('keydown', (e) => {
      const cell = e.target.closest('.glass-date__day');
      if (!cell || e.altKey || e.ctrlKey || e.metaKey) return;
      const rtl = global.getComputedStyle(grid).direction === 'rtl' ? -1 : 1;
      const by = (days) => new Date(cursor.getTime() + days * DAY);
      const column = ((cursor.getUTCDay() || 7) - first + 7) % 7;
      const moves = {
        ArrowRight: () => by(rtl),
        ArrowLeft: () => by(-rtl),
        ArrowDown: () => by(7),
        ArrowUp: () => by(-7),
        Home: () => by(-column),
        End: () => by(6 - column),
        PageDown: () => addMonths(cursor, e.shiftKey ? 12 : 1),
        PageUp: () => addMonths(cursor, e.shiftKey ? -12 : -1),
      };
      if (moves[e.key]) {
        e.preventDefault();
        show(moves[e.key](), true);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cell.click();
      }
    });

    new MutationObserver(() => {
      if ((parseDay(el.dataset.value) ? el.dataset.value : null) !== value) sync();
    }).observe(el, { attributes: true, attributeFilter: ['data-value'] });
    show(parseDay(el.dataset.value) || today());
    sync();
  }

  C.register('.glass-date', initDate);
})(typeof window !== 'undefined' ? window : this);
