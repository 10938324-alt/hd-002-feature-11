export const APPEAL_THRESHOLD = 3;

function getValidReviews(reviews = []) {
  return reviews.filter((review) => (review.appealCount || 0) < APPEAL_THRESHOLD);
}

export function getAverageRating(reviews = []) {
  const validReviews = getValidReviews(reviews);
  if (!validReviews.length) return 0;
  const total = validReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0);
  return Number((total / validReviews.length).toFixed(1));
}

export function getPositiveRate(reviews = []) {
  const validReviews = getValidReviews(reviews);
  if (!validReviews.length) return 0;
  const positiveCount = validReviews.filter((review) => Number(review.rating) >= 4).length;
  return Number(((positiveCount / validReviews.length) * 100).toFixed(0));
}

export function getReputationScore(skill) {
  const averageRating = getAverageRating(skill.reviews);
  const positiveRate = getPositiveRate(skill.reviews);
  const completionWeight = Math.min(skill.completedCount * 2, 40);
  return Math.round(averageRating * 12 + positiveRate * 0.35 + completionWeight);
}

export function getRankingScore(skill) {
  const positiveRate = getPositiveRate(skill.reviews);
  const averageRating = getAverageRating(skill.reviews);
  return skill.completedCount * 3 + positiveRate * 0.45 + averageRating * 8;
}

export function getStatusLabel(status, options) {
  return options.find((item) => item.value === status)?.label || status;
}
