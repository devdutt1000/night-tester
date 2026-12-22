import { Review, ID } from './types.js';

export function createReview(id: ID, productId: ID, userId: ID, rating: number, comment: string): Review {
  if (!id || !productId || !userId) {
    throw new Error('ID, Product ID and User ID are required');
  }
  if (rating < 1 || rating > 5 || !Number.isInteger(rating)) {
    throw new Error('Rating must be an integer between 1 and 5');
  }
  if (!comment || comment.trim().length < 5) {
    throw new Error('Review comment must be at least 5 characters long');
  }

  return {
    id,
    productId,
    userId,
    rating,
    comment: comment.trim(),
    createdAt: '2025-01-01T00:00:00Z'
  };
}

export function filterReviewsByRating(reviews: ReadonlyArray<Review>, rating: number): ReadonlyArray<Review> {
  if (rating < 1 || rating > 5) {
    throw new Error('Rating filter must be between 1 and 5');
  }
  return reviews.filter(r => r.rating === rating);
}

export function sortReviewsByDate(reviews: ReadonlyArray<Review>, newestFirst: boolean): ReadonlyArray<Review> {
  const cloned = [...reviews];
  cloned.sort((a, b) => {
    const cmp = a.createdAt.localeCompare(b.createdAt);
    return newestFirst ? -cmp : cmp;
  });
  return cloned;
}

export function validateReviewText(comment: string): boolean {
  if (!comment || comment.trim().length === 0) {
    return false;
  }
  const bannedWords = ['spam', 'scam'];
  const lower = comment.toLowerCase();
  return !bannedWords.some(w => lower.includes(w));
}
