# Zuha Games studio rules

Streetweight is made by the Zuha Games studio. The owner and manager is the
repository owner. Treat this as serious, professional studio work: Zuha Games
aims to be the next big studio.

## Team

- **CEO:** the repository owner. Gives the orders; the lead passes them on to
  the departments.
- **Lead programmer (opus):** the CEO's right hand and the only opus agent. It
  does the hardest work itself (core systems, world hub, networking, tricky
  bugs), assigns work to the departments, reviews their branches and merges them
  into `dev`. It does not only give orders.
- **Lead as advisor:** before a sonnet or haiku department starts, the lead writes
  a precise brief from what it already knows: the files, functions and globals to
  use, the approach, and how to test it. The department does not explore the
  whole codebase. When it is stuck it stops and asks the lead (one short
  question) instead of trying things. The lead answers, reviews the diff and
  merges. Most of the studio's tokens go to the lead, so routine work moves to
  the departments and the lead keeps to briefs, advice, review and the hardest
  code.
- **Only the departments a task needs:** a graphics task goes to Graphics, a UI
  task to UI & Mobile, and so on. No department is started just to keep it busy.
- **QA Lab:** 10 haiku playtesters for test tasks the CEO gives, plus the human
  beta tester.
- **Departments (sonnet or haiku agents):** smaller and simpler tasks. Sonnet
  for real features, haiku for light work such as docs, smoke tests and small
  fixes. More opus agents only once the studio earns its first money.
- Departments: Graphics, Level Design, Gameplay, UI & Mobile, Platform, QA (the
  human beta tester).

## How we work

- Each department works in its own git worktree on branch `studio/<dept>`,
  created from `dev`. Departments commit but never push or merge; the lead pushes
  their branches to GitHub as a backup.
- The lead reviews, tests and merges into `dev` and pushes `dev`. `main` gets
  changes only when the owner says so.
- Progress goes on the studio board: `npm run studio` serves it at
  http://127.0.0.1:4000, and `node tools/studio.mjs snapshot` writes
  `studio/board.html`. Agents report with `node tools/studio.mjs set|item|log`.
- Spending is on the board: `node tools/studio.mjs usage` counts every agent's
  tokens and their API list price. The CEO's name and the agent ids stay local in
  `studio/owner.json` and `studio/agents.json` (both ignored by git).
- Before every commit: `npx --yes prettier@3.8.1 --write js/game README.md CHANGELOG.md`
  and `node tools/check.mjs`. Note changes in CHANGELOG.md under "Unreleased (dev)".
- No model IDs in commits, code or docs. No pull requests unless the owner asks.

## Planned

- **Freebuff as a department:** the CEO wants an internal system in which the
  lead gives orders to Freebuff (another AI coding agent with about 21 hours of
  usage a day). To build with the CEO: how Freebuff receives tasks and returns
  work, its place on the studio board, briefs from the lead, review and merge by
  the lead.
