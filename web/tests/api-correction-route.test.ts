import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SessionUser } from "@/types/auth";

vi.mock("@/lib/db", async () => {
  const { fakePrisma } = await import("./helpers/fake-prisma");
  return { prisma: fakePrisma };
});

vi.mock("@/lib/auth", () => ({
  getSessionUser: vi.fn(),
}));

import { getSessionUser } from "@/lib/auth";
import { POST } from "@/app/api/tickets/[id]/correction/route";
import { fakePrismaState, resetFakePrisma } from "./helpers/fake-prisma";

const petugas: SessionUser = {
  id: "user_petugas",
  email: "petugas@demo.local",
  nama: "Petugas Demo",
  peran: "petugas",
};

function seedTicket(): void {
  const now = new Date();
  fakePrismaState.tickets.push({
    id: "t1",
    kode: "TKT-20261206-0001",
    teks: "Bagasi saya rusak setelah tiba.",
    moda: "PESAWAT",
    status: "BARU",
    kategoriAi: "KETEPATAN_WAKTU",
    prioritasAi: "MEDIUM",
    confidenceKategori: 0.48,
    confidencePrioritas: 0.44,
    kategoriFinal: "KETEPATAN_WAKTU",
    prioritasFinal: "MEDIUM",
    modelVersion: "test-model",
    isReviewed: false,
    createdAt: now,
    updatedAt: now,
  });
}

function request(body: unknown): Request {
  return new Request("http://localhost/api/tickets/t1/correction", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function context(): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id: "t1" }) };
}

beforeEach(() => {
  resetFakePrisma();
  vi.mocked(getSessionUser).mockResolvedValue(petugas);
  seedTicket();
});

describe("POST /api/tickets/[id]/correction", () => {
  it("menyimpan nilai final, menandai reviewed, dan mencatat koreksi", async () => {
    const response = await POST(
      request({
        kategoriFinal: "KEAMANAN",
        prioritasFinal: "HIGH",
        alasan: "Kerusakan bagasi termasuk masalah keamanan.",
      }),
      context(),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ id: "t1", isReviewed: true });

    const ticket = fakePrismaState.tickets[0];
    expect(ticket).toMatchObject({
      kategoriFinal: "KEAMANAN",
      prioritasFinal: "HIGH",
      isReviewed: true,
    });
    expect(fakePrismaState.corrections).toHaveLength(2);
    expect(fakePrismaState.corrections.map((item) => item.field).sort()).toEqual([
      "kategori",
      "prioritas",
    ]);
    expect(
      fakePrismaState.ticketEvents.filter((event) => event.tipe === "KOREKSI"),
    ).toHaveLength(2);
    expect(
      fakePrismaState.ticketEvents.some((event) => event.tipe === "REVIEW"),
    ).toBe(true);
  });

  it("tidak mencatat Correction bila nilai final sama dengan hasil AI", async () => {
    const response = await POST(
      request({ kategoriFinal: "KETEPATAN_WAKTU", prioritasFinal: "MEDIUM" }),
      context(),
    );

    expect(response.status).toBe(200);
    expect(fakePrismaState.corrections).toHaveLength(0);
    expect(fakePrismaState.ticketEvents).toEqual(
      expect.arrayContaining([expect.objectContaining({ tipe: "REVIEW" })]),
    );
  });

  it("menolak nilai kategori yang tidak dikenal", async () => {
    const response = await POST(
      request({ kategoriFinal: "BUKAN_KATEGORI", prioritasFinal: "HIGH" }),
      context(),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("mengembalikan 404 bila tiket tidak ditemukan", async () => {
    fakePrismaState.tickets.length = 0;

    const response = await POST(
      request({ kategoriFinal: "KEAMANAN", prioritasFinal: "HIGH" }),
      context(),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });
});
