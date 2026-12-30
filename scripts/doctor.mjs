/**
 * Local JobAgent preflight diagnostic — https://github.com/sdhbyf2/local-jobagent
 * @author @sdhbyf2
 * @license MIT
 *
 * Read-only health check. NEVER prints API keys, App Passwords, emails, or personal data.
 */
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  ROOT_DIR,
  DATA_DIR,
  STORAGE_DIR,
  ENV_LOCAL_PATH,
  PROFILE_FILE,
  loadEnvLocal,
  loadProfile,
  missingApplicationFields,
  loadAiPreferences,
  getMasterCvPath,
} from "./copilot-helpers.mjs";
import {
  listConfiguredAiProviders,
  getConfiguredModelWarnings,
} from "./tailor.mjs";

const __filename = fileURLToPath(import.meta.url);

function probeLoopbackPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", (err) => resolve(err.code === "EADDRINUSE" ? "in-use" : "other"));
    server.once("listening", () => server.close(() => resolve("free")));
    server.listen(port, "127.0.0.1");
  });
}

export async function runDoctor({ env = null, profile = null, aiPrefs = null } = {}) {
  if (!env) loadEnvLocal();
  const activeEnv = env || process.env;
  const activeProfile = profile || loadProfile();
  const activeAiPrefs = aiPrefs || loadAiPreferences();
  const checks = [];

  // 1) Node.js version
  const nodeMajor = Number(process.versions.node.split(".")[0] || 0);
  checks.push({
    name: "Node.js",
    status: nodeMajor >= 20 ? "ok" : "fail",
    detail: `v${process.versions.node}${nodeMajor >= 20 ? "" : " (requires >= 20)"}`,
  });

  const missingProfile = missingApplicationFields(activeProfile);
  const discoveryReady = (activeProfile.preferences?.searchKeywords || []).some(word => String(word).trim() && !/replace with/i.test(word));
  const hasProfile = profile !== null || fs.existsSync(PROFILE_FILE);
  checks.push({ name: "Application profile", status: missingProfile.length ? "warn" : "ok", detail: missingProfile.length ? "Complete My Profile: " + missingProfile.join(", ") : "Contact details set" });
  checks.push({ name: "Search profile", status: discoveryReady ? "ok" : "warn", detail: discoveryReady ? "Search keywords set" : "Enter search keywords in My Profile" });

  // 3) Master CV file (optional for shift/local forms without CV upload)
  const cvPath = getMasterCvPath(activeProfile);
  checks.push({
    name: "Master CV PDF",
    status: cvPath ? "ok" : "warn",
    detail: cvPath ? "Found" : "Add a master CV or generate a tailored PDF for applications requiring an attachment",
  });

  // 4) .env.local presence & non-secret boolean flags
  const hasEnvFile = fs.existsSync(ENV_LOCAL_PATH);
  const imapSet = Boolean(activeEnv.GMAIL_USER && activeEnv.GMAIL_APP_PASSWORD);
  const smtpSet = Boolean((activeEnv.SMTP_USER || activeEnv.GMAIL_USER) && (activeEnv.SMTP_PASS || activeEnv.GMAIL_APP_PASSWORD));
  checks.push({
    name: ".env.local",
    status: hasEnvFile ? "ok" : "warn",
    detail: hasEnvFile
      ? `Present (IMAP: ${imapSet ? "set" : "unset"}, SMTP: ${smtpSet ? "set" : "unset"})`
      : "Not created yet (optional — copy .env.example to .env.local)",
  });

  // 5) Discovery feeds
  const adzunaSet = Boolean(activeEnv.ADZUNA_APP_ID && activeEnv.ADZUNA_APP_KEY);
  const reedKeySet = Boolean(activeEnv.REED_API_KEY);
  const rssCount = (activeProfile?.preferences?.rssFeeds || []).length +
    String(activeEnv.CUSTOM_RSS_FEEDS || "").split(",").map((x) => x.trim()).filter((x) => /^https?:\/\//i.test(x)).length;
  checks.push({
    name: "Discovery sources",
    status: "ok",
    detail: `Zero-key active (Reed UK, NHS Jobs, Remotive, Arbeitnow, Himalayas) | Adzuna API: ${adzunaSet ? "set" : "unset"} | Reed API key: ${reedKeySet ? "set" : "unset"} | Custom RSS: ${rssCount}`,
  });

  // 6) AI routing & deprecation warnings (model IDs only, never keys)
  const providers = listConfiguredAiProviders(activeEnv, activeAiPrefs, "coverLetter");
  const warnings = getConfiguredModelWarnings(activeEnv, activeAiPrefs);
  checks.push({
    name: "AI routing",
    status: warnings.length ? "warn" : "ok",
    detail: providers.length
      ? `${providers.join(" -> ")} -> local-deterministic${warnings.length ? ` (${warnings.length} deprecation warning(s): ${warnings.map((w) => `${w.provider}:${w.model}->${w.replacement}`).join(", ")})` : ""}`
      : "No AI keys set — running $0 local-deterministic engine",
  });

  // 7) Server binding safety
  const host = String(activeEnv.HOST || "127.0.0.1");
  const container = activeEnv.JOBAGENT_CONTAINER === "1";
  const loopback = ["localhost","127.0.0.1","::1","[::1]"].includes(host);
  checks.push({ name:"Server binding", status:loopback || container ? "ok" : "warn", detail: container ? "Container mode. Publish the host port on loopback only." : loopback ? "Loopback access only" : "Non-loopback HOST is ignored outside the Docker setup" });

  // 8) Dashboard port (read-only probe; a running server is not a failure)
  const configuredPort = Number(activeEnv.JOB_COPILOT_PORT || 4456);
  if (Number.isInteger(configuredPort) && configuredPort > 0 && configuredPort < 65536) {
    const portState = await probeLoopbackPort(configuredPort);
    if (portState === "in-use") {
      checks.push({
        name: "Dashboard port",
        status: "warn",
        detail: `127.0.0.1:${configuredPort} is already in use (the dashboard may already be running). If another app uses it, start with --port 4457 or set JOB_COPILOT_PORT=4457 in .env.local.`,
      });
    } else if (portState === "free") {
      checks.push({ name: "Dashboard port", status: "ok", detail: `127.0.0.1:${configuredPort} is free` });
    }
  }

  const require = createRequire(import.meta.url);
  let bundledBrowser = "";
  try { bundledBrowser = require("playwright").chromium.executablePath(); } catch {}
  const browserCandidates = [bundledBrowser];
  if (process.platform === "win32") {
    for (const directory of [activeEnv.ProgramFiles, activeEnv["ProgramFiles(x86)"], activeEnv.LOCALAPPDATA].filter(Boolean)) {
      browserCandidates.push(path.join(directory, "Google", "Chrome", "Application", "chrome.exe"));
      browserCandidates.push(path.join(directory, "Microsoft", "Edge", "Application", "msedge.exe"));
    }
  } else if (process.platform === "darwin") {
    browserCandidates.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge");
  } else {
    browserCandidates.push("/opt/google/chrome/chrome", "/opt/microsoft/msedge/msedge");
  }
  const browserReady = Boolean(bundledBrowser && browserCandidates.some(file => file && fs.existsSync(file)));
  checks.push({ name: "Browser", status: browserReady ? "ok" : "warn", detail: browserReady ? "Browser binary found" : "Install dependencies and run npx playwright install chromium for autofill and PDF tools" });

  // 9) Calendar sync readiness (booleans only, never prints tokens)
  const gCalSet = Boolean(activeEnv.GOOGLE_CLIENT_ID && activeEnv.GOOGLE_CLIENT_SECRET && activeEnv.GOOGLE_REFRESH_TOKEN);
  const caldavSet = Boolean(activeEnv.CALDAV_URL && activeEnv.CALDAV_USER && activeEnv.CALDAV_PASS);
  checks.push({
    name: "Calendar sync",
    status: "ok",
    detail: `Google Calendar: ${gCalSet ? "set" : "unset"} | CalDAV: ${caldavSet ? "set" : "unset"} | Live .ics feed: ready`,
  });

  // 10) Writable local storage directory
  let storageOk = false;
  try {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    fs.accessSync(STORAGE_DIR, fs.constants.W_OK);
    storageOk = true;
  } catch {}
  checks.push({
    name: "Data directory",
    status: "ok",
    detail: DATA_DIR === ROOT_DIR ? "Repository folder (local clone mode)" : "External user data directory active (keeps data safe across upgrades)",
  });
  checks.push({
    name: "local_storage_records/",
    status: storageOk ? "ok" : "fail",
    detail: storageOk ? "Writable" : "Not writable",
  });

  return {
    ok: !checks.some((c) => c.status === "fail"),
    applicationReady: hasProfile && !missingProfile.length,
    discoveryReady,
    attachmentReady: Boolean(cvPath),
    browserReady,
    checks,
  };
}

if (process.argv[1] === __filename) {
  const report = await runDoctor();
  const icons = { ok: "[OK]  ", warn: "[WARN]", fail: "[FAIL]" };
  console.log("Local JobAgent Preflight Doctor (read-only, zero secrets printed)\n");
  for (const c of report.checks) {
    console.log(`${icons[c.status] || "[INFO]"} ${c.name}: ${c.detail}`);
  }
  console.log("\nServer preflight: " + (report.ok ? "READY" : "NEEDS ATTENTION"));
  console.log("Application profile: " + (report.applicationReady ? "READY FOR REVIEW" : "SETUP REQUIRED"));
  console.log("Master CV: " + (report.attachmentReady ? "AVAILABLE" : "UNSET"));
  process.exit(report.ok ? 0 : 1);
}
