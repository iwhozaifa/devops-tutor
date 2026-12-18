import { describe, expect, it } from "vitest";
import { quizPassXp, XP_RULES } from "@/config/xpRules";
import { createFakeRepositories, question } from "./__fakes__/repositories";
import { createAssessmentService } from "./assessmentService";

const questions = [question("q1"), question("q2")];
const right = [{ questionId: "q1", selectedOptionIds: ["a"] }, { questionId: "q2", selectedOptionIds: ["a"] }];
const half = [{ questionId: "q1", selectedOptionIds: ["a"] }, { questionId: "q2", selectedOptionIds: ["b"] }];

function setup(enrolled = true) {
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
  return { ...fakes, service: createAssessmentService(fakes) };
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

  it("an exam awards the exam XP and clamps the reported time to the limit", async () => {
    const { service, state } = setup();
    const result = await service.submit("u1", { kind: "exam", id: "exam", answers: right, timeSpent: 99_999 });
    expect(result.timeSpent).toBe(60 * 60);
    expect(result.gamification?.xpAwarded).toBe(XP_RULES.examPass);
    expect(state.examAttempts[0]).toMatchObject({ timeSpent: 3600, passed: true });
  });

  it("stores only answers to the assessment's own questions", async () => {
    const { service, state } = setup();
    await service.submit("u1", { kind: "quiz", id: "quiz", answers: [...right, { questionId: "other", selectedOptionIds: ["x"] }] });
    expect(state.quizAttempts[0].answers).toEqual(right);
  });

  it("404s a missing or empty quiz and 403s a learner who is not enrolled", async () => {
    await expect(setup().service.submit("u1", { kind: "quiz", id: "nope", answers: [] })).rejects.toMatchObject({ status: 404, message: "Quiz not found" });
    await expect(setup().service.submit("u1", { kind: "quiz", id: "empty", answers: [] })).rejects.toMatchObject({ status: 404 });
    await expect(setup(false).service.submit("u1", { kind: "exam", id: "exam", answers: right, timeSpent: 0 })).rejects.toMatchObject({ status: 403 });
  });
});
