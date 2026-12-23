import { defineConfig, devices } from "@playwright/test";

const PORT = 8797;

export default defineConfig({
  testDir: "tests/browser",
  outputDir: "node_modules/.cache/playwright",
  workers: 2,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}`,
    serviceWorkers: "block", // their requests would get past the blocking in site.ts
    timezoneId: "America/New_York",
    contextOptions: { reducedMotion: "reduce" },
  },
  webServer: {
    // The missing-file checks need built files, and a server left running would serve an old build.
    command: `npm run build && npx wrangler dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
  },
});
