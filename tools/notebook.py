#!/usr/bin/env python3
"""Project notebooks: create them, mark activity, and check what is missing.

    python tools/notebook.py new <slug> "<Project name>" [--root WORKSPACE]
    python tools/notebook.py activity <slug>             [--root WORKSPACE]
    python tools/notebook.py check                       [--root WORKSPACE]

A workspace is a folder with brain.config.json (optional):
    {"brain_dir": "brain", "project_dirs": ["projects"], "inactive_after_days": 21}

Nothing is ever overwritten: `new` refuses an existing project, and every edit only inserts.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
from pathlib import Path

TEMPLATES = Path(__file__).resolve().parent.parent / "templates"
NOTEBOOK = ["CLAUDE.md", "AGENTS.md", "GUIDE.md", "DECISIONS.md", "STATUS.md", "LOG.md"]
DEFAULTS = {"brain_dir": "brain", "project_dirs": ["projects"], "inactive_after_days": 21}
SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,60}$")
DATE = re.compile(r"\b(\d{4}-\d{2}-\d{2})\b")


def config(root: Path) -> dict:
    f = root / "brain.config.json"
    return {**DEFAULTS, **(json.loads(f.read_text(encoding="utf-8")) if f.exists() else {})}


def read(p: Path) -> str:
    return p.read_text(encoding="utf-8") if p.exists() else ""


def write(p: Path, text: str) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8", newline="\n")


def insert_under(text: str, heading: str, line: str) -> str:
    """Insert `line` as the first list item under `heading` (or append the heading)."""
    lines = text.splitlines()
    if heading in lines:
        i = lines.index(heading) + 1
        while i < len(lines) and not lines[i].strip():
            i += 1
        # drop the template placeholder line, if any
        if i < len(lines) and lines[i].startswith("- {"):
            lines.pop(i)
        lines.insert(i, line)
    else:
        lines += ["", heading, line]
    return "\n".join(lines) + "\n"


def cmd_new(root: Path, slug: str, name: str, today: str) -> str:
    if not SLUG.match(slug):
        raise SystemExit("slug: lowercase letters, numbers and '-' only, e.g. corner-cafe")
    cfg = config(root)
    folder = root / cfg["project_dirs"][0] / slug
    if folder.exists():
        raise SystemExit(f"{folder} already exists: nothing was changed")
    for f in NOTEBOOK:
        text = read(TEMPLATES / "project" / f).replace("{Project name}", name).replace("YYYY-MM-DD", today)
        write(folder / f, text)
    write(folder / "HARNESS.md", read(TEMPLATES / "harness" / "HARNESS.md").replace("{Project name}", name))

    brain = root / cfg["brain_dir"]
    card = brain / "cards" / f"{slug}.md"
    if not card.exists():
        rel = folder.relative_to(root).as_posix()
        write(card, read(TEMPLATES / "brain" / "cards" / "_template.md")
              .replace("{Project name}", name).replace("YYYY-MM-DD", today)
              .replace("{path to the project folder, relative to the workspace}", rel))
    index = brain / "INDEX.md"
    if index.exists() and f"(cards/{slug}.md)" not in read(index):
        write(index, insert_under(read(index), "## Projects", f"- [{slug}](cards/{slug}.md): {name} · Idea"))
    log = brain / "log.md"
    if log.exists():
        write(log, _insert_log(read(log), f"- {today} · notebook.py · cards/{slug}.md · new project {name}"))
    return f"Created {folder.relative_to(root).as_posix()} ({len(NOTEBOOK) + 1} files) and its card"


def _insert_log(text: str, line: str) -> str:
    lines = text.splitlines()
    at = next((i for i, l in enumerate(lines) if l.startswith("- ")), None)
    if at is None:
        lines += ["", line]
    else:
        lines.insert(at, line)
    return "\n".join(lines) + "\n"


def cmd_activity(root: Path, slug: str, today: str) -> str:
    card = root / config(root)["brain_dir"] / "cards" / f"{slug}.md"
    if not card.exists():
        raise SystemExit(f"No card for {slug}")
    text = read(card)
    write(card, re.sub(r"(?m)^updated:.*$", f"updated: {today}", text, count=1))
    return f"{slug}: last activity {today}"


def last_date(text: str) -> dt.date | None:
    dates = []
    for d in DATE.findall(text):
        try:
            dates.append(dt.date.fromisoformat(d))
        except ValueError:
            pass
    return max(dates) if dates else None


def cmd_check(root: Path, today: dt.date) -> tuple[int, list[str]]:
    cfg = config(root)
    brain = root / cfg["brain_dir"]
    index = read(brain / "INDEX.md")
    problems, notes = 0, []
    for pdir in cfg["project_dirs"]:
        base = root / pdir
        for folder in sorted(p for p in base.glob("*") if p.is_dir()) if base.exists() else []:
            slug = folder.name
            missing = [f for f in NOTEBOOK if not (folder / f).exists()]
            if not (brain / "cards" / f"{slug}.md").exists():
                missing.append(f"{cfg['brain_dir']}/cards/{slug}.md")
            if f"(cards/{slug}.md)" not in index:
                missing.append("line in INDEX.md")
            placeholders = [f for f in NOTEBOOK if "{Project name}" in read(folder / f)]
            status = read(folder / "STATUS.md")
            phase = (re.search(r"(?m)^\*\*Phase:\*\*\s*(.+)$", status) or [None, "?"])[1].strip()
            when = last_date(status + read(folder / "LOG.md"))
            idle = (today - when).days if when else None
            state = "inactive" if idle is not None and idle > cfg["inactive_after_days"] else "active"
            line = f"{slug}: phase {phase} · {state}" + (f" (last activity {when})" if when else "")
            if missing:
                problems += 1
                line += f" · MISSING: {', '.join(missing)}"
            if placeholders:
                line += f" · template text left in: {', '.join(placeholders)}"
            notes.append(line)
    return problems, notes


def main(argv: list[str]) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    root = Path.cwd()
    if "--root" in argv:
        i = argv.index("--root")
        root = Path(argv[i + 1]).resolve()
        argv = argv[:i] + argv[i + 2:]
    today = dt.date.today()
    if not argv:
        print(__doc__)
        return 2
    cmd = argv[0]
    if cmd == "new" and len(argv) == 3:
        print(cmd_new(root, argv[1], argv[2], today.isoformat()))
    elif cmd == "activity" and len(argv) == 2:
        print(cmd_activity(root, argv[1], today.isoformat()))
    elif cmd == "check":
        problems, notes = cmd_check(root, today)
        print("\n".join(notes) or "No projects found.")
        return 1 if problems else 0
    else:
        print(__doc__)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
