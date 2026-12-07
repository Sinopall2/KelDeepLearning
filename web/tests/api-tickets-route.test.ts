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
import { GET, POST } from "@/app/api/tickets/route";
import {
  fakePrismaState,
  resetFakePrisma,
} from "./helpers/fake-prisma";

const admin: SessionUser = {
  id: "user_admin",
  email: "admin@demo.local",
  nama: "Admin Demo",
  peran: "admin",
};

const prediction = {
  kategori: {
    label: "KETEPATAN_WAKTU",
    confidence: 0.93,
    probabilities: { KETEPATAN_WAKTU: 0.93, FASILITAS: 0.07 },
  },
  prioritas: {
    label: "HIGH",
    confidence: 0.71,
    probabilities: { HIGH: 0.71, MEDIUM: 0.2, LOW: 0.09 },
  },
  model_version: "test-model",
  is_mock: false,
  latency_ms: 123,
};

function request(body: unknown): Request {
  return new Request("http://localhost/api/tickets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  resetFakePrisma();
  vi.mocked(getSessionUser).mockResolvedValue(admin);
  vi.mocked(predictComplaint).mockReset();
});

describe("POST /api/tickets", () => {
  it("membuat tiket dan menyimpan prediksi AI", async () => {
    vi.mocked(predictComplaint).mockResolvedValue(prediction);

    const response = await POST(
      request({ teks: "Bus terlambat lebih dari satu jam tanpa penjelasan.", moda: "BUS" }),
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.ticket.kode).toMatch(/^TKT-\d{8}-0001$/);
    expect(body.ai).toMatchObject({
      kategoriAi: "KETEPATAN_WAKTU",
      prioritasAi: "HIGH",
      confidenceKategori: 0.93,
      needsReview: false,
    });

    const ticket = fakePrismaState.tickets[0];
    expect(ticket).toMatchObject({
      kode: body.ticket.kode,
      status: "BARU",
      isReviewed: false,
      kategoriAi: "KETEPATAN_WAKTU",
      prioritasAi: "HIGH",
      modelVersion: "test-model",
    });
    expect(fakePrismaState.predictionLogs).toHaveLength(1);
    expect(fakePrismaState.predictionLogs[0]).toMatchObject({
      kategoriLabel: "KETEPATAN_WAKTU",
      prioritasLabel: "HIGH",
      isMock: false,
      errorCode: null,
    });
    expect(fakePrismaState.ticketEvents).toEqual(
      expect.arrayContaining([expect.objectContaining({ tipe: "DIBUAT" })]),
    );
  });

  it("tetap menyimpan tiket dan masuk antrean manual saat AI gagal", async () => {
    vi.mocked(predictComplaint).mockRejectedValue(
      new MlClientError("unavailable", "Layanan AI tidak dapat dihubungi."),
    );

    const response = await POST(
      request({ teks: "Toilet di terminal sangat kotor dan berbau." }),
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.ai).toBeNull();
    expect(fakePrismaState.tickets).toHaveLength(1);
    expect(fakePrismaState.tickets[0]).toMatchObject({
      kategoriAi: null,
      prioritasAi: null,
      isReviewed: false,
    });
    expect(fakePrismaState.predictionLogs[0]).toMatchObject({
      errorCode: "unavailable",
      errorMessage: "Layanan AI tidak dapat dihubungi.",
    });
  });

  it("menolak teks yang terlalu pendek", async () => {
    const response = await POST(request({ teks: "pendek" }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(predictComplaint).not.toHaveBeenCalled();
  });

  it("menolak permintaan tanpa sesi", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    const response = await POST(request({ teks: "Bus terlambat lebih dari satu jam." }));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });
});

describe("GET /api/tickets", () => {
  it("menerapkan filter status dan antrean review", async () => {
    const now = new Date();
    fakePrismaState.tickets.push(
      {
        id: "t1",
        kode: "TKT-20261206-0001",
        teks: "Bus terlambat.",
        moda: "BUS",
        status: "BARU",
        kategoriAi: null,
        kategoriFinal: null,
        prioritasAi: null,
        prioritasFinal: null,
        confidenceKategori: null,
        confidencePrioritas: null,
        isReviewed: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "t2",
        kode: "TKT-20261206-0002",
        teks: "Toilet kotor.",
        moda: "KERETA",
        status: "SELESAI",
        kategoriAi: "KENYAMANAN",
        kategoriFinal: "KENYAMANAN",
        prioritasAi: "MEDIUM",
        prioritasFinal: "MEDIUM",
        confidenceKategori: 0.9,
        confidencePrioritas: 0.6,
        isReviewed: true,
        createdAt: now,
        updatedAt: now,
      },
    );

    const response = await GET(
      new Request("http://localhost/api/tickets?status=BARU&review=needed"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.total).toBe(1);
    expect(body.items).toHaveLength(1);
    expect(body.items[0].kode).toBe("TKT-20261206-0001");
  });

  it("menolak permintaan tanpa sesi", async () => {
    vi.mocked(getSessionUser).mockResolvedValue(null);

    const response = await GET(new Request("http://localhost/api/tickets"));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });
});
