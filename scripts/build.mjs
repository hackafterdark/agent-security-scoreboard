import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import {
  DIST_PATH,
  ROOT,
  build,
  loadAgentFiles,
  loadBase,
  snapshotPath,
  validate,
} from './scoreboard-lib.mjs';

const checkOnly = process.argv.includes('--check');

const base = loadBase();
const agentFiles = loadAgentFiles();
const errors = validate({ base, agentFiles });
if (errors.length > 0) {
  console.error(`Cannot build: validation failed with ${errors.length} error(s):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

const doc = build({ base, agentFiles });
const output = JSON.stringify(doc, null, 2) + '\n';

if (checkOnly) {
  const committed = existsSync(DIST_PATH) ? readFileSync(DIST_PATH, 'utf8') : null;
  if (committed === null) {
    console.error('dist/agentSecurityScoreboard.json is missing. Run `node scripts/build.mjs` and commit the result.');
    process.exit(1);
  }
  if (committed !== output) {
    console.error('dist/agentSecurityScoreboard.json is stale. Run `node scripts/build.mjs` and commit the regenerated file.');
    process.exit(1);
  }
  console.log('OK: dist/agentSecurityScoreboard.json is up to date.');
  process.exit(0);
}

mkdirSync(path.dirname(DIST_PATH), { recursive: true });
writeFileSync(DIST_PATH, output);
const snap = snapshotPath(doc);
mkdirSync(path.dirname(snap), { recursive: true });
writeFileSync(snap, output);
console.log(`Wrote ${path.relative(ROOT, DIST_PATH)} and ${path.relative(ROOT, snap)} (lastUpdated: ${doc.meta.lastUpdated})`);
