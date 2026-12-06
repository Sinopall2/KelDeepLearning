#!/usr/bin/env node
/**
 * Menjalankan ml-service (FastAPI) dan web (Next.js) sekaligus tanpa Docker.
 * Tekan Ctrl+C untuk menghentikan keduanya.
 *
 * Variabel opsional:
 *   ML_HOST (default 127.0.0.1), ML_PORT (default 8000)
 *   WEB_PORT (default 3000)
 *   ML_SERVICE_URL (default http://127.0.0.1:<ML_PORT>)
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const webDir = path.join(rootDir, "web");
const mlDir = path.join(rootDir, "ml-service");
const isWindows = process.platform === "win32";
const dryRun = process.argv.includes("--dry-run");

const mlHost = process.env.ML_HOST ?? "127.0.0.1";
const mlPort = process.env.ML_PORT ?? "8000";
const webPort = process.env.WEB_PORT ?? "3000";
const mlUrl = `http://127.0.0.1:${mlPort}`;

const venvPython = isWindows
  ? path.join(mlDir, ".venv", "Scripts", "python.exe")
  : path.join(mlDir, ".venv", "bin", "python");
const pythonCommand = fs.existsSync(venvPython)
  ? venvPython
  : isWindows
    ? "python"
    : "python3";
const npmCommand = isWindows ? "npm.cmd" : "npm";

function warn(message) {
  console.warn(`[peringatan] ${message}`);
}

if (!fs.existsSync(path.join(webDir, "node_modules"))) {
  warn("web/node_modules belum ada. Jalankan: cd web && npm install");
}
if (!fs.existsSync(path.join(webDir, ".env"))) {
  warn("web/.env belum ada. Salin dari web/.env.example.");
}
if (!fs.existsSync(path.join(mlDir, ".env"))) {
  warn("ml-service/.env belum ada. Salin dari ml-service/.env.example.");
}

const missingModels = ["indobert_B_kategori", "indobert_A_prioritas"].filter((name) => {
  const dir = path.join(mlDir, "models", name);
  return (
    !fs.existsSync(path.join(dir, "config.json")) ||
    !fs.existsSync(path.join(dir, "model.safetensors"))
  );
});
if (missingModels.length > 0) {
  warn(
    `model tidak ditemukan: ${missingModels.join(", ")}. ` +
      "ml-service akan memakai mock (MODE DEMO) bila MOCK_MODE=auto.",
  );
}

const mlArgs = ["-m", "uvicorn", "main:app", "--host", mlHost, "--port", mlPort];
const webCommand = `${npmCommand} run dev -- --port ${webPort}`;
const webEnv = {
  ML_SERVICE_URL: process.env.ML_SERVICE_URL ?? mlUrl,
};

console.log("AI Ticket System — menjalankan dua proses");
console.log(`  ml-service : ${mlUrl}  (${pythonCommand})`);
console.log(`  web        : http://localhost:${webPort}`);
console.log("  Hentikan dengan Ctrl+C\n");

if (dryRun) {
  console.log(`[dry-run] (cd ${mlDir}) ${pythonCommand} ${mlArgs.join(" ")}`);
  console.log(
    `[dry-run] (cd ${webDir}) ML_SERVICE_URL=${webEnv.ML_SERVICE_URL} ${webCommand}`,
  );
  process.exit(0);
}

const children = [];
let shuttingDown = false;

function stopChild(child) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  if (isWindows) {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {
      child.kill("SIGTERM");
    }
  }
}

function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log("\nMenghentikan layanan…");
  for (const { child } of children) stopChild(child);
  setTimeout(() => process.exit(code), 500);
}

function start(name, command, args, cwd, extraEnv = {}, useShell = false) {
  const options = {
    cwd,
    env: { ...process.env, ...extraEnv },
    stdio: "inherit",
    detached: !isWindows,
  };
  const child = useShell
    ? spawn(command, { ...options, shell: true })
    : spawn(command, args, options);

  child.on("error", (error) => {
    console.error(`[${name}] gagal dijalankan: ${error.message}`);
    shutdown(1);
  });

  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    console.log(`[${name}] berhenti (${signal ?? `kode ${code}`}).`);
    shutdown(code ?? 1);
  });

  children.push({ name, child });
  return child;
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

start("ml-service", pythonCommand, mlArgs, mlDir);
start("web", webCommand, [], webDir, webEnv, true);
