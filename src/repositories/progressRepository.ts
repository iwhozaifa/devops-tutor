import type { Prisma, ProgressStatus, TaskStatus } from "@/generated/prisma/client";
import type { DbClient } from "./client";

// A learner's own records: enrolments, day/task/project progress and
// quiz/exam attempts.

export function progressRepository(client: DbClient) {
  return {
    // ─── Enrolment ──────────────────────────────────────────
    async isEnrolled(userId: string, subjectId: string): Promise<boolean> {
      const enrollment = await client.enrollment.findUnique({
        where: { userId_subjectId: { userId, subjectId } },
        select: { id: true },
      });
      return enrollment !== null;
    },

    upsertEnrollment(userId: string, subjectId: string) {
      return client.enrollment.upsert({
        where: { userId_subjectId: { userId, subjectId } },
        update: { status: "ACTIVE" },
        create: { userId, subjectId, status: "ACTIVE" },
      });
    },

    activeEnrollmentsWithDays(userId: string) {
      return client.enrollment.findMany({
        where: { userId, status: "ACTIVE" },
        include: {
          subject: {
            include: {
              modules: {
                include: {
                  days: { include: { progress: { where: { userId } } }, orderBy: { dayNumber: "asc" } },
                },
                orderBy: { sortOrder: "asc" },
              },
            },
          },
        },
      });
    },

    // ─── Days, tasks, projects ──────────────────────────────
    upsertDayProgress(userId: string, dayId: string, status: ProgressStatus, completedAt: Date | null) {
      return client.dayProgress.upsert({
        where: { userId_dayId: { userId, dayId } },
        update: { status, completedAt },
        create: { userId, dayId, status, completedAt },
      });
    },

    countCompletedDays(userId: string) {
      return client.dayProgress.count({ where: { userId, status: "COMPLETED" } });
    },

    /** Days of the subject the learner has not completed yet. */
    countIncompleteDays(userId: string, subjectId: string) {
      return client.day.count({
        where: { module: { subjectId }, progress: { none: { userId, status: "COMPLETED" } } },
      });
    },

    upsertTaskSubmission(userId: string, taskId: string, status: TaskStatus, notes: string | null) {
      return client.taskSubmission.upsert({
        where: { userId_taskId: { userId, taskId } },
        create: { userId, taskId, status, notes },
        update: { status, notes, submittedAt: new Date() },
      });
    },

    taskSubmissions(userId: string, taskIds: string[]) {
      return client.taskSubmission.findMany({ where: { userId, taskId: { in: taskIds } } });
    },

    findProjectProgress(userId: string, projectId: string) {
      return client.projectProgress.findUnique({ where: { userId_projectId: { userId, projectId } } });
    },

    projectProgressFor(userId: string, projectIds: string[]) {
      return client.projectProgress.findMany({ where: { userId, projectId: { in: projectIds } } });
    },

    upsertProjectProgress(userId: string, projectId: string, currentStep: number, complete: boolean) {
      const status = complete ? "COMPLETED" : "IN_PROGRESS";
      return client.projectProgress.upsert({
        where: { userId_projectId: { userId, projectId } },
        create: { userId, projectId, currentStep, status, completedAt: complete ? new Date() : null },
        update: { currentStep, status, completedAt: complete ? new Date() : undefined },
      });
    },

    // ─── Attempts ───────────────────────────────────────────
    createQuizAttempt(data: { userId: string; quizId: string; score: number; passed: boolean; answers: Prisma.InputJsonValue }) {
      return client.quizAttempt.create({ data });
    },

    createExamAttempt(data: {
      userId: string;
      examId: string;
      score: number;
      passed: boolean;
      answers: Prisma.InputJsonValue;
      timeSpent: number;
    }) {
      return client.examAttempt.create({ data });
    },

    // ─── Exam sessions (server-side exam clock) ─────────────
    async examStartedAt(userId: string, examId: string) {
      const session = await client.examSession.findUnique({ where: { userId_examId: { userId, examId } } });
      return session?.startedAt ?? null;
    },

    async startExamSession(userId: string, examId: string, startedAt: Date) {
      await client.examSession.upsert({
        where: { userId_examId: { userId, examId } },
        create: { userId, examId, startedAt },
        update: { startedAt },
      });
    },

    /** Ends the session; returns false if there was none (already submitted). */
    async endExamSession(userId: string, examId: string) {
      const { count } = await client.examSession.deleteMany({ where: { userId, examId } });
      return count > 0;
    },

    recentQuizAttempts(userId: string, quizId: string) {
      return client.quizAttempt.findMany({ where: { userId, quizId }, orderBy: { completedAt: "desc" }, take: 5 });
    },

    recentExamAttempts(userId: string, examId: string) {
      return client.examAttempt.findMany({ where: { userId, examId }, orderBy: { completedAt: "desc" }, take: 5 });
    },

    latestQuizAttemptsWithTitles(userId: string) {
      return client.quizAttempt.findMany({
        where: { userId },
        orderBy: { completedAt: "desc" },
        take: 10,
        include: { quiz: { select: { title: true } } },
      });
    },

    latestExamAttemptsWithTitles(userId: string) {
      return client.examAttempt.findMany({
        where: { userId },
        orderBy: { completedAt: "desc" },
        take: 10,
        include: { exam: { select: { title: true } } },
      });
    },
  };
}

export type ProgressRepository = ReturnType<typeof progressRepository>;
