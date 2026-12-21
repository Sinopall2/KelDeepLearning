import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { MlClientError, predictComplaint } from "@/lib/mlClient";
import { evaluateReview } from "@/lib/rules";
import { getActiveConfidenceThreshold } from "@/lib/settings";
import { generateTrackingToken } from "@/lib/token";
import type { MlPredictResponse } from "@/types/ai";
import {
  formatDateKeyWib,
  isKategori,
  isModa,
  isPrioritas,
  isSortKey,
  isStatus,
  isSumber,
  type Kategori,
  type Prioritas,
  type Status,
  type Sumber,
  type TicketListFilters,
  type TicketListItem,
} from "@/types/ticket";

const PER_PAGE_OPTIONS = [10, 20, 50] as const;
const DEFAULT_PER_PAGE = 10;

export type ServiceResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      code: "NOT_FOUND" | "CONFLICT" | "VALIDATION" | "AI_UNAVAILABLE";
      message: string;
    };

function readParam(
  value: string | string[] | undefined,
  maxLength = 200,
): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").trim().slice(0, maxLength);
}

function isDateInput(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Batas hari menggunakan zona waktu Asia/Jakarta (UTC+7). */
function startOfDayWib(value: string): Date | null {
  if (!isDateInput(value)) {
    return null;
  }
  const date = new Date(`${value}T00:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function endOfDayWib(value: string): Date | null {
  if (!isDateInput(value)) {
    return null;
  }
  const date = new Date(`${value}T23:59:59.999+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseTicketFilters(
  searchParams: Record<string, string | string[] | undefined>,
): TicketListFilters {
  const q = readParam(searchParams.q, 100);
  const status = readParam(searchParams.status, 20);
  const kategori = readParam(searchParams.kategori, 40);
  const prioritas = readParam(searchParams.prioritas, 20);
  const moda = readParam(searchParams.moda, 20);
  const sumber = readParam(searchParams.sumber, 20);
  const dari = readParam(searchParams.dari, 10);
  const sampai = readParam(searchParams.sampai, 10);
  const review = readParam(searchParams.review, 20);
  const sortRaw = readParam(searchParams.sort, 20);
  const pageRaw = Number.parseInt(readParam(searchParams.page, 10), 10);
  const perPageRaw = Number.parseInt(readParam(searchParams.perPage, 10), 10);

  return {
    q,
    status: isStatus(status) ? status : "",
    kategori: isKategori(kategori) ? kategori : "",
    prioritas: isPrioritas(prioritas) ? prioritas : "",
    moda: isModa(moda) ? moda : "",
    sumber: isSumber(sumber) ? sumber : "",
    dari: isDateInput(dari) ? dari : "",
    sampai: isDateInput(sampai) ? sampai : "",
    review: review === "needed" ? "needed" : "",
    sort: isSortKey(sortRaw) ? sortRaw : "terbaru",
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
    perPage: (PER_PAGE_OPTIONS as readonly number[]).includes(perPageRaw)
      ? perPageRaw
      : DEFAULT_PER_PAGE,
  };
}

export function buildTicketWhere(filters: TicketListFilters): Prisma.TicketWhereInput {
  const conditions: Prisma.TicketWhereInput[] = [];

  if (filters.q) {
    conditions.push({
      OR: [
        // Postgres membedakan huruf besar-kecil; "insensitive" menyamakan perilaku SQLite.
        { kode: { contains: filters.q, mode: "insensitive" } },
        { teks: { contains: filters.q, mode: "insensitive" } },
        { pelaporNama: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  }
  if (filters.status) {
    conditions.push({ status: filters.status });
  }
  if (filters.kategori) {
    conditions.push({ kategoriFinal: filters.kategori });
  }
  if (filters.prioritas) {
    conditions.push({ prioritasFinal: filters.prioritas });
  }
  if (filters.moda) {
    conditions.push({ moda: filters.moda });
  }
  if (filters.sumber) {
    conditions.push({ sumber: filters.sumber });
  }

  const createdAt: Prisma.DateTimeFilter = {};
  const from = startOfDayWib(filters.dari);
  const to = endOfDayWib(filters.sampai);
  if (from) {
    createdAt.gte = from;
  }
  if (to) {
    createdAt.lte = to;
  }
  if (from || to) {
    conditions.push({ createdAt });
  }

  if (filters.review === "needed") {
    conditions.push({ status: "BARU" }, { isReviewed: false });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

function buildOrderBy(sort: TicketListFilters["sort"]): Prisma.TicketOrderByWithRelationInput[] {
  switch (sort) {
    case "terlama":
      return [{ createdAt: "asc" }, { id: "asc" }];
    case "diperbarui":
      return [{ updatedAt: "desc" }, { id: "desc" }];
    default:
      return [{ createdAt: "desc" }, { id: "desc" }];
  }
}

export interface TicketListResult {
  items: TicketListItem[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export async function listTickets(filters: TicketListFilters): Promise<TicketListResult> {
  const where = buildTicketWhere(filters);
  const total = await prisma.ticket.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / filters.perPage));
  const page = Math.min(filters.page, totalPages);

  const rows = await prisma.ticket.findMany({
    where,
    orderBy: buildOrderBy(filters.sort),
    skip: (page - 1) * filters.perPage,
    take: filters.perPage,
    select: {
      id: true,
      kode: true,
      teks: true,
      moda: true,
      sumber: true,
      pelaporNama: true,
      status: true,
      kategoriAi: true,
      kategoriFinal: true,
      prioritasAi: true,
      prioritasFinal: true,
      confidenceKategori: true,
      confidencePrioritas: true,
      isReviewed: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    items: rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
    total,
    page,
    perPage: filters.perPage,
    totalPages,
  };
}

const ticketDetailInclude = {
  createdBy: { select: { id: true, nama: true } },
  updatedBy: { select: { id: true, nama: true } },
  events: {
    orderBy: { createdAt: "asc" as const },
    include: { actor: { select: { id: true, nama: true, peran: true } } },
  },
  corrections: {
    orderBy: { createdAt: "desc" as const },
    include: { actor: { select: { id: true, nama: true } } },
  },
  predictionLogs: {
    orderBy: { createdAt: "desc" as const },
    take: 1,
  },
} satisfies Prisma.TicketInclude;

export type TicketDetail = Prisma.TicketGetPayload<{ include: typeof ticketDetailInclude }>;

export async function getTicketDetail(idOrKode: string): Promise<TicketDetail | null> {
  return prisma.ticket.findFirst({
    where: { OR: [{ id: idOrKode }, { kode: idOrKode }] },
    include: ticketDetailInclude,
  });
}

export async function isRiskPatternHintEnabled(): Promise<boolean> {
  const setting = await prisma.setting.findUnique({ where: { key: "riskPatternHint" } });
  return setting ? setting.value !== "false" : true;
}

export function parseJsonObject(value: string | null | undefined): Record<string, number> | null {
  if (!value) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const entries = Object.entries(parsed as Record<string, unknown>).filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === "number" && Number.isFinite(entry[1]),
    );
    return entries.length > 0 ? Object.fromEntries(entries) : null;
  } catch {
    return null;
  }
}

async function nextTicketCode(now = new Date()): Promise<string> {
  const prefix = `TKT-${formatDateKeyWib(now)}-`;
  const last = await prisma.ticket.findFirst({
    where: { kode: { startsWith: prefix } },
    orderBy: { kode: "desc" },
    select: { kode: true },
  });
  const lastSequence = last ? Number.parseInt(last.kode.slice(prefix.length), 10) : 0;
  const sequence = Number.isFinite(lastSequence) ? lastSequence + 1 : 1;
  return `${prefix}${String(sequence).padStart(4, "0")}`;
}

export interface CreateTicketInput {
  teks: string;
  moda?: string;
  pelaporNama?: string;
  pelaporKontak?: string;
  sumber?: Sumber;
  /** null untuk tiket warga yang dibuat tanpa sesi. */
  actorId: string | null;
}

export interface CreatedTicket {
  id: string;
  kode: string;
  trackingToken: string | null;
}

export async function createTicket(input: CreateTicketInput): Promise<CreatedTicket> {
  const sumber: Sumber = input.sumber ?? "ADMIN";
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const kode = await nextTicketCode();
    // Hanya tiket warga yang bisa dicek lewat portal publik.
    const trackingToken = sumber === "WARGA" ? generateTrackingToken() : null;
    try {
      const ticket = await prisma.ticket.create({
        data: {
          kode,
          teks: input.teks,
          moda: input.moda ?? null,
          pelaporNama: input.pelaporNama ?? null,
          pelaporKontak: input.pelaporKontak ?? null,
          sumber,
          trackingToken,
          status: "BARU",
          isReviewed: false,
          createdById: input.actorId,
          updatedById: input.actorId,
          events: {
            create: {
              actorId: input.actorId,
              tipe: "DIBUAT",
              catatan:
                sumber === "WARGA"
                  ? "Tiket dibuat oleh warga melalui halaman publik."
                  : "Tiket dibuat melalui formulir admin.",
              metadata: JSON.stringify({ sumber: sumber.toLowerCase() }),
            },
          },
        },
        select: { id: true, kode: true, trackingToken: true },
      });
      return ticket;
    } catch (error) {
      lastError = error;
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        continue;
      }
      throw error;
    }
  }

  console.error("Gagal membuat kode tiket unik:", lastError);
  throw new Error("Kode tiket tidak dapat dibuat. Silakan coba lagi.");
}

export interface TicketAiSnapshot {
  kategoriAi: string;
  prioritasAi: string;
  confidenceKategori: number;
  confidencePrioritas: number;
  modelVersion: string;
  isMock: boolean;
  latencyMs: number;
  needsReview: boolean;
  reviewReason: string | null;
}

/**
 * Jalankan prediksi AI untuk tiket baru lalu simpan hasilnya sebagai nilai asli AI
 * (kategori/prioritas, confidence, versi model) dan riwayat prediksi di PredictionLog.
 * Nilai final tidak diubah di sini; tetap ditentukan petugas lewat koreksi.
 */
export async function saveTicketPrediction(input: {
  ticketId: string;
  teks: string;
  transportMode?: string;
}): Promise<TicketAiSnapshot> {
  let prediction: MlPredictResponse;
  try {
    prediction = await predictComplaint({
      text: input.teks,
      transport_mode: input.transportMode,
    });
  } catch (error) {
    // Kegagalan AI tetap dicatat agar terlihat di laporan kualitas layanan.
    // Tiket tidak diubah: kategori/prioritas tetap kosong dan masuk antrean manual.
    const errorCode = error instanceof MlClientError ? error.code : "PREDICTION_FAILED";
    const errorMessage =
      error instanceof Error ? error.message : "Prediksi AI gagal tanpa pesan.";
    try {
      await prisma.predictionLog.create({
        data: {
          ticketId: input.ticketId,
          inputTeks: input.teks,
          isMock: false,
          errorCode,
          errorMessage,
        },
      });
    } catch (logError) {
      console.error("Gagal menyimpan PredictionLog kegagalan AI:", logError);
    }
    throw error;
  }

  const threshold = await getActiveConfidenceThreshold();
  const review = evaluateReview(prediction, threshold);

  await prisma.ticket.update({
    where: { id: input.ticketId },
    data: {
      kategoriAi: prediction.kategori.label,
      prioritasAi: prediction.prioritas.label,
      confidenceKategori: prediction.kategori.confidence,
      confidencePrioritas: prediction.prioritas.confidence,
      modelVersion: prediction.model_version,
      isReviewed: false,
    },
  });

  await prisma.predictionLog.create({
    data: {
      ticketId: input.ticketId,
      inputTeks: input.teks,
      outputJson: JSON.stringify(prediction),
      kategoriLabel: prediction.kategori.label,
      kategoriConfidence: prediction.kategori.confidence,
      prioritasLabel: prediction.prioritas.label,
      prioritasConfidence: prediction.prioritas.confidence,
      probabilitasKategori: JSON.stringify(prediction.kategori.probabilities),
      probabilitasPrioritas: JSON.stringify(prediction.prioritas.probabilities),
      modelVersion: prediction.model_version,
      latencyMs: prediction.latency_ms,
      isMock: prediction.is_mock,
      errorCode: null,
      errorMessage: null,
    },
  });

  return {
    kategoriAi: prediction.kategori.label,
    prioritasAi: prediction.prioritas.label,
    confidenceKategori: prediction.kategori.confidence,
    confidencePrioritas: prediction.prioritas.confidence,
    modelVersion: prediction.model_version,
    isMock: prediction.is_mock,
    latencyMs: prediction.latency_ms,
    needsReview: review.needsReview,
    reviewReason: review.reviewReason,
  };
}

/**
 * Jalankan ulang prediksi AI untuk tiket yang belum final dan belum direview.
 * Berguna untuk tiket yang dibuat saat layanan AI tidak tersedia.
 */
export async function reanalyzeTicket(
  ticketId: string,
  actorId: string,
): Promise<ServiceResult<TicketAiSnapshot>> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, teks: true, moda: true, status: true, isReviewed: true },
  });
  if (!ticket) {
    return { ok: false, code: "NOT_FOUND", message: "Tiket tidak ditemukan." };
  }
  if (ticket.status === "SELESAI" || ticket.status === "DITOLAK") {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Tiket yang sudah final tidak dapat dianalisis ulang.",
    };
  }
  if (ticket.isReviewed) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Tiket yang sudah direview tidak dapat dianalisis ulang.",
    };
  }

  let snapshot: TicketAiSnapshot;
  try {
    snapshot = await saveTicketPrediction({
      ticketId,
      teks: ticket.teks,
      transportMode: ticket.moda ?? undefined,
    });
  } catch (error) {
    if (error instanceof MlClientError) {
      return { ok: false, code: "AI_UNAVAILABLE", message: error.message };
    }
    throw error;
  }

  await prisma.ticketEvent.create({
    data: {
      ticketId,
      actorId,
      tipe: "ANALISIS_ULANG",
      catatan: snapshot.needsReview
        ? `Analisis ulang selesai. ${snapshot.reviewReason ?? "Perlu review petugas."}`
        : "Analisis ulang selesai dan hasil AI diperbarui.",
      metadata: JSON.stringify({
        kategori: snapshot.kategoriAi,
        prioritas: snapshot.prioritasAi,
        confidenceKategori: snapshot.confidenceKategori,
        isMock: snapshot.isMock,
      }),
    },
  });

  return { ok: true, data: snapshot };
}

export interface CorrectionInput {
  kategoriFinal: Kategori;
  prioritasFinal: Prioritas;
  alasan?: string;
  actorId: string;
}

export async function applyCorrection(
  ticketId: string,
  input: CorrectionInput,
): Promise<ServiceResult<{ id: string; isReviewed: true }>> {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    return { ok: false, code: "NOT_FOUND", message: "Tiket tidak ditemukan." };
  }
  if (!isStatus(ticket.status)) {
    return { ok: false, code: "CONFLICT", message: "Status tiket tidak valid." };
  }
  if (ticket.status === "SELESAI" || ticket.status === "DITOLAK") {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Tiket yang sudah selesai/ditolak tidak dapat dikoreksi.",
    };
  }

  const changes: Array<{
    field: "kategori" | "prioritas";
    nilaiLama: string | null;
    nilaiBaru: string;
    nilaiAi: string | null;
    /** Hanya koreksi atas prediksi AI yang dicatat di tabel Correction. */
    isAiCorrection: boolean;
  }> = [];

  if (ticket.kategoriFinal !== input.kategoriFinal) {
    changes.push({
      field: "kategori",
      nilaiLama: ticket.kategoriFinal,
      nilaiBaru: input.kategoriFinal,
      nilaiAi: ticket.kategoriAi,
      isAiCorrection:
        ticket.kategoriAi !== null && ticket.kategoriAi !== input.kategoriFinal,
    });
  }
  if (ticket.prioritasFinal !== input.prioritasFinal) {
    changes.push({
      field: "prioritas",
      nilaiLama: ticket.prioritasFinal,
      nilaiBaru: input.prioritasFinal,
      nilaiAi: ticket.prioritasAi,
      isAiCorrection:
        ticket.prioritasAi !== null && ticket.prioritasAi !== input.prioritasFinal,
    });
  }

  const hasAiCorrection = changes.some((change) => change.isAiCorrection);

  await prisma.$transaction(async (tx) => {
    await tx.ticket.update({
      where: { id: ticket.id },
      data: {
        kategoriFinal: input.kategoriFinal,
        prioritasFinal: input.prioritasFinal,
        isReviewed: true,
        updatedById: input.actorId,
      },
    });

    if (changes.length === 0) {
      await tx.ticketEvent.create({
        data: {
          ticketId: ticket.id,
          actorId: input.actorId,
          tipe: "REVIEW",
          catatan: input.alasan ?? "Petugas menyetujui hasil AI.",
          metadata: JSON.stringify({ hasil: "disetujui" }),
        },
      });
      return;
    }

    await tx.ticketEvent.create({
      data: {
        ticketId: ticket.id,
        actorId: input.actorId,
        tipe: "REVIEW",
        catatan: hasAiCorrection
          ? "Petugas menetapkan nilai final dan mengoreksi hasil AI."
          : "Petugas menetapkan nilai final sesuai hasil AI.",
        metadata: JSON.stringify({ hasil: hasAiCorrection ? "direview" : "disetujui" }),
      },
    });

    for (const change of changes) {
      // Koreksi hanya dicatat bila nilai final berbeda dari prediksi AI.
      // Persetujuan atas hasil AI bukan data pelatihan ulang.
      if (change.isAiCorrection) {
        await tx.correction.create({
          data: {
            ticketId: ticket.id,
            actorId: input.actorId,
            field: change.field,
            nilaiAi: change.nilaiAi,
            nilaiFinal: change.nilaiBaru,
            alasan: input.alasan ?? null,
          },
        });
      }
      await tx.ticketEvent.create({
        data: {
          ticketId: ticket.id,
          actorId: input.actorId,
          tipe: "KOREKSI",
          nilaiLama: change.nilaiLama,
          nilaiBaru: change.nilaiBaru,
          catatan: input.alasan ?? null,
          metadata: JSON.stringify({ field: change.field }),
        },
      });
    }
  });

  return { ok: true, data: { id: ticket.id, isReviewed: true } };
}

export interface StatusInput {
  status: "DIPROSES" | "SELESAI" | "DITOLAK";
  catatan?: string;
  expectedUpdatedAt?: string;
  actorId: string;
}

const ALLOWED_TRANSITIONS: Record<Status, Array<StatusInput["status"]>> = {
  BARU: ["DIPROSES", "DITOLAK"],
  DIPROSES: ["SELESAI", "DITOLAK"],
  SELESAI: [],
  DITOLAK: [],
};

export async function changeTicketStatus(
  ticketId: string,
  input: StatusInput,
): Promise<ServiceResult<{ id: string; status: Status; updatedAt: string }>> {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    return { ok: false, code: "NOT_FOUND", message: "Tiket tidak ditemukan." };
  }
  if (!isStatus(ticket.status)) {
    return { ok: false, code: "CONFLICT", message: "Status tiket tidak valid." };
  }

  if (input.expectedUpdatedAt && ticket.updatedAt.toISOString() !== new Date(input.expectedUpdatedAt).toISOString()) {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Tiket telah diperbarui petugas lain. Muat ulang halaman.",
    };
  }

  if (!ALLOWED_TRANSITIONS[ticket.status].includes(input.status)) {
    return {
      ok: false,
      code: "CONFLICT",
      message: `Perubahan status dari ${ticket.status} ke ${input.status} tidak diizinkan.`,
    };
  }

  const catatan = input.catatan?.trim() ?? "";

  if (input.status === "DIPROSES") {
    if (!ticket.kategoriFinal || !ticket.prioritasFinal) {
      return {
        ok: false,
        code: "CONFLICT",
        message: "Isi kategori dan prioritas final sebelum memulai penanganan.",
      };
    }
    if (!ticket.isReviewed) {
      return {
        ok: false,
        code: "CONFLICT",
        message: "Setujui atau koreksi hasil AI terlebih dahulu sebelum memulai penanganan.",
      };
    }
  }

  if ((input.status === "SELESAI" || input.status === "DITOLAK") && catatan.length < 10) {
    return {
      ok: false,
      code: "VALIDATION",
      message:
        input.status === "SELESAI"
          ? "Catatan penanganan minimal 10 karakter."
          : "Alasan penolakan minimal 10 karakter.",
    };
  }

  const now = new Date();
  const data: Prisma.TicketUpdateInput = {
    status: input.status,
    updatedBy: { connect: { id: input.actorId } },
  };
  if (input.status === "DIPROSES") {
    data.startedAt = ticket.startedAt ?? now;
  }
  if (input.status === "SELESAI") {
    data.resolvedAt = now;
  }
  if (input.status === "DITOLAK") {
    data.rejectedAt = now;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.ticket.update({ where: { id: ticket.id }, data });
    await tx.ticketEvent.create({
      data: {
        ticketId: ticket.id,
        actorId: input.actorId,
        tipe: "STATUS",
        nilaiLama: ticket.status,
        nilaiBaru: input.status,
        catatan: catatan || null,
        metadata: JSON.stringify({ aksi: "ubah-status" }),
      },
    });
    return result;
  });

  return {
    ok: true,
    data: { id: updated.id, status: input.status, updatedAt: updated.updatedAt.toISOString() },
  };
}

export async function addTicketNote(
  ticketId: string,
  catatan: string,
  actorId: string,
): Promise<ServiceResult<{ id: string }>> {
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, status: true },
  });
  if (!ticket) {
    return { ok: false, code: "NOT_FOUND", message: "Tiket tidak ditemukan." };
  }
  if (ticket.status === "SELESAI" || ticket.status === "DITOLAK") {
    return {
      ok: false,
      code: "CONFLICT",
      message: "Tiket final tidak dapat ditambahkan catatan baru.",
    };
  }

  const event = await prisma.ticketEvent.create({
    data: {
      ticketId: ticket.id,
      actorId,
      tipe: "CATATAN",
      catatan,
      metadata: JSON.stringify({ aksi: "catatan" }),
    },
    select: { id: true },
  });
  await prisma.ticket.update({
    where: { id: ticket.id },
    data: { updatedById: actorId },
  });

  return { ok: true, data: event };
}
