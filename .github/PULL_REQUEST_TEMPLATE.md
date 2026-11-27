# Contributor checklist

- [ ] I edited only `data/agents/<agent-id>.json` (one file per agent) — never `dist/**`
- [ ] File name matches `agent.id` (lowercase kebab-case)
- [ ] `agent.lastReviewed` is set to today's date (YYYY-MM-DD)
- [ ] Statuses use only `present`, `partial`, `planned`, `absent`, `unknown`
- [ ] I updated ALL 27 criterion evaluations, including ones I did not change
- [ ] Criterion `name`/`category`/`weight`/`description` fields still match `data/base.json`
- [ ] `shortNote` and `detail` cite concrete source files / evidence, not speculation
- [ ] For new agents: added the id to `agentOrder` in `data/base.json`
- [ ] `node scripts/validate.mjs` and `node scripts/build.mjs` pass locally

`dist/agentSecurityScoreboard.json` is compiled by CI — manual edits to `dist/**`
will fail the `validate-pr` workflow.
