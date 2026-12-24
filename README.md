# ai-subscription-mcp
星核AI商城｜只读 AI 订阅价格与套餐查询 MCP 服务 · Read-only subscription pricing MCP server

## Local stdio / 本地 stdio

Requires Node.js 22+. Install and compile from the repository root:

```sh
npm ci --ignore-scripts
npm run build
```

Launch from an MCP client as `node /absolute/path/to/dist/index.js`. Start the
compiled entry directly so stdout is reserved for MCP messages. Six read-only
tools cover prices, plan comparisons, price history, cost estimates, purchase
guides, and public troubleshooting. See [client setup](docs/installation.md)
and [data provenance](docs/data-sources.md).

请由 MCP 客户端直接启动编译后的 `dist/index.js`。本版本没有远程 HTTP 服务，
不会读取账号或执行交易。价格是参考数据，不是实时结算报价。
