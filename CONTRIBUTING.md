# Contributing

Contributions that improve the accuracy of the AI Agent Security Scoreboard are
welcome — corrections, new agent evaluations, and evidence updates all matter.

## What lives where

| File | Purpose |
| --- | --- |
| `data/base.json` | Shared criteria definitions, categories, display order |
| `data/agents/<agent-id>.json` | Per-agent evaluation (this is what you edit) |
| `dist/agentSecurityScoreboard.json` | Compiled output — CI-generated, do not edit |

`dist/` and `dist/snapshots/` are rebuilt automatically by GitHub Actions on
merge. Editing them by hand will fail the `validate-pr` check.

## Making an evaluation update

1. Open `data/agents/<agent-id>.json` and update the relevant
   `evaluations[]` entry.
2. Bump `agent.lastReviewed` to today's date.
3. If the criterion definitions changed, update `data/base.json` and **all**
   per-agent files so the duplicated `name`/`category`/`weight`/`description`
   fields match exactly.
4. Run `node scripts/validate.mjs` and `node scripts/build.mjs` locally — both
   must pass before you open a PR.

## Statuses

| Status | Weight | Meaning |
| --- | --- | --- |
| `present` | 1.0 | Control is shipped and operational |
| `partial` | 0.5 | Control exists but has a meaningful gap |
| `planned` | 0.25 | Documented on a roadmap |
| `absent` | 0.0 | Control is explicitly missing |
| `unknown` | 0.0 | Cannot be verified — stays in the denominator |

There is no `shipped` status.

## Evidence standard

- `shortNote`: one line, factual, no marketing copy.
- `detail`: cite concrete source files or commits (`path:line`) for
  `present`/`partial` ratings, and negative-grep evidence for `absent`.
- For closed-source agents, `isClosedSource: true` and unverifiable criteria
  stay `unknown`.

## New agents

1. Copy `data/agentEvaluationTemplate.json` to `data/agents/<agent-id>.json`
   (lowercase kebab-case id, file name matches `agent.id`).
2. Fill in all 27 criterion evaluations.
3. Append the id to `agentOrder` in `data/base.json`.
4. Validate and build locally, then open a PR.
