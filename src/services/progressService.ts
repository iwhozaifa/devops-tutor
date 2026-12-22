import type { ProgressStatus, TaskStatus } from "@/generated/prisma/client";
import { XP_RULES } from "@/config/xpRules";
import { parseJsonColumn, projectStepsSchema } from "@/lib/content-schemas";
import { AppError, badRequest, notEnrolled, notFound } from "@/lib/errors";
import { inTransaction, repositories, type Repositories, type UnitOfWork } from "@/repositories";
import { gamification } from "./gamificationService";

export interface ProgressDeps {
  repos: Repositories;
  inTransaction: UnitOfWork;
  now?: () => Date;
}

/** Throws 403 unless the learner is enrolled in the subject. */
export async function assertEnrolled(repos: Repositories, userId: string, subjectId: string) {
  if (!(await repos.progress.isEnrolled(userId, subjectId))) throw notEnrolled();
}

/**
 * Learning progress: enrolling, completing days and tasks, and working
 * through projects. Each "save + award XP (+ streak)" runs in one
 * transaction, so a failure part-way leaves nothing half-saved.
 */
export function createProgressService({ repos, inTransaction, now = () => new Date() }: ProgressDeps) {
  return {
    async enroll(userId: string, subjectId: string) {
      if (!(await repos.content.findPublishedSubject(subjectId))) throw notFound("Subject");
      return repos.progress.upsertEnrollment(userId, subjectId);
    },

    async updateDay(userId: string, dayId: string, status: ProgressStatus) {
      const day = await repos.content.findPublishedDay(dayId);
      if (!day) throw notFound("Day");
      await assertEnrolled(repos, userId, day.subjectId);

      const completing = status === "COMPLETED";
      return inTransaction(async (tx) => {
        const at = now();
        const progress = await tx.progress.upsertDayProgress(userId, dayId, status, completing ? at : null);
        if (completing) {
          // XP is awarded once per day, even if it is un-completed and re-completed
          const rules = gamification(tx);
          await rules.awardXp(userId, "DAY_COMPLETE", dayId, XP_RULES.dayComplete, `Completed day: ${day.title}`);
          await rules.recordActivity(userId, at);
        }
        return progress;
      });
    },

    async submitTask(userId: string, taskId: string, status: TaskStatus, notes: string | undefined) {
      const task = await repos.content.findPublishedTask(taskId);
      if (!task) throw notFound("Task");
      await assertEnrolled(repos, userId, task.subjectId);

      return inTransaction(async (tx) => {
        const submission = await tx.progress.upsertTaskSubmission(userId, taskId, status, notes || null);
        if (status === "COMPLETED") {
          await gamification(tx).awardXp(userId, "TASK_COMPLETE", taskId, task.xpReward, `Completed task: ${task.title}`);
        }
        return submission;
      });
    },

    /** Marks step `stepCompleted` (0-based) done; progress never moves backwards. */
    async completeProjectStep(userId: string, projectId: string, stepCompleted: number) {
      const project = await repos.content.findPublishedProject(projectId);
      if (!project) throw notFound("Project");
      await assertEnrolled(repos, userId, project.subjectId);
      if ((await repos.progress.countIncompleteDays(userId, project.subjectId)) > 0) {
        throw new AppError(403, "Complete all lessons in this course before starting its projects.");
      }

      const steps = parseJsonColumn(projectStepsSchema, project.steps, `steps of project ${project.id}`);
      if (stepCompleted >= steps.length) throw badRequest("Invalid step number");

      return inTransaction(async (tx) => {
        const existing = await tx.progress.findProjectProgress(userId, projectId);
        const currentStep = Math.max(existing?.currentStep ?? 0, stepCompleted + 1);
        const projectComplete = currentStep >= steps.length;
        const progress = await tx.progress.upsertProjectProgress(userId, projectId, currentStep, projectComplete);

        const rules = gamification(tx);
        let xpAwarded = await rules.awardXp(
          userId,
          "PROJECT_STEP",
          `${projectId}-step-${stepCompleted}`,
          XP_RULES.projectStep,
          `Completed step ${stepCompleted + 1}: ${steps[stepCompleted].title}`
        );
        if (projectComplete) {
          xpAwarded += await rules.awardXp(userId, "PROJECT_COMPLETE", projectId, project.xpReward, `Completed project: ${project.title}`);
        }
        return { progress, projectComplete, xpAwarded };
      });
    },
  };
}

export const progressService = createProgressService({ repos: repositories, inTransaction });
