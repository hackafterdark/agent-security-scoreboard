import { loadBase, loadAgentFiles, validate } from './scoreboard-lib.mjs';

const base = loadBase();
const agentFiles = loadAgentFiles();
const errors = validate({ base, agentFiles });

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} error(s):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(`OK: ${agentFiles.length} agent file(s), ${base.criteria.length} criteria, all validated.`);
