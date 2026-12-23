import type { Page } from "@playwright/test";
import { app, expect, test } from "./site";

const EVERY_TIME = Infinity;

/** Answers 404 for a built file, as after a deploy that renamed it, for the first `times` page loads. */
async function removeFile(page: Page, file: RegExp, times: number) {
  const seen = { loads: 0, missed: 0 };
  page.on("request", (request) => {
    if (request.isNavigationRequest()) seen.loads++;
  });
  await page.route(file, (route) => {
    if (seen.loads > times) return route.fallback();
    seen.missed++;
    return route.fulfill({ status: 404 });
  });
  return seen;
}

for (const [name, file] of [
  ["main script", /\/_astro\/today-app\.[^/]+\.js$/],
  ["React script", /\/_astro\/client\.[^/]+\.js$/],
  ["stylesheet", /\/_astro\/[^/]+\.css$/],
] as const) {
  test(`reloads and recovers when the ${name} is missing`, async ({ page }) => {
    const seen = await removeFile(page, file, 1);
    await page.goto("/");
    await expect.poll(() => seen.loads).toBe(2);
    await expect(app(page)).toBeVisible();
    expect(seen.missed).toBeGreaterThan(0);
  });
}

test("waits longer between reloads while the main script stays missing", async ({ page }) => {
  const seen = await removeFile(page, /\/_astro\/today-app\.[^/]+\.js$/, EVERY_TIME);
  await page.goto("/");
  await expect.poll(() => seen.loads).toBe(2);
  await page.waitForTimeout(1500); // the next wait is 3 seconds
  expect(seen.loads).toBe(2);
  await expect.poll(() => seen.loads).toBe(3);
});

test("reloads once, then carries on without the drawers, when their script is missing", async ({ page }) => {
  const seen = await removeFile(page, /\/_astro\/sheet-layer\.[^/]+\.js$/, EVERY_TIME);
  await page.goto("/");
  await expect.poll(() => seen.loads, { timeout: 10_000 }).toBe(2);
  await expect.poll(() => seen.missed, { timeout: 10_000 }).toBeGreaterThan(1);
  await page.waitForTimeout(1000);
  expect(seen.loads).toBe(2);
  await expect(app(page)).toBeVisible();
});

test("doesn't reload when nothing is missing", async ({ page }) => {
  const seen = await removeFile(page, /\/_astro\/no-such-file/, 0);
  await page.goto("/");
  await expect(app(page)).toBeVisible();
  await page.waitForTimeout(3000); // the island check waits 2 seconds
  expect(seen.loads).toBe(1);
});
