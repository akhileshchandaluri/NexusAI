import { test, expect } from "@playwright/test";
test.use({ channel: process.env.BROWSER_CHANNEL || "chrome" });
test("search and inspect evidence", async ({ page }) => {
  await page.goto("http://127.0.0.1:8000");
  await page.getByRole("button", { name: "Android login" }).click();
  await expect(page.getByText("Search results")).toBeVisible();
  await expect(page.getByText(/Retest passed/)).toBeVisible();
  await page.getByRole("button", { name: "View all" }).click();
  await expect(page.locator("details")).toHaveCount(12);
});
