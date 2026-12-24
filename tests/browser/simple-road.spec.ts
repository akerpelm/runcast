import type { Page } from "@playwright/test";
import { app, expect, test } from "./site";

const DAY_MS = 24 * 60 * 60 * 1000;
const photo = (page: Page, name: string) => page.locator(`img.road-still[src*="/${name}-wide-"]`);

/** Counts requests for the 3D road and refuses them, so no test has to draw it. */
async function refuse3D(page: Page) {
  const seen = { asked: 0 };
  await page.route(/\/_astro\/engine\.[^/]+\.js$/, (route) => {
    seen.asked++;
    return route.abort();
  });
  return seen;
}

/** Test browsers draw on the processor, so they get the photograph. This answers as a real graphics card would. */
async function pretendGraphicsCard(page: Page) {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, id: string, options?: { failIfMajorPerformanceCaveat?: boolean }) {
      if (id === "webgl2" && options?.failIfMajorPerformanceCaveat) return { getExtension: () => null, getParameter: () => "Apple GPU" };
      return Reflect.apply(real, this, [id, options]);
    } as typeof real;
  });
}

test("without a graphics card, shows the photograph and never loads 3D", async ({ page }) => {
  const seen = await refuse3D(page);
  await page.goto("/?hour=12");
  await expect(photo(page, "sun")).toBeVisible();
  await page.waitForTimeout(500);
  expect(seen.asked).toBe(0);
});

test("the photograph follows the hour", async ({ page }) => {
  await refuse3D(page);
  await page.goto("/?hour=12");
  await expect(photo(page, "sun")).toBeVisible();
  await page.goto("/?hour=21");
  await expect(photo(page, "night")).toBeVisible();
});

test("keeps the photograph when 3D fails to load", async ({ page }) => {
  const seen = await refuse3D(page);
  await pretendGraphicsCard(page);
  await page.goto("/?hour=12");
  await expect.poll(() => seen.asked).toBeGreaterThan(0);
  await expect(app(page)).toBeVisible();
  await expect(photo(page, "sun")).toBeVisible();
});

for (const [name, days, asks] of [["skips 3D while it was slow here within the week", 1, false], ["tries 3D again after the week", -1, true]] as const) {
  test(name, async ({ page }) => {
    const seen = await refuse3D(page);
    await pretendGraphicsCard(page);
    await page.addInitScript((ms) => localStorage.setItem("runcast-simple-road-until", String(Date.now() + ms)), days * DAY_MS);
    await page.goto("/?hour=12");
    await expect(photo(page, "sun")).toBeVisible();
    if (asks) await expect.poll(() => seen.asked).toBeGreaterThan(0);
    else {
      await page.waitForTimeout(500);
      expect(seen.asked).toBe(0);
    }
  });
}
