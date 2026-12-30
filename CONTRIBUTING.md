# Contributing to Local JobAgent

Thank you for helping improve this open-source, local-first, review-first job tracker! Please read our [Code of Conduct](./CODE_OF_CONDUCT.md) and [Security Policy](./SECURITY.md) before participating.

## Core Principles
- **Zero mandatory paid APIs** — every core workflow (discovery, review-first prefill, IMAP sync, SMTP send, deterministic cover-letter drafts) must work at **$0 cost**.
- **Role-agnostic** — keep features useful for *any* profession, not hardcoded to software engineering.
- **Privacy & review first** — never log passwords, app passwords, tokens, or personal emails; never bypass CAPTCHAs or login gates; never auto-submit without explicit user opt-in.
- **Minimal dependencies** — prefer built-in Node.js modules (`node:tls`, `node:http`, `node:test`, `fetch`) whenever practical.

## Local Setup
```bash
git clone https://github.com/sdhbyf2/local-jobagent.git
cd local-jobagent
npm ci
npm start            # http://127.0.0.1:4456
npm run doctor       # optional read-only preflight check
```
Requires **Node.js 20+**. Global/`npx` runs store personal files in `~/.local-jobagent` (or `--data-dir <path>` / `JOBAGENT_DATA_DIR`), keeping `node_modules` clean.

## Workflow
1. **Pick or propose an issue:** Comment on an open issue (`good first issue` / `help wanted`) before starting so work isn't duplicated.
2. **Create a focused branch:** e.g. `feat/workable-connector`, `fix/aria-labels`, or `test/days-since-edges`. Keep PRs small and single-purpose.
3. **Commit clearly:** Use short imperative commit messages explaining *why* (e.g. `Add Polish rejection phrase fixtures`).
4. **Use fictional fixtures only:** Never commit `config/profile.json`, `.env.local`, `cv/`, `local_storage_records/`, real recruiter emails, or real phone numbers. See [AGENTS.md](./AGENTS.md) for full safety rules.
5. **Open a PR:** Fill out the pull request checklist; CI must pass on Node 20 and 22.

## Local Checks Before Opening a PR
```bash
npm run check:release
npm test
npm run test:smoke   # when changing UI, discovery, CV PDFs, or Playwright autofill
```
Syntax-check any edited script with `node --check scripts/<file>.mjs`.

## Review Expectations & Recognition
- **Maintainer response target:** ~72 hours for issues and pull requests.
- **Merge style:** Squash merge once CI is green and review notes are resolved.
- **Recognition:** Contributors with merged PRs are credited in GitHub Release notes and our repository contributor graph.

## Where to Contribute
| Area | File(s) |
| --- | --- |
| Free job-board / ATS connectors | `scripts/discover.mjs`, `tests/connectors.test.mjs` |
| Outcome & language-pack classification | `scripts/gmail-sync.mjs`, `tests/starter.test.mjs` |
| Review-first Playwright selectors | `scripts/playwright-apply.mjs`, `scripts/portal-policy.mjs` |
| Dashboard UI & accessibility | `scripts/server.mjs` |
| Preflight diagnostics & CLI | `scripts/doctor.mjs`, `scripts/cli.mjs` |
| Docs & regional guides | `README.md`, `JOB_BOARD_SUPPORT.md`, `PORTFOLIO_BUILD_GUIDE.md` |

For security vulnerabilities, **do not** open a public issue — follow [SECURITY.md](./SECURITY.md).
