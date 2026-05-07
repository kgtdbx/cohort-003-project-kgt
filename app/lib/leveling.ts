export function xpForNextLevel(level: number): number {
  return Math.round(80 * Math.pow(level, 1.3));
}

export function xpToLevel(totalXp: number): number {
  let level = 1;
  let accumulated = 0;
  while (true) {
    const needed = xpForNextLevel(level);
    if (accumulated + needed > totalXp) return level;
    accumulated += needed;
    level++;
  }
}

export function xpProgressInCurrentLevel(totalXp: number): {
  current: number;
  required: number;
  percentage: number;
} {
  const level = xpToLevel(totalXp);
  let accumulated = 0;
  for (let i = 1; i < level; i++) {
    accumulated += xpForNextLevel(i);
  }
  const current = totalXp - accumulated;
  const required = xpForNextLevel(level);
  const percentage = Math.round((current / required) * 100);
  return { current, required, percentage };
}
