import { describe, it, expect } from "vitest";
import {
  createReview,
  filterReviewsByRating,
  sortReviewsByDate,
  validateReviewText
} from "../src/reviews.js";
import type { Review } from "../src/types.js";

function makeReview(
  rating: number,
  createdAt = "2026-01-01T00:00:00Z",
  id = "r"
): Review {
  return {
    id,
    productId: "p1",
    userId: "u1",
    rating,
    comment: "Solid product",
    createdAt
  };
}

describe("reviews", () => {
  describe("createReview", () => {
    it("creates a review with trimmed comment and fixed createdAt", () => {
      const review = createReview("r1", "p1", "u1", 4, "  Great value  ");
      expect(review).toEqual({
        id: "r1",
        productId: "p1",
        userId: "u1",
        rating: 4,
        comment: "Great value",
        createdAt: "2025-01-01T00:00:00Z"
      });
    });

    it("throws when id, productId or userId is empty", () => {
      const msg = "ID, Product ID and User ID are required";
      expect(() => createReview("", "p1", "u1", 3, "Fine comment")).toThrow(msg);
      expect(() => createReview("r1", "", "u1", 3, "Fine comment")).toThrow(msg);
      expect(() => createReview("r1", "p1", "", 3, "Fine comment")).toThrow(msg);
    });

    it("accepts boundary ratings 1 and 5", () => {
      expect(createReview("r1", "p1", "u1", 1, "Fine comment").rating).toBe(1);
      expect(createReview("r1", "p1", "u1", 5, "Fine comment").rating).toBe(5);
    });

    it("throws for ratings outside 1..5", () => {
      const msg = "Rating must be an integer between 1 and 5";
      expect(() => createReview("r1", "p1", "u1", 0, "Fine comment")).toThrow(msg);
      expect(() => createReview("r1", "p1", "u1", 6, "Fine comment")).toThrow(msg);
      expect(() => createReview("r1", "p1", "u1", -1, "Fine comment")).toThrow(msg);
    });

    it("throws for non-integer ratings", () => {
      const msg = "Rating must be an integer between 1 and 5";
      expect(() => createReview("r1", "p1", "u1", 2.5, "Fine comment")).toThrow(msg);
      expect(() => createReview("r1", "p1", "u1", NaN, "Fine comment")).toThrow(msg);
    });

    it("throws when comment is empty", () => {
      expect(() => createReview("r1", "p1", "u1", 3, "")).toThrow(
        "Review comment must be at least 5 characters long"
      );
    });

    it("accepts a comment of exactly 5 characters after trimming", () => {
      expect(createReview("r1", "p1", "u1", 3, "  abcde  ").comment).toBe("abcde");
    });

    it("throws when trimmed comment is shorter than 5 characters", () => {
      expect(() => createReview("r1", "p1", "u1", 3, "  abcd  ")).toThrow(
        "Review comment must be at least 5 characters long"
      );
      expect(() => createReview("r1", "p1", "u1", 3, "     ")).toThrow(
        "Review comment must be at least 5 characters long"
      );
    });
  });

  describe("filterReviewsByRating", () => {
    const reviews = [makeReview(5, "2026-01-01", "a"), makeReview(3, "2026-01-02", "b"), makeReview(5, "2026-01-03", "c")];

    it("returns only reviews with the matching rating", () => {
      const result = filterReviewsByRating(reviews, 5);
      expect(result.map(r => r.id)).toEqual(["a", "c"]);
    });

    it("returns an empty array when no review matches", () => {
      expect(filterReviewsByRating(reviews, 1)).toEqual([]);
    });

    it("returns an empty array for an empty input", () => {
      expect(filterReviewsByRating([], 3)).toEqual([]);
    });

    it("accepts boundary filter values 1 and 5", () => {
      expect(() => filterReviewsByRating(reviews, 1)).not.toThrow();
      expect(() => filterReviewsByRating(reviews, 5)).not.toThrow();
    });

    it("throws when the filter rating is outside 1..5", () => {
      const msg = "Rating filter must be between 1 and 5";
      expect(() => filterReviewsByRating(reviews, 0)).toThrow(msg);
      expect(() => filterReviewsByRating(reviews, 6)).toThrow(msg);
    });
  });

  describe("sortReviewsByDate", () => {
    const reviews = [
      makeReview(3, "2026-02-10T00:00:00Z", "mid"),
      makeReview(4, "2026-01-01T00:00:00Z", "old"),
      makeReview(5, "2026-03-05T00:00:00Z", "new")
    ];

    it("sorts oldest first when newestFirst is false", () => {
      const result = sortReviewsByDate(reviews, false);
      expect(result.map(r => r.id)).toEqual(["old", "mid", "new"]);
    });

    it("sorts newest first when newestFirst is true", () => {
      const result = sortReviewsByDate(reviews, true);
      expect(result.map(r => r.id)).toEqual(["new", "mid", "old"]);
    });

    it("does not mutate the input array", () => {
      const snapshot = reviews.map(r => r.id);
      sortReviewsByDate(reviews, true);
      expect(reviews.map(r => r.id)).toEqual(snapshot);
    });

    it("returns a new array instance", () => {
      const result = sortReviewsByDate(reviews, false);
      expect(result).not.toBe(reviews);
    });

    it("returns an empty array for empty input", () => {
      expect(sortReviewsByDate([], true)).toEqual([]);
      expect(sortReviewsByDate([], false)).toEqual([]);
    });

    it("keeps a single review unchanged", () => {
      const single = [makeReview(2, "2026-01-01T00:00:00Z", "only")];
      expect(sortReviewsByDate(single, true).map(r => r.id)).toEqual(["only"]);
    });

    it("keeps original relative order for equal timestamps", () => {
      const tied = [
        makeReview(1, "2026-01-01T00:00:00Z", "first"),
        makeReview(2, "2026-01-01T00:00:00Z", "second")
      ];
      expect(sortReviewsByDate(tied, false).map(r => r.id)).toEqual(["first", "second"]);
    });
  });

  describe("validateReviewText", () => {
    it("returns true for clean text", () => {
      expect(validateReviewText("Works really well")).toBe(true);
    });

    it("returns false for an empty string", () => {
      expect(validateReviewText("")).toBe(false);
    });

    it("returns false for whitespace-only text", () => {
      expect(validateReviewText("   \t  ")).toBe(false);
    });

    it("rejects banned words regardless of case", () => {
      expect(validateReviewText("This is SPAM")).toBe(false);
      expect(validateReviewText("What a Scam")).toBe(false);
    });

    it("rejects banned words appearing as substrings", () => {
      expect(validateReviewText("spammy seller")).toBe(false);
      expect(validateReviewText("scammers everywhere")).toBe(false);
    });

    it("accepts text that does not contain banned words", () => {
      expect(validateReviewText("Fast shipping, good quality")).toBe(true);
    });
  });
});
