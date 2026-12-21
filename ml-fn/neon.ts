import { defineConfig } from "@neon/config/v1";

// Neon Function `mlservice`: inferensi IndoBERT ONNX INT8 (lihat functions/mlservice.ts).
// Nilai rahasia diambil dari .env saat `neon dev` / `neon deploy --env .env`;
// tidak ada nilai rahasia di file ini.
//
// Dua mode sumber:
// - dev (default, `neon dev`): TypeScript + externalPackages, paket native dari
//   node_modules lokal (binary Windows/macOS/Linux sesuai mesin).
// - prebuilt (`npm run deploy`): hasil scripts/build-fn.mjs di .fn-build/out yang hanya
//   berisi binary linux-arm64, dikirim apa adanya (bundler: "none").
const prebuilt = process.env.MLFN_BUILD === "prebuilt";

const env = {
  HF_TOKEN: { value: process.env.HF_TOKEN, required: true },
  HF_REPO_KATEGORI: { value: process.env.HF_REPO_KATEGORI, required: true },
  HF_REPO_PRIORITAS: { value: process.env.HF_REPO_PRIORITAS, required: true },
  ML_API_KEY: { value: process.env.ML_API_KEY, required: true },
} as const;

export default defineConfig({
  functions: {
    mlservice: prebuilt
      ? {
          name: "ML Service IndoBERT",
          source: "./.fn-build/out",
          bundler: "none",
          env,
        }
      : {
          name: "ML Service IndoBERT",
          source: "./functions/mlservice.ts",
          externalPackages: ["@huggingface/transformers", "onnxruntime-node"],
          env,
        },
  },
});
