"""Runs scholar-bot's own code on a made-up résumé and saves what came out, for the scholar-bot pages.

    cd <a copy of scholar-bot> && python3 -B …/projects/scholar/record.py

Saves reads.json (what the résumé reader finds, whole and with each line hidden), form.json (what the
form rules do with each question under each setting) and tailor.json (what the app puts back, and which
words it lists as new). The résumé, the jobs and the AI replies are made up; every answer is the code's.
"""
import ast, datetime, json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, ".")
from src.fallback_extractor import extract_resume
from src.form_answers import Field, decide
from src.user_details import UserDetails

CV = json.loads((HERE.parent / "data/scholar-guide.json").read_text())["cv"].rstrip("\n").split("\n")
TODAY = datetime.date.today().isoformat()


def save(name, data):
    (HERE / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(name, (HERE / name).stat().st_size, "bytes")


def facts(lines):
    r = extract_resume("\n".join(lines))
    return {
        "name": r["name"], "place": r["location"], "email": r["email"], "phone": r["phone"],
        "years": r["experience_years"],
        "jobs": [[e["title"], e["company"], e["duration"], len(e["achievements"])] for e in r["experience"]],
        "school": [[e["institution"], e["degree"], e["gpa"]] for e in r["education"]],
        "skills": sorted({s.lower() for s in r["technical_skills"] + r["frameworks"] + r["tools"] + r["soft_skills"]}),
    }


full = facts(CV)
hidden = {}
for i, line in enumerate(CV):
    if line.strip():
        now = facts(CV[:i] + CV[i + 1:])
        hidden[i] = {k: v for k, v in now.items() if v != full[k]}
save("reads.json", {"on": TODAY, "lines": CV, "full": full, "hidden": hidden})

# ---- the form -------------------------------------------------------------------------------
cv = extract_resume("\n".join(CV))
JOB = {"location": "Remote"}
YN = ["Yes", "No"]
ASK = [
    ("text", "First name", [], False), ("text", "Email address", [], False), ("text", "Mobile phone", [], False),
    ("text", "City", [], False), ("text", "Current company", [], False),
    ("text", "Years of experience with Python", [], False), ("text", "Years of experience with Kafka", [], False),
    ("radio", "Will you require visa sponsorship?", YN, True), ("textarea", "Why do you want this job?", [], True),
    ("text", "Expected salary", [], True), ("checkbox", "I agree to the terms", [], True),
]
rows = []
for kind, label, options, required in ASK:
    got = {}
    for setting in ("not set", "yes", "no"):
        d = decide(Field(kind, label, options=options, required=required), cv, UserDetails(needs_sponsorship=setting), JOB)
        got[setting] = [d.action, d.value, d.reason]
    rows.append({"kind": kind, "label": label, "got": got})
save("form.json", {"on": TODAY, "rows": rows})

# ---- tailoring: the app's own function that merges the AI's reply with the original ---------------
tree = ast.parse(Path("app.py").read_text())
space = {}
exec(compile(ast.Module([n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "_merge_optimized_with_original"], []), "app.py", "exec"), space)
merge = space["_merge_optimized_with_original"]
reply = {
    "name": cv["name"], "email": cv["email"], "phone": cv["phone"], "location": cv["location"],
    "summary": "Backend engineer with Python services in production, packed in Docker.",
    "technical_skills": ["Python", "SQL", "PostgreSQL"], "tools": ["Docker", "AWS", "Git"], "frameworks": ["FastAPI", "Flask"],
    "education": cv["education"],
    "experience": [
        {"title": "Software Engineer", "company": "Paper Kite Labs", "duration": "March 2022 - Present",
         "achievements": ["Built backend services in Python and SQL that serve 40 shops", "Containerized every service with Docker, so a release takes minutes", "Wrote automated tests that run on each change with GitHub Actions"]},
        {"title": "Junior Developer", "company": "Blue Teapot", "duration": "June 2019 - February 2022",
         "achievements": ["Kept the menu API running and migrated it to PostgreSQL", "Mentored two interns"]}],
}
def after(change):
    r = json.loads(json.dumps(reply)); change(r); m = merge(r, cv)
    return {"school": [[e["institution"], e["degree"]] for e in m["education"]], "bullets": [e["achievements"] for e in m["experience"]],
            "skills": m["technical_skills"], "added": m["added_keywords"], "email": m["email"]}
save("tailor.json", {
    "on": TODAY, "before": [e["achievements"] for e in cv["experience"]], "skillsBefore": cv["technical_skills"],
    "good": after(lambda r: None),
    "forgot": after(lambda r: r.update(education=[], email="")),
    "invented": after(lambda r: r["technical_skills"].append("Kafka")),
})
