import { repositories } from "@/repositories";

// Read models for the admin pages. Access is checked by requireAdmin()
// (src/lib/admin.ts) at the top of each page before these run.

const { users, stats, content, gamification } = repositories;

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const percent = (part: number, whole: number) => (whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : "N/A");

async function subjectEnrollmentCounts() {
  const perSubject = await stats.enrollmentsPerSubject();
  const titles = new Map((await content.subjectTitles(perSubject.map((s) => s.subjectId))).map((s) => [s.id, s.title]));
  return perSubject.map((s) => ({ subjectId: s.subjectId, title: titles.get(s.subjectId) ?? "Unknown", count: s._count.id }));
}

export async function getAdminOverview() {
  const [totalUsers, totalEnrollments, recent, subjects, recentSignups] = await Promise.all([
    users.countUsers(),
    stats.countEnrollments(),
    stats.completionsSince(daysAgo(7)),
    subjectEnrollmentCounts(),
    users.recentSignups(10),
  ]);
  return {
    totalUsers,
    totalEnrollments,
    activeUsers7d: new Set(recent.map((r) => r.userId)).size,
    subjects,
    recentSignups,
  };
}

export async function searchUsers(query: string, page: number, pageSize: number) {
  const [found, total] = await users.searchUsers(query, (page - 1) * pageSize, pageSize);
  const xp = await gamification.xpTotals({ userIds: found.map((u) => u.id) });
  return {
    users: found.map((u) => ({ ...u, totalXp: xp.get(u.id) ?? 0 })),
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAnalytics() {
  const [completions, quiz, exam, topXp, subjects, modules, totalEnrollments] = await Promise.all([
    stats.completionsSince(daysAgo(30)),
    stats.attemptStats("quiz"),
    stats.attemptStats("exam"),
    gamification.xpTotals({ take: 10 }),
    subjectEnrollmentCounts(),
    content.modulesWithCompletionCounts(),
    stats.countEnrollments(),
  ]);

  // Distinct learners completing a day, per UTC date, for the last 30 days
  const activeByDate = new Map<string, Set<string>>();
  for (const c of completions) {
    if (!c.completedAt) continue;
    const key = c.completedAt.toISOString().slice(0, 10);
    if (!activeByDate.has(key)) activeByDate.set(key, new Set());
    activeByDate.get(key)!.add(c.userId);
  }
  const dailyActive = Array.from({ length: 30 }, (_, i) => {
    const date = daysAgo(29 - i).toISOString().slice(0, 10);
    return { date, count: activeByDate.get(date)?.size ?? 0 };
  });

  const profiles = new Map((await users.publicProfiles([...topXp.keys()])).map((u) => [u.id, u]));
  const topUsers = [...topXp].map(([userId, xp]) => ({
    userId,
    name: profiles.get(userId)?.name ?? null,
    email: profiles.get(userId)?.email ?? "",
    xp,
  }));

  const moduleCompletion = modules.map((m) => {
    const completed = m.days.reduce((sum, d) => sum + d._count.progress, 0);
    return { title: m.title, subject: m.subject.title, rate: percent(completed, m.days.length * totalEnrollments) };
  });

  return {
    dailyActive,
    quiz: { ...quiz, passRate: percent(quiz.passed, quiz.total) },
    exam: { ...exam, passRate: percent(exam.passed, exam.total) },
    topUsers,
    subjects,
    moduleCompletion,
  };
}
