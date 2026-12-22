import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { run } from "../state/run.js";

export const SRC = "demo-app/src";

export interface Cov { lines: number; branches: number }

/** Run the full suite with coverage. Returns pass/fail, output, and line/branch % per repo-relative file. */
export async function fullCoverage() {
  const r = await run("npx", ["vitest", "run", "--coverage"], 10 * 60_000);
  const perFile: Record<string, Cov> = {};
  try {
    const summary = JSON.parse(readFileSync("coverage/coverage-summary.json", "utf8"));
    for (const [abs, v] of Object.entries<any>(summary)) {
      if (abs === "total") continue;
      perFile[relative(process.cwd(), abs).replaceAll("\\", "/")] = { lines: v.lines.pct, branches: v.branches.pct };
    }
  } catch { /* no summary: suite crashed before coverage, caller sees ok=false */ }
  return { ok: r.code === 0 && !r.timedOut, out: r.out, perFile };
}
