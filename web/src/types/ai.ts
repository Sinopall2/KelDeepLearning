export const KATEGORI_LABELS = [
  "FASILITAS",
  "INFORMASI_LAYANAN",
  "KEAMANAN",
  "KENYAMANAN",
  "KETEPATAN_WAKTU",
  "PELAYANAN_PETUGAS",
] as const;

export const PRIORITAS_LABELS = ["HIGH", "LOW", "MEDIUM"] as const;

export type KategoriLabel = (typeof KATEGORI_LABELS)[number];
export type PrioritasLabel = (typeof PRIORITAS_LABELS)[number];

export interface AnalyzeRequest {
  text: string;
  transport_mode?: string;
}

export interface TaskPrediction {
  label: string;
  confidence: number;
  probabilities: Record<string, number>;
}

export interface MlPredictResponse {
  kategori: TaskPrediction;
  prioritas: TaskPrediction;
  model_version: string;
  is_mock: boolean;
  latency_ms: number;
}

export interface AnalyzeResponse extends MlPredictResponse {
  threshold: number;
  needsReview: boolean;
  reviewReason: string | null;
}
