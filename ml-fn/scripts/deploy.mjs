// Deploy prebuilt: set MLFN_BUILD=prebuilt lalu jalankan `neon deploy --env .env`.
import { spawnSync } from "node:child_process";

const isWindows = process.platform === "win32";
const result = spawnSync(isWindows ? "neon.cmd" : "neon", ["deploy", "--env", ".env", ...process.argv.slice(2)], {
  stdio: "inherit",
  shell: isWindows,
  env: { ...process.env, MLFN_BUILD: "prebuilt" },
});
process.exit(result.status ?? 1);
