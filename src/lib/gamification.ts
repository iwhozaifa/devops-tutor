// Pure XP, level and streak maths: no database, so it is unit-tested directly.
// The rules that read and write data live in src/services/gamificationService.ts.

// ─── XP Rules ─────────────────────────────────────────────

export function calculateLevel(totalXp: number): number {
  return Math.floor(Math.sqrt(totalXp / 100));
}

export function xpForLevel(level: number): number {
  return level * level * 100;
}

export function xpProgress(totalXp: number): {
  level: number;
  current: number;
  required: number;
  percentage: number;
} {
  const level = calculateLevel(totalXp);
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const current = totalXp - currentLevelXp;
  const required = nextLevelXp - currentLevelXp;
  return {
    level,
    current,
    required,
    percentage: required > 0 ? Math.round((current / required) * 100) : 0,
  };
}

// ─── Streaks ──────────────────────────────────────────────

function utcDay(date: Date): number {
  return Math.floor(date.getTime() / 86_400_000);
}

/** Midnight UTC of the given date's day. */
export function utcDayStart(date: Date): Date {
  return new Date(utcDay(date) * 86_400_000);
}

/** Pure streak transition, exported for testing. Days are UTC calendar days. */
export function nextStreak(
  prev: { currentStreak: number; longestStreak: number; lastActiveDate: Date | null } | null,
  now: Date
): { currentStreak: number; longestStreak: number } {
  if (!prev || !prev.lastActiveDate) {
    return { currentStreak: 1, longestStreak: Math.max(1, prev?.longestStreak ?? 0) };
  }
  const gap = utcDay(now) - utcDay(prev.lastActiveDate);
  if (gap <= 0) {
    return { currentStreak: prev.currentStreak, longestStreak: prev.longestStreak };
  }
  const currentStreak = gap === 1 ? prev.currentStreak + 1 : 1;
  return { currentStreak, longestStreak: Math.max(prev.longestStreak, currentStreak) };
}
