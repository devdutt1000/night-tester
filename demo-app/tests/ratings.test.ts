import { describe, it, expect } from "vitest";
import {
  calculateRatingSummary,
  getStarRatingDisplay,
  isHighlyRated
} from "../src/ratings.js";
import type { RatingSummary } from "../src/ratings.js";
import type { Review } from "../src/types.js";

function makeReview(rating: number, id = "r"): Review {
  return {
    id,
    productId: "p1",
    userId: "u1",
    rating,
    comment: "",
    createdAt: "2026-01-01T00:00:00Z"
  };
}

function makeSummary(averageRating: number, totalReviews: number): RatingSummary {
  return {
    averageRating,
    totalReviews,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  };
}

describe("ratings", () => {
  describe("calculateRatingSummary", () => {
    it("throws when reviews is null or undefined", () => {
      expect(() =>
        calculateRatingSummary(null as unknown as ReadonlyArray<Review>)
      ).toThrow("Reviews array required");
      expect(() =>
        calculateRatingSummary(undefined as unknown as ReadonlyArray<Review>)
      ).toThrow("Reviews array required");
    });

    it("returns zeroed summary for an empty array", () => {
      const result = calculateRatingSummary([]);
      expect(result.averageRating).toBe(0);
      expect(result.totalReviews).toBe(0);
      expect(result.ratingDistribution).toEqual({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
    });

    it("counts each star rating in the distribution", () => {
      const reviews = [
        makeReview(1, "a"),
        makeReview(5, "b"),
        makeReview(5, "c"),
        makeReview(3, "d")
      ];
      const result = calculateRatingSummary(reviews);
      expect(result.totalReviews).toBe(4);
      expect(result.ratingDistribution).toEqual({ 1: 1, 2: 0, 3: 1, 4: 0, 5: 2 });
    });

    it("computes the average rounded to two decimals", () => {
      // 13 / 3 = 4.333... -> 4.33
      const a = calculateRatingSummary([makeReview(5), makeReview(4), makeReview(4)]);
      expect(a.averageRating).toBe(4.33);

      // 14 / 3 = 4.666... -> 4.67
      const b = calculateRatingSummary([makeReview(5), makeReview(5), makeReview(4)]);
      expect(b.averageRating).toBe(4.67);
    });

    it("returns the exact value when the average is whole", () => {
      const result = calculateRatingSummary([makeReview(2), makeReview(4)]);
      expect(result.averageRating).toBe(3);
    });

    it("ignores out-of-range ratings in distribution and sum but counts them in totalReviews", () => {
      const reviews = [makeReview(0, "a"), makeReview(6, "b"), makeReview(-1, "c"), makeReview(5, "d")];
      const result = calculateRatingSummary(reviews);
      expect(result.totalReviews).toBe(4);
      expect(result.ratingDistribution).toEqual({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 });
      // sum is 5 (only the valid review), divided by 4 total reviews
      expect(result.averageRating).toBe(1.25);
    });

    it("does not mutate the input array", () => {
      const reviews = [makeReview(3), makeReview(4)];
      const snapshot = reviews.map((r) => ({ ...r }));
      calculateRatingSummary(reviews);
      expect(reviews).toEqual(snapshot);
    });
  });

  describe("getStarRatingDisplay", () => {
    it("renders five empty stars for 0", () => {
      expect(getStarRatingDisplay(0)).toBe("☆☆☆☆☆");
    });

    it("renders five full stars for 5", () => {
      expect(getStarRatingDisplay(5)).toBe("★★★★★");
    });

    it("rounds the average to the nearest whole star", () => {
      expect(getStarRatingDisplay(3.49)).toBe("★★★☆☆");
      expect(getStarRatingDisplay(4.4)).toBe("★★★★☆");
    });

    it("rounds .5 up to the next star", () => {
      expect(getStarRatingDisplay(4.5)).toBe("★★★★★");
      expect(getStarRatingDisplay(0.5)).toBe("★☆☆☆☆");
    });

    it("throws for a value below 0", () => {
      expect(() => getStarRatingDisplay(-0.1)).toThrow("Average rating must be between 0 and 5");
    });

    it("throws for a value above 5", () => {
      expect(() => getStarRatingDisplay(5.1)).toThrow("Average rating must be between 0 and 5");
    });
  });

  describe("isHighlyRated", () => {
    it("uses 4.0 as the default threshold", () => {
      expect(isHighlyRated(makeSummary(4, 3))).toBe(true);
      expect(isHighlyRated(makeSummary(3.99, 10))).toBe(false);
    });

    it("requires at least three reviews", () => {
      expect(isHighlyRated(makeSummary(5, 2))).toBe(false);
      expect(isHighlyRated(makeSummary(5, 0))).toBe(false);
      expect(isHighlyRated(makeSummary(5, 3))).toBe(true);
    });

    it("treats an average equal to the threshold as highly rated", () => {
      expect(isHighlyRated(makeSummary(4.5, 3), 4.5)).toBe(true);
    });

    it("respects a custom threshold", () => {
      expect(isHighlyRated(makeSummary(3, 3), 3)).toBe(true);
      expect(isHighlyRated(makeSummary(3, 3), 3.5)).toBe(false);
    });

    it("accepts the boundary thresholds 0 and 5", () => {
      expect(isHighlyRated(makeSummary(0, 3), 0)).toBe(true);
      expect(isHighlyRated(makeSummary(5, 3), 5)).toBe(true);
      expect(isHighlyRated(makeSummary(4.9, 3), 5)).toBe(false);
    });

    it("throws for a threshold below 0", () => {
      expect(() => isHighlyRated(makeSummary(4, 3), -1)).toThrow("Threshold must be between 0 and 5");
    });

    it("throws for a threshold above 5", () => {
      expect(() => isHighlyRated(makeSummary(4, 3), 6)).toThrow("Threshold must be between 0 and 5");
    });
  });
});
