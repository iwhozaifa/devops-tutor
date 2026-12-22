import type { DbClient } from "./client";

// Site-wide aggregates for the admin pages.

export function statsRepository(client: DbClient) {
  return {
    countEnrollments() {
      return client.enrollment.count();
    },

    enrollmentsPerSubject() {
      return client.enrollment.groupBy({ by: ["subjectId"], _count: { id: true }, orderBy: { _count: { id: "desc" } } });
    },

    completionsSince(since: Date) {
      return client.dayProgress.findMany({
        where: { status: "COMPLETED", completedAt: { gte: since } },
        select: { userId: true, completedAt: true },
      });
    },

    async attemptStats(kind: "quiz" | "exam") {
      const model = kind === "quiz" ? client.quizAttempt : client.examAttempt;
      // Both models have the same score/passed columns; the union confuses TS
      const m = model as typeof client.quizAttempt;
      const [agg, passed] = await Promise.all([m.aggregate({ _count: { id: true }, _avg: { score: true } }), m.count({ where: { passed: true } })]);
      return { total: agg._count.id, averageScore: agg._avg.score, passed };
    },
  };
}

export type StatsRepository = ReturnType<typeof statsRepository>;
