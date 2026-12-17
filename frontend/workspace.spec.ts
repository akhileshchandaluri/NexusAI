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

test("compare search methods on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("http://127.0.0.1:8000");
  await expect(page.getByText("Connected")).toBeAttached();
  const mode = page.getByLabel("Search method");
  test.skip(
    (await mode.locator("option").count()) < 2,
    "Download the model first",
  );
  await mode.selectOption("keyword");
  await page.getByLabel("Question").fill("night mode");
  await page.getByLabel("Question").press("Enter");
  await expect(page.getByText(/No matching/)).toBeVisible();
  await mode.selectOption("semantic");
  await page.getByLabel("Question").press("Enter");
  await expect(page.getByText("Add dark theme")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
