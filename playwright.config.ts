import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3137", screenshot: "only-on-failure" },
  projects: [{ name: "Chromium", use: { browserName: "chromium" } }, { name: "WebKit", use: { browserName: "webkit" } }],
  webServer: {
    command: "bun run --bun next dev tests/print-fixture --hostname 127.0.0.1 --port 3137",
    url: "http://127.0.0.1:3137",
    reuseExistingServer: false,
    timeout: 90_000,
  },
});
