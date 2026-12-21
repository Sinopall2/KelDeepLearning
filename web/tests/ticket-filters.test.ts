import { describe, expect, it } from "vitest";

import { buildTicketWhere, parseTicketFilters } from "@/lib/tickets";

describe("parseTicketFilters", () => {
  it("memakai nilai default untuk parameter kosong", () => {
    const filters = parseTicketFilters({});
    expect(filters).toEqual({
      q: "",
      status: "",
      kategori: "",
      prioritas: "",
      moda: "",
      sumber: "",
      dari: "",
      sampai: "",
      review: "",
      sort: "terbaru",
      page: 1,
      perPage: 10,
    });
  });

  it("menerima filter valid", () => {
    const filters = parseTicketFilters({
      q: "  bagasi  ",
      status: "BARU",
      kategori: "KEAMANAN",
      prioritas: "HIGH",
      moda: "PESAWAT",
      sumber: "WARGA",
      dari: "2026-12-01",
      sampai: "2026-12-06",
      review: "needed",
      sort: "terlama",
      page: "3",
      perPage: "20",
    });

    expect(filters).toMatchObject({
      q: "bagasi",
      status: "BARU",
      kategori: "KEAMANAN",
      prioritas: "HIGH",
      moda: "PESAWAT",
      sumber: "WARGA",
      dari: "2026-12-01",
      sampai: "2026-12-06",
      review: "needed",
      sort: "terlama",
      page: 3,
      perPage: 20,
    });
  });

  it("mengabaikan nilai enum, tanggal, dan pagination yang tidak valid", () => {
    const filters = parseTicketFilters({
      status: "SELESAI_BANGET",
      kategori: "LAINNYA",
      prioritas: "URGENT",
      moda: "SEPEDA",
      sumber: "BOT",
      dari: "01-12-2026",
      sampai: "2026/12/06",
      review: "selesai",
      sort: "acak",
      page: "-2",
      perPage: "999",
    });

    expect(filters.status).toBe("");
    expect(filters.kategori).toBe("");
    expect(filters.prioritas).toBe("");
    expect(filters.moda).toBe("");
    expect(filters.sumber).toBe("");
    expect(filters.dari).toBe("");
    expect(filters.sampai).toBe("");
    expect(filters.review).toBe("");
    expect(filters.sort).toBe("terbaru");
    expect(filters.page).toBe(1);
    expect(filters.perPage).toBe(10);
  });

  it("memilih nilai pertama bila parameter berbentuk array", () => {
    const filters = parseTicketFilters({ status: ["BARU", "SELESAI"] });
    expect(filters.status).toBe("BARU");
  });
});

describe("buildTicketWhere", () => {
  it("menghasilkan objek kosong bila tidak ada filter", () => {
    expect(buildTicketWhere(parseTicketFilters({}))).toEqual({});
  });

  it("menggabungkan pencarian, status, kategori, prioritas, dan moda", () => {
    const where = buildTicketWhere(
      parseTicketFilters({
        q: "toilet",
        status: "BARU",
        kategori: "KENYAMANAN",
        prioritas: "MEDIUM",
        moda: "BUS",
      }),
    );

    expect(where).toEqual({
      AND: [
        {
          OR: [
            { kode: { contains: "toilet", mode: "insensitive" } },
            { teks: { contains: "toilet", mode: "insensitive" } },
            { pelaporNama: { contains: "toilet", mode: "insensitive" } },
          ],
        },
        { status: "BARU" },
        { kategoriFinal: "KENYAMANAN" },
        { prioritasFinal: "MEDIUM" },
        { moda: "BUS" },
      ],
    });
  });

  it("memfilter tiket berdasarkan sumber", () => {
    const where = buildTicketWhere(parseTicketFilters({ sumber: "WARGA" }));
    expect(where).toEqual({ AND: [{ sumber: "WARGA" }] });
  });

  it("memakai batas hari WIB untuk filter tanggal", () => {
    const where = buildTicketWhere(
      parseTicketFilters({ dari: "2026-12-01", sampai: "2026-12-06" }),
    );

    const createdAt = (
      where as { AND: Array<{ createdAt: { gte: Date; lte: Date } }> }
    ).AND[0].createdAt;
    expect(createdAt.gte.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(createdAt.lte.toISOString()).toBe("2026-12-06T16:59:59.999Z");
  });

  it("menambahkan syarat antrean review manual", () => {
    const where = buildTicketWhere(parseTicketFilters({ review: "needed" }));
    expect(where).toEqual({ AND: [{ status: "BARU" }, { isReviewed: false }] });
  });
});
