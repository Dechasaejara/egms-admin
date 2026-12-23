/** Evenly spaced indices for chart axis ticks so labels never collide. */
export function evenlySpacedTickIndices(length: number, maxTicks = 7): number[] {
  if (length <= 0) return [];
  const count = Math.min(Math.max(2, maxTicks), length);
  if (length <= count) {
    return Array.from({ length }, (_, index) => index);
  }

  const indices: number[] = [];
  for (let i = 0; i < count; i += 1) {
    indices.push(Math.round((i * (length - 1)) / (count - 1)));
  }
  return [...new Set(indices)];
}

export function evenlySpacedTicks<T>(items: readonly T[], maxTicks = 7): T[] {
  return evenlySpacedTickIndices(items.length, maxTicks).map((index) => items[index]!);
}
