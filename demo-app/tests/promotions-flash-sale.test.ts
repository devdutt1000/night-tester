import { describe, it, expect } from "vitest";
import {
  evaluateFlashSaleWindow,
  calculateFlashSaleTimeRemaining,
  isFlashSaleUpcoming,
} from "../src/promotions-flash-sale.js";

const START = "2026-01-01T10:00:00Z";
const END = "2026-01-01T12:00:00Z";
const BEFORE = "2026-01-01T09:00:00Z";
const DURING = "2026-01-01T11:00:00Z";
const AFTER = "2026-01-01T13:00:00Z";

describe("evaluateFlashSaleWindow", () => {
  it("throws when the current time string is empty", () => {
    expect(() => evaluateFlashSaleWindow("", START, END)).toThrow("Time strings are required");
  });

  it("throws when the start time string is empty", () => {
    expect(() => evaluateFlashSaleWindow(DURING, "", END)).toThrow("Time strings are required");
  });

  it("throws when the end time string is empty", () => {
    expect(() => evaluateFlashSaleWindow(DURING, START, "")).toThrow("Time strings are required");
  });

  it("throws when the current time cannot be parsed", () => {
    expect(() => evaluateFlashSaleWindow("not-a-date", START, END)).toThrow(
      "Invalid date format passed to flash sale window"
    );
  });

  it("throws when the start time cannot be parsed", () => {
    expect(() => evaluateFlashSaleWindow(DURING, "garbage", END)).toThrow(
      "Invalid date format passed to flash sale window"
    );
  });

  it("throws when the end time cannot be parsed", () => {
    expect(() => evaluateFlashSaleWindow(DURING, START, "garbage")).toThrow(
      "Invalid date format passed to flash sale window"
    );
  });

  it("returns true when the current time is inside the window", () => {
    expect(evaluateFlashSaleWindow(DURING, START, END)).toBe(true);
  });

  it("returns true when the current time equals the start (inclusive)", () => {
    expect(evaluateFlashSaleWindow(START, START, END)).toBe(true);
  });

  it("returns true when the current time equals the end (inclusive)", () => {
    expect(evaluateFlashSaleWindow(END, START, END)).toBe(true);
  });

  it("returns false when the current time is before the window", () => {
    expect(evaluateFlashSaleWindow(BEFORE, START, END)).toBe(false);
  });

  it("returns false when the current time is after the window", () => {
    expect(evaluateFlashSaleWindow(AFTER, START, END)).toBe(false);
  });

  it("returns false when the window is inverted (start after end)", () => {
    expect(evaluateFlashSaleWindow(DURING, END, START)).toBe(false);
  });
});

describe("calculateFlashSaleTimeRemaining", () => {
  it("throws when the current time cannot be parsed", () => {
    expect(() => calculateFlashSaleTimeRemaining("not-a-date", END)).toThrow("Invalid date format");
  });

  it("throws when the end time cannot be parsed", () => {
    expect(() => calculateFlashSaleTimeRemaining(DURING, "garbage")).toThrow("Invalid date format");
  });

  it("throws when an empty string is passed", () => {
    expect(() => calculateFlashSaleTimeRemaining("", END)).toThrow("Invalid date format");
  });

  it("returns the remaining milliseconds until the end", () => {
    // 11:00 -> 12:00 is one hour
    expect(calculateFlashSaleTimeRemaining(DURING, END)).toBe(60 * 60 * 1000);
  });

  it("returns 0 when the current time equals the end", () => {
    expect(calculateFlashSaleTimeRemaining(END, END)).toBe(0);
  });

  it("clamps to 0 when the current time is after the end", () => {
    expect(calculateFlashSaleTimeRemaining(AFTER, END)).toBe(0);
  });

  it("returns the full duration when the current time is before the start of the window", () => {
    expect(calculateFlashSaleTimeRemaining(BEFORE, END)).toBe(3 * 60 * 60 * 1000);
  });
});

describe("isFlashSaleUpcoming", () => {
  it("throws when the current time cannot be parsed", () => {
    expect(() => isFlashSaleUpcoming("not-a-date", START)).toThrow("Invalid date format");
  });

  it("throws when the start time cannot be parsed", () => {
    expect(() => isFlashSaleUpcoming(BEFORE, "garbage")).toThrow("Invalid date format");
  });

  it("throws when an empty string is passed", () => {
    expect(() => isFlashSaleUpcoming("", START)).toThrow("Invalid date format");
  });

  it("returns true when the sale has not started yet", () => {
    expect(isFlashSaleUpcoming(BEFORE, START)).toBe(true);
  });

  it("returns false when the current time equals the start", () => {
    expect(isFlashSaleUpcoming(START, START)).toBe(false);
  });

  it("returns false when the sale has already started", () => {
    expect(isFlashSaleUpcoming(DURING, START)).toBe(false);
  });
});
