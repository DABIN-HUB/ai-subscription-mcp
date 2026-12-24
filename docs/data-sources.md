# Pinned data sources

| Asset | Upstream pin | SHA-256 of bundled bytes |
| --- | --- | --- |
| `catalog.json` | Website T15 `47e2564a66fe3d46e504e6488ab9867eaa221673`, `/ai-catalog.json`, verified local build | `8b2e90122aa2d09e19201265df8159df295d818b70e724436450cbfdc316d979` |
| `history.json` | Same T15 build, `/ai/data/history/prices.json` | `608fc498f426b3a1a71f94162331c25ecc766313119a5ff62073fbae118cd265` |
| `guides.json` | Website `f0c3a2378b8cfbeef6524530712cbf5a1c23012d`, six reviewed, public guide frontmatters; each row identifies its original blob by path and SHA-256 | `2ec47d27b1ece5e58878bbc08767078db78dbf4d480f09b63e88130cb4cbc335` |
| `diagnosis.json` | Website T37 `6838c99890b7370ca97a21e9730a4825707369e1`, allowlisted projection of `src/data/catalog/troubleshooting.ts` (Git blob `616d210303d10e165337cc780907299f40b62f05`, raw SHA-256 `60851b483548fd1f99cdada2679ad002b4e0ca616bfd2b7713455af6db65f774`), 30 rules/10 categories | `db9e23cb3aa485f78a099777c6a1529b27e2346942f82cf96590a80875f583fc` |
| `cost.ts` | Calculator T26 `1cd0cb172d5d5b7b476ff3eb6735f0b2ca19ee47`, `src/cost.ts` verbatim | `c540889c2adfecfacf09a0a1b9c259751d7c86e9a6366e8e5166347e73a00ee4` |

`src/data` contains only public reference material. A source timestamp is an observation, guide update, or documented review date, never a server fetch/build time or proof of present pricing. Historical observations do not establish past or current stock. The calculator estimates at a user-supplied constant rate, not a quotation; diagnosis gives possible causes and human escalation, not an account assessment. Source and guide URLs are references, not transaction endpoints used by the server.

The default is `BUNDLED_OFFLINE` (no network). An operator can set `AI_SUBSCRIPTION_MCP_PUBLIC_DATA=1` in the child environment to read only the fixed public HTTPS catalog and history URLs listed above. Both must pass the v1 subset and consistency checks. The reader denies redirects, sends no account credentials, and limits each response to 512 KiB and the pair to a three-second deadline. The in-memory cache is fresh for five minutes; after failure, the previous valid pair is usable for at most 24 hours from acquisition (`STALE_PUBLIC_CACHE`), otherwise the bundled pair is used (`BUNDLED_FALLBACK`). Failures are retried no more frequently than every 30 seconds. `PUBLIC_FETCH` and `PUBLIC_CACHE` describe delivery from an upstream public dataset, not a real-time price. `acquiredAt` is separate from `verifiedAt`; neither download nor fallback changes a source timestamp.
