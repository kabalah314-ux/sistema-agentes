# The method

How one person runs many projects with coding agents (Claude Code, Codex…) without losing the thread, repeating mistakes or getting surprised by what the agent built.

## The problem it solves
Agents are fast and forgetful. Each session starts from zero, different agents don't know what the others did, and "build me X" produces *an* X, not the one you meant. The fixes below are boring on purpose: plain text files, one job each, that any agent can read.

## 1. A notebook per project
Every project folder has five files. Each answers one question:

| File | Question it answers | Who writes it |
|---|---|---|
| `CLAUDE.md` / `AGENTS.md` | What is this and what do I read first? (one screen) | agent, kept current |
| `GUIDE.md` | What are we building, how, in what phases? | agent drafts, **owner approves** |
| `DECISIONS.md` | What did the owner decide? (overrides everything) | agent, in the owner's words, dated |
| `STATUS.md` | Where are we *now*, what's next, what waits on the owner? | agent, every session |
| `LOG.md` | What happened in each session? | agent, every session |

Splitting "now" (`STATUS`) from "history" (`LOG`) keeps the file an agent reads first short. Splitting "decided" (`DECISIONS`) from "proposed" stops an agent from treating its own earlier suggestion as a requirement.

## 2. Phases, and nothing without an approved guide
Idea → Shape → Build → Launch. A project does not enter Build until its guide is approved.

For anything with several moving parts, three steps, in order:
1. **Full guide first.** Every section specified, edge cases included, so the parts fit together *before* any code exists.
2. **Independent review.** A second agent with a fresh context reads the guide (and the real files it depends on) looking for gaps, contradictions and security holes. Findings and fixes go into the guide's section 7 and the version goes up. In practice this catches 10–15 real problems per guide.
3. **Build without stopping**, ticking a checklist.

## 3. The harness
`HARNESS.md` turns the guide into a checklist, one section per phase. A box is ticked only when the task is **done and verified**, and the line says how (test name, command, URL). Agents don't start phase N+1 with a box open in phase N. A "Found while building" section collects what the guide got wrong, which feeds the next version.

## 4. The brain: memory shared by all your agents
A folder (ideally a private git repo) every agent reads:
- `AGENTS.md`: the rules for reading and writing it.
- `INDEX.md`: one line per page.
- `cards/`: one short card per project, pointing to its notebook.
- `log.md`: what changed, newest on top.
- `inbox/`: where agents leave doubts and suggestions instead of editing pages.

Two rules keep it trustworthy: **every fact is dated and sourced**, and **agents add, they don't erase**. A wrong fact is corrected with a dated line, not deleted. Anything an agent infers but can't verify goes to the inbox, where the owner decides.

`cerebro-mcp` exposes the brain to any MCP-capable agent with tools that enforce exactly those rules: search and read, insert-only writes, no paths outside the workspace, and no secrets.

## 5. Factories vs projects
Some work repeats: a video per week, a website per client. That is a **factory**: a `METHOD.md` with fixed steps and explicit stop points (🛑 in the original, "owner checkpoint" here) where the agent must wait for a yes. Everything else is a **project** with a guide. Knowing which one you're in changes how much freedom the agent has.

## 6. What the owner always decides
Money, deleting important work, irreversible production changes, destructive git, credentials, and anything published or sent in the owner's name. Agents propose; the owner says yes. Everything else, agents just do and report.
