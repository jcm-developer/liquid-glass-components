/**
 * Builds what the gallery hands out for a component: its static copy (HTML and CSS, and a few
 * lines of motion-free script where state needs one) and its animated copy (the same plus the
 * engine core, the modules the component uses and its call). Everything comes from
 * catalog.json, usage/ and the snippets themselves, so the copies never drift from them.
 * Shared by the drawer in index.html and by test.html, which renders every copy.
 *
 * window.LiquidGlassCopy.create(bases) returns { catalog(), build(entry, version), load(path),
 * page(copy, tokens, head) }; page() is the preview page both of them render a copy in.
 */
(function (global) {
  'use strict';

  /**
   * Creates a copier that reads files from the first base that serves them.
   *
   * @param {string[]} bases - Snippet folder URLs, ending in a slash, tried in order.
   * @return {Object} The copier: catalog(), build(entry, version), load(path) and
 *     page(copy, tokens, head).
   */
  function create(bases) {
    const cache = new Map();

    /**
     * Loads a file under the snippets folder.
     *
     * @param {string} path - Its path under the snippets folder.
     * @return {Promise<string>} Its text.
     */
    function load(path) {
      if (!cache.has(path)) {
        const attempt = (async () => {
          for (const base of bases) {
            try {
              const res = await fetch(base + path);
              if (res.ok) return await res.text();
            } catch (err) {
              // file:// blocks fetch in most browsers; try the next base.
            }
          }
          cache.delete(path);
          throw new Error('Could not load ' + path);
        })();
        cache.set(path, attempt);
      }
      return cache.get(path);
    }

    /**
     * Reads the catalogue.
     *
     * @return {Promise<Object>} catalog.json, parsed.
     */
    async function catalog() {
      return JSON.parse(await load('catalog.json'));
    }

    /**
     * Picks the usage files one version uses: `<id>.<version>.html` over `<id>.html`, and
     * every script that is either shared or of that version.
     *
     * @param {Object} entry - The catalogue entry.
     * @param {string} version - 'static' or 'animated'.
     * @return {{html: string[], js: string[]}} The usage file names.
     */
    function usageFor(entry, version) {
      const other = version === 'static' ? 'animated' : 'static';
      const own = entry.id + '.' + version + '.html';
      const html = entry.usage.includes(own) ? [own] : entry.usage.filter((f) => f === entry.id + '.html');
      const js = entry.usage.filter((f) => f.endsWith('.js') && !f.endsWith('.' + other + '.js'));
      return { html, js };
    }

    /**
     * Builds one version of a component.
     *
     * @param {Object} entry - The catalogue entry.
     * @param {string} version - 'static' or 'animated'.
     * @return {Promise<Object>} html, css and js texts, the file names of each (files), and
     *     all: one block to paste into a page that already loads tokens.css.
     */
    async function build(entry, version) {
      const usage = usageFor(entry, version);
      const engine = version === 'animated' ? ['js/core.js'].concat(entry.js.map((f) => 'js/' + f)) : [];
      const files = {
        html: usage.html.map((f) => 'usage/' + f),
        css: entry.css.slice(),
        js: engine.concat(usage.js.map((f) => 'usage/' + f)),
      };
      const read = (list) => Promise.all(list.map(load)).then((texts) => texts.map((t) => t.trim()).join('\n\n'));
      const [html, css, js] = await Promise.all([read(files.html), read(files.css), read(files.js)]);
      const parts = [
        '<!-- ' + entry.name + ', ' + version + ' copy from Liquid Glass Components. Load tokens.css first. -->',
        '<style>\n' + css + '\n</style>',
        html,
      ];
      // Inline, a "</script" anywhere in the code (a comment included) would end the element.
      if (js) parts.push('<script>\n' + js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--') + '\n</script>');
      return { html, css, js, files, all: parts.join('\n\n') + '\n' };
    }

    return { catalog, build, load, page };
  }

  /**
   * Runs inside a preview page, as its last script. It keeps links from navigating the frame
   * (in a srcdoc frame "#recents" resolves against the parent page, which would load inside),
   * and fits the frame to the copy: closed panels (a select's list, a menu, a tooltip) keep
   * their room in the layout, so the union of every part's box is what the copy covers once
   * open. The body is padded by whatever sticks out of the flow, and the page posts the height
   * it needs as { previewHeight }. Both only grow while the copy is shown, so a panel that
   * opens or closes never makes the frame jump. Fixed and top-layer parts (a toaster, a
   * dialog) sit on the frame itself and are left out.
   */
  function previewScript() {
    const PAD = 24;
    let above = 0;
    let below = 0;
    let tall = 0;
    let queued = false;

    /**
     * Measures the copy, pads the body and reports the height the page needs.
     */
    function fit() {
      queued = false;
      const body = document.body;
      const loose = new Set();
      let flowTop = Infinity;
      let flowBottom = -Infinity;
      let top = Infinity;
      let bottom = -Infinity;
      body.querySelectorAll('*').forEach((el) => {
        if (loose.has(el.parentElement) || el.matches('script, style, dialog, [popover]') ||
            getComputedStyle(el).position === 'fixed') {
          loose.add(el);
          return;
        }
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        top = Math.min(top, r.top);
        bottom = Math.max(bottom, r.bottom);
        if (el.parentElement === body) {
          flowTop = Math.min(flowTop, r.top);
          flowBottom = Math.max(flowBottom, r.bottom);
        }
      });
      if (flowTop === Infinity) return;
      above = Math.max(above, Math.ceil(flowTop - top));
      below = Math.max(below, Math.ceil(bottom - flowBottom));
      body.style.paddingTop = PAD + above + 'px';
      body.style.paddingBottom = PAD + below + 'px';
      // The body's own height counts the padding just set and its children's margins.
      const need = Math.ceil(body.getBoundingClientRect().height);
      if (need > tall) {
        tall = need;
        parent.postMessage({ previewHeight: tall }, '*');
      }
    }

    /**
     * Measures again on the next frame, once however many changes come in.
     */
    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(fit);
    }

    addEventListener('click', (e) => {
      if (e.target instanceof Element && e.target.closest('a[href]')) e.preventDefault();
    });
    addEventListener('load', queue);
    new ResizeObserver(queue).observe(document.body);
    new MutationObserver(queue).observe(document.body, {
      subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-expanded'],
    });
    queue();
  }

  /**
   * Wraps a copy in the empty page it is previewed in: tokens.css, a colourful backdrop for
   * the glass, and the copy laid out as in a plain page (blocks stack, inline controls share a
   * row), centred, with previewScript after it.
   *
   * @param {string} copy - The copy, as build() gives it in all.
   * @param {string} tokens - tokens.css, as text: a sandboxed frame cannot load a file://
   *     stylesheet, and a copy without its tokens renders unstyled.
   * @param {string} [head] - More markup for the head, such as test.html's error hook.
   * @return {string} The page.
   */
  function page(copy, tokens, head) {
    const css = 'html{display:grid;min-height:100%;' +
      'background:radial-gradient(circle at 20% 20%,#ff7a59,transparent 45%),radial-gradient(circle at 80% 70%,#3b82f6,transparent 50%),linear-gradient(135deg,#1e1b4b,#701a75)}' +
      'body{align-self:center;margin:0;padding:24px;text-align:center;color:#fff;font-family:system-ui,sans-serif}' +
      // Zero specificity, so a component's own margin (a dialog's 0) wins; a fixed header
      // places itself and takes none.
      ':where(body>*:not(.glass-toolbar--fixed)){margin:6px}:where(body>*){vertical-align:middle;text-align:start}';
    return '<!DOCTYPE html><html lang="en" data-glass-scheme="dark"><head><meta charset="utf-8">' +
      (head || '') +
      '<style>' + tokens.replace(/<\/(style)/gi, '<\\/$1') + '</style>' +
      '<style>' + css + '</style></head><body>' + copy +
      '<script>(' + previewScript + ')();<\/script></body></html>';
  }

  global.LiquidGlassCopy = { create };
})(window);
