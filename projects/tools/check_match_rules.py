"""Compares js/match-rules.js with scholar-bot's own Python on many skill sets.

    cd scholar-bot && python3 ~/portfolio-site/projects/tools/check_match_rules.py
"""
import ast, json, random, re, subprocess, sys
from pathlib import Path

sys.path.insert(0, ".")
from src.fallback_extractor import _TECH, extract_job, score_match

HERE = Path(__file__).resolve().parent
rng = random.Random(11)
skills = sorted(_TECH); filler = "We are a team that likes to go fast and rest well, r&d included. c++ c# ci/cd restful random going".split()
texts = [" ".join(rng.sample(skills, rng.randint(0, 8)) + rng.sample(filler, 5)) + rng.choice([".", ",", ""]) for _ in range(1200)]
cases = [(rng.sample(skills, rng.randint(0, 9)), t) for t in texts]
counts = []
for _ in range(1500):
    m, n, k = rng.randint(0, 8), rng.randint(0, 5), rng.randint(0, 6)
    counts.append(dict(must=m, mustHit=rng.randint(0, m), nice=n, niceHit=rng.randint(0, n), keys=k, keysHit=rng.randint(0, k), years=rng.randint(0, 9), asked=rng.randint(0, 8)))
js = subprocess.run(["node", "--input-type=module", "-e", f"""
import {{ score, JOBS, CHECK, recipe }} from '{(HERE.parent / 'js/match-rules.js').as_uri()}';
let s=''; for await (const x of process.stdin) s+=x; const mine=['python','sql','docker']; const {{cases,c}}=JSON.parse(s);
console.log(JSON.stringify({{r:cases.map(([a,t])=>{{const x=score(a,t);return [x.score,x.matched,x.missing];}}), jobs:JOBS.map((j)=>[j.text,score(mine,j.text)]), check:CHECK, recipe:c.map(recipe)}}));
"""], input=json.dumps({"cases": cases, "c": counts}), capture_output=True, text=True)
if js.returncode: sys.exit(js.stderr)
out = json.loads(js.stdout)
def ours(a, t):
    m = score_match({"technical_skills": a}, extract_job(t)); return [m["score"], m["matched_required"], m["missing_required"]]
bad = [(c, ours(*c), r) for c, r in zip(cases, out["r"]) if ours(*c) != r]
for text, got in out["jobs"]:
    if ours(["python", "sql", "docker"], text) != [got["score"], got["matched"], got["missing"]]: bad.append(text)
    print(f"{got['score']:5}  {text}")
from src.skills_extractor import SkillsExtractor
ai = SkillsExtractor(client=None)
def full(c):
    have = [f"m{i}" for i in range(c["mustHit"])] + [f"n{i}" for i in range(c["niceHit"])] + [f"k{i}" for i in range(c["keysHit"])]
    return ai.calculate_match_score({"all_keywords": have, "experience_years": c["years"]}, {"required_skills": [f"m{i}" for i in range(c["must"])], "preferred_skills": [f"n{i}" for i in range(c["nice"])], "ats_keywords": [f"k{i}" for i in range(c["keys"])], "required_experience_years": c["asked"]})["score"]
off = [(c, full(c), r["total"]) for c, r in zip(counts, out["recipe"]) if abs(full(c) - r["total"]) > 0.051]
print(f"{len(counts)} AI-mode scores, {len(off)} differ"); bad += off
rules = ast.literal_eval(re.search(r"_ATS_KEYWORD_RULES\s*(?::[^=]+)?=\s*(\[.*?\n\])", Path("app.py").read_text(), re.S).group(1))
if [(k, p) for k, _, p in rules] != [(k, p) for k, _, p in out["check"]]: bad.append("résumé check points differ")
print(f"{len(cases)} cases, {len(bad)} differ"); print(bad[:3] if bad else ""); sys.exit(bool(bad))
