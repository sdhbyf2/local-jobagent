#!/usr/bin/env node
/**
 * Local JobAgent CLI launcher — https://github.com/sdhbyf2/local-jobagent
 * @author @sdhbyf2
 * @license MIT
 */
import fs from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, "package.json"), "utf8"));

if (args.includes("-v") || args.includes("--version")) {
  console.log(`local-jobagent v${pkg.version}`);
  process.exit(0);
}

if (args.includes("-h") || args.includes("--help")) {
  console.log(`Local JobAgent v${pkg.version} — local-first, review-first job tracker

Usage:
  local-jobagent [options]

Options:
  --port <number>   Override dashboard port (default: 4456 or JOB_COPILOT_PORT)
  --open            Open the dashboard in your default browser
  --data-dir <dir>  Store profile, CVs, .env.local, and tracker in <dir>
                    (defaults to repo folder for clones, ~/.local-jobagent for global/npx)
  --doctor          Run read-only preflight diagnostics (never prints secrets)
  -v, --version     Show version
  -h, --help        Show this help message

Docs: https://github.com/sdhbyf2/local-jobagent`);
  process.exit(0);
}

const nodeMajor = Number(process.versions.node.split(".")[0] || 0);
if (nodeMajor < 20) {
  console.error(`Local JobAgent requires Node.js 20+ (found v${process.versions.node}). Install LTS from https://nodejs.org/`);
  process.exit(1);
}

const portIdx = args.indexOf("--port");
if (portIdx !== -1 && args[portIdx + 1]) {
  const portVal = Number(args[portIdx + 1]);
  if (!Number.isInteger(portVal) || portVal < 1 || portVal > 65535) {
    console.error(`Invalid --port value: ${args[portIdx + 1]}`);
    process.exit(1);
  }
  process.env.JOB_COPILOT_PORT = String(portVal);
}

const dataDirIdx = args.indexOf("--data-dir");
if (dataDirIdx !== -1 && args[dataDirIdx + 1]) {
  process.env.JOBAGENT_DATA_DIR = path.resolve(args[dataDirIdx + 1]);
}

const { DATA_DIR, ensureDirs } = await import("./copilot-helpers.mjs");
ensureDirs();
if (DATA_DIR !== ROOT_DIR && !args.includes("--doctor")) {
  console.log(`Data directory: ${DATA_DIR}`);
}

if (args.includes("--doctor")) {
  const { runDoctor } = await import("./doctor.mjs");
  const report = await runDoctor();
  const icons = { ok: "[OK]  ", warn: "[WARN]", fail: "[FAIL]" };
  console.log("Local JobAgent Preflight Doctor (read-only, zero secrets printed)\n");
  for (const c of report.checks) {
    console.log(`${icons[c.status] || "[INFO]"} ${c.name}: ${c.detail}`);
  }
  process.exit(report.ok ? 0 : 1);
}

const { server } = await import("./server.mjs");
if (args.includes("--open")) {
  function openDashboard() {
    const { address, port } = server.address();
    const host = address === "::1" ? "[::1]" : "127.0.0.1";
    const url = `http://${host}:${port}`;
    const command = process.platform === "win32" ? "cmd.exe" : process.platform === "darwin" ? "open" : "xdg-open";
    const options = process.platform === "win32" ? ["/d", "/c", "start", url] : [url];
    const browser = spawn(command, options, { shell: false, stdio: "ignore", windowsHide: true });
    const warn = () => console.warn(`Could not open the browser. Visit ${url}`);
    browser.once("error", warn);
    browser.once("exit", code => { if (code !== 0) warn(); });
    browser.unref();
  }
  if (server.listening) openDashboard();
  else server.once("listening", openDashboard);
}
