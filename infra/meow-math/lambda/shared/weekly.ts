export interface WeekBase { weekId: string; baseStars: number }

/**
 * Weekly score = stars earned this week. On the first sync of a new week the baseline becomes
 * the stars the player had BEFORE this sync, so this sync's gain counts toward the new week.
 */
export function weeklyScore(
  stored: WeekBase | undefined, weekId: string, starsBefore: number, leaderboardStars: number,
): { base: WeekBase; score: number } {
  const base: WeekBase = stored && stored.weekId === weekId ? stored : { weekId, baseStars: starsBefore };
  return { base, score: Math.max(0, leaderboardStars - base.baseStars) };
}

export interface BoardRow { playerId: string; stars: number; reachedAt?: string; displayName?: string }

/** Highest stars first; ties go to whoever got there first; then by name so the order is stable. */
export function rankRows<T extends BoardRow>(rows: T[]): Array<T & { rank: number }> {
  return [...rows]
    .sort((a, b) =>
      b.stars - a.stars ||
      (a.reachedAt ?? '9').localeCompare(b.reachedAt ?? '9') ||
      (a.displayName ?? '').localeCompare(b.displayName ?? '') ||
      a.playerId.localeCompare(b.playerId))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}
