import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const BASE_PATH = path.join(ROOT, 'data', 'base.json');
export const AGENTS_DIR = path.join(ROOT, 'data', 'agents');
export const DIST_PATH = path.join(ROOT, 'dist', 'agentSecurityScoreboard.json');

export const ALLOWED_STATUSES = ['present', 'partial', 'planned', 'absent', 'unknown'];
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function loadBase() {
  return readJson(BASE_PATH);
}

export function loadAgentFiles() {
  return readdirSync(AGENTS_DIR)
    .filter(f => f.endsWith('.json'))
    .sort()
    .map(f => ({ file: path.join(AGENTS_DIR, f), fileName: f, data: readJson(path.join(AGENTS_DIR, f)) }));
}

export function validate({ base, agentFiles }) {
  const errors = [];
  const criterionDefs = new Map(base.criteria.map(c => [c.id, c]));
  const seenIds = new Map();

  const dupCriteria = base.criteria.length !== criterionDefs.size;
  if (dupCriteria) errors.push('base.json: duplicate criterion ids');
  for (const id of base.agentOrder) {
    if (seenIds.has(id)) errors.push(`base.json: duplicate id in agentOrder: ${id}`);
    seenIds.set(id, false);
  }

  for (const { file, fileName, data } of agentFiles) {
    const label = `data/agents/${fileName}`;
    const agent = data.agent;
    if (!agent) { errors.push(`${label}: missing "agent" block`); continue; }
    for (const field of ['id', 'name', 'shortName', 'url', 'stack', 'posture', 'summary', 'lastReviewed']) {
      if (typeof agent[field] !== 'string' || agent[field] === '') {
        errors.push(`${label}: agent.${field} must be a non-empty string`);
      }
    }
    if (typeof agent.lastReviewed === 'string' && !DATE_RE.test(agent.lastReviewed)) {
      errors.push(`${label}: agent.lastReviewed must be YYYY-MM-DD (got "${agent.lastReviewed}")`);
    }
    if (agent.id && `${agent.id}.json` !== fileName) {
      errors.push(`${label}: file name must match agent.id ("${agent.id}.json")`);
    }
    if (seenIds.get(agent.id) === true) {
      errors.push(`${label}: duplicate agent id "${agent.id}" (already declared in base.agentOrder or another file)`);
    }
    if (!base.agentOrder.includes(agent.id)) {
      errors.push(`${label}: agent id "${agent.id}" is not listed in base.json agentOrder`);
    }
    seenIds.set(agent.id, true);

    if (!Array.isArray(data.evaluations)) { errors.push(`${label}: missing "evaluations" array`); continue; }
    const covered = new Set();
    for (const ev of data.evaluations) {
      const def = criterionDefs.get(ev.criterionId);
      if (!def) { errors.push(`${label}: unknown criterionId "${ev.criterionId}"`); continue; }
      if (covered.has(ev.criterionId)) errors.push(`${label}: duplicate evaluation for "${ev.criterionId}"`);
      covered.add(ev.criterionId);
      if (!ALLOWED_STATUSES.includes(ev.status)) {
        errors.push(`${label} [${ev.criterionId}]: status "${ev.status}" not in ${ALLOWED_STATUSES.join('|')}`);
      }
      for (const field of ['name', 'category', 'weight', 'description']) {
        if (JSON.stringify(ev[field]) !== JSON.stringify(def[field])) {
          errors.push(`${label} [${ev.criterionId}]: evaluation.${field} must match base.json criterion definition`);
        }
      }
      for (const field of ['shortNote', 'detail']) {
        if (typeof ev[field] !== 'string') {
          errors.push(`${label} [${ev.criterionId}]: evaluation.${field} must be a string`);
        }
      }
    }
    for (const id of criterionDefs.keys()) {
      if (!covered.has(id)) errors.push(`${label}: missing evaluation for criterion "${id}"`);
    }
  }

  for (const id of base.agentOrder) {
    if (!seenIds.get(id)) errors.push(`base.json agentOrder lists "${id}" but no data/agents/${id}.json exists`);
  }

  return errors;
}

export function build({ base, agentFiles }) {
  const byId = new Map(agentFiles.map(({ data }) => [data.agent.id, data]));
  const ordered = base.agentOrder.map(id => byId.get(id)).filter(Boolean);

  const agents = ordered.map(({ agent }) => {
    const entry = {
      id: agent.id,
      name: agent.name,
      shortName: agent.shortName,
      url: agent.url,
      stack: agent.stack,
      posture: agent.posture,
      summary: agent.summary,
      lastReviewed: agent.lastReviewed,
    };
    if (agent.isReference) entry.isReference = true;
    if (agent.isClosedSource) entry.isClosedSource = true;
    return entry;
  });

  const criteria = base.criteria.map(def => ({
    id: def.id,
    name: def.name,
    category: def.category,
    description: def.description,
    weight: def.weight,
    cells: ordered
      .map(({ agent, evaluations }) => {
        const ev = evaluations.find(e => e.criterionId === def.id);
        if (!ev) return null;
        return { agentId: agent.id, status: ev.status, shortNote: ev.shortNote, detail: ev.detail };
      })
      .filter(Boolean),
  }));

  const lastUpdated = agents
    .map(a => a.lastReviewed)
    .reduce((max, d) => (d > max ? d : max), '');

  return {
    meta: {
      title: base.meta.title,
      subtitle: base.meta.subtitle,
      lastUpdated,
      methodologyNote: base.meta.methodologyNote,
      assessmentNote: base.meta.assessmentNote,
    },
    categories: base.categories,
    agents,
    criteria,
    securityGoals: base.securityGoals,
    positioningTakeaways: base.positioningTakeaways,
    attackVectors: base.attackVectors,
    ecosystemGaps: base.ecosystemGaps,
  };
}

export function snapshotPath(doc) {
  const date = doc.meta.lastUpdated;
  return path.join(ROOT, 'dist', 'snapshots', `${date}.json`);
}
