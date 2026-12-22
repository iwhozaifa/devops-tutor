import type { Repositories, UnitOfWork } from "@/repositories";

// In-memory stand-ins for the repositories, so the services' rules can be
// unit-tested without a database. Only the methods the services call exist.

type Row = Record<string, unknown>;

export interface FakeContent {
  subjects?: Row[];
  days?: { id: string; title: string; subjectId: string }[];
  tasks?: { id: string; title: string; xpReward: number; subjectId: string }[];
  projects?: { id: string; title: string; xpReward: number; subjectId: string; steps: unknown }[];
  quizzes?: { id: string; passingScore: number; timeLimitMinutes: null; questions: Question[]; subjectId: string }[];
  exams?: { id: string; passingScore: number; timeLimitMinutes: number; questions: Question[]; subjectId: string }[];
  badges?: { id: string; slug: string; title: string; xpReward: number; trigger: unknown }[];
}

interface Question {
  id: string;
  options: unknown;
  explanation: string | null;
}

export function createFakeRepositories(content: FakeContent = {}, enrolled: [string, string][] = []) {
  const state = {
    enrollments: new Set(enrolled.map(([u, s]) => `${u}:${s}`)),
    xp: [] as { userId: string; source: string; sourceId: string; amount: number }[],
    streaks: new Map<string, { currentStreak: number; longestStreak: number; lastActiveDate: Date }>(),
    dayProgress: new Map<string, { status: string; completedAt: Date | null }>(),
    projectProgress: new Map<string, { currentStep: number; complete: boolean }>(),
    quizAttempts: [] as Row[],
    examAttempts: [] as Row[],
    examSessions: new Map<string, Date>(),
    userBadges: new Set<string>(),
    stats: new Map<string, number>(),
  };

  const repos = {
    content: {
      findPublishedSubject: async (id: string) => content.subjects?.find((s) => s.id === id) ?? null,
      findPublishedDay: async (id: string) => content.days?.find((d) => d.id === id) ?? null,
      findPublishedTask: async (id: string) => content.tasks?.find((t) => t.id === id) ?? null,
      findPublishedProject: async (id: string) => content.projects?.find((p) => p.id === id) ?? null,
      findPublishedQuiz: async (id: string) => content.quizzes?.find((q) => q.id === id) ?? null,
      findPublishedExam: async (id: string) => content.exams?.find((e) => e.id === id) ?? null,
    },
    progress: {
      isEnrolled: async (userId: string, subjectId: string) => state.enrollments.has(`${userId}:${subjectId}`),
      upsertEnrollment: async (userId: string, subjectId: string) => {
        state.enrollments.add(`${userId}:${subjectId}`);
        return { userId, subjectId, status: "ACTIVE" };
      },
      upsertDayProgress: async (userId: string, dayId: string, status: string, completedAt: Date | null) => {
        state.dayProgress.set(`${userId}:${dayId}`, { status, completedAt });
        return { userId, dayId, status, completedAt };
      },
      upsertTaskSubmission: async (userId: string, taskId: string, status: string, notes: string | null) => ({ userId, taskId, status, notes }),
      countIncompleteDays: async (userId: string, subjectId: string) =>
        (content.days ?? []).filter((d) => d.subjectId === subjectId && state.dayProgress.get(`${userId}:${d.id}`)?.status !== "COMPLETED").length,
      findProjectProgress: async (userId: string, projectId: string) => state.projectProgress.get(`${userId}:${projectId}`) ?? null,
      upsertProjectProgress: async (userId: string, projectId: string, currentStep: number, complete: boolean) => {
        state.projectProgress.set(`${userId}:${projectId}`, { currentStep, complete });
        return { userId, projectId, currentStep, status: complete ? "COMPLETED" : "IN_PROGRESS" };
      },
      createQuizAttempt: async (data: Row) => state.quizAttempts.push(data),
      createExamAttempt: async (data: Row) => state.examAttempts.push(data),
      examStartedAt: async (userId: string, examId: string) => state.examSessions.get(`${userId}:${examId}`) ?? null,
      startExamSession: async (userId: string, examId: string, at: Date) => {
        state.examSessions.set(`${userId}:${examId}`, at);
      },
      endExamSession: async (userId: string, examId: string) => state.examSessions.delete(`${userId}:${examId}`),
    },
    gamification: {
      addXpOnce: async (e: { userId: string; source: string; sourceId: string; amount: number }) => {
        if (state.xp.some((x) => x.userId === e.userId && x.source === e.source && x.sourceId === e.sourceId)) return false;
        state.xp.push(e);
        return true;
      },
      totalXp: async (userId: string) => state.xp.filter((x) => x.userId === userId).reduce((sum, x) => sum + x.amount, 0),
      findStreak: async (userId: string) => state.streaks.get(userId) ?? null,
      saveStreak: async (userId: string, s: { currentStreak: number; longestStreak: number; lastActiveDate: Date }) => {
        state.streaks.set(userId, s);
        return s;
      },
      allBadges: async () => content.badges ?? [],
      earnedBadges: async (userId: string) =>
        [...state.userBadges].filter((k) => k.startsWith(`${userId}:`)).map((k) => ({ badgeId: k.split(":")[1], earnedAt: new Date() })),
      addBadgeOnce: async (userId: string, badgeId: string) => {
        const key = `${userId}:${badgeId}`;
        if (state.userBadges.has(key)) return false;
        state.userBadges.add(key);
        return true;
      },
      statFor: async (_userId: string, type: string) => state.stats.get(type) ?? 0,
    },
  };

  // Tests run the "transaction" on the same fakes; real rollback is proven
  // against Postgres in tests/integration/transactions.test.ts.
  const inTransaction: UnitOfWork = (work) => work(repos as unknown as Repositories);

  return { repos: repos as unknown as Repositories, inTransaction, state };
}

/** A question whose correct answer is option "a". */
export function question(id: string): Question {
  return {
    id,
    explanation: null,
    options: [
      { id: "a", text: "Right", isCorrect: true },
      { id: "b", text: "Wrong", isCorrect: false },
    ],
  };
}
