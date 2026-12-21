#!/usr/bin/env node
/**
 * Build manual Function `mlservice` untuk runtime Neon (linux-arm64, glibc).
 *
 * Kenapa tidak memakai `externalPackages` bawaan Neon:
 * - onnxruntime-node membawa binary semua OS dalam satu paket; pelacak file Neon
 *   ikut mengambil binary darwin/win32 lalu menolak deploy;
 * - di Windows, CLI Neon memanggil spawn("npm") tanpa shell (npm.cmd tidak ketemu).
 *
 * Langkah:
 *   1. npm install paket runtime untuk linux-arm64 ke .fn-build/stage
 *   2. esbuild functions/mlservice.ts -> .fn-build/out/index.mjs (paket native external)
 *   3. salin node_modules runtime, buang binary/berkas yang tidak dipakai
 *   4. pastikan semua .node/.so adalah ELF AArch64 (pengganti cek arsitektur Neon)
 *
 * Hasil di-deploy dengan neon.ts mode prebuilt:  npm run deploy
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { build } from "esbuild";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BUILD = join(ROOT, ".fn-build");
const STAGE = join(BUILD, "stage");
const OUT = join(BUILD, "out");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const RUNTIME_PACKAGES = ["@huggingface/transformers", "onnxruntime-node"];
const isWindows = process.platform === "win32";

function log(message) {
  console.log(`[build-fn] ${message}`);
}

function version(name) {
  const installed = join(ROOT, "node_modules", ...name.split("/"), "package.json");
  return JSON.parse(readFileSync(installed, "utf8")).version;
}

function dirSize(path) {
  let total = 0;
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const full = join(path, entry.name);
    total += entry.isDirectory() ? dirSize(full) : statSync(full).size;
  }
  return total;
}

function walk(path, out = []) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const full = join(path, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// 1. Instal paket runtime untuk target Neon.
rmSync(BUILD, { recursive: true, force: true });
mkdirSync(STAGE, { recursive: true });
writeFileSync(join(STAGE, "package.json"), JSON.stringify({ name: "mlservice-stage", private: true }));
const specs = RUNTIME_PACKAGES.map((name) => `${name}@${version(name)}`);
log(`npm install ${specs.join(" ")} (linux-arm64 glibc)`);
execFileSync(
  isWindows ? "cmd.exe" : "npm",
  [
    ...(isWindows ? ["/d", "/c", "npm.cmd"] : []),
    "install",
    ...specs,
    "--cpu=arm64",
    "--os=linux",
    "--libc=glibc",
    "--ignore-scripts",
    "--omit=dev",
    "--no-audit",
    "--no-fund",
    "--no-package-lock",
    "--loglevel=error",
  ],
  {
    cwd: STAGE,
    stdio: "inherit",
    // Saat dijalankan lewat `npm run`, npm_config_* dari proses induk (mis. allow-scripts)
    // ikut terbawa dan ditolak npm untuk instal ini; bersihkan.
    env: Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !/^npm_(config|lifecycle|package)_/i.test(key)),
    ),
  },
);

// 2. Bundle handler; paket native/berat dibiarkan external dan ikut di node_modules.
mkdirSync(OUT, { recursive: true });
await build({
  entryPoints: [join(ROOT, "functions", "mlservice.ts")],
  outfile: join(OUT, "index.mjs"),
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  external: [...RUNTIME_PACKAGES, "sharp"],
  banner: {
    js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);",
  },
  logLevel: "warning",
});
writeFileSync(join(OUT, "package.json"), JSON.stringify({ type: "module", private: true }));

// 3. Salin node_modules runtime lalu pangkas.
cpSync(join(STAGE, "node_modules"), join(OUT, "node_modules"), { recursive: true });
const nm = join(OUT, "node_modules");
const prune = [
  // onnxruntime-web sudah tertanam di transformers.node.mjs; varian browser tidak dipakai.
  "onnxruntime-web",
  ".bin",
];
for (const name of prune) rmSync(join(nm, name), { recursive: true, force: true });

// Binary onnxruntime-node selain linux/arm64.
const ortBin = join(nm, "onnxruntime-node", "bin");
for (const napi of existsSync(ortBin) ? readdirSync(ortBin) : []) {
  for (const os of readdirSync(join(ortBin, napi))) {
    const osDir = join(ortBin, napi, os);
    if (os !== "linux") {
      rmSync(osDir, { recursive: true, force: true });
      continue;
    }
    for (const arch of readdirSync(osDir)) {
      if (arch !== "arm64") rmSync(join(osDir, arch), { recursive: true, force: true });
    }
  }
}

// Berkas dist transformers untuk browser/CJS tidak dipakai di Node ESM.
const tfDist = join(nm, "@huggingface", "transformers", "dist");
for (const file of readdirSync(tfDist)) {
  if (!/^transformers\.node\.mjs$/.test(file)) rmSync(join(tfDist, file), { recursive: true, force: true });
}
// Peta sumber dan deklarasi tipe tidak dibutuhkan saat runtime.
for (const file of walk(nm)) {
  if (/\.(map|d\.ts|d\.mts|md|markdown)$/i.test(file) && !/LICENSE/i.test(file)) rmSync(file);
}

// 4. Verifikasi arsitektur binary native.
const ELF_MAGIC = Buffer.from([0x7f, 0x45, 0x4c, 0x46]);
const EM_AARCH64 = 0xb7;
const natives = walk(nm).filter((file) => /\.node$|\.so(\.\d+)*$/.test(file));
const bad = [];
for (const file of natives) {
  const header = readFileSync(file).subarray(0, 20);
  const isElf = header.subarray(0, 4).equals(ELF_MAGIC);
  const machine = header.readUInt16LE(18);
  if (!isElf || machine !== EM_AARCH64) bad.push(relative(OUT, file));
}
if (bad.length) {
  console.error(`[build-fn] binary bukan linux-arm64:\n  ${bad.join("\n  ")}`);
  process.exit(1);
}
log(`binary native (semua ELF AArch64): ${natives.map((f) => relative(OUT, f)).join(", ")}`);
log(`ukuran hasil: ${(dirSize(OUT) / 2 ** 20).toFixed(1)} MiB (batas 1 GiB unzipped) -> ${relative(ROOT, OUT)}`);
log(`versi: ${specs.join(", ")} (paket ${pkg.name})`);
