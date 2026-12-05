import { z } from "zod";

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
