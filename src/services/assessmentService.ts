import { quizPassXp, XP_RULES } from "@/config/xpRules";
import { notFound } from "@/lib/errors";
import { gradeAnswers } from "@/lib/grading";
import { inTransaction, repositories, type Repositories, type UnitOfWork } from "@/repositories";
import { gamification, type GamificationResult } from "./gamificationService";
import { assertEnrolled } from "./progressService";

// A type alias, not an interface, so Prisma accepts it as a JSON value
export type Answer = { questionId: string; selectedOptionIds: string[] };

export type Submission =
  | { kind: "quiz"; id: string; answers: Answer[] }
  | { kind: "exam"; id: string; answers: Answer[]; timeSpent: number };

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
 */
export function createAssessmentService({ repos, inTransaction }: { repos: Repositories; inTransaction: UnitOfWork }) {
  async function load(submission: Submission) {
    const item =
      submission.kind === "quiz"
        ? await repos.content.findPublishedQuiz(submission.id)
        : await repos.content.findPublishedExam(submission.id);
    if (!item || item.questions.length === 0) throw notFound(submission.kind === "quiz" ? "Quiz" : "Exam");
    return item;
  }

  return {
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
          // timeSpent is reported by the browser; clamp it to the time limit
          timeSpent = Math.min(submission.timeSpent, (item.timeLimitMinutes ?? 0) * 60);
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
