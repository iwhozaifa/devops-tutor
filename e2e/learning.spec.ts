import { readFileSync } from "node:fs";
import { expect, test } from "./fixtures";
import { enrollVia, register } from "./helpers";

// The day 1 quiz from the real seed, so the test can pick the right answers
const day1 = JSON.parse(readFileSync("prisma/seed/subjects/devops/modules/01-linux-fundamentals/day-01.json", "utf8"));
const quiz: { questions: { questionText: string; options: { text: string; isCorrect: boolean }[] }[] } = day1.quiz;

test("enroll, complete day 1, pass its quiz and appear on the leaderboard", async ({ page }) => {
  await register(page);

  await page.goto("/subjects");
  await enrollVia(page, page.getByRole("button", { name: "Enroll" }).first());
  await expect(page).toHaveURL(/\/subjects\/devops/);

  await page.goto("/subjects/devops/curriculum/1");
  await page.getByRole("button", { name: "Mark as Complete" }).click();
  await expect(page.getByText("Day Completed")).toBeVisible();

  await page.getByRole("link", { name: "Take Quiz" }).first().click();
  await expect(page).toHaveURL(/\/quizzes\//);
  // Questions may be shown in any order: answer whichever one is on screen
  for (let i = 0; i < quiz.questions.length; i++) {
    let question;
    for (const q of quiz.questions) {
      if (await page.getByText(q.questionText, { exact: true }).isVisible()) question = q;
    }
    if (!question) throw new Error(`question ${i + 1} is not one of the seeded day 1 questions`);
    for (const option of question.options.filter((o) => o.isCorrect)) {
      await page.getByLabel(option.text, { exact: true }).check();
    }
    if (i < quiz.questions.length - 1) await page.getByRole("button", { name: "Next" }).click();
  }
  await page.getByRole("button", { name: "Submit Quiz" }).click();
  await expect(page.getByText("100%").first()).toBeVisible();
  await expect(page.getByText(/passed/i).first()).toBeVisible();

  await page.goto("/leaderboard");
  await expect(page.getByText("E2E Learner").first()).toBeVisible();
});
