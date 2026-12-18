import { expect, type Locator, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

export const PASSWORD = "e2e-password-123";

export function uniqueEmail(prefix = "learner") {
  return `${prefix}-${randomUUID().slice(0, 8)}@example.test`;
}

export async function register(page: Page, email = uniqueEmail(), name = "E2E Learner") {
  await page.goto("/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  return email;
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
}

/**
 * Clicks an Enroll button and waits until the enrollment is saved, so a
 * navigation right after cannot cancel the request.
 */
export async function enrollVia(page: Page, button: Locator) {
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/enrollments") && r.request().method() === "POST" && r.ok()),
    button.click(),
  ]);
}
