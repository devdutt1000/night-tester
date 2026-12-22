import { existsSync, rmSync } from "node:fs";
import { log } from "../state/log.js";
import { run } from "../state/run.js";
import { fullCoverage } from "./coverage.js";

export type CheckResult = { pass: boolean; after: number | null; reason: string }; // type alias: Omega tools must return JSON-shaped values

/**
 * Typechecks, then runs the WHOLE suite with coverage, so one run proves: the new tests pass,
 * no old test broke, and coverage of the target file went up.
 * On failure the test file is deleted so the suite stays green for the next file.
 */
/** round 1 measures line coverage, round 2 branch coverage. */
export async function check(srcPath: string, testPath: string, before: number, round = 1): Promise<CheckResult> {
  let result: CheckResult;
  let tsc;
  if (!existsSync(testPath)) {
    result = { pass: false, after: null, reason: `writer did not create ${testPath}` };
  } else if ((tsc = await run("npx", ["tsc", "--noEmit", "-p", "."], 5 * 60_000)).code !== 0) {
    // vitest strips types, so a test can pass here and still break CI's typecheck
    result = { pass: false, after: null, reason: "typecheck failed:\n" + tsc.out.slice(-3000) };
  } else {
    const r = await fullCoverage();
    const c = r.perFile[srcPath];
    const after = c ? (round === 2 ? c.branches : c.lines) : null;
    const metric = round === 2 ? "branch" : "line";
    if (!r.ok) result = { pass: false, after, reason: "tests failed:\n" + r.out.slice(-3000) };
    else if (after === null || after <= before) result = { pass: false, after, reason: `${metric} coverage did not rise (${before}% -> ${after}%)` };
    else result = { pass: true, after, reason: `${metric} coverage ${before}% -> ${after}%` };
  }
  if (!result.pass) rmSync(testPath, { force: true });
  log("checker", `${srcPath}: ${result.pass ? "PASS" : "FAIL"} ${result.reason.split("\n")[0]}`);
  return result;
}
