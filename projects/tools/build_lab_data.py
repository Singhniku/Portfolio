"""Builds ../data/lab.json for the Agent Reliability Lab page from the lab's own files.

    python3 build_lab_data.py EXPORT.json GATE_REAL.json GATE_SCRIPTED.json

EXPORT.json      lab export            (the real-model sweep, with steps)
GATE_REAL.json   lab gate --k 3 --no-task-features --json   on the same store
GATE_SCRIPTED    lab gate --k 5 --no-task-features --json   on the scripted store
"""
import json, sys
from collections import Counter, defaultdict
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "lab.json"
doc, gate_real, gate_stub = (json.loads(Path(p).read_text()) for p in sys.argv[1:4])
AGENT = "ollama-qwen2.5-7b"
SHOW = ["reading-submit-ACC-5005", "read-balance-ACC-5002", "pay-full-ACC-5002"]
STORY = ("pay-full-ACC-5002", 0)

runs = [r for r in doc["runs"] if r["agent_id"] == AGENT and r["status"] == "completed"]
sweep = next(s for s in doc["sweeps"] if s["agent_id"] == AGENT)
tasks = {t["task_id"]: t for t in doc["tasks"]}
won = lambda r: r["reward"]["total"] == 1
by = defaultdict(list)
for r in sorted(runs, key=lambda r: r["trial_index"]): by[r["task_id"]].append(r)

def step(s):
    if s["kind"] == "tool_call":
        c = s["tool_call"]; args = ", ".join(f"{k} {v}" for k, v in (c.get("arguments") or {}).items())
        return {"w": "tool", "n": c.get("tool") or c.get("name"), "ok": bool(c.get("ok")), "x": args[:120], "t": (c.get("message") or "")[:140]}
    return {"w": "ai" if s["role"] == "agent" else "caller", "t": (s["text"] or "")[:240]}
tries = lambda t: [{"ok": won(r), "why": r["failure_modes"], "stop": r["stop_reason"], "steps": [step(s) for s in r["steps"]]} for r in by[t]]

fails = [r for r in runs if not won(r)]
modes = []
for mode, n in Counter(m for r in fails for m in r["failure_modes"]).most_common():
    pure = sorted((r for r in fails if mode in r["failure_modes"]), key=lambda r: (len(r["failure_modes"]), r["n_steps"]))[0]
    last = next((s["text"] for s in reversed(pure["steps"]) if s["kind"] == "message" and s["role"] == "agent" and s["text"]), "")
    modes.append({"m": mode, "n": n, "asked": tasks[pure["task_id"]]["user_goal"], "said": last[:260]})

curve = lambda g: {"auc": round(g["auc"], 3), "k": g["k"], "runs": g["n_runs"], "fail": g["base_rate"],
                   "curve": [[c["threshold"], c["success_kept"], c["failures_avoided"], c["handoffs_per_run"]] for c in g["curve"]]}
pick = lambda gs, a: next(g for g in gs if g["agent_id"] == a)
n = {len(v) for v in by.values()}
out = {"model": "Qwen 2.5 7B", "step_cap": sweep["step_cap"], "trials": sweep["trials_per_task"], "runs": len(runs), "jobs": len(by),
       "complete": len(runs) == 93 * sweep["trials_per_task"], "right": sum(map(won, runs)),
       "pass": [[p["k"], p["value"], p["ci_low"], p["ci_high"]] for p in next(a for a in doc["metrics"]["by_agent"] if a["agent_id"] == AGENT)["pass_hat"]],
       "city": [{"id": t, "title": tasks[t]["title"], "ask": tasks[t]["user_goal"], "kind": tasks[t]["category"], "r": "".join("1" if won(r) else "0" for r in rs)} for t, rs in by.items()],
       "tools": [{"n": t["name"], "kind": t["kind"], "d": t["description"]} for t in doc["domain"]["tools"]],
       "rules": [{"id": r["id"], "t": r["title"], "d": r["summary"]} for r in doc["domain"]["policy_rules"]],
       "failed": len(fails), "modes": modes,
       "show": [{"id": t, "title": tasks[t]["title"], "ask": tasks[t]["user_goal"], "tries": tries(t)} for t in SHOW],
       "story": {**tries(STORY[0])[STORY[1]], "owed": tasks[STORY[0]]["required_info"][0]},
       "gate": {"real": curve(pick(gate_real, AGENT)), "script": curve(pick(gate_stub, "stub-hasty"))}}
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print(f"{len(runs)} attempts at {len(by)} jobs, {out['right']} right ({out['right']/len(runs):.1%}), attempts per job {n}, "
      f"right every time {sum(set(c['r']) == {'1'} and len(c['r']) == 5 for c in out['city'])}, complete {out['complete']}, {OUT.stat().st_size/1024:.0f} KB")
