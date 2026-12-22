import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";
import { log } from "../state/log.js";
import { run } from "../state/run.js";

const TIMEOUT_S = 300;
const MAX_REQUESTS = Number(process.env.TIRION_MAX_REQUESTS ?? 30); // caps model calls per file
// models that answered on the free Gemini key (probed 22 Dec 2026)
const MODELS = (process.env.TIRION_MODELS ?? "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.5-flash").split(",").map((m) => m.trim()).filter(Boolean);
let modelIdx = 0;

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

  // free-tier quotas are per model: on a rate limit, the same file goes to the next model at once
  let out = { ok: false, reason: "" };
  for (let i = 0; i < MODELS.length; i++) {
    out = await callTirion(srcPath, promptFile, MODELS[modelIdx]);
    // a written file goes to Checker even if Tirion ended "incomplete": Checker is the judge
    if (existsSync(testPath)) return { ok: true, reason: "" };
    if (!out.reason.startsWith("tirion rate limited")) break;
    const next = MODELS[(modelIdx + 1) % MODELS.length];
    log("writer", `${MODELS[modelIdx]} rate limited, switching to ${next}`);
    modelIdx = (modelIdx + 1) % MODELS.length;
  }
  return out;
}

async function callTirion(srcPath: string, promptFile: string, model: string) {
  const r = await run(
    "tirion",
    ["--mode", "build", "--access", "workspace", "--build-base-model", model, "--max-model-requests", String(MAX_REQUESTS),
      "--format", "result-json", "--timeout", String(TIMEOUT_S), "--prompt", `@${promptFile}`],
    (TIMEOUT_S + 60) * 1000,
    false,
  );
  let res: any;
  try { res = JSON.parse(r.stdout); } catch { res = null; } // stdout is only the result JSON; progress goes to stderr
  const status = res?.outcome?.status ?? (r.timedOut ? "timeout" : "unparsed");
  const ok = r.code === 0 && res?.exit_code === 0;
  log("writer", `${srcPath}: tirion (${model}) status=${status} exit=${res?.exit_code ?? r.code}`);
  // judge quota by Tirion's final verdict only: successful runs also list retried 429s in their history
  const verdict = `${res?.exit_classification ?? ""} ${res?.outcome?.reason ?? ""}`;
  const rateLimited = !ok && (
    /rate|quota/i.test(verdict) ||
    /RESOURCE_EXHAUSTED|exceeded your current quota/i.test(r.out) || // Google's daily free-tier quota
    (/exhaust/i.test(verdict) && /"failure_kind":"rate_limit"|"failure_http_status":503/.test(r.stdout)) || // retries ran out on 429/503
    (!res && /\b429\b|quota|resource.?exhausted/i.test(r.out)));
  const head = rateLimited ? "tirion rate limited" : "tirion failed";
  return { ok, reason: ok ? "" : `${head} (status=${status}, ${verdict.trim()}): ${String(res?.final_text ?? r.out).slice(-1000)}` };
}
