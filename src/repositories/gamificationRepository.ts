import type { XpSource } from "@/generated/prisma/client";
import type { BadgeTriggerType } from "@/lib/content-schemas";
import type { DbClient } from "./client";

// XP ledger, streaks and badges.

export function gamificationRepository(client: DbClient) {
  return {
    /**
     * Inserts one ledger row unless (user, source, sourceId) already exists.
     * The unique index makes this safe against double clicks and races.
     * Returns true if the row was new.
     */
    async addXpOnce(entry: { userId: string; source: XpSource; sourceId: string; amount: number; description: string }) {
      const { count } = await client.xpLedger.createMany({ data: [entry], skipDuplicates: true });
      return count > 0;
    },

    async totalXp(userId: string): Promise<number> {
      const result = await client.xpLedger.aggregate({ where: { userId }, _sum: { amount: true } });
      return result._sum.amount ?? 0;
    },

    /** Total XP per user, highest first. Pass userIds to limit, take for a top-N. */
    async xpTotals(options: { userIds?: string[]; take?: number } = {}): Promise<Map<string, number>> {
      const rows = await client.xpLedger.groupBy({
        by: ["userId"],
        where: options.userIds ? { userId: { in: options.userIds } } : undefined,
        _sum: { amount: true },
        orderBy: { _sum: { amount: "desc" } },
        take: options.take,
      });
      return new Map(rows.map((r) => [r.userId, r._sum.amount ?? 0]));
    },

    findStreak(userId: string) {
      return client.streak.findUnique({ where: { userId } });
    },

    saveStreak(userId: string, streak: { currentStreak: number; longestStreak: number; lastActiveDate: Date }) {
      return client.streak.upsert({ where: { userId }, update: streak, create: { userId, ...streak } });
    },

    allBadges() {
      return client.badge.findMany();
    },

    earnedBadges(userId: string) {
      return client.userBadge.findMany({ where: { userId }, select: { badgeId: true, earnedAt: true } });
    },

    async badgeCounts(userIds: string[]): Promise<Map<string, number>> {
      const rows = await client.userBadge.groupBy({
        by: ["userId"],
        where: { userId: { in: userIds } },
        _count: { id: true },
      });
      return new Map(rows.map((r) => [r.userId, r._count.id]));
    },

    /** Returns true if the badge was new for this user. */
    async addBadgeOnce(userId: string, badgeId: string) {
      const { count } = await client.userBadge.createMany({ data: [{ userId, badgeId }], skipDuplicates: true });
      return count > 0;
    },

    /** The learner's value for one badge trigger type. */
    async statFor(userId: string, type: BadgeTriggerType): Promise<number> {
      switch (type) {
        case "days_completed":
          return client.dayProgress.count({ where: { userId, status: "COMPLETED" } });
        case "streak_days":
          return (await client.streak.findUnique({ where: { userId } }))?.currentStreak ?? 0;
        case "quiz_perfect_score":
          return (
            await client.quizAttempt.findMany({ where: { userId, score: 100 }, select: { quizId: true }, distinct: ["quizId"] })
          ).length;
        case "quizzes_passed":
          return (
            await client.quizAttempt.findMany({ where: { userId, passed: true }, select: { quizId: true }, distinct: ["quizId"] })
          ).length;
        case "exams_passed":
          return (
            await client.examAttempt.findMany({ where: { userId, passed: true }, select: { examId: true }, distinct: ["examId"] })
          ).length;
        case "projects_completed":
          return client.projectProgress.count({ where: { userId, status: "COMPLETED" } });
      }
    },
  };
}

export type GamificationRepository = ReturnType<typeof gamificationRepository>;
