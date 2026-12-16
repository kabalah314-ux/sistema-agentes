# cerebro-mcp

MCP server (stdio) that gives any AI agent a shared, insert-only, plain-text memory: the *brain* of [sistema-agentes](../README.md).

```bash
npm ci && npm run build
node dist/index.js --root /path/to/workspace     # or CEREBRO_DIR=/path/to/workspace
npm test        # unit tests: path guard, insert-only, locks, secrets
npm run smoke   # real MCP client over stdio against a copy of ../example
```

**Workspace layout** (override it with `brain.config.json` at the workspace root):
```json
{ "brain_dir": "brain", "project_dirs": ["projects"] }
```

**Tools:** `search`, `read`, `project_status`, `append_decision`, `log` and `inbox_note`. Rules and guarantees: [../README.md](../README.md#cerebro-mcp-tools) and [../SECURITY.md](../SECURITY.md). Client setup: [../docs/clients.md](../docs/clients.md).

Secret patterns are read from `../tools/patterns.json`, so keep the server inside the repo layout.
