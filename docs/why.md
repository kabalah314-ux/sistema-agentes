# Why not just…?

### …use the agent's built-in memory?
Claude, ChatGPT and Codex each have their own memory, and each keeps it to itself. If you use more than one agent, none of them knows what the others learned, and you can't easily see, diff or correct what they remember. The brain is a folder of Markdown you own: every agent reads the same thing, and git shows who changed what and when.

### …use an existing memory MCP server?
There are good ones (knowledge graphs, vector stores). They answer "what do I know about X?". This project is about **how work is run**: which decision is the owner's and which is a proposal, what the current phase is, what waits on a human, what was verified and how. The data model is the method (notebooks, decisions, inbox), and the server enforces its rules: insert-only, dated, no secrets, nothing outside the workspace. Semantic search could be added on top; it isn't the point.

### …put everything in one big CLAUDE.md?
It works for one project and one agent. With several projects, a single file mixes "now" with history and decisions with guesses, and it grows until agents skim it. Splitting by question (what is it / what's the plan / what was decided / where are we / what happened) keeps the file an agent reads first under one screen.

### …skip the guide and iterate in code?
For small things, do. For anything with several parts, a reviewed guide is the cheapest place to find mistakes: the independent review of a guide typically finds 10–15 real problems (security holes, contradictions, things that can't work as described) before a line of code exists.

## Credits
- The `AGENTS.md` convention is shared across coding agents. `CLAUDE.md` follows Claude Code's memory files.
- The [Model Context Protocol](https://modelcontextprotocol.io) and its official TypeScript SDK.
- *Everything Claude Code* by Affaan Mustafa (MIT) is a set of agent and skill packs I use alongside this system. It is not included here.
