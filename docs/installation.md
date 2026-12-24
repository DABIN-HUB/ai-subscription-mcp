# Install and verify a local MCP server

From the repository checkout on `develop/mcp`, with Node.js 22 or newer:

```sh
npm ci --ignore-scripts
npm run build
```

Use the **absolute** paths to `node` (`node.exe` on Windows) and your compiled `dist/index.js`. Replace both sample paths; do not use the examples as-is. Keep `dist/data/` and `node_modules/` alongside the build in the checkout. Launch the compiled script directly, not through `npm run`, so stdout contains only MCP messages. The server accepts no API key. The examples explicitly select offline data.

| Client | Configuration example | How to apply and verify |
| --- | --- | --- |
| Hermes Agent | [hermes.yaml](../examples/hermes.yaml) | Use the `mcp_servers.ai_subscription` entry in your active Hermes profile; preserve its existing servers. After applying it, run `hermes mcp test ai_subscription` to check discovery. In a new or reloaded session ask for the cost estimate below. [Hermes MCP guide](https://hermesagent.com/docs/guides/use-mcp-with-hermes). |
| Claude Desktop | [claude-desktop.json](../examples/claude-desktop.json) | Use Settings → Developer → Edit Config; merge the `mcpServers` entry. Fully quit and reopen, then look for `ai_subscription` under connectors and try the estimate. [Official MCP guide for Claude Desktop](https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers). |
| Cursor | [cursor.json](../examples/cursor.json) | Merge the `mcpServers` entry in `.cursor/mcp.json` for your project or `~/.cursor/mcp.json` for your user. Confirm six tools appear, then try the estimate. [Cursor MCP guide](https://cursor.com/guides/coding-agent-mcp). |

For a smoke call, invoke `calculate_subscription_cost` with `{"monthlyCny":"12.34","months":3}`. Expect `ESTIMATE`, `currency: CNY`, and `totalMinor: 3702` (¥37.02); no tax, fee or FX is applied. If the connection fails, check the two absolute paths, the installed Node version, and that the build succeeded. Use client stderr/logs for diagnosis; don't paste credentials or logs into the server.

**Verification scope:** The config shapes were checked against the linked official guides. Each example's parsed `command`, `args`, and offline environment was rehearsed using local absolute path substitutions against the built server on Windows (Node.js 26.12.1, npm 11.20.0 and MCP SDK 2.6.0). Each run negotiated stdio, listed six tools, returned the estimate, and exited cleanly on EOF. This is not a Hermes, Claude Desktop, or Cursor application-level activation or acceptance test.
