import { mlPredictResponseSchema } from "@/lib/validation";
import type { AnalyzeRequest, MlPredictResponse } from "@/types/ai";

const DEFAULT_BASE_URL = "http://localhost:8000";
const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_RETRY = 1;
const RETRY_DELAY_MS = 200;

export type MlClientErrorCode =
  | "timeout"
  | "unavailable"
  | "invalid_response"
  | "http_error";

export class MlClientError extends Error {
  readonly code: MlClientErrorCode;
  readonly status?: number;
  readonly detail?: string;

  constructor(
    code: MlClientErrorCode,
    message: string,
    options: { status?: number; detail?: string } = {},
  ) {
    super(message);
    this.name = "MlClientError";
    this.code = code;
    this.status = options.status;
    this.detail = options.detail;
  }
}

interface MlServiceConfig {
  baseUrl: string;
  timeoutMs: number;
  retry: number;
  /** Dikirim sebagai header X-API-Key bila ML_SERVICE_API_KEY diisi. */
  apiKey?: string;
}

function readIntEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, parsed));
}

export function getMlServiceConfig(): MlServiceConfig {
  const baseUrl = (process.env.ML_SERVICE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const apiKey = process.env.ML_SERVICE_API_KEY?.trim();
  return {
    baseUrl,
    timeoutMs: readIntEnv("ML_SERVICE_TIMEOUT_MS", DEFAULT_TIMEOUT_MS, 500, 60000),
    retry: readIntEnv("ML_SERVICE_RETRY", DEFAULT_RETRY, 0, 3),
    ...(apiKey ? { apiKey } : {}),
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");
}

async function readResponseText(response: Response): Promise<string | undefined> {
  try {
    const text = (await response.text()).trim();
    return text ? text.slice(0, 500) : undefined;
  } catch {
    return undefined;
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  const abortFromExternal = () => controller.abort();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", abortFromExternal, { once: true });
    }
  }

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener("abort", abortFromExternal);
  }
}

/**
 * Panggil `POST /predict` pada ml-service.
 *
 * - Timeout per percobaan: ML_SERVICE_TIMEOUT_MS (default 8000 ms).
 * - Retry maksimal satu kali untuk timeout, gangguan jaringan, atau respons 5xx.
 * - Error 4xx dan respons yang tidak sesuai kontrak tidak diulang.
 */
export async function predictComplaint(
  input: AnalyzeRequest,
  options: { signal?: AbortSignal } = {},
): Promise<MlPredictResponse> {
  const config = getMlServiceConfig();
  const body = JSON.stringify({
    text: input.text,
    ...(input.transport_mode ? { transport_mode: input.transport_mode } : {}),
  });

  let lastError: MlClientError | null = null;

  for (let attempt = 0; attempt <= config.retry; attempt += 1) {
    try {
      const response = await fetchWithTimeout(
        `${config.baseUrl}/predict`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            ...(config.apiKey ? { "X-API-Key": config.apiKey } : {}),
          },
          body,
          cache: "no-store",
        },
        config.timeoutMs,
        options.signal,
      );

      if (!response.ok) {
        const detail = await readResponseText(response);
        const code: MlClientErrorCode =
          response.status >= 500 ? "unavailable" : "http_error";
        const error = new MlClientError(
          code,
          response.status >= 500
            ? "Layanan AI sedang tidak tersedia."
            : "Layanan AI menolak permintaan.",
          { status: response.status, detail },
        );

        if (code === "unavailable" && attempt < config.retry) {
          lastError = error;
          await delay(RETRY_DELAY_MS);
          continue;
        }
        throw error;
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new MlClientError(
          "invalid_response",
          "Layanan AI mengembalikan respons yang tidak dapat dibaca.",
        );
      }

      const parsed = mlPredictResponseSchema.safeParse(payload);
      if (!parsed.success) {
        throw new MlClientError(
          "invalid_response",
          "Respons layanan AI tidak sesuai kontrak.",
          {
            detail: parsed.error.issues
              .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
              .join("; ")
              .slice(0, 500),
          },
        );
      }

      return parsed.data;
    } catch (error) {
      if (error instanceof MlClientError) {
        if (error.code === "unavailable" && attempt < config.retry) {
          lastError = error;
          await delay(RETRY_DELAY_MS);
          continue;
        }
        throw error;
      }

      if (isAbortError(error)) {
        lastError = new MlClientError("timeout", "Analisis AI melebihi batas waktu.");
        if (attempt < config.retry) {
          await delay(RETRY_DELAY_MS);
          continue;
        }
        throw lastError;
      }

      lastError = new MlClientError("unavailable", "Layanan AI tidak dapat dihubungi.", {
        detail: error instanceof Error ? error.message.slice(0, 300) : undefined,
      });
      if (attempt < config.retry) {
        await delay(RETRY_DELAY_MS);
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new MlClientError("unavailable", "Layanan AI tidak dapat dihubungi.");
}
