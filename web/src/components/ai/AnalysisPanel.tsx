"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { AIResultPanel } from "@/components/ai/AIResultPanel";
import { ReviewAlert } from "@/components/ai/ReviewAlert";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  buttonClass,
  cardClass,
  errorTextClass,
  helpTextClass,
  labelClass,
  selectClass,
  textareaClass,
} from "@/lib/ui";
import type { AnalyzeResponse } from "@/types/ai";
import { MODA_LABELS, MODA_TAMPILAN } from "@/types/ticket";

interface ExampleComplaint {
  label: string;
  teks: string;
  moda?: string;
}

const EXAMPLES: ExampleComplaint[] = [
  {
    label: "Bagasi rusak",
    teks: "Bagasi saya rusak setelah tiba di terminal.",
    moda: "PESAWAT",
  },
  {
    label: "Boarding lambat",
    teks: "Proses boarding lambat sehingga penerbangan terlambat.",
    moda: "PESAWAT",
  },
  {
    label: "Wifi stasiun",
    teks: "Wifi di stasiun tidak dapat terhubung sejak pagi.",
    moda: "KERETA",
  },
  {
    label: "Kebersihan toilet",
    teks: "Toilet di terminal sangat kotor dan berbau menyengat.",
    moda: "BUS",
  },
];

export function AnalysisPanel() {
  const router = useRouter();
  const [teks, setTeks] = useState("");
  const [transportMode, setTransportMode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  async function runAnalysis(targetTeks: string, targetModa: string): Promise<void> {
    const trimmed = targetTeks.trim();
    if (trimmed.length < 10) {
      setError("Teks keluhan minimal 10 karakter.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          text: trimmed,
          ...(targetModa ? { transport_mode: targetModa } : {}),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | (AnalyzeResponse & { error?: { message?: string } })
        | null;

      if (response.status === 401) {
        router.replace("/login?next=/analisis");
        return;
      }

      if (!response.ok) {
        setError(payload?.error?.message ?? "Analisis gagal diproses. Silakan coba lagi.");
        return;
      }

      setResult(payload);
    } catch {
      setError("Tidak dapat menghubungi layanan analisis. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAnalyze(): Promise<void> {
    await runAnalysis(teks, transportMode);
  }

  async function handleExample(example: ExampleComplaint): Promise<void> {
    setTeks(example.teks);
    setTransportMode(example.moda ?? "");
    await runAnalysis(example.teks, example.moda ?? "");
  }

  function handleCreateTicket(): void {
    const params = new URLSearchParams();
    params.set("teks", teks.trim());
    if (transportMode) {
      params.set("moda", transportMode);
    }
    router.push(`/tickets/new?${params.toString()}`);
  }

  const shouldReview =
    result !== null && (result.needsReview || (result.kategori?.confidence ?? 0) < 0.7);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <section className={`${cardClass} p-4 shadow-xs sm:p-5`} aria-labelledby="analisis-input-title">
        <h2 id="analisis-input-title" className="text-h2 font-semibold text-ink">
          Uji teks keluhan
        </h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          Hasil klasifikasi AI bersifat saran, bukan keputusan final.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleAnalyze();
          }}
          className="mt-5 space-y-4"
        >
          <div>
            <label htmlFor="analisis-teks" className={labelClass}>
              Teks keluhan <span className="text-feedback-danger">*</span>
            </label>
            <textarea
              id="analisis-teks"
              value={teks}
              onChange={(event) => setTeks(event.target.value)}
              className={textareaClass}
              placeholder="Contoh: Bagasi saya rusak setelah tiba di terminal."
              maxLength={2000}
              aria-describedby="analisis-teks-help analisis-teks-count"
            />
            <div className="flex items-start justify-between gap-3">
              <p id="analisis-teks-help" className={helpTextClass}>
                Minimal 10 karakter. Hasil AI dapat salah; prioritas hanya saran.
              </p>
              <p
                id="analisis-teks-count"
                className={`mt-1.5 shrink-0 font-mono text-caption tabular-nums ${
                  teks.length > 2000 ? "text-feedback-danger" : "text-ink-subtle"
                }`}
              >
                {teks.length}/2000
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="analisis-moda" className={labelClass}>
              Moda transportasi
            </label>
            <select
              id="analisis-moda"
              value={transportMode}
              onChange={(event) => setTransportMode(event.target.value)}
              className={selectClass}
            >
              <option value="">Pilih moda (opsional)</option>
              {MODA_LABELS.map((item) => (
                <option key={item} value={item}>
                  {MODA_TAMPILAN[item]}
                </option>
              ))}
            </select>
          </div>

          <fieldset>
            <legend className={labelClass}>Contoh keluhan siap pakai</legend>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  onClick={() => void handleExample(example)}
                  disabled={isLoading}
                  className={buttonClass({ variant: "secondary", size: "sm" })}
                >
                  {example.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="submit" className={buttonClass()} disabled={isLoading} aria-busy={isLoading}>
              {isLoading ? "Menganalisis…" : "Analisis"}
            </button>
          </div>
        </form>

        {error ? (
          <p role="alert" className={`${errorTextClass} mt-4`}>
            {error}
          </p>
        ) : null}
      </section>

      <section className={`${cardClass} p-4 shadow-xs sm:p-5`} aria-labelledby="analisis-result-title">
        <h2 id="analisis-result-title" className="text-h2 font-semibold text-ink">
          Hasil Analisis
        </h2>

        {isLoading ? (
          <div className="mt-5 rounded-md border border-line bg-surface-muted p-6 text-body-sm text-ink-muted">
            <p>Menganalisis keluhan…</p>
            <div className="mt-3 h-2 w-full animate-pulse rounded-full bg-line" aria-hidden="true" />
          </div>
        ) : !result ? (
          <div className="mt-5">
            <EmptyState
              icon={<span aria-hidden="true">✦</span>}
              title="Belum ada hasil analisis"
              description="Kirim keluhan atau pilih contoh siap pakai, lalu tekan tombol Analisis."
            />
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {shouldReview ? (
              <ReviewAlert
                reasons={
                  result.needsReview && result.reviewReason
                    ? [result.reviewReason]
                    : [
                        `Confidence kategori ${result.kategori.confidence.toFixed(2).replace(".", ",")} — di bawah ambang ${result.threshold.toFixed(2).replace(".", ",")}.`,
                      ]
                }
                threshold={result.threshold}
              />
            ) : null}

            <AIResultPanel
              kategoriAi={result.kategori?.label ?? null}
              prioritasAi={result.prioritas?.label ?? null}
              confidenceKategori={result.kategori?.confidence ?? null}
              confidencePrioritas={result.prioritas?.confidence ?? null}
              isReviewed={false}
              modelVersion={result.model_version ?? null}
              latencyMs={result.latency_ms ?? null}
              isMock={result.is_mock}
              probabilitiesKategori={result.kategori?.probabilities ?? null}
              probabilitiesPrioritas={result.prioritas?.probabilities ?? null}
            />

            <button type="button" onClick={handleCreateTicket} disabled={!result} className={buttonClass()}>
              Buat tiket dari analisis ini
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
