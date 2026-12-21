import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getMlServiceConfig,
  MlClientError,
  predictComplaint,
} from "@/lib/mlClient";
import type { MlPredictResponse } from "@/types/ai";

const validResponse: MlPredictResponse = {
  kategori: {
    label: "KETEPATAN_WAKTU",
    confidence: 0.94,
    probabilities: { KETEPATAN_WAKTU: 0.94, FASILITAS: 0.06 },
  },
  prioritas: {
    label: "HIGH",
    confidence: 0.72,
    probabilities: { HIGH: 0.72, MEDIUM: 0.2, LOW: 0.08 },
  },
  model_version: "test-model",
  is_mock: false,
  latency_ms: 120,
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const originalFetch = globalThis.fetch;

beforeEach(() => {
  vi.stubEnv("ML_SERVICE_URL", "http://ml.test/");
  vi.stubEnv("ML_SERVICE_TIMEOUT_MS", "1000");
  vi.stubEnv("ML_SERVICE_RETRY", "1");
  vi.stubEnv("ML_SERVICE_API_KEY", "");
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.unstubAllEnvs();
});

describe("getMlServiceConfig", () => {
  it("membersihkan slash akhir dan membaca batas env", () => {
    expect(getMlServiceConfig()).toEqual({
      baseUrl: "http://ml.test",
      timeoutMs: 1000,
      retry: 1,
    });
  });

  it("memakai default bila env tidak valid", () => {
    vi.stubEnv("ML_SERVICE_URL", "");
    vi.stubEnv("ML_SERVICE_TIMEOUT_MS", "10");
    vi.stubEnv("ML_SERVICE_RETRY", "99");
    expect(getMlServiceConfig()).toEqual({
      baseUrl: "http://localhost:8000",
      timeoutMs: 500,
      retry: 3,
    });
  });
});

describe("predictComplaint", () => {
  it("mengirim teks dan transport_mode lalu memvalidasi respons", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(validResponse));
    globalThis.fetch = fetchMock;

    const result = await predictComplaint({ text: "Bus terlambat.", transport_mode: "BUS" });

    expect(result).toEqual(validResponse);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://ml.test/predict");
    expect(JSON.parse(String(init.body))).toEqual({
      text: "Bus terlambat.",
      transport_mode: "BUS",
    });
  });

  it("mengirim header X-API-Key hanya bila ML_SERVICE_API_KEY diisi", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(validResponse));
    globalThis.fetch = fetchMock;

    await predictComplaint({ text: "Bus terlambat." });
    const [, tanpaKunci] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(tanpaKunci.headers).not.toHaveProperty("X-API-Key");

    vi.stubEnv("ML_SERVICE_API_KEY", "rahasia-uji");
    await predictComplaint({ text: "Bus terlambat." });
    const [, denganKunci] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(denganKunci.headers).toMatchObject({ "X-API-Key": "rahasia-uji" });
  });

  it("mengulang satu kali setelah respons 5xx", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("gagal", { status: 503 }))
      .mockResolvedValueOnce(jsonResponse(validResponse));
    globalThis.fetch = fetchMock;

    await expect(predictComplaint({ text: "Bus terlambat." })).resolves.toEqual(validResponse);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("tidak mengulang respons 4xx", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ditolak", { status: 422 }));
    globalThis.fetch = fetchMock;

    await expect(predictComplaint({ text: "Bus terlambat." })).rejects.toMatchObject({
      code: "http_error",
      status: 422,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("menolak respons yang tidak sesuai kontrak tanpa retry", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ hasil: "aneh" }));
    globalThis.fetch = fetchMock;

    await expect(predictComplaint({ text: "Bus terlambat." })).rejects.toMatchObject({
      code: "invalid_response",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("mengklasifikasikan gangguan jaringan sebagai unavailable setelah retry", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("ECONNREFUSED"));
    globalThis.fetch = fetchMock;

    await expect(predictComplaint({ text: "Bus terlambat." })).rejects.toMatchObject({
      code: "unavailable",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("mengklasifikasikan timeout sebagai timeout setelah retry", async () => {
    const abortError = new Error("aborted");
    abortError.name = "AbortError";
    const fetchMock = vi.fn().mockRejectedValue(abortError);
    globalThis.fetch = fetchMock;

    const error = await predictComplaint({ text: "Bus terlambat." }).catch((caught) => caught);
    expect(error).toBeInstanceOf(MlClientError);
    expect(error.code).toBe("timeout");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
