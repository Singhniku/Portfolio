/* One film from many clips. Everything is drawn on a single canvas: the sign videos one after another with a
   short crossfade, the fingerspelling hand, the caption and the credit. What you see is what gets saved.

     const film = new Film(canvas, { clips, signs, on: { time(t, i), state(name) } });
     film.load(units); film.play(); film.show(seconds); await film.save(percent => …)  */

const FADE = 0.2; const LETTER = 0.62; const MOVING = 1.15; const LEAD = 0.25; const PIC = 720; export const WIDE = 960;
const CREDIT = ['Sign videos: ASL Signbank,', 'CC BY-NC-SA 4.0']; const TEAL = '#14706c';
const root = new URL('../', import.meta.url);
const ease = (x) => x * x * (3 - 2 * x);
const until = (el, name, ms = 4000) => new Promise((ok) => { const t = setTimeout(ok, ms); el.addEventListener(name, () => { clearTimeout(t); ok(); }, { once: true }); });

const blobs = new Map();                                               // every clip is fetched once and kept
export function fetchClip(path) {
  if (!blobs.has(path)) blobs.set(path, fetch(new URL(path, root)).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => URL.createObjectURL(b.type ? b : new Blob([b], { type: 'video/mp4' }))).catch((e) => { blobs.delete(path); throw e; }));
  return blobs.get(path);
}
const pics = new Map();
const picture = (file) => { const k = file.split('/').pop().replace('.mp4', '.webp'); if (!pics.has(k)) { const i = new Image(); i.src = new URL(`sign/posters/${k}`, root); pics.set(k, i); } return pics.get(k); };

/* the 3D hand, drawn to its own small canvas and copied into the film */
class Speller {
  async load() {
    this.loading ??= (async () => {
      const THREE = await import('three'); const { makeHand, LETTERS, DIGITS } = await import('../js/hand.js'); this.has = new Set([...LETTERS, ...DIGITS]);
      try {
        this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); this.gl.setSize(PIC, PIC, false);
        this.scene = new THREE.Scene(); this.scene.add(new THREE.HemisphereLight('#ffffff', '#cfe3e0', 1.8)); const sun = new THREE.DirectionalLight('#fff4e6', 2); sun.position.set(3, 5, 6); this.scene.add(sun);
        this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50); this.cam.position.set(0, 0.1, 7.4); this.hand = makeHand(this.scene, [0, -0.05, 0], { scale: 1.02, sleeve: '#f3dcd2' });
        this.gl.render(this.scene, this.cam);
      } catch { this.gl = null; }
      this.ok = true;
    })(); return this.loading;
  }
  pose(seg, k, snap) { const c = seg.unit.letters[k]; this.hand.pose(seg.unit.hand || (this.has.has(c) ? c : 'rest'), snap); }
  /** dt 0: work out the exact picture for this moment, for dragging. */
  draw(seg, k, local, dt) {
    if (!this.gl) return null;
    if (!dt) { this.pose(seg, Math.max(0, k - 1), true); this.pose(seg, k); for (let n = Math.min(70, Math.round(local * 60)); n > 0; n -= 1) this.hand.tick(1 / 60); } else { if (this.seg !== seg || this.k !== k) this.pose(seg, k); this.hand.tick(dt); }
    this.seg = seg; this.k = k; const again = k > 0 && seg.unit.letters[k] === seg.unit.letters[k - 1];
    this.hand.position.x = again ? 0.34 * ease(Math.min(1, local / 0.25)) : 0;                   // a double letter slides to the side
    this.gl.render(this.scene, this.cam); return this.gl.domElement;
  }
}

export class Film {
  constructor(canvas, { clips, signs, on }) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.clips = clips; this.signs = signs; this.on = on;
    this.segs = []; this.t = 0; this.total = 0; this.speed = 1; this.playing = false; this.saving = false; this.turn = 0; this.spell = new Speller();
    const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:.01;pointer-events:none';
    this.pool = [0, 1, 2].map(() => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1; v.style.cssText = 'width:2px;height:2px'; v.addEventListener('seeked', () => { if (!this.playing) this.draw(0); }); box.append(v); return v; });
    canvas.parentElement.append(box); this.fit(); new ResizeObserver(() => { if (!this.saving) { this.fit(); this.draw(0); } }).observe(canvas.parentElement);
  }

  fit() {                                                              // captions keep a readable size on a small screen
    const k = WIDE / Math.max(240, this.cv.parentElement.clientWidth || 560); const c = this.ctx; const f = getComputedStyle(document.body).fontFamily;
    this.small = Math.max(26, Math.round(14.4 * k)); this.large = Math.max(58, Math.round(25 * k)); this.font = (px, w) => `${w} ${px}px ${f}`;
    c.font = this.font(this.small, 400); this.lines = c.measureText(CREDIT.join(' ')).width > WIDE - 60 ? CREDIT : [CREDIT.join(' ')];
    const band = Math.round(this.large * 1.3 + this.small * 1.35 * this.lines.length + 34); const H = 2 * Math.round((PIC + band) / 2);
    if (this.cv.width !== WIDE || this.cv.height !== H) { this.cv.width = WIDE; this.cv.height = H; this.cv.style.aspectRatio = `${WIDE} / ${H}`; }
  }

  /** Lay the units out in time. Nothing is fetched until it is needed, two signs ahead. */
  load(units) {
    this.stopAll(); this.turn += 1; let t = 0; const n = units.length;
    this.segs = units.map((unit, i) => {
      const g = { unit, i, ready: false };
      if (unit.kind === 'sign') { const sign = this.signs[unit.key]; g.file = sign.file; const c = this.clips[sign.file.split('/').pop()]; g.from = i ? c.in / 1000 : 0; g.to = i < n - 1 ? c.out / 1000 : Math.max(c.out, sign.ms - 40) / 1000; g.dur = g.to - g.from; picture(g.file); } else { g.at = []; let a = LEAD; for (const ch of unit.letters) { g.at.push(a); a += unit.hand ? MOVING * 1.3 : ch === 'J' || ch === 'Z' ? MOVING : LETTER; } g.dur = a + LEAD; }
      g.start = t; g.end = t + g.dur; t = g.end - (i < n - 1 ? FADE : 0); return g;
    });
    this.total = this.segs.length ? this.segs.at(-1).end : 0; this.t = 0; this.wait = true;
    for (const v of this.pool) v.seg = null;
    units.slice(0, 40).forEach((u) => { if (u.kind === 'sign') fetchClip(this.signs[u.key].file).catch(() => {}); else this.spell.load(); });
    this.on.time(0, 0); this.draw(0);
  }

  at(t = this.t) { let k = 0; this.segs.forEach((g, i) => { if (t >= g.start + (i ? FADE / 2 : 0)) k = i; }); return k; }
  live(t = this.t) { return this.segs.filter((g) => t >= g.start && t < g.end); }
  video(g) { const v = this.pool[g.i % 3]; return v.seg === g ? v : null; }
  isReady(g) { if (g.unit.kind === 'spell') return !!this.spell.ok; const v = this.video(g); return g.broken || (!!v && v.ok && v.readyState >= 2); }
  /** Put a sign's clip into its player and wait on its first picture. */
  async prepare(g, at = g.from) {
    if (g.unit.kind === 'spell') { await this.spell.load(); return; }
    const v = this.pool[g.i % 3]; if (v.seg === g) return v.job;
    v.seg = g; v.ok = false; v.pause();
    v.job = (async () => {
      try {
        const url = await fetchClip(g.file); if (v.seg !== g) return;
        if (v.src !== url) { v.src = url; v.load(); } if (v.readyState < 2) await until(v, 'loadeddata', 8000); if (v.seg !== g) return;
        v.currentTime = at; if (v.seeking) await until(v, 'seeked'); if (v.seg === g) v.ok = true;
      } catch { g.broken = true; }
    })(); return v.job;
  }

  play() {
    if (!this.segs.length || this.playing) return; if (this.t >= this.total - 0.05) this.t = 0;
    this.playing = true; this.on.state('playing'); this.last = performance.now(); this.held = 0;
    for (const v of this.pool) if (!v.src) { const p = v.play(); p?.catch(() => {}); v.pause(); }          // a phone allows later play() calls once one came from a press
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame((n) => this.frame(n));
  }
  stopAll() { this.playing = false; cancelAnimationFrame(this.raf); for (const v of this.pool) v.pause(); }
  pause() { if (!this.playing) return; this.stopAll(); this.on.state('paused'); }

  frame(now) {
    if (!this.playing) return; this.raf = requestAnimationFrame((n) => this.frame(n));
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; const live = this.live();
    for (const g of this.segs.slice(live[0]?.i ?? 0, (live.at(-1)?.i ?? 0) + 2)) this.prepare(g);
    if (!live.every((g) => this.isReady(g))) { this.held += dt; if (this.held > 0.15 && !this.wait) this.wait = true; if (this.held > 0.15) this.on.state('loading'); this.draw(0, true); return; }
    if (this.held) { this.held = 0; this.on.state('playing'); } this.wait = false;
    for (const g of live) {
      const v = this.video(g); if (!v || g.broken) continue; const want = Math.min(g.to, g.from + this.t - g.start);
      if (v.playbackRate !== this.speed) v.playbackRate = this.speed;
      if (g.manual) { if (!v.seeking) v.currentTime = want; continue; }
      if (v.paused && want < g.to - 0.05) { if (Math.abs(v.currentTime - want) > 0.08) v.currentTime = want; v.play().catch((e) => { if (e.name === 'NotAllowedError') g.manual = true; }); } else if (Math.abs(v.currentTime - want) > 0.18 * Math.max(1, this.speed) && !v.seeking && !v.ended) v.currentTime = want;
    }
    for (const v of this.pool) if (v.seg && !live.includes(v.seg) && !v.paused) v.pause();
    this.t = Math.min(this.total, this.t + dt * this.speed); this.draw(dt * this.speed); this.on.time(this.t, this.at());
    if (this.t >= this.total) { this.stopAll(); this.on.state('ended'); }
  }

  /** Jump to a moment. Shows the small picture at once, the exact frame as soon as the clip has it. */
  async show(t) {
    this.t = Math.max(0, Math.min(this.total - 0.02, t)); this.last = performance.now(); const turn = this.turn; const mine = (this.seek = (this.seek || 0) + 1); this.on.time(this.t, this.at());
    const live = this.live(); for (const g of live) { const v = this.video(g); if (v?.ok) v.currentTime = g.from + this.t - g.start; } this.draw(0, true); if (this.playing) return;
    await Promise.all(live.map((g) => this.prepare(g, Math.min(g.to, g.from + this.t - g.start)))); if (turn !== this.turn || mine !== this.seek) return;
    await Promise.all(live.map(async (g) => { const v = this.video(g); if (!v || g.broken) return; const want = Math.min(g.to, g.from + this.t - g.start); if (Math.abs(v.currentTime - want) > 0.02) v.currentTime = want; if (v.seeking) await until(v, 'seeked', 2000); }));
    if (turn === this.turn && mine === this.seek) { this.wait = false; this.draw(0); }
  }
  jump(i) { const g = this.segs[i]; return g ? this.show(g.start + (i ? FADE : 0.02)) : null; }

  /* ---------- drawing ---------- */
  draw(dt, rough = false) {
    const c = this.ctx; const H = this.cv.height; const look = getComputedStyle(document.documentElement); const ink = look.getPropertyValue('--ink').trim(); const paper = look.getPropertyValue('--panel').trim(); const soft = look.getPropertyValue('--ink-2').trim();
    c.globalAlpha = 1; c.fillStyle = TEAL; c.fillRect(0, 0, WIDE, PIC);
    this.live().forEach((g, k) => { c.globalAlpha = k ? ease(Math.min(1, (this.t - g.start) / FADE)) : 1; if (g.unit.kind === 'sign') this.sign(g, rough); else this.letters(g, dt); });
    c.globalAlpha = 1; c.fillStyle = paper; c.fillRect(0, PIC, WIDE, H - PIC); const g = this.segs[this.at()]; if (!g) return;
    c.textBaseline = 'alphabetic'; c.textAlign = 'left'; const y = PIC + 14 + this.large; c.fillStyle = ink;
    if (g.unit.kind === 'sign') { let px = this.large; c.font = this.font(px, 700); while (c.measureText(g.unit.label).width > WIDE - 60 && px > 30) c.font = this.font(px -= 4, 700); c.fillText(g.unit.label, 30, y); } else {
      const now = this.letter(g); let px = this.large; const gap = () => px * 0.16; const w = () => g.unit.letters.reduce((a, l) => a + c.measureText(l).width + gap(), 0); c.font = this.font(px, 700); while (w() > WIDE - 60 && px > 24) c.font = this.font(px -= 3, 700);
      let x = 30; g.unit.letters.forEach((l, k) => { const lw = c.measureText(l).width; if (k === now) { c.fillStyle = ink; c.fillRect(x, y + px * 0.14, lw, px * 0.1); } c.fillStyle = k <= now ? ink : soft; c.fillText(l, x, y); x += lw + gap(); });
    }
    c.font = this.font(this.small, 400); c.fillStyle = soft; this.lines.forEach((l, k) => c.fillText(l, 30, y + 18 + this.small * (1.1 + 1.25 * k)));
  }
  sign(g, rough) {
    const c = this.ctx; const v = this.video(g); const good = v && v.ok && v.readyState >= 2 && !(rough && v.seeking);
    if (good) { const sh = v.videoHeight; const sw = sh * 4 / 3; c.drawImage(v, (v.videoWidth - sw) / 2, 0, sw, sh, 0, 0, WIDE, PIC); } else { const p = picture(g.file); if (p.complete && p.naturalWidth) c.drawImage(p, 0, 0, WIDE, PIC); else p.onload = () => { if (!this.playing) this.draw(0); }; }
  }
  letter(g) { const u = this.t - g.start; let k = 0; g.at.forEach((a, i) => { if (u >= a) k = i; }); return k; }
  letters(g, dt) {
    const c = this.ctx; const k = this.letter(g); const a = c.globalAlpha; c.fillStyle = TEAL; c.fillRect(0, 0, WIDE, PIC); const hand = this.spell.ok ? this.spell.draw(g, k, Math.max(0, this.t - g.start - g.at[k]), dt) : null;
    if (hand) c.drawImage(hand, -20, 0, PIC, PIC); c.globalAlpha = a; c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (g.unit.hand) { c.beginPath(); c.arc(820, PIC / 2 - 62, 56, 0, 7); c.fill(); c.beginPath(); c.moveTo(710, PIC / 2 + 150); c.bezierCurveTo(710, PIC / 2 + 12, 930, PIC / 2 + 12, 930, PIC / 2 + 150); c.closePath(); c.fill(); return; }   // the person meant, standing to the side
    c.font = this.font(hand ? 270 : 420, 700); c.fillText(g.unit.letters[k], hand ? 790 : WIDE / 2, PIC / 2);
  }

  /* ---------- saving: the same canvas, recorded while it plays from the start ---------- */
  static kind() { return typeof MediaRecorder === 'undefined' ? null : ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) || null; }
  async save(percent) {
    const type = Film.kind(); if (!type || !this.cv.captureStream) throw new Error('unsupported');
    this.stopAll(); const speed = this.speed; this.speed = 1; await this.show(0); this.saving = true; this.cut = false;
    try {
      await Promise.all(this.segs.slice(0, 2).map((g) => this.prepare(g))); this.t = 0; this.draw(0);
      const stream = this.cv.captureStream(30); const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 }); const bits = []; rec.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); };
      const done = new Promise((ok) => { rec.onstop = ok; }); rec.start(500); const t0 = performance.now(); let lost = 0; this.play();
      const hide = () => { if (document.hidden) { if (rec.state === 'recording') rec.pause(); this.away = performance.now(); } else { if (rec.state === 'paused') rec.resume(); lost += performance.now() - (this.away || performance.now()); this.last = performance.now(); } }; document.addEventListener('visibilitychange', hide);
      await new Promise((ok) => { const w = setInterval(() => { if (this.held > 0.1 && rec.state === 'recording' && !document.hidden) rec.pause(); else if (!this.held && rec.state === 'paused' && !document.hidden) rec.resume(); percent(Math.round(100 * this.t / this.total)); if (!this.playing || this.cut) { clearInterval(w); ok(); } }, 50); });
      document.removeEventListener('visibilitychange', hide); await new Promise((ok) => { setTimeout(ok, 120); }); rec.stop(); await done; stream.getTracks().forEach((t) => t.stop()); if (this.cut) return null;
      let blob = new Blob(bits, { type: type.split(';')[0] }); if (/webm/.test(type)) blob = await lengthen(blob, Math.min(performance.now() - t0 - lost, this.total * 1000 + 200)); return { blob, ext: /mp4/.test(type) ? 'mp4' : 'webm' };
    } finally { this.saving = false; this.speed = speed; this.stopAll(); this.fit(); this.draw(0); this.on.state('paused'); }
  }
  cancelSave() { this.cut = true; }
}

/* Browsers leave the length out of a webm recording, which confuses players. Write it in. */
async function lengthen(blob, ms) {
  const a = new Uint8Array(await blob.arrayBuffer()); const k = a.findIndex((_, i) => a[i] === 0x15 && a[i + 1] === 0x49 && a[i + 2] === 0xa9 && a[i + 3] === 0x66); if (k < 0) return blob;
  const n = Math.clz32(a[k + 4]) - 23; let size = a[k + 4] & (0xff >> n); for (let i = 1; i < n; i += 1) size = size * 256 + a[k + 4 + i]; const from = k + 4 + n; const body = a.slice(from, from + size);
  for (let i = 0; i < body.length - 1; i += 1) if (body[i] === 0x44 && body[i + 1] === 0x89) return blob;
  const d = new Uint8Array(11); d.set([0x44, 0x89, 0x88]); new DataView(d.buffer).setFloat64(3, ms); const len = new Uint8Array(8); new DataView(len.buffer).setUint32(4, body.length + 11); len[0] = 1;
  return new Blob([a.slice(0, k + 4), len, body, d, a.slice(from + size)], { type: blob.type });
}
