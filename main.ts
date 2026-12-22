import "dotenv/config";
import { basename } from "node:path";
import { nextPending, resumeInterrupted, update, type FileRow } from "./state/db.js";
import { log, deadlineFor } from "./state/log.js";
import { scout, scoutRound2 } from "./agents/scout.js";
import { writeTests } from "./agents/writer.js";
import { check } from "./agents/checker.js";
import { maybeScan, morningReport, openPullRequest } from "./agents/reporter.js";

const MAX_TRIES = 2;
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const limit = Number(arg("--limit") ?? Infinity);
const until = arg("--until"); // HH:MM local time: stop taking new files, write the report and PR


const DELAY_MS = Number(process.env.DELAY_S ?? 60) * 1000; // spacing between Tirion calls, against model rate limits

// round 2 writes a separate file so round 1's passing tests are never touched
export const testPathFor = (src: string, round = 1) => `demo-app/tests/${basename(src, ".ts")}${round === 2 ? ".edge" : ""}.test.ts`;

/** One file, one try: writer -> checker -> state. Every transition is saved before the next step starts. */
export async function processFile(row: FileRow) {
  const testPath = testPathFor(row.path, row.round);
  const tries = row.tries + 1;
  update(row.path, { status: "writing", tries, test_path: testPath });
  log("writer", `${row.path}: round ${row.round}, try ${tries}/${MAX_TRIES}`);
  const w = await writeTests(row.path, testPath, row.error, row.round); // previous failure is the retry feedback
  update(row.path, { status: "checking" });
  const c = w.ok ? await check(row.path, testPath, row.cov_before, row.round) : { pass: false, after: null, reason: w.reason };
  if (c.pass) update(row.path, { status: "done", cov_after: c.after, error: null });
  else update(row.path, { status: tries >= MAX_TRIES ? "skipped" : "pending", cov_after: c.after, error: c.reason });
}

async function main() {
  log("main", `start pid=${process.pid}`);
  const resumed = resumeInterrupted();
  if (resumed) log("main", `resumed ${resumed} interrupted file(s) from checkpoint`);
  const deadline = deadlineFor(until);
  if (until) log("main", `will wrap up at ${new Date(deadline).toString()}`);
  await scout();
  let n = 0;
  for (let row = nextPending(); n < limit && Date.now() < deadline; row = nextPending(), n++) {
    if (!row) {
      // only round-1 files get re-queued, so this can't loop and a restart never redoes round 2
      if (!(await scoutRound2()) || !(row = nextPending())) break;
    }
    await processFile(row);
    await maybeScan();
    await new Promise((r) => setTimeout(r, DELAY_MS));
  }
  if (n >= limit) { log("main", `stopped after --limit ${limit}`); return; }
  if (Date.now() >= deadline) log("main", `reached --until ${until}, writing report with ${nextPending() ? "files still pending" : "queue empty"}`);
  await maybeScan();
  await openPullRequest(morningReport());
  log("main", "run finished");
}

main().catch((e) => { log("main", `FATAL ${e?.stack ?? e}`); process.exit(1); });
