/* Listening. First the browser's own speech recognition; if it is missing, stops with an error or hears
   nothing, Whisper on the visitor's own device. While the browser listens, the same sound is kept in memory
   (never sent by this page), so a failure doesn't mean saying it all again.

     const ear = new Ear({ state(name, info), level(0..1), text(words, { lang, by, final }) })
   States: asking, listening, loading { mb, of }, thinking, idle, refused, silent, nomic, failed */

const SR = self.SpeechRecognition || self.webkitSpeechRecognition;
export const MODEL_MB = 83;                                            // model files and the runtime, as downloaded
const phone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); const safari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
const LOUD = 0.02;

export class Ear {
  constructor(on) { this.on = on; this.local = !SR; this.run = 0; this.worker = null; this.busy = false; }

  stop() { if (this.end) this.end(); else this.cancel(); }
  cancel() { this.run += 1; this.close(); this.worker?.terminate(); this.worker = null; this.busy = false; this.on.state('idle'); }
  close() { try { this.rec?.abort(); } catch { /* already stopped */ } this.rec = null; clearInterval(this.meter); this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.ctx?.close().catch(() => {}); this.ctx = null; this.end = null; }

  async mic() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no microphone here'), { name: 'NotFoundError' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    this.ctx = new (self.AudioContext || self.webkitAudioContext)(); this.ctx.resume().catch(() => {});        /* not waited for: some browsers never answer */
    const ears = this.ctx.createAnalyser(); ears.fftSize = 1024; this.ctx.createMediaStreamSource(this.stream).connect(ears);
    const buf = new Float32Array(ears.fftSize); this.peak = 0; this.spoke = 0; this.quiet = performance.now();
    this.meter = setInterval(() => {
      ears.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const loud = Math.sqrt(s / buf.length);
      this.peak = Math.max(this.peak, loud); if (loud > LOUD) { this.spoke ||= performance.now(); this.quiet = performance.now(); } this.on.level(Math.min(1, loud * 7));
    }, 60);
    const bits = []; const tape = new MediaRecorder(this.stream); tape.ondataavailable = (e) => { if (e.data.size) bits.push(e.data); }; tape.start(250);
    this.tape = () => new Promise((done) => { tape.onstop = () => done(new Blob(bits, { type: tape.mimeType })); if (tape.state === 'inactive') done(new Blob(bits, { type: tape.mimeType })); else tape.stop(); });
  }

  async start(lang) {
    const my = this.run += 1; this.busy = true; const code = lang.slice(0, 2); this.on.state('asking');
    const together = !phone && !safari;                                   // phones give the microphone to one listener at a time
    try { if (this.local || together) await this.mic(); } catch (e) { this.close(); this.busy = false; if (my === this.run) this.on.state(/NotAllowed|Security/.test(e.name) ? 'refused' : 'nomic'); return; }
    if (my !== this.run) { this.close(); return; }
    if (this.local) { this.on.state('listening', { by: 'device' }); return this.record(my, code); }
    this.on.state('listening', { by: 'browser' });
    const why = await this.browser(my, lang);
    if (my !== this.run) return;
    if (why === 'heard') { this.close(); this.busy = false; this.on.state('idle'); return; }
    if (why === 'refused') { this.close(); this.busy = false; this.on.state('refused'); return; }
    this.local = true; this.why = why;                                     // it let us down once: listen on the device from now on
    if (!this.stream) { try { await this.mic(); } catch (e) { this.close(); this.busy = false; this.on.state(/NotAllowed|Security/.test(e.name) ? 'refused' : 'nomic'); return; } this.on.state('listening', { by: 'device', again: true }); }
    return this.record(my, code);
  }

  /** 'heard', 'refused', or the reason it failed. */
  browser(my, lang) {
    return new Promise((done) => {
      let heard = ''; let bad = null; let rec; const began = performance.now();
      try { rec = new SR(); } catch { done('missing'); return; }
      this.rec = rec; rec.lang = lang; rec.interimResults = true; rec.continuous = false;
      const late = setTimeout(() => { if (!rec.begun) { bad = 'never started'; rec.onend = null; done(bad); } }, 5000);
      rec.onstart = () => { rec.begun = true; };
      rec.onsoundstart = () => { if (!this.stream) this.on.level(0.5); }; rec.onsoundend = () => { if (!this.stream) this.on.level(0); };
      rec.onresult = (e) => { if (my !== this.run) return; heard = [...e.results].map((r) => r[0].transcript).join(' ').trim(); this.on.text(heard, { lang: lang.slice(0, 2), by: 'browser', final: false }); };
      rec.onerror = (e) => { bad = e.error; };
      rec.onend = () => {
        clearTimeout(late); this.rec = null;
        if (heard) { this.on.text(heard, { lang: lang.slice(0, 2), by: 'browser', final: true }); done('heard'); } else if (bad === 'not-allowed' && !this.stream) done('refused'); else done(bad || (performance.now() - began < 400 ? 'stopped' : 'nothing heard'));
      };
      this.end = () => { this.ended = true; rec.stop(); };
      try { rec.start(); } catch { clearTimeout(late); done('could not start'); }
    });
  }

  /** Keep recording until a pause after speech, the Stop button, or 20 seconds; then let Whisper write it down. */
  async record(my, code) {
    this.warm();
    if (!this.ended) await new Promise((done) => { const t0 = performance.now(); this.end = done; const w = setInterval(() => { const now = performance.now(); if (my !== this.run || (this.spoke && now - this.quiet > 1500) || now - t0 > 20000 || (!this.spoke && now - t0 > 9000)) { clearInterval(w); done(); } }, 100); });
    this.ended = false; if (my !== this.run) return;
    const loud = this.peak; const blob = await this.tape(); this.close();
    if (loud < LOUD) { this.busy = false; this.on.state('silent'); return; }
    let sound; try { sound = await pcm(blob); } catch { this.busy = false; this.on.state('failed', { why: 'the recording could not be read' }); return; }
    if (my !== this.run) return;
    this.on.state(this.ready ? 'thinking' : 'loading', { mb: this.mb || 0 });
    try {
      const text = clean(await this.ask(sound, code, my)); if (my !== this.run) return; this.busy = false;
      if (!text) { this.on.state('silent'); return; }
      this.on.text(text, { lang: 'en', from: code, by: 'device', final: true }); this.on.state('idle');
    } catch (e) { if (my !== this.run) return; this.busy = false; this.ready = false; this.worker?.terminate(); this.worker = null; this.on.state('failed', { why: e.message }); }
  }

  warm() {
    if (this.worker) return;
    this.worker = new Worker(new URL('whisper.worker.js', import.meta.url), { type: 'module' }); this.asks = new Map(); this.ready = false; this.mb = 0;
    this.worker.onmessage = ({ data }) => {
      if (data.kind === 'progress') { this.mb = data.bytes / 1e6; if (!this.ready && !this.stream) this.on.state('loading', { mb: this.mb }); }
      if (data.kind === 'ready') { this.ready = true; if (!this.stream && this.busy) this.on.state('thinking'); }
      if (data.kind === 'text') this.asks.get(data.id)?.[0](data.text);
      if (data.kind === 'error') { this.broke = data.message; for (const [, no] of this.asks.values()) no(new Error(data.message)); }
    };
    this.worker.onerror = (e) => { const m = e.message || 'the speech model did not load'; this.broke = m; for (const [, no] of this.asks.values()) no(new Error(m)); };
    this.broke = null; this.worker.postMessage({});
  }
  ask(sound, lang, id) { return new Promise((yes, no) => { if (this.broke) { no(new Error(this.broke)); return; } this.asks.set(id, [yes, no]); this.worker.postMessage({ id, lang, sound }); }); }
}

/* Whisper writes these when there is only noise */
const clean = (t) => (/^[\s.(\[♪*]*(music|silence|blank_audio|applause|thanks for watching!?|you)?[\s.)\]♪*]*$/i.test(t) ? '' : t.replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim());
async function pcm(blob) {
  const raw = await blob.arrayBuffer(); const c = new (self.AudioContext || self.webkitAudioContext)(); const a = await c.decodeAudioData(raw); c.close();
  const off = new OfflineAudioContext(1, Math.ceil(a.duration * 16000), 16000); const s = off.createBufferSource(); s.buffer = a; s.connect(off.destination); s.start(); return (await off.startRendering()).getChannelData(0);
}
