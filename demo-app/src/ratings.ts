import { Review } from './types.js';

export interface RatingSummary {
  readonly averageRating: number;
  readonly totalReviews: number;
  readonly ratingDistribution: Record<number, number>;
}

export function calculateRatingSummary(reviews: ReadonlyArray<Review>): RatingSummary {
  if (!reviews) {
    throw new Error('Reviews array required');
  }

  const distribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;

  for (const review of reviews) {
    const r = review.rating;
    if (r >= 1 && r <= 5) {
      distribution[r] = (distribution[r] || 0) + 1;
      sum += r;
    }
  }

  const totalReviews = reviews.length;
  const averageRating = totalReviews === 0 ? 0 : Math.round((sum / totalReviews) * 100) / 100;

  return {
    averageRating,
    totalReviews,
    ratingDistribution: distribution
  };
}

export function getStarRatingDisplay(averageRating: number): string {
  if (averageRating < 0 || averageRating > 5) {
    throw new Error('Average rating must be between 0 and 5');
  }
  const fullStars = Math.round(averageRating);
  return '★'.repeat(fullStars) + '☆'.repeat(5 - fullStars);
}

export function isHighlyRated(summary: RatingSummary, threshold: number = 4.0): boolean {
  if (threshold < 0 || threshold > 5) {
    throw new Error('Threshold must be between 0 and 5');
  }
  return summary.averageRating >= threshold && summary.totalReviews >= 3;
}
