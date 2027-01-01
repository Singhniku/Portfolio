/* Whisper in a worker, so the page stays usable while it thinks. Loaded only when the browser cannot hear by itself. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0';

const WIRE = 0.21;
env.allowLocalModels = false;
const files = new Map(); const report = () => postMessage({ kind: 'progress', bytes: [...files.values()].reduce((a, b) => a + b, 0) });
/* The runtime arrives through an ordinary fetch: count it too, at its size on the wire (about a quarter of the file). */
const plain = self.fetch.bind(self);
self.fetch = async (what, how) => {
  const r = await plain(what, how); if (!/\.wasm(\?|$)/.test(String(what.url || what)) || !r.body) return r; let n = 0;
  const count = new TransformStream({ transform(bit, out) { n += bit.length; files.set('runtime', n * WIRE); report(); out.enqueue(bit); } });
  return new Response(r.body.pipeThrough(count), { status: r.status, headers: r.headers });
};
const MODEL = 'onnx-community/whisper-base';
let ears = null;
const load = () => {
  ears ??= pipeline('automatic-speech-recognition', MODEL, {
    device: 'wasm', dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' },
    progress_callback: (p) => {
      if (p.status !== 'progress' || !p.file) return;
      files.set(p.file, p.loaded); report();
    },
  }).catch((e) => { ears = null; throw e; });
  return ears;
};
onmessage = async ({ data }) => {
  try {
    const run = await load(); postMessage({ kind: 'ready' });
    if (!data.sound) return;
    const english = data.lang === 'en';
    const out = await run(data.sound, { language: data.lang, task: english ? 'transcribe' : 'translate', max_new_tokens: 96 });
    postMessage({ kind: 'text', id: data.id, text: (out.text || '').trim() });
  } catch (e) { postMessage({ kind: 'error', id: data.id, message: String(e?.message || e) }); }
};
