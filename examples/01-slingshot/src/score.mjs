// Pure scoring logic (best-practices §4: pure, serialisable, unit-testable).
// A block is { points: number, toppled: boolean }.
export const ALL_TOPPLED_BONUS = 50;

export function scoreForToppled(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return 0;
  let total = 0;
  for (const b of blocks) if (b && b.toppled) total += b.points || 0;
  const allToppled = blocks.every(b => b && b.toppled);
  if (allToppled) total += ALL_TOPPLED_BONUS;
  return total;
}
