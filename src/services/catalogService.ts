import { parseJsonColumn, projectStepsSchema, publicOptions, taskHintsSchema } from "@/lib/content-schemas";
import { repositories } from "@/repositories";

// Read models for the course pages: what to show, already shaped for the UI.
// Returns null where the page should 404.

const { content, progress } = repositories;

type DayStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export async function listSubjects(userId?: string) {
  const subjects = await content.listSubjectsWithDayCounts(userId);
  return subjects.map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    description: s.description,
    moduleCount: s.modules.length,
    dayCount: s.modules.reduce((sum, m) => sum + m._count.days, 0),
    enrolled: Array.isArray(s.enrollments) && s.enrollments.length > 0,
  }));
}

/** Public subject list for GET /api/subjects. */
export function listPublishedSubjects() {
  return content.listSubjectsWithDayCounts();
}

export async function getSubjectOverview(slug: string, userId?: string) {
  const subject = await content.subjectWithDayProgress(slug, userId);
  if (!subject) return null;

  const modules = subject.modules.map((m) => ({
    id: m.id,
    title: m.title,
    weekStart: m.weekStart,
    weekEnd: m.weekEnd,
    days: m.days.map((d) => ({
      dayNumber: d.dayNumber,
      title: d.title,
      status: ((Array.isArray(d.progress) && d.progress[0]?.status) || "NOT_STARTED") as DayStatus,
    })),
  }));
  const allDays = modules.flatMap((m) => m.days);
  const completedDays = allDays.filter((d) => d.status === "COMPLETED").length;
  const nextDay = allDays.find((d) => d.status !== "COMPLETED") ?? null;

  return {
    id: subject.id,
    slug: subject.slug,
    title: subject.title,
    description: subject.description,
    enrolled: Array.isArray(subject.enrollments) && subject.enrollments.length > 0,
    modules,
    totalDays: allDays.length,
    completedDays,
    nextDayNumber: nextDay?.dayNumber ?? null,
  };
}

export async function getDayPage(slug: string, dayNumber: number, userId?: string) {
  const subject = await content.subjectWithDayProgress(slug, userId);
  if (!subject) return null;

  const allDays = subject.modules.flatMap((m) => m.days.map((d) => ({ ...d, moduleTitle: m.title })));
  const index = allDays.findIndex((d) => d.dayNumber === dayNumber);
  if (index === -1) return null;

  const day = await content.dayWithContent(allDays[index].id, userId);
  if (!day) return null;

  const enrolled = Array.isArray(subject.enrollments) && subject.enrollments.length > 0;
  const submissions = userId && day.tasks.length > 0 ? await progress.taskSubmissions(userId, day.tasks.map((t) => t.id)) : [];
  const dayProgress = Array.isArray(day.progress) ? day.progress[0] : null;

  return {
    subject: { id: subject.id, slug: subject.slug, title: subject.title },
    enrolled,
    day: {
      ...day,
      tasks: day.tasks.map((t) => ({ ...t, hints: parseJsonColumn(taskHintsSchema, t.hints, `hints of task ${t.id}`) })),
    },
    moduleTitle: allDays[index].moduleTitle,
    position: { index: index + 1, total: allDays.length },
    prevDay: index > 0 ? { dayNumber: allDays[index - 1].dayNumber, title: allDays[index - 1].title } : null,
    nextDay: index < allDays.length - 1 ? { dayNumber: allDays[index + 1].dayNumber, title: allDays[index + 1].title } : null,
    isCompleted: dayProgress?.status === "COMPLETED",
    taskSubmissions: Object.fromEntries(
      submissions.map((s) => [s.taskId, { id: s.id, status: s.status, notes: s.notes, submittedAt: s.submittedAt }])
    ),
  };
}

export async function getQuizPage(slug: string, quizId: string, userId: string) {
  const quiz = await content.quizWithSubject(quizId);
  const subject = quiz?.day.module.subject;
  if (!quiz || !subject || subject.slug !== slug || !subject.isPublished) return null;

  const [enrolled, previousAttempts] = await Promise.all([
    progress.isEnrolled(userId, subject.id),
    progress.recentQuizAttempts(userId, quizId),
  ]);

  return {
    subject,
    day: quiz.day,
    module: quiz.day.module,
    enrolled,
    previousAttempts,
    quiz: {
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      passingScore: quiz.passingScore,
      dayId: quiz.dayId,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        questionType: q.questionType,
        options: publicOptions(q.options),
      })),
    },
  };
}

export async function getExamPage(slug: string, examId: string, userId: string) {
  const exam = await content.examWithSubject(examId);
  const subject = exam?.certification.subject;
  if (!exam || !subject || subject.slug !== slug || !subject.isPublished) return null;

  const [enrolled, previousAttempts] = await Promise.all([
    progress.isEnrolled(userId, subject.id),
    progress.recentExamAttempts(userId, examId),
  ]);

  return {
    subject,
    certification: exam.certification,
    enrolled,
    previousAttempts,
    exam: {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      timeLimit: exam.timeLimit,
      passingScore: exam.passingScore,
      questionCount: exam.questionCount,
      questions: exam.questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        questionType: q.questionType,
        options: publicOptions(q.options),
        domain: q.domain,
      })),
    },
  };
}

export async function listExams(slug: string, userId: string) {
  const subject = await content.subjectExamsWithBestAttempt(slug, userId);
  if (!subject) return null;
  return {
    subject,
    exams: subject.certifications.flatMap((cert) => cert.exams.map((exam) => ({ ...exam, certificationTitle: cert.title }))),
  };
}

export async function listProjects(slug: string, userId?: string) {
  const subject = await content.subjectBySlug(slug);
  if (!subject) return null;
  const projects = await content.projectsForSubject(subject.id);
  const records = userId && projects.length > 0 ? await progress.projectProgressFor(userId, projects.map((p) => p.id)) : [];
  const byProject = new Map(records.map((r) => [r.projectId, { currentStep: r.currentStep, status: r.status }]));

  return {
    subject,
    projects: projects.map((p) => ({
      ...p,
      steps: parseJsonColumn(projectStepsSchema, p.steps, `steps of project ${p.id}`),
      progress: byProject.get(p.id) ?? null,
    })),
  };
}

export async function getProjectPage(slug: string, projectId: string, userId?: string) {
  const subject = await content.subjectBySlug(slug);
  if (!subject) return null;
  const project = await content.project(projectId);
  if (!project || project.subjectId !== subject.id) return null;

  return {
    subject,
    project,
    steps: parseJsonColumn(projectStepsSchema, project.steps, `steps of project ${project.id}`),
    progress: userId ? await progress.findProjectProgress(userId, projectId) : null,
    lessonsLeft: userId ? await progress.countIncompleteDays(userId, subject.id) : 0,
  };
}
