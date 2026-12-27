"""Counts what Roomkit took to build, from Empryo's logs on this machine.

Reads the session files of the Roomkit checkout and Empryo's usage log, writes
data/numbers.json. Only counts and dates leave this script, never a prompt.

    ROOMKIT=../roomkit python3 scripts/count.py
"""

import datetime as dt
import glob
import json
import os
import re
import sqlite3

ROOMKIT = os.path.abspath(os.path.expanduser(os.environ.get("ROOMKIT", "../roomkit")))
USAGE = os.path.expanduser("~/.empryo/usage/usage-2026-*.jsonl")
HISTORY = os.path.expanduser("~/.empryo/history.db")
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "numbers.json")

# October 13 was a question about another app, asked from the same folder.
OTHER = {"4c380501", "500d9567"}
UNTIL = dt.datetime(2026, 12, 27, 7, 0)

# List prices in dollars per million tokens: input, cache read, cache write, output.
PRICES = {
    "Claude Opus 5.5": (4, 0.2, 8, 20),
    "Claude Fable 5.1": (10, 0.25, 20, 50),
    "Claude Fable 5.2": (8, 0.2, 16, 40),
    "Claude Opus 5.6": (4, 0.2, 8, 20),
}

PHASES = [
    ("Oct 10", "First version, prompt to reviewed", (10, 10, 0, 0), (10, 10, 16, 30)),
    ("Oct 10", "Online, first demo, first slides", (10, 10, 16, 30), (10, 11, 0, 0)),
    ("Oct 12", "Category guides, decision models, benchmark", (10, 12, 0, 0), (10, 13, 0, 0)),
    ("Oct 14", "IKEA catalog, 12 rooms, dragging", (10, 14, 0, 0), (10, 15, 0, 0)),
    ("Oct 16", "First ad, fixes for the live site", (10, 16, 0, 0), (10, 17, 0, 0)),
    ("Oct 18", "Whole homes, 28 countries, accounts, sharing", (10, 18, 0, 0), (10, 19, 0, 0)),
    ("Oct 19 to 20", "New database, CI, one outage", (10, 19, 0, 0), (10, 21, 0, 0)),
    ("Oct 24", "Build guides in 3D", (10, 24, 0, 0), (10, 25, 0, 0)),
    ("Nov 14", "Talking to the room, one more outage", (11, 14, 0, 0), (11, 15, 0, 0)),
    ("Dec 26", "Everything rebuilt, 3D, the film", (12, 26, 0, 0), (12, 26, 20, 28, 30)),
    ("Dec 26 to 27", "Review rounds, open source", (12, 26, 20, 28, 30), (12, 27, 7, 0)),
]


def stamp(parts):
    return dt.datetime(2026, *parts).timestamp() * 1000


def gist(text):
    return re.sub(r"\W+", "", re.sub(r"^/goal ", "", text.strip()).lower())[:48]


def model_of(ts):
    if ts < stamp((10, 17)):
        return "Claude Opus 5.5"
    if ts < stamp((10, 24)):
        return "Claude Fable 5.1"
    if ts < stamp((10, 24, 19, 30)):
        return "Claude Opus 5.5"
    if ts < stamp((11, 1)):
        return "Claude Fable 5.1"
    if ts < stamp((12, 1)):
        return "Claude Fable 5.2"
    return "Claude Opus 5.6"


turns, typed = [], []
for path in sorted(glob.glob(f"{ROOMKIT}/.empryo/sessions/*/session.jsonl")):
    sid = path.split("/")[-2][:8]
    if sid in OTHER:
        continue
    asked = {}
    for line in open(path):
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        kind = entry.get("k")
        if kind == "user":
            text = entry["ui"].get("content") or ""
            asked[entry["turnId"]] = entry["ts"]
            automatic = entry["turnId"].startswith("goal_") or text.startswith("Work is still listed")
            if not automatic:
                typed.append((entry["ts"], gist(text)))
        elif kind == "inbox" and entry.get("op") == "put" and entry["entry"].get("role") == "steer":
            typed.append((entry["ts"], gist(entry["entry"].get("prompt") or "")))
        elif kind == "assistant" and (entry["ui"].get("usage") or {}).get("input"):
            ui, use = entry["ui"], entry["ui"]["usage"]
            ts = asked.get(entry["turnId"], ui["timestamp"])
            name = model_of(ts)
            pi, _, _, po = PRICES[name]
            turns.append(
                {
                    "ts": ts,
                    "end": ui["timestamp"],
                    "sid": sid,
                    "goal": entry["turnId"].startswith("goal_"),
                    "model": name,
                    "agent": ui.get("durationMs", 0),
                    "writing": ui.get("generationMs", 0),
                    "tools": len(ui.get("toolCalls") or []),
                    "input": use["input"],
                    "cached": use["cacheRead"],
                    "written": use["cacheWrite"],
                    "output": use["output"],
                    "cost": ui.get("costUSD", 0),
                    "uncached": (use["input"] * pi + use["output"] * po) / 1e6,
                }
            )

limit = UNTIL.timestamp() * 1000
turns = sorted((t for t in turns if t["ts"] < limit), key=lambda t: t["ts"])
# In October the session files missed most of what was typed while an agent was busy. The prompt history has it.
known = {text for _, text in typed}
with sqlite3.connect(f"file:{HISTORY}?mode=ro", uri=True) as db:
    rows = db.execute("select created_at, entry from history where project = ?", (ROOMKIT,)).fetchall()
for created, entry in rows:
    at = dt.datetime.fromisoformat(created).replace(tzinfo=dt.timezone.utc)
    command = entry.startswith("/") and not entry.startswith("/goal ")
    if not command and at.astimezone().date() != dt.date(2026, 10, 13) and gist(entry) not in known:
        typed.append((at.timestamp() * 1000, gist(entry)))
typed = [t for t, _ in typed if t < limit]

# The log's own cost has to agree with the list prices, turn by turn.
for t in turns:
    pi, pr, pw, po = PRICES[t["model"]]
    fresh = t["input"] - t["cached"] - t["written"]
    mine = (fresh * pi + t["cached"] * pr + t["written"] * pw + t["output"] * po) / 1e6
    assert abs(mine - t["cost"]) < 0.02 + 0.01 * t["cost"], (t, mine)

KEYS = ["agent", "writing", "tools", "input", "cached", "output", "cost", "uncached"]


def total(rows):
    return {k: sum(r[k] for r in rows) for k in KEYS}


def tidy(sums):
    return {
        "agentMinutes": round(sums["agent"] / 6e4, 1),
        "modelMinutes": round(sums["writing"] / 6e4, 1),
        "toolCalls": sums["tools"],
        "tokensIn": sums["input"],
        "tokensCached": sums["cached"],
        "tokensOut": sums["output"],
        "cost": round(sums["cost"], 2),
        "costWithoutCache": round(sums["uncached"], 2),
    }


phases, used = [], set()
for day, label, start, end in PHASES:
    rows = [t for t in turns if stamp(start) <= t["ts"] < stamp(end)]
    used |= {id(t) for t in rows}
    phases.append({"day": day, "label": label, "models": sorted({t["model"] for t in rows}), **tidy(total(rows))})
assert len(used) == len(turns), "a turn belongs to no phase"

# A second agent checks the work when a goal says it is done. It has its own lane in the usage log.
reviews = []
log = [json.loads(line) for path in sorted(glob.glob(USAGE)) for line in open(path) if '"goal-review"' in line]
last = {}
for t in turns:
    last[t["sid"]] = t
for t in turns:
    later = [u["ts"] for u in turns if u["sid"] == t["sid"] and u["ts"] > t["ts"]]
    limit_ = min([t["end"] + 20 * 6e4, *(later[:1])])
    for use in log:
        if t["end"] - 5e3 <= use["ts"] <= limit_ + 5e3 and use["ts"] not in [r["ts"] for r in reviews]:
            reviews.append({"ts": use["ts"], "cost": use["cost"], "minutes": use["durationMs"] / 6e4, "tokens": use["input"] + use["output"]})
# One reviewer of another project finished 20 minutes after "open it in finder....".
reviews = [r for r in reviews if not stamp((10, 14, 20, 0)) < r["ts"] < stamp((10, 14, 21, 0))]

# Verdicts, read from the reviewer's answers: 1 is a pass, 0 is "not yet".
VERDICTS = {
    "Oct 10": [0, 1],
    "Oct 12": [1, 1],
    "Oct 14": [1],
    "Oct 16": [0, 1],
    "Oct 18": [0, 0, 0, 0, 0],
    "Oct 24": [0, 1, 0, 0, 1],
    "Nov 14": [0, 0, 0, 0, 0],
    "Dec 26": [0, 0, 0, 0, 1],
}
assert len(reviews) == sum(map(len, VERDICTS.values())), len(reviews)

# What LLM Gateway billed, from the totals the catalog scripts print and the usage of the key.
GATEWAY = {
    "describe": {"cost": 32.65, "tokens": 20_020_000, "what": "5,407 products described from photo and measurements"},
    "grade": {"cost": 36.24, "tokens": 22_730_000, "what": "3,743 drawings graded against the photo, the weak ones corrected"},
    "manuals": {"cost": 58.73, "tokens": 34_760_000, "what": "1,980 manuals turned into steps, 1,889 of them for products in the app"},
    "trials": {"cost": 7.03, "tokens": 3_930_000, "what": "comparing models, first samples"},
    "app": {"cost": 3.36, "what": "photos, voice and engines while testing the app"},
    "benchmark": {"cost": 11.69, "what": "the October benchmark, 10 models and 24 rooms"},
}

agent = tidy(total(turns))
review = round(sum(r["cost"] for r in reviews), 2)
gateway = round(sum(g["cost"] for g in GATEWAY.values()), 2)
numbers = {
    "until": UNTIL.isoformat(timespec="minutes"),
    "typedMessages": len(typed),
    "sessions": len({t["sid"] for t in turns}),
    "days": len({dt.datetime.fromtimestamp(t["ts"] / 1000).date() for t in turns} | {dt.date(2026, 12, 27)}),
    "agent": agent,
    "phases": phases,
    "reviewer": {
        "reviews": len(reviews),
        "sentBack": sum(v.count(0) for v in VERDICTS.values()),
        "verdicts": VERDICTS,
        "minutes": round(sum(r["minutes"] for r in reviews), 1),
        "tokens": sum(r["tokens"] for r in reviews),
        "cost": review,
    },
    "gateway": {"total": gateway, "parts": GATEWAY},
    "total": round(agent["cost"] + review + gateway, 2),
}
with open(OUT, "w") as f:
    json.dump(numbers, f, indent=2, ensure_ascii=False)
    f.write("\n")
print(json.dumps({k: v for k, v in numbers.items() if k != "phases"}, indent=1, ensure_ascii=False))
for p in phases:
    print(p["day"], "|", p["label"], "|", p["agentMinutes"], p["modelMinutes"], p["toolCalls"], f'{p["tokensIn"]/1e6:.1f}M', f'{p["tokensOut"]/1e3:.0f}K', p["cost"], p["costWithoutCache"])
