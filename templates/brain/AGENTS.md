# Brain rules (for any AI agent)

This folder is the owner's shared memory. Every AI they use reads it: Claude, Claude Code, Codex, ChatGPT, Gemini and whatever comes next. It is written for you, the agent: short, dated, and every fact says where it came from.

## 1. How to read
1. Open `INDEX.md`: one line per page, plus a table of frequent questions and the page that answers each.
2. Open only the pages you need. You do not have to read everything.
3. The live detail of each project is in its **notebook**, in the project folder: `CLAUDE.md` (compass), `GUIDE.md`, `DECISIONS.md`, `STATUS.md`, `LOG.md`. The cards in `cards/` are a short index pointing there. If a card and a notebook disagree, the notebook wins.
4. If this folder is a git repo, `git pull` before reading.

## 2. How to write
| Situation | What you do |
|---|---|
| The owner decided something about a project | Write it first in that project's `DECISIONS.md`; update its card if the summary changes |
| The owner told you something new, or you verified a fact | Edit the right page, update its `updated:` date, add a line to `log.md` |
| You have a doubt, a suggestion, something you inferred and cannot verify | Leave a note in `inbox/` (see `inbox/README.md`). Do not edit the pages |
| New project | Copy `cards/_template.md`, add its line to `INDEX.md`, note it in `log.md` |
| Something is no longer true | Correct it with a date ("(2026-03-18) moved to…"). Do not erase useful history |

When writing:
- Short sentences, no filler. Dates as YYYY-MM-DD.
- Every new fact carries its date and, if it comes from a file, its path.
- Keep what the owner decided apart from what you propose: yours goes to `inbox/`.
- Never delete pages or folders. If something is retired, mark it "retired" and say why.
- `log.md` line (newest on top): `- YYYY-MM-DD · <who> · <page> · <what changed>`

## 3. Protected pages
Only the owner, or an agent the owner explicitly asks, changes this `AGENTS.md`, `CLAUDE.md` and the structure of `INDEX.md`. Adding the line of a new page to `INDEX.md` is fine. If you think a protected page needs to change, leave a note in `inbox/`.

## 4. What never goes in here
API keys, passwords, access tokens, seed phrases or wallet keys, card or bank numbers, personal finances, health data, and other people's private data. If you see one, remove it and say so in `inbox/`. Before committing, run `python tools/privacy_check.py <this folder>`.
