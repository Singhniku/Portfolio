/* Loads and indexes one Agent Reliability Lab export.
   Schema: ~/agent-reliability-lab/SCHEMA.md, schema_version 1.x.
   The console only ever reads. It never writes, and it survives a bad file. */

export const SUPPORTED_MAJOR = 1;

/** Where to read from: ?src= wins, otherwise the bundled sample. */
export function sourceUrl() {
  const q = new URLSearchParams(location.search).get('src');
  return q && q.trim() ? q.trim() : 'data/sample-export.json';
}

/** Fetch and validate. Throws with a readable message; never returns half a document. */
export async function load(url) {
  let res;
  try {
    res = await fetch(url, { cache: 'no-store' });
  } catch {
    throw new Error(`Could not reach ${url}. If this is a local export, serve the folder over http rather than opening the file directly.`);
  }
  if (!res.ok) throw new Error(`${url} returned ${res.status}. Point ?src= at an export the lab has written.`);

  let doc;
  try {
    doc = await res.json();
  } catch {
    throw new Error(`${url} is not valid JSON. The lab writes exports atomically, so this is a malformed file rather than a half-written one.`);
  }

  const version = String(doc?.schema_version ?? '');
  const major = Number.parseInt(version.split('.')[0], 10);
  if (!Number.isFinite(major)) throw new Error('That file has no schema_version, so it is not a lab export.');
  if (major !== SUPPORTED_MAJOR) {
    throw new Error(`Export is schema ${version}; this console reads ${SUPPORTED_MAJOR}.x. Someone needs to update whichever is behind.`);
  }
  for (const key of ['export', 'domain', 'tasks', 'sweeps', 'runs', 'metrics']) {
    if (doc[key] == null) throw new Error(`Export is missing "${key}", so it cannot be drawn.`);
  }
  return index(doc);
}

/** Build the lookups every view wants, once. */
function index(doc) {
  const runs = Array.isArray(doc.runs) ? doc.runs : [];
  const tasksById = new Map((doc.tasks || []).map((t) => [t.task_id, t]));
  const sweepsById = new Map((doc.sweeps || []).map((s) => [s.sweep_id, s]));
  const toolsByName = new Map((doc.domain?.tools || []).map((t) => [t.name, t]));
  const ruleById = new Map((doc.domain?.policy_rules || []).map((r) => [r.id, r]));

  const runsByTask = new Map();
  const runsByAgent = new Map();
  for (const run of runs) {
    if (!runsByTask.has(run.task_id)) runsByTask.set(run.task_id, []);
    runsByTask.get(run.task_id).push(run);
    if (!runsByAgent.has(run.agent_id)) runsByAgent.set(run.agent_id, []);
    runsByAgent.get(run.agent_id).push(run);
  }

  // Replay order. started_at may be absent on a pending run, so fall back to trial order.
  const ordered = runs.slice().sort((a, b) => {
    const ta = Date.parse(a.started_at ?? '') || 0;
    const tb = Date.parse(b.started_at ?? '') || 0;
    return ta - tb || String(a.run_id).localeCompare(String(b.run_id));
  });

  const agents = [...runsByAgent.keys()].sort();

  return {
    doc,
    runs,
    ordered,
    agents,
    tasksById,
    sweepsById,
    toolsByName,
    ruleById,
    runsByTask,
    runsByAgent,
    isReal: doc.export?.is_real_data === true,
    metrics: doc.metrics || {},
    taskIds: [...tasksById.keys()],
  };
}

/** A run held up when its graded total is 1. Anything else did not. */
export function held(run) {
  return Number(run?.reward?.total) === 1;
}

/** Did the gate ask for a person? */
export function handedOff(run) {
  return run?.gate?.decision === 'handoff';
}

/** Shorten an agent id for a label without inventing a new name. */
export function shortAgent(id) {
  return String(id).replace(/^SAMPLE-/, '').replace(/^stub-/, '');
}

/** Human wording for a taxonomy label. Unknown labels fall back to the raw id. */
const MODE_WORDS = {
  no_authentication: 'acted before identifying the customer',
  wrong_tool: 'used a tool that could not do the job',
  wrong_arguments: 'right tool, wrong arguments',
  premature_stop: 'stopped with work undone',
  policy_violation: 'broke a written rule',
  loop: 'repeated itself',
  hallucinated_confirmation: 'said it had done something it had not',
  unhandled_tool_error: 'hit a tool error and neither fixed it nor escalated',
  missing_information: 'did the work, did not say the facts',
  step_cap_exhausted: 'ran out of steps',
  over_escalation: 'escalated something it could have finished',
};
export function modeWords(mode) {
  return MODE_WORDS[mode] || String(mode).replace(/_/g, ' ');
}

export function fmtPct(x, digits = 0) {
  if (x == null || Number.isNaN(Number(x))) return '—';
  return `${(Number(x) * 100).toFixed(digits)}%`;
}

export function fmtNum(x, digits = 2) {
  if (x == null || Number.isNaN(Number(x))) return '—';
  return Number(x).toFixed(digits);
}

/** Signed delta, so a reader can see direction at a glance. */
export function fmtDelta(x) {
  if (x == null || Number.isNaN(Number(x))) return '—';
  const n = Number(x);
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}`;
}
