import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, browserName: "chromium" },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
    env: {
      ANALYSIS_MODE: "demo",
      NEXT_TELEMETRY_DISABLED: "1",
      OPENAI_API_KEY: "",
      OPENAI_ANALYSIS_MODEL: "",
      OPENAI_TRANSCRIPTION_MODEL: "",
    },
  },
});
