import type { MlPredictResponse } from "@/types/ai";

export const DEFAULT_CONFIDENCE_THRESHOLD = 0.7;

export function getConfidenceThreshold(): number {
  const raw = process.env.CONFIDENCE_THRESHOLD;
  if (!raw) {
    return DEFAULT_CONFIDENCE_THRESHOLD;
  }
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    return DEFAULT_CONFIDENCE_THRESHOLD;
  }
  return parsed;
}

export function formatConfidence(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

export function evaluateReview(
  prediction: MlPredictResponse,
  threshold = getConfidenceThreshold(),
): { needsReview: boolean; reviewReason: string | null } {
  if (prediction.kategori.confidence < threshold) {
    return {
      needsReview: true,
      reviewReason: `Confidence kategori ${formatConfidence(
        prediction.kategori.confidence,
      )} — di bawah ambang ${formatConfidence(threshold)}.`,
    };
  }

  if (prediction.is_mock) {
    return {
      needsReview: true,
      reviewReason: "Hasil MODE DEMO — bukan prediksi model IndoBERT.",
    };
  }

  return { needsReview: false, reviewReason: null };
}
