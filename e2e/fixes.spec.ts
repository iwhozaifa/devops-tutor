import { Client } from "pg";
import { expect, test } from "./fixtures";
import { enrollVia, register } from "./helpers";

// Regression checks for the black-box cases TC-12, 13, 14, 16 and 17.

async function enroll(page: import("@playwright/test").Page) {
  await register(page);
  await page.goto("/subjects");
  await enrollVia(page, page.getByRole("button", { name: "Enroll" }).first());
  await expect(page).toHaveURL(/\/subjects\/devops/);
}

async function openExam(page: import("@playwright/test").Page) {
  await page.goto("/subjects/devops/exams");
  await page.locator('a[href*="/exams/"]').first().click();
  await page.getByRole("button", { name: "Start exam" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
}

test("TC-12: reloading mid-exam resumes it with the answers kept", async ({ page }) => {
  await enroll(page);
  await openExam(page);
  const first = page.getByRole("radio").first();
  await first.check();
  await page.reload();
  // No intro click: the running exam resumes by itself
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByRole("radio").first()).toBeChecked();
});

test("TC-13: a submit after the time limit is refused", async ({ page }) => {
  const email = await (async () => {
    const e = await register(page);
    await page.goto("/subjects");
    await enrollVia(page, page.getByRole("button", { name: "Enroll" }).first());
    return e;
  })();
  await openExam(page);
  // Move the server's start time back past the limit and the grace period
  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL });
  await db.connect();
  await db.query(
    `UPDATE "ExamSession" SET "startedAt" = now() - interval '3 hours'
     WHERE "userId" = (SELECT id FROM "User" WHERE email = $1)`,
    [email]
  );
  await db.end();
  await page.getByRole("button", { name: "Submit Exam" }).click();
  await page.getByRole("button", { name: "Submit exam", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "time limit has passed" })).toBeVisible();
});

test("TC-14: projects are locked until every lesson is done", async ({ page }) => {
  await enroll(page);
  await page.goto("/subjects/devops/projects");
  await page.locator('a[href*="/projects/"]').first().click();
  await expect(page.getByText("This project is locked")).toBeVisible();
  const projectId = page.url().split("/").pop();
  const res = await page.request.post(`/api/projects/${projectId}/progress`, { data: { stepCompleted: 0 } });
  expect(res.status()).toBe(403);
});

test("TC-16/17: finishing a project adds its XP and links the starter repo", async ({ page }) => {
  test.setTimeout(180_000);
  await enroll(page);
  for (let day = 1; day <= 14; day++) {
    await page.goto(`/subjects/devops/curriculum/${day}`);
    await page.getByRole("button", { name: "Mark as Complete" }).click();
    await expect(page.getByText("Day Completed")).toBeVisible();
  }

  const db = new Client({ connectionString: process.env.E2E_DATABASE_URL });
  await db.connect();
  const { rows } = await db.query(`SELECT id FROM "Project" WHERE "repoUrl" IS NOT NULL LIMIT 1`);
  await db.end();
  await page.goto(`/subjects/devops/projects/${rows[0].id}`);
  const xp = page.getByText(/^[\d,]+ XP$/).first();
  const xpBefore = Number((await xp.innerText()).replace(/\D/g, ""));

  const complete = page.getByRole("button", { name: "Complete Step" });
  while (await complete.isVisible()) {
    await complete.click();
    await expect(page.getByRole("button", { name: "Saving..." })).toHaveCount(0);
  }
  await expect(page.getByText("Project Complete!")).toBeVisible();
  await expect
    .poll(async () => Number((await xp.innerText()).replace(/\D/g, "")))
    .toBeGreaterThanOrEqual(xpBefore + 500);
  await expect(page.getByRole("link", { name: "View starter repository" })).toHaveAttribute(
    "href",
    "https://github.com/skills/test-with-actions"
  );
});
