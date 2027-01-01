"""Real English words one letter away from a word the page can sign, so that "wood" is never "corrected" to "good".
   /opt/anaconda3/bin/python3 projects/sign/near.py   writes near.txt"""
import json, re
from pathlib import Path
H = Path(__file__).resolve().parent
src = (H / "plan.js").read_text(); same = re.search(r'const SAME = obj\("(.*?)"\)', src).group(1)
vocab = {w for w in json.load(open(H.parent / "data/sign-clips.json"))["words"]} | {p.split(": ")[0] for p in same.split(", ")} | set("where what when name hello thanks tomorrow yesterday language always sometimes because without there their about should would could".split())
vocab = {w for w in vocab if len(w) > 3 and w.isalpha()}
AZ = "abcdefghijklmnopqrstuvwxyz"; ring = set()
for w in vocab:
    for i in range(len(w) + 1):
        for c in AZ: ring.add(w[:i] + c + w[i:])
        if i < len(w):
            ring.add(w[:i] + w[i + 1:])
            for c in AZ: ring.add(w[:i] + c + w[i + 1:])
        if i < len(w) - 1: ring.add(w[:i] + w[i + 1] + w[i] + w[i + 2:])
words = {x.strip().lower() for f in ("words", "propernames") for x in open("/usr/share/dict/" + f)}
forms = set(words)
for w in words:
    for s in ("s", "es", "ed", "d", "ing", "er"): forms.add(w + s)
keep = sorted(w for w in ring & forms if len(w) > 3 and w not in vocab)
(H / "near.txt").write_text(" ".join(keep)); print(len(vocab), "words,", len(keep), "near,", (H / "near.txt").stat().st_size, "bytes")
