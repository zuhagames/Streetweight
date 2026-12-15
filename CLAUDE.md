# Zuha Games studio rules

Streetweight is made by the Zuha Games studio. The owner and manager is the
repository owner. Treat this as serious, professional studio work: Zuha Games
aims to be the next big studio.

## Team

- **Lead programmer (opus):** the only opus agent. It does the hardest work
  itself (core systems, world hub, networking, tricky bugs), assigns work to the
  departments, reviews their branches and merges them into `dev`. It does not
  only give orders.
- **Departments (sonnet or haiku agents):** smaller and simpler tasks. Sonnet
  for real features, haiku for light work such as docs, smoke tests and small
  fixes. More opus agents only once the studio earns its first money.
- Departments: Graphics, Level Design, Gameplay, UI & Mobile, Platform, QA (the
  human beta tester).

## How we work

- Each department works in its own git worktree on branch `studio/<dept>`,
  created from `dev`. Departments commit but never push or merge.
- The lead reviews, tests and merges into `dev` and pushes `dev`. `main` gets
  changes only when the owner says so.
- Progress goes on the studio board: `npm run studio` serves it at
  http://127.0.0.1:4000, and `node tools/studio.mjs snapshot` writes
  `studio/board.html`. Agents report with `node tools/studio.mjs set|item|log`.
- Before every commit: `npx --yes prettier@3.8.1 --write js/game README.md CHANGELOG.md`
  and `node tools/check.mjs`. Note changes in CHANGELOG.md under "Unreleased (dev)".
- No model IDs in commits, code or docs. No pull requests unless the owner asks.
