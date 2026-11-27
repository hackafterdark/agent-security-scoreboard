# AGENTS.md

This repository holds the data behind the AI Agent Security Scoreboard: manual,
source-audited security evaluations of AI coding agents, compiled by CI into a
single JSON artifact consumed by the scoreboard website.

## Repository layout

- `data/base.json` — the single source of truth for global content: `meta` text,
  `categories`, `criteria` definitions (id/name/category/weight/description),
  `agentOrder` (display order), `securityGoals`, `positioningTakeaways`,
  `attackVectors`, `ecosystemGaps`.
- `data/agents/<agent-id>.json` — one file per agent, named exactly
  `<agent.id>.json` (lowercase kebab-case). This is the file contributors edit.
- `data/agentEvaluationTemplate.json` — template for new agent evaluations.
- `schema/agent.schema.json` — Draft-07 schema for agent files (editor support;
  CI enforces the same rules via `scripts/validate.mjs`, no external deps).
- `dist/agentSecurityScoreboard.json` — compiled output. **CI-generated; never
  edit it by hand.**
- `dist/snapshots/<YYYY-MM-DD>.json` — snapshot keyed by the compiled
  `meta.lastUpdated` date; overwritten while that date is current.
- `scripts/scoreboard-lib.mjs` — shared load/validate/build logic.
- `scripts/validate.mjs`, `scripts/build.mjs` — thin CLI wrappers.
- `.github/workflows/validate-pr.yml` — runs on PRs.
- `.github/workflows/build-dist.yml` — recompiles and auto-commits `dist/` on
  push to `main`.
- `CONTRIBUTING.md` — human-facing contributor guide (layout, statuses,
  evidence standard, new-agent steps).

## Commands

Zero dependencies — no `npm install` needed. Requires Node ≥ 22 (ESM `.mjs`).

```
node scripts/validate.mjs        # validate all data files
node scripts/build.mjs           # compile dist/ + monthly snapshot
node scripts/build.mjs --check   # fail if dist/ is stale vs data/
```

## Data model (the transposition — read this before touching anything)

The per-agent files and the compiled file store the same evaluation data in
opposite orientations:

- Per-agent file: `evaluations[]`, one entry per criterion, keyed by
  `criterionId`. Holds `status`, `shortNote`, `detail` (agent-authored).
- Compiled file: `criteria[]`, one entry per criterion, each with `cells[]`,
  one cell per agent keyed by `agentId`.

`scripts/build.mjs` performs this transposition. `criteria[].cells` and
`agents[]` are ordered by `agentOrder` in `data/base.json` (phosphor first as
the reference row). If you add an agent file, you must also add its id to
`agentOrder`, or validation fails.

## Conventions

- Statuses: `present` | `partial` | `planned` | `absent` | `unknown` (never
  `shipped` — the notes document uses `shipped`, the actual data uses
  `present`; `unknown` stays in the scoring denominator).
- Weights: `1` (standard) or `2` (high-impact boundary).
- Each agent file duplicates the criterion's `name`, `category`, `weight`, and
  `description` from `data/base.json`. `data/base.json` is canonical —
  validation rejects any drift between the copy and the definition. If you
  change a criterion definition, update all 15 agent files to match.
- Every agent file must contain all 27 criterion evaluations, even for
  criteria with nothing to report (`unknown` + empty `shortNote`/`detail`).
- `agent.lastReviewed` (YYYY-MM-DD) is bumped whenever an agent file changes.
- `shortNote` is one line for the matrix cell; `detail` cites concrete source
  files (path:line) and negative-grep evidence for `absent` ratings.
- `isReference` / `isClosedSource` are only emitted in `dist/` when `true`;
  `false` values are dropped by the compiler.

## Gotchas

- `dist/agentSecurityScoreboard.json` and `dist/snapshots/**` are derived
  artifacts. The `validate-pr` workflow fails any PR whose `dist/` does not
  byte-match `node scripts/build.mjs` output, so edit `data/` and let CI
  compile (or run `node scripts/build.mjs` locally and commit `dist/`).
- `meta.lastUpdated` is derived, not stored: it is the maximum
  `agent.lastReviewed` across all agent files. Editing base.json's text fields
  cannot change it; only a newer `lastReviewed` can.
- `data/base.json` `agentOrder` controls row/column order on the website —
  reordering it is a visible change, not a cosmetic one.
- `phosphor.exe` at the repo root is a local build artifact and is
  git-ignored; never commit binaries.
- The `agentEvaluation.*.json` files that used to sit at the repo root are the
  same data, now under `data/agents/` with id-based names.
- `security-scorecard-notes.md` is a private, git-ignored design/spec scratch
  doc (including a future zero-LLM benchmark suite that is **not** implemented
  here). Do not treat its proposed layout (`shipped` status, `evidence` field,
  Go harness) as current reality; the code and schema in this repo are the
  source of truth.

## Adding a new agent

The contributor-facing version of these steps lives in `CONTRIBUTING.md`.

1. Copy `data/agentEvaluationTemplate.json` to `data/agents/<agent-id>.json`
   (keep the `$schema` line pointing at `../schema/agent.schema.json`).
2. Fill `agent` metadata and all 27 evaluations; set `lastReviewed` to today.
3. Append the id to `agentOrder` in `data/base.json`.
4. `node scripts/validate.mjs && node scripts/build.mjs` — both must pass.
5. Open a PR; the template checklist in `.github/PULL_REQUEST_TEMPLATE.md`
   mirrors these rules.

## Out of scope (for now)

- The deterministic zero-LLM benchmark harness (`agent-security-bench`)
  described in `security-scorecard-notes.md` §5 is not part of this repo.
- Evidence URLs / `evidence` objects are not part of the current schema;
  link-checking is a future pipeline step, not a current validation rule.
