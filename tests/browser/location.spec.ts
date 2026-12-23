import type { Page } from "@playwright/test";
import { expect, ROME, test } from "./site";

test("the local server answers /api/where without letting it be cached", async ({ request }) => {
  const response = await request.get("/api/where");
  expect([200, 404]).toContain(response.status()); // 404 when Cloudflare can't place the connection
  expect(response.headers()["cache-control"]).toBe("private, no-store");
});

test("a first visit shows Cloudflare's city, marked as approximate", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: /change location/ })).toHaveText(/Rome, Italy.*approx\./);
});

test("shows Brooklyn when Cloudflare can't place the visitor", async ({ page }) => {
  await page.route("**/api/where", (route) => route.fulfill({ status: 404 }));
  await page.goto("/");
  await expect(page.getByRole("button", { name: /change location/ })).toHaveText(/Brooklyn, NY.*approx\./);
});

test("shows Brooklyn when the city lookup never answers", async ({ page }) => {
  await page.route("**/api/where", () => {});
  await page.goto("/");
  await expect(page.getByRole("button", { name: /change location/ })).toHaveText(/Brooklyn, NY/, { timeout: 10_000 });
});

test("a saved place is used without looking one up", async ({ page }) => {
  let lookups = 0;
  await page.route("**/api/where", (route) => {
    lookups++;
    return route.fulfill({ json: ROME });
  });
  await page.addInitScript(() => localStorage.setItem("runcast-location", JSON.stringify({ latitude: 51.5, longitude: -0.12, name: "London, United Kingdom", source: "saved" })));
  await page.goto("/");
  const place = page.getByRole("button", { name: /change location/ });
  await expect(place).toContainText("London, United Kingdom");
  await expect(place).not.toContainText("approx.");
  expect(lookups).toBe(0);
});

const PORTLAND = { latitude: 43.66, longitude: -70.26, name: "Portland, ME" };
const place = (page: Page) => page.getByRole("button", { name: /change location/ });

async function remember(page: Page, saved: object) {
  await page.addInitScript((value) => {
    if (!localStorage.getItem("runcast-location")) localStorage.setItem("runcast-location", value);
  }, JSON.stringify(saved));
}

/** Headless browsers never show the question, so stand in for it. */
async function standInForQuestion(page: Page, choice: "allow" | "block") {
  await page.addInitScript((choice) => {
    const seen = window as Window & { asked?: number };
    navigator.permissions.query = async () => ({ state: "prompt" }) as PermissionStatus;
    navigator.geolocation.getCurrentPosition = (found, failed) => {
      seen.asked = (seen.asked ?? 0) + 1;
      if (choice === "allow") found({ coords: { latitude: 45.46, longitude: 9.19 } } as GeolocationPosition);
      else failed?.({ code: 1 } as GeolocationPositionError);
    };
  }, choice);
  await page.route("https://api.bigdatacloud.net/**", (route) => route.fulfill({ json: { city: "Milan", countryCode: "IT", principalSubdivisionCode: "IT-25" } }));
}
const timesAsked = (page: Page) => page.evaluate(() => (window as Window & { asked?: number }).asked ?? 0);

test("asks on a first visit and shows the exact place once allowed", async ({ page }) => {
  await standInForQuestion(page, "allow");
  await page.goto("/");
  await expect(place(page)).toContainText("Milan, Italy");
  await expect(place(page)).not.toContainText("approx.");
});

test("keeps the approximate city after a no, and doesn't ask again", async ({ page }) => {
  await standInForQuestion(page, "block");
  await page.goto("/");
  await expect(place(page)).toHaveText(/Rome, Italy.*approx\./);
  await expect.poll(() => timesAsked(page)).toBe(1);
  await page.reload();
  await expect(place(page)).toHaveText(/Rome, Italy.*approx\./);
  await page.waitForTimeout(500);
  expect(await timesAsked(page)).toBe(0);
});

test("doesn't ask someone who searched for a city", async ({ page }) => {
  await remember(page, { ...PORTLAND, name: "Portland, Maine", source: "saved" });
  await standInForQuestion(page, "allow");
  await page.goto("/");
  await expect(place(page)).toContainText("Portland, Maine");
  await page.waitForTimeout(500);
  expect(await timesAsked(page)).toBe(0);
});

test("a device place saved on a trip gives way to where the device is now", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 41.9, longitude: 12.5 });
  await page.route("https://api.bigdatacloud.net/**", (route) => route.fulfill({ json: { city: "Rome", countryCode: "IT", principalSubdivisionCode: "IT-62" } }));
  await remember(page, { ...PORTLAND, source: "saved" }); // as older versions stored it
  await page.goto("/");
  await expect(place(page)).toContainText("Rome, Italy");
  await expect(place(page)).not.toContainText("approx.");
});

test("without permission, an old device place far from the network's city is dropped", async ({ page }) => {
  await remember(page, { ...PORTLAND, source: "browser" });
  await page.goto("/");
  await expect(place(page)).toHaveText(/Rome, Italy.*approx\./);
});
