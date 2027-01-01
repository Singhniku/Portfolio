/* The flat views: reliability, comparisons, failure taxonomy, handoff gate.
   Hand-written SVG rather than a charting library, so every mark means what it says
   and an interval that crosses zero can be drawn as the non-result it is. */

import { fmtPct, fmtNum, fmtDelta, modeWords, shortAgent } from './data.js';
import { escapeHtml } from './stage.js';

const SVG = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
  const n = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
};

/* A phone gets its own proportions, not a shrunken copy, so the numbers stay readable.
   Turning the phone draws the charts again. */
const narrow = window.matchMedia('(max-width: 640px)');
const again = new Map();
narrow.addEventListener('change', () => { for (const draw of again.values()) draw(); });

/** Stable colour per agent: the first is teal, the second indigo, then muted. */
function agentColours(agents) {
  const vars = ['--flow', '--hand', '--muted', '--null'];
  const out = new Map();
  agents.forEach((a, i) => out.set(a, `var(${vars[Math.min(i, vars.length - 1)]})`));
  return out;
}

/* ------------------------------------------------------------------ */
/* pass^k                                                              */
/* ------------------------------------------------------------------ */

export function drawReliability(host, db) {
  again.set('reliability', () => drawReliability(host, db));
  host.textContent = '';
  const byAgent = db.metrics.by_agent || [];
  if (!byAgent.length) {
    host.append(note('There are no scores for each agent yet.'));
    return;
  }
  const colours = agentColours(byAgent.map((a) => a.agent_id));

  const [W, H, m] = narrow.matches ? [350, 300, { t: 14, r: 66, b: 46, l: 44 }] : [720, 300, { t: 16, r: 120, b: 44, l: 52 }];
  const ks = [...new Set(byAgent.flatMap((a) => (a.pass_hat || []).map((p) => p.k)))].sort((x, y) => x - y);
  if (!ks.length) { host.append(note('There’s nothing to plot yet.')); return; }

  const x = (k) => m.l + (ks.indexOf(k) / Math.max(ks.length - 1, 1)) * (W - m.l - m.r);
  const y = (v) => m.t + (1 - Math.max(0, Math.min(1, v))) * (H - m.t - m.b);

  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'How often each agent gets a job right in every try, with a range' });

  // Grid and axes.
  for (let v = 0; v <= 1.0001; v += 0.25) {
    svg.append(el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: 'var(--rule)' }));
    const t = el('text', { x: m.l - 10, y: y(v) + 4, 'text-anchor': 'end', fill: 'var(--muted)', 'font-size': 13 });
    t.textContent = fmtPct(v);
    svg.append(t);
  }
  for (const k of ks) {
    const t = el('text', { x: x(k), y: H - m.b + 20, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 13 });
    t.textContent = `k = ${k}`;
    svg.append(t);
  }
  const ax = el('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle', fill: 'var(--null)', 'font-size': 13 });
  ax.textContent = 'tries that all have to work';
  svg.append(ax);

  const used = [];
  byAgent.forEach((a) => {
    const pts = (a.pass_hat || []).slice().sort((p, q) => p.k - q.k);
    if (!pts.length) return;
    const colour = colours.get(a.agent_id);

    // Confidence band first, so the line sits on top of its own uncertainty.
    const top = pts.map((p) => `${x(p.k)},${y(p.ci_high ?? p.value)}`);
    const bottom = pts.slice().reverse().map((p) => `${x(p.k)},${y(p.ci_low ?? p.value)}`);
    svg.append(el('polygon', {
      points: [...top, ...bottom].join(' '),
      fill: colour, opacity: 0.16, stroke: 'none',
    }));

    const line = el('polyline', {
      points: pts.map((p) => `${x(p.k)},${y(p.value)}`).join(' '),
      fill: 'none', stroke: colour, 'stroke-width': 2.4,
      'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    });
    svg.append(line);
    for (const p of pts) svg.append(el('circle', { cx: x(p.k), cy: y(p.value), r: 3.4, fill: colour }));

    const last = pts[pts.length - 1];
    let ly = y(last.value) + 4;
    while (used.some((v) => Math.abs(v - ly) < 16)) ly -= 16;   // never on top of each other, and never down among the numbers of the axis
    used.push(ly);
    const lab = el('text', { x: W - m.r + 12, y: ly, fill: colour, 'font-size': 13 });
    lab.textContent = shortAgent(a.agent_id);
    svg.append(lab);
    svg.append(el('line', { x1: x(last.k) + 5, x2: W - m.r + 8, y1: y(last.value), y2: ly - 4, stroke: colour, opacity: 0.4 }));
  });

  const wrap = document.createElement('div');
  wrap.className = 'chart-wrap';
  const h = document.createElement('p');
  h.className = 'chart-title';
  h.textContent = 'The shaded part is how sure the number is';
  wrap.append(h, svg);
  host.append(wrap);

  // The plain-language read, per agent.
  const dl = document.createElement('dl');
  dl.className = 'tally tally--wide';
  for (const a of byAgent) {
    const k1 = (a.pass_hat || []).find((p) => p.k === 1);
    const kmax = (a.pass_hat || []).slice().sort((p, q) => q.k - p.k)[0];
    const d = document.createElement('div');
    d.innerHTML = `<dt>${escapeHtml(shortAgent(a.agent_id))}</dt>
      <dd>${fmtPct(k1?.value)} once, ${fmtPct(kmax?.value)} every time</dd>`;
    dl.append(d);
  }
  host.append(dl);
}

/* ------------------------------------------------------------------ */
/* comparisons                                                         */
/* ------------------------------------------------------------------ */

export function drawComparisons(host, db) {
  again.set('comparisons', () => drawComparisons(host, db));
  host.textContent = '';
  const rows = db.metrics.comparisons || [];
  if (!rows.length) { host.append(note('There’s nothing to compare yet.')); return; }

  const span = Math.max(0.1, ...rows.flatMap((r) => [Math.abs(r.ci_low ?? 0), Math.abs(r.ci_high ?? 0), Math.abs(r.delta ?? 0)])) * 1.15;

  for (const r of rows) {
    const sig = r.significant === true;
    const row = document.createElement('div');
    row.className = `cmp ${sig ? 'is-sig' : ''}`;

    const inner = document.createElement('div');
    inner.className = 'cmp__row';

    const name = document.createElement('div');
    name.className = 'cmp__name';
    name.innerHTML = `<b>${escapeHtml(shortAgent(r.a))}</b> against ${escapeHtml(shortAgent(r.b))},
      ${escapeHtml(String(r.metric).replace(/_/g, ' '))}
      <span class="cmp__verdict">${sig
        ? `a real difference: ${fmtDelta(r.delta)}, range ${fmtNum(r.ci_low)} to ${fmtNum(r.ci_high)}`
        : `can’t tell: the range ${fmtNum(r.ci_low)} to ${fmtNum(r.ci_high)} includes zero`}</span>`;

    const W = narrow.matches ? 320 : 520, H = narrow.matches ? 50 : 44, mid = W / 2;
    const sx = (v) => mid + (v / span) * (W / 2 - 16);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img',
      'aria-label': `${r.metric}: delta ${fmtNum(r.delta)}, interval ${fmtNum(r.ci_low)} to ${fmtNum(r.ci_high)}, ${sig ? 'separated' : 'not separated'}` });
    const colour = sig ? 'var(--flow)' : 'var(--null)';

    svg.append(el('line', { x1: mid, x2: mid, y1: 6, y2: H - 6, stroke: 'var(--rule-strong)', 'stroke-dasharray': '3 3' }));
    svg.append(el('line', { x1: sx(r.ci_low ?? 0), x2: sx(r.ci_high ?? 0), y1: H / 2, y2: H / 2, stroke: colour, 'stroke-width': 3, opacity: sig ? 0.9 : 0.5 }));
    for (const v of [r.ci_low, r.ci_high]) {
      svg.append(el('line', { x1: sx(v ?? 0), x2: sx(v ?? 0), y1: H / 2 - 7, y2: H / 2 + 7, stroke: colour, 'stroke-width': 2, opacity: sig ? 0.9 : 0.5 }));
    }
    svg.append(el('circle', { cx: sx(r.delta ?? 0), cy: H / 2, r: 5, fill: colour }));
    const zero = el('text', { x: mid, y: H - 1, 'text-anchor': 'middle', fill: 'var(--null)', 'font-size': 13 });
    zero.textContent = 'no difference';
    svg.append(zero);

    inner.append(name, svg);
    row.append(inner);
    host.append(row);
  }
}

/* ------------------------------------------------------------------ */
/* failure taxonomy                                                    */
/* ------------------------------------------------------------------ */

export function drawTaxonomy(host, db, onPickExample) {
  host.textContent = '';
  const dist = db.metrics.failure_distribution || [];
  if (!dist.length) { host.append(note('Nothing failed in this data.')); return; }

  const agents = [...new Set(dist.map((d) => d.agent_id))];
  const max = Math.max(...dist.map((d) => d.count || 0), 1);

  for (const agent of agents) {
    const rows = dist.filter((d) => d.agent_id === agent).slice().sort((a, b) => (b.count || 0) - (a.count || 0));
    const wrap = document.createElement('div');
    wrap.className = 'chart-wrap';
    const h = document.createElement('p');
    h.className = 'chart-title';
    h.textContent = shortAgent(agent);
    wrap.append(h);

    const list = document.createElement('div');
    list.className = 'tax';
    for (const d of rows) {
      const example = db.runs.find((r) => r.agent_id === agent && (r.failure_modes || []).includes(d.mode));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tax__row';
      btn.disabled = !example;
      btn.innerHTML = `<span>${escapeHtml(modeWords(d.mode))}</span>
        <span class="tax__bar"><i style="width:${Math.max(2, ((d.count || 0) / max) * 100)}%"></i></span>
        <span class="tax__n">${d.count ?? 0}</span>`;
      if (example) {
        btn.title = `Show a try that ${modeWords(d.mode)}`;
        btn.addEventListener('click', () => onPickExample?.(example));
      }
      list.append(btn);
    }
    wrap.append(list);
    host.append(wrap);
  }
}

/* ------------------------------------------------------------------ */
/* handoff gate                                                        */
/* ------------------------------------------------------------------ */

export function gateView(chartHost, readHost, db) {
  const curve = db.metrics.gate_curve || [];

  function points(agent) {
    return curve.filter((c) => c.agent_id === agent).slice().sort((a, b) => a.threshold - b.threshold);
  }

  function draw(agent, threshold) {
    chartHost.textContent = '';
    readHost.textContent = '';
    const pts = points(agent);
    if (!pts.length) { chartHost.append(note('There’s no curve for this agent yet.')); return null; }

    again.set('gate', () => draw(agent, threshold));
    const [W, H, m] = narrow.matches ? [350, 320, { t: 16, r: 18, b: 50, l: 60 }] : [720, 330, { t: 18, r: 24, b: 50, l: 58 }];
    const maxH = Math.max(1, ...pts.map((p) => p.handoffs_per_task || 0)) * 1.08;
    const x = (v) => m.l + (v / maxH) * (W - m.l - m.r);
    const y = (v) => m.t + (1 - Math.max(0, Math.min(1, v))) * (H - m.t - m.b);

    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img',
      'aria-label': 'Jobs still done right against how often a person steps in' });

    for (let v = 0; v <= 1.0001; v += 0.25) {
      svg.append(el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: 'var(--rule)' }));
      const t = el('text', { x: m.l - 10, y: y(v) + 4, 'text-anchor': 'end', fill: 'var(--muted)', 'font-size': 13 });
      t.textContent = fmtPct(v);
      svg.append(t);
    }
    for (let v = 0; v <= maxH + 1e-9; v += 0.25) {
      const t = el('text', { x: x(v), y: H - m.b + 20, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 13 });
      t.textContent = v.toFixed(2);
      svg.append(t);
    }
    const ax = el('text', { x: (m.l + W - m.r) / 2, y: H - 8, 'text-anchor': 'middle', fill: 'var(--null)', 'font-size': 13 });
    ax.textContent = 'times a person steps in, per job';
    svg.append(ax);
    const ay = el('text', { x: 12, y: (m.t + H - m.b) / 2, fill: 'var(--null)', 'font-size': 13,
      transform: `rotate(-90 12 ${(m.t + H - m.b) / 2})`, 'text-anchor': 'middle' });
    ay.textContent = 'jobs still done right';
    svg.append(ay);

    svg.append(el('polyline', {
      points: pts.map((p) => `${x(p.handoffs_per_task || 0)},${y(p.success_kept || 0)}`).join(' '),
      fill: 'none', stroke: 'var(--hand)', 'stroke-width': 2.4, 'stroke-linejoin': 'round',
    }));
    for (const p of pts) {
      svg.append(el('circle', { cx: x(p.handoffs_per_task || 0), cy: y(p.success_kept || 0), r: 3, fill: 'var(--hand)', opacity: 0.6 }));
    }

    // Nearest point to the chosen threshold, marked and read out.
    const sel = pts.reduce((best, p) =>
      Math.abs(p.threshold - threshold) < Math.abs(best.threshold - threshold) ? p : best, pts[0]);
    const cx = x(sel.handoffs_per_task || 0), cy = y(sel.success_kept || 0);
    svg.append(el('line', { x1: m.l, x2: cx, y1: cy, y2: cy, stroke: 'var(--flow)', 'stroke-dasharray': '4 4', opacity: 0.8 }));
    svg.append(el('line', { x1: cx, x2: cx, y1: cy, y2: H - m.b, stroke: 'var(--flow)', 'stroke-dasharray': '4 4', opacity: 0.8 }));
    svg.append(el('circle', { cx, cy, r: 7, fill: 'none', stroke: 'var(--flow)', 'stroke-width': 2.5 }));

    chartHost.append(svg);

    const read = [
      ['Warn above', fmtNum(sel.threshold)],
      ['Jobs still done right', fmtPct(sel.success_kept, 1)],
      ['Times a person steps in', fmtNum(sel.handoffs_per_task)],
      ['Precision', fmtNum(sel.precision)],
      ['Recall', fmtNum(sel.recall)],
      ['Steps watched', String(sel.k ?? '—')],
    ];
    for (const [k, v] of read) {
      const d = document.createElement('div');
      d.innerHTML = `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`;
      readHost.append(d);
    }
    return sel;
  }

  return { draw, agents: [...new Set(curve.map((c) => c.agent_id))] };
}

/* ------------------------------------------------------------------ */
/* run detail                                                          */
/* ------------------------------------------------------------------ */

export function drawRunDetail(host, db, run) {
  host.textContent = '';
  if (!run) { host.innerHTML = '<p class="detail__empty">Click a lane above to read its steps.</p>'; return; }

  const task = db.tasksById.get(run.task_id);
  const h = document.createElement('h3');
  h.textContent = `${shortAgent(run.agent_id)}, try ${run.trial_index + 1}`;
  const meta = document.createElement('p');
  meta.className = 'detail__meta';
  const verdict = Number(run.reward?.total) === 1 ? 'done properly' : 'not done properly';
  meta.textContent = `${task?.title || run.task_id} · ${verdict} · stopped because it ${String(run.stop_reason || 'finished').replace(/_/g, ' ')} · ${run.n_steps ?? run.steps?.length ?? 0} steps`;
  host.append(h, meta);

  const badges = document.createElement('ul');
  badges.className = 'badges';
  for (const mode of run.failure_modes || []) {
    const li = document.createElement('li');
    li.className = 'badge badge--fault';
    li.textContent = modeWords(mode);
    badges.append(li);
  }
  for (const rule of run.policy_violations || []) {
    const li = document.createElement('li');
    li.className = 'badge badge--fault';
    li.textContent = `broke ${rule}: ${db.ruleById.get(rule)?.title || 'a rule'}`;
    badges.append(li);
  }
  if (run.gate) {
    const li = document.createElement('li');
    li.className = 'badge';
    li.textContent = `gate after ${run.gate.k} steps: ${run.gate.decision}, p(fail) ${fmtNum(run.gate.p_fail)}`;
    badges.append(li);
  }
  if (badges.children.length) host.append(badges);

  const ol = document.createElement('ol');
  ol.className = 'steps';
  for (const s of run.steps || []) {
    const li = document.createElement('li');
    const bad = s.tool_call && s.tool_call.ok === false;
    li.className = `${bad ? 'is-fault' : ''} ${s.retry_of != null ? 'is-retry' : ''}`.trim();
    const what = s.tool_call
      ? `<b>${escapeHtml(s.tool_call.name)}</b> <span>${escapeHtml(s.tool_call.result_digest || s.tool_call.message || '')}</span>`
      : `<span>${escapeHtml(s.text || '')}</span>`;
    const retry = s.retry_of != null ? ` <span>repeats step ${s.retry_of + 1}</span>` : '';
    li.innerHTML = `<span class="steps__i">${(s.index ?? 0) + 1}</span>
      <span class="steps__kind">${escapeHtml(String(s.kind).replace(/_/g, ' '))}</span>
      <span class="steps__what">${what}${retry}</span>`;
    ol.append(li);
  }
  host.append(ol);
}

function note(text) {
  const p = document.createElement('p');
  p.className = 'detail__empty';
  p.textContent = text;
  return p;
}
