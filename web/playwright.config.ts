import fs from "node:fs";
import path from "node:path";

import { defineConfig } from "@playwright/test";

const webDir = __dirname;
const rootDir = path.resolve(webDir, "..");
const mlDir = path.join(rootDir, "ml-service");
const venvPython =
  process.platform === "win32"
    ? path.join(mlDir, ".venv", "Scripts", "python.exe")
    : path.join(mlDir, ".venv", "bin", "python");
const pythonCommand = fs.existsSync(venvPython) ? `"${venvPython}"` : "python";

const port = Number(process.env.E2E_PORT ?? 3000);
// Next.js dev memblokir resource /_next dari origin lain. Gunakan "localhost"
// agar origin sama dengan server dev (bukan 127.0.0.1) dan hidrasi berjalan.
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: `${pythonCommand} -m uvicorn main:app --host 127.0.0.1 --port 8000`,
      cwd: mlDir,
      url: "http://127.0.0.1:8000/health",
      reuseExistingServer: true,
      timeout: 180_000,
      env: { ...process.env, MOCK_MODE: process.env.E2E_ML_MODE ?? "always" },
    },
    {
      command: `npm run dev -- --port ${port}`,
      cwd: webDir,
      url: `${baseURL}/login`,
      reuseExistingServer: true,
      timeout: 180_000,
      env: { ...process.env, ML_SERVICE_URL: "http://127.0.0.1:8000" },
    },
  ],
});
