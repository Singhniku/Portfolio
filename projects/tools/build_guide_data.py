"""Runs both projects and saves what really came out, for the "How it's built" pages.

    cd scholar-bot && python3 …/projects/tools/build_guide_data.py scholar
    cd Real-time-Speech-to-Sign-Language-Translator && PYTHONPATH=src python3 …/build_guide_data.py sign

Nothing here is typed in by hand except the made-up résumé and the made-up sentence.
"""
import asyncio, io, json, sys, tempfile
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent
sys.path.insert(0, ".")

CV = """Robin Sample
Lantern City, Exampleland
robin@example.com | 555 010 0199

SUMMARY
Backend engineer who likes small, tidy services.

WORK EXPERIENCE
Paper Kite Labs    March 2022 - Present
Software Engineer
- Built order services in Python and SQL that serve 40 shops
- Packed every service in Docker, so a release takes minutes
- Wrote tests that run on each change with GitHub Actions
Blue Teapot    June 2019 - February 2022
Junior Developer
- Kept the menu API running and moved it to PostgreSQL
- Mentoring for two interns

EDUCATION
Lantern City University  GPA 3.6
BSc Computer Science, 2015 - 2019

SKILLS
Languages: Python, SQL, JavaScript
Frameworks: Flask, FastAPI
Tools: Git, Docker, AWS
"""


def scholar():
    import collections, subprocess
    import pdfplumber
    from src.ai_client import AIClient
    from src.auto_apply import ApplicationStatus
    from src.fallback_extractor import extract_resume
    from src.form_answers import Field, decide
    from src.resume_generator import ResumeGenerator
    from src.user_details import UserDetails

    rd = extract_resume(CV)
    # what the form filler does with each question, for someone who has set nothing yet
    questions = [("text", "First name"), ("text", "Email address"), ("text", "Mobile phone"), ("text", "City"), ("text", "Current company"),
                 ("text", "Years of experience with Python"), ("radio", "Will you now or in the future require visa sponsorship?"), ("textarea", "Why do you want this job?")]
    form = []
    for kind, label in questions:
        d = decide(Field(kind, label, ["Yes", "No"] if kind == "radio" else []), rd, UserDetails(), {"location": "Remote"})
        form.append([label, d.value if d.action == "fill" else "", d.action])
    with tempfile.TemporaryDirectory() as d:
        pdf = ResumeGenerator().generate_pdf(rd, f"{d}/cv.pdf")
        with pdfplumber.open(pdf) as doc:
            page = doc.pages[0]
            img = page.to_image(resolution=130).original.convert("RGB")
            facts = {"pages": len(doc.pages), "pictures": len(page.images), "tables": len(page.find_tables()), "text": page.extract_text()}
    img.crop((0, 0, img.width, int(img.height * 0.56))).save(OUT / "img/guide-cv.webp", quality=88)
    # tests as pytest itself counts them, grouped by the part they check
    listed = subprocess.run([sys.executable, "-m", "pytest", "--collect-only", "-q"], capture_output=True, text=True).stdout.split("\n")
    per = collections.Counter(l.split("::")[0].split("/")[-1].removeprefix("test_").removesuffix(".py") for l in listed if "::" in l)
    groups = [("Parser", ["resume_parser"]), ("Profile", ["skills_extractor"]), ("AI client", ["ai_client"]), ("Optimizer", ["ats_optimizer", "resume_generator"]),
              ("Forms", ["auto_apply", "form_answers"]), ("App", ["app", "search_and_privacy", "cli", "network_block", "demo_entry"])]
    tests = [[name, sum(per[k] for k in keys)] for name, keys in groups]
    assert sum(n for _, n in tests) == sum(per.values()), per
    states = [v for k, v in vars(ApplicationStatus).items() if k.isupper()]
    save("scholar-guide", {"cv": CV, "read": rd, "form": form, "pdf": facts, "tests": tests, "states": states, "models": AIClient._GEMINI_FALLBACK_ORDER})


def sign():
    import math
    from s2s.builder import build_pipeline
    from s2s.contracts.messages import AudioFrame, new_id
    from s2s.core.config import Settings
    from s2s.core.telemetry import METRICS
    from s2s.data import sign_dictionary
    from s2s.eval.datasets import load_translation
    from s2s.eval.harness import _text_to_gloss, compare_to_baseline, evaluate_translation, load_baseline
    from s2s.gateway.protocol import render_to_wire

    settings = Settings.load()
    said = "um hello my name is Nikita"

    async def trace():
        pipe = build_pipeline(settings); await pipe.warmup(); seen = []
        for stage in pipe.stages:
            def tap(stage=stage, inner=stage.process):
                async def process(msg, ctx):
                    async for out in inner(msg, ctx): seen.append([stage.name, out]); yield out
                return process
            stage.process = tap()
        n = 320; tone = [0.3 * math.sin(2 * math.pi * 180 * i / 16000) for i in range(n)]
        sid = "demo"; pipe.scratch(sid)["asr_script"] = [said]; env = dict(session_id=sid, trace_id="t")
        frames = [tone] * 60 + [[0.0] * n] * 20; done = []
        for f in frames: done += await pipe.push(AudioFrame(samples=f, segment_id=new_id(), **env))
        return seen, done, len(frames)

    seen, done, count = asyncio.run(trace())
    keep = {"vad": ("start_ms", "end_ms", "sample_rate"), "asr": ("text", "confidence", "language"), "nlu": ("tokens", "removed_disfluencies", "spans"),
            "translation": ("glosses", "gloss_confidence"), "production": ("total_duration_ms", "degraded", "degrade_reason", "modality"), "rendering": ("caption", "modality", "degraded")}
    steps = []
    for name, out in seen:
        d = json.loads(out.model_dump_json()); row = {k: d[k] for k in keep[name]}
        if "samples" in d: row["samples"] = len(d["samples"])
        if name in ("production", "rendering"): row["units"] = [[u["gloss"], u["kind"], u["clip_id"], u["duration_ms"]] for u in d["units"]]
        steps.append([name, type(out).__name__, row])
    wire = json.loads(render_to_wire(done[0])); wire["segment_id"] = wire["session_id"] = "…"

    # time: the same sentence many times, rules only
    async def timed():
        METRICS.reset(); pipe = build_pipeline(settings); await pipe.warmup()
        for i in range(400):
            sid = f"s{i}"; pipe.scratch(sid)["asr_script"] = [said]
            await pipe.push(AudioFrame(session_id=sid, samples=[0.3] * 320, is_final=True))
        return METRICS.snapshot()["latency_ms"]
    took = asyncio.run(timed())
    speed = {k.split("=")[-1].rstrip("}"): v["p50"] for k, v in took.items() if "stage" in k}
    speed["all"] = took["pipeline_latency_ms"]["p50"]

    def scores(strip):
        s = Settings.load(); s.nlu.strip_disfluencies = strip
        rows = [[e.slice, e.text, " ".join(e.gloss), " ".join(asyncio.run(_text_to_gloss(e.text, s)))] for e in load_translation(None)]
        report = evaluate_translation(s)
        return {"rows": rows, "report": report, "blocked": [[r.slice, r.metric, r.baseline, r.current] for r in compare_to_baseline(report, load_baseline())]}

    import os, subprocess
    def printed(*cmd): return subprocess.run([sys.executable, *cmd], capture_output=True, text=True, env={**os.environ, "PYTHONPATH": "src"}).stdout.rstrip().split("\n")
    typed = {"demo": printed("scripts/run_pipeline_demo.py"), "test": printed("-m", "pytest", "-q", "-p", "no:cacheprovider"), "eval": printed("scripts/run_eval.py")}

    save("sign-guide", {"typed": typed, "said": said, "frames": count, "steps": steps, "wire": wire, "speed": speed, "clips": len(sign_dictionary.vocabulary()),
                        "budget": settings.latency_budget_ms, "vad": {"gate": settings.vad.energy_threshold, "least": settings.vad.min_speech_ms, "hold": settings.vad.hangover_ms},
                        "whole": scores(True), "broken": scores(False)})


def save(name, data):
    p = OUT / f"data/{name}.json"; p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n"); print(p, p.stat().st_size)


{"scholar": scholar, "sign": sign}[sys.argv[1]]()
