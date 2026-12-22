import { enqueue, queueRound2 } from "../state/db.js";
import { log } from "../state/log.js";
import { fullCoverage } from "./coverage.js";

const SONAR = "https://sonarcloud.io/api/measures/component_tree";

/** Per-file line coverage from SonarQube Cloud, or null if not configured / unreachable. */
async function sonarCoverage(): Promise<Record<string, number> | null> {
  const { SONAR_TOKEN, SONAR_PROJECT_KEY } = process.env;
  if (!SONAR_TOKEN || !SONAR_PROJECT_KEY) return null;
  try {
    const url = `${SONAR}?component=${encodeURIComponent(SONAR_PROJECT_KEY)}&metricKeys=coverage&qualifiers=FIL&ps=500`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${SONAR_TOKEN}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body: any = await res.json();
    const out: Record<string, number> = {};
    for (const c of body.components ?? []) {
      if (!c.path?.startsWith("demo-app/src/") || c.path.endsWith(".test.ts")) continue;
      out[c.path] = Number(c.measures?.find((m: any) => m.metric === "coverage")?.value ?? 0);
    }
    return Object.keys(out).length ? out : null;
  } catch (e) {
    log("scout", `SonarQube unavailable (${e}), falling back to local Vitest coverage`);
    return null;
  }
}

export const BRANCH_TARGET = Number(process.env.BRANCH_TARGET ?? 80);

/** After round 1: queue done files with weak branch coverage for edge-case tests. */
export async function scoutRound2(): Promise<number> {
  const { perFile } = await fullCoverage();
  const n = queueRound2(Object.fromEntries(Object.entries(perFile).map(([p, c]) => [p, c.branches])), BRANCH_TARGET);
  log("scout", `round 2: ${n} file(s) below ${BRANCH_TARGET}% branch coverage queued for edge-case tests`);
  return n;
}

/** Queue every source file with its current coverage. Already-tracked files keep their state. */
export async function scout() {
  let cov = await sonarCoverage();
  const source = cov ? "SonarQube" : "Vitest json-summary";
  if (!cov) cov = Object.fromEntries(Object.entries((await fullCoverage()).perFile).map(([p, c]) => [p, c.lines]));
  const files = Object.entries(cov).sort((a, b) => a[1] - b[1]);
  for (const [path, pct] of files) enqueue(path, pct);
  log("scout", `read coverage for ${files.length} files from ${source}; lowest: ${files.slice(0, 3).map(([p, c]) => `${p}=${c}%`).join(", ")}`);
}
