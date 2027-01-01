/**
 * Local JobAgent — https://github.com/sdhbyf2/local-jobagent
 * @author @sdhbyf2
 * @license MIT
 */
import fs from "node:fs";
import path from "node:path";
import tls from "node:tls";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  appendSentLog,
  getPreferredCvPath,
  loadEnvLocal,
  loadProfile,
  missingApplicationFields,
  loadSentLog,
  loadTracker,
  saveTracker,
} from "./copilot-helpers.mjs";

const __filename = fileURLToPath(import.meta.url);
let smtpSendActive = false;

function encodeHeader(value = "") {
  const s = String(value || "").replace(/[\r\n]+/g, " ").trim();
  if (/^[\x20-\x7E]*$/.test(s)) return s;
  return `=?UTF-8?B?${Buffer.from(s, "utf8").toString("base64")}?=`;
}

function encodeAddressHeader(value = "") {
  // Drop CR/LF and anything after it: a header value is one line only.
  const cleaned = String(value || "").replace(/[\r\n][\s\S]*$/, "").trim();
  if (/^[\x20-\x7E]*$/.test(cleaned)) return cleaned;
  // RFC 2047 encoded-words are valid in a display name, never inside an address.
  return cleaned.replace(
    /(^|,\s*)(?:"([^"]*)"|([^<,]*?))\s*<([^>]+)>/g,
    (_match, lead, quoted, bare, addr) => {
      const name = String(quoted ?? bare ?? "").trim();
      return name ? `${lead}${encodeHeader(name)} <${addr}>` : `${lead}<${addr}>`;
    },
  );
}

function attachmentNameParams(name) {
  const asciiFallback = name.replace(/[^\x20-\x7E]/g, "_").replace(/[\\"]/g, "_");
  if (asciiFallback === name) return { plain: `"${name}"`, extended: "" };
  // RFC 2231 continuation for non-ASCII names; keep an ASCII fallback for older clients.
  const encoded = encodeURIComponent(name).replace(/['()*]/g, ch => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
  return { plain: `"${asciiFallback}"`, extended: `; filename*=UTF-8''${encoded}` };
}

function wrapBase64(buf) {
  return buf.toString("base64").replace(/.{1,76}/g, "$&\r\n").trim();
}

function readMailAttachment(file) {
  if (fs.statSync(file).size > 12 * 1024 * 1024) throw new Error("The CV exceeds 12 MB.");
  return fs.readFileSync(file);
}

export function buildMimeEmail({ from, to, subject, body, attachmentPath, attachmentFilename, attachmentBytes }) {
  const boundary = `=_jc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const safeFrom = encodeAddressHeader(from);
  const safeTo = encodeAddressHeader(to);
  const headers = [
    `From: ${safeFrom}`,
    `To: ${safeTo}`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `MIME-Version: 1.0`,
  ];
  const textPart = [
    `Content-Type: text/plain; charset="utf-8"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    wrapBase64(Buffer.from(String(body || ""), "utf8")),
  ].join("\r\n");

  if (!attachmentPath || (!attachmentBytes && !fs.existsSync(attachmentPath))) {
    return `${headers.join("\r\n")}\r\n${textPart}\r\n`;
  }

  const fileBuf = attachmentBytes || readMailAttachment(attachmentPath);
  const mimeType = /\.docx$/i.test(attachmentPath) ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf";
  const rawName = String(attachmentFilename || (attachmentPath ? path.basename(attachmentPath) : "") || "attachment");
  // Keep only the final path segment; never let a filename carry directories or quotes.
  const safeName = rawName.replace(/\\/g, "/").split("/").pop().replace(/["\r\n\0]/g, "_").trim() || "attachment";
  const nameParams = attachmentNameParams(safeName);
  const attachPart = [
    `Content-Type: ${mimeType}; name=${nameParams.plain}`,
    `Content-Disposition: attachment; filename=${nameParams.plain}${nameParams.extended}`,
    `Content-Transfer-Encoding: base64`,
    ``,
    wrapBase64(fileBuf),
  ].join("\r\n");

  return [
    ...headers,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    textPart,
    `--${boundary}`,
    attachPart,
    `--${boundary}--`,
    ``,
  ].join("\r\n");
}

function sendRawSmtp({ host, port, user, pass, from, to, mimeMessage }) {
  return new Promise((resolve, reject) => {
    const sock = tls.connect(port, host, { servername: host });
    sock.setTimeout(30000);
    let buf = "";
    let waitResolve = null;
    let waitReject = null;

    const readReply = () =>
      new Promise((res, rej) => {
        waitResolve = res;
        waitReject = rej;
        flush();
      });

    const flush = () => {
      if (!waitResolve) return;
      const lines = buf.split(/\r?\n/);
      for (let i = 0; i < lines.length - 1; i++) {
        const l = lines[i];
        if (/^\d{3} /.test(l)) {
          const reply = lines.slice(0, i + 1).join("\n");
          buf = lines.slice(i + 1).join("\r\n");
          const fn = waitResolve;
          waitResolve = null;
          waitReject = null;
          fn(reply);
          return;
        }
      }
    };

    const fail = (err) => {
      if (waitReject) {
        const fn = waitReject;
        waitResolve = null;
        waitReject = null;
        fn(err);
      } else {
        reject(err);
      }
      try { sock.destroy(); } catch {}
    };

    sock.on("data", (chunk) => {
      buf += chunk.toString("utf8");
      flush();
    });
    sock.on("timeout", () => fail(new Error("SMTP connection timed out")));
    sock.on("error", fail);
    sock.once("close", () => fail(new Error("SMTP connection closed before acceptance. Check Sent before retrying.")));

    const expect = async (command, expectedPrefix) => {
      if (command !== null) sock.write(`${command}\r\n`);
      const reply = await readReply();
      if (!reply.split("\n").pop().startsWith(expectedPrefix)) {
        throw new Error("SMTP rejected a command (" + reply.slice(0,3) + ").");
      }
      return reply;
    };

    (async () => {
      await expect(null, "220");
      await expect(`EHLO localhost`, "250");
      await expect(`AUTH LOGIN`, "334");
      await expect(Buffer.from(user, "utf8").toString("base64"), "334");
      await expect(Buffer.from(pass, "utf8").toString("base64"), "235");
      await expect(`MAIL FROM:<${from}>`, "250");
      await expect(`RCPT TO:<${to}>`, "250");
      await expect(`DATA`, "354");
      const dotStuffed = mimeMessage.replace(/\r\n\./g, "\r\n..");
      sock.write(`${dotStuffed}\r\n.\r\n`);
      const accepted = await readReply();
      if (!accepted.split("\n").pop().startsWith("250")) {
        throw new Error("SMTP rejected the message (" + accepted.slice(0,3) + ").");
      }
      try { sock.write("QUIT\r\n"); sock.end(); } catch {}
      resolve({ ok: true, reply: "SMTP accepted the message" });
    })().catch(fail);
  });
}

export async function sendEmailApplication({ jobId, to, subject, body, attachCv = true, attachment = "preferred", dryRun = false, confirmed = false, reviewedAttachment, reviewedCvDigest, followUp = false }) {
  loadEnvLocal();
  const user = process.env.SMTP_USER || process.env.GMAIL_USER || "";
  const pass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || "";
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const dailyCap = Math.max(1, Number(process.env.AUTO_EMAIL_DAILY_LIMIT || 15));

  if (!dryRun && !confirmed) throw new Error("Review the recipient, message and CV, then explicitly confirm sending.");
  if (!["preferred", "master", "tailored"].includes(attachment)) throw new Error("Choose a master or tailored CV.");

  const recipient = String(to || "").trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(recipient)) {
    throw new Error("Enter a valid recipient email address.");
  }
  if (!dryRun && (!user || !pass)) {
    throw new Error("Set GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP_USER / SMTP_PASS) in .env.local first.");
  }

  const cutoff = Date.now() - 86400000;
  const sentLog = loadSentLog();
  const sentLast24h = sentLog.filter(
    (e) => e.method === "email" && e.result === "accepted" && new Date(e.sentAt || 0).getTime() >= cutoff,
  ).length;
  if (!dryRun && sentLast24h >= dailyCap) {
    throw new Error(`Daily email cap reached (${sentLast24h}/${dailyCap} in the last 24 hours).`);
  }

  const profile = loadProfile();
  const missing = missingApplicationFields(profile);
  if (missing.length) throw new Error("Complete your application profile: " + missing.join(", "));
  const jobs = loadTracker();
  const job = jobId ? jobs.find((j) => j.id === jobId) : null;
  if (jobId && !job) throw new Error("Job not found.");
  if (!dryRun && !followUp && job && job.status !== "Email Bounced" && sentLog.some(entry =>
    entry.jobId === job.id && !entry.followUp && entry.method === "email" && entry.result === "accepted"
    && entry.to?.toLowerCase() === recipient.toLowerCase())) {
    throw new Error("An application to this recipient has already been sent for this job.");
  }
  const needsCv = attachCv && !followUp;
  const cvPath = needsCv ? getPreferredCvPath(job, profile, attachment) : null;
  if (needsCv && !cvPath) throw new Error("The selected CV is unavailable. Add a master CV or generate a tailored PDF before sending.");
  const extension = cvPath ? path.extname(cvPath) : "";
  const name = cvPath ? path.basename(profile?.cv?.uploadFilename || cvPath, path.extname(profile?.cv?.uploadFilename || cvPath)) : "";
  const uploadName = cvPath ? name.replace(/[\r\n"]/g, "_") + extension : null;
  const attachmentBytes = cvPath ? readMailAttachment(cvPath) : null;
  const cvDigest = attachmentBytes ? createHash("sha256").update(attachmentBytes).digest("hex") : null;
  if (!dryRun && ((reviewedAttachment !== undefined && reviewedAttachment !== uploadName)
    || (reviewedCvDigest !== undefined && reviewedCvDigest !== cvDigest))) {
    throw new Error("The attachment changed after review. Preview the message again.");
  }

  const finalSubject = String(subject || (job ? `Application: ${job.title} — ${profile.fullName || ""}`.trim() : "Job Application")).trim();
  const finalBody = String(body || job?.tailoredCoverLetter || profile?.answers?.summary || "").trim();
  if (!finalBody) {
    throw new Error("Email body cannot be empty. Generate a draft or write a short message first.");
  }

  const mimeMessage = buildMimeEmail({
    from: user || profile.email || "you@example.com",
    to: recipient,
    subject: finalSubject,
    body: finalBody,
    attachmentPath: cvPath,
    attachmentFilename: uploadName,
    attachmentBytes,
  });

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      to: recipient,
      subject: finalSubject,
      attachedCv: cvPath ? uploadName : null,
      cvDigest,
      sizeBytes: Buffer.byteLength(mimeMessage, "utf8"),
    };
  }

  if (port === 587 || /(?:^|\.)(?:outlook\.com|office365\.com)$/i.test(host)) {
    throw new Error("This connector requires a password-capable SMTP server with implicit TLS, usually port 465.");
  }
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(user)) throw new Error("SMTP sender must be an email address.");
  if (smtpSendActive) throw new Error("An email send is already in progress. Check the tracker before retrying.");
  smtpSendActive = true;
  let smtpRes;
  try {
    smtpRes = await sendRawSmtp({ host, port, user, pass, from: user, to: recipient, mimeMessage });
  } finally { smtpSendActive = false; }
  appendSentLog({
    jobId: job?.id || null,
    company: job?.company || "",
    title: job?.title || "",
    method: "email",
    followUp,
    to: recipient,
    subject: finalSubject,
    attachment: cvPath ? uploadName : "",
    result: "accepted",
  });

  if (job && !followUp) {
    const latest = loadTracker();
    const saved = latest.find(entry => entry.id === job.id);
    if (saved && saved.status === job.status && saved.appliedAt === job.appliedAt) {
      saved.status = "Awaiting Response";
      saved.appliedAt = new Date().toISOString();
      saved.appliedVia = `Direct Email (${recipient})`;
      saved.outcomeReason = "Application emailed — awaiting recruiter response";
      saveTracker(latest);
    }
  }

  return {
    ok: true,
    to: recipient,
    subject: finalSubject,
    attachedCv: cvPath ? uploadName : null,
    smtpReply: smtpRes.reply,
  };
}

if (process.argv[1] === __filename) {
  const args = process.argv.slice(2);
  const get = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : "";
  };
  sendEmailApplication({
    jobId: get("--job"),
    to: get("--to"),
    subject: get("--subject"),
    body: get("--body"),
    attachCv: !args.includes("--no-cv"),
    attachment: get("--attachment") || "preferred",
    confirmed: args.includes("--confirm"),
    dryRun: args.includes("--dry-run"),
  })
    .then((r) => console.log(JSON.stringify(r, null, 2)))
    .catch((err) => {
      console.error(err.message);
      process.exit(1);
    });
}
