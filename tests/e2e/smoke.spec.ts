import { test, expect } from "@playwright/test";

test("landing page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Kaarya AI")).toBeVisible();
  await expect(page.getByText("Your Voice. Your Language. Your Enterprise.")).toBeVisible();
});

test("sign-in page loads", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await expect(page.getByRole("heading", { name: /Sign in to Kaarya AI/i })).toBeVisible();
});
