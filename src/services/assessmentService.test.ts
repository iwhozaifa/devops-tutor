import { describe, expect, it } from "vitest";
import { quizPassXp, XP_RULES } from "@/config/xpRules";
import { createFakeRepositories, question } from "./__fakes__/repositories";
import { createAssessmentService, EXAM_GRACE_SECONDS } from "./assessmentService";

const questions = [question("q1"), question("q2")];
const right = [{ questionId: "q1", selectedOptionIds: ["a"] }, { questionId: "q2", selectedOptionIds: ["a"] }];
const half = [{ questionId: "q1", selectedOptionIds: ["a"] }, { questionId: "q2", selectedOptionIds: ["b"] }];

function setup(enrolled = true) {
  const clock = { now: new Date("2026-12-01T10:00:00Z") };
  const advance = (seconds: number) => (clock.now = new Date(clock.now.getTime() + seconds * 1000));
  const fakes = createFakeRepositories(
    {
      quizzes: [
        { id: "quiz", passingScore: 70, timeLimitMinutes: null, questions, subjectId: "devops" },
        { id: "empty", passingScore: 70, timeLimitMinutes: null, questions: [], subjectId: "devops" },
      ],
      exams: [{ id: "exam", passingScore: 70, timeLimitMinutes: 60, questions, subjectId: "devops" }],
    },
    enrolled ? [["u1", "devops"]] : []
  );
  return { ...fakes, advance, service: createAssessmentService({ ...fakes, now: () => clock.now }) };
}

describe("assessmentService.submit", () => {
  it("a passed quiz saves the attempt, awards quiz XP and reports totals", async () => {
    const { service, state } = setup();
    const result = await service.submit("u1", { kind: "quiz", id: "quiz", answers: right });

    expect(result).toMatchObject({ score: 100, passed: true });
    expect(result.gamification).toMatchObject({ xpAwarded: quizPassXp(100, 70), totalXp: quizPassXp(100, 70), level: 1 });
    expect(state.quizAttempts).toHaveLength(1);
  });

  it("a failed quiz saves the attempt but awards nothing", async () => {
    const { service, state } = setup();
    const result = await service.submit("u1", { kind: "quiz", id: "quiz", answers: half });
    expect(result).toMatchObject({ score: 50, passed: false, gamification: null });
    expect(state.quizAttempts).toHaveLength(1);
    expect(state.xp).toHaveLength(0);
  });

  it("awards XP on the first pass only", async () => {
    const { service } = setup();
    await service.submit("u1", { kind: "quiz", id: "quiz", answers: right });
    const again = await service.submit("u1", { kind: "quiz", id: "quiz", answers: right });
    expect(again.gamification?.xpAwarded).toBe(0);
  });

  it("an exam records the time measured by the server and awards the exam XP", async () => {
    const { service, state, advance } = setup();
    expect(await service.startExam("u1", "exam")).toBe(3600);
    advance(754);
    const result = await service.submit("u1", { kind: "exam", id: "exam", answers: right });
    expect(result.timeSpent).toBe(754);
    expect(result.gamification?.xpAwarded).toBe(XP_RULES.examPass);
    expect(state.examAttempts[0]).toMatchObject({ timeSpent: 754, passed: true });
    expect(state.examSessions.size).toBe(0);
  });

  it("accepts the auto-submit within the grace period, recording the full limit", async () => {
    const { service, state, advance } = setup();
    await service.startExam("u1", "exam");
    advance(3600 + EXAM_GRACE_SECONDS);
    await service.submit("u1", { kind: "exam", id: "exam", answers: right });
    expect(state.examAttempts[0].timeSpent).toBe(3600);
  });

  it("refuses an exam submitted after the limit plus grace, or never started, or submitted twice", async () => {
    const late = setup();
    await late.service.startExam("u1", "exam");
    late.advance(3600 + EXAM_GRACE_SECONDS + 1);
    await expect(late.service.submit("u1", { kind: "exam", id: "exam", answers: right })).rejects.toMatchObject({ status: 409 });
    expect(late.state.examAttempts).toHaveLength(0);

    const never = setup();
    await expect(never.service.submit("u1", { kind: "exam", id: "exam", answers: right })).rejects.toMatchObject({ status: 409 });

    const twice = setup();
    await twice.service.startExam("u1", "exam");
    await twice.service.submit("u1", { kind: "exam", id: "exam", answers: right });
    await expect(twice.service.submit("u1", { kind: "exam", id: "exam", answers: right })).rejects.toMatchObject({ status: 409 });
    expect(twice.state.examAttempts).toHaveLength(1);
  });

  it("a reload resumes the running clock; an expired exam starts a fresh one", async () => {
    const { service, advance } = setup();
    await service.startExam("u1", "exam");
    advance(600);
    expect(await service.examSecondsLeft("u1", "exam")).toBe(3000);
    expect(await service.startExam("u1", "exam")).toBe(3000);
    advance(3000);
    expect(await service.examSecondsLeft("u1", "exam")).toBeNull();
    expect(await service.startExam("u1", "exam")).toBe(3600);
  });

  it("stores only answers to the assessment's own questions", async () => {
    const { service, state } = setup();
    await service.submit("u1", { kind: "quiz", id: "quiz", answers: [...right, { questionId: "other", selectedOptionIds: ["x"] }] });
    expect(state.quizAttempts[0].answers).toEqual(right);
  });

  it("404s a missing or empty quiz and 403s a learner who is not enrolled", async () => {
    await expect(setup().service.submit("u1", { kind: "quiz", id: "nope", answers: [] })).rejects.toMatchObject({ status: 404, message: "Quiz not found" });
    await expect(setup().service.submit("u1", { kind: "quiz", id: "empty", answers: [] })).rejects.toMatchObject({ status: 404 });
    await expect(setup(false).service.submit("u1", { kind: "exam", id: "exam", answers: right })).rejects.toMatchObject({ status: 403 });
    await expect(setup(false).service.startExam("u1", "exam")).rejects.toMatchObject({ status: 403 });
  });
});
