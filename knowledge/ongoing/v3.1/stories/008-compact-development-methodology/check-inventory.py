#!/usr/bin/env python3
"""V1: every rule of the old core (02a-rule-inventory.md) is found at its place in the new texts.

A record of this Story, not a product tool. Run from the repository root:
    python3 knowledge/ongoing/v3.1/stories/008-compact-development-methodology/check-inventory.py [--section 1|2|3|4|5|6|7|0]

S  the rule's words stand in the core (or in the text that REWORDED gives for it, with its decision)
A  the quoted words stand in the named command (or REWORDED gives the present words)
M  the rule's words stand in the named command (or REWORDED gives the present words)
Exit code 1 when a rule is not found.
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
sys.path.insert(0, str(HERE))
from reworded import REWORDED  # noqa: E402

SECTIONS = {"0": (1, 7), "1": (8, 154), "2": (155, 171), "3": (172, 285), "4": (286, 333), "5": (334, 353), "6": (354, 420), "7": (421, 999)}


def norm(text: str) -> str:
    text = text.replace("⏎", " ").replace("\\|", "|")
    text = re.sub(r"\]\([^)\s]*\)", "]", text)
    text = re.sub(r"^\s*(?:[*-]|\d+\.) ", "", text, flags=re.M)
    return re.sub(r"\s+", " ", text).strip()


def main() -> int:
    wanted = sys.argv[sys.argv.index("--section") + 1] if "--section" in sys.argv else None
    core = norm((ROOT / "DEVELOPMENT_METHODOLOGY.md").read_text())
    skills = {p.parent.name: norm(p.read_text()) for p in (ROOT / ".claude/skills").glob("*/SKILL.md")}
    rows = []
    for line in (HERE / "02a-rule-inventory.md").read_text().splitlines():
        if line.startswith("| R-") and re.match(r"\| R-\d{4} \| \d+ \|", line):
            cells = [c.strip() for c in re.split(r"(?<!\\)\|", line)[1:-1]]
            rows.append(cells)
    ids = [r[0] for r in rows]
    problems = []
    if len(ids) != 1005 or len(set(ids)) != 1005:
        problems.append(f"{len(ids)} rows, {len(set(ids))} identities; 1005 expected")
    count = {"S": 0, "A": 0, "M": 0}
    explained = 0
    for rid, line, text, mark, place, note in rows:
        if mark not in count:
            problems.append(f"{rid}: mark {mark!r}")
            continue
        if wanted and not SECTIONS[wanted][0] <= int(line) <= SECTIONS[wanted][1]:
            continue
        count[mark] += 1
        if rid in REWORDED:
            where, words, why = REWORDED[rid]
            target = core if where == "core" else skills[where]
            explained += 1
            for part in words if isinstance(words, list) else [words]:
                if norm(part) not in target:
                    problems.append(f"{rid} ({why}): not in {where}: {part}")
            continue
        if mark == "S":
            if norm(text) not in core:
                problems.append(f"{rid} S line {line} [{note}]: {text}")
            continue
        skill = re.match(r"`(rdd-[a-z-]+)`", place)
        if skill is None:
            problems.append(f"{rid}: no command in {place!r}")
            continue
        quotes = re.findall(r"“([^”]+)”", place) if mark == "A" and "§7" not in place.split("“")[0] else []
        for words in quotes or [text]:
            if norm(words) not in skills[skill.group(1)]:
                problems.append(f"{rid} {mark} [{note}] {place}: {words}")
    for p in problems:
        print(p)
    print(f"checked S {count['S']}, A {count['A']}, M {count['M']}; reworded by a decision or outline {explained}; not found {len(problems)}")
    return 1 if problems else 0


sys.exit(main())
