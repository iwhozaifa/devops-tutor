import type { DbClient } from "./client";

// Read-only access to the course content (subjects, modules, days, quizzes,
// exams, tasks, projects). Only published subjects are ever returned.

const published = { isPublished: true } as const;

export function contentRepository(client: DbClient) {
  return {
    // ─── Lookups used by the write services ────────────────
    async findPublishedDay(dayId: string) {
      const day = await client.day.findFirst({
        where: { id: dayId, module: { subject: published } },
        include: { module: { select: { subjectId: true } } },
      });
      return day && { id: day.id, title: day.title, subjectId: day.module.subjectId };
    },

    async findPublishedTask(taskId: string) {
      const task = await client.dailyTask.findFirst({
        where: { id: taskId, day: { module: { subject: published } } },
        include: { day: { select: { module: { select: { subjectId: true } } } } },
      });
      return task && { id: task.id, title: task.title, xpReward: task.xpReward, subjectId: task.day.module.subjectId };
    },

    async findPublishedProject(projectId: string) {
      const project = await client.project.findFirst({ where: { id: projectId, subject: published } });
      // A published subject is required above, so subjectId is set
      return project?.subjectId ? { ...project, subjectId: project.subjectId } : null;
    },

    async findPublishedQuiz(quizId: string) {
      const quiz = await client.quiz.findFirst({
        where: { id: quizId, day: { module: { subject: published } } },
        include: {
          questions: { orderBy: { sortOrder: "asc" } },
          day: { select: { module: { select: { subjectId: true } } } },
        },
      });
      return (
        quiz && {
          id: quiz.id,
          passingScore: quiz.passingScore,
          timeLimitMinutes: null,
          questions: quiz.questions,
          subjectId: quiz.day.module.subjectId,
        }
      );
    },

    async findPublishedExam(examId: string) {
      const exam = await client.exam.findFirst({
        where: { id: examId, certification: { subject: published } },
        include: {
          questions: { orderBy: { sortOrder: "asc" } },
          certification: { select: { subjectId: true } },
        },
      });
      return (
        exam && {
          id: exam.id,
          passingScore: exam.passingScore,
          timeLimitMinutes: exam.timeLimit,
          questions: exam.questions,
          subjectId: exam.certification.subjectId,
        }
      );
    },

    findPublishedSubject(subjectId: string) {
      return client.subject.findFirst({ where: { id: subjectId, ...published } });
    },

    // ─── Page reads ─────────────────────────────────────────
    listSubjectsWithDayCounts(userId?: string) {
      return client.subject.findMany({
        where: published,
        include: {
          modules: { include: { _count: { select: { days: true } } }, orderBy: { sortOrder: "asc" } },
          enrollments: userId ? { where: { userId } } : false,
        },
        orderBy: { sortOrder: "asc" },
      });
    },

    subjectWithDayProgress(slug: string, userId?: string) {
      return client.subject.findUnique({
        where: { slug, ...published },
        include: {
          modules: {
            include: {
              days: {
                include: { progress: userId ? { where: { userId } } : false },
                orderBy: { dayNumber: "asc" },
              },
            },
            orderBy: { sortOrder: "asc" },
          },
          enrollments: userId ? { where: { userId } } : false,
        },
      });
    },

    subjectBySlug(slug: string) {
      return client.subject.findUnique({ where: { slug, ...published } });
    },

    dayWithContent(dayId: string, userId?: string) {
      return client.day.findUnique({
        where: { id: dayId },
        include: {
          resources: { orderBy: { sortOrder: "asc" } },
          quizzes: { orderBy: { sortOrder: "asc" } },
          tasks: { orderBy: { sortOrder: "asc" } },
          progress: userId ? { where: { userId } } : false,
        },
      });
    },

    quizWithSubject(quizId: string) {
      return client.quiz.findUnique({
        where: { id: quizId },
        include: {
          questions: { orderBy: { sortOrder: "asc" } },
          day: { include: { module: { include: { subject: true } } } },
        },
      });
    },

    examWithSubject(examId: string) {
      return client.exam.findUnique({
        where: { id: examId },
        include: {
          questions: { orderBy: { sortOrder: "asc" } },
          certification: { include: { subject: true } },
        },
      });
    },

    subjectExamsWithBestAttempt(slug: string, userId: string) {
      return client.subject.findUnique({
        where: { slug, ...published },
        include: {
          certifications: {
            include: {
              exams: {
                include: { attempts: { where: { userId }, orderBy: { score: "desc" }, take: 1 } },
              },
            },
          },
        },
      });
    },

    projectsForSubject(subjectId: string) {
      return client.project.findMany({ where: { subjectId }, orderBy: { createdAt: "asc" } });
    },

    project(projectId: string) {
      return client.project.findUnique({ where: { id: projectId } });
    },

    // ─── Stats ──────────────────────────────────────────────
    subjectTitles(ids: string[]) {
      return client.subject.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } });
    },

    modulesWithCompletionCounts() {
      return client.module.findMany({
        select: {
          id: true,
          title: true,
          subject: { select: { title: true } },
          days: { select: { id: true, _count: { select: { progress: { where: { status: "COMPLETED" } } } } } },
        },
      });
    },
  };
}

export type ContentRepository = ReturnType<typeof contentRepository>;
