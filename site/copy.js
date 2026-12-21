/**
 * Builds what the gallery hands out for a component: its static copy (HTML and CSS, and a few
 * lines of motion-free script where state needs one) and its animated copy (the same plus the
 * engine core, the modules the component uses and its call). Everything comes from
 * catalog.json, usage/ and the snippets themselves, so the copies never drift from them.
 * Shared by the drawer in index.html and by test.html, which renders every copy.
 *
 * window.LiquidGlassCopy.create(bases) returns { catalog(), build(entry, version), load(path) }.
 */
(function (global) {
  'use strict';

  /**
   * Creates a copier that reads files from the first base that serves them.
   *
   * @param {string[]} bases - Snippet folder URLs, ending in a slash, tried in order.
   * @return {Object} The copier: catalog(), build(entry, version) and load(path).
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

    return { catalog, build, load };
  }

  global.LiquidGlassCopy = { create };
})(window);
