import { calculateLevel, xpProgress } from "@/lib/gamification";
import { consumeEmailToken } from "@/lib/tokens";
import { repositories } from "@/repositories";

// Read models for the learner's own pages (layout, dashboard, profile,
// leaderboard) and their account data.

const { users, progress, gamification } = repositories;

/** XP, level and streak shown in the sidebar on every page. */
export async function getSidebarStats(userId: string) {
  const [totalXp, streak, account] = await Promise.all([
    gamification.totalXp(userId),
    gamification.findStreak(userId),
    users.emailStatus(userId),
  ]);
  return {
    xp: { ...xpProgress(totalXp), totalXp },
    streak: streak?.currentStreak ?? 0,
    unverifiedEmail: account && !account.emailVerified ? account.email : null,
  };
}

export async function getDashboard(userId: string) {
  const [streak, enrollments] = await Promise.all([gamification.findStreak(userId), progress.activeEnrollmentsWithDays(userId)]);

  // The first day not yet completed, across all enrolments
  let nextDay: { href: string; title: string; subjectTitle: string } | null = null;
  for (const enrollment of enrollments) {
    const day = enrollment.subject.modules.flatMap((m) => m.days).find((d) => d.progress[0]?.status !== "COMPLETED");
    if (day) {
      nextDay = {
        href: `/subjects/${enrollment.subject.slug}/curriculum/${day.dayNumber}`,
        title: `Day ${day.dayNumber}: ${day.title}`,
        subjectTitle: enrollment.subject.title,
      };
      break;
    }
  }

  return {
    streak: { current: streak?.currentStreak ?? 0, longest: streak?.longestStreak ?? 0 },
    enrollments,
    nextDay,
  };
}

export async function getProfile(userId: string) {
  const [user, totalXp, streak, daysCompleted, quizAttempts, examAttempts, allBadges, earned] = await Promise.all([
    users.findById(userId),
    gamification.totalXp(userId),
    gamification.findStreak(userId),
    progress.countCompletedDays(userId),
    progress.latestQuizAttemptsWithTitles(userId),
    progress.latestExamAttemptsWithTitles(userId),
    gamification.allBadges(),
    gamification.earnedBadges(userId),
  ]);
  if (!user) return null;

  const earnedAt = new Map(earned.map((b) => [b.badgeId, b.earnedAt]));
  return {
    user: { name: user.name, email: user.email, image: user.image, createdAt: user.createdAt, hasPassword: Boolean(user.passwordHash) },
    totalXp,
    level: xpProgress(totalXp),
    streak: { current: streak?.currentStreak ?? 0, longest: streak?.longestStreak ?? 0 },
    daysCompleted,
    quizAttempts: quizAttempts.map((a) => ({ id: a.id, title: a.quiz.title, score: a.score, passed: a.passed, completedAt: a.completedAt })),
    examAttempts: examAttempts.map((a) => ({
      id: a.id,
      title: a.exam.title,
      score: a.score,
      passed: a.passed,
      completedAt: a.completedAt,
      timeSpent: a.timeSpent,
    })),
    badges: allBadges.map((b) => ({
      id: b.id,
      slug: b.slug,
      title: b.title,
      description: b.description,
      icon: b.icon,
      category: b.category,
      earned: earnedAt.has(b.id),
      earnedAt: earnedAt.get(b.id)?.toISOString() ?? null,
    })),
    badgesEarned: earned.length,
  };
}

export async function getLeaderboard(limit = 20) {
  const totals = await gamification.xpTotals({ take: limit });
  const userIds = [...totals.keys()];
  const [profiles, badgeCounts] = await Promise.all([users.publicProfiles(userIds), gamification.badgeCounts(userIds)]);
  const byId = new Map(profiles.map((u) => [u.id, u]));

  return userIds.map((userId, index) => {
    const totalXp = totals.get(userId) ?? 0;
    return {
      rank: index + 1,
      userId,
      name: byId.get(userId)?.name ?? "Anonymous",
      image: byId.get(userId)?.image ?? null,
      totalXp,
      level: calculateLevel(totalXp),
      badgeCount: badgeCounts.get(userId) ?? 0,
    };
  });
}

export function exportAccountData(userId: string) {
  return users.exportData(userId);
}

/** Opening the link is the confirmation. */
export async function verifyEmail(token: string | undefined) {
  const result = token ? await consumeEmailToken(token, "VERIFY_EMAIL") : ({ ok: false, reason: "invalid" } as const);
  if (result.ok) await users.markEmailVerified(result.userId);
  return result;
}
