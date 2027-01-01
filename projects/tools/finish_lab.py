"""Write the measured numbers into the pages that quote them, from data/lab.json.

Run it after build_lab_data.py. Prose never carries a hand-typed result.
"""
import json
import re
from pathlib import Path

SITE = Path(__file__).resolve().parents[2]
d = json.loads((SITE / "projects/data/lab.json").read_text())
every = sum(c["r"] == "11111" for c in d["city"])
once = sum("1" in c["r"] for c in d["city"])
cap = next(m["n"] for m in d["modes"] if m["m"] == "step_cap_exhausted")
jobs = len(d["city"])
often = f"{d['right'] / d['runs']:.0%}"
all5 = "none" if every == 0 else str(every)

guide = (
    f"{d['model']}, a small free model running on my laptop, got {often} of its {d['runs']} attempts right. "
    f"It managed {once} of the {jobs} jobs at least once, and {all5} of them on all five tries. "
    f"It was allowed {d['step_cap']} moves per attempt, and {cap} of its {d['failed']} failures ran out of them, "
    "so a bigger model, or more room, could do much better."
)
if not d["complete"]:
    guide += " (The test is still running.)"

path = SITE / "lab/guide.html"
text, n = re.subn(r"<!--real-->.*?<!--/real-->", lambda _: f"<!--real-->{guide}<!--/real-->", path.read_text(), flags=re.S)
assert n == 1
path.write_text(text)
print(guide)
