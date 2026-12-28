import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:8124";

export default defineConfig({
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: url },
  projects: [
    { name: "chromium", testIgnore: "og.spec.ts" },
    {
      name: "firefox",
      testIgnore: "og.spec.ts",
      use: { browserName: "firefox" },
    },
    {
      name: "webkit",
      testIgnore: "og.spec.ts",
      use: { browserName: "webkit" },
    },
    {
      name: "og",
      testMatch: "og.spec.ts",
      snapshotPathTemplate: "../site/{arg}{ext}",
    },
  ],
  webServer: {
    command: "python3 -m http.server 8124 --bind 127.0.0.1 -d ../site",
    url,
  },
});
