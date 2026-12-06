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

test("keyboard command navigation exposes public pages without private roles", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  // Page navigation resolves before React hydration/effects on a cold CI
  // browser. Initialise the mounted palette via a real user click first,
  // then verify the keyboard shortcut after listeners are available.
  const trigger = page.getByRole("button", { name: "Open quick navigation" });
  await expect(trigger).toBeVisible();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Navigate Craftvaro" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Admin dashboard", { exact: true })).toHaveCount(0);
  await expect(dialog.getByText("Trader dashboard", { exact: true })).toHaveCount(0);
  await dialog.getByPlaceholder("Find a page or task...").fill("Find local trades");
  await dialog.getByText("Find local trades", { exact: true }).click();
  await expect(page).toHaveURL("http://127.0.0.1:8080/marketplace");
  await expect(dialog).toHaveCount(0);
});

test("phone quick navigation opens, finds routes and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const launch = page.getByRole("button", { name: "Open quick navigation" });
  await expect(launch).toBeVisible();
  await launch.click();
  const dialog = page.getByRole("dialog", { name: "Navigate Craftvaro" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
