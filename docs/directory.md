# Directory submission draft — not submitted

**StarCore AI Subscription MCP** is a local stdio server for looking up sourced AI subscription price observations, comparing comparable plans, estimating a constant monthly budget and reading public buying or troubleshooting guidance. No account data or API key is required. It cannot run a purchase, payment, refund, account check, shell command, file request or URL proxy.

- Draft: [`server.json`](../server.json), version `0.1.0`, namespace proposal `io.github.dabin-hub/ai-subscription-mcp`.
- Install from the development checkout: [client setup](installation.md). No npm package, remote MCP endpoint, release tag or prebuilt installer is advertised.
- Schema: [official MCP Registry Server JSON Schema, 2025-12-11](https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json). Local schema validation passed; registry submission, namespace ownership validation and directory acceptance were not performed. See [official Registry publishing requirements](https://github.com/modelcontextprotocol/registry/blob/main/docs/reference/server-json/official-registry-requirements.md).

## Tool listing and sample calls

Use [`tool-calls.json`](../examples/tool-calls.json) as `tools/call` parameters, one object per call. With the default bundled data:

| Tool | Use | Example result |
| --- | --- | --- |
| `get_subscription_prices` | Filter catalog by offer/product/plan/region/terms/price | `sc-01`: `11024` CNY minor units, reference only |
| `compare_plans` | Compare 2–10 distinct offers without ranking mismatched terms | `sc-01` and `sc-03`: `comparable: false` |
| `get_price_history` | Read recorded observations, not historical stock | `sc-01`: `11024` at `2026-12-22T00:52:27.841Z` |
| `calculate_subscription_cost` | Estimate a constant monthly CNY charge | ¥12.34 × 3 → `3702` minor units |
| `get_purchase_guide` | Return public guide summaries and evidence | `first-purchase-renewal` |
| `diagnose_subscription_error` | Look up reviewed symptom guidance and escalation | `card-declined` → `payment`; not a confirmed account diagnosis |

[Data provenance](data-sources.md) records the source pins, not live checkout prices. A remote HTTP transport would require a separate design, safety review, hosting approval and observed acceptance; no listener is implemented or started by this draft.
