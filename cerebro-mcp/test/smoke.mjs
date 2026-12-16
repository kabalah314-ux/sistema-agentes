// Smoke test: start the real server over stdio, talk to it with the official MCP client.
// Uses a copy of ../example (the Corner Café workspace) so the example itself is never modified.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const example = path.resolve(here, "..", "..", "example");
const root = await fs.mkdtemp(path.join(os.tmpdir(), "cerebro-smoke-"));
await fs.cp(example, root, { recursive: true });

const fail = (msg) => { console.error(`SMOKE FAIL: ${msg}`); process.exit(1); };
const text = (r) => r.content.map((c) => c.text).join("\n");

const client = new Client({ name: "smoke", version: "1.0.0" });
await client.connect(new StdioClientTransport({
  command: process.execPath,
  args: [path.resolve(here, "..", "dist", "index.js"), "--root", root],
}));

const tools = (await client.listTools()).tools.map((t) => t.name).sort();
const expected = ["append_decision", "inbox_note", "log", "project_status", "read", "search"];
if (JSON.stringify(tools) !== JSON.stringify(expected)) fail(`tools: ${tools}`);

const status = text(await client.callTool({ name: "project_status", arguments: { project: "corner-cafe" } }));
if (!/Phase:/.test(status)) fail(`project_status: ${status}`);

const found = text(await client.callTool({ name: "search", arguments: { query: "booking" } }));
if (found === "No matches.") fail("search found nothing");

const added = await client.callTool({ name: "append_decision", arguments: { project: "corner-cafe", decision: "Smoke test decision" } });
if (added.isError) fail(text(added));
const decisions = await fs.readFile(path.join(root, "projects", "corner-cafe", "DECISIONS.md"), "utf8");
if (!decisions.includes("Smoke test decision")) fail("decision not written");

const escape = await client.callTool({ name: "read", arguments: { path: "../../etc/passwd" } });
if (!escape.isError) fail("path escape was not refused");

await client.close();
await fs.rm(root, { recursive: true, force: true });
console.log(`SMOKE OK · ${tools.length} tools · status, search, write and path guard work`);
