import { test as base, expect, type Page } from "@playwright/test";
import { AIR_QUALITY, WEATHER } from "./forecast";

export { expect };

export const THURSDAY_7AM = "2026-12-10T07:00:00-05:00";
export const FRIDAY_7AM = "2026-12-11T07:00:00-05:00";
export const ROME = { latitude: 41.9, longitude: 12.5, name: "Rome, Italy" };

/** Only the running app has this heading; the static text below it has a longer one. */
export const app = (page: Page) => page.getByRole("heading", { name: "What to wear", exact: true });

type RunLog = { date: string; clothingFeel: string };

/** Every test runs offline apart from the local server: nothing may reach the live feedback database. */
export const test = base.extend<{ sentLogs: RunLog[] }>({
  sentLogs: [async ({ context, page, baseURL }, use) => {
    const sentLogs: RunLog[] = [];
    await context.route((url) => url.origin !== baseURL, (route) => route.abort());
    await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: WEATHER }));
    await context.route("https://air-quality-api.open-meteo.com/**", (route) => route.fulfill({ json: AIR_QUALITY }));
    await context.route("https://runcast-feedback-sync.akerpelm.workers.dev/**", (route) => {
      if (route.request().method() === "POST") sentLogs.push(...route.request().postDataJSON());
      return route.abort();
    });
    await context.route("**/api/where", (route) => route.fulfill({ json: ROME }));
    await page.clock.setFixedTime(THURSDAY_7AM);
    await use(sentLogs);
  }, { auto: true }],
});
