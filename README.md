# sistema-agentes

[![CI](https://github.com/kabalah314-ux/sistema-agentes/actions/workflows/ci.yml/badge.svg)](https://github.com/kabalah314-ux/sistema-agentes/actions/workflows/ci.yml) ![License: MIT](https://img.shields.io/badge/license-MIT-blue)

**A plain-text operating system for working with AI coding agents.** Notebooks per project, guides that get reviewed before anything is built, checklists that say how each task was verified, and a shared memory, the *brain*, that every agent (Claude Code, Codex, Cursor, Gemini…) can read and add to through an MCP server.

[Español](README.es.md) · [The method](docs/method.md) · [Why not just…?](docs/why.md) · [MCP clients](docs/clients.md)

---

## The problem
Coding agents are fast and forgetful. Every session starts from zero, one agent doesn't know what another did yesterday, and "build me X" produces *an* X, not the one you had in mind. Once you run more than a couple of projects, you spend your time re-explaining context and catching the same mistakes.

## What this is
A method I use every day to run many projects with agents, extracted into templates and small tools:

| Piece | What it does |
|---|---|
| **Project notebook** ([templates/project](templates/project)) | Five files per project: `CLAUDE.md`/`AGENTS.md` (compass), `GUIDE.md` (the plan), `DECISIONS.md` (what the owner decided, which overrides everything), `STATUS.md` (now), `LOG.md` (history) |
| **Guide → review → build** ([docs/method.md](docs/method.md)) | Nothing gets built without an approved guide. A second agent with a fresh context reviews it first; in practice that catches 10–15 real problems per guide |
| **Harness** ([templates/harness](templates/harness)) | Phase checklist; a box is ticked only when the task is *verified*, and the line says how |
| **The brain** ([templates/brain](templates/brain)) | A shared memory folder: index, project cards, dated log, inbox for agent suggestions. Facts are dated and sourced; agents add, they don't erase |
| **cerebro-mcp** ([cerebro-mcp](cerebro-mcp)) | MCP server that gives any agent the brain, with those rules enforced in code |
| **Tools** ([tools](tools)) | `notebook.py` (new project, activity, check what's missing) and `privacy_check.py` (secrets + personal data, also over git history) |
| **Hooks** ([hooks](hooks)) | Pull the brain when a session starts; privacy-check and commit when it ends |
| **Example** ([example](example)) | *Corner Café*, an invented project with a complete brain and notebook, mid-build |

## Install (about 5 minutes)
Requirements: Node 20+, Python 3.10+, git.

```bash
git clone https://github.com/kabalah314-ux/sistema-agentes.git
cd sistema-agentes/cerebro-mcp
npm ci && npm run build && npm run smoke     # "SMOKE OK" means the server works
```

Try it on the example, in Claude Code:
```bash
claude mcp add cerebro -- node /full/path/to/sistema-agentes/cerebro-mcp/dist/index.js --root /full/path/to/sistema-agentes/example
```
Then ask your agent: *"What's the status of corner-cafe, and is anything waiting on the owner?"* It will call `project_status` and find the open question about public holidays that another agent left in the inbox.

Start your own workspace:
```bash
mkdir my-work && cp -r sistema-agentes/templates/brain my-work/brain
python sistema-agentes/tools/notebook.py new my-first-project "My first project" --root my-work
python sistema-agentes/tools/notebook.py check --root my-work
```
Other clients (Codex, Claude Desktop, Cursor): see [docs/clients.md](docs/clients.md).

## cerebro-mcp tools
| Tool | What it does |
|---|---|
| `search` | Lines in any `.md` of the workspace containing all the words of the query |
| `read` | Read a note by line ranges (start with `brain/INDEX.md`) |
| `project_status` | Phase, now, next steps and "waiting on owner" from a project's `STATUS.md` |
| `append_decision` | Add a dated owner decision to the top of `DECISIONS.md` |
| `log` | Add a dated line to the top of the brain's `log.md` |
| `inbox_note` | New note in `brain/inbox/` for doubts and suggestions; never overwrites |

**Guarantees, enforced in code and covered by tests:** nothing outside the workspace (`..`, absolute paths, other drives, symlinks, junctions and `.git` are refused); writes only insert, so existing text is never changed or deleted; one writer per file at a time (lock + atomic rename), tested with 25 concurrent writers; and text that looks like a secret is refused, using the same patterns as `privacy_check.py`. The server never commits; your hooks or you do.

## Design decisions
- **Plain Markdown, not a database.** Every agent and every human can read it, diff it and fix it, and git gives you history for free.
- **Insert-only writes.** Agents are confident and sometimes wrong. If they can only add dated lines, a mistake costs one line, not a page.
- **Decisions apart from proposals.** Only the owner's decisions go in `DECISIONS.md`; an agent's ideas go to the inbox. Otherwise yesterday's suggestion becomes today's requirement.
- **"Verified" means something.** A harness box records *how* it was checked. This is the cheapest eval there is.
- **Review before build.** Reviewing a guide costs minutes; finding the same problems in code costs days.

## Limits
- `search` is plain substring matching, with no embeddings. That's enough for a few thousand notes, but not semantic.
- The brain is as good as the discipline around it; the tools help, they don't enforce good writing.
- Tested in CI on Ubuntu and Windows. macOS should work (only Node and Python are used) but isn't in CI yet.

## Author
Built by **Oscar Conesa** (Barcelona), who runs his projects with Claude Code and Codex on this system every day. More: [ooox.es/oscar](https://ooox.es/oscar).

Credits and influences: [docs/why.md](docs/why.md#credits). License: [MIT](LICENSE).
