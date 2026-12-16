// privacy-check: ignore-file (contains a fake secret on purpose)
import { test } from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Brain, BrainError } from "../dist/brain.js";

async function workspace() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "cerebro-"));
  await fs.mkdir(path.join(root, "brain", "inbox"), { recursive: true });
  await fs.mkdir(path.join(root, "projects", "demo"), { recursive: true });
  await fs.writeFile(path.join(root, "brain", "INDEX.md"), "# Index\n\n- [demo](cards/demo.md): a demo project\n");
  await fs.writeFile(path.join(root, "brain", "log.md"), "# Log\n\n> newest on top\n\n- 2026-01-01 · owner · INDEX.md · brain created\n");
  await fs.writeFile(path.join(root, "projects", "demo", "DECISIONS.md"), "# Decisions: demo\n\n> header\n\n- 2026-01-02 · Use plain text · (GUIDE.md)\n");
  await fs.writeFile(path.join(root, "projects", "demo", "STATUS.md"),
    "# Status: demo\n\n**Phase:** Build\n\n## Now\n- Writing tests.\n\n## Next 3 steps\n1. Ship it.\n\n## Waiting on owner\n- Approve the logo.\n");
  await fs.mkdir(path.join(root, ".git"));
  await fs.writeFile(path.join(root, ".git", "config"), "secret stuff");
  return { root, brain: await Brain.open(root) };
}

const rejects = (p, re) => assert.rejects(p, (e) => e instanceof BrainError && re.test(e.message));

test("opens only an existing folder", async () => {
  await rejects(Brain.open(""), /No workspace/);
  await rejects(Brain.open(path.join(os.tmpdir(), "does-not-exist-xyz")), /does not exist/);
});

test("refuses paths that escape the workspace", async () => {
  const { brain } = await workspace();
  await rejects(brain.read("../outside.md"), /'\.\.'/);
  await rejects(brain.read("brain/../../outside.md"), /'\.\.'/);
  await rejects(brain.read("/etc/passwd"), /absolute/);
  await rejects(brain.read("C:\\Windows\\win.ini"), /absolute/);
  await rejects(brain.read("C:relative.md"), /absolute/);
  await rejects(brain.read(".git/config"), /off-limits/);
  await rejects(brain.read("brain\\..\\..\\x.md"), /'\.\.'/);
});

test("does not follow symlinks or junctions", async () => {
  const { root, brain } = await workspace();
  const outside = await fs.mkdtemp(path.join(os.tmpdir(), "outside-"));
  await fs.writeFile(path.join(outside, "secret.md"), "outside data");
  await fs.symlink(outside, path.join(root, "brain", "link"), "junction");
  await rejects(brain.read("brain/link/secret.md"), /links/);
  const hits = await brain.search("outside data");
  assert.equal(hits.length, 0, "search must not walk into links");
});

test("search and read", async () => {
  const { brain } = await workspace();
  const hits = await brain.search("DEMO project");
  assert.deepEqual(hits.map((h) => [h.path, h.line]), [["brain/INDEX.md", 3]]);
  assert.equal((await brain.search("secret stuff")).length, 0, ".git is never searched");
  const r = await brain.read("brain/log.md", 1, 2);
  assert.equal(r.text, "# Log\n");
  assert.equal(r.total, 6);
});

test("project status", async () => {
  const { brain } = await workspace();
  const s = await brain.projectStatus("demo");
  assert.match(s, /Phase: Build/);
  assert.match(s, /Writing tests/);
  assert.match(s, /Approve the logo/);
  await rejects(brain.projectStatus("../brain"), /letters, numbers/);
  await rejects(brain.projectStatus("nope"), /not found/);
});

test("append_decision inserts on top and keeps every old line", async () => {
  const { root, brain } = await workspace();
  const file = path.join(root, "projects", "demo", "DECISIONS.md");
  const before = await fs.readFile(file, "utf8");
  await brain.appendDecision("demo", "Launch on\nFriday", "STATUS.md", "2026-02-03");
  const after = await fs.readFile(file, "utf8");
  assert.equal(after.replace("- 2026-02-03 · Launch on Friday · (STATUS.md)\n", ""), before);
  assert.ok(after.indexOf("2026-02-03") < after.indexOf("2026-01-02"), "newest on top");
});

test("log keeps CRLF files as CRLF", async () => {
  const { root, brain } = await workspace();
  const file = path.join(root, "brain", "log.md");
  await fs.writeFile(file, "# Log\r\n\r\n- 2026-01-01 · owner · x · y\r\n");
  await brain.log("Claude Code", "INDEX.md", "added demo", "2026-02-04");
  assert.equal(await fs.readFile(file, "utf8"), "# Log\r\n\r\n- 2026-02-04 · Claude Code · INDEX.md · added demo\r\n- 2026-01-01 · owner · x · y\r\n");
});

test("refuses secrets", async () => {
  const { root, brain } = await workspace();
  const before = await fs.readFile(path.join(root, "brain", "log.md"), "utf8");
  await rejects(brain.log("agent", "x", "key is sk-ant-" + "abcdefghijklmnopqrstuvwxyz123"), /secret/);
  await rejects(brain.inboxNote("t", "token=" + "A1b2C3d4E5f6G7h8I9j0", "agent"), /secret/);
  assert.equal(await fs.readFile(path.join(root, "brain", "log.md"), "utf8"), before);
});

test("inbox never overwrites", async () => {
  const { root, brain } = await workspace();
  const a = await brain.inboxNote("Café idea", "first", "Codex", "2026-02-05");
  const b = await brain.inboxNote("Café idea", "second", "Codex", "2026-02-05");
  assert.match(a, /2026-02-05_codex_cafe-idea\.md$/);
  assert.match(b, /2026-02-05_codex_cafe-idea-2\.md$/);
  assert.match(await fs.readFile(path.join(root, "brain", "inbox", "2026-02-05_codex_cafe-idea.md"), "utf8"), /first/);
});

test("concurrent writers do not lose lines", async () => {
  const { root, brain } = await workspace();
  await Promise.all(Array.from({ length: 25 }, (_, i) => brain.log(`agent-${i}`, "log.md", `entry ${i}`)));
  const text = await fs.readFile(path.join(root, "brain", "log.md"), "utf8");
  for (let i = 0; i < 25; i++) assert.ok(text.includes(`entry ${i}\n`), `entry ${i} missing`);
  assert.ok(text.includes("brain created"));
  const leftovers = (await fs.readdir(path.join(root, "brain"))).filter((f) => f.endsWith(".lock") || f.endsWith(".tmp"));
  assert.deepEqual(leftovers, []);
});
