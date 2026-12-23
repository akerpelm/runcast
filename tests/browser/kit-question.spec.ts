import type { Page } from "@playwright/test";
import { app, expect, FRIDAY_7AM, test } from "./site";

const question = (page: Page) => page.getByRole("region", { name: "How was the kit?" });

/** Looks at Thursday's hours, then comes back on Friday morning. */
async function lookThenReturn(page: Page) {
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("runcast-kit-looks"))).toContain("2026-12-10");
  await page.clock.setFixedTime(FRIDAY_7AM);
  await page.reload();
}

test("a first visit isn't asked about a run", async ({ page }) => {
  await page.goto("/");
  await expect(app(page)).toBeVisible();
  await expect(question(page)).toBeHidden();
});

test("asks the next day, saves the answer and doesn't ask again", async ({ page, sentLogs }) => {
  await lookThenReturn(page);
  await expect(question(page)).toContainText("Yesterday at");
  await question(page).getByRole("button", { name: "Just right" }).click();
  await expect(page.getByText("Thanks, saved.")).toBeFocused();
  await expect.poll(() => sentLogs).toContainEqual(expect.objectContaining({ date: "2026-12-10", clothingFeel: "just-right" }));

  await page.reload();
  await expect(app(page)).toBeVisible();
  await expect(question(page)).toBeHidden();
});

test("a second 'too cold' moves the picks and says so", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("runcast-feedback")) localStorage.setItem("runcast-feedback", JSON.stringify([{ date: "2026-12-08", clothingFeel: "too-cold" }]));
  });
  await lookThenReturn(page);
  await expect(page.getByText(/^Dressed for/)).toBeVisible();
  const before = await page.getByText(/^Dressed for/).textContent();
  await question(page).getByRole("button", { name: "Too cold" }).click();
  await expect(page.getByText(/^Thanks\. You've said you were too cold/)).toBeVisible();
  await expect(page.getByText(/^Dressed for/)).not.toHaveText(before ?? "");
});

test("'didn't run' leaves the picks alone", async ({ page }) => {
  await lookThenReturn(page);
  await question(page).getByRole("button", { name: "Didn't run" }).click();
  await expect(page.getByText("Got it. Maybe next time.")).toBeVisible();
  await expect(page.getByText(/^You've said/)).toBeHidden();
});
