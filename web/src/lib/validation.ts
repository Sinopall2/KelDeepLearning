import { z } from "zod";

import { sanitizeSingleLine, sanitizeText } from "@/lib/sanitize";
import { KATEGORI_LABELS, PRIORITAS_LABELS } from "@/types/ai";
import { MODA_LABELS, STATUS_LABELS, SUMBER_LABELS } from "@/types/ticket";

const optionalTrimmedString = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value ? value : undefined));

export const loginRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .max(200, "Email terlalu panjang.")
    .email("Format email tidak valid."),
  password: z.string().min(1, "Password wajib diisi.").max(200, "Password terlalu panjang."),
});

export const createTicketSchema = z.object({
  teks: z
    .string()
    .trim()
    .min(10, "Teks keluhan minimal 10 karakter.")
    .max(2000, "Teks keluhan maksimal 2000 karakter."),
  moda: z
    .enum(MODA_LABELS)
    .optional()
    .nullable()
    .transform((value) => value || undefined),
  pelaporNama: optionalTrimmedString(80, "Nama pelapor maksimal 80 karakter."),
});

export const correctionSchema = z.object({
  kategoriFinal: z.enum(KATEGORI_LABELS, { message: "Kategori final tidak valid." }),
  prioritasFinal: z.enum(PRIORITAS_LABELS, { message: "Prioritas final tidak valid." }),
  alasan: optionalTrimmedString(500, "Alasan maksimal 500 karakter."),
});

export const statusUpdateSchema = z.object({
  status: z.enum(["DIPROSES", "SELESAI", "DITOLAK"], {
    message: "Status tujuan tidak valid.",
  }),
  catatan: optionalTrimmedString(1000, "Catatan maksimal 1000 karakter."),
  expectedUpdatedAt: z
    .string()
    .datetime({ message: "Nilai pembaruan tiket tidak valid." })
    .optional(),
});

export const noteSchema = z.object({
  catatan: z
    .string()
    .trim()
    .min(3, "Catatan minimal 3 karakter.")
    .max(1000, "Catatan maksimal 1000 karakter."),
});

export const ticketStatusSchema = z.enum(STATUS_LABELS);

export const ticketSumberSchema = z.enum(SUMBER_LABELS);

export const publicTicketSchema = z.object({
  nama: z
    .string()
    .max(200, "Nama terlalu panjang.")
    .transform(sanitizeSingleLine)
    .pipe(
      z
        .string()
        .min(2, "Nama wajib diisi, minimal 2 karakter.")
        .max(80, "Nama maksimal 80 karakter."),
    ),
  kontak: z
    .string()
    .max(200, "Kontak terlalu panjang.")
    .optional()
    .transform((value) => (value ? sanitizeSingleLine(value) : undefined))
    .pipe(z.string().max(120, "Kontak maksimal 120 karakter.").optional()),
  moda: z
    .enum(MODA_LABELS)
    .optional()
    .nullable()
    .transform((value) => value || undefined),
  teks: z
    .string()
    .max(3000, "Teks keluhan terlalu panjang.")
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(20, "Teks keluhan minimal 20 karakter.")
        .max(1000, "Teks keluhan maksimal 1000 karakter."),
    ),
  /** Honeypot anti-bot: harus kosong. */
  website: z.string().max(200).optional().default(""),
});

export const publicStatusQuerySchema = z.object({
  kode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^TKT-\d{8}-\d{4}$/, "Format kode tiket tidak valid."),
  token: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{20,128}$/, "Format token tidak valid."),
});

export const analyzeRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, "Teks keluhan minimal 10 karakter.")
    .max(2000, "Teks keluhan maksimal 2000 karakter."),
  transport_mode: z
    .string()
    .trim()
    .max(50, "Moda transportasi maksimal 50 karakter.")
    .optional()
    .nullable()
    .transform((value) => value || undefined),
});

export const taskPredictionSchema = z.object({
  label: z.string().min(1),
  confidence: z.number().min(0).max(1),
  probabilities: z.record(z.string(), z.number().min(0).max(1)),
});

export const mlPredictResponseSchema = z.object({
  kategori: taskPredictionSchema,
  prioritas: taskPredictionSchema,
  model_version: z.string().min(1),
  is_mock: z.boolean(),
  latency_ms: z.number().min(0),
});
