/**
 * Local JobAgent — https://github.com/sdhbyf2/local-jobagent
 * @author @sdhbyf2
 * @license MIT
 */
import test from "node:test";
import assert from "node:assert/strict";
import { buildMimeEmail } from "../scripts/email-apply.mjs";

test("buildMimeEmail encodes non-ASCII display names, subject and keeps UTF-8 body intact", () => {
  const body = "Bonjour l'équipe,\nVoici ma candidature — été 2026.\n";
  const mime = buildMimeEmail({
    from: "José García <jose@example.org>",
    to: "Zoë Müller <zoe@example.org>",
    subject: "Candidature — été 2026",
    body,
  });
  assert.match(mime, /^From: =\?UTF-8\?B\?[A-Za-z0-9+/=]+\?= <jose@example\.org>$/m);
  assert.match(mime, /^To: =\?UTF-8\?B\?[A-Za-z0-9+/=]+\?= <zoe@example\.org>$/m);
  assert.match(mime, /^Subject: =\?UTF-8\?B\?[A-Za-z0-9+/=]+\?=$/m);
  // The base64 body part must decode back to the exact UTF-8 text.
  const afterHeaders = mime.split("\r\n\r\n")[1];
  const decoded = Buffer.from(afterHeaders.replace(/\s+/g, ""), "base64").toString("utf8");
  assert.equal(decoded, body);
  assert.doesNotMatch(mime, /[^\x00-\x7F]/);
});

test("buildMimeEmail strips CRLF so subject, to and display names cannot inject headers", () => {
  const mime = buildMimeEmail({
    from: "sender@example.org\r\nBcc: attacker@example.org",
    to: "hiring@example.org\r\nX-Injected: yes",
    subject: "Application\r\nBcc: attacker@example.org",
    body: "Hello",
  });
  assert.doesNotMatch(mime, /^Bcc:/m);
  assert.doesNotMatch(mime, /^X-Injected:/m);
  assert.match(mime, /^From: sender@example\.org$/m);
  assert.match(mime, /^To: hiring@example\.org$/m);
  assert.match(mime, /^Subject: Application Bcc: attacker@example\.org$/m);
});

test("buildMimeEmail normalizes attachment filenames (path segments, unicode, quotes, spaces)", () => {
  const mime = buildMimeEmail({
    from: "sender@example.org",
    to: "hiring@example.org",
    subject: "Application",
    body: "See attached.",
    attachmentBytes: Buffer.from("%PDF-1.4 sample"),
    attachmentPath: "cv.pdf",
    attachmentFilename: "../../CV été \"final\".pdf",
  });
  assert.doesNotMatch(mime, /\.\.\//);
  assert.doesNotMatch(mime, /filename="[^"]*[^\x00-\x7F"]/);
  assert.match(mime, /name="CV _t_ _final_\.pdf"/);
  assert.match(mime, /filename="CV _t_ _final_\.pdf"/);
  assert.match(mime, /filename\*=UTF-8''CV%20%C3%A9t%C3%A9%20_final_\.pdf/);
  assert.match(mime, /Content-Type: application\/pdf;/);
});

test("buildMimeEmail omits the attachment part when no attachment is given", () => {
  const mime = buildMimeEmail({
    from: "sender@example.org",
    to: "hiring@example.org",
    subject: "Application",
    body: "No attachment here.",
  });
  assert.doesNotMatch(mime, /multipart\/mixed/);
  assert.doesNotMatch(mime, /Content-Disposition: attachment/);
  assert.match(mime, /Content-Type: text\/plain; charset="utf-8"/);
});
