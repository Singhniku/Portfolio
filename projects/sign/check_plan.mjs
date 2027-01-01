/* node projects/sign/check_plan.mjs [-v]   compares the page's plan with tests.json; other languages are checked from their English. */
import { readFileSync } from 'node:fs';
import { makePlanner } from './plan.js';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const plan = makePlanner(JSON.parse(read('../data/sign-clips.json')), read('near.txt')); let ok = 0; const T = JSON.parse(read('tests.json')).tests;
for (const t of T) { const got = plan(t.en ?? t.say).units.map((u) => u.label).join(' '); const good = t.want.split('|').includes(got); ok += good; if (!good) console.log(`WRONG  ${t.en ?? t.say}\n   want ${t.want}\n   got  ${got}`); }
console.log(`${ok} of ${T.length} right`);
if (process.argv[2]) for (const s of process.argv.slice(2)) { const p = plan(s); console.log(`${s}\n   ${p.units.map((u) => u.label).join(' ')}   ${p.fixes.map((f) => f.join('>')).join(' ')}`); }
