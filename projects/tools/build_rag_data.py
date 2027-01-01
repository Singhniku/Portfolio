"""Builds ../data/rag.json for the dspy-rag page from the dspy-rag repository.

Nothing here is typed in by hand: chunks and vectors come from its index and
embedding model, answers and grades from its published result files.

    cd ~/dspy-rag && .venv/bin/python ~/portfolio-site/projects/tools/build_rag_data.py
"""
import csv, json, sys
from collections import defaultdict
from pathlib import Path

import numpy as np

ROOT = Path.cwd()
sys.path.insert(0, str(ROOT))
OUT = Path(__file__).resolve().parent.parent / "data" / "rag.json"

from sentence_transformers import SentenceTransformer          # noqa: E402
from src import config                                          # noqa: E402
from src.ingest import chunk_text, load_documents               # noqa: E402
from src.rag import GenerateAnswer                              # noqa: E402

DOCS = {"01_leave_policy.md": "Leave", "02_expense_policy.md": "Expenses",
        "03_security_policy.md": "Security", "04_engineering_handbook.md": "Engineering"}
rows = lambda p: list(csv.DictReader(open(ROOT / "eval/results" / p, encoding="utf-8")))
num = lambda s: None if s in ("", None) else round(float(s), 4)

# ---- the index, and where each chunk sits -----------------------------------
chunks = [(DOCS[name], c) for name, text in load_documents()
          for c in chunk_text(text, config.CHUNK_SIZE, config.CHUNK_OVERLAP)]
gold = json.loads((ROOT / "eval/qa_gold.json").read_text())
model = SentenceTransformer(config.EMBED_MODEL)
cv = model.encode([c for _, c in chunks], normalize_embeddings=True)
qv = model.encode([q["question"] for q in gold], normalize_embeddings=True)

# 384 dimensions squashed to 3 with PCA fitted on the chunks and questions together.
allv = np.vstack([cv, qv]); mean = cv.mean(0)
_, s, vt = np.linalg.svd(cv - mean, full_matrices=False)
proj = lambda v: (v - mean) @ vt[:3].T
scale = np.abs(proj(cv)).max()
kept = float((s[:3] ** 2).sum() / (s ** 2).sum())
xyz = lambda v: [round(float(x), 3) for x in proj(v) / scale]

# ---- what each setup answered ------------------------------------------------
reviewed = {(r["id"], r["answer"]): (num(r["judge_7b"]), num(r["reviewed"]))
            for r in rows("experiment/correctness_review.csv")}
runs = {c: [rows(f"experiment/{c}_seed{s}.csv") for s in config.SEEDS] for c in ("baseline", "bootstrap", "mipro")}
def answers(qid):
    out = {}
    for c, seeds in runs.items():
        seen = []
        for seed, rs in enumerate(seeds, 1):
            r = next(r for r in rs if r["id"] == qid)
            j, h = reviewed.get((qid, r["answer"]), (None, None))
            seen.append({"seed": seed, "a": r["answer"], "judge": j, "review": h})
        out[c] = seen
    return out

questions = []
for i, q in enumerate(gold):
    sims = cv @ qv[i]; top = np.argsort(-sims)[: config.TOP_K]
    questions.append({"id": q["id"], "type": q["type"], "split": q["split"], "q": q["question"],
                      "gold": q["ground_truth"], "p": xyz(qv[i]),
                      "top": [[int(t), round(float(sims[t]), 3)] for t in top],
                      **({"answers": answers(q["id"])} if q["split"] == "test" else {})})

# The page's nearest four must be the project's own nearest four.
first = {r["id"]: r["contexts"] for r in runs["baseline"][0]}
bad = [q["id"] for q in questions if q["id"] in first and any(chunks[t][1] not in first[q["id"]] for t, _ in q["top"])]
assert not bad, f"retrieval differs from the recorded run for {bad}"

# ---- the grader, graded ------------------------------------------------------
review = [{"q": r["id"], "t": "m" if r["type"] == "multi_hop" else "s", "a": r["answer"],
           "judge": num(r["judge_7b"]), "review": num(r["reviewed"])} for r in rows("experiment/correctness_review.csv")]

# ---- behaviour tests ---------------------------------------------------------
suite = json.loads((ROOT / "eval/checklist.json").read_text())
results = defaultdict(dict)
for r in rows("checklist/test_results.csv"):
    results[r["test"]][r["program"]] = r["passed"] == "True"
said = {r["id"]: r["answer"] for r in rows("checklist/answers_baseline.csv")}
order = ["baseline"] + [f"bootstrap_seed{i}" for i in range(1, 6)] + [f"mipro_seed{i}" for i in range(1, 6)]
bits = lambda t: "".join("1" if results[t][p] else "0" for p in order)
negation = [{"id": d["id"], "ask": d["original"], "flip": d["negated"], "want": d["negated_expect"],
             "said": said[d["id"] + "/original"], "saidFlip": said[d["id"] + "/negated"], "pass": bits(d["id"])}
            for d in suite["directional"]]
nearmiss = [{"id": a["id"], "ask": a["question"], "why": a["resembles"], "said": said[a["id"]], "pass": bits(a["id"])}
            for a in suite["abstention"] if a["kind"] == "near_miss"]
paraphrase = [bits(f"{g['id']}/{v['kind']}") for g in suite["invariance"] for v in g["variants"]]

deltas = [{"setup": r["config"], "metric": r["metric"], "d": num(r["delta"]), "lo": num(r["ci_low"]), "hi": num(r["ci_high"])}
          for r in rows("experiment/paired_deltas.csv") if r["metric"] in ("correctness_reviewed", "gold_similarity")]
seeds = [{"setup": r["config"], "seed": int(r["seed"]), "right": num(r["correctness_reviewed"]),
          "like": num(r["gold_similarity"]), "words": num(r["answer_words"]),
          "multi": num(r["correctness_reviewed_multi_hop"])} for r in rows("experiment/per_run_summary.csv")]

prompts = [{"setup": "baseline", "seed": 0, "examples": 0, "note": " ".join(GenerateAnswer.instructions.split())}]
for c in ("bootstrap", "mipro"):
    for sd in config.SEEDS:
        p = json.loads((ROOT / f"models/experiment/{c}_seed{sd}.json").read_text())["generate.predict"]
        prompts.append({"setup": c, "seed": sd, "examples": len(p["demos"]), "note": " ".join(p["signature"]["instructions"].split())})

doc = {"source": "github.com/Singhniku/dspy-rag", "dims": int(cv.shape[1]), "variance_in_3d": round(kept, 3),
       "chunks": [{"doc": d, "text": t, "p": xyz(cv[i])} for i, (d, t) in enumerate(chunks)],
       "questions": questions, "review": review, "programs": order, "negation": negation,
       "nearmiss": nearmiss, "paraphrase": paraphrase, "deltas": deltas, "seeds": seeds, "prompts": prompts}
OUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
agree = sum(r["judge"] == r["review"] for r in review) / len(review)
print(f"{len(chunks)} chunks, {len(gold)} questions, {len(review)} graded answers, judge agrees {agree:.1%}, "
      f"{kept:.0%} of the spread survives in 3D, {OUT.stat().st_size/1024:.0f} KB")
