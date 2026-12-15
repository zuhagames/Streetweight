#!/usr/bin/env node
// Zuha Games studio board: who works on what, and what is done.
//
//   node tools/studio.mjs serve [port]                 the board on http://localhost:4000 (live, refreshes itself)
//   node tools/studio.mjs snapshot                     writes studio/board.html, one file that opens anywhere
//   node tools/studio.mjs set <dept> key=value ...     task=, state=, progress=, who=, branch=, role=
//   node tools/studio.mjs item <dept> "text" [done]    adds a checklist item, or ticks it off with "done"
//   node tools/studio.mjs log <dept> "message"         a line in the department's diary
//
// state: planned | working | testing | review | done | blocked. Each department is one file in studio/status/.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'studio', 'status');
const PAGE = join(ROOT, 'studio', 'index.html');
if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });

const file = d => join(DIR, d.replace(/[^a-z0-9-]/gi, '') + '.json');
const now = () => new Date().toISOString();
function load(d) {
  try {
    return JSON.parse(readFileSync(file(d), 'utf8'));
  } catch {
    return { dept: d, name: d, who: '', role: '', task: '', state: 'planned', progress: 0, items: [], log: [] };
  }
}
function save(o) {
  o.updated = now();
  writeFileSync(file(o.dept), JSON.stringify(o, null, 2) + '\n');
}
// Department branches show what is not yet in dev; dev shows what is not yet in main.
const base = branch => (branch === 'dev' || branch === 'main' ? 'origin/main' : 'dev');
function ahead(branch) {
  if (!branch) return 0;
  try {
    const out = execSync(`git rev-list --count ${branch} --not ${base(branch)} --`, {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return +out.toString().trim() || 0;
  } catch {
    return 0;
  }
}
function commits(branch) {
  if (!branch) return [];
  try {
    return execSync(`git log -6 --format=%h%x09%cI%x09%s ${branch} --not ${base(branch)} --`, {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
      .split('\n')
      .filter(Boolean)
      .map(l => {
        const [h, t, s] = l.split('\t');
        return { h, t, s };
      });
  } catch {
    return [];
  }
}
function all() {
  const depts = readdirSync(DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      try {
        return JSON.parse(readFileSync(join(DIR, f), 'utf8'));
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
  for (const d of depts) {
    d.commits = commits(d.branch);
    d.ahead = ahead(d.branch);
    d.base = d.branch ? base(d.branch).replace('origin/', '') : '';
  }
  return { studio: 'Zuha Games', project: 'Streetweight', at: now(), depts };
}

const [cmd, dept, ...rest] = process.argv.slice(2);
if (cmd === 'set') {
  const o = load(dept);
  for (const kv of rest) {
    const i = kv.indexOf('=');
    if (i < 0) continue;
    const k = kv.slice(0, i),
      v = kv.slice(i + 1);
    o[k] = k === 'progress' || k === 'order' ? Math.max(0, Math.min(k === 'order' ? 999 : 100, +v || 0)) : v;
  }
  save(o);
} else if (cmd === 'item') {
  const o = load(dept),
    [text, done] = rest,
    it = o.items.find(q => q.t === text);
  if (it) it.done = done === 'done';
  else o.items.push({ t: text, done: done === 'done' });
  const n = o.items.length;
  if (n) o.progress = Math.max(o.progress || 0, Math.round((100 * o.items.filter(q => q.done).length) / n));
  save(o);
} else if (cmd === 'log') {
  const o = load(dept);
  o.log.unshift({ t: now(), m: rest.join(' ') });
  o.log = o.log.slice(0, 40);
  save(o);
} else if (cmd === 'snapshot') {
  const html = readFileSync(PAGE, 'utf8').replace(
    '<script id="snap" type="application/json"></script>',
    `<script id="snap" type="application/json">${JSON.stringify(all()).replace(/</g, '\\u003c')}</script>`
  );
  writeFileSync(join(ROOT, 'studio', 'board.html'), html);
  console.log('studio/board.html written');
} else if (cmd === 'serve') {
  const port = +(dept || 4000);
  createServer((q, r) => {
    if (q.url.startsWith('/api/status')) {
      r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      r.end(JSON.stringify(all()));
    } else {
      r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      r.end(readFileSync(PAGE));
    }
  }).listen(port, '127.0.0.1', () => console.log(`Zuha Games studio board: http://localhost:${port}`));
} else {
  console.log(
    readFileSync(fileURLToPath(import.meta.url), 'utf8')
      .split('\n')
      .slice(1, 11)
      .join('\n')
  );
}
