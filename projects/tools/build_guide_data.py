"""Runs scholar-bot and saves what really came out, for its "How it's built" pages.

    cd scholar-bot && python3 …/projects/tools/build_guide_data.py scholar

Nothing here is typed in by hand except the made-up résumé.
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



def save(name, data):
    p = OUT / f"data/{name}.json"; p.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n"); print(p, p.stat().st_size)


{"scholar": scholar}[sys.argv[1]]()
