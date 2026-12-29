import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:4620";

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: url },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
  ],
  webServer: {
    command: "npx vite",
    url: `${url}/demo/`,
    reuseExistingServer: !process.env.CI,
  },
});
