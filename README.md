# Local JobAgent

[![CI](https://github.com/sdhbyf2/local-jobagent/actions/workflows/ci.yml/badge.svg)](https://github.com/sdhbyf2/local-jobagent/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-v1.4.13-c9b58d.svg)](https://github.com/sdhbyf2/local-jobagent/releases)
[![Stars](https://img.shields.io/github/stars/sdhbyf2/local-jobagent?style=social)](https://github.com/sdhbyf2/local-jobagent/stargazers)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Local-First](https://img.shields.io/badge/Local--First-%240%20Cost-22c55e.svg)](#why-local-jobagent)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](./LICENSE)

**The $0, local-first, review-first job search tracker** — discover matching roles, generate grounded tailored PDF CVs, prefill employer forms with Playwright, send approved CV emails via SMTP, and sync Gmail/IMAP outcomes & calendars.

Works for **any profession** (engineering, operations, finance, healthcare, design, sales, education, retail, trades, warehouse, driving, hospitality & care). **No cloud database. No mandatory paid AI. No Docker required** (optional Compose included). **Everything stays on your machine.**

[Quick Start](#30-second-quick-start) · [How It Works](#how-it-works) · [Why This?](#why-local-jobagent) · [Coverage](#regional--profession-coverage) · [Docs Hub](#documentation-hub) · [Roadmap](#roadmap)

![Local JobAgent — Live Walkthrough (fictional sample data)](./docs/demo.gif)

<sub><em>Walkthrough recorded on v1.3.2 with fictional sample data. v1.4.13 adds MIME email hardening, Italian outcome classification, the CLI `--open` flag, optional OAuth `state`, `Remote (Worldwide)` matching, and expanded offline tests (56 passing).</em> If this saves you time, please <a href="https://github.com/sdhbyf2/local-jobagent"><strong>star the repo</strong></a> so more job seekers find it.</sub>

---

## 30-Second Quick Start

Requires **Node.js 20+** and **Google Chrome** (or run `npx playwright install chromium` after installing).

```bash
git clone https://github.com/sdhbyf2/local-jobagent.git
cd local-jobagent
npm ci
npm start
```

Open **http://127.0.0.1:4456**, go to **My Profile → Edit Profile**, add your details (including your **Portfolio URL** if you have one), and drop your CV PDF into `cv/`.

> **No Git / one-click launchers:** Download the [latest Release ZIP](https://github.com/sdhbyf2/local-jobagent/releases), extract it, and double-click **`start-windows.bat`** (Windows) or **`start.command`** (macOS/Linux) — it checks Node 20+, runs `npm ci` on first launch, and starts the dashboard.

### Move or back up the tracker

In **Settings → Tracker backup**, choose **Export Backup**. Keep the JSON file private. It can contain recruiter contact details, outcome messages and notes. On the destination installation, choose **Import Backup**, select the file and review the counts before confirming.

The import adds jobs in file order and keeps existing rows. A matching ID or nonempty application URL counts as a duplicate, including repeats within the file. Invalid rows reject the whole import. The file contains portable job records only. Profile, CV files and approvals, provider settings, sent log and calendar sync IDs stay on the original installation.

For local scripts, `GET /api/backup` downloads a version 1 JSON object with a `jobs` array (10 MiB limit). POST the same JSON with `Content-Type: application/json` to `/api/import` for a read-only preview. Use `/api/import?dryRun=false` to validate again and add the jobs. Both return `added` and `duplicates` counts.

---

## How It Works

```mermaid
flowchart LR
    A["Discover / Clip<br/>(UK · India · Global · ATS)"] --> B["Score & Tailor<br/>(Offline $0 or BYO AI)"]
    B --> C["Review & Approve<br/>(Per-Job PDF CV Gate)"]
    C --> D["Prefill / Email<br/>(Playwright or SMTP)"]
    D --> E["Sync & Follow Up<br/>(IMAP · Calendar · Insights)"]
```

### Review-First Safety by Design
- **You stay in control:** Pauses at CAPTCHAs, sign-ins, and unknown screening answers — never bypasses anti-bot gates.
- **Per-job CV approval:** Regenerating a tailored PDF resets its approval; Auto-Fill verifies the exact SHA-256 hash before attaching.
- **Opt-in Auto-Apply:** Disabled by default. Only submits on exact HTTPS origins listed in `AUTO_APPLY_ORIGINS`, with an approved CV and explicit confirmation.
- **Opt-in Cloud AI:** Local deterministic engine runs at **$0**; cloud drafting requires `ALLOW_CLOUD_AI=true`.
- **Loopback-only & zero telemetry:** Binds to `127.0.0.1:4456`. Personal files (`config/profile.json`, `.env.local`, `cv/`, `local_storage_records/`) stay gitignored on your disk.

---

## Why Local JobAgent?

| Capability | Spreadsheets | SaaS Trackers | Local JobAgent |
| --- | :---: | :---: | :---: |
| 100% local & private (zero cloud DB / tracking) | Yes | No | **Yes** |
| Zero-dependency IMAP outcome sync (interviews, bounces, rejections) | No | Paid | **Yes** |
| Zero-dependency SMTP email apply with CV attachment | No | No | **Yes** |
| Playwright browser autofill + approved CV attachment (pauses at CAPTCHAs) | No | Limited | **Yes (review-first)** |
| Multi-board discovery (Reed UK, NHS, Adzuna, RSS, Remotive, Arbeitnow, Himalayas, ATS) | No | Paid | **Yes** |
| Grounded tailored PDF CVs per job + batch generation (up to 10) | No | Paid | **Yes (local)** |
| Cover letters, screening Q&A & interview prep (`$0` offline or BYO AI) | No | Paid | **Yes** |
| Deprecation-proof AI routing (`fast`/`strong` tiers, live `/models`, `404`/`429` cooldown) | No | No | **Yes** |
| Chrome MV3 **Save Job** clipper + Calendar sync (Google / CalDAV / `.ics`) | No | Paid | **Yes** |

---

## Screenshots

<table>
  <tr>
    <td align="center" width="68%"><img src="./docs/preview-desktop.png" alt="Local JobAgent Desktop Dashboard" /><br/><sub><strong>Desktop Dashboard</strong> — KPIs, filters &amp; inline drawers</sub></td>
    <td align="center" width="32%"><img src="./docs/preview-mobile.png" width="240" alt="Local JobAgent Mobile Layout" /><br/><sub><strong>Mobile Card View</strong> — responsive out of the box</sub></td>
  </tr>
</table>

---

## Regional & Profession Coverage

| Region / Track | Discovery Sources | Application Mode |
| --- | --- | --- |
| **UK (white-collar, blue-collar, trades, NHS & care)** | **Reed UK**, **NHS Jobs UK** *(zero API keys)*, Adzuna UK, Custom RSS, ATS | Direct SMTP preview/send, Playwright review-first prefill, Manual |
| **India** | **Adzuna India** (`ADZUNA_COUNTRY=in`), employer Greenhouse/Lever/Ashby (`preferences.atsBoards`), Custom RSS, India-only location filter | Grounded per-job CVs + manual/hosted prefill (Naukri, Foundit, Shine, Apna, Internshala, LinkedIn/Indeed India via **Add Job** / clipper) |
| **Global & Remote** | Remotive, Arbeitnow, Himalayas, Adzuna global, Google Alerts RSS, Greenhouse/Lever/Ashby | Direct SMTP, review-first Playwright prefill, Manual |

Full matrix & caveats: [`JOB_BOARD_SUPPORT.md`](./JOB_BOARD_SUPPORT.md).

---

## Setup, CLI & Deep Dives

<details>
<summary><strong>Detailed Setup (Profile, Master CV, Portfolio URL &amp; Gmail App Password)</strong></summary>

1. **Master CV &amp; Profile:** Place your CV PDF in `cv/` (e.g. `cv/Alex_Rivera_CV.pdf`). Edit **My Profile** in the dashboard, or copy `config/profile.example.json` to `config/profile.json`. Set `links.portfolio` with a full `https://` URL — it will automatically appear on tailored PDF CVs and autofill `"Portfolio URL"`, `"Personal website"`, and `"Website"` form fields.
   - **No portfolio yet?** Build a free, zero-backend, light-first static portfolio with [`PORTFOLIO_BUILD_GUIDE.md`](./PORTFOLIO_BUILD_GUIDE.md) and [`config/portfolio.template.json`](./config/portfolio.template.json), deploy on Vercel/Netlify/GitHub Pages, and paste the live URL into `links.portfolio`.
2. **Optional Gmail / IMAP Sync:**
   - Copy `.env.example` to `.env.local`.
   - Enable Google **2-Step Verification**, create a **16-character App Password** at `myaccount.google.com/apppasswords` (no spaces), and set `GMAIL_USER` + `GMAIL_APP_PASSWORD` (SMTP requires implicit TLS, typically port `465`; Outlook.com OAuth2 is unsupported).
   - Verify safely (read-only): `npm run sync-emails:dry`.
   - Italian messages can mark an application as received, declined, closed, or invited to interview. A conditional mention of a possible interview alone does not count as an invitation.
3. **India-only &amp; CTC:** In **My Profile**, set an Indian city, country-code phone, `Current CTC` / `Expected CTC` (with currency &amp; period, e.g. `INR 18 LPA`), and check **India-only discovery**.

</details>

<details>
<summary><strong>Dashboard Tabs (6 Tabs)</strong></summary>

| Tab | What You Do There |
| --- | --- |
| **Applied Roles** | KPI filters (`Action Needed`, `Follow-Up Due`, `Interview`, `Assessment`, `Offer`, `Closed / On Hold`, `Email Bounced`), follow-up drafts (`7d`/`14d`), Calendar `.ics`/sync, email evidence, CSV export |
| **Ready Queue** | **Run Discovery**, batch **Generate CVs (up to 10)**, **Open CV PDF → Approve CV**, **Cover Letter & Email**, **Auto-Fill in Chrome**, **Auto-Apply** (opt-in allowlist only) |
| **Insights** | Response rates &amp; interview conversion by job board and matched keyword |
| **Add Job** | Log any local, blue-collar, shift, or external board job with optional contact email &amp; JD |
| **My Profile** | Contact info, **Portfolio URL**, licences (`CSCS`, Forklift, DBS, SIA, First Aid), shifts, right-to-work, CTC, RSS feeds &amp; screening answers |
| **Settings** | Tracker backup and import, read-only `.env.local` status, **Test IMAP Connection**, IMAP/SMTP presets (Gmail/Yahoo/Fastmail), **Save Job** bookmarklet &amp; **AI Routing** (`/models`, warnings, 1-click swap) |

</details>

<details>
<summary><strong>CLI Commands</strong></summary>

| Command | Purpose |
| --- | --- |
| `npm start` *(or `node scripts/cli.mjs --port 4456`)* | Start the local dashboard on `http://127.0.0.1:4456` |
| `npm run doctor` *(or `node scripts/cli.mjs --doctor`)* | Read-only preflight check (zero secrets printed) |
| `npm run discover` | Pull matching roles across configured sources |
| `npm run tailor` | Test offline/AI match scoring &amp; cover letter drafts |
| `npm run email-apply` | Preview (`--dry-run`) or send (`--confirm`) with `--attachment master\|tailored` |
| `npm run sync-emails` / `:dry` | Scan IMAP for outcome updates (dry run is read-only) |
| `npm run sync-calendar` / `:dry` | Sync Interviews, Assessments, Offers &amp; Follow-Ups |
| `npm run check:release` | Verify zero private files or credentials are tracked by Git |
| `npm test` · `npm run test:smoke` | Run unit tests and isolated Playwright end-to-end smoke test |
| `npm run build:release` | Build a clean `local-jobagent-v<version>.zip` from `HEAD` via `git archive` |

</details>

<details>
<summary><strong>Troubleshooting</strong></summary>

| Issue | Fix |
| --- | --- |
| `EADDRINUSE: 127.0.0.1:4456` | Server is already running, or set `JOB_COPILOT_PORT=4457` in `.env.local` (or `--port 4457`). |
| `IMAP ... NO` / login error | Confirm 2-Step Verification is ON and use a 16-char **App Password** with no spaces. |
| `Master CV not found` | Put your PDF in `cv/` and match `cv.masterFile` in `config/profile.json`. |
| Playwright cannot launch Chrome | Install Google Chrome or run `npx playwright install chromium`. |
| `Run Discovery` returns 0 jobs | Check `searchKeywords`, broaden `searchLocation` / `excludeKeywords`, or add RSS/Adzuna. |
| Prefill pauses at CAPTCHA / sign-in | Intentional — solve manually in the open tab and submit yourself. |

</details>

<details>
<summary><strong>Optional Chrome Extension (MV3) &amp; Docker Compose</strong></summary>

- **Chrome Extension ([`extension/`](./extension/README.md)):** `chrome://extensions/` → **Developer mode** → **Load unpacked** → select `extension/`. Clips title, URL, selected JD, and `mailto:` into a local **Add Job** preview.
- **Docker (`docker-compose.yml`):** `docker compose up -d --build` (binds to `127.0.0.1:4456` for dashboard, discovery, drafting, SMTP, IMAP &amp; AI routing). For Playwright Chrome autofill &amp; tailored PDF rendering, run `npm start` directly on your machine.

</details>

---

## Documentation Hub

| Guide | What It Covers |
| --- | --- |
| [`JOB_BOARD_SUPPORT.md`](./JOB_BOARD_SUPPORT.md) | Native connectors, hosted prefill vs. manual-only boards (incl. India) |
| [`PORTFOLIO_BUILD_GUIDE.md`](./PORTFOLIO_BUILD_GUIDE.md) | Build &amp; deploy a matching zero-backend static portfolio ([template JSON](./config/portfolio.template.json)) |
| [`MOBILE_AND_FREE_AI_GUIDE.md`](./MOBILE_AND_FREE_AI_GUIDE.md) | Free AI keys (Ollama, Groq, Gemini, OpenRouter), Adzuna/Reed keys, Google Alerts RSS, non-Gmail IMAP &amp; mobile access |
| [`CALENDAR_SYNC_GUIDE.md`](./CALENDAR_SYNC_GUIDE.md) | Google Calendar API, CalDAV (iCloud/Fastmail/Nextcloud) &amp; live `.ics` feed |
| [`AGENT_SETUP_GUIDE.md`](./AGENT_SETUP_GUIDE.md) · [`AGENTS.md`](./AGENTS.md) | Ready-to-paste prompts for Cursor, Claude Code, Codex, Copilot, Windsurf &amp; Antigravity |
| [`SECURITY.md`](./SECURITY.md) · [`PRIVACY.md`](./PRIVACY.md) · [`TERMS_AND_DISCLAIMER.md`](./TERMS_AND_DISCLAIMER.md) | Local-first threat model, privacy notice &amp; "AS IS" legal disclaimer |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md) · [`CHANGELOG.md`](./CHANGELOG.md) | How to contribute, community standards &amp; release history |

---

## Roadmap

- [x] One-command local launcher (`scripts/cli.mjs` + `bin` entry + `~/.local-jobagent` safe data dir), `start-windows.bat`, `start.command` &amp; `npm run build:release`
- [x] Dismissible, zero-telemetry in-app GitHub star prompt
- [ ] Publish to npm so `npx local-jobagent` works globally *(currently `"private": true`)*
- [ ] Attach clean `git archive` release bundles on GitHub Releases for every tag
- [ ] More native regional job-board connectors (India, EU, US)
- [ ] Re-record `docs/demo.gif` on the latest v1.4.13 UI

---

## Privacy, Disclaimer & Contributing

Personal data (`config/profile.json`, `.env.local`, `config/ai-preferences.json`, `cv/`, `local_storage_records/`) is ignored by `.gitignore` and never committed. **Provided "AS IS" with no warranty or liability** — review every generated CV, cover letter, answer, recipient, and agency vs. direct wording before sending.

If **Local JobAgent** helped organize your job search, please **star the repository** and check [`CONTRIBUTING.md`](./CONTRIBUTING.md) or [open issues](https://github.com/sdhbyf2/local-jobagent/issues) to add a board parser or ATS selector.

**License:** [MIT](./LICENSE)
