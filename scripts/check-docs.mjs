/**
 * Checks that the documentation and inventories still match the repository.
 *
 * Fails (exit 1) on: an em dash in any tracked text file, a relative Markdown link or anchor
 * that does not resolve, a doc under docs/ that AGENTS.md does not link, a snippet missing
 * from an inventory (SKILL.md, docs/domains/components.md, site/index.html), a component
 * missing from the derived-token :where() list, a version mismatch, a universal prompt
 * or install commands that differ between README.md and site/index.html, an adapter that
 * does not name the folder its install block copies the skill into or misses a core rule
 * (ADAPTER_TERMS), and a catalogue (catalog.json) that
 * disagrees with the snippet files, the engine modules, the usage/ files, the landing cards,
 * the README table or the counts, or the per-component table in SKILL.md and the snippet headers
 * ("What each component needs"), and a gallery section that differs from the catalogue, sits
 * in the wrong group (Components or Compositions) or could leave a hole (a span class or a
 * dense flow).
 * Run from anywhere: `node scripts/check-docs.mjs`. No dependencies.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EM_DASH = String.fromCharCode(0x2014);
const BINARY = /\.(png|jpe?g|gif|ico|webp|svg|woff2?|ttf|otf|pdf|zip|mp4|webm)$/i;
const SNIPPETS = 'skills/liquid-glass/snippets';
/** The two groups a catalogue section belongs to; each is a section of the landing by that id. */
const GROUPS = ['components', 'compositions'];

const errors = [];

/**
 * Returns the repository files git knows about, tracked or new but not ignored.
 *
 * @return {string[]} Paths relative to the root, with forward slashes.
 */
function repoFiles() {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return out.split('\n').filter((f) => f && existsSync(join(ROOT, f)));
}

/**
 * Reads a file relative to the root as UTF-8 with LF line endings.
 *
 * @param {string} path - The path relative to the root.
 * @return {string} The file contents.
 */
function read(path) {
  return readFileSync(join(ROOT, path), 'utf8').replace(/\r\n/g, '\n');
}

/**
 * Converts a Markdown heading to the anchor GitHub generates for it.
 *
 * @param {string} heading - The heading text without the leading hashes.
 * @return {string} The anchor slug.
 */
function slug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .replace(/ /g, '-');
}

/**
 * Lists the anchors of a Markdown file, skipping headings inside code fences.
 *
 * @param {string} text - The Markdown source.
 * @return {Set<string>} The anchor slugs.
 */
function anchorsOf(text) {
  const anchors = new Set();
  let fenced = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) fenced = !fenced;
    const m = !fenced && line.match(/^#{1,6} (.*)$/);
    if (m) anchors.add(slug(m[1]));
  }
  return anchors;
}

/**
 * Removes fenced code blocks so their contents are not checked as prose.
 *
 * @param {string} text - The Markdown source.
 * @return {string} The text without code fences.
 */
function stripFences(text) {
  return text.replace(/```[\s\S]*?```/g, '');
}

const files = repoFiles();

/* ── 1. Em dash ── */

for (const file of files) {
  if (BINARY.test(file)) continue;
  read(file).split('\n').forEach((line, i) => {
    if (line.includes(EM_DASH)) errors.push(`${file}:${i + 1}: em dash (U+2014)`);
  });
}

/* ── 2. Relative links and anchors ── */

const markdown = files.filter((f) => f.endsWith('.md') || f.endsWith('.mdc'));
for (const doc of markdown) {
  const text = stripFences(read(doc));
  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:)/.test(target)) continue;
    const [path, anchor] = target.split('#');
    const file = path ? relative(ROOT, resolve(ROOT, dirname(doc), path)).replace(/\\/g, '/') : doc;
    if (!existsSync(join(ROOT, file))) {
      errors.push(`${doc}: broken link to ${target}`);
      continue;
    }
    if (anchor && file.endsWith('.md') && !anchorsOf(read(file)).has(anchor)) {
      errors.push(`${doc}: missing anchor #${anchor} in ${file}`);
    }
  }
}

/* ── 3. Every doc is reachable from AGENTS.md ── */

const agents = read('AGENTS.md');
for (const doc of files.filter((f) => f.startsWith('docs/') && f.endsWith('.md'))) {
  if (!agents.includes(`(${doc})`)) errors.push(`AGENTS.md: no link to ${doc} in the documentation map`);
}

/* ── 4. Snippet inventories ── */

const snippets = readdirSync(join(ROOT, SNIPPETS)).filter((f) => /\.(css|js)$/.test(f));
const skill = read('skills/liquid-glass/SKILL.md');
const componentsDoc = read('docs/domains/components.md');
const site = read('site/index.html');

// The landing loads the CSS bundle, which check-engine holds equal to every stylesheet.
const loadsCssBundle = site.includes('snippets/liquid-glass.css"');
for (const file of snippets) {
  if (!skill.includes('`' + file + '`')) errors.push(`SKILL.md: snippet table misses ${file}`);
  if (!componentsDoc.includes('`' + file + '`')) errors.push(`docs/domains/components.md: table misses ${file}`);
  const covered = file.endsWith('.css') && loadsCssBundle;
  if (!covered && !site.includes(`snippets/${file}"`)) errors.push(`site/index.html: does not load ${file}`);
}
for (const [doc, text] of [['SKILL.md', skill], ['docs/domains/components.md', componentsDoc]]) {
  for (const [, file] of text.matchAll(/`((?:glass-[\w-]+|tokens|liquid-glass)\.css|liquid-glass\.js)`/g)) {
    if (!snippets.includes(file)) errors.push(`${doc}: lists ${file}, which does not exist`);
  }
}

/* ── 5. Derived-token :where() list ── */

const tokens = read(`${SNIPPETS}/tokens.css`);
const whereBlock = (tokens.match(/:where\(([\s\S]*?)\)\s*\{/) || [, ''])[1];
const whereClasses = new Set(whereBlock.split(',').map((s) => s.trim()).filter(Boolean));
for (const file of snippets.filter((f) => f.startsWith('glass-') && f.endsWith('.css'))) {
  for (const [, cls, body] of read(`${SNIPPETS}/${file}`).matchAll(/^(\.[a-z0-9_-]+)\s*\{([^}]*)\}/gm)) {
    if (!/var\(--glass-(bg|shadow-rim)\)/.test(body)) continue;
    // A modifier inherits the derived tokens of its block, which is what must be listed.
    const block = cls.replace(/--[a-z0-9-]+$/, '');
    if (!whereClasses.has(block)) errors.push(`tokens.css: ${block} (${file}) is missing from the derived-token :where() list`);
  }
}

// The in-glass context (flat controls, near-solid lists) is one list, the same in every file.
const IN_GLASS = ':is(.glass-modal__panel, .glass-popover__panel, .glass-surface, .glass-toolbar, .glass-sidebar, .glass-nav-bar__group, [data-glass])';
for (const file of snippets.filter((f) => f.startsWith('glass-') && f.endsWith('.css'))) {
  for (const [list] of read(`${SNIPPETS}/${file}`).matchAll(/:is\(\.glass-modal__panel[^)]*\)/g)) {
    if (list !== IN_GLASS) errors.push(`${file}: in-glass context ${list} differs from ${IN_GLASS}`);
  }
}

/* ── 6. Versions ── */

const versions = new Map();
for (const file of snippets.filter((f) => f.endsWith('.css'))) {
  const m = read(`${SNIPPETS}/${file}`).match(/Liquid Glass Components v(\d+\.\d+\.\d+)/);
  versions.set(file, m ? m[1] : 'missing');
}
for (const file of readdirSync(join(ROOT, 'skills/liquid-glass/examples')).filter((f) => f.endsWith('.html'))) {
  const m = read(`skills/liquid-glass/examples/${file}`).match(/Liquid Glass Components v(\d+\.\d+\.\d+)/);
  versions.set(`examples/${file}`, m ? m[1] : 'missing');
}
for (const file of readdirSync(join(ROOT, SNIPPETS, 'js')).filter((f) => f.endsWith('.js'))) {
  const m = read(`${SNIPPETS}/js/${file}`).match(/Liquid Glass Components v(\d+\.\d+\.\d+)/);
  versions.set(`js/${file}`, m ? m[1] : 'missing');
}
const engineVersion = read(`${SNIPPETS}/liquid-glass.js`).match(/const VERSION = '([\d.]+)'/);
versions.set('liquid-glass.js', engineVersion ? engineVersion[1] : 'missing');
const skillVersion = skill.match(/version: "([\d.]+)"/);
versions.set('SKILL.md', skillVersion ? skillVersion[1] : 'missing');
const expected = versions.get('SKILL.md');
for (const [file, version] of versions) {
  if (version !== expected) errors.push(`${file}: version ${version}, SKILL.md says ${expected}`);
}

/* ── 7. Universal prompt ── */

const readmePrompt = (read('README.md').match(/### Universal prompt[\s\S]*?```\n([\s\S]*?)\n```/) || [])[1];
const sitePrompt = (site.match(/const PROMPT = `([\s\S]*?)`;/) || [])[1];
if (!readmePrompt || !sitePrompt) {
  errors.push('Universal prompt: not found in README.md or site/index.html');
} else if (readmePrompt.trim() !== sitePrompt.replace(/\\`/g, '`').trim()) {
  errors.push('Universal prompt: README.md and PROMPT in site/index.html differ');
}

/* ── 7b. Install commands and adapter paths ── */

/** README summary name to the key in AGENTS (site/index.html). */
const INSTALL_KEYS = {
  'Claude Code': 'claude',
  Cursor: 'cursor',
  'GitHub Copilot': 'copilot',
  'OpenAI Codex': 'codex',
  'Gemini CLI / Antigravity': 'gemini',
  Windsurf: 'windsurf',
};
/** Adapters that point the agent at the skill: the folder their install block copies it into. */
const ADAPTER_SKILL_DIRS = {
  cursor: ['agents/cursor-rule.mdc', '.cursor/skills'],
  copilot: ['agents/copilot-instructions.md', '.github/skills'],
  codex: ['agents/AGENTS.md', '.agents/skills'],
  windsurf: ['agents/windsurf-rule.md', '.windsurf/skills'],
};
const readmeInstall = {};
for (const m of read('README.md').matchAll(/<summary><strong>(.+?)<\/strong><\/summary>\s*```bash\n([\s\S]*?)\n```/g)) {
  if (INSTALL_KEYS[m[1]]) readmeInstall[INSTALL_KEYS[m[1]]] = m[2].trim();
}
for (const key of Object.values(INSTALL_KEYS)) {
  const siteCode = (site.match(new RegExp(key + ': \\{[^}]*?code: `([\\s\\S]*?)`')) || [])[1];
  if (!readmeInstall[key] || !siteCode) errors.push(`Install: no ${key} block in README.md or AGENTS in site/index.html`);
  else if (readmeInstall[key] !== siteCode.trim()) errors.push(`Install: the ${key} commands differ between README.md and site/index.html`);
}
for (const [key, [adapter, dir]] of Object.entries(ADAPTER_SKILL_DIRS)) {
  if (!(readmeInstall[key] || '').includes(`cp -r /tmp/lgc/skills/liquid-glass ${dir}/`)) {
    errors.push(`Install: the ${key} block does not copy the skill into ${dir}/`);
  }
  if (!read(adapter).includes(`${dir}/liquid-glass/`)) errors.push(`${adapter}: does not name the installed skill at ${dir}/liquid-glass/`);
}

/*
 * Every adapter states the same core rules as SKILL.md, condensed. Each term stands for one
 * rule; an adapter that drops it has dropped the rule.
 */
const ADAPTER_TERMS = [
  'catalog.json', // where a component's files are listed
  'glass-toolbar--fixed', // the website header, from the chooser
  'aria-current="page"', // tab bars are links
  'role="alertdialog"', // the alert
  'LiquidGlass.toast', 'LiquidGlass.search', 'LiquidGlass.sweep', // the JS APIs
  'data-glass-scheme', // the scheme follows the backdrop
  'flat white', // what to do on a flat page
  '0.35', // the dimming layer under clear glass on bright media
  '`opacity` below 1', // the ancestors refraction cannot see past
  'data-refract', // refraction is opt-in and an enhancement
  'oncentric radii', // inner radius = outer radius minus padding
  'progress, spinner', // the flat controls
  'prefers-reduced-transparency', 'prefers-contrast', 'prefers-reduced-motion', 'forced-colors',
  ':focus-visible',
  '--glass-press-scale', // presses grow
  'will-change: backdrop-filter', // never
  'data-glass`', // custom roots join the derived tokens
  'frameworks.md', // the framework guide
  'Before you finish', // the checklist
];
for (const [adapter] of Object.values(ADAPTER_SKILL_DIRS)) {
  const text = read(adapter);
  for (const term of ADAPTER_TERMS) {
    if (!text.includes(term)) errors.push(`${adapter}: misses "${term}", a core rule of SKILL.md`);
  }
}

/* ── 8. Catalogue ── */

let catalog = null;
try {
  catalog = JSON.parse(read(`${SNIPPETS}/catalog.json`));
} catch (err) {
  errors.push(`catalog.json: ${err.message}`);
}
if (catalog) {
  const sections = new Map(catalog.sections.map((s) => [s.id, s.group]));
  for (const s of catalog.sections) {
    if (!GROUPS.includes(s.group)) errors.push(`catalog.json: section ${s.id} must have a group: ${GROUPS.join(' or ')}`);
  }
  const ids = new Set();
  const used = new Set();
  const usedUsage = new Set();
  const engineModules = readdirSync(join(ROOT, SNIPPETS, 'js'));
  const usageFiles = readdirSync(join(ROOT, SNIPPETS, 'usage')).filter((f) => !f.startsWith('.'));
  const readme = read('README.md');
  if (catalog.version !== expected) errors.push(`catalog.json: version ${catalog.version}, SKILL.md says ${expected}`);
  for (const c of catalog.components) {
    if (ids.has(c.id)) errors.push(`catalog.json: duplicate id ${c.id}`);
    ids.add(c.id);
    if (!sections.has(c.section)) errors.push(`catalog.json: ${c.id} has unknown section ${c.section}`);
    // A composition says what it is made of; a component is one piece, so it has nothing to say.
    const composed = sections.get(c.section) === 'compositions';
    if (composed !== !!(c.parts && c.parts.length)) errors.push(`catalog.json: ${c.id} must ${composed ? '' : 'not '}have parts, as its section is in ${sections.get(c.section)}`);
    for (const file of c.css) {
      if (!snippets.includes(file)) errors.push(`catalog.json: ${c.id} needs ${file}, which does not exist`);
      used.add(file);
    }
    if (!c.static && !c.animated) errors.push(`catalog.json: ${c.id} has neither a static nor an animated version`);
    for (const file of c.js || []) {
      if (!engineModules.includes(file)) errors.push(`catalog.json: ${c.id} needs js/${file}, which does not exist`);
    }
    if (!(c.usage || []).includes(`${c.id}.html`)) errors.push(`catalog.json: ${c.id} has no usage/${c.id}.html`);
    for (const file of c.usage || []) {
      if (!usageFiles.includes(file)) errors.push(`catalog.json: ${c.id} lists usage/${file}, which does not exist`);
      usedUsage.add(file);
    }
    const row = readme.split('\n').find((l) => l.startsWith(`| ${c.name} | \``));
    if (!row) errors.push(`README.md: components table misses ${c.name}`);
    else if (!!c.hidden !== row.includes('(not on the demo yet)')) errors.push(`README.md: the ${c.name} row must ${c.hidden ? '' : 'not '}say "(not on the demo yet)", as catalog.json hides it${c.hidden ? '' : ' not'}`);
    // A hidden component keeps its files and its README row, but has no card and is not counted.
    if (c.hidden) {
      if (site.includes(`data-component="${c.id}"`)) errors.push(`site/index.html: ${c.id} is hidden in catalog.json but has a card`);
      continue;
    }
    if (!site.includes(`data-component="${c.id}"`)) errors.push(`site/index.html: no card with data-component="${c.id}"`);
    if (!site.includes(`<h4>${c.name}</h4><p>${c.summary}</p>`)) errors.push(`site/index.html: the ${c.id} card's title and line must be its catalogue name and summary`);
    if (c.parts && !site.includes(`<p>${c.summary}</p><p class="g-parts">Made of ${c.parts.join(' + ')}</p>`)) errors.push(`site/index.html: the ${c.id} card must say "Made of ${c.parts.join(' + ')}"`);
  }
  for (const file of snippets.filter((f) => f.startsWith('glass-') && f.endsWith('.css'))) {
    if (!used.has(file)) errors.push(`catalog.json: no component uses ${file}`);
  }
  for (const file of usageFiles) {
    if (!usedUsage.has(file)) errors.push(`usage/${file}: no component in catalog.json lists it`);
  }
  for (const [, id] of site.matchAll(/data-component="([\w-]+)"/g)) {
    if (!ids.has(id)) errors.push(`site/index.html: card ${id} is not in catalog.json`);
  }
  // The landing's JS weight is the engine core's, as check-engine writes it in the README.
  const core = /^\| `core\.js` \| [^|]+ \| ([\d.]+) KB \|/m.exec(readme);
  const stated = /<b>(\d+) KB<\/b><span>JS core/.exec(site);
  if (!core || !stated || Math.round(core[1]) !== Number(stated[1])) errors.push(`site/index.html stat: the JS core weighs ${core ? core[1] : 'an unknown number of'} KB gzipped in README.md`);
  // Every stated count is the number of components, or of compositions, the catalogue shows.
  const counts = {
    components: [
      ['README.md badge', /badge\/components-(\d+)-/, readme],
      ['site/index.html hero', /<strong>(\d+) accessible components/, site],
      ['site/index.html stat', /<b>(\d+)<\/b><span>Components/, site],
    ],
    compositions: [
      ['README.md badge', /badge\/compositions-(\d+)-/, readme],
      ['site/index.html hero', /<strong>[^<]*?(\d+) compositions/, site],
      ['site/index.html stat', /<b>(\d+)<\/b><span>Compositions/, site],
    ],
  };
  for (const group of GROUPS) {
    const count = String(catalog.components.filter((c) => !c.hidden && sections.get(c.section) === group).length);
    for (const [where, pattern, text] of counts[group]) {
      const n = (text.match(pattern) || [])[1];
      // A group with nothing to show is not mentioned at all.
      if (count === '0' && !n) continue;
      if (n !== count) errors.push(`${where}: says ${n || 'nothing'} ${group}, catalog.json has ${count}`);
    }
  }
}

/* ── 8b. What each component needs ── */

/**
 * Lists the usage scripts a component's copy runs: a `.static.js` file only in the static copy,
 * an `.animated.js` file only in the animated one, any other `.js` file in both.
 *
 * @param {!Object} c A catalogue component.
 * @param {string} copy `static` or `animated`.
 * @return {!Array<string>} The usage file names, in catalogue order.
 */
function usageScripts(c, copy) {
  const other = copy === 'static' ? '.animated.js' : '.static.js';
  return (c.usage || []).filter((f) => f.endsWith('.js') && !f.endsWith(other));
}

/**
 * Builds the row SKILL.md must show for a component under "What each component needs".
 *
 * @param {!Object} c A catalogue component.
 * @return {string} The Markdown table row.
 */
function needsRow(c) {
  const code = (list) => list.map((f) => `\`${f}\``).join(', ');
  const scripts = usageScripts(c, 'static').map((f) => `usage/${f}`);
  const without = !c.static ? 'No static copy' : scripts.length ? code(scripts) : 'No script';
  const extra = usageScripts(c, 'animated').map((f) => `usage/${f}`);
  const engine = !c.animated ? 'No engine' : [c.js.length ? code(c.js) : 'Core only', ...(extra.length ? [code(extra)] : [])].join('; ');
  return `| \`${c.id}\` | ${code(c.css)} | ${without} | ${engine} |`;
}

if (catalog) {
  // SKILL.md shows the catalogue's needs per component, so an agent never guesses a file name.
  const table = (skill.split('## What each component needs')[1] || '').split('\n## ')[0];
  const rows = table.split('\n').filter((l) => l.startsWith('| `'));
  const want = catalog.components.map(needsRow);
  if (rows.join('\n') !== want.join('\n')) {
    const at = want.findIndex((row, i) => rows[i] !== row);
    errors.push(`SKILL.md: "What each component needs" must list the catalogue in order; expected ${want[at] || 'no more rows'}, found ${rows[at] || 'nothing'}`);
  }

  // Each stylesheet's header names what its components need: the other stylesheets, and the
  // script without the engine, the engine itself, or neither.
  for (const file of snippets.filter((f) => f.startsWith('glass-') && f.endsWith('.css'))) {
    const owners = catalog.components.filter((c) => c.css[0] === file);
    if (!owners.length) continue;
    const line = (read(`${SNIPPETS}/${file}`).match(/Liquid Glass Components v[\d.]+\. (.*)/) || [])[1] || '';
    const css = ['tokens.css', ...new Set(owners.flatMap((c) => c.css.slice(1)))];
    if (!line.startsWith(`Requires ${css.join(', ')}.`)) errors.push(`${file}: header must start "Requires ${css.join(', ')}."`);
    const scripts = [...new Set(owners.flatMap((c) => (c.static ? usageScripts(c, 'static') : [])))];
    const kind = owners.some((c) => !c.static) ? 'Needs liquid-glass.js'
      : scripts.length ? 'Needs a script'
        : owners.every((c) => !c.animated) ? 'No JavaScript.' : 'Optional: liquid-glass.js';
    const kinds = ['Needs liquid-glass.js', 'Needs a script', 'No JavaScript.', 'Optional: liquid-glass.js'];
    for (const k of kinds) {
      const allowed = k === kind || (kind === 'Needs a script' && k === 'Optional: liquid-glass.js');
      if (k === kind && !line.includes(k)) errors.push(`${file}: header must say "${k}" (catalog.json)`);
      if (!allowed && line.includes(k)) errors.push(`${file}: header says "${k}", catalog.json says "${kind}"`);
    }
    for (const f of scripts) {
      if (!line.includes(`usage/${f}`)) errors.push(`${file}: header must name usage/${f}`);
    }
  }
}

/* ── 9. Gallery ── */

// One section per catalogue section, its cards in catalogue order, every card one cell: the
// CSS closes short rows itself, so a span class or a dense flow is what would bring holes back.
if (catalog) {
  if (/\.gallery\s*\{[^}]*grid-auto-flow:\s*dense/.test(site)) errors.push('site/index.html: the gallery must not use grid-auto-flow: dense');
  if (/class="[^"]*\bg-card\b[^"]*\b(wide|full|tall)\b/.test(site)) errors.push('site/index.html: a gallery card has a wide, full or tall class');
  if (!site.includes('.gallery > .g-card:nth-child(3n+1):nth-last-child(4)')) errors.push('site/index.html: the rule that closes short gallery rows is missing');
  // A section whose components are all hidden has none on the landing.
  const shown = catalog.sections.filter((s) => catalog.components.some((c) => c.section === s.id && !c.hidden));
  for (const s of catalog.sections) {
    if (!shown.includes(s) && site.includes(`id="c-${s.id}"`)) errors.push(`site/index.html: section c-${s.id} has nothing to show; catalog.json hides all of it`);
  }
  const starts = shown.map((s) => ({ s, at: site.indexOf(`<section class="g-section" id="c-${s.id}"`) }));
  starts.forEach(({ s, at }, i) => {
    if (at < 0) {
      errors.push(`site/index.html: no gallery section c-${s.id}`);
      return;
    }
    const end = starts.slice(i + 1).map((n) => n.at).find((n) => n > at) || site.indexOf('</section>\n      </div>', at);
    const block = site.slice(at, end);
    const group = GROUPS.filter((g) => site.includes(`<section class="section wrap" id="${g}"`) && site.indexOf(`<section class="section wrap" id="${g}"`) < at).pop();
    if (group !== s.group) errors.push(`site/index.html: section c-${s.id} is under ${group}; catalog.json says ${s.group}`);
    const found = [...block.matchAll(/data-component="([\w-]+)"/g)].map((m) => m[1]);
    const want = catalog.components.filter((c) => c.section === s.id && !c.hidden).map((c) => c.id);
    if (found.join() !== want.join()) errors.push(`site/index.html: section c-${s.id} shows ${found.join(', ')}; catalog.json says ${want.join(', ')}`);
    if (!block.includes(`<span class="g-count">${want.length}</span>`)) errors.push(`site/index.html: section c-${s.id} count is not ${want.length}`);
  });
  // The index above the gallery names the same families, in the same order, with the same counts.
  const count = (s) => catalog.components.filter((c) => c.section === s.id && !c.hidden).length;
  const index = [...site.matchAll(/<li><a href="#c-([\w-]+)">([^<]+) <span>(\d+)<\/span><\/a><\/li>/g)].map((m) => m.slice(1).join(' '));
  const families = shown.map((s) => `${s.id} ${s.name} ${count(s)}`);
  if (index.join() !== families.join()) errors.push(`site/index.html: the gallery index lists ${index.join(', ') || 'nothing'}; catalog.json says ${families.join(', ')}`);
  const total = shown.reduce((n, s) => n + count(s), 0);
  if (!site.includes(`Search ${total} components<`)) errors.push(`site/index.html: the search button must say ${total} components`);
}

/* ── Report ── */

if (errors.length) {
  console.error(`check-docs: ${errors.length} problem(s)\n`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log('check-docs: OK');
