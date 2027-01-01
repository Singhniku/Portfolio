"""Makes what the player needs from the sign clips, without changing the clips:
   posters/NAME.webp   one small picture per clip, taken where the sign is being made
   clips.json          per clip: where the signing starts and stops inside the clip, in ms, and when the poster was taken

       /opt/anaconda3/bin/python3 projects/sign/build_media.py
   The pictures are frames of ASL Signbank videos (CC BY-NC-SA 4.0), so the same licence holds for them."""
import json, subprocess
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SIGNS = HERE.parent / "media" / "signs"
W, H, FPS = 160, 90, 30
out = {}
for f in sorted(SIGNS.glob("*.mp4")):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-vf", f"fps={FPS},scale={W}:{H},format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
    n = len(a)
    first = np.abs(a - a[:2].mean(0)); last = np.abs(a - a[-2:].mean(0))
    d0 = (first > 22).mean((1, 2)); d1 = (last > 22).mean((1, 2))          # share of the picture that differs from the resting pose
    lvl0, lvl1 = np.percentile(d0, 75), np.percentile(d1, 75)
    start = int(np.argmax(d0 > 0.55 * lvl0)); stop = n - 1 - int(np.argmax(d1[::-1] > 0.55 * lvl1))
    start = max(0, start - 3); stop = min(n - 1, stop + 3)
    if stop - start < 24: start, stop = 0, n - 1
    move = np.abs(np.diff(a, axis=0)).mean((1, 2)); still = np.convolve(move, np.ones(5) / 5, "same")
    lo, hi = start + int((stop - start) * .3), start + int((stop - start) * .75)
    best = lo + int(np.argmin(still[lo:max(hi, lo + 1)]))                    # the calmest moment in the middle of the sign
    moved = (np.abs(a[start:stop + 1] - np.median(a, 0)) > 28).any(0).any(0); xs = np.where(moved)[0]
    ms = lambda k: round(k * 1000 / FPS)
    out[f.name] = {"in": ms(start), "out": ms(stop + 1), "pic": ms(best), "x": [round(float(xs.min()) / W, 3), round(float(xs.max() + 1) / W, 3)]}
    png = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{best / FPS:.3f}", "-i", str(f), "-frames:v", "1", "-vf", "crop=480:360,scale=240:180", "-f", "image2pipe", "-c:v", "png", "-"], capture_output=True, check=True).stdout
    import io
    Image.open(io.BytesIO(png)).convert("RGB").save(HERE / "posters" / (f.stem + ".webp"), quality=72, method=6)
(HERE / "clips.json").write_text(json.dumps(out, separators=(",", ":")))
L = [v["out"] - v["in"] for v in out.values()]
print(len(out), "clips; signing lasts", min(L), "to", max(L), "ms, mean", round(sum(L) / len(L)))
print("widest:", sorted(((v["x"], k) for k, v in out.items()), key=lambda t: t[0][0] - t[0][1])[:12])
