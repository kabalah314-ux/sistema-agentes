// The brain: a workspace of plain-text notes that several AI agents share.
// Every rule the method asks agents to follow is enforced here, not just documented:
// - nothing outside the workspace (no "..", absolute paths, symlinks, junctions or .git)
// - writes only insert; nothing already written is changed or deleted
// - one writer at a time per file (.lock), atomic replace (temp file + rename)
// - text that looks like a secret is refused before it touches the disk

import { promises as fs, readFileSync, existsSync } from "node:fs";
import path from "node:path";

export interface BrainConfig {
  /** Folder (relative to the workspace) with AGENTS.md, INDEX.md, log.md, inbox/ and cards/. */
  brain_dir: string;
  /** Folders (relative to the workspace) that contain one sub-folder per project notebook. */
  project_dirs: string[];
}

export interface SearchHit { path: string; line: number; text: string }

const DEFAULT_CONFIG: BrainConfig = { brain_dir: "brain", project_dirs: ["projects"] };
const BLOCKED_SEGMENTS = new Set([".git", "node_modules"]);
const MAX_READ_BYTES = 200_000;
const MAX_LINE = 1_000;
const MAX_NOTE = 20_000;
const LOCK_STALE_MS = 30_000;
const SLUG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/;

export class BrainError extends Error {}

interface SecretRule { name: string; re: RegExp }

/** Secret patterns shared with tools/privacy_check.py (tools/patterns.json). */
export function loadSecretRules(file = new URL("../../tools/patterns.json", import.meta.url)): SecretRule[] {
  const data = JSON.parse(readFileSync(file, "utf8")) as { secrets: { name: string; pattern: string; flags?: string }[] };
  return data.secrets.map((s) => ({ name: s.name, re: new RegExp(s.pattern, s.flags ?? "") }));
}

export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function oneLine(value: string, field: string, max = MAX_LINE): string {
  const v = value.replace(/\s+/g, " ").trim();
  if (!v) throw new BrainError(`${field} is empty`);
  if (v.length > max) throw new BrainError(`${field} is longer than ${max} characters`);
  return v;
}

function slugify(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "note";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Windows refuses to replace a file another process (an editor, a reader, an antivirus) has open for a moment. */
async function renameWithRetry(from: string, to: string) {
  for (let attempt = 0; ; attempt++) {
    try { return await fs.rename(from, to); } catch (err: any) {
      if (!["EPERM", "EACCES", "EBUSY"].includes(err.code) || attempt > 50) {
        await fs.rm(from, { force: true });
        throw err;
      }
      await sleep(20);
    }
  }
}

export class Brain {
  readonly root: string;
  readonly config: BrainConfig;
  private readonly secrets: SecretRule[];

  private constructor(root: string, config: BrainConfig, secrets: SecretRule[]) {
    this.root = root;
    this.config = config;
    this.secrets = secrets;
  }

  static async open(root: string, secrets = loadSecretRules()): Promise<Brain> {
    if (!root) throw new BrainError("No workspace given. Pass --root <folder> or set CEREBRO_DIR.");
    if (!existsSync(root)) throw new BrainError(`Workspace folder does not exist: ${root}`);
    const real = await fs.realpath(root);
    if (!(await fs.stat(real)).isDirectory()) throw new BrainError(`Not a folder: ${root}`);
    let config = DEFAULT_CONFIG;
    const cfgFile = path.join(real, "brain.config.json");
    if (existsSync(cfgFile)) config = { ...DEFAULT_CONFIG, ...JSON.parse(await fs.readFile(cfgFile, "utf8")) };
    return new Brain(real, config, secrets);
  }

  // ---------- paths ----------

  /** Resolve a workspace-relative path and refuse anything that could escape the workspace. */
  async resolve(rel: string): Promise<string> {
    if (typeof rel !== "string" || !rel.trim()) throw new BrainError("Empty path");
    if (rel.includes("\0")) throw new BrainError("Invalid path");
    if (path.isAbsolute(rel) || path.win32.isAbsolute(rel) || /^[A-Za-z]:/.test(rel)) {
      throw new BrainError("Use a path relative to the workspace, not an absolute one");
    }
    const parts = rel.split(/[\\/]+/).filter((p) => p && p !== ".");
    if (parts.some((p) => p === "..")) throw new BrainError("Paths cannot go up with '..'");
    if (parts.some((p) => BLOCKED_SEGMENTS.has(p.toLowerCase()))) throw new BrainError("That folder is off-limits");

    // Walk every existing component: no symlinks or junctions anywhere on the way.
    let current = this.root;
    for (const part of parts) {
      current = path.join(current, part);
      let st;
      try { st = await fs.lstat(current); } catch { break; } // the rest does not exist yet
      if (st.isSymbolicLink()) throw new BrainError("Symbolic links and junctions are not followed");
    }
    const full = path.join(this.root, ...parts);
    let probe = full;
    while (!existsSync(probe)) probe = path.dirname(probe);
    const real = await fs.realpath(probe);
    if (real !== this.root && !real.startsWith(this.root + path.sep)) throw new BrainError("Path is outside the workspace");
    return full;
  }

  private relative(full: string): string {
    return path.relative(this.root, full).split(path.sep).join("/");
  }

  // ---------- reading ----------

  async search(query: string, limit = 20): Promise<SearchHit[]> {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) throw new BrainError("Empty query");
    const max = Math.min(Math.max(1, limit), 50);
    const hits: SearchHit[] = [];
    for await (const file of this.markdownFiles(this.root)) {
      const lines = (await fs.readFile(file, "utf8")).split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const low = lines[i].toLowerCase();
        if (terms.every((t) => low.includes(t))) {
          hits.push({ path: this.relative(file), line: i + 1, text: lines[i].trim().slice(0, 300) });
          if (hits.length >= max) return hits;
        }
      }
    }
    return hits;
  }

  private async *markdownFiles(dir: string): AsyncGenerator<string> {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entries) {
      if (e.isSymbolicLink() || BLOCKED_SEGMENTS.has(e.name.toLowerCase())) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) yield* this.markdownFiles(full);
      else if (e.isFile() && e.name.toLowerCase().endsWith(".md")) yield full;
    }
  }

  async read(rel: string, offset = 1, limit = 400): Promise<{ path: string; from: number; to: number; total: number; text: string }> {
    const full = await this.resolve(rel);
    const st = await fs.stat(full).catch(() => null);
    if (!st || !st.isFile()) throw new BrainError(`No such file: ${rel}`);
    if (st.size > MAX_READ_BYTES * 10) throw new BrainError("File too large to read");
    const lines = (await fs.readFile(full, "utf8")).split(/\r?\n/);
    const from = Math.max(1, offset);
    let to = Math.min(lines.length, from + Math.max(1, limit) - 1);
    let text = lines.slice(from - 1, to).join("\n");
    if (text.length > MAX_READ_BYTES) { text = text.slice(0, MAX_READ_BYTES); to = from + text.split("\n").length - 1; }
    return { path: this.relative(full), from, to, total: lines.length, text };
  }

  async projectFolder(project: string): Promise<string> {
    if (!SLUG.test(project)) throw new BrainError("Project names use letters, numbers, '.', '-' and '_' only");
    for (const dir of this.config.project_dirs) {
      const full = await this.resolve(`${dir}/${project}`);
      if (existsSync(full) && (await fs.stat(full)).isDirectory()) return full;
    }
    throw new BrainError(`Project not found: ${project}`);
  }

  /** The parts of STATUS.md an agent needs first: phase, now, next steps, waiting on owner. */
  async projectStatus(project: string): Promise<string> {
    const folder = await this.projectFolder(project);
    const rel = `${this.relative(folder)}/STATUS.md`;
    const text = (await this.read(rel, 1, 10_000)).text;
    const phase = text.match(/^\*\*Phase:\*\*\s*(.+)$/m)?.[1] ?? "unknown";
    const sections = text.split(/^## /m).slice(1);
    const pick = (re: RegExp) => sections.find((s) => re.test(s.split("\n")[0]))?.split("\n").slice(1).join("\n").trim() ?? "—";
    return [
      `Project: ${project}  ·  Phase: ${phase}`,
      `\nNow:\n${pick(/^now/i)}`,
      `\nNext steps:\n${pick(/^next/i)}`,
      `\nWaiting on owner:\n${pick(/^waiting/i)}`,
      `\n(Full file: ${rel})`,
    ].join("\n");
  }

  // ---------- writing (insert only) ----------

  private refuseSecrets(...texts: string[]) {
    for (const t of texts) for (const s of this.secrets) {
      s.re.lastIndex = 0;
      if (s.re.test(t)) throw new BrainError(`Refused: the text looks like a secret (${s.name}). Secrets never go in the brain.`);
    }
  }

  private async withLock<T>(file: string, fn: () => Promise<T>): Promise<T> {
    const lock = `${file}.lock`;
    for (let attempt = 0; ; attempt++) {
      try {
        const h = await fs.open(lock, "wx");
        await h.writeFile(String(process.pid));
        await h.close();
        break;
      } catch (err: any) {
        // On Windows a lock file that is being deleted answers EPERM/EACCES instead of EEXIST.
        if (!["EEXIST", "EPERM", "EACCES", "EBUSY"].includes(err.code)) throw err;
        const st = await fs.stat(lock).catch(() => null);
        if (st && Date.now() - st.mtimeMs > LOCK_STALE_MS) { await fs.rm(lock, { force: true }); continue; }
        if (attempt > 300) throw new BrainError(`File is busy: ${this.relative(file)}`);
        await sleep(20 + Math.random() * 30);
      }
    }
    try { return await fn(); } finally { await fs.rm(lock, { force: true }); }
  }

  /** Insert `line` above the first list item of the file (newest on top). Never changes existing text. */
  async insertLine(rel: string, line: string, header: string): Promise<string> {
    const full = await this.resolve(rel);
    await fs.mkdir(path.dirname(full), { recursive: true });
    return this.withLock(full, async () => {
      const old = existsSync(full) ? await fs.readFile(full, "utf8") : `${header}\n\n`;
      const eol = old.includes("\r\n") ? "\r\n" : "\n";
      const lines = old.split(/\r?\n/);
      let at = lines.findIndex((l) => l.startsWith("- "));
      if (at === -1) {
        while (lines.length && lines[lines.length - 1] === "") lines.pop();
        lines.push("", line, "");
      } else {
        lines.splice(at, 0, line);
      }
      const next = lines.join(eol);
      const tmp = `${full}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tmp, next, "utf8");
      await renameWithRetry(tmp, full);
      return this.relative(full);
    });
  }

  async appendDecision(project: string, decision: string, source?: string, date = today()): Promise<string> {
    const d = oneLine(decision, "decision");
    const s = source ? oneLine(source, "source", 200) : "";
    this.refuseSecrets(d, s);
    const folder = await this.projectFolder(project);
    const line = `- ${date} · ${d}${s ? ` · (${s})` : ""}`;
    const file = await this.insertLine(`${this.relative(folder)}/DECISIONS.md`, line, `# Decisions: ${project}`);
    return `Added to ${file}:\n${line}`;
  }

  async log(who: string, page: string, what: string, date = today()): Promise<string> {
    const w = oneLine(who, "who", 60), p = oneLine(page, "page", 200), x = oneLine(what, "what");
    this.refuseSecrets(w, p, x);
    const line = `- ${date} · ${w} · ${p} · ${x}`;
    const file = await this.insertLine(`${this.config.brain_dir}/log.md`, line, "# Log");
    return `Added to ${file}:\n${line}`;
  }

  async inboxNote(title: string, body: string, who: string, date = today()): Promise<string> {
    const t = oneLine(title, "title", 200), w = oneLine(who, "who", 60);
    if (!body.trim()) throw new BrainError("body is empty");
    if (body.length > MAX_NOTE) throw new BrainError(`body is longer than ${MAX_NOTE} characters`);
    this.refuseSecrets(t, w, body);
    const dir = await this.resolve(`${this.config.brain_dir}/inbox`);
    await fs.mkdir(dir, { recursive: true });
    const base = `${date}_${slugify(w)}_${slugify(t)}`;
    const content = `# ${t}\n\n> ${date} · ${w}\n\n${body.trim()}\n`;
    for (let n = 1; n < 100; n++) {
      const name = n === 1 ? `${base}.md` : `${base}-${n}.md`;
      try {
        await fs.writeFile(path.join(dir, name), content, { encoding: "utf8", flag: "wx" }); // never overwrites
        return `Created ${this.config.brain_dir}/inbox/${name}`;
      } catch (err: any) {
        if (err.code !== "EEXIST") throw err;
      }
    }
    throw new BrainError("Too many notes with the same name today");
  }
}
