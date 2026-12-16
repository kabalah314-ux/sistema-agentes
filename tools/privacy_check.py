#!/usr/bin/env python3
"""Scan a folder for secrets and personal data before you commit or publish it.

Exits with code 1 if anything suspicious is found.

    python tools/privacy_check.py [folder]          # default: the repo root
    python tools/privacy_check.py --git-history     # also scan every past commit

Patterns live in tools/patterns.json (shared with cerebro-mcp).
Add your own blocklist (your name, accounts, clients...) to privacy.local.json
at the repo root. That file is git-ignored, so the list itself never leaks.
Files whose first lines contain "privacy-check: ignore-file" (test fixtures) are skipped:

    {"blocklist": ["jane", "acme-corp", "my-secret-project"],
     "allow_in": {"README.md": ["jane"]}}      # words allowed only in that file
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", "node_modules", "dist", "__pycache__", ".venv"}
SKIP_FILES = {"privacy.local.json", "package-lock.json", "patterns.json"}
TEXT_EXT = {".md", ".txt", ".py", ".js", ".mjs", ".cjs", ".ts", ".json", ".yml", ".yaml",
            ".toml", ".csv", ".html", ".css", ".sh", ".bat", ".cmd", ".ps1", ".env", ""}

IGNORE_MARK = "privacy-check: ignore-file"  # put it in the first lines of test fixtures

FLAGS = {"i": re.IGNORECASE, "m": re.MULTILINE}


def load_rules(root: Path = ROOT) -> list[dict]:
    data = json.loads((Path(__file__).parent / "patterns.json").read_text(encoding="utf-8"))
    rules = []
    for kind in ("secrets", "personal"):
        for r in data[kind]:
            flags = 0
            for f in r.get("flags", ""):
                flags |= FLAGS[f]
            rules.append({**r, "kind": kind, "re": re.compile(r["pattern"], flags)})
    local = root / "privacy.local.json"
    if local.exists():
        for word in json.loads(local.read_text(encoding="utf-8")).get("blocklist", []):
            rules.append({"name": f"blocklisted word '{word}'", "kind": "blocklist", "word": word.lower(),
                          "re": re.compile(r"(?<![A-Za-z0-9])" + re.escape(word) + r"(?![A-Za-z0-9])", re.IGNORECASE)})
    return rules


def findings_in_text(text: str, rules: list[dict]) -> list[tuple[int, str, str]]:
    """Return (line, rule name, matched text) for every hit."""
    hits = []
    for rule in rules:
        for m in rule["re"].finditer(text):
            found = m.group(0)
            if any(a.lower() in found.lower() or found.lower() in a.lower() for a in rule.get("allow", [])):
                continue
            if rule.get("min_digits") and sum(c.isdigit() for c in found) < rule["min_digits"]:
                continue
            line = text.count("\n", 0, m.start()) + 1
            hits.append((line, rule["name"], found))
    return hits


def iter_files(folder: Path):
    for path in sorted(folder.rglob("*")):
        if any(part in SKIP_DIRS for part in path.relative_to(folder).parts):
            continue
        if path.is_file() and path.name not in SKIP_FILES and path.suffix.lower() in TEXT_EXT:
            yield path


def allowed_here(root: Path) -> dict[str, set[str]]:
    local = root / "privacy.local.json"
    if not local.exists():
        return {}
    data = json.loads(local.read_text(encoding="utf-8")).get("allow_in", {})
    return {f: {w.lower() for w in ws} for f, ws in data.items()}


def scan_folder(folder: Path, rules: list[dict]) -> list[str]:
    report = []
    for path in iter_files(folder):
        try:
            text = path.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        report += scan_text(path.relative_to(folder).as_posix(), text, rules)
    return report


def scan_text(rel: str, text: str, rules: list[dict], where: str = "") -> list[str]:
    """Apply the per-file exceptions (fixture marker, words allowed in that file) and scan."""
    if IGNORE_MARK in text[:300] or Path(rel).name in SKIP_FILES:
        return []
    ok_words = allowed_here(ROOT).get(rel, set())
    file_rules = [r for r in rules if r.get("word") not in ok_words]
    return [f"  {where}{rel}:{line}  {name}: {found[:60]!r}" for line, name, found in findings_in_text(text, file_rules)]


def scan_git_history(folder: Path, rules: list[dict]) -> list[str]:
    """Scan every line ever added, in every commit, file by file."""
    log = subprocess.run(["git", "-C", str(folder), "log", "--all", "-p", "--no-color", "--format=commit %h"],
                         capture_output=True, text=True, encoding="utf-8", errors="ignore")
    report, commit, rel, added = [], "", "", []

    def flush():
        if rel and added:
            report.extend(scan_text(rel, "\n".join(added), rules, where=f"history {commit} "))

    for line in log.stdout.splitlines():
        if line.startswith("commit "):
            flush(); commit, rel, added = line.split()[1], "", []
        elif line.startswith("+++ "):
            flush(); rel, added = (line[6:] if line.startswith("+++ b/") else ""), []
        elif line.startswith("+") and rel:
            added.append(line[1:])
    flush()
    return report


def main(argv: list[str]) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    history = "--git-history" in argv
    args = [a for a in argv if not a.startswith("--")]
    folder = Path(args[0]).resolve() if args else ROOT
    rules = load_rules(ROOT)
    report = scan_folder(folder, rules)
    if history:
        report += scan_git_history(folder, rules)
    if report:
        print("Found things that look like secrets or personal data. Remove them before publishing:")
        print("\n".join(report))
        return 1
    print(f"OK: nothing found in {folder.name}" + (" (including git history)" if history else "") + ".")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
