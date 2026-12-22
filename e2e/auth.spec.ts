import { expect, test } from "./fixtures";
import { login, PASSWORD, register } from "./helpers";

test("sign up lands on the dashboard and the session survives a reload", async ({ page }) => {
  await register(page);
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard/);
});

test("log in: a wrong password shows an error, the right one (any email case) signs in", async ({ page, context }) => {
  const email = await register(page);
  await context.clearCookies();

  await login(page, email, "definitely-wrong");
  await expect(page.getByText("Invalid email or password")).toBeVisible();

  await login(page, email.toUpperCase(), PASSWORD);
  await expect(page).toHaveURL(/\/dashboard/);
});
