# Connecting MCP clients

Build the server first: `cd cerebro-mcp && npm ci && npm run build`.
In every example, replace the two paths with full paths on your machine. On Windows, use forward slashes or escaped backslashes inside JSON and TOML.

The workspace can also be given with the `CEREBRO_DIR` environment variable instead of `--root`.

## Claude Code — tested
```bash
claude mcp add cerebro -- node /path/to/sistema-agentes/cerebro-mcp/dist/index.js --root /path/to/workspace
claude mcp list        # "cerebro … ✓ Connected"
```
Add `--scope user` to have it in every project.

## Codex CLI
`~/.codex/config.toml`:
```toml
[mcp_servers.cerebro]
command = "node"
args = ["/path/to/sistema-agentes/cerebro-mcp/dist/index.js", "--root", "/path/to/workspace"]
```

## Claude Desktop
`claude_desktop_config.json` (Settings → Developer → Edit config):
```json
{
  "mcpServers": {
    "cerebro": {
      "command": "node",
      "args": ["/path/to/sistema-agentes/cerebro-mcp/dist/index.js", "--root", "/path/to/workspace"]
    }
  }
}
```

## Cursor
`.cursor/mcp.json` in your project, with the same JSON as Claude Desktop.

## Check it works without any client
`npm run smoke` starts the server, connects the official MCP client over stdio, calls the tools on a copy of the example and prints `SMOKE OK`.
