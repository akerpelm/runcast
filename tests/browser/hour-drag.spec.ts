import { devices, type Page } from "@playwright/test";
import { app, expect, test } from "./site";

const { defaultBrowserType: _, ...phone } = devices["Pixel 7"];
test.use(phone);

const hour = (page: Page) => page.getByRole("slider", { name: "Hour to run" });
const scrolled = (page: Page) => page.evaluate(() => scrollY);

/** A real touch, so the browser may take it over to scroll, as on a phone. */
async function swipe(page: Page, from: { x: number; y: number }, step: { x: number; y: number }) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [from] });
  for (let i = 1; i <= 12; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x + step.x * i, y: from.y + step.y * i }] });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function middleOf(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`${selector} is not on the page`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/?hour=7");
  await expect(app(page)).toBeVisible();
});

test("the handle follows a thumb that moves more up than across", async ({ page }) => {
  await swipe(page, await middleOf(page, ".road-knob"), { x: 10, y: -14 });
  expect(Number(await hour(page).inputValue())).toBeGreaterThan(12);
  expect(await scrolled(page)).toBe(0);
});

test("a level drag on the stripes picks an hour", async ({ page }) => {
  const { x, y } = await middleOf(page, ".road-bar");
  await swipe(page, { x, y: y - 30 }, { x: 10, y: 0 });
  expect(Number(await hour(page).inputValue())).toBeGreaterThan(16);
});

test("a swipe up on the stripes still scrolls the page", async ({ page }) => {
  const { x, y } = await middleOf(page, ".road-bar");
  await swipe(page, { x, y: y - 30 }, { x: 0, y: -14 });
  await expect.poll(() => scrolled(page)).toBeGreaterThan(50);
});
