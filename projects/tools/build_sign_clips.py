"""Downloads ASL Signbank sign videos, shrinks them, and writes data/sign-clips.json.

    python3 build_sign_clips.py picks.txt

picks.txt has one sign per line: `KEY id NAME videopath word,word,...` (videopath is
relative to https://aslsignbank.com/dictionary/). Clips are CC BY-NC-SA 4.0
(ASL Signbank); changes made here: re-encoded to 360 px high, audio removed,
0.08 s trimmed from each end. Each clip is fetched once; existing files are kept.
"""
import json, re, subprocess, sys, time, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent          # projects/
OUT = HERE / "media" / "signs"
RAW = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("/tmp/signs-raw")
FFMPEG = next(Path.home().glob("youtube-watcher/.venv/lib/python*/site-packages/imageio_ffmpeg/binaries/ffmpeg*"))
BASE = "https://aslsignbank.com/dictionary/"
MEANS = {"IX-ME": "I, me (point to yourself)", "IX-YOU": "you (point to them)", "IX-HE": "he (point to him)", "IX-SHE": "she (point to her)",
         "IX-WE": "we", "IX-THEY": "they", "POSS-ME": "my", "POSS-YOU": "your", "THANK-YOU": "thank you"}


def duration(path):
    err = subprocess.run([str(FFMPEG), "-hide_banner", "-i", str(path)], capture_output=True, text=True).stderr
    h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err).groups()
    return int(h) * 3600 + int(m) * 60 + float(s)


def teal(path, at):
    px = subprocess.run([str(FFMPEG), "-v", "error", "-ss", f"{at:.2f}", "-i", str(path), "-frames:v", "1", "-vf", "scale=16:9",
                         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    corner = [px[i:i + 3] for i in (0, 3, 15 * 3, 16 * 3)]          # top-left and top-right pixels
    return all(g > r + 15 and b > r + 15 for r, g, b in corner), [tuple(c) for c in corner]


def main():
    OUT.mkdir(parents=True, exist_ok=True); RAW.mkdir(parents=True, exist_ok=True)
    signs, words, report = {}, {}, []
    for line in Path(sys.argv[1]).read_text().splitlines():
        if not line.strip():
            continue
        key, sid, name, vpath, ws = line.split()
        stem = Path(vpath).stem
        raw, out = RAW / f"{stem}.mp4", OUT / f"{stem}.mp4"
        if not raw.exists():
            req = urllib.request.Request(BASE + vpath, headers={"User-Agent": "Mozilla/5.0 (portfolio sign demo)"})
            raw.write_bytes(urllib.request.urlopen(req, timeout=30).read()); time.sleep(0.3)
        d = duration(raw)
        ok, corner = teal(raw, d / 2)
        if not out.exists():
            subprocess.run([str(FFMPEG), "-v", "error", "-y", "-ss", "0.08", "-i", str(raw), "-t", f"{max(0.3, d - 0.16):.2f}", "-an",
                            "-vf", "scale=-2:360,fps=30", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p",
                            "-movflags", "+faststart", str(out)], check=True)
        ms = round(duration(out) * 1000)
        word_list = [w for w in ws.split(",") if w]
        signs[key] = {"file": f"media/signs/{out.name}", "id": int(sid), "name": name, "ms": ms,
                      "means": MEANS.get(key, word_list[0] if word_list else key.lower())}
        for w in word_list:
            words.setdefault(w, key)
        report.append((key, name, ok, out.stat().st_size, ms))
    for n, w in enumerate("one two three four five six seven eight nine ten".split(), 1):
        if w.upper() in signs:
            words[str(n)] = w.upper()
    (HERE / "data" / "sign-clips.json").write_text(json.dumps({"source": "ASL Signbank, CC BY-NC-SA 4.0", "signs": signs, "words": words}, ensure_ascii=False, indent=0))
    bad = [r for r in report if not r[2]]
    print(f"{len(signs)} signs, {sum(r[3] for r in report) / 1e6:.1f} MB, draft-looking: {[(r[0], r[1]) for r in bad]}")


if __name__ == "__main__":
    main()
