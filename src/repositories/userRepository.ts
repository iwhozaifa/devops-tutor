import type { DbClient } from "./client";

// User accounts and the admin/leaderboard views over them.

export function userRepository(client: DbClient) {
  return {
    findById(userId: string) {
      return client.user.findUnique({ where: { id: userId } });
    },

    emailStatus(userId: string) {
      return client.user.findUnique({ where: { id: userId }, select: { email: true, emailVerified: true } });
    },

    /** Sets emailVerified once; a second call changes nothing. */
    markEmailVerified(userId: string) {
      return client.user.updateMany({ where: { id: userId, emailVerified: null }, data: { emailVerified: new Date() } });
    },

    publicProfiles(userIds: string[]) {
      return client.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, image: true, email: true } });
    },

    /** Everything stored about one learner (never the password hash). */
    async exportData(userId: string) {
      const where = { userId };
      const [profile, enrollments, dayProgress, quizAttempts, examAttempts, taskSubmissions, projectProgress, xpLedger, badges, streak] =
        await Promise.all([
          client.user.findUnique({
            where: { id: userId },
            select: { id: true, name: true, email: true, emailVerified: true, image: true, role: true, createdAt: true, updatedAt: true },
          }),
          client.enrollment.findMany({ where, include: { subject: { select: { slug: true, title: true } } } }),
          client.dayProgress.findMany({ where }),
          client.quizAttempt.findMany({ where }),
          client.examAttempt.findMany({ where }),
          client.taskSubmission.findMany({ where }),
          client.projectProgress.findMany({ where }),
          client.xpLedger.findMany({ where, orderBy: { createdAt: "asc" } }),
          client.userBadge.findMany({ where, include: { badge: { select: { slug: true, title: true } } } }),
          client.streak.findUnique({ where }),
        ]);
      return profile
        ? { profile, enrollments, dayProgress, quizAttempts, examAttempts, taskSubmissions, projectProgress, xpLedger, badges, streak }
        : null;
    },

    // ─── Admin ──────────────────────────────────────────────
    searchUsers(query: string, skip: number, take: number) {
      const where = query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" as const } },
              { email: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {};
      return Promise.all([
        client.user.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take,
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            _count: { select: { enrollments: true } },
            streak: { select: { currentStreak: true } },
          },
        }),
        client.user.count({ where }),
      ]);
    },

    countUsers() {
      return client.user.count();
    },

    recentSignups(take: number) {
      return client.user.findMany({
        orderBy: { createdAt: "desc" },
        take,
        select: { id: true, name: true, email: true, createdAt: true },
      });
    },
  };
}

export type UserRepository = ReturnType<typeof userRepository>;
