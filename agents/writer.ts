import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";
import { log } from "../state/log.js";
import { run } from "../state/run.js";

const TIMEOUT_S = 300;

/** Ask Tirion (headless) to write a Vitest file for one source file. */
export async function writeTests(srcPath: string, testPath: string, feedback: string | null, round = 1) {
  const name = basename(srcPath, ".ts");
  const prompt = [
    round === 2
      ? `Existing tests for ${srcPath} are in ${testPath.replace(".edge.test.ts", ".test.ts")} (do not edit them). Write ADDITIONAL Vitest tests into ${testPath} for the branches and edge cases those tests miss: boundary values, empty inputs, every switch case, every thrown error.`
      : `Write Vitest unit tests for ${srcPath} into ${testPath}.`,
    `Import from "../src/${name}.js" and from "vitest" (describe, it, expect). Read the source first.`,
    "Cover every exported function, every branch, edge case and thrown error.",
    "Use the real exported types from the source; the file must pass `npx tsc --noEmit -p .` with zero errors, then `npx vitest run` on it.",
    "Only create or edit that one test file. Do not change any source file. Do not run commands that modify other files.",
    feedback ? `A previous attempt failed. Fix this:\n${feedback.slice(0, 3000)}` : "",
  ].join("\n");
  // prompt goes through a file: no shell quoting of free text
  mkdirSync("logs/prompts", { recursive: true });
  const promptFile = `logs/prompts/${name}.r${round}.txt`;
  writeFileSync(promptFile, prompt);
  mkdirSync(dirname(testPath), { recursive: true });

  const r = await run(
    "tirion",
    ["--mode", "build", "--access", "workspace", "--format", "result-json", "--timeout", String(TIMEOUT_S), "--prompt", `@${promptFile}`],
    (TIMEOUT_S + 60) * 1000,
    false,
  );
  let res: any;
  try { res = JSON.parse(r.stdout); } catch { res = null; } // stdout is only the result JSON; progress goes to stderr
  const status = res?.outcome?.status ?? (r.timedOut ? "timeout" : "unparsed");
  const ok = r.code === 0 && res?.exit_code === 0;
  log("writer", `${srcPath}: tirion status=${status} exit=${res?.exit_code ?? r.code}`);
  // judge quota by Tirion's final verdict only: successful runs also list retried 429s in their history
  const verdict = `${res?.exit_classification ?? ""} ${res?.outcome?.reason ?? ""}`;
  const rateLimited = !ok && (
    /rate|quota/i.test(verdict) ||
    (/exhaust/i.test(verdict) && r.stdout.includes('"failure_kind":"rate_limit"')) || // retries ran out on 429s
    (!res && /\b429\b|quota|resource.?exhausted/i.test(r.out)));
  const head = rateLimited ? "tirion rate limited" : "tirion failed";
  return { ok, reason: ok ? "" : `${head} (status=${status}, ${verdict.trim()}): ${String(res?.final_text ?? r.out).slice(-1000)}` };
}
