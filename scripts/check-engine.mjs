/**
 * Checks that liquid-glass.js is exactly its modules: snippets/js/core.js followed by every
 * behaviour module in MODULES order, each file as it is. The modules are the source; the one
 * file exists so a page can still load everything with one <script>.
 *
 * Fails (exit 1) when they differ, or when a module in js/ is missing from MODULES.
 * `node scripts/check-engine.mjs --write` rewrites liquid-glass.js from the modules (run it after
 * editing a module). Nothing is compiled or transformed: the files are joined as they are.
 * No dependencies.
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SNIPPETS = join(ROOT, 'skills/liquid-glass/snippets');
/** Load order: core first, popup.js before the modules that open popups. */
const MODULES = [
  'core.js',
  'indicator.js',
  'toggle.js',
  'radio.js',
  'slider.js',
  'progress.js',
  'stepper.js',
  'dock.js',
  'nav-bar.js',
  'page-control.js',
  'reveal.js',
  'tooltip.js',
  'fab.js',
  'badge.js',
  'context-menu.js',
  'popup.js',
  'select.js',
  'menu.js',
  'popover.js',
  'sweep.js',
  'toast.js',
  'search.js',
];

const errors = [];
const present = readdirSync(join(SNIPPETS, 'js')).filter((f) => f.endsWith('.js'));
for (const file of present) {
  if (!MODULES.includes(file)) errors.push(`js/${file} is not in MODULES (scripts/check-engine.mjs)`);
}
for (const file of MODULES) {
  if (!present.includes(file)) errors.push(`MODULES lists js/${file}, which does not exist`);
}

const bundle = MODULES.filter((f) => present.includes(f))
  .map((f) => readFileSync(join(SNIPPETS, 'js', f), 'utf8').replace(/\r\n/g, '\n').replace(/\n*$/, '\n'))
  .join('\n');
const target = join(SNIPPETS, 'liquid-glass.js');

if (process.argv.includes('--write')) {
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  writeFileSync(target, bundle);
  console.log('check-engine: wrote liquid-glass.js from ' + MODULES.length + ' modules');
  process.exit(0);
}

if (readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== bundle) {
  errors.push('liquid-glass.js differs from its modules: edit the module in js/, then run node scripts/check-engine.mjs --write');
}
if (errors.length) {
  console.error(`check-engine: ${errors.length} problem(s)\n`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log('check-engine: OK');
