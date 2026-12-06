import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEFAULT_CONFIDENCE_THRESHOLD,
  evaluateReview,
  formatConfidence,
  getConfidenceThreshold,
} from "@/lib/rules";
import type { MlPredictResponse } from "@/types/ai";

function prediction(confidence: number, isMock = false): MlPredictResponse {
  return {
    kategori: {
      label: "FASILITAS",
      confidence,
      probabilities: { FASILITAS: confidence },
    },
    prioritas: {
      label: "MEDIUM",
      confidence: 0.4,
      probabilities: { MEDIUM: 0.4 },
    },
    model_version: "test-model",
    is_mock: isMock,
    latency_ms: 10,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getConfidenceThreshold", () => {
  it("memakai default 0,70 bila env tidak diisi", () => {
    vi.stubEnv("CONFIDENCE_THRESHOLD", "");
    expect(getConfidenceThreshold()).toBe(DEFAULT_CONFIDENCE_THRESHOLD);
  });

  it("membaca nilai valid dari env", () => {
    vi.stubEnv("CONFIDENCE_THRESHOLD", "0.82");
    expect(getConfidenceThreshold()).toBe(0.82);
  });

  it("mengabaikan nilai yang bukan angka atau di luar rentang 0–1", () => {
    for (const value of ["bukan-angka", "-0.1", "1.1", "NaN"]) {
      vi.stubEnv("CONFIDENCE_THRESHOLD", value);
      expect(getConfidenceThreshold()).toBe(DEFAULT_CONFIDENCE_THRESHOLD);
    }
  });
});

describe("evaluateReview", () => {
  it("menandai perlu review bila confidence kategori di bawah ambang", () => {
    const result = evaluateReview(prediction(0.69), 0.7);
    expect(result.needsReview).toBe(true);
    expect(result.reviewReason).toContain("di bawah ambang 0,70");
  });

  it("tidak menandai review bila confidence tepat sama dengan ambang", () => {
    const result = evaluateReview(prediction(0.7), 0.7);
    expect(result.needsReview).toBe(false);
    expect(result.reviewReason).toBeNull();
  });

  it("menghormati ambang kustom", () => {
    expect(evaluateReview(prediction(0.75), 0.8).needsReview).toBe(true);
    expect(evaluateReview(prediction(0.85), 0.8).needsReview).toBe(false);
  });

  it("selalu menandai review untuk hasil MODE DEMO walau confidence tinggi", () => {
    const result = evaluateReview(prediction(0.99, true), 0.7);
    expect(result.needsReview).toBe(true);
    expect(result.reviewReason).toContain("MODE DEMO");
  });
});

describe("formatConfidence", () => {
  it("memakai dua desimal dan koma bahasa Indonesia", () => {
    expect(formatConfidence(0.7)).toBe("0,70");
    expect(formatConfidence(0.9392)).toBe("0,94");
  });
});
