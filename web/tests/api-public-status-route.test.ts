import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", async () => {
  const { fakePrisma } = await import("./helpers/fake-prisma");
  return { prisma: fakePrisma };
});

import { resetAllRateLimits } from "@/lib/rate-limit";
import { GET } from "@/app/api/public/status/route";
import { fakePrismaState, resetFakePrisma } from "./helpers/fake-prisma";

const KODE = "TKT-20261207-0001";
const TOKEN = "abcdefghijklmnopqrstuvwxyz0123456789ABCD";

function seedTicket(overrides: Record<string, unknown> = {}): void {
  const now = new Date("2026-12-07T10:00:00.000Z");
  fakePrismaState.tickets.push({
    id: "ticket_warga_1",
    kode: KODE,
    teks: "Teks lengkap keluhan warga yang tidak boleh bocor.",
    moda: "BUS",
    pelaporNama: "Budi Fiktif",
    pelaporKontak: "081200000001",
    sumber: "WARGA",
    trackingToken: TOKEN,
    status: "DIPROSES",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "HIGH",
    isReviewed: true,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

function seedEvent(catatan: string, createdAt: string, tipe = "STATUS"): void {
  fakePrismaState.ticketEvents.push({
    id: `event_${fakePrismaState.ticketEvents.length + 1}`,
    ticketId: "ticket_warga_1",
    tipe,
    catatan,
    createdAt: new Date(createdAt),
  });
}

function request(kode = KODE, token = TOKEN, ip = "10.0.0.1"): Request {
  const params = new URLSearchParams({ kode, token });
  return new Request(`http://localhost/api/public/status?${params.toString()}`, {
    headers: { "x-forwarded-for": ip },
  });
}

beforeEach(() => {
  resetFakePrisma();
  resetAllRateLimits();
});

describe("GET /api/public/status", () => {
  it("menampilkan status dan catatan publik terakhir untuk token yang cocok", async () => {
    seedTicket();
    seedEvent("Keluhan sedang diperiksa.", "2026-12-07T11:00:00.000Z");
    seedEvent("Sedang ditangani admin layanan.", "2026-12-07T12:00:00.000Z");

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      kode: KODE,
      status: "DIPROSES",
      statusLabel: "Diproses",
      catatanPublik: "Sedang ditangani admin layanan.",
    });
  });

  it("memakai pesan umum bila belum ada catatan status", async () => {
    seedTicket({ status: "BARU" });

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.status).toBe("BARU");
    expect(body.catatanPublik).toContain("sudah diterima");
  });

  it("mengabaikan catatan internal bertipe CATATAN", async () => {
    seedTicket();
    seedEvent("Catatan internal rahasia.", "2026-12-07T12:00:00.000Z", "CATATAN");

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.catatanPublik).not.toContain("rahasia");
    expect(body.catatanPublik).toContain("sedang ditangani");
  });

  it("mengembalikan 404 generik untuk token yang salah tanpa membocorkan data", async () => {
    seedTicket();

    const response = await GET(request(KODE, "token-yang-salah-tapi-panjangnya-cukup"));
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.message).toContain("Tiket tidak ditemukan");
    expect(JSON.stringify(body)).not.toContain("Budi");
    expect(JSON.stringify(body)).not.toContain("Teks lengkap");
    expect(JSON.stringify(body)).not.toContain("KETEPATAN_WAKTU");
  });

  it("mengembalikan 404 generik untuk tiket admin yang tidak punya token", async () => {
    seedTicket({ sumber: "ADMIN", trackingToken: null });

    const response = await GET(request());
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("menolak format kode atau token yang tidak valid", async () => {
    seedTicket();

    const response = await GET(request("BUKAN-KODE", "pendek"));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("membatasi dua puluh percobaan per sepuluh menit per IP", async () => {
    seedTicket();

    for (let index = 0; index < 20; index += 1) {
      const response = await GET(request(KODE, TOKEN, "10.0.0.20"));
      expect(response.status).toBe(200);
    }

    const limited = await GET(request(KODE, TOKEN, "10.0.0.20"));
    const body = await limited.json();

    expect(limited.status).toBe(429);
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
  });
});
