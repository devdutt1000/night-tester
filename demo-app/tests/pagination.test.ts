import { describe, it, expect } from "vitest";
import {
  paginate,
  validatePaginationParams,
  calculateOffset
} from "../src/pagination.js";
import type { PageResult } from "../src/pagination.js";

describe("pagination", () => {
  const items = ["a", "b", "c", "d", "e"];

  describe("paginate", () => {
    it("returns the first page with next but no previous", () => {
      const result: PageResult<string> = paginate(items, 1, 2);
      expect(result.items).toEqual(["a", "b"]);
      expect(result.totalItems).toBe(5);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(2);
      expect(result.totalPages).toBe(3);
      expect(result.hasNext).toBe(true);
      expect(result.hasPrevious).toBe(false);
    });

    it("returns a middle page with both next and previous", () => {
      const result = paginate(items, 2, 2);
      expect(result.items).toEqual(["c", "d"]);
      expect(result.hasNext).toBe(true);
      expect(result.hasPrevious).toBe(true);
    });

    it("returns a partial last page with no next", () => {
      const result = paginate(items, 3, 2);
      expect(result.items).toEqual(["e"]);
      expect(result.page).toBe(3);
      expect(result.hasNext).toBe(false);
      expect(result.hasPrevious).toBe(true);
    });

    it("clamps a page beyond the last page to the last page", () => {
      const result = paginate(items, 99, 2);
      expect(result.page).toBe(3);
      expect(result.items).toEqual(["e"]);
      expect(result.hasNext).toBe(false);
      expect(result.hasPrevious).toBe(true);
    });

    it("returns a single page when pageSize covers all items", () => {
      const result = paginate(items, 1, 10);
      expect(result.items).toEqual(items);
      expect(result.totalPages).toBe(1);
      expect(result.hasNext).toBe(false);
      expect(result.hasPrevious).toBe(false);
    });

    it("returns a single page when pageSize equals the item count", () => {
      const result = paginate(items, 1, 5);
      expect(result.items).toEqual(items);
      expect(result.totalPages).toBe(1);
      expect(result.hasNext).toBe(false);
    });

    it("handles an empty list as one empty page", () => {
      const result = paginate([], 1, 10);
      expect(result.items).toEqual([]);
      expect(result.totalItems).toBe(0);
      expect(result.totalPages).toBe(1);
      expect(result.page).toBe(1);
      expect(result.hasNext).toBe(false);
      expect(result.hasPrevious).toBe(false);
    });

    it("clamps any page number to 1 for an empty list", () => {
      const result = paginate([], 5, 10);
      expect(result.page).toBe(1);
      expect(result.items).toEqual([]);
    });

    it("works with a page size of 1", () => {
      const result = paginate(items, 4, 1);
      expect(result.items).toEqual(["d"]);
      expect(result.totalPages).toBe(5);
      expect(result.hasNext).toBe(true);
      expect(result.hasPrevious).toBe(true);
    });

    it("preserves generic item types", () => {
      const nums = [1, 2, 3];
      const result = paginate(nums, 2, 2);
      expect(result.items).toEqual([3]);
    });

    it("does not mutate the input array", () => {
      const copy = [...items];
      paginate(items, 2, 2);
      expect(items).toEqual(copy);
    });

    it("throws when page is less than 1", () => {
      expect(() => paginate(items, 0, 2)).toThrow(
        "Page number must be 1 or greater"
      );
      expect(() => paginate(items, -1, 2)).toThrow(
        "Page number must be 1 or greater"
      );
    });

    it("throws when pageSize is less than 1", () => {
      expect(() => paginate(items, 1, 0)).toThrow("Page size must be positive");
      expect(() => paginate(items, 1, -3)).toThrow("Page size must be positive");
    });

    it("checks page before pageSize when both are invalid", () => {
      expect(() => paginate(items, 0, 0)).toThrow(
        "Page number must be 1 or greater"
      );
    });
  });

  describe("validatePaginationParams", () => {
    it("accepts valid params", () => {
      expect(validatePaginationParams(1, 1)).toBe(true);
      expect(validatePaginationParams(3, 20)).toBe(true);
    });

    it("accepts the pageSize upper bound of 200", () => {
      expect(validatePaginationParams(1, 200)).toBe(true);
    });

    it("rejects a pageSize above 200", () => {
      expect(validatePaginationParams(1, 201)).toBe(false);
    });

    it("rejects a page less than 1", () => {
      expect(validatePaginationParams(0, 10)).toBe(false);
      expect(validatePaginationParams(-1, 10)).toBe(false);
    });

    it("rejects a pageSize less than 1", () => {
      expect(validatePaginationParams(1, 0)).toBe(false);
      expect(validatePaginationParams(1, -5)).toBe(false);
    });
  });

  describe("calculateOffset", () => {
    it("returns 0 for the first page", () => {
      expect(calculateOffset(1, 10)).toBe(0);
    });

    it("returns (page - 1) * pageSize for later pages", () => {
      expect(calculateOffset(2, 10)).toBe(10);
      expect(calculateOffset(4, 25)).toBe(75);
    });

    it("returns 0 when pageSize is 1 and page is 1", () => {
      expect(calculateOffset(1, 1)).toBe(0);
    });

    it("throws when page is less than 1", () => {
      expect(() => calculateOffset(0, 10)).toThrow(
        "Page and pageSize must be positive"
      );
    });

    it("throws when pageSize is less than 1", () => {
      expect(() => calculateOffset(1, 0)).toThrow(
        "Page and pageSize must be positive"
      );
    });
  });
});
