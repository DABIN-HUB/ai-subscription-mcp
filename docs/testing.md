# Local verification

From a clean checkout, run `npm ci --ignore-scripts` followed by `npm test`. The latter compiles and runs all `tests/*.test.mjs` cases. Test subprocesses run from outside the checkout using the compiled entry's absolute path; do not replace that probe with a source-only import.

- [`tools.test.mjs`](../tests/tools.test.mjs) invokes all six tools over both stdio revisions, plus invalid filters, unknown records and invalid or boundary estimates.
- [`evidence.test.mjs`](../tests/evidence.test.mjs) checks provenance, expiry and distinctions between unknown and not applicable.
- [`source.test.mjs`](../tests/source.test.mjs) injects controlled HTTP responses and clock values into the real acquisition/cache logic to test timeouts, rejection, staleness and fallback. No production endpoint is contacted.
- [`security.test.mjs`](../tests/security.test.mjs) enumerates the allowed surface and exercises denials, closed schemas and argument bounds over stdio.
- [`directory.test.mjs`](../tests/directory.test.mjs) reads the actual directory examples and calls each against the built entry.

See [installation](installation.md) for the separate client configuration rehearsal. The automated suite does not establish real-client activation, production upstream compatibility, directory admission or remote HTTP readiness.
