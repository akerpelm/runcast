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
