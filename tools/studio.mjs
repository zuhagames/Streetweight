#!/usr/bin/env node
// Zuha Games studio board: who works on what, and what is done.
//
//   node tools/studio.mjs serve [port]                 the board on http://localhost:4000 (live, refreshes itself)
//   node tools/studio.mjs snapshot                     writes studio/board.html, one file that opens anywhere
//   node tools/studio.mjs set <dept> key=value ...     task=, state=, progress=, who=, branch=, role=
//   node tools/studio.mjs item <dept> "text" [done]    adds a checklist item, or ticks it off with "done"
//   node tools/studio.mjs log <dept> "message"         a line in the department's diary
//   node tools/studio.mjs ship <dept> "feature"        a feature of the department was merged into dev
//   node tools/studio.mjs staff <dept> <name> key=value  a person on the team (model=, role=, state=, task=, bugs=+1)
//   node tools/studio.mjs usage                        counts tokens and their API price into studio/usage.json
//
// state: planned | working | testing | review | done | blocked. Each department is one file in studio/status/.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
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
// the studio's own settings (studio/studio.json, committed) and the owner (studio/owner.json, kept local)
const readJson = (f, def) => {
  try {
    return JSON.parse(readFileSync(join(ROOT, 'studio', f), 'utf8'));
  } catch {
    return def;
  }
};
const git = cmd => {
  try {
    return execSync('git ' + cmd, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString();
  } catch {
    return '';
  }
};
// everything a department wrote since the studio was founded: commits and lines (merges and other branches left out)
function work(branch, not) {
  const cfg = readJson('studio.json', {});
  if (!branch || !cfg.founded) return { total: 0, added: 0, removed: 0 };
  const range = [branch, '^' + cfg.founded, ...not.map(b => '^' + b)].join(' ');
  const total = +git(`rev-list --count --no-merges ${range} --`).trim() || 0;
  let added = 0,
    removed = 0;
  for (const l of git(`log --no-merges --numstat --format= ${range} --`).split('\n')) {
    const [a, r] = l.split('\t');
    if (/^\d+$/.test(a)) added += +a;
    if (/^\d+$/.test(r)) removed += +r;
  }
  return { total, added, removed };
}
// points: a finished task 10, a commit 5, 40 lines 1, a feature merged into dev 30, a bug found 8
const score = x =>
  (x.items || []).filter(i => i.done).length * 10 +
  (x.work ? x.work.total * 5 + Math.round(x.work.added / 40) : 0) +
  (x.shipped || []).length * 30;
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
  const deptBranches = depts.map(d => d.branch).filter(b => b && b !== 'dev' && b !== 'main');
  for (const d of depts) {
    d.work = work(d.branch, d.branch === 'dev' ? deptBranches.filter(b => git(`rev-parse --verify -q ${b}`)) : []);
    d.score = score(d);
    for (const p of d.staff || []) p.score = (p.bugs || 0) * 8 + (p.done || 0) * 10;
    d.commits = commits(d.branch);
    d.ahead = ahead(d.branch);
    d.base = d.branch ? base(d.branch).replace('origin/', '') : '';
  }
  return {
    studio: 'Zuha Games',
    project: 'Streetweight',
    owner: readJson('owner.json', {}).name || 'Owner',
    ceo: readJson('ceo.json', { here: true }),
    founded: readJson('studio.json', {}).foundedAt || null,
    projects: readJson('projects.json', null),
    usage: usageCached(),
    ledger: ledgers(),
    updates: (() => {
      // each update costs what all chats spent from its start until the next update started
      const U = readJson('updates.json', []),
        T = ledgers().total,
        now1 = u => (u.project ? (T.projects[u.project] || {}).cost || 0 : T.cost);
      return U.map((u, i) => {
        const nx = U.slice(i + 1).find(v => (v.project || '') === (u.project || '')),
          end = nx ? nx.startCost : now1(u);
        return Object.assign({}, u, { cost: Math.round((end - u.startCost) * 100) / 100, open: i + 1 == U.length });
      });
    })(),
    at: now(),
    depts,
  };
}

// ---------- tokens and what they cost ----------
// API list prices in $ per million tokens: input, output, cache read, cache write (5 min), cache write (1 h).
// A Claude subscription bills differently: this is what the same work would cost on the API.
const PRICE = {
  opus: [4, 20, 0.2, 5, 8],
  sonnet: [2, 10, 0.1, 2.5, 4],
  haiku: [0.1, 0.5, 0.01, 0.125, 0.2],
};
const family = m => (/opus/.test(m) ? 'opus' : /sonnet/.test(m) ? 'sonnet' : /haiku/.test(m) ? 'haiku' : null);
// studio/agents.json (kept local): { "sessions": ["<session id>"], "agents": { "<agent id>": "<dept>" } }
// The lead's own session counts for the lead, every listed agent for its department, other helpers for 'helpers'.
const parsed = new Map();
function readTranscript(f) {
  let st;
  try {
    st = statSync(f);
  } catch {
    return [];
  }
  const c = parsed.get(f);
  if (c && c.m === st.mtimeMs) return c.rows;
  const seen = new Map();
  for (const l of readFileSync(f, 'utf8').split('\n')) {
    if (!l.includes('"usage"')) continue;
    let d;
    try {
      d = JSON.parse(l);
    } catch {
      continue;
    }
    const m = d.message;
    if (d.type !== 'assistant' || !m || !m.usage || !family(m.model || '')) continue;
    seen.set(m.id || d.uuid, { t: d.timestamp, model: m.model, u: m.usage }); // one message can span several lines
  }
  const rows = [...seen.values()];
  parsed.set(f, { m: st.mtimeMs, rows });
  return rows;
}
function usage(write) {
  const cfg = readJson('agents.json', null);
  if (!cfg) return readJson('usage.json', null);
  const founded = readJson('studio.json', {}).foundedAt || '';
  const out = { at: now(), founded, prices: PRICE, people: {}, models: {} };
  const spent = {}; // every model call by department, for the cost of each piece of work
  const add = (dept, model, u, t) => {
    const f = family(model),
      [pi, po, pr, pw5, pw1] = PRICE[f],
      w1 = (u.cache_creation && u.cache_creation.ephemeral_1h_input_tokens) || 0,
      w5 = (u.cache_creation_input_tokens || 0) - w1,
      cost =
        ((u.input_tokens || 0) * pi +
          (u.output_tokens || 0) * po +
          (u.cache_read_input_tokens || 0) * pr +
          w5 * pw5 +
          w1 * pw1) /
        1e6;
    for (const [key, bag] of [
      [dept, out.people],
      [f, out.models],
    ])
      for (const span of ['all', 'studio']) {
        if (span === 'studio' && !(t >= founded)) continue;
        const r = ((bag[key] = bag[key] || {})[span] = bag[key][span] || {
          input: 0,
          output: 0,
          cacheRead: 0,
          cacheWrite: 0,
          calls: 0,
          cost: 0,
          model: f,
        });
        r.input += u.input_tokens || 0;
        r.output += u.output_tokens || 0;
        r.cacheRead += u.cache_read_input_tokens || 0;
        r.cacheWrite += u.cache_creation_input_tokens || 0;
        r.calls++;
        r.cost += cost;
      }
    const who = dept === 'helpers' ? 'lead' : dept; // earlier helper agents worked for the lead
    (spent[who] = spent[who] || []).push({
      t,
      cost,
      tokens:
        (u.input_tokens || 0) +
        (u.output_tokens || 0) +
        (u.cache_read_input_tokens || 0) +
        (u.cache_creation_input_tokens || 0),
    });
  };
  const base = join(homedir(), '.claude', 'projects');
  for (const proj of existsSync(base) ? readdirSync(base) : [])
    for (const sid of cfg.sessions || []) {
      const main = join(base, proj, sid + '.jsonl');
      if (!existsSync(main)) continue;
      for (const r of readTranscript(main)) add('lead', r.model, r.u, r.t);
      const sub = join(base, proj, sid, 'subagents');
      for (const f of existsSync(sub) ? readdirSync(sub) : []) {
        const m = /^agent-(\w+)\.jsonl$/.exec(f);
        if (!m) continue;
        const dept = (cfg.agents || {})[m[1]] || 'helpers';
        for (const r of readTranscript(join(sub, f))) add(dept, r.model, r.u, r.t);
      }
    }
  out.work = workItems(spent);
  for (const bag of [out.people, out.models])
    for (const k in bag) for (const s in bag[k]) bag[k][s].cost = Math.round(bag[k][s].cost * 100) / 100;
  // only the usage command writes the file; the live board counts in memory, so the repo stays clean
  if (write) writeFileSync(join(ROOT, 'studio', 'usage.json'), JSON.stringify(out, null, 1) + '\n');
  return out;
}
// what each piece of work cost: the commits of this studio's sessions (they carry a Claude-Session trailer) close a
// window, and every model call a department made since its previous commit counts for that commit
function workItems(spent) {
  const seen = new Set(),
    list = [];
  for (const l of git(
    "log --all '--format=%h%x09%cI%x09%P%x09%s%x09%(trailers:key=Claude-Session,valueonly,separator=)'"
  ).split('\n')) {
    const [h, t, parents, subj, trailer] = l.split('\t');
    if (!h || !trailer || seen.has(subj)) continue; // a rebased copy has the same subject
    seen.add(subj);
    list.push({ h, t: new Date(t).toISOString(), s: subj, merge: (parents || '').includes(' ') });
  }
  const cfg = readJson('studio.json', {}),
    owner = {};
  for (const f of existsSync(DIR) ? readdirSync(DIR) : []) {
    const d = f.replace(/\.json$/, ''),
      b = load(d).branch;
    if (!b || b === 'dev' || !cfg.founded) continue;
    for (const h of git(`rev-list --abbrev-commit ${b} ^${cfg.founded} --`).split('\n'))
      if (h) owner[h.slice(0, 7)] = d;
  }
  for (const w of list) {
    w.dept = owner[w.h.slice(0, 7)] || 'lead';
    w.cost = 0;
    w.tokens = 0;
  }
  list.sort((a, b) => (a.t < b.t ? -1 : 1));
  const open = {};
  for (const [dept, rows] of Object.entries(spent))
    for (const r of rows) {
      const w = list.find(x => x.dept === dept && x.t >= r.t);
      const into =
        w ||
        (open[dept] = open[dept] || { h: '', t: r.t, s: 'Work in progress', dept, cost: 0, tokens: 0, open: true });
      into.cost += r.cost;
      into.tokens += r.tokens;
    }
  return [...list, ...Object.values(open)].map(w => Object.assign(w, { cost: Math.round(w.cost * 100) / 100 }));
}

// ---------- one ledger per chat ----------
// Every Claude Code session (any chat, any machine, any Zuha Games project) writes studio/ledger/<session>.json,
// so the board can add up all chats, not only the one that built it.
const DEPTS = [
  [/graphic|pixel/i, 'graphics'],
  [/level|atlas/i, 'level'],
  [/gameplay|rook/i, 'gameplay'],
  [/\bui\b|mobile|mira/i, 'ui'],
  [/platform|volt/i, 'platform'],
  [/qa|tester|playtest/i, 'qa'],
  [/freebuff/i, 'freebuff'],
];
function deptOf(desc, id, cfg) {
  for (const [re, d] of DEPTS) if (re.test(desc || '')) return d;
  return ((cfg && cfg.agents) || {})[id] || 'helpers';
}
function priceOf(model, u) {
  const [pi, po, pr, pw5, pw1] = PRICE[family(model)],
    w1 = (u.cache_creation && u.cache_creation.ephemeral_1h_input_tokens) || 0,
    w5 = (u.cache_creation_input_tokens || 0) - w1;
  return (
    ((u.input_tokens || 0) * pi +
      (u.output_tokens || 0) * po +
      (u.cache_read_input_tokens || 0) * pr +
      w5 * pw5 +
      w1 * pw1) /
    1e6
  );
}
const tokOf = u =>
  (u.input_tokens || 0) +
  (u.output_tokens || 0) +
  (u.cache_read_input_tokens || 0) +
  (u.cache_creation_input_tokens || 0);
function writeLedger(main, project) {
  const sid = main.replace(/^.*\//, '').replace(/\.jsonl$/, ''),
    cfg = readJson('agents.json', null),
    L = { session: sid, project, at: now(), from: null, to: null, people: {}, models: {}, tokens: 0, cost: 0 };
  const add = (who, r) => {
    const c = priceOf(r.model, r.u),
      t = tokOf(r.u),
      f = family(r.model);
    for (const [k, bag] of [
      [who, L.people],
      [f, L.models],
    ]) {
      const b = (bag[k] = bag[k] || { tokens: 0, cost: 0, calls: 0 });
      b.tokens += t;
      b.cost += c;
      b.calls++;
    }
    L.tokens += t;
    L.cost += c;
    if (!L.from || r.t < L.from) L.from = r.t;
    if (!L.to || r.t > L.to) L.to = r.t;
  };
  for (const r of readTranscript(main)) add('lead', r);
  const sub = join(dirname(main), sid, 'subagents');
  for (const f of existsSync(sub) ? readdirSync(sub) : []) {
    const m = /^agent-(\w+)\.jsonl$/.exec(f);
    if (!m) continue;
    let desc = '';
    try {
      desc = JSON.parse(readFileSync(join(sub, 'agent-' + m[1] + '.meta.json'), 'utf8')).description;
    } catch {}
    for (const r of readTranscript(join(sub, f))) add(deptOf(desc, m[1], cfg), r);
  }
  if (!L.tokens) return null;
  const r2 = x => Math.round(x * 100) / 100;
  L.cost = r2(L.cost);
  for (const bag of [L.people, L.models]) for (const k in bag) bag[k].cost = r2(bag[k].cost);
  mkdirSync(join(ROOT, 'studio', 'ledger'), { recursive: true });
  writeFileSync(join(ROOT, 'studio', 'ledger', sid + '.json'), JSON.stringify(L, null, 1) + '\n');
  return L;
}
function ledgers() {
  const d = join(ROOT, 'studio', 'ledger'),
    list = [];
  for (const f of existsSync(d) ? readdirSync(d) : [])
    if (f.endsWith('.json'))
      try {
        list.push(JSON.parse(readFileSync(join(d, f), 'utf8')));
      } catch {}
  list.sort((a, b) => (b.to || '').localeCompare(a.to || ''));
  const total = { tokens: 0, cost: 0, people: {}, models: {}, projects: {} };
  for (const L of list) {
    total.tokens += L.tokens;
    total.cost += L.cost;
    for (const [src, dst] of [
      [L.people, total.people],
      [L.models, total.models],
      [{ [L.project]: L }, total.projects],
    ])
      for (const k in src) {
        const b = (dst[k] = dst[k] || { tokens: 0, cost: 0, chats: 0 });
        b.tokens += src[k].tokens;
        b.cost = Math.round((b.cost + src[k].cost) * 100) / 100;
        b.chats++;
      }
  }
  total.cost = Math.round(total.cost * 100) / 100;
  return { total, chats: list.map(({ people, models, ...rest }) => Object.assign(rest, { people })) };
}
let usageAt = 0,
  usageVal = null;
const usageCached = () => (Date.now() - usageAt > 30000 ? ((usageAt = Date.now()), (usageVal = usage())) : usageVal);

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
} else if (cmd === 'ceo') {
  // ceo here | ceo away [note]: while the CEO is away the lead runs the studio (CLAUDE.md)
  const c = { here: dept !== 'away', note: rest.join(' '), at: now() };
  writeFileSync(join(ROOT, 'studio', 'ceo.json'), JSON.stringify(c, null, 1) + '\n');
  console.log(c.here ? 'CEO is in the office' : 'CEO away: the lead runs the studio');
} else if (cmd === 'budget') {
  // budget <usd> <update name>: start an update with a hard dollar limit; budget: show what is left
  const B = join(ROOT, 'studio', 'budget.json'),
    proj = readJson('studio.json', {}).project || 'Streetweight',
    spent = p => {
      const t = ledgers().total;
      return p ? (t.projects[p] || {}).cost || 0 : t.cost;
    };
  if (dept) {
    const pr = process.argv.includes('--project') ? process.argv[process.argv.indexOf('--project') + 1] : proj,
      b = {
        update: rest.filter(x => x !== '--project' && x !== pr).join(' ') || 'update',
        limit: +dept,
        project: pr,
        startCost: spent(pr),
        at: now(),
      };
    writeFileSync(B, JSON.stringify(b, null, 1) + '\n');
    const U = readJson('updates.json', []);
    U.push(b);
    writeFileSync(join(ROOT, 'studio', 'updates.json'), JSON.stringify(U, null, 1) + '\n');
    console.log('budget $' + b.limit + ' for ' + b.update);
  } else if (existsSync(B)) {
    const b = JSON.parse(readFileSync(B, 'utf8')),
      used = Math.round((spent(b.project) - b.startCost) * 100) / 100,
      warn = used >= b.limit ? ' - OVER BUDGET, stop' : used >= b.limit * 0.8 ? ' - 80% used, wrap up' : '';
    console.log(
      b.update + ': $' + used + ' of $' + b.limit + ' used, $' + (b.limit - used).toFixed(2) + ' left' + warn
    );
  } else console.log('no budget set');
} else if (cmd === 'usage') {
  // which chat: the Stop hook passes its transcript on stdin; by hand it is this session (or --session <id>)
  const opt = k => {
    const i = process.argv.indexOf('--' + k);
    return i > 0 ? process.argv[i + 1] : null;
  };
  let tp = opt('transcript');
  if (process.argv.includes('--hook'))
    try {
      tp = JSON.parse(readFileSync(0, 'utf8')).transcript_path || tp;
    } catch {}
  const sids = new Set([
      opt('session') || process.env.CLAUDE_CODE_SESSION_ID,
      ...((readJson('agents.json', {}) || {}).sessions || []),
    ]),
    base = join(homedir(), '.claude', 'projects'),
    mains = new Set(tp ? [tp] : []);
  for (const p of existsSync(base) ? readdirSync(base) : [])
    for (const s of sids) if (s && existsSync(join(base, p, s + '.jsonl'))) mains.add(join(base, p, s + '.jsonl'));
  const project = opt('project') || readJson('studio.json', {}).project || 'Streetweight';
  for (const m of mains) {
    const L = writeLedger(m, project);
    if (L) console.log('ledger', L.session.slice(0, 8), project, '$' + L.cost.toFixed(2));
  }
  if (process.argv.includes('--hook')) process.exit(0);
  const u = usage(true);
  if (!u) console.log('no studio/agents.json and no studio/usage.json');
  else for (const [k, v] of Object.entries(u.people)) console.log(k.padEnd(10), '$' + v.all.cost.toFixed(2));
} else if (cmd === 'ship') {
  const o = load(dept);
  (o.shipped = o.shipped || []).unshift({ t: rest.join(' '), at: now() });
  save(o);
} else if (cmd === 'staff') {
  const o = load(dept),
    [name, ...kvs] = rest,
    list = (o.staff = o.staff || []);
  let p = list.find(q => q.name === name);
  if (!p) list.push((p = { name, state: 'idle' }));
  for (const kv of kvs) {
    const i = kv.indexOf('=');
    if (i < 0) continue;
    const k = kv.slice(0, i),
      v = kv.slice(i + 1);
    p[k] = /^[+-]\d+$/.test(v) ? (+p[k] || 0) + +v : /^\d+$/.test(v) ? +v : v;
  }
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
