/* Console wiring: load one export and draw the page it describes.

   The page is a scrolling explanation, not a set of tabs, so the single WebGL
   context follows the reader: it moves to whichever 3D section is on screen and
   the loop stops entirely when neither is. Motion also stops when the tab is
   hidden, when the reader pauses, and when the system asks for reduced motion. */

import { load, sourceUrl, shortAgent } from './data.js';
import { createRenderer, loadRobot, sweepScene, trajectoryScene } from './stage.js';
import { drawReliability, drawComparisons, drawTaxonomy, gateView, drawRunDetail } from './panels.js';

const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(location.search);
const reduced = params.has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const POLL_MS = 15000;

let db = null;
let renderer = null;
let active = null;
let activeHost = null;
let paused = reduced;
let onScreen = true;
let speed = 2;
let view = 'sweep';
let gate = null;
let robot = null;
let sweep = null;
let trajectory = null;
let lastCreatedAt = null;

boot();

async function boot() {
  wireChrome();
  const url = sourceUrl();
  robot = await loadRobot();          // CC0 RobotExpressive; false if it will not load
  try {
    db = await load(url);
  } catch (err) {
    fail(err.message);
    return;
  }
  document.body.classList.remove('loading');
  paint();
  observeStages();
  startLoop();
  startPolling(url);
}

function fail(message) {
  document.body.classList.remove('loading');
  const box = $('#loadfail');
  box.hidden = false;
  box.textContent = message;
  $('#export-line').textContent = 'No export loaded.';
}

/* ---------------- listeners, attached once ---------------- */

function wireChrome() {
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;
    if (e.code === 'Space') { togglePlay(); e.preventDefault(); }
  });

  const play = $('#play');
  play.textContent = paused ? 'Play' : 'Pause';
  play.addEventListener('click', togglePlay);

  const sp = $('#speed');
  sp.value = String(speed);
  $('#speed-out').textContent = `${speed}×`;
  sp.addEventListener('input', () => {
    speed = Number(sp.value) || 1;
    $('#speed-out').textContent = `${speed}×`;
  });

  $('#task-pick').addEventListener('change', (e) => makeTrajectory(e.target.value));
  $('#gate-threshold').addEventListener('input', redrawGate);
  $('#gate-agent').addEventListener('change', redrawGate);

  document.addEventListener('visibilitychange', () => { if (document.hidden) stopLoop(); else startLoop(); });
  window.addEventListener('resize', resizeActive);
}

function togglePlay() {
  paused = !paused;
  $('#play').textContent = paused ? 'Play' : 'Pause';
  if (!paused) startLoop();
}

/** Follow the reader: the renderer lives in whichever 3D section is on screen. */
function observeStages() {
  const sections = [['sweep', $('#sec-sweep')], ['trajectory', $('#sec-trajectory')]]
    .filter(([, node]) => node);
  if (!('IntersectionObserver' in window) || !sections.length) return;

  const ratio = new Map();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) ratio.set(e.target, e.intersectionRatio);
    let best = null;
    let bestRatio = 0.08;                       // ignore a section barely in frame
    for (const [name, node] of sections) {
      const r = ratio.get(node) || 0;
      if (r > bestRatio) { bestRatio = r; best = name; }
    }
    onScreen = Boolean(best);
    if (best && best !== view) switchView(best);
    if (onScreen) startLoop(); else stopLoop();
  }, { threshold: [0, 0.08, 0.25, 0.5, 0.8] });

  for (const [, node] of sections) io.observe(node);
}

/* ---------------- draw everything the data decides ---------------- */

function paint() {
  const ex = db.doc.export || {};
  const when = ex.created_at ? new Date(ex.created_at) : null;
  lastCreatedAt = ex.created_at ?? null;
  $('#export-line').textContent =
    `${db.isReal ? 'real runs' : 'sample data'}${when ? `, ${when.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}`;
  const c = ex.counts || {};
  $('#counts').textContent =
    `${c.runs ?? db.runs.length} runs · ${c.tasks ?? db.taskIds.length} tasks · ${c.sweeps ?? (db.doc.sweeps || []).length} sweeps.`;
  $('#schema-line').textContent = `Schema ${db.doc.schema_version}.`;

  const synth = $('#synthetic');
  synth.hidden = db.isReal;

  paintHeadline();
  paintWorld();
  fillTaskPicker();
  fillGateAgents();

  if (ensureRenderer()) {
    sweep?.dispose?.();
    sweep = sweepScene(db, $('#host-sweep'), onTally, robot || null);
    makeTrajectory($('#task-pick').value || db.taskIds[0]);
  }

  drawReliability($('#passk'), db);
  drawComparisons($('#comparisons'), db);
  drawTaxonomy($('#taxonomy'), db, showExample);
  redrawGate();
  mountActive();
}

/** The two headline numbers: best agent's pass^1 against its pass^k at the largest k. */
function paintHeadline() {
  const agents = db.metrics.by_agent || [];
  let best = null;
  for (const a of agents) {
    const one = (a.pass_hat || []).find((p) => p.k === 1);
    if (one && (!best || Number(one.value) > best.one)) {
      best = { one: Number(one.value), agent: a };
    }
  }
  const set = (sel, text) => { const n = $(sel); if (n) n.textContent = text; };
  if (!best) { set('#hero-k1', '—'); set('#hero-kn', '—'); set('#hero-gap', '—'); return; }

  const points = (best.agent.pass_hat || []).slice().sort((a, b) => a.k - b.k);
  const last = points[points.length - 1];
  const pct = (v) => `${Math.round(Number(v) * 100)}%`;
  set('#hero-k1', pct(best.one));
  set('#hero-kn', last ? pct(last.value) : '—');
  set('#hero-gap', last ? `${Math.round((best.one - Number(last.value)) * 100)} points` : '—');

  const dt = $('#hero-kn')?.previousElementSibling;
  if (dt && last) dt.textContent = `Right on all ${last.k} tries`;
}

function paintWorld() {
  const domain = db.doc.domain || {};
  const set = (sel, text) => { const n = $(sel); if (n) n.textContent = text; };
  set('#w-tasks', String(db.taskIds.length || '—'));
  set('#w-tools', String((domain.tools || []).length || '—'));
  set('#w-rules', String((domain.policy_rules || []).length || '—'));
  set('#w-runs', String(db.runs.length || '—'));
}

function fillTaskPicker() {
  const pick = $('#task-pick');
  const keep = pick.value;
  pick.textContent = '';
  for (const id of db.taskIds) {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = db.tasksById.get(id)?.title || id;
    pick.append(o);
  }
  if (keep && db.taskIds.includes(keep)) pick.value = keep;
}

function switchView(next) {
  if (!next || next === view) return;
  view = next;
  mountActive();
}

/* ---------------- 3D plumbing ---------------- */

function ensureRenderer() {
  if (renderer === null) {
    renderer = createRenderer();
    if (!renderer) {
      document.body.classList.add('no-webgl');
      for (const host of document.querySelectorAll('.canvas-host')) {
        host.textContent = 'This view needs WebGL, which this browser did not provide. Every number is still readable in the sections below.';
      }
    }
  }
  return renderer;
}

function makeTrajectory(taskId) {
  if (!taskId || !ensureRenderer()) return;
  trajectory?.dispose?.();
  trajectory = trajectoryScene(db, $('#host-trajectory'), taskId, (run) => {
    drawRunDetail($('#run-detail'), db, run);
  });
  drawRunDetail($('#run-detail'), db, null);
  if (view === 'trajectory') mountActive();
}

function mountActive() {
  if (!ensureRenderer()) return;
  active = view === 'sweep' ? sweep : view === 'trajectory' ? trajectory : null;
  activeHost = view === 'sweep' ? $('#host-sweep') : view === 'trajectory' ? $('#host-trajectory') : null;
  if (!active || !activeHost) return;
  if (renderer.domElement.parentElement !== activeHost) activeHost.append(renderer.domElement);
  active.update(0);          // put the camera in place before the first picture
  resizeActive();
  if (reduced) settleAndRender();
}

function resizeActive() {
  if (!renderer || !activeHost || !active) return;
  const w = activeHost.clientWidth || 640;
  const h = activeHost.clientHeight || 360;
  renderer.setSize(w, h, false);
  active.camera.aspect = w / Math.max(h, 1);
  // on a narrow screen, open the lens until the scene still fits side to side
  const half = Math.tan((20 * Math.PI) / 180);
  active.camera.fov = (Math.atan(half * Math.max(1, 1.7 / active.camera.aspect)) * 360) / Math.PI;
  active.camera.updateProjectionMatrix();
  paintFrame();
  drawLabels();
}

/** With motion off, step the replay forward once so the still frame has something in it. */
function settleAndRender() {
  if (!active || !renderer) return;
  for (let i = 0; i < 150; i++) active.update(1 / 60, 2);
  paintFrame();
  drawLabels();
}

function drawLabels() {
  if (!active || !activeHost) return;
  let layer = activeHost.querySelector('.labels-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'labels-layer';
    activeHost.append(layer);
  }
  const items = active.labels?.() || [];
  const rect = activeHost.getBoundingClientRect();
  if (layer.children.length !== items.length) {
    layer.textContent = '';
    for (const item of items) {
      const d = document.createElement('div');
      d.className = 'label';
      d.innerHTML = item.html;
      layer.append(d);
    }
  }
  // nearest first: a label that would cover one already placed stays hidden
  const placed = [];
  const near = items.map((item, i) => ({ i, v: item.pos.clone().project(active.camera) })).sort((a, b) => a.v.z - b.v.z);
  for (const { i, v } of near) {
    const node = layer.children[i];
    if (!node) continue;
    const w = node.offsetWidth;
    const h = node.offsetHeight;
    // Keep a label inside the frame rather than letting it slide off the edge.
    const half = Math.min(w, rect.width - 16) / 2 + 8;
    const left = Math.min(Math.max((v.x * 0.5 + 0.5) * rect.width, half), rect.width - half);
    const top = Math.min(Math.max((-v.y * 0.5 + 0.5) * rect.height, h + 8), rect.height - 8);
    const hit = placed.some((p) => Math.abs(p.left - left) < (p.w + w) / 2 && Math.abs(p.top - p.h / 2 - (top - h / 2)) < (p.h + h) / 2);
    node.style.left = `${left}px`;
    node.style.top = `${top}px`;
    node.style.opacity = v.z > 1 || hit ? '0' : '1';
    if (v.z <= 1 && !hit) placed.push({ left, top, w, h });
  }
}

/* ---------------- tallies and examples ---------------- */

function onTally(tally, total, clock) {
  $('#t-pass').textContent = String(tally.pass);
  $('#t-fail').textContent = String(tally.fail);
  $('#t-hand').textContent = String(tally.hand);
  const pct = total ? Math.min(100, Math.round((clock / total) * 100)) : 0;
  $('#sweep-read').innerHTML = `<b>${tally.done}</b> of ${db.runs.length} tries played back`;
}

function showExample(run) {
  if (!run) return;
  const pick = $('#task-pick');
  if (pick.value !== run.task_id) {
    pick.value = run.task_id;
    makeTrajectory(run.task_id);
  }
  $('#sec-trajectory')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  drawRunDetail($('#run-detail'), db, run);
}

/* ---------------- gate ---------------- */

function fillGateAgents() {
  gate = gateView($('#gate-chart'), $('#gate-read'), db);
  const sel = $('#gate-agent');
  const keep = sel.value;
  sel.textContent = '';
  for (const a of gate.agents) {
    const o = document.createElement('option');
    o.value = a;
    o.textContent = shortAgent(a);
    sel.append(o);
  }
  if (keep && gate.agents.includes(keep)) sel.value = keep;
}

function redrawGate() {
  if (!gate) return;
  if (!gate.agents.length) {
    $('#gate-chart').innerHTML = '<p class="detail__empty">No gate curve in this export yet. It arrives with the classifier.</p>';
    $('#gate-read').textContent = '';
    return;
  }
  const t = Number($('#gate-threshold').value);
  const chosen = gate.draw($('#gate-agent').value || gate.agents[0], t);
  $('#gate-out').textContent = (chosen ? Number(chosen.threshold) : t).toFixed(2);
}

/* ---------------- loop ---------------- */

let raf = 0;
let last = 0;

function startLoop() {
  if (reduced || raf || !onScreen || document.hidden) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

function stopLoop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}

function tick(now) {
  raf = requestAnimationFrame(tick);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!active || !renderer) return;
  if (!paused) active.update(dt, speed);
  paintFrame();
  drawLabels();
}

function paintFrame() {
  if (!active || !renderer) return;
  renderer.render(active.scene, active.camera);
}

/* ---------------- polling, so a long sweep updates itself ---------------- */

function startPolling(url) {
  setInterval(async () => {
    if (document.hidden) return;
    try {
      const next = await load(url);
      const stamp = next.doc.export?.created_at ?? null;
      if (stamp && stamp === lastCreatedAt) return;   // same export, nothing to redraw
      db = next;
      $('#loadfail').hidden = true;
      paint();
    } catch {
      // Keep the last good export on screen rather than blanking the console.
    }
  }, POLL_MS);
}
