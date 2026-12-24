# AI Subscription MCP

[简体中文](README.zh-CN.md)

A local, read-only MCP server for comparing AI subscription reference prices, checking previously recorded prices, and estimating a monthly budget. It also returns purchase-guide summaries and public troubleshooting steps without connecting to your account.

## Quick start

In the `develop/mcp` checkout, install Node.js 22 or newer, then run:

```sh
npm ci --ignore-scripts
npm run build
npm test
```

Point your client at the absolute `node` executable and `dist/index.js` path. See [Hermes, Claude Desktop and Cursor setup](docs/installation.md). No API key is needed. This is a development build, not a hosted endpoint or a published package.

## What you can do

| Tool | Example |
| --- | --- |
| `get_subscription_prices` | Find reference offers for ChatGPT Plus in `PH`, for exactly one month. |
| `compare_plans` | Compare `sc-01` and `sc-03`; unlike terms are not ranked. |
| `get_price_history` | Read recorded observations for `sc-01`, without assuming historical stock. |
| `calculate_subscription_cost` | Estimate ¥12.34 per month for 3 months: `3702` CNY minor units (¥37.02), excluding taxes, fees and FX. |
| `get_purchase_guide` | Read `first-purchase-renewal` and its source references. |
| `diagnose_subscription_error` | Read steps and escalation for `card-declined`; this does not confirm the cause. |

[Runnable arguments](examples/tool-calls.json) · [Tool catalog and directory draft](docs/directory.md) · [Data sources](docs/data-sources.md) · [StarCore AI store](https://www.reisun.cn/ai/products)

Bundled snapshots are the default. Optional refresh only reads the two fixed public endpoints. Compare the source timestamp, expiry, stock and restrictions; `UNKNOWN` never means current or available. The server cannot buy, pay, inspect accounts, execute commands or access arbitrary files or URLs. See [read-only boundary](docs/read-only.md).

[Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md)

This documentation does not grant a license or change the status of source or data rights.
