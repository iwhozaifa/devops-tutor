import { quizPassXp, XP_RULES } from "@/config/xpRules";
import { AppError, notFound } from "@/lib/errors";
import { gradeAnswers } from "@/lib/grading";
import { inTransaction, repositories, type Repositories, type UnitOfWork } from "@/repositories";
import { gamification, type GamificationResult } from "./gamificationService";
import { assertEnrolled } from "./progressService";

// A type alias, not an interface, so Prisma accepts it as a JSON value
export type Answer = { questionId: string; selectedOptionIds: string[] };

export type Submission =
  | { kind: "quiz"; id: string; answers: Answer[] }
  | { kind: "exam"; id: string; answers: Answer[] };

/** Allowance after the time limit for the browser's auto-submit to arrive. */
export const EXAM_GRACE_SECONDS = 60;

export interface SubmissionResult {
  score: number;
  passed: boolean;
  results: ReturnType<typeof gradeAnswers>["results"];
  gamification: GamificationResult | null;
  timeSpent?: number;
}

/**
 * Quizzes and exams share one flow: load, check enrolment, grade, save the
 * attempt, and on a pass award XP (first pass only) and evaluate badges.
 * Only the lookup, the XP amount and the exam's time limit differ.
 *
 * Exam time is measured by the server: startExam stores the start time,
 * submit computes the time spent from it, and refuses submissions that
 * arrive after the limit plus EXAM_GRACE_SECONDS.
 */
export function createAssessmentService({
  repos,
  inTransaction,
  now = () => new Date(),
}: {
  repos: Repositories;
  inTransaction: UnitOfWork;
  now?: () => Date;
}) {
  async function load(submission: Submission) {
    const item =
      submission.kind === "quiz"
        ? await repos.content.findPublishedQuiz(submission.id)
        : await repos.content.findPublishedExam(submission.id);
    if (!item || item.questions.length === 0) throw notFound(submission.kind === "quiz" ? "Quiz" : "Exam");
    return item;
  }

  const elapsedSeconds = (startedAt: Date) => Math.floor((now().getTime() - startedAt.getTime()) / 1000);

  async function loadExam(userId: string, examId: string) {
    const exam = await load({ kind: "exam", id: examId, answers: [] });
    await assertEnrolled(repos, userId, exam.subjectId);
    return { exam, limit: (exam.timeLimitMinutes ?? 0) * 60 };
  }

  return {
    /** Seconds left on the learner's running exam, or null if none is running (or it has expired). */
    async examSecondsLeft(userId: string, examId: string): Promise<number | null> {
      const { limit } = await loadExam(userId, examId);
      const startedAt = await repos.progress.examStartedAt(userId, examId);
      if (!startedAt) return null;
      const left = limit - elapsedSeconds(startedAt);
      return left > 0 ? left : null;
    },

    /** Starts the exam clock, or resumes it if a running exam has time left. Returns seconds left. */
    async startExam(userId: string, examId: string): Promise<number> {
      const { limit } = await loadExam(userId, examId);
      const startedAt = await repos.progress.examStartedAt(userId, examId);
      if (startedAt && elapsedSeconds(startedAt) < limit) return limit - elapsedSeconds(startedAt);
      await repos.progress.startExamSession(userId, examId, now());
      return limit;
    },

    async submit(userId: string, submission: Submission): Promise<SubmissionResult> {
      const item = await load(submission);
      await assertEnrolled(repos, userId, item.subjectId);

      const { results, score } = gradeAnswers(item.questions, submission.answers);
      const passed = score >= item.passingScore;
      // Only keep answers to this assessment's own questions
      const questionIds = new Set(item.questions.map((q) => q.id));
      const answers = submission.answers.filter((a) => questionIds.has(a.questionId));

      return inTransaction(async (tx) => {
        let timeSpent: number | undefined;
        if (submission.kind === "quiz") {
          await tx.progress.createQuizAttempt({ userId, quizId: item.id, score, passed, answers });
        } else {
          const startedAt = await tx.progress.examStartedAt(userId, item.id);
          // Ending the session inside the transaction also stops a double submit from saving twice
          if (!startedAt || !(await tx.progress.endExamSession(userId, item.id))) {
            throw new AppError(409, "This exam is not running. Start it again from the exam page.");
          }
          const limit = (item.timeLimitMinutes ?? 0) * 60;
          const elapsed = elapsedSeconds(startedAt);
          if (elapsed > limit + EXAM_GRACE_SECONDS) {
            throw new AppError(409, "The time limit has passed, so this attempt was not saved. Start the exam again.");
          }
          timeSpent = Math.min(elapsed, limit);
          await tx.progress.createExamAttempt({ userId, examId: item.id, score, passed, answers, timeSpent });
        }

        let result: GamificationResult | null = null;
        if (passed) {
          const rules = gamification(tx);
          const xpAwarded =
            submission.kind === "quiz"
              ? await rules.awardXp(userId, "QUIZ_PASS", item.id, quizPassXp(score, item.passingScore), `Quiz passed with score ${score}%`)
              : await rules.awardXp(userId, "EXAM_PASS", item.id, XP_RULES.examPass, "Exam passed");
          result = await rules.afterPass(userId, xpAwarded);
        }
        return { score, passed, results, gamification: result, ...(timeSpent !== undefined && { timeSpent }) };
      });
    },
  };
}

export const assessmentService = createAssessmentService({ repos: repositories, inTransaction });
