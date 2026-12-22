import { describe, it, expect } from "vitest";
import { deadlineFor } from "./log.js";

describe("deadlineFor", () => {
  it("picks the next HH:MM, rolling to tomorrow when it has passed", () => {
    const evening = new Date(2026, 11, 22, 23, 0);
    expect(new Date(deadlineFor("07:30", evening))).toEqual(new Date(2026, 11, 23, 7, 30));
    const afterMidnight = new Date(2026, 11, 23, 2, 0); // restart mid-run keeps the same morning
    expect(new Date(deadlineFor("07:30", afterMidnight))).toEqual(new Date(2026, 11, 23, 7, 30));
    expect(deadlineFor(undefined)).toBe(Infinity);
  });
});
