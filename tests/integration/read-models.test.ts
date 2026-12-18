import { describe, expect, it } from "vitest";
import { assessmentService } from "@/services/assessmentService";
import { progressService } from "@/services/progressService";
import * as catalog from "@/services/catalogService";
import * as learner from "@/services/learnerService";
import * as admin from "@/services/adminService";
import { allCorrect, createCurriculum, createUser, enroll } from "../helpers/fixtures";

// What the pages show, read through the services against a real database.

async function learnerWithProgress() {
  const c = await createCurriculum();
  const user = await createUser();
  await enroll(user.id, c.subject.id);
  await progressService.updateDay(user.id, c.day.id, "COMPLETED");
  await assessmentService.submit(user.id, { kind: "quiz", id: c.quiz.id, answers: allCorrect(c.quiz.questions) });
  await progressService.completeProjectStep(user.id, c.project.id, 0);
  return { c, user };
}

describe("course read models", () => {
  it("subject list and overview reflect enrolment and progress", async () => {
    const { c, user } = await learnerWithProgress();

    const subjects = await catalog.listSubjects(user.id);
    expect(subjects.find((s) => s.id === c.subject.id)).toMatchObject({ enrolled: true, moduleCount: 1, dayCount: 1 });

    const overview = await catalog.getSubjectOverview(c.subject.slug, user.id);
    expect(overview).toMatchObject({ enrolled: true, totalDays: 1, completedDays: 1, nextDayNumber: null });
    expect(await catalog.getSubjectOverview("no-such-subject")).toBeNull();
  });

  it("day page has neighbours, tasks with parsed hints, and completion state", async () => {
    const { c, user } = await learnerWithProgress();
    const page = await catalog.getDayPage(c.subject.slug, 1, user.id);
    expect(page).toMatchObject({ enrolled: true, isCompleted: true, prevDay: null, nextDay: null, position: { index: 1, total: 1 } });
    expect(page?.day.tasks[0].hints).toBeNull();
    expect(await catalog.getDayPage(c.subject.slug, 99, user.id)).toBeNull();
  });

  it("quiz and exam pages never send the correct answers to the browser", async () => {
    const { c, user } = await learnerWithProgress();
    const quiz = await catalog.getQuizPage(c.subject.slug, c.quiz.id, user.id);
    const exam = await catalog.getExamPage(c.subject.slug, c.exam.id, user.id);

    for (const q of [...quiz!.quiz.questions, ...exam!.exam.questions]) {
      expect(q.options.every((o) => o.isCorrect === false)).toBe(true);
    }
    expect(quiz?.previousAttempts).toHaveLength(1);
    expect(await catalog.getQuizPage("wrong-subject", c.quiz.id, user.id)).toBeNull();
    expect(await catalog.getExamPage("wrong-subject", c.exam.id, user.id)).toBeNull();
  });

  it("exam and project lists include the learner's results", async () => {
    const { c, user } = await learnerWithProgress();
    expect((await catalog.listExams(c.subject.slug, user.id))?.exams).toHaveLength(1);

    const projects = await catalog.listProjects(c.subject.slug, user.id);
    expect(projects?.projects[0].progress).toEqual({ currentStep: 1, status: "IN_PROGRESS" });

    const project = await catalog.getProjectPage(c.subject.slug, c.project.id, user.id);
    expect(project?.steps).toHaveLength(2);
    expect(await catalog.getProjectPage(c.subject.slug, "missing", user.id)).toBeNull();
    expect((await catalog.listPublishedSubjects()).length).toBeGreaterThan(0);
  });
});

describe("learner read models", () => {
  it("sidebar, dashboard, profile and leaderboard agree on XP", async () => {
    const { user } = await learnerWithProgress();
    const sidebar = await learner.getSidebarStats(user.id);
    const profile = await learner.getProfile(user.id);
    const board = await learner.getLeaderboard();

    expect(sidebar.streak).toBe(1);
    expect(profile?.totalXp).toBe(sidebar.xp.totalXp);
    expect(board.find((r) => r.userId === user.id)?.totalXp).toBe(sidebar.xp.totalXp);
    expect(profile).toMatchObject({ daysCompleted: 1, quizAttempts: [expect.objectContaining({ passed: true })] });

    const dashboard = await learner.getDashboard(user.id);
    expect(dashboard).toMatchObject({ streak: { current: 1 }, nextDay: null });
  });

  it("export contains the learner's data and never the password hash", async () => {
    const { user } = await learnerWithProgress();
    const data = await learner.exportAccountData(user.id);
    expect(data?.dayProgress).toHaveLength(1);
    expect(JSON.stringify(data)).not.toMatch(/passwordHash/);
  });
});

describe("admin read models", () => {
  it("overview, user search and analytics count the learner", async () => {
    const { user } = await learnerWithProgress();

    const overview = await admin.getAdminOverview();
    expect(overview).toMatchObject({ totalUsers: 1, totalEnrollments: 1, activeUsers7d: 1 });

    const found = await admin.searchUsers(user.email.slice(0, 6), 1, 20);
    expect(found.users[0]).toMatchObject({ id: user.id, totalXp: expect.any(Number) });

    const analytics = await admin.getAnalytics();
    expect(analytics.dailyActive).toHaveLength(30);
    expect(analytics.quiz).toMatchObject({ total: 1, passed: 1, passRate: "100.0%" });
    expect(analytics.exam.passRate).toBe("N/A");
    expect(analytics.moduleCompletion[0].rate).toBe("100.0%");
  });
});
