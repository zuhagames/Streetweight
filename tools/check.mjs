#!/usr/bin/env node
// Quick health check of the game, run by CI on every push and locally with:   npm run check
//
//  1. every <script src> in index.html points at a file that exists (exact case: GitHub Pages is case-sensitive)
//  2. every game and tool file parses (node --check)
//  3. the generated asset tables are up to date with assets/ (tools/build-assets.mjs was run)
//  4. every path in js/data/asset-paths.js exists
//
// Formatting is checked separately (npm run format:check).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const fail = msg => problems.push(msg);

// a path exists with exactly this case (existsSync alone is case-insensitive on Windows and macOS)
function existsExact(rel) {
  let dir = ROOT;
  for (const part of rel.split('/')) {
    if (!existsSync(dir) || !statSync(dir).isDirectory() || !readdirSync(dir).includes(part)) return false;
    dir = join(dir, part);
  }
  return true;
}

// 1. scripts in index.html
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
// the file:// fallback is written with document.write: pick it up too
for (const m of html.matchAll(/src=\\?"(js\/[^"\\]+)\\?"/g)) if (!scripts.includes(m[1])) scripts.push(m[1]);
for (const src of scripts)
  if (!/^https?:/.test(src) && !existsExact(src)) fail(`index.html loads a missing file: ${src}`);
console.log(`index.html: ${scripts.length} scripts`);

// 2. syntax of game code and tools
const code = [
  ...readdirSync(join(ROOT, 'js/game')).map(f => 'js/game/' + f),
  ...readdirSync(join(ROOT, 'tools')).map(f => 'tools/' + f),
].filter(f => /\.(m?js)$/.test(f));
for (const f of code) {
  try {
    execFileSync(process.execPath, ['--check', join(ROOT, f)], { stdio: 'pipe' });
  } catch (e) {
    fail(`syntax error in ${f}:\n${String(e.stderr).trim()}`);
  }
}
const loaded = new Set(scripts);
for (const f of code) if (f.startsWith('js/game/') && !loaded.has(f)) fail(`${f} is not loaded by index.html`);
console.log(`syntax: ${code.length} files`);

// 3. generated asset tables are current: rebuild in memory and compare
const gen = ['js/data/asset-paths.js', 'js/data/assets-embedded.js'];
const before = gen.map(f => readFileSync(join(ROOT, f)));
execFileSync(process.execPath, [join(ROOT, 'tools/build-assets.mjs')], { stdio: 'pipe' });
gen.forEach((f, i) => {
  if (!readFileSync(join(ROOT, f)).equals(before[i]))
    fail(`${f} was out of date with assets/ (now rebuilt: commit it, or run npm run assets)`);
});

// 4. every asset path exists
const paths = readFileSync(join(ROOT, 'js/data/asset-paths.js'), 'utf8');
let n = 0;
for (const m of paths.matchAll(/"((?:assets)\/[^"]+)"/g)) {
  n++;
  if (!existsExact(m[1])) fail(`asset-paths.js points at a missing file: ${m[1]}`);
}
console.log(`assets: ${n} paths`);

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n- ` + problems.join('\n- '));
  process.exit(1);
}
console.log('\nall good');
