# AI Agent Security Scoreboard

Data and compilation pipeline for the AI Agent Security Scoreboard — a manual,
source-audited comparison of AI coding agents across 27 security controls.

## Layout

- `data/base.json` — global definitions: meta text, categories, criteria, agent display order, security goals, attack vectors, ecosystem gaps
- `data/agents/<agent-id>.json` — one evaluation file per agent (the file contributors edit)
- `data/agentEvaluationTemplate.json` — copy this to start a new agent evaluation
- `schema/agent.schema.json` — JSON Schema (Draft-07) for agent files
- `dist/agentSecurityScoreboard.json` — compiled scoreboard consumed by the website (CI-generated, do not edit)
- `dist/snapshots/<YYYY-MM>.json` — monthly trend snapshots, regenerated while the month is current
- `scripts/` — validation and compilation (plain Node, zero dependencies)

## Workflow

1. Copy `data/agentEvaluationTemplate.json` to `data/agents/<agent-id>.json`
2. Fill out the `agent` block and all 27 criterion evaluations
3. Add the new id to `agentOrder` in `data/base.json`
4. `node scripts/validate.mjs` to check
5. Open a pull request — CI validates and, on merge to `main`, recompiles `dist/`

See `AGENTS.md` for details aimed at AI coding agents.
