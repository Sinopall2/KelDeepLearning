import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { fakePrisma } = await import("./helpers/fake-prisma");
  return { prisma: fakePrisma };
});

vi.mock("@/lib/mlClient", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/mlClient")>();
  return { ...actual, predictComplaint: vi.fn() };
});

import { MlClientError, predictComplaint } from "@/lib/mlClient";
import { resetAllRateLimits } from "@/lib/rate-limit";
import { POST } from "@/app/api/public/keluhan/route";
import { fakePrismaState, resetFakePrisma } from "./helpers/fake-prisma";

const VALID_TEXT =
  "Bus yang saya tunggu di halte terlambat lebih dari satu jam tanpa penjelasan.";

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

function request(body: unknown, ip = "10.0.0.1"): Request {
  return new Request("http://localhost/api/public/keluhan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    nama: "Budi Fiktif",
    kontak: "081200000001",
    moda: "BUS",
    teks: VALID_TEXT,
    ...overrides,
  };
}

beforeEach(() => {
  resetFakePrisma();
  resetAllRateLimits();
  vi.mocked(predictComplaint).mockReset();
});

describe("POST /api/public/keluhan", () => {
  it("membuat tiket warga tanpa sesi dan hanya mengembalikan kode, token, pesan", async () => {
    vi.mocked(predictComplaint).mockResolvedValue(prediction);

    const response = await POST(request(validBody()));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(Object.keys(body).sort()).toEqual(["kode", "message", "token"]);
    expect(body.kode).toMatch(/^TKT-\d{8}-0001$/);
    expect(body.token).toMatch(/^[A-Za-z0-9_-]{20,}$/);
    expect(body.message).toContain("berhasil dikirim");
    // Hasil AI tidak boleh bocor ke portal publik.
    expect(body).not.toHaveProperty("ai");
    expect(body).not.toHaveProperty("kategori");
    expect(body).not.toHaveProperty("prioritas");

    const ticket = fakePrismaState.tickets[0];
    expect(ticket).toMatchObject({
      kode: body.kode,
      teks: VALID_TEXT,
      moda: "BUS",
      pelaporNama: "Budi Fiktif",
      pelaporKontak: "081200000001",
      sumber: "WARGA",
      status: "BARU",
      createdById: null,
      updatedById: null,
      trackingToken: body.token,
    });
    expect(ticket.kategoriAi).toBe("KETEPATAN_WAKTU");
    expect(fakePrismaState.predictionLogs).toHaveLength(1);
  });

  it("menyimpan tiket tetap saat layanan AI gagal", async () => {
    vi.mocked(predictComplaint).mockRejectedValue(
      new MlClientError("unavailable", "Layanan AI tidak dapat dihubungi."),
    );

    const response = await POST(request(validBody()));
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.kode).toBeDefined();
    expect(body.token).toBeDefined();
    expect(body).not.toHaveProperty("ai");
    expect(fakePrismaState.tickets).toHaveLength(1);
    expect(fakePrismaState.tickets[0]).toMatchObject({
      sumber: "WARGA",
      status: "BARU",
      kategoriAi: null,
      prioritasAi: null,
    });
    expect(fakePrismaState.predictionLogs[0]).toMatchObject({
      errorCode: "unavailable",
    });
  });

  it("membersihkan input nama dan teks sebelum disimpan", async () => {
    vi.mocked(predictComplaint).mockResolvedValue(prediction);

    const response = await POST(
      request(
        validBody({
          nama: "  <Budi>   Fiktif  ",
          kontak: "  0812\u200b0000  ",
          teks: `  ${VALID_TEXT}\u200b  `,
        }),
      ),
    );

    expect(response.status).toBe(201);
    const ticket = fakePrismaState.tickets[0];
    expect(ticket.pelaporNama).toBe("Budi Fiktif");
    expect(ticket.pelaporKontak).toBe("08120000");
    expect(ticket.teks).toBe(VALID_TEXT);
  });

  it("menolak honeypot yang terisi dengan pesan generik", async () => {
    const response = await POST(request(validBody({ website: "https://spam.example" })));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_BODY");
    expect(body.error.message).toBe("Permintaan tidak dapat diproses.");
    expect(fakePrismaState.tickets).toHaveLength(0);
    expect(predictComplaint).not.toHaveBeenCalled();
  });

  it("menolak nama terlalu pendek dan teks terlalu pendek", async () => {
    const response = await POST(request(validBody({ nama: "A", teks: "terlalu pendek" })));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    const paths = (body.error.fields as Array<{ path: string }>).map((field) => field.path);
    expect(paths).toEqual(expect.arrayContaining(["nama", "teks"]));
    expect(fakePrismaState.tickets).toHaveLength(0);
  });

  it("membatasi lima kiriman per sepuluh menit per IP", async () => {
    vi.mocked(predictComplaint).mockResolvedValue(prediction);

    for (let index = 0; index < 5; index += 1) {
      const response = await POST(request(validBody(), "10.0.0.9"));
      expect(response.status).toBe(201);
    }

    const limited = await POST(request(validBody(), "10.0.0.9"));
    const body = await limited.json();

    expect(limited.status).toBe(429);
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(fakePrismaState.tickets).toHaveLength(5);

    // IP lain tetap boleh mengirim.
    const otherIp = await POST(request(validBody(), "10.0.0.10"));
    expect(otherIp.status).toBe(201);
  });
});
