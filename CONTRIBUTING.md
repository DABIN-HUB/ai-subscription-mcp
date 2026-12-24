# Contributing

Start from the current `develop/mcp` checkout. Keep changes scoped to the MCP repository and include the smallest reproducible test for any behavior change. Do not add credentials, account or order details, generated `dist/`, local config, or raw logs to Git.

```sh
npm ci --ignore-scripts
npm test
```

The suite builds TypeScript and runs offline tests with Node's test runner. For a focused rerun after building, run `node --test tests/tools.test.mjs`. See [test coverage and limits](docs/testing.md).

For a data refresh, replace public inputs only from the reviewed upstream revision and record each exact source locator and SHA-256 in [data sources](docs/data-sources.md). Validate matching catalog/history records, preserve original timestamps and unknowns, and replay the [examples](examples/tool-calls.json). A fresh download does not make quoted prices live. Keep the [read-only boundary](docs/read-only.md) intact; do not add general file access, URL input, account integration or transaction workflows.

Document user-visible changes under `Unreleased` in the [changelog](CHANGELOG.md). Report a suspected vulnerability privately as described in [SECURITY.md](SECURITY.md), not in a public issue.
