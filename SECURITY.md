# Security

This is an unreleased local stdio service; no public service or support SLA is announced. See the [read-only boundary](docs/read-only.md) and [data acquisition policy](docs/data-sources.md).

Use GitHub's private vulnerability reporting for this repository **if enabled**. If that option is unavailable, request a private reporting channel from the maintainer before sharing any details. Do not post sensitive details in a public issue. Provide the affected commit, platform/Node version, observable impact and the smallest non-sensitive reproduction. Omit credentials, customer data, account details and raw logs. Do not test against production services or someone else's accounts.

Keep the default offline mode unless the operator explicitly needs public data refresh. Review the checkout and install from the lockfile. The server runs with the host user's OS permissions; MCP read-only annotations do not sandbox it.
