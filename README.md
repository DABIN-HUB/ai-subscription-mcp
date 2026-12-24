# ai-subscription-mcp
星核AI商城｜只读 AI 订阅价格与套餐查询 MCP 服务 · Read-only subscription pricing MCP server

## Local stdio skeleton / 本地 stdio 骨架

Requires Node.js 22+. Install and compile from the repository root:

```sh
npm ci --ignore-scripts
npm run build
```

Launch from an MCP client as `node /absolute/path/to/dist/index.js`. Start the
compiled entry directly so stdout is reserved for MCP messages. This build
reports an empty `tools/list`; it has no pricing or diagnosis tools, resources,
prompts, or HTTP listener.

请由 MCP 客户端直接启动编译后的 `dist/index.js`。此版本仅提供本地 stdio
协议骨架，不提供价格查询、故障诊断或远程 HTTP 服务。
