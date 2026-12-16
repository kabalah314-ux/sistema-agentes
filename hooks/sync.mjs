#!/usr/bin/env node
// Keep the brain in sync around every agent session.
//   node hooks/sync.mjs start   -> git pull --rebase (get what other agents wrote)
//   node hooks/sync.mjs end     -> privacy check, then commit; push only if CEREBRO_PUSH=1
// The brain folder comes from CEREBRO_DIR (the same variable cerebro-mcp uses).
// It never fails the session: problems are printed and the hook exits 0.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const mode = process.argv[2];
const dir = process.env.CEREBRO_DIR;
const say = (msg) => console.error(`[brain sync] ${msg}`);
const git = (...args) => spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });

if (!dir || !existsSync(path.join(dir, ".git"))) {
  say("CEREBRO_DIR is not set or is not a git repo: nothing to sync");
  process.exit(0);
}

const hasRemote = git("rev-parse", "--abbrev-ref", "@{u}").status === 0;

if (mode === "start") {
  if (!hasRemote) { say("no remote branch: nothing to pull"); process.exit(0); }
  const r = git("pull", "--rebase", "--autostash", "--quiet");
  say(r.status === 0 ? "up to date" : `pull failed: ${(r.stderr || "").trim()}`);
} else if (mode === "end") {
  const changed = git("status", "--porcelain").stdout.trim();
  if (!changed) { say("no changes"); process.exit(0); }
  const checker = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "tools", "privacy_check.py");
  const py = process.platform === "win32" ? "python" : "python3";
  const check = spawnSync(py, [checker, dir], { encoding: "utf8" });
  if (check.status !== 0) {
    say("NOT committed: the privacy check found something.\n" + check.stdout);
    process.exit(0);
  }
  git("add", "-A");
  const c = git("commit", "--quiet", "-m", `brain: session update ${new Date().toISOString().slice(0, 16).replace("T", " ")}`);
  say(c.status === 0 ? "committed" : `commit failed: ${(c.stderr || c.stdout).trim()}`);
  if (process.env.CEREBRO_PUSH === "1" && hasRemote) {
    git("pull", "--rebase", "--quiet");
    const p = git("push", "--quiet");
    say(p.status === 0 ? "pushed" : `push failed: ${(p.stderr || "").trim()}`);
  }
} else {
  say("usage: node hooks/sync.mjs start|end");
}
process.exit(0);
