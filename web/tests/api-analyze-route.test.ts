import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SessionUser } from "@/types/auth";

vi.mock("@/lib/db", async () => {
  const { fakePrisma } = await import("./helpers/fake-prisma");
  return { prisma: fakePrisma };
});

vi.mock("@/lib/auth", () => ({
  getSessionUser: vi.fn(),
}));

vi.mock("@/lib/mlClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/mlClient")>();
  return { ...actual, predictComplaint: vi.fn() };
});

import { getSessionUser } from "@/lib/auth";
import { MlClientError, predictComplaint } from "@/lib/mlClient";
import { POST } from "@/app/api/ai/analyze/route";
import { fakePrismaState, resetFakePrisma } from "./helpers/fake-prisma";

const admin: SessionUser = {
  id: "user_admin",
  email: "admin@demo.local",
  nama: "Admin Demo",
  peran: "admin",
};

function request(body: unknown): Request {
  return new Request("http://localhost/api/ai/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function prediction(confidence: number) {
  return {
    kategori: {
      label: "KEAMANAN",
      confidence,
      probabilities: { KEAMANAN: confidence },
    },
    prioritas: {
      label: "MEDIUM",
      confidence: 0.5,
      probabilities: { MEDIUM: 0.5 },
    },
    model_version: "test-model",
    is_mock: false,
    latency_ms: 111,
  };
}

beforeEach(() => {
  resetFakePrisma();
  vi.mocked(getSessionUser).mockResolvedValue(admin);
  vi.mocked(predictComplaint).mockReset();
  fakePrismaState.settings.push({ id: "s1", key: "confidenceThreshold", value: "0.90" });
});

describe("POST /api/ai/analyze", () => {
  it("memakai ambang dari Setting dan menandai perlu review", async () => {
    vi.mocked(predictComplaint).mockResolvedValue(prediction(0.85));

    const response = await POST(request({ text: "Bagasi saya rusak setelah tiba." }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.threshold).toBe(0.9);
    expect(body.needsReview).toBe(true);
    expect(body.reviewReason).toContain("di bawah ambang 0,90");
    expect(body.kategori.label).toBe("KEAMANAN");
  });

  it("tidak menandai review bila confidence di atas ambang", async () => {
    vi.mocked(predictComplaint).mockResolvedValue(prediction(0.95));

    const response = await POST(request({ text: "Bagasi saya rusak setelah tiba." }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.needsReview).toBe(false);
    expect(body.reviewReason).toBeNull();
  });

  it("memetakan timeout layanan AI ke 504", async () => {
    vi.mocked(predictComplaint).mockRejectedValue(
      new MlClientError("timeout", "Analisis AI melebihi batas waktu."),
    );

    const response = await POST(request({ text: "Bagasi saya rusak setelah tiba." }));
    const body = await response.json();

    expect(response.status).toBe(504);
    expect(body.error.code).toBe("AI_TIMEOUT");
  });

  it("memetakan layanan tidak tersedia ke 503", async () => {
    vi.mocked(predictComplaint).mockRejectedValue(
      new MlClientError("unavailable", "Layanan AI tidak dapat dihubungi."),
    );

    const response = await POST(request({ text: "Bagasi saya rusak setelah tiba." }));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error.code).toBe("AI_UNAVAILABLE");
  });

  it("menolak teks di bawah 10 karakter", async () => {
    const response = await POST(request({ text: "rusak" }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(predictComplaint).not.toHaveBeenCalled();
  });

  it("menolak body yang bukan JSON", async () => {
    const response = await POST(
      new Request("http://localhost/api/ai/analyze", { method: "POST", body: "bukan-json" }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_JSON");
  });

  it("menolak permintaan tanpa sesi admin", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    const response = await POST(request({ text: "Bagasi saya rusak setelah tiba." }));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("UNAUTHENTICATED");
    expect(predictComplaint).not.toHaveBeenCalled();
  });
});
