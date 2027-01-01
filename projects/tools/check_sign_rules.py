"""Runs the same sentences through the Python project and js/sign-rules.js.

    cd ~/Real-time-Speech-to-Sign-Language-Translator
    PYTHONPATH=src python3 ~/portfolio-site/projects/tools/check_sign_rules.py
"""
import asyncio, json, random, subprocess, sys
from pathlib import Path

from s2s.builder import build_text_pipeline
from s2s.contracts.messages import ASRHypothesis, new_id
from s2s.core.config import Settings
from s2s.data import gloss_lexicon as lex


async def run_text(texts, **opt):
    settings = Settings.load()
    settings.translation.confidence_floor = opt.get("floor", settings.translation.confidence_floor)
    settings.nlu.strip_disfluencies = opt.get("strip", True)
    settings.latency_budget_ms = opt.get("left", settings.latency_budget_ms)
    pipe = build_text_pipeline(settings)
    await pipe.warmup()
    out = []
    for text in texts:
        hyp = ASRHypothesis(session_id="check", segment_id=new_id(), is_final=True,
                            latency_budget_ms=settings.latency_budget_ms, text=text)
        got = await pipe.push(hyp)
        out.append([got[0].caption, [[u.kind.value, u.duration_ms, u.transition_ms] for u in got[0].units]] if got else ["", []])
    return out

HERE = Path(__file__).resolve().parent
fixture = [json.loads(l)["text"] for l in open("src/s2s/eval/fixtures/translation.jsonl") if l.startswith("{")]
rng = random.Random(7)
pool = sorted(set(lex.LEXICON) | lex.DROP_WORDS | lex.TIME_WORDS | lex.NEGATORS | lex.WH_WORDS) + \
    "um uh Nikita Sarah FBI NASA U.S. books learning wanted watches 3 1,000 coffee don't re-run I I the the buses DJ Al".split()
made = [" ".join(rng.choice(pool) for _ in range(rng.randint(1, 9))) for _ in range(1500)]
texts = fixture + made

OPTIONS = [{}, {"floor": 0.92}, {"floor": 0.4}, {"strip": False}, {"left": 40}]
levels = [[rng.choice([0, 0, 0.004, 0.02, 0.05]) for _ in range(4) for _ in range(rng.randint(1, 30))] + [rng.choice([0, 0.03])] * rng.randint(1, 40) for _ in range(300)]
levels = [[v for v in seq] for seq in levels]
ears = [dict(gate=g, hold=h) for g in (0.012, 0.03) for h in (100, 300, 640)]

js = subprocess.run(["node", "--input-type=module", "-e", f"""
import {{ translate, caption, listen }} from '{(HERE.parent / 'js/sign-rules.js').as_uri()}';
let s=''; for await (const c of process.stdin) s+=c; s=JSON.parse(s);
const kind={{clip:'clip',letter:'fingerspell',caption:'caption'}};
console.log(JSON.stringify({{text:s.options.map((o)=>s.texts.map((t)=>{{const r=translate(t,o);return [caption(r), r.units.map((u)=>[kind[u.kind],u.ms,u.gap])];}})), ear:s.ears.map((o)=>s.levels.map((l)=>listen(l,o).filter((x)=>x.kept).map((x)=>[x.start,x.end])))}}));
"""], input=json.dumps({"texts": texts, "options": OPTIONS, "levels": levels, "ears": ears}), capture_output=True, text=True)
if js.returncode: sys.exit(js.stderr)
theirs = json.loads(js.stdout)


async def run_ear(seqs, gate, hold):
    from s2s.contracts.messages import AudioFrame
    from s2s.core.stage import StageContext
    from s2s.core.telemetry import Budget, Trace
    from s2s.stages.vad import EnergyVAD
    settings = Settings.load(); settings.vad.energy_threshold = gate; settings.vad.hangover_ms = hold; out = []
    for seq in seqs:
        ear = EnergyVAD(); ctx = StageContext(settings=settings, budget=Budget(2000), trace=Trace("t"), session={}); got = []
        for k, v in enumerate(seq):
            async for s in ear.process(AudioFrame(session_id="c", samples=[v] * 4, is_final=k == len(seq) - 1), ctx): got.append([s.start_ms, s.end_ms])
        out.append(got)
    return out

fail = 0
for opt, mine in zip(OPTIONS, theirs["text"]):
    ours = asyncio.run(run_text(texts, **opt))
    bad = [(t, a, b) for t, a, b in zip(texts, ours, mine) if a != b]
    print(f"{len(texts)} sentences with {opt or 'its own settings'}: {len(bad)} differ"); fail += len(bad)
    for row in bad[:4]: print(row)
for opt, mine in zip(ears, theirs["ear"]):
    ours = asyncio.run(run_ear(levels, **opt)); bad = [(a, b) for a, b in zip(ours, mine) if a != b]
    print(f"{len(levels)} made-up sounds with {opt}: {len(bad)} differ"); fail += len(bad)
    for row in bad[:2]: print(row)
sys.exit(bool(fail))
