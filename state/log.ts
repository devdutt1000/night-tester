import { appendFileSync, mkdirSync } from "node:fs";

mkdirSync("runs", { recursive: true });

export function log(agent: string, msg: string) {
  const line = `${new Date().toISOString()} [${agent}] ${msg}`;
  console.log(line);
  appendFileSync("runs/night-shift.log", line + "\n"); // runs/ is committed: hackathon proof
}

/** Next occurrence of HH:MM after now, so a restart after midnight keeps the same morning deadline. */
export function deadlineFor(hhmm: string | undefined, now = new Date()): number {
  if (!hhmm) return Infinity;
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(now);
  d.setHours(h, m, 0, 0);
  if (d <= now) d.setDate(d.getDate() + 1);
  return d.getTime();
}
