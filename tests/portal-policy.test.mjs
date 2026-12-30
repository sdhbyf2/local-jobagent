import test from "node:test";
import assert from "node:assert/strict";
import { hostedApplication, isAshbyFormRead, manualJobBoard } from "../scripts/portal-policy.mjs";

const JOB = "12345678-abcd-1234-abcd-1234567890ab";

test("hostedApplication recognises Greenhouse and Ashby forms", () => {
  const greenhouse = ["greenhouse", "Greenhouse"], ashby = ["ashby", "Ashby"];
  for (const [input, [kind, name], href = input] of [
    ["https://boards.greenhouse.io/example-team/jobs/123", greenhouse],
    ["https://job-boards.greenhouse.io/example-team/jobs/123", greenhouse],
    ["https://boards.eu.greenhouse.io/example-team/jobs/123", greenhouse],
    [`https://jobs.ashbyhq.com/example-team/${JOB}`, ashby, `https://jobs.ashbyhq.com/example-team/${JOB}/application`],
    [`https://jobs.ashbyhq.com/example-team/${JOB}/application/`, ashby, `https://jobs.ashbyhq.com/example-team/${JOB}/application`],
    ["https://jobs.ashbyhq.com/example-team", ashby],
  ]) {
    const found = hostedApplication(input);
    // Compare the text of the URL: deepEqual does not see a difference between two URL objects on every Node version.
    assert.deepEqual([found?.kind, found?.name, found?.url.href], [kind, name, href], input);
  }
});

test("hostedApplication refuses Lever, lookalikes and unsafe URLs", () => {
  for (const input of [
    "https://jobs.lever.co/example-team/role-123", // no hosted form for Lever
    "https://boards.greenhouse.io.example.invalid/team",
    "https://boards-greenhouse.io/team",
    "https://jobs.ashbyhq.com.example.invalid/team",
    "https://notjobs.ashbyhq.com/team",
    "https://jobs.ashbyhq.com@example.invalid/team",
    "http://boards.greenhouse.io/example-team/jobs/123",
    "https://boards.greenhouse.io:444/example-team/jobs/123",
    "https://[example.invalid",
    "",
  ]) assert.equal(hostedApplication(input), null, input);
});

test("manualJobBoard names UK and India boards, not employer pages", () => {
  for (const [input, expected] of [
    ["https://uk.indeed.com/jobs?q=example", "Indeed"],
    ["https://www.indeed.co.uk/jobs?q=example", "Indeed"],
    ["https://in.indeed.com/jobs?q=example", "Indeed"],
    ["https://www.naukri.com/example-jobs", "Naukri"],
    ["https://www.linkedin.com/jobs/view/123", "Job board"],
    ["https://www.foundit.in/search", "Job board"],
    ["https://www.shine.com/jobs", "Job board"],
    ["https://apna.co/jobs", "Job board"],
    ["https://internshala.com/jobs", "Job board"],
    ["https://careers.example.invalid/jobs/123", ""],
    ["https://careers.example.invalid/?from=naukri.com", ""],
    ["https://notindeed.com/jobs", ""],
    ["https://naukri.com.example.invalid/jobs", ""],
    ["https://naukri.com@example.invalid/jobs", ""],
    ["not a url", ""],
  ]) assert.equal(manualJobBoard(input), expected, input);
});

test("isAshbyFormRead allows only the two known read requests", () => {
  const endpoint = "https://jobs.ashbyhq.com/api/non-user-graphql";
  const read = (operationName) => ({ operationName, query: `query ${operationName} { result { title } }` });
  const posting = read("ApiJobPosting");
  const check = (body, { url = endpoint, method = "POST" } = {}) => isAshbyFormRead(new URL(url), method, body);

  assert.equal(check(posting), true);
  assert.equal(check(read("ApiOrganizationFromHostedJobsPageName")), true);

  for (const [label, body] of [
    ["mutation", { ...posting, query: "mutation ApiJobPosting { apply }" }],
    ["mutation after a read", { ...posting, query: `${posting.query} mutation Send { apply }` }],
    ["subscription after a read", { ...posting, query: `${posting.query} subscription { changes }` }],
    ["unknown operation", read("OtherRead")],
    ["name that does not match the query", { ...posting, query: "query OtherRead { title }" }],
    ["name that is only a prefix", { ...posting, query: "query ApiJobPostingAndMore { title }" }],
    ["query over 16000 characters", { ...posting, query: posting.query + " ".repeat(16000) }],
    ["missing query", { operationName: "ApiJobPosting" }],
    ["batch", [posting]],
    ["empty body", null],
  ]) assert.equal(check(body), false, label);

  assert.equal(check(posting, { method: "GET" }), false);
  assert.equal(check(posting, { url: "https://jobs.ashbyhq.com/other" }), false);
  assert.equal(check(posting, { url: "https://jobs.ashbyhq.com.example.invalid/api/non-user-graphql" }), false);
  assert.equal(isAshbyFormRead(null, "POST", posting), false);
});
