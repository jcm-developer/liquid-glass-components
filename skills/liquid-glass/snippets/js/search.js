/**
 * Search: a field that looks in layers, buds them off as droplets
 * and grows into its results.
 *
 * Liquid Glass Components v4.0.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, popup.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;
  const { blockers, liquidMotion, spring, aim, stepSpring, settled, clamp01, lerp, smoothstep,
    GOO_CELL, roundRect, melt, createGoo, paintGoo } = C;

  /* ── Search ──
   *
   * Ported from Liquid Glass UI's GlassSearch and the budding of its glass (BUD, SPRINGS.bud* in
   * engine.ts, glass-layer.tsx). MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen.
   * https://github.com/bilalgursen/liquid-glass
   * The original draws the field and its droplets in WebGL; here the field's glass hands over to
   * a __goo element masked to the same melted outline while the droplets move.
   */

  /** The field's own timing and measures, as in the original's SEARCH. */
  const SEARCH = {
    height: 48,
    droplets: 4,
    gap: 8,
    bodyMin: 120,
    opening: { mass: 7, stiffness: 586, damping: 132 },
    closing: { mass: 4, stiffness: 307, damping: 132 },
    meltMs: 91,
    rowMs: 500,
    rowBackMs: 248,
    flowSpeed: 44,
    flowGap: 40,
    arriveMs: 149,
    arriveScale: 1.1,
  };
  /** A row of droplets budding off the field's end, as in the original's BUD. */
  const BUD = { wait: 0.117, lead: 0.05, stagger: 0.02, from: 0.5, seed: 0.35, grown: 0.55, grownStep: 0.05, overshoot: 0.06, softness: 0.26 };
  /** The body pulling back, a droplet on its way out, and all of it going back in (budBody, budOut, budIn). */
  const BUD_BODY = { w: 9, z: 0.6 };
  const BUD_OUT = { w: 10.8, z: 0.75 };
  const BUD_IN = { w: 31.46, z: 1 };
  const SEARCH_LENS = '<svg class="glass-search__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  let searchUid = 0;

  /**
   * Turns a spring given by mass, stiffness and damping into the engine's frequency and ratio.
   *
   * @param {Object} s - mass, stiffness and damping.
   * @return {Object} Angular frequency w and damping ratio z.
   */
  function massSpring(s) {
    const m = Math.max(0.05, s.mass);
    const k = Math.max(1, s.stiffness);
    return { w: Math.sqrt(k / m), z: Math.max(0.05, s.damping) / (2 * Math.sqrt(k * m)) };
  }

  /**
   * Folds text for matching: no case and no accents (ç = c, İ = i).
   *
   * @param {string} text - The text.
   * @return {string} The folded text.
   */
  function fold(text) {
    return String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase();
  }

  /**
   * Scores how well a result answers what was typed: the start of the label counts most, then
   * the start of a word, then anywhere, then a keyword.
   *
   * @param {Object} item - The result.
   * @param {string} typed - What was typed, folded.
   * @return {number} 0 when it does not match at all.
   */
  function rankItem(item, typed) {
    if (!typed) return 1;
    const text = fold(item.label);
    if (text.startsWith(typed)) return 5;
    if (text.split(/[\s\-_./]+/).some((word) => word.startsWith(typed))) return 4;
    if (text.includes(typed)) return 3;
    if (item.keywords && item.keywords.some((word) => fold(word).includes(typed))) return 2;
    return 0;
  }

  /**
   * Makes a copy of an icon given as SVG markup or as a node.
   *
   * @param {string|Node} [icon] - The icon.
   * @return {?Node} Its copy, or null.
   */
  function iconOf(icon) {
    if (!icon) return null;
    if (icon instanceof Node) return icon.cloneNode(true);
    const t = document.createElement('template');
    t.innerHTML = String(icon).trim();
    return t.content;
  }

  /**
   * Makes a small element of a given class, with optional text.
   *
   * @param {string} tag - The tag name.
   * @param {string} className - Its class.
   * @param {string} [text] - Its text.
   * @return {HTMLElement} The element.
   */
  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * Turns a .glass-search into a field that looks in several layers at once and opens into its
   * results; its layers bud off its end as droplets while it waits empty.
   *
   * @param {HTMLElement} el - The .glass-search, with its __field, __row and __input.
   * @param {Object} [options] - layers ([{ value, label, icon, items, search }]), onAction(item,
   *     layer), onQueryChange(query), defaultLayer, onLayerChange(layer), layersAfter (ms, 2000),
   *     arrive (boolean), empty (text, 'No results'), limit (50).
   * @return {?Object} The field: clear(), pick(layer) and focus(); null without its parts.
   */
  function search(el, options) {
    if (!el) return null;
    if (el.__glassSearch) return el.__glassSearch;
    const field = el.querySelector('.glass-search__field');
    const row = el.querySelector('.glass-search__row');
    const input = el.querySelector('.glass-search__input');
    if (!field || !row || !input) return null;
    const o = Object.assign({ layers: [], layersAfter: 2000, arrive: false, empty: 'No results', limit: 50, defaultLayer: null }, options);
    const layers = o.layers || [];
    // The field's height at rest: the shared control height, read from the page.
    const H = parseFloat(getComputedStyle(el).getPropertyValue('--glass-control-height')) || SEARCH.height;
    const uid = 'glass-search-' + (++searchUid);
    el.classList.add('is-enhanced');

    // The parts the field grows: what cuts the results, the text's room, the results, the droplets.
    const clip = make('div', 'glass-search__clip');
    field.insertBefore(clip, row);
    clip.append(row);
    if (!row.querySelector('.glass-search__icon')) row.insertAdjacentHTML('afterbegin', SEARCH_LENS);
    const room = make('div', 'glass-search__room');
    input.replaceWith(room);
    room.append(input);
    const placeholder = input.getAttribute('placeholder') || '';
    const shade = make('span', 'glass-search__placeholder');
    shade.setAttribute('aria-hidden', 'true');
    const sizer = make('span', 'glass-search__sizer', placeholder);
    const completion = make('span', 'glass-search__completion');
    completion.setAttribute('aria-hidden', 'true');
    room.append(shade, completion);
    const chosenPill = make('button', 'glass-search__pick');
    chosenPill.type = 'button';
    chosenPill.setAttribute('aria-pressed', 'true');
    chosenPill.hidden = true;
    row.insertBefore(chosenPill, room);
    const topIcon = make('span', 'glass-search__top');
    topIcon.setAttribute('aria-hidden', 'true');
    topIcon.hidden = true;
    row.append(topIcon);
    const results = make('div', 'glass-search__results');
    const line = make('div', 'glass-search__line');
    line.setAttribute('aria-hidden', 'true');
    line.hidden = true;
    const chipRow = make('div', 'glass-search__chips');
    chipRow.hidden = true;
    const list = make('div', 'glass-search__list');
    list.id = uid + '-list';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', input.getAttribute('aria-label') || 'Results');
    const emptyNote = make('div', 'glass-search__empty', o.empty);
    emptyNote.hidden = true;
    const status = make('div', 'glass-search__status');
    status.setAttribute('role', 'status');
    results.append(line, chipRow, list, emptyNote);
    clip.append(results);
    el.append(status);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('autocorrect', 'off');
    input.setAttribute('enterkeyhint', 'search');
    input.spellcheck = false;
    if (o.arrive) {
      el.setAttribute('data-glass-arrive', '');
      el.style.setProperty('--glass-search-from', String(SEARCH.arriveScale));
      el.style.setProperty('--glass-search-ms', SEARCH.arriveMs + 'ms');
    }

    let query = input.value || '';
    let layer = o.defaultLayer;
    let revision = 0;
    let remote = {};
    let waiting = 0;
    let asking = null;
    let rows = [];
    let top = null;
    let rest = '';
    let highlight = -1;
    let open = false;
    let leaving = false;
    let focused = false;
    let hovered = false;
    let apart = false;
    let melting = false;
    let restTimer = 0;
    let meltTimer = 0;
    let drops = [];
    let buttons = [];

    const chosen = () => layers.find((l) => l.value === layer) || null;
    const active = () => query !== '' || chosen() !== null;
    const blocked = () => blockers.some((m) => m.matches);

    /** Asks the layers that answer later, and forgets what an earlier question asked. */
    function ask() {
      if (asking) asking.abort();
      asking = null;
      waiting = 0;
      if (!active()) {
        remote = {};
        return;
      }
      const asked = layers.filter((l) => l.search && (!layer || l.value === layer));
      if (!asked.length) return;
      const abort = new AbortController();
      asking = abort;
      waiting = asked.length;
      const q = query;
      asked.forEach((l) => {
        Promise.resolve()
          .then(() => l.search(q, abort.signal))
          .then((items) => { if (asking === abort) remote[l.value] = items || []; }, () => {})
          .finally(() => {
            if (asking !== abort) return;
            waiting--;
            update();
          });
      });
    }

    /**
     * Gathers and ranks what every layer (or the chosen one) has for what is typed.
     *
     * @return {Object} rows (best first) and answered (the layers that had something).
     */
    function collect() {
      if (!active()) return { rows: [], answered: new Set() };
      const typed = fold(query.trim());
      const only = chosen();
      const seen = new Set();
      const found = [];
      layers.forEach((l) => {
        if (only && l !== only) return;
        const own = (l.items || []).map((item) => ({ item, score: rankItem(item, typed) }));
        // A layer that searched for itself has matched already: its results are only ranked.
        const sent = (remote[l.value] || []).map((item) => ({ item, score: Math.max(1, rankItem(item, typed)) }));
        own.concat(sent).forEach(({ item, score }) => {
          const key = l.value + ':' + item.value;
          if (score <= 0 || seen.has(key)) return;
          seen.add(key);
          found.push({ key, item, layer: l, score });
        });
      });
      // The best first; equals keep the layers' order (the sort is stable).
      found.sort((a, b) => b.score - a.score);
      return { rows: found.slice(0, Math.max(1, o.limit)), answered: new Set(found.map((r) => r.layer)) };
    }

    /**
     * Builds a pill that names a layer: the chosen one in the field, or a chip under it.
     *
     * @param {HTMLButtonElement} button - The button to fill.
     * @param {Object} l - The layer.
     */
    function fillPill(button, l) {
      button.replaceChildren();
      const icon = iconOf(l.icon);
      if (icon) button.append(icon);
      button.append(l.label);
    }

    /** Writes the list's options, and its highlight. */
    function paintRows() {
      const root = !chosen();
      list.replaceChildren(...rows.map((r, i) => {
        const option = make('div', 'glass-search__option');
        option.id = uid + '-' + i;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', String(i === highlight));
        if (r.item.disabled) option.setAttribute('aria-disabled', 'true');
        const icon = make('span', 'glass-search__option-icon');
        icon.setAttribute('aria-hidden', 'true');
        const glyph = iconOf(r.item.icon || r.layer.icon);
        if (glyph) icon.append(glyph);
        const text = make('span', 'glass-search__option-text');
        text.append(make('span', 'glass-search__option-label', r.item.label));
        if (r.item.description) text.append(make('span', 'glass-search__option-description', r.item.description));
        option.append(icon, text);
        if (root) option.append(make('span', 'glass-search__option-layer', r.layer.label));
        option.addEventListener('pointermove', () => setHighlight(i));
        option.addEventListener('mousedown', (e) => e.preventDefault());
        option.addEventListener('click', () => choose(i));
        return option;
      }));
      list.classList.toggle('has-rows', rows.length > 0);
      setHighlight(highlight);
    }

    /**
     * Moves the highlight to a result.
     *
     * @param {number} i - The result's index, or -1 for none.
     */
    function setHighlight(i) {
      highlight = i;
      [...list.children].forEach((option, j) => option.setAttribute('aria-selected', String(j === i)));
      const current = list.children[i];
      if (current && open) {
        input.setAttribute('aria-activedescendant', current.id);
        // Only the list scrolls: scrollIntoView would also scroll what cuts the results.
        if (current.offsetTop < list.scrollTop) list.scrollTop = current.offsetTop - 6;
        else if (current.offsetTop + current.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = current.offsetTop + current.offsetHeight - list.clientHeight + 6;
      } else input.removeAttribute('aria-activedescendant');
    }

    /** Draws the placeholder: still while it fits, flowing without end while it does not. */
    function paintPlaceholder() {
      shade.replaceChildren(sizer);
      shade.classList.remove('is-flowing');
      if (query || !placeholder) return;
      const flow = sizer.offsetWidth > room.clientWidth + 0.5 ? sizer.offsetWidth : 0;
      if (!flow) {
        shade.append(placeholder);
        return;
      }
      shade.classList.add('is-flowing');
      const strip = make('span', 'glass-search__flow');
      strip.style.setProperty('--glass-search-flow', ((flow + SEARCH.flowGap) / SEARCH.flowSpeed).toFixed(2) + 's');
      for (let i = 0; i < 2; i++) {
        const copy = make('span', '', placeholder);
        copy.style.paddingRight = SEARCH.flowGap + 'px';
        strip.append(copy);
      }
      shade.append(strip);
    }

    /** Brings the page up to date with what is typed, the chosen layer and what has answered. */
    function update() {
      const found = collect();
      const only = chosen();
      const chips = only ? [] : layers.filter((l) => found.answered.has(l));
      const loading = waiting > 0;
      const nowOpen = active() && (found.rows.length > 0 || !loading);
      if (nowOpen) {
        leaving = false;
        const before = rows.length ? rows[highlight] && rows[highlight].key : null;
        rows = found.rows;
        const kept = rows.findIndex((r) => r.key === before);
        highlight = kept >= 0 ? kept : rows.findIndex((r) => !r.item.disabled);
        paintRows();
        chipRow.replaceChildren(...chips.map((l) => {
          const chip = make('button', 'glass-search__pick');
          chip.type = 'button';
          chip.setAttribute('aria-pressed', 'false');
          fillPill(chip, l);
          chip.addEventListener('click', () => pick(l.value));
          return chip;
        }));
        chipRow.hidden = chips.length < 2;
        emptyNote.hidden = loading || rows.length > 0;
        list.inert = false;
        list.removeAttribute('aria-hidden');
        line.hidden = false;
        status.textContent = rows.length ? rows.length + (rows.length === 1 ? ' result' : ' results') : o.empty;
      } else if (open) {
        // Closing, the results stay in the glass until it has shut over them: the edge cuts them.
        leaving = true;
        list.inert = true;
        list.setAttribute('aria-hidden', 'true');
        chipRow.inert = true;
        emptyNote.hidden = true;
        status.textContent = '';
      }
      chipRow.inert = !nowOpen;
      open = nowOpen;
      el.classList.toggle('is-open', open);
      el.classList.toggle('is-leaving', leaving && !open);
      input.setAttribute('aria-expanded', String(open));
      if (!open) input.removeAttribute('aria-activedescendant');

      // The best match completes what is typed, when it begins with it.
      top = open ? rows[0] || null : null;
      rest = top && query && query.length < 32 && top.item.label.length > query.length && fold(top.item.label.slice(0, query.length)) === fold(query) ? top.item.label.slice(query.length) : '';
      completion.replaceChildren();
      if (rest) {
        completion.append(make('span', 'glass-search__typed', query), make('span', 'glass-search__rest', rest), make('span', 'glass-search__from', ' \u2013 ' + top.layer.label));
      }
      topIcon.replaceChildren();
      const glyph = top && !melting ? iconOf(top.item.icon || top.layer.icon) : null;
      if (glyph) topIcon.append(glyph);
      topIcon.hidden = !glyph;
      chosenPill.hidden = !only;
      if (only) {
        fillPill(chosenPill, only);
        chosenPill.setAttribute('aria-label', only.label);
      }
      paintPlaceholder();
      wait();
      grow();
    }

    /**
     * Types into the field: what was typed changes, and so does what it finds.
     *
     * @param {string} next - The new text.
     */
    function type(next) {
      revision++;
      query = next;
      // New text, new list: the highlight goes back to the best match.
      highlight = -1;
      if (input.value !== next) input.value = next;
      if (o.onQueryChange) o.onQueryChange(next);
      ask();
      update();
    }

    /**
     * Narrows the search to one layer, or lets it go.
     *
     * @param {?string} next - The layer's value, or null for every layer.
     */
    function pick(next) {
      revision++;
      layer = next;
      highlight = -1;
      if (o.onLayerChange) o.onLayerChange(next);
      input.focus();
      ask();
      update();
    }

    /**
     * Runs a result's action; once it has settled, the field empties.
     *
     * @param {number} i - The result's index.
     */
    function choose(i) {
      const r = rows[i];
      if (!r || r.item.disabled || !open) return;
      const selected = ++revision;
      const result = o.onAction ? o.onAction(r.item, r.layer) : undefined;
      const option = list.children[i];
      if (result && typeof result.then === 'function' && option) option.setAttribute('data-pending', '');
      Promise.resolve(result).then(() => { if (selected === revision) type(''); }, () => { if (option) option.removeAttribute('data-pending'); });
    }

    /* The field's height: it grows into its results on a spring once the droplets are back in. */
    const tall = spring(H, massSpring(SEARCH.opening));
    let tallFrame = 0;
    let tallAt = 0;

    /**
     * Lands the field's height on a goal at once.
     *
     * @param {number} goal - The height in px.
     */
    function land(goal) {
      tall.x = goal;
      tall.v = 0;
      tall.to = goal;
      field.style.height = clip.style.height = goal + 'px';
      if (el.classList.contains('is-melting')) drawBuds();
      if (!open && leaving) finishLeaving();
    }

    /** Sets the field's height where its spring is, or lands it on its goal. */
    function grow() {
      const goal = H + (open && !melting ? results.offsetHeight : 0);
      if (goal === tall.to && (tallFrame || Math.abs(tall.x - goal) < 0.5)) return;
      if (!liquidMotion()) { land(goal); return; }
      // Already open and at rest: a new count of results gives the field its new height at once.
      if (open && Math.abs(tall.v) <= 0.5 && tall.x > H + 0.5 && !tallFrame) { land(goal); return; }
      aim(tall, goal, massSpring(open ? SEARCH.opening : SEARCH.closing));
      if (tallFrame) return;
      tallAt = 0;
      const tick = (now) => {
        const dt = tallAt ? Math.min((now - tallAt) / 1000, 1 / 30) : 1 / 60;
        tallAt = now;
        stepSpring(tall, dt);
        // What cuts the results stays a frame behind the glass, so they never show past it.
        clip.style.height = field.style.height;
        // A swing past the shut field is held just short of it: the field never thins to a line.
        field.style.height = Math.max(H * 0.85, tall.x).toFixed(2) + 'px';
        // While the droplets are still going in, their body follows the field's height.
        if (el.classList.contains('is-melting')) drawBuds();
        if (Math.abs(tall.x - tall.to) < 0.3 && Math.abs(tall.v) < 2) {
          tallFrame = 0;
          land(tall.to);
          return;
        }
        tallFrame = global.requestAnimationFrame(tick);
      };
      tallFrame = global.requestAnimationFrame(tick);
    }

    /** Lets the results it kept go, once the glass has shut over them. */
    function finishLeaving() {
      leaving = false;
      el.classList.remove('is-leaving');
      list.replaceChildren();
      chipRow.replaceChildren();
      chipRow.hidden = true;
      line.hidden = true;
      list.classList.remove('has-rows');
      rows = [];
    }

    if (global.ResizeObserver) {
      new ResizeObserver(() => { if (open) grow(); }).observe(results);
      new ResizeObserver(() => { layout(); paintPlaceholder(); }).observe(field);
    }

    /* ── The droplets ── */

    const body = spring(0, BUD_IN);
    const buds = [];
    let budClock = 0;
    let closing = 1;
    let budFrame = 0;
    let budAt = 0;
    let goo = null;

    /** Builds a droplet for each layer that fits beside the room the field keeps to type in. */
    function layout() {
      const width = field.offsetWidth;
      const fit = Math.min(SEARCH.droplets, Math.floor((width - SEARCH.bodyMin) / (H + SEARCH.gap)));
      const next = layers.length > 1 && fit > 1 ? layers.slice(0, fit) : [];
      if (next.length === drops.length && next.every((l, i) => l === drops[i])) return;
      buttons.forEach((b) => b.remove());
      drops = next;
      buttons = drops.map((l, i) => {
        const button = make('button', 'glass-search__drop');
        button.type = 'button';
        button.setAttribute('aria-label', l.label);
        button.title = l.label;
        button.setAttribute('aria-pressed', 'false');
        button.style.right = (drops.length - 1 - i) * (H + SEARCH.gap) + 'px';
        const icon = make('span', 'glass-search__drop-icon');
        icon.setAttribute('aria-hidden', 'true');
        const glyph = iconOf(l.icon);
        if (glyph) icon.append(glyph);
        button.append(icon);
        button.addEventListener('click', () => pick(l.value));
        field.append(button);
        buds[i] = buds[i] || spring(0, BUD_IN);
        return button;
      });
      buds.length = drops.length;
      setApart(apart && drops.length > 0);
      reach();
    }

    /** The droplets' buttons can be reached only while they are out. */
    function reach() {
      buttons.forEach((b) => {
        b.tabIndex = apart ? 0 : -1;
        if (apart) b.removeAttribute('aria-hidden');
        else b.setAttribute('aria-hidden', 'true');
      });
    }

    /** Lets the layers out once the empty field has been waited on, under focus or the pointer. */
    function wait() {
      const waitable = (focused || hovered) && !active() && drops.length > 0;
      if (!waitable) {
        global.clearTimeout(restTimer);
        restTimer = 0;
        setApart(false);
        return;
      }
      if (!restTimer && !apart) restTimer = global.setTimeout(() => { restTimer = 0; setApart(true); }, Math.max(0, o.layersAfter));
    }

    /**
     * Sends the droplets out or calls them back in.
     *
     * @param {boolean} on - Whether they are out.
     */
    function setApart(on) {
      if (apart === on) return;
      apart = on;
      el.classList.toggle('is-apart', on);
      // Typed in while its droplets are out, the field takes them back in first.
      if (!on) {
        melting = true;
        global.clearTimeout(meltTimer);
        meltTimer = global.setTimeout(() => { melting = false; update(); }, SEARCH.meltMs);
      }
      const roomFor = drops.length * (H + SEARCH.gap);
      row.style.paddingRight = (on ? roomFor + 8 : 14) + 'px';
      row.style.transitionDuration = (on ? SEARCH.rowMs : SEARCH.rowBackMs) + 'ms';
      reach();
      bud();
    }

    /**
     * Places a droplet's button where its droplet is, at its size, and says how far out it is.
     *
     * @param {number} i - The droplet.
     * @param {number} dx - How far it is from its place (px).
     * @param {number} size - Its size (× its own).
     * @param {number} out - How far out it is (0–1).
     */
    function ride(i, dx, size, out) {
      const st = buttons[i].style;
      st.setProperty('--glass-drop-x', dx.toFixed(1) + 'px');
      st.setProperty('--glass-drop-size', size.toFixed(3));
      st.setProperty('--glass-drop-out', out.toFixed(3));
    }

    /** Runs the budding on animation frames until everything rests. */
    function bud() {
      if (blocked()) {
        // No body is drawn: the droplets are round buttons, shown or not.
        el.classList.remove('is-melting');
        buttons.forEach((_, i) => ride(i, 0, 1, apart ? 1 : 0));
        return;
      }
      if (budFrame) return;
      budAt = 0;
      const tick = (now) => {
        const dt = budAt ? Math.min((now - budAt) / 1000, 1 / 30) : 1 / 60;
        budAt = now;
        budFrame = step(dt) ? global.requestAnimationFrame(tick) : 0;
      };
      budFrame = global.requestAnimationFrame(tick);
    }

    /**
     * Advances the budding by one frame and draws it.
     *
     * @param {number} dt - The elapsed time in seconds.
     * @return {boolean} Whether it still moves.
     */
    function step(dt) {
      const motion = liquidMotion();
      // The body pulls back first, then the droplets come out, one a moment after the other.
      aim(body, apart ? 1 : 0, apart ? BUD_BODY : BUD_IN);
      budClock = apart ? budClock + dt : 0;
      let waitingOut = false;
      buds.forEach((s, i) => {
        const out = apart && (!motion || budClock >= BUD.wait + (i ? BUD.lead + (i - 1) * BUD.stagger : 0));
        if (apart && !out) waitingOut = true;
        aim(s, out ? 1 : 0, out ? BUD_OUT : BUD_IN);
      });
      const all = [body].concat(buds);
      all.forEach((s) => {
        if (motion) stepSpring(s, dt);
        else { s.x = s.to; s.v = 0; }
      });
      closing = motion ? clamp01(closing + (apart ? -1 : 1) * dt * 12) : apart ? 0 : 1;
      const moving = waitingOut || all.some((s) => !settled(s));
      const shown = apart || all.some((s) => s.x > 0.001);
      el.classList.toggle('is-melting', shown);
      if (shown) drawBuds();
      else buttons.forEach((_, i) => ride(i, 0, BUD.seed, 0));
      return moving;
    }

    /** Draws the field and its droplets as one body: each droplet melts into what came before. */
    function drawBuds() {
      if (!goo) goo = createGoo(field, 'glass-search');
      const w = field.offsetWidth;
      const n = drops.length;
      const r = H / 2;
      const place = (i) => w - (n - 1 - i) * (H + SEARCH.gap) - r;
      // The body pulls back to one gap short of the first droplet.
      const gap = n > 1 ? Math.max(0, place(1) - r - (place(0) + r)) : 0;
      const end = w - (w - (place(0) - r - gap)) * Math.max(0, body.x);
      const bodyHx = Math.max(r, end / 2);
      const shapes = [];
      buds.forEach((s, i) => {
        const d = Math.min(s.x, 1 + BUD.overshoot);
        const size = lerp(BUD.seed, 1, smoothstep(0, Math.min(1, BUD.grown + i * BUD.grownStep), d));
        const x = lerp(lerp(place(0), place(i), BUD.from), place(i), d);
        ride(i, x - place(i), size, clamp01(d));
        if (d <= 0.001) return;
        // On its way in a droplet is let go of sooner: its bridge would swell the body's end.
        const soft = H * BUD.softness * smoothstep(0, 0.15, d) * (1 - smoothstep(0.8, 1, d));
        shapes.push({ x, r: r * size, k: soft * (1 - 0.6 * closing) });
      });
      // The body is as tall as the field is now: it may already be growing into its results.
      const h = Math.max(H * 0.85, parseFloat(field.style.height) || H);
      const fieldAt = (x, y) => {
        let dist = roundRect(x - bodyHx, y - h / 2, bodyHx, h / 2, r);
        shapes.forEach((sh) => { dist = melt(Math.hypot(x - sh.x, y - r) - sh.r, dist, Math.max(sh.k, 1e-3)); });
        return dist;
      };
      const pad = H * BUD.softness / 4 + GOO_CELL * 2;
      const swing = n ? Math.ceil((place(n - 1) - place(0)) * BUD.overshoot) + 2 : 0;
      paintGoo(goo, fieldAt, Math.floor(-pad), Math.floor(-pad), Math.ceil(w + swing + pad), Math.ceil(Math.max(h, H) + pad));
    }

    /* ── Keys, focus and the pointer ── */

    input.addEventListener('input', () => type(input.value));
    input.addEventListener('keydown', (e) => {
      const atEnd = input.selectionStart === query.length && input.selectionEnd === query.length;
      if (rest && top && ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'ArrowRight' && atEnd))) {
        e.preventDefault();
        type(top.item.label);
      } else if (e.key === 'Backspace' && !query && chosen()) {
        e.preventDefault();
        pick(null);
      } else if (e.key === 'Escape' && (query || chosen())) {
        e.preventDefault();
        if (query) type('');
        else pick(null);
      } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && open && rows.length) {
        e.preventDefault();
        const enabled = rows.map((r, i) => (r.item.disabled ? -1 : i)).filter((i) => i >= 0);
        if (!enabled.length) return;
        const at = enabled.indexOf(highlight);
        const next = e.key === 'ArrowDown' ? (at + 1) % enabled.length : (at <= 0 ? enabled.length : at) - 1;
        setHighlight(enabled[next]);
      } else if (e.key === 'Enter' && open && highlight >= 0) {
        e.preventDefault();
        choose(highlight);
      }
    });
    el.addEventListener('focusin', () => { focused = true; wait(); });
    el.addEventListener('focusout', (e) => {
      if (el.contains(e.relatedTarget)) return;
      focused = false;
      wait();
    });
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; wait(); } });
    el.addEventListener('pointerleave', () => { hovered = false; wait(); });
    // A press on the field's own glass (not on a button or a result) goes to the text.
    field.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, [role="option"]')) return;
      e.preventDefault();
      input.focus();
    });
    blockers.forEach((m) => m.addEventListener('change', () => bud()));

    layout();
    ask();
    update();
    const api = {
      /** Empties the field and lets the chosen layer go. */
      clear() { layer = null; type(''); },
      /**
       * Narrows the search to one layer, or lets it go.
       *
       * @param {?string} value - The layer's value, or null.
       */
      pick,
      /** Brings the keyboard to the field. */
      focus() { input.focus(); },
    };
    el.__glassSearch = api;
    return api;
  }

  C.expose('search', search);
})(typeof window !== 'undefined' ? window : this);
