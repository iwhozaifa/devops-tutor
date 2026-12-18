import type { Badge, XpSource } from "@/generated/prisma/client";
import { badgeTriggerSchema, parseJsonColumn } from "@/lib/content-schemas";
import { calculateLevel, nextStreak, utcDayStart } from "@/lib/gamification";
import type { Repositories } from "@/repositories";

export interface GamificationResult {
  xpAwarded: number;
  totalXp: number;
  level: number;
  streak: { current: number; longest: number };
  newBadges: Badge[];
}

/**
 * XP, streak and badge rules. Takes the repositories to write through, so a
 * caller inside a transaction passes the transaction's repositories and every
 * write here joins that transaction.
 */
export function gamification(repos: Repositories) {
  const { gamification: store } = repos;

  /** Awards XP at most once per (user, source, sourceId). Returns XP actually awarded. */
  async function awardXp(userId: string, source: XpSource, sourceId: string, amount: number, description: string) {
    return (await store.addXpOnce({ userId, source, sourceId, amount, description })) ? amount : 0;
  }

  /** Records activity for today; the streak grows at most once per UTC day. */
  async function recordActivity(userId: string, now: Date) {
    const next = nextStreak(await store.findStreak(userId), now);
    return store.saveStreak(userId, { ...next, lastActiveDate: utcDayStart(now) });
  }

  /** Awards every badge whose trigger the learner now meets (plus its XP). */
  async function evaluateBadges(userId: string): Promise<Badge[]> {
    const earned = new Set((await store.earnedBadges(userId)).map((b) => b.badgeId));
    const unearned = (await store.allBadges()).filter((b) => !earned.has(b.id));

    const stats = new Map<string, number>();
    const newlyEarned: Badge[] = [];
    for (const badge of unearned) {
      const trigger = parseJsonColumn(badgeTriggerSchema, badge.trigger, `trigger of badge ${badge.slug}`);
      if (!stats.has(trigger.type)) stats.set(trigger.type, await store.statFor(userId, trigger.type));
      if (stats.get(trigger.type)! < trigger.value) continue;
      if (!(await store.addBadgeOnce(userId, badge.id))) continue;
      if (badge.xpReward > 0) await awardXp(userId, "BADGE_EARNED", badge.id, badge.xpReward, `Badge earned: ${badge.title}`);
      newlyEarned.push(badge);
    }
    return newlyEarned;
  }

  /** After a pass: evaluate badges, then report the learner's new totals. */
  async function afterPass(userId: string, xpAwarded: number): Promise<GamificationResult> {
    const newBadges = await evaluateBadges(userId);
    const totalXp = await store.totalXp(userId);
    const streak = await store.findStreak(userId);
    return {
      xpAwarded,
      totalXp,
      level: calculateLevel(totalXp),
      streak: { current: streak?.currentStreak ?? 0, longest: streak?.longestStreak ?? 0 },
      newBadges,
    };
  }

  return { awardXp, recordActivity, evaluateBadges, afterPass };
}
