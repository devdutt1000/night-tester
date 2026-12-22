import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { allFiles, getMeta, setMeta } from "../state/db.js";
import { log } from "../state/log.js";
import { run } from "../state/run.js";

const SCAN_EVERY_MS = 2 * 60 * 60_000;

/** SonarQube Cloud scan if the last one was 2h+ ago. The time is in SQLite, so restarts don't rescan early. */
export async function maybeScan() {
  if (!process.env.SONAR_TOKEN) return;
  const last = Number(getMeta("last_scan") ?? 0);
  if (Date.now() - last < SCAN_EVERY_MS) return;
  setMeta("last_scan", String(Date.now()));
  log("reporter", "starting SonarQube scan");
  // scanner reads SONAR_TOKEN from env and the rest from sonar-project.properties
  const r = await run("npx", ["-y", "@sonar/scan"], 20 * 60_000);
  log("reporter", `SonarQube scan ${r.code === 0 ? "OK" : `FAILED (exit ${r.code}): ${r.out.slice(-500)}`}`);
}

export function morningReport(): string {
  const rows = allFiles();
  const done = rows.filter((r) => r.status === "done");
  const skipped = rows.filter((r) => r.status === "skipped");
  const date = new Date().toISOString().slice(0, 10);
  const md = [
    `# Night Tester morning report (${date})`,
    "",
    `- Files tracked: ${rows.length}`,
    `- Tests written and passing: ${done.length}`,
    `- Skipped after 2 tries: ${skipped.length}`,
    `- Still pending: ${rows.filter((r) => r.status === "pending").length}`,
    "",
    "## Coverage gained",
    "",
    "Round 1 = line coverage, round 2 = branch coverage (edge-case tests).",
    "",
    "| File | Round | Before | After | Tries |",
    "|---|---|---|---|---|",
    ...done.map((r) => `| ${r.path} | ${r.round} | ${r.cov_before}% | ${r.cov_after}% | ${r.tries} |`),
    "",
    "## Skipped",
    "",
    ...(skipped.length ? skipped.map((r) => `- ${r.path} (round ${r.round}${r.round === 2 ? ", round-1 tests kept" : ""}): ${(r.error ?? "").split("\n")[0]}`) : ["None."]),
    "",
  ].join("\n");
  mkdirSync("reports", { recursive: true });
  const file = `reports/morning-${date}.md`;
  writeFileSync(file, md);
  log("reporter", `wrote ${file}`);
  return file;
}

/** Commit passing tests + report to a branch, push, and open one PR. Logs and returns if git/GitHub isn't set up. */
export async function openPullRequest(reportFile: string) {
  const branch = `night-tester/${new Date().toISOString().slice(0, 10)}`;
  const base = process.env.BASE_BRANCH ?? "main";
  const remote = (await run("git", ["remote", "get-url", "origin"], 30_000)).out.trim();
  const repo = remote.match(/github\.com[:/](.+?)(\.git)?$/)?.[1];
  if (!repo || !process.env.GITHUB_TOKEN) {
    log("reporter", "no GitHub remote or GITHUB_TOKEN; report kept locally, no PR");
    return;
  }
  for (const args of [
    ["checkout", "-B", branch],
    ["add", "demo-app/tests", "runs", reportFile],
    ["commit", "-m", "test: unit tests written overnight by Night Tester"],
    ["push", "-u", "origin", branch, "--force"],
  ]) {
    // token as an auth header for this call only: unattended push needs no stored git login
    const auth = Buffer.from(`x-access-token:${process.env.GITHUB_TOKEN}`).toString("base64");
    const r = await run("git", ["-c", `http.extraHeader=Authorization: Basic ${auth}`, ...args], 5 * 60_000, false);
    if (r.code !== 0) { log("reporter", `git ${args[0]} failed: ${r.out.slice(-300)}`); return; }
  }
  const res = await fetch(`https://api.github.com/repos/${repo}/pulls`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json" },
    body: JSON.stringify({ title: `Night Tester: overnight unit tests (${branch.split("/")[1]})`, head: branch, base, body: readFileSync(reportFile, "utf8") }),
  });
  const body: any = await res.json();
  log("reporter", res.ok ? `opened PR ${body.html_url}` : `PR failed: HTTP ${res.status} ${body.message}`);
}
