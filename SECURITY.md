# Security

## What cerebro-mcp protects against
- **Escaping the workspace:** `..`, absolute paths, other drives, symlinks and junctions are refused, and the final path is checked with `realpath`.
- **Losing data:** writes only insert lines or create new files. There is no tool that edits or deletes.
- **Lost updates when several agents write at once:** a per-file lock plus atomic rename.
- **Secrets in memory:** text matching the patterns in `tools/patterns.json` is refused before it is written.

## What it does not protect against
- An agent writing wrong or misleading text. Review the log and the inbox; git history lets you revert.
- Anyone who can already read your workspace folder. The server adds no encryption.
- Secrets in formats the patterns don't know. Run `tools/privacy_check.py` before you publish anything.

## Reporting a problem
Please open a private security advisory on GitHub (Security → Report a vulnerability) on `kabalah314-ux/sistema-agentes` instead of a public issue.
