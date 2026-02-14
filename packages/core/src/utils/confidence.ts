/**
 * Clamp a confidence score to [0, 1].
 */
export function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * Compute a weighted confidence score from multiple signals.
 * Each signal has a value (0–1) and a weight.
 */
export function weightedConfidence(
  signals: Array<{ value: number; weight: number }>
): number {
  if (signals.length === 0) return 0;
  let totalWeight = 0;
  let weightedSum = 0;
  for (const { value, weight } of signals) {
    weightedSum += clamp(value) * weight;
    totalWeight += weight;
  }
  if (totalWeight === 0) return 0;
  return clamp(weightedSum / totalWeight);
}

/**
 * Combine multiple confidence scores by taking the max, then boosting.
 * Used when multiple independent signals suggest the same finding.
 */
export function combineConfidence(scores: number[]): number {
  if (scores.length === 0) return 0;
  const maxScore = Math.max(...scores);
  const boost = (scores.length - 1) * 0.05;
  return clamp(maxScore + boost);
}
