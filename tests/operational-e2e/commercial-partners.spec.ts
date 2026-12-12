import { test, expect } from "@playwright/test";

for (const width of [390, 768, 1440]) {
  test(`commercial partner brief is usable and review-only at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/commercial-partners");
    await expect(page.getByRole("heading", { name: "Property and commercial partners" })).toBeVisible();
    await page.getByLabel("Postcode district only").fill("AL1");
    await page.getByLabel("Number of properties").fill("5");
    await page.getByLabel("Work scope").fill("Inspect communal doors and provide a repair estimate.");
    await page.getByRole("button", { name: "Review work brief" }).click();
    await expect(page.getByRole("heading", { name: "Work brief ready for review" })).toBeVisible();
    await expect(page.getByLabel("Reviewable work brief JSON")).toHaveValue(/draft_for_review/);
    await expect(page.getByText("Draft only — nothing has been sent or saved to Craftvaro.")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(2);
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Work brief ready for review" })).toHaveCount(0);
  });
}
