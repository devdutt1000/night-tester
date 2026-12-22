import "dotenv/config";
import { basename } from "node:path";
import { nextPending, resumeInterrupted, update, type FileRow } from "./state/db.js";
import { log, deadlineFor } from "./state/log.js";
import { runFileFlow, runMorning, runRound2, runScout } from "./agents/omega.js";

const MAX_TRIES = 2;
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const limit = Number(arg("--limit") ?? Infinity);
const until = arg("--until"); // HH:MM local time: stop taking new files, write the report and PR

const DELAY_MS = Number(process.env.DELAY_S ?? 60) * 1000; // spacing between Tirion calls, against model rate limits

// round 2 writes a separate file so round 1's passing tests are never touched
export const testPathFor = (src: string, round = 1) => `demo-app/tests/${basename(src, ".ts")}${round === 2 ? ".edge" : ""}.test.ts`;

/** One file, one try, as an Omega workflow (Writer -> Checker -> Reporter scan). Status is saved before and after. */
export async function processFile(row: FileRow) {
  const testPath = testPathFor(row.path, row.round);
  const tries = row.tries + 1;
  update(row.path, { status: "writing", tries, test_path: testPath });
  log("main", `${row.path}: round ${row.round}, try ${tries}/${MAX_TRIES}`);
  // previous failure is the retry feedback
  const c = await runFileFlow({ src: row.path, testPath, feedback: row.error ?? "", round: row.round, before: row.cov_before });
  if (c.pass) update(row.path, { status: "done", cov_after: c.after, error: null });
  else update(row.path, { status: tries >= MAX_TRIES ? "skipped" : "pending", cov_after: c.after, error: c.reason });
}

async function main() {
  log("main", `start pid=${process.pid}`);
  const resumed = resumeInterrupted();
  if (resumed) log("main", `resumed ${resumed} interrupted file(s) from checkpoint`);
  const deadline = deadlineFor(until);
  if (until) log("main", `will wrap up at ${new Date(deadline).toString()}`);
  await runScout();
  let n = 0;
  for (let row = nextPending(); n < limit && Date.now() < deadline; row = nextPending(), n++) {
    if (!row) {
      // only round-1 files get re-queued, so this can't loop and a restart never redoes round 2
      if (!(await runRound2()) || !(row = nextPending())) break;
    }
    await processFile(row);
    await new Promise((r) => setTimeout(r, DELAY_MS));
  }
  if (n >= limit) { log("main", `stopped after --limit ${limit}`); return; }
  if (Date.now() >= deadline) log("main", `reached --until ${until}, writing report with ${nextPending() ? "files still pending" : "queue empty"}`);
  await runMorning();
  log("main", "run finished");
}

main().catch((e) => { log("main", `FATAL ${e?.stack ?? e}`); process.exit(1); });
