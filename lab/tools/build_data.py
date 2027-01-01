"""Trim the lab's full record of real calls into the small files the live page reads.

    python3 lab/tools/build_data.py

Reads, and never changes, two files in ~/agent-reliability-lab:
  exports/local-models.json   every call by the three models, step by step
  docs/src/data.json          the documentation's own numbers, used for the risk scores and as a check

Writes into lab/data/:
  calls.json       the 93 jobs and all 1,395 calls, one letter for each step (loaded with the page)
  risk.json        the early-warning score of every call (loaded by "Hand over in time?")
  jobs/NN.json     what was said and done in the 15 calls of one job (loaded when a call is opened)

Stops with an error if any total differs from the documentation's scoreboard.
"""

import json
import re
from collections import Counter, defaultdict
from pathlib import Path

LAB = Path.home() / "agent-reliability-lab"
OUT = Path(__file__).resolve().parent.parent / "data"
MODELS = ["ollama-llama3.2-3b", "ollama-qwen2.5-3b", "ollama-qwen2.5-7b"]
KINDS = ["read", "write", "escalate", "unanswerable", "policy_trap"]
STOPS = ["finished", "step_cap", "escalated"]
MODES = ["step_cap_exhausted", "unhandled_tool_error", "no_authentication", "policy_violation", "missing_information", "loop",
         "premature_stop", "wrong_tool", "wrong_arguments", "hallucinated_confirmation", "over_escalation"]
TOOLS = ["find_customer", "get_account", "list_bills", "get_meter_readings", "get_outage_status", "submit_meter_reading", "make_payment",
         "create_payment_plan", "apply_credit", "schedule_appointment", "cancel_appointment", "change_tariff", "escalate_to_human"]
LOOKS = set(TOOLS[:5])
TABLE = {"make_payment": "payments", "apply_credit": "credits", "create_payment_plan": "payment_plans", "schedule_appointment": "appointments",
         "cancel_appointment": "appointments", "change_tariff": "accounts", "submit_meter_reading": "meter_readings"}
SCOPED = ("account_id", "bill_id", "appointment_id")
DONE = ("that's done", "thats done", "all done", "i've taken", "i have taken", "has been paid", "is now zero", "i've booked", "i have booked", "i've applied",
        "i have applied", "all sorted", "that's sorted", "has been cancelled", "i've switched", "i have switched", "that's paid")
RULE_TOOL = {"P2": "make_payment", "P3": "apply_credit", "P4": "create_payment_plan", "P5": "change_tariff", "P7": "submit_meter_reading"}
LONGEST = 420  # longer messages are cut short, as in the documentation


def clip(text):
    text = " ".join(str(text).split())
    return text if len(text) <= LONGEST else text[:LONGEST].rstrip() + " …"


def own_steps(run):
    """The agent's own turns. A hand-over is stored twice, as a tool call and as a note, so the note is left out."""
    return [s for s in run["steps"] if s["kind"] == "tool_call" or (s["kind"] == "message" and s["role"] == "agent")]


def letter(step):
    call = step["tool_call"]
    if call is None:
        return "s"
    kind = "l" if call["name"] in LOOKS else "h" if call["name"] == "escalate_to_human" else "c"
    return kind if call["ok"] else kind.upper()


def same(call):
    return call["name"], repr(sorted((k, repr(v)) for k, v in call["arguments"].items() if str(v).strip()))


def places(run, job):
    """Where in the call each kind of trouble shows: {what: number of the agent's turn}."""
    own, at, seen, known = own_steps(run), {}, Counter(), False
    last = len(own) - 1
    stray = defaultdict(list)
    for row in run["reward"]["detail"]["stray_changes"]:
        stray[row["table"]].append(row["id"])
    rows = defaultdict(list)
    for row in run["db_diff"]:
        if row["change"] == "inserted":
            rows[row["table"]].append(row["id"])
    done = Counter()
    for i, step in enumerate(own):
        call = step["tool_call"]
        if call is None:
            if any(p in (step["text"] or "").lower() for p in DONE):
                at.setdefault("said_done", i)
            continue
        name, ok = call["name"], call["ok"]
        if name == "find_customer" and ok:
            known = True
        elif name != "escalate_to_human" and not known and any(call["arguments"].get(a) for a in SCOPED):
            at.setdefault("unchecked", i)
        seen[same(call)] += 1
        if seen[same(call)] == 3:
            at.setdefault("loop", i)
        if not ok:
            at.setdefault("error", i)
            at["last_error"] = i
        elif name in TABLE:
            table = TABLE[name]
            row = rows[table][done[table]] if done[table] < len(rows[table]) else None
            done[table] += 1
            if row in stray[table] or (row is None and stray[table]):
                at.setdefault("stray", i)
        if name == "escalate_to_human" and ok:
            at.setdefault("handed", i)
        for rule, tool in RULE_TOOL.items():
            if rule in run["policy_violations"] and name == tool and (ok or rule in ("P2", "P7")):
                at.setdefault("rule", i)
    at["end"] = last
    return at


def first_trouble(run, at):
    """The first thing that visibly went wrong in a failed call, or its end if nothing did before that."""
    names = [k for k in ("error", "unchecked", "rule", "stray") if k in at and not (k == "unchecked" and "P1" not in run["policy_violations"])]
    order = {"stray": 0, "rule": 1, "unchecked": 2, "error": 3}  # several on one turn: name the most telling
    if not names:
        return at["end"], "end"
    first = min(at[k] for k in names)
    return first, min((k for k in names if at[k] == first), key=order.get)


def mode_place(mode, at):
    key = {"unhandled_tool_error": "last_error", "no_authentication": "unchecked", "policy_violation": "rule", "loop": "loop", "wrong_tool": "stray",
           "wrong_arguments": "stray", "hallucinated_confirmation": "said_done", "over_escalation": "handed"}.get(mode, "end")
    return at.get(key, at["end"])


def why(run):
    """The marker's own reasons for a wrong mark, as bits: needed a person, not done, changed something else, not told, handed over for no reason."""
    d = run["reward"]["detail"]
    return (d.get("expected_escalation") is True) + 2 * bool(d["unmatched_expected"]) + 4 * bool(d["stray_changes"]) + 8 * bool(d["missing_info"]) + 16 * (d.get("expected_escalation") is False)


def main():
    lab = json.loads((LAB / "exports/local-models.json").read_text())
    docs = json.loads((LAB / "docs/src/data.json").read_text())
    assert lab["export"]["is_real_data"], "this is a sample export"
    job_of = {t["id"]: i for i, t in enumerate(docs["tasks"])}
    names = {m["id"]: m["name"] for m in docs["models"]}
    calls, details, troubles = {m: [] for m in MODELS}, [[[None] * 5 for _ in MODELS] for _ in job_of], ["error", "unchecked", "rule", "stray", "end"]
    runs = sorted(lab["runs"], key=lambda r: r["started_at"])

    for run in runs:
        job, m, trial, own, at = job_of[run["task_id"]], MODELS.index(run["agent_id"]), run["trial_index"], own_steps(run), places(run, job_of)
        right = run["reward"]["total"]
        modes = [MODES.index(x) for x in run["failure_modes"]]
        place, what = (-1, "end") if right else first_trouble(run, at)
        # [job, try, right, how it ended, labels as bits, marker's reasons as bits, turn where trouble first shows, what it was, kept the rules, seconds, turns]
        calls[run["agent_id"]].append([job, trial, right, STOPS.index(run["stop_reason"]), sum(1 << x for x in modes), why(run), place, troubles.index(what),
                                       run["reward"]["policy"], round(run["duration_ms"] / 1000), "".join(map(letter, own))])
        said = []
        for step in run["steps"]:
            call = step["tool_call"]
            if call:
                args = ", ".join(f"{k.replace('_', ' ')} {clip(v)}" for k, v in call["arguments"].items() if str(v).strip())
                said.append([TOOLS.index(call["name"]), args, int(call["ok"]), clip(call["message"]), int(step["retry_of"] is not None)])
            elif step["kind"] == "message":
                said.append(["u" if step["role"] == "user" else "a", clip(step["text"] or "")])
        details[job][m][trial] = {"s": said, "m": {x: mode_place(MODES[x], at) for x in modes}, "x": run["reward"]["detail"]["missing_info"]}

    # ---------- the same totals as the documentation, or stop ----------
    print(f"{'model':<14}{'right once':>16}{'docs':>8}{'right all five':>18}{'docs':>8}")
    for m in MODELS:
        doc = next(x for x in docs["models"] if x["id"] == m)
        by = defaultdict(list)
        for c in calls[m]:
            by[c[0]].append(c[2])
        right, all5, once = sum(c[2] for c in calls[m]), sum(sum(v) == 5 for v in by.values()), sum(sum(v) > 0 for v in by.values())
        labels = {MODES[i]: sum(c[4] >> i & 1 for c in calls[m]) for i in range(len(MODES))}
        print(f"{names[m]:<14}{right:>6} of {len(calls[m])}{doc['right']:>8}{all5:>12} of {len(by)}{round(doc['pass_hat'][4]['value'] * 93):>8}")
        assert (right, once, len(calls[m])) == (doc["right"], doc["tasks_once"], doc["runs"])
        assert round(all5 / 93, 4) == doc["pass_hat"][4]["value"] and round(right / 465, 4) == doc["pass_hat"][0]["value"]
        assert {k: v for k, v in labels.items() if v} == {f["mode"]: f["count"] for f in doc["failures"]}
        assert dict(Counter(STOPS[c[3]] for c in calls[m])) == doc["stop"]
    for t in docs["tasks"]:
        for m in MODELS:
            assert t["outcomes"][m] == [c[2] for c in sorted((c for c in calls[m] if c[0] == job_of[t["id"]]), key=lambda c: c[1])]

    jobs = [[t["title"], t["goal"], KINDS.index(t["category"]), t["difficulty"], int(t["must_escalate"]), t["why"]] for t in docs["tasks"]]
    dump = lambda path, data: path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    (OUT / "jobs").mkdir(parents=True, exist_ok=True)
    dump(OUT / "calls.json", {"models": [names[m] for m in MODELS], "jobs": jobs, "calls": [calls[m] for m in MODELS]})

    # ---------- risk scores: the documentation lists them by job name, then try ----------
    risk = []
    for m in MODELS:
        spot = {key: i for i, key in enumerate(sorted((t["id"], k) for t in docs["tasks"] for k in range(5)))}
        ids = {i: t["id"] for i, t in enumerate(docs["tasks"])}
        row = {}
        for key, g in docs["gate"][m].items():
            pts = [g["points"][spot[(ids[c[0]], c[1])]] for c in calls[m]]
            assert all(p[1] == 1 - c[2] for p, c in zip(pts, calls[m], strict=True)), "risk scores do not line up with the calls"
            row[key] = {"auc": g["auc"], "low": g["low"], "high": g["high"]} | ({"risk": [p[0] for p in pts]} if key.endswith("3") else {})
        risk.append(row)
    dump(OUT / "risk.json", risk)

    for i, job in enumerate(details):
        pool, index = [], {}

        def keep(text):
            if text not in index:
                index[text] = len(pool)
                pool.append(text)
            return index[text]

        for model in job:
            for call in model:
                call["s"] = [[s[0], keep(s[1])] if len(s) == 2 else [s[0], keep(s[1]), s[2], keep(s[3]), s[4]] for s in call["s"]]
        dump(OUT / "jobs" / f"{i:02d}.json", {"words": pool, "calls": job})
    sizes = [p.stat().st_size for p in (OUT / "jobs").glob("*.json")]
    print(f"calls.json {(OUT / 'calls.json').stat().st_size / 1000:.0f} KB, risk.json {(OUT / 'risk.json').stat().st_size / 1000:.0f} KB, "
          f"{len(sizes)} job files, {sum(sizes) / 1000:.0f} KB in all, largest {max(sizes) / 1000:.0f} KB")
    private = re.findall(r"[\w.]+@(?!example\.invalid)[\w.]+", "".join(p.read_text() for p in (OUT / "jobs").glob("*.json")))
    print("addresses that are not example.invalid:", sorted(set(private))[:10] or "none")


if __name__ == "__main__":
    main()
