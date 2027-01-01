/* scholar-bot's ApprovalBoard (src/approvals.py), in the browser: the same states and the same refusals. */
export const LABEL = { pending: 'Pending', navigating: 'Opening', filling: 'Filling', waiting_approval: 'Waiting for your approval', submitting: 'Submitting', done: 'Submitted', failed: 'Failed', skipped: 'Skipped', needs_you: 'Needs you' };
const FINISHED = new Set(['done', 'failed', 'skipped', 'needs_you']);

export class ApprovalBoard {
  constructor(keys, changed) { this.entries = new Map(keys.map((k) => [k, { key: k, status: 'pending', error: '' }])); this.pending = new Map(); this.cancelled = false; this.changed = changed; }
  update(key, status, error = '') { Object.assign(this.entries.get(key), { status, error }); this.changed(); }
  /** Resolves true for approve, false for skip, null for no answer. Only true may submit. */
  wait(key) { if (this.cancelled) return Promise.resolve(null); this.update(key, 'waiting_approval'); return new Promise((done) => { this.pending.set(key, done); }); }
  settle(key, value) { const done = this.pending.get(key); this.pending.delete(key); done?.(value); }
  /** Returns false when that application is not waiting, so a late press changes nothing. */
  decide(key, approve) { if (!this.pending.has(key)) return false; this.update(key, approve ? 'submitting' : 'skipped'); this.settle(key, approve); return true; }
  timeout(key) { this.settle(key, null); }
  cancel() { this.cancelled = true; for (const key of [...this.pending.keys()]) this.settle(key, null); }
  finish() { for (const e of this.entries.values()) if (!FINISHED.has(e.status)) Object.assign(e, { status: 'skipped', error: 'Not processed' }); this.changed(); }
}
