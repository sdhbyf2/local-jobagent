# Changelog

Notable changes to **Local JobAgent**. Dates are in UTC (`YYYY-MM-DD`).

## [v1.4.13] - 2027-01-01

### Fixed
- **Hardened `buildMimeEmail()`** to RFC 2047 encode non-ASCII display names, truncate CR/LF in `From`/`To` headers instead of concatenating, and normalize attachment filenames with basename stripping, ASCII fallback, and RFC 2231 `filename*` (#40) — thanks **@APplays-dev**!

### Added
- **Italian email outcome classification** with sentence-level receipt and conditional guards so informational emails do not flip active applications (#39) — thanks **@Enrilefty**!
- **`--open` CLI flag** to open the dashboard in your default browser after binding (non-fatal warning if launching fails), plus invalid `--port` CLI tests (#38) — thanks **@Michelle632**!
- **Optional OAuth `state` parameter** support in `buildGoogleAuthUrl()` while keeping the existing two-argument URL unchanged (#34) — thanks **@Michelle632**!
- **`Remote (Worldwide)` & `Remote - Worldwide` parsing** in `isIndiaEligible()` while keeping plain `Remote` and exclusions blocked (#35) — thanks **@Michelle632**!

### Tests
- Direct offline unit tests for `scripts/portal-policy.mjs` covering Greenhouse/Ashby/Lever/lookalike/unsafe URLs, `manualJobBoard()`, and `isAshbyFormRead()` (#36) — thanks **@sar-kaar**!
- Offline tests for nested/malformed JSON in `extractJsonBlock()` and fictional non-tech roles in `buildDeterministicPrep()` (#37) — thanks **@Michelle632**!
- Offline `buildMimeEmail()` edge-case test suite in `tests/email-apply.test.mjs` (#40) — thanks **@APplays-dev**!

## [v1.4.12] - 2026-12-30

### Added
- **Portable JSON tracker backup & preview-first import** (`GET /api/backup`, `POST /api/import`, Settings UI) with strict field allowlisting, `10 MiB` cap, strict tracker loading, and duplicate detection (#30) — thanks **@Enrilefty**!
- **Dashboard port probe in `doctor`** warning (without failing) when `127.0.0.1:<port>` is already in use, with `--port 4457` / `JOB_COPILOT_PORT=4457` guidance (#10) — thanks **@Fr0styBox**!

### Tests
- Deterministic fixed-clock `daysSince()` boundary & offset tests, `normalizeCompany()` suffix checks, and `APPLIED_STATUSES` coverage (#11) — thanks **@CalibratedGhosts**!
- Offline calendar sync helper tests covering terminal vs. action statuses, 6-day follow-up boundary, offsets, and Google consent URL scope/redirects (#29) — thanks **@Michelle632**!
- Offline discovery tests for `isIndiaEligible()`, `extractUkCity()`, `isUkSearch()`, and `slugifyQuery()` (#31) — thanks **@Michelle632**!

### Maintenance
- Updated CI GitHub Actions (`actions/checkout@v7`, `actions/setup-node@v7`) via Dependabot (#9).
- Opened follow-up issues for OAuth `state` parameter support (#32) and `Remote (Worldwide)` parsing (#33).

## [v1.4.11] - 2026-12-30
- Safe global/`npx` data directory (`JOBAGENT_DATA_DIR`, `--data-dir`, automatic `~/.local-jobagent` when installed inside `node_modules`) (#2).
- Added `CODE_OF_CONDUCT.md`, `.github/pull_request_template.md`, `.github/dependabot.yml`, expanded `CONTRIBUTING.md`, and `package.json` metadata (#2).

## [v1.4.10] - 2026-12-29
- Rebuilt `README.md` with 30-second Quick Start, Mermaid workflow diagram, review-first safety overview, side-by-side screenshots, Docs Hub, and Roadmap.
- Added `scripts/cli.mjs` (`bin` entry), `start-windows.bat`, `start.command`, `scripts/build-release.mjs`, dismissible in-app star prompt, and portfolio URL label matching.
- Updated `PORTFOLIO_BUILD_GUIDE.md` branding and anonymized test fixture.

## [v1.4.9] - 2026-12-29
- Attach approved tailored PDF CVs during review-first `Auto-Fill`.

## [v1.4.8] - 2026-12-29
- Hardened job connectors and public privacy checks.

## [v1.4.7] - 2026-12-29
- Kept tailored CV content grounded strictly in verified profile facts.
