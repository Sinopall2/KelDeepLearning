/**
 * Neon Function `mlservice`: pengganti ml-service (FastAPI) untuk produksi.
 *
 * Kontrak HTTP identik dengan ml-service/main.py agar web/ tidak perlu diubah:
 *   GET  /health   -> status model, versi, device, is_mock
 *   POST /predict  -> { kategori, prioritas, model_version, is_mock, latency_ms }
 *                     wajib header X-API-Key == ML_API_KEY
 *
 * Model: IndoBERT kategori (split B) dan prioritas (split A) dalam ONNX INT8
 * (onnx/model_quantized.onnx) dari repo HF privat, dimuat oleh Transformers.js.
 * Preprocessing = ml-service/predictor.py: teks di-trim, tokenizer.json yang
 * sama (lowercase), truncation 128 token, softmax atas logits.
 */
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createWriteStream } from "node:fs";
import { access, mkdir, rename, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import {
  AutoModelForSequenceClassification,
  AutoTokenizer,
  env,
  type PreTrainedModel,
  type PreTrainedTokenizer,
} from "@huggingface/transformers";
import { Hono } from "hono";

const MAX_LENGTH = 128;
const MAX_TEXT_LENGTH = 2000;
const MAX_TRANSPORT_MODE_LENGTH = 50;
const KATEGORI_LABELS = [
  "FASILITAS",
  "INFORMASI_LAYANAN",
  "KEAMANAN",
  "KENYAMANAN",
  "KETEPATAN_WAKTU",
  "PELAYANAN_PETUGAS",
];
const PRIORITAS_LABELS = ["HIGH", "LOW", "MEDIUM"];
const MODEL_VERSION =
  process.env.MODEL_VERSION || "indobert_B_kategori+indobert_A_prioritas (onnx-int8)";

// Model diunduh SENDIRI dari HF Hub (token HF_TOKEN) ke folder temp, lalu
// Transformers.js memuatnya sebagai model lokal. Alasannya: runtime Functions
// menyediakan `self.caches` (Web Cache API) sehingga cache bawaan Transformers.js
// tidak memberi path file ONNX ("Unable to get model file path or buffer").
// Linux (produksi): /tmp/hf-cache — satu-satunya lokasi tulis yang tersedia.
// LOCAL_MODEL_PATH (opsional, uji lokal) = folder berisi model yang sudah ada.
const LOCAL_MODEL_PATH = process.env.LOCAL_MODEL_PATH;
const MODEL_ROOT = LOCAL_MODEL_PATH || join(tmpdir(), "hf-cache");
const MODEL_FILES = [
  "config.json",
  "tokenizer.json",
  "tokenizer_config.json",
  "onnx/model_quantized.onnx",
];
env.localModelPath = MODEL_ROOT;
env.allowLocalModels = true;
env.allowRemoteModels = false;
env.useBrowserCache = false;
env.useFSCache = false;

interface TaskModel {
  repo: string;
  tokenizer: PreTrainedTokenizer;
  model: PreTrainedModel;
  labels: string[];
}

interface LoadedModels {
  kategori: TaskModel;
  prioritas: TaskModel;
}

interface TaskResult {
  label: string;
  confidence: number;
  probabilities: Record<string, number>;
}

function resolveLabels(model: PreTrainedModel, expected: string[]): string[] {
  const id2label = ((model.config as unknown as { id2label?: Record<string, string> }).id2label ??
    {}) as Record<string, string>;
  const entries = Object.entries(id2label)
    .map(([index, label]) => [Number(index), String(label)] as const)
    .sort((a, b) => a[0] - b[0]);
  const labels =
    entries.length === 0 || entries.every(([, label]) => label.startsWith("LABEL_"))
      ? expected
      : entries.map(([, label]) => label);
  const sameSet =
    labels.length === expected.length && expected.every((label) => labels.includes(label));
  if (!sameSet) {
    throw new Error(`Label model tidak sesuai: ${labels.join(",")}`);
  }
  return labels;
}

function repoId(envName: "HF_REPO_KATEGORI" | "HF_REPO_PRIORITAS"): string {
  const value = process.env[envName]?.trim();
  if (!value || !/^[\w.-]+\/[\w.-]+$/.test(value)) {
    throw new Error(`${envName} belum diisi atau formatnya bukan "user/repo".`);
  }
  return value;
}

/** Nama folder model di MODEL_ROOT: bagian akhir nama repo (mis. "laporin-kategori"). */
function localName(repo: string): string {
  return repo.split("/").pop()!;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/** Unduh file model yang belum ada ke MODEL_ROOT/<nama>/ (atomik: tulis .tmp lalu rename). */
async function ensureModelFiles(repo: string): Promise<void> {
  const folder = join(MODEL_ROOT, localName(repo));
  const token = process.env.HF_TOKEN?.trim();
  for (const file of MODEL_FILES) {
    const target = join(folder, file);
    if (await exists(target)) continue;
    if (LOCAL_MODEL_PATH) throw new Error(`File lokal tidak ada: ${target}`);

    const response = await fetch(`https://huggingface.co/${repo}/resolve/main/${file}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok || !response.body) {
      throw new Error(`Unduh ${repo}/${file} gagal: HTTP ${response.status}`);
    }
    await mkdir(dirname(target), { recursive: true });
    const tmp = `${target}.${randomBytes(4).toString("hex")}.tmp`;
    try {
      await pipeline(Readable.fromWeb(response.body as never), createWriteStream(tmp));
      await rename(tmp, target);
    } catch (error) {
      await unlink(tmp).catch(() => undefined);
      throw error;
    }
  }
}

async function loadTask(repo: string, expected: string[]): Promise<TaskModel> {
  await ensureModelFiles(repo);
  const name = localName(repo);
  const [tokenizer, model] = await Promise.all([
    AutoTokenizer.from_pretrained(name),
    AutoModelForSequenceClassification.from_pretrained(name, { dtype: "q8", device: "cpu" }),
  ]);
  return { repo, tokenizer, model, labels: resolveLabels(model, expected) };
}

// Singleton per isolate: model diunduh/dimuat sekali; promise di-reset bila gagal
// agar request berikutnya mencoba lagi.
let modelsPromise: Promise<LoadedModels> | null = null;
let lastLoadError: string | null = null;

function getModels(): Promise<LoadedModels> {
  if (!modelsPromise) {
    modelsPromise = (async () => {
      const kategori = await loadTask(repoId("HF_REPO_KATEGORI"), KATEGORI_LABELS);
      const prioritas = await loadTask(repoId("HF_REPO_PRIORITAS"), PRIORITAS_LABELS);
      lastLoadError = null;
      return { kategori, prioritas };
    })().catch((error: unknown) => {
      console.error("[mlservice] gagal memuat model:", error);
      modelsPromise = null;
      lastLoadError = error instanceof Error ? error.message : String(error);
      throw error;
    });
  }
  return modelsPromise;
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

async function classify(task: TaskModel, text: string): Promise<TaskResult> {
  const inputs = await task.tokenizer(text, { truncation: true, max_length: MAX_LENGTH });
  const { logits } = (await task.model(inputs)) as { logits: { data: ArrayLike<number> } };
  const values = Array.from(logits.data, Number);

  const max = Math.max(...values);
  const exps = values.map((value) => Math.exp(value - max));
  const sum = exps.reduce((total, value) => total + value, 0);
  const probabilities = exps.map((value) => value / sum);

  let best = 0;
  for (let index = 1; index < probabilities.length; index += 1) {
    if (probabilities[index] > probabilities[best]) best = index;
  }
  return {
    label: task.labels[best],
    confidence: round(probabilities[best], 4),
    probabilities: Object.fromEntries(
      task.labels.map((label, index) => [label, round(probabilities[index], 6)]),
    ),
  };
}

function apiKeyValid(provided: string | undefined): boolean {
  const expected = process.env.ML_API_KEY?.trim();
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Format error mengikuti FastAPI ({detail}) agar sama dengan ml-service.
function validationError(message: string) {
  return { detail: [{ loc: ["body"], msg: message, type: "value_error" }] };
}

const app = new Hono();

app.get("/health", async (c) => {
  try {
    const models = await getModels();
    return c.json({
      status: "ok",
      service: "ml-service",
      is_mock: false,
      model_version: MODEL_VERSION,
      device: "cpu (onnx-int8, transformers.js)",
      max_length: MAX_LENGTH,
      models: {
        kategori: {
          mode: "real",
          loaded: true,
          path: models.kategori.repo,
          labels: models.kategori.labels,
        },
        prioritas: {
          mode: "real",
          loaded: true,
          path: models.prioritas.repo,
          labels: models.prioritas.labels,
        },
      },
      fallback_reason: null,
    });
  } catch {
    return c.json(
      {
        status: "error",
        service: "ml-service",
        is_mock: false,
        model_version: MODEL_VERSION,
        device: "cpu (onnx-int8, transformers.js)",
        max_length: MAX_LENGTH,
        models: {
          kategori: { mode: "real", loaded: false },
          prioritas: { mode: "real", loaded: false },
        },
        fallback_reason: `Gagal memuat model: ${lastLoadError ?? "tidak diketahui"}`,
      },
      503,
    );
  }
});

app.post("/predict", async (c) => {
  if (!apiKeyValid(c.req.header("x-api-key"))) {
    return c.json({ detail: "Kunci API tidak valid." }, 401);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json(validationError("Body harus berupa JSON."), 422);
  }
  const { text, transport_mode: transportMode } = (body ?? {}) as Record<string, unknown>;
  if (typeof text !== "string" || text.length < 1 || text.length > MAX_TEXT_LENGTH) {
    return c.json(validationError("text wajib berupa string 1-2000 karakter."), 422);
  }
  if (
    transportMode !== undefined &&
    transportMode !== null &&
    (typeof transportMode !== "string" || transportMode.length > MAX_TRANSPORT_MODE_LENGTH)
  ) {
    return c.json(validationError("transport_mode harus string maksimal 50 karakter."), 422);
  }
  const normalized = text.trim();
  if (!normalized) {
    return c.json({ detail: "Teks keluhan tidak boleh kosong." }, 422);
  }

  let models: LoadedModels;
  try {
    models = await getModels();
  } catch {
    return c.json(
      { detail: "Prediksi gagal. Silakan coba lagi atau isi klasifikasi manual." },
      503,
    );
  }

  try {
    const started = performance.now();
    const kategori = await classify(models.kategori, normalized);
    const prioritas = await classify(models.prioritas, normalized);
    return c.json({
      kategori,
      prioritas,
      model_version: MODEL_VERSION,
      is_mock: false,
      latency_ms: round(performance.now() - started, 2),
    });
  } catch (error) {
    console.error("Prediksi gagal:", error);
    return c.json(
      { detail: "Prediksi gagal. Silakan coba lagi atau isi klasifikasi manual." },
      503,
    );
  }
});

export default app;
