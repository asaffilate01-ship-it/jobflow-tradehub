import { expect, test } from "@playwright/test";

for (const width of [360, 390, 768, 1440]) {
  test(`public Craftvaro shell has no document-wide horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/");
    await expect(page.getByRole("main")).toBeVisible();
    const overflow = await page.evaluate(() =>
      Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(2);
  });
}

test("phone navigation exposes an accessible menu that closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu" });
  await expect(menu).toBeVisible();
  await menu.click();
  await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
});

test("job board shows an accessible summary search without a duplicate posting form", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/jobs");
  await expect(page.getByRole("heading", { name: "Work opportunities, clearly organised." })).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "Trade, category or town" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Accepting quotes" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Accepting quotes" }).click();
  await expect(page.getByRole("button", { name: "Accepting quotes" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Create job listing" })).toHaveCount(0);
  const overflow = await page.evaluate(() =>
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(2);
});
