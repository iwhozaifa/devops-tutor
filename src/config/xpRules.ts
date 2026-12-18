// Every XP amount the app awards, in one place. Tasks, projects and badges
// carry their own xpReward in the seed content (prisma/seed/), because those
// amounts belong to the content, not to the rules.
export const XP_RULES = {
  dayComplete: 100,
  projectStep: 50,
  examPass: 1000,
  quizPass: { base: 50, bonusPerPointAbovePass: 2, maxBonus: 60 },
} as const;

/** 50 XP for passing, plus 2 XP per point above the pass mark, capped at +60. */
export function quizPassXp(score: number, passingScore: number): number {
  const { base, bonusPerPointAbovePass, maxBonus } = XP_RULES.quizPass;
  return base + Math.min(maxBonus, Math.max(0, score - passingScore) * bonusPerPointAbovePass);
}
