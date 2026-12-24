# AI 订阅 MCP

[English](README.md)

一个本地只读 MCP 服务，用于筛选 AI 订阅参考价、查看历史观察、比较套餐和估算预算。它也提供购买指南摘要和公开故障排查步骤，不连接用户账号。

## 快速开始

在 `develop/mcp` 检出目录使用 Node.js 22 或更新版本：

```sh
npm ci --ignore-scripts
npm run build
npm test
```

让客户端用 Node 可执行文件的绝对路径启动编译后的 `dist/index.js`。见 [Hermes、Claude Desktop 和 Cursor 配置](docs/installation.md)。无需 API 密钥；这是开发版本，不是已发布的软件包或托管服务。

| 工具 | 使用示例 |
| --- | --- |
| `get_subscription_prices` | 查菲律宾区 `PH`、订阅期限恰好一个月的 ChatGPT Plus 参考商品。 |
| `compare_plans` | 比较 `sc-01` 和 `sc-03`；条件不同则不排名。 |
| `get_price_history` | 查看 `sc-01` 的历史价格观察；不推断当时库存。 |
| `calculate_subscription_cost` | 每月 ¥12.34、3 个月，估算 ¥37.02；不含税费或汇兑。 |
| `get_purchase_guide` | 查询 `first-purchase-renewal` 的摘要和来源。 |
| `diagnose_subscription_error` | 查询 `card-declined` 的建议步骤和升级渠道；不判定账号实际故障。 |

[可执行参数示例](examples/tool-calls.json) · [工具和目录材料](docs/directory.md) · [数据来源](docs/data-sources.md) · [星核 AI 商城](https://www.reisun.cn/ai/products)

默认使用本地快照。可选刷新只读取两个固定公开接口。请查看原始核对时间、有效期、库存和限制；`UNKNOWN` 不代表实时有效或有货。本服务不下单、不支付、不读账号、不执行系统命令，也不访问任意文件或 URL。见 [只读边界](docs/read-only.md)。

[贡献](CONTRIBUTING.md) · [变更](CHANGELOG.md) · [安全报告](SECURITY.md)

本文档不授予许可证，也不变更源码或数据的权利状态。
