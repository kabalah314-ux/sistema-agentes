#!/usr/bin/env node
// cerebro-mcp: MCP server (stdio) over a brain workspace. See ../README.md.
//   node dist/index.js --root <workspace>      (or set CEREBRO_DIR)

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Brain, BrainError } from "./brain.js";

function rootFromArgs(argv: string[]): string {
  const i = argv.indexOf("--root");
  if (i !== -1 && argv[i + 1]) return argv[i + 1];
  return process.env.CEREBRO_DIR ?? "";
}

const ok = (text: string) => ({ content: [{ type: "text" as const, text }] });
const fail = (err: unknown) => ({
  isError: true,
  content: [{ type: "text" as const, text: err instanceof BrainError ? err.message : `Unexpected error: ${String(err)}` }],
});
async function run(fn: () => Promise<string>) {
  try { return ok(await fn()); } catch (err) { return fail(err); }
}

async function main() {
  let brain: Brain;
  try {
    brain = await Brain.open(rootFromArgs(process.argv.slice(2)));
  } catch (err) {
    console.error(`cerebro-mcp: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
  }

  const server = new McpServer({ name: "cerebro-mcp", version: "0.1.0" });
  const project = z.string().min(1).max(80).describe("Project folder name, e.g. 'corner-cafe'");

  server.registerTool("search", {
    title: "Search the brain",
    description: "Find lines in any .md file of the workspace that contain all the words of the query (case-insensitive). Returns path, line number and text.",
    inputSchema: { query: z.string().min(1).max(200), limit: z.number().int().min(1).max(50).optional() },
    annotations: { readOnlyHint: true },
  }, ({ query, limit }) => run(async () => {
    const hits = await brain.search(query, limit ?? 20);
    return hits.length ? hits.map((h) => `${h.path}:${h.line}  ${h.text}`).join("\n") : "No matches.";
  }));

  server.registerTool("read", {
    title: "Read a note",
    description: "Read a file of the workspace by lines. Paths are relative to the workspace, e.g. 'brain/INDEX.md'. Start with brain/INDEX.md.",
    inputSchema: {
      path: z.string().min(1).max(300),
      offset: z.number().int().min(1).optional().describe("First line (1-based)"),
      limit: z.number().int().min(1).max(2000).optional().describe("How many lines"),
    },
    annotations: { readOnlyHint: true },
  }, ({ path, offset, limit }) => run(async () => {
    const r = await brain.read(path, offset ?? 1, limit ?? 400);
    return `${r.path} · lines ${r.from}-${r.to} of ${r.total}\n\n${r.text}`;
  }));

  server.registerTool("project_status", {
    title: "Project status",
    description: "Short status of a project from its STATUS.md: phase, now, next steps and what waits on the owner.",
    inputSchema: { project },
    annotations: { readOnlyHint: true },
  }, ({ project }) => run(() => brain.projectStatus(project)));

  server.registerTool("append_decision", {
    title: "Record an owner decision",
    description: "Add a dated decision to the top of a project's DECISIONS.md. Only for decisions the OWNER made (use their words); your own proposals go to inbox_note. Never edits existing lines.",
    inputSchema: {
      project,
      decision: z.string().min(1).max(1000),
      source: z.string().max(200).optional().describe("Where it applies (file or section)"),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  }, ({ project, decision, source }) => run(() => brain.appendDecision(project, decision, source)));

  server.registerTool("log", {
    title: "Log a change",
    description: "Add a dated line to the top of the brain's log.md: who changed which page and what.",
    inputSchema: {
      who: z.string().min(1).max(60).describe("Which agent or person, e.g. 'Claude Code'"),
      page: z.string().min(1).max(200),
      what: z.string().min(1).max(1000),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  }, ({ who, page, what }) => run(() => brain.log(who, page, what)));

  server.registerTool("inbox_note", {
    title: "Leave a note in the inbox",
    description: "Create a new note in the brain's inbox for doubts, suggestions or things you inferred but could not verify. Never overwrites an existing note.",
    inputSchema: {
      title: z.string().min(1).max(200),
      body: z.string().min(1).max(20000),
      who: z.string().min(1).max(60),
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  }, ({ title, body, who }) => run(() => brain.inboxNote(title, body, who)));

  await server.connect(new StdioServerTransport());
  console.error(`cerebro-mcp ready · workspace: ${brain.root}`);
}

main();
