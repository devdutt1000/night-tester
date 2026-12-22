import { describe, it, expect } from "vitest";

describe("checkpoint db", () => {
  it("queues lowest coverage first, resumes interrupted work without burning a try", async () => {
    process.env.DB_PATH = ":memory:";
    const { enqueue, update, nextPending, resumeInterrupted, allFiles } = await import("./db.js");
    enqueue("a.ts", 50);
    enqueue("b.ts", 10);
    enqueue("b.ts", 99); // re-scout must not reset a tracked file
    expect(nextPending()?.path).toBe("b.ts");
    update("b.ts", { status: "writing", tries: 1 });
    expect(nextPending()?.path).toBe("a.ts");
    expect(resumeInterrupted()).toBe(1); // simulated crash mid-write
    const b = allFiles().find((f) => f.path === "b.ts")!;
    expect([b.status, b.tries, b.cov_before]).toEqual(["pending", 0, 10]);
  });

  it("round 2 re-queues only weak round-1 files, once", async () => {
    const { enqueue, update, queueRound2, allFiles } = await import("./db.js");
    enqueue("c.ts", 0);
    enqueue("d.ts", 0);
    update("c.ts", { status: "done", tries: 2 });
    update("d.ts", { status: "done" });
    expect(queueRound2({ "c.ts": 40, "d.ts": 95 }, 80)).toBe(1);
    expect(queueRound2({ "c.ts": 40, "d.ts": 95 }, 80)).toBe(0); // restart: no double queue
    const c = allFiles().find((f) => f.path === "c.ts")!;
    expect([c.status, c.round, c.tries, c.cov_before]).toEqual(["pending", 2, 0, 40]);
  });

  it("re-queues files that failed only on model quota", async () => {
    const { enqueue, update, requeueQuotaFailures, allFiles } = await import("./db.js");
    enqueue("q.ts", 0);
    enqueue("r.ts", 0);
    update("q.ts", { status: "skipped", tries: 2, error: "tirion failed (status=failed, failure failed): ..." });
    update("r.ts", { status: "skipped", tries: 2, error: "tests failed: expected 1" });
    expect(requeueQuotaFailures()).toBe(1);
    const q = allFiles().find((f) => f.path === "q.ts")!;
    expect([q.status, q.tries]).toEqual(["pending", 0]);
  });
});
