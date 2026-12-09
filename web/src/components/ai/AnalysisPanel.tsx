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
  textareaClass,
} from "@/lib/ui";
import type { AnalyzeResponse } from "@/types/ai";
import { MODA_LABELS, MODA_TAMPILAN, type Moda } from "@/types/ticket";

interface ExampleComplaint {
  label: string;
  teks: string;
  moda?: Moda;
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

function ModaIcon({ moda }: { moda: Moda }) {
  const commonProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    className: "h-5 w-5 shrink-0",
    "aria-hidden": true,
  };

  if (moda === "PESAWAT") {
    return (
      <svg {...commonProps}>
        <path d="m3 12 18-8-5 18-4-7-9-3Z" strokeLinejoin="round" />
        <path d="m12 15 4-5" strokeLinecap="round" />
      </svg>
    );
  }
  if (moda === "KERETA") {
    return (
      <svg {...commonProps}>
        <rect x="5" y="3.5" width="14" height="15" rx="3" />
        <path d="M8 18.5 6 21m10-2.5 2 2.5M8 7.5h8M8 12h.01M16 12h.01" strokeLinecap="round" />
      </svg>
    );
  }
  if (moda === "BUS") {
    return (
      <svg {...commonProps}>
        <path d="M5 18.5V6.8A2.8 2.8 0 0 1 7.8 4h8.4A2.8 2.8 0 0 1 19 6.8v11.7M5 13h14M8 18.5v2m8-2v2M8 8h.01M16 8h.01" strokeLinecap="round" />
      </svg>
    );
  }
  if (moda === "ANGKOT") {
    return (
      <svg {...commonProps}>
        <path d="M4 17.5V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v9.5M4 12h16M7 17.5v2m10-2v2M8 8h3m5 0h.01" strokeLinecap="round" />
        <circle cx="7.5" cy="16" r=".8" />
        <circle cx="16.5" cy="16" r=".8" />
      </svg>
    );
  }
  if (moda === "KAPAL") {
    return (
      <svg {...commonProps}>
        <path d="m3 14 2 5h14l2-5-9 2-9-2Z" strokeLinejoin="round" />
        <path d="M12 4v12m0-10 5 5h-5M4 21c1.2-.8 2.4-.8 3.6 0 1.2.8 2.4.8 3.6 0 1.2-.8 2.4-.8 3.6 0 1.2.8 2.4.8 3.6 0" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg {...commonProps}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.8 12h16.4M12 3.5a13 13 0 0 1 0 17m0-17a13 13 0 0 0 0 17" strokeLinecap="round" />
    </svg>
  );
}

export function AnalysisPanel() {
  const router = useRouter();
  const [teks, setTeks] = useState("");
  const [transportMode, setTransportMode] = useState<Moda | "">("");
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

  const charPercent = Math.min(100, Math.max(2, (teks.length / 2000) * 100));

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
      <section
        className={`${cardClass} flex flex-col gap-5 p-5 sm:p-6 lg:col-span-5`}
        aria-labelledby="analisis-input-title"
      >
        <header>
          <h2 id="analisis-input-title" className="text-h3 font-bold text-ink">
            Uji teks keluhan
          </h2>
          <p className="mt-1 text-body-sm text-ink-muted">
            Hasil klasifikasi AI bersifat saran, bukan keputusan final.
          </p>
        </header>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleAnalyze();
          }}
          className="space-y-5"
        >
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <label htmlFor="analisis-teks" className="text-label font-semibold text-ink">
                Teks keluhan <span className="text-feedback-danger">*</span>
              </label>
              <span
                id="analisis-teks-count"
                className="shrink-0 font-mono text-caption tabular-nums text-[#00507D]"
              >
                {teks.length}/2000
              </span>
            </div>
            <textarea
              id="analisis-teks"
              value={teks}
              onChange={(event) => setTeks(event.target.value)}
              className={`${textareaClass} min-h-32 border-[#C0C7D1] bg-[#F4FAFF] px-3.5 py-3`}
              placeholder="Contoh: Bagasi saya rusak setelah tiba di terminal."
              maxLength={2000}
              rows={5}
              aria-describedby="analisis-teks-help analisis-teks-count"
            />
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E7F2FF]">
              <div
                className="h-full rounded-full bg-[#00507D] transition-[width] duration-150"
                style={{ width: `${charPercent}%` }}
              />
            </div>
            <p id="analisis-teks-help" className={`${helpTextClass} mt-2`}>
              Minimal 10 karakter. Hasil AI dapat salah; prioritas hanya saran.
            </p>
          </div>

          <fieldset>
            <legend className="mb-2 flex w-full items-center justify-between gap-2">
              <span className="text-label font-semibold text-ink">Moda transportasi</span>
              <span className="text-caption text-ink-muted">
                {transportMode ? `Opsional · ${MODA_TAMPILAN[transportMode]}` : "Opsional"}
              </span>
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Pilih moda transportasi">
              {MODA_LABELS.map((item) => {
                const selected = transportMode === item;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setTransportMode((current) => (current === item ? "" : item))
                    }
                    className={`flex min-h-10 items-center gap-2 rounded-md border px-3 py-2 text-left text-caption font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2 ${
                      selected
                        ? "border-[#00507D] bg-[#E7F2FF] text-[#003352]"
                        : "border-[#C0C7D1] bg-[#F4FAFF] text-ink-muted hover:bg-[#E7F2FF] hover:text-[#003352]"
                    }`}
                  >
                    <ModaIcon moda={item} />
                    {MODA_TAMPILAN[item]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-label font-semibold text-ink">
              Contoh keluhan siap pakai
            </legend>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  onClick={() => void handleExample(example)}
                  disabled={isLoading}
                  className="min-h-8 rounded-full border border-[#C0C7D1] bg-[#F4FAFF] px-3 py-1.5 text-caption font-medium text-ink transition-colors hover:bg-[#E7F2FF] hover:text-[#003352] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {example.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="flex justify-end border-t border-[#DCE3ED] pt-4">
            <button
              type="submit"
              className={buttonClass({
                className: "min-h-11 bg-[#00507D] px-5 text-white hover:bg-[#0369A1] active:bg-[#003352]",
              })}
              disabled={isLoading}
              aria-busy={isLoading}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
                <path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" strokeLinejoin="round" />
                <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" strokeLinejoin="round" />
              </svg>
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

      <div className="space-y-4 lg:col-span-7">
        {isLoading ? (
          <section className={`${cardClass} p-5 sm:p-6`} aria-labelledby="analisis-result-title">
            <h2 id="analisis-result-title" className="text-h3 font-bold text-ink">
              Hasil Analisis
            </h2>
            <div className="mt-5 rounded-lg border border-[#C0C7D1] bg-[#F4FAFF] p-5 text-body-sm text-ink-muted">
              <p>Menganalisis keluhan…</p>
              <div className="mt-3 h-2 w-full animate-pulse rounded-full bg-[#DCE8F5]" aria-hidden="true" />
            </div>
          </section>
        ) : !result ? (
          <section className={`${cardClass} p-5 sm:p-6`} aria-labelledby="analisis-result-title">
            <header className="flex items-center justify-between gap-3 border-b border-[#DCE3ED] pb-4">
              <div>
                <h2 id="analisis-result-title" className="text-h3 font-bold text-ink">
                  Hasil Analisis
                </h2>
                <p className="mt-1 text-body-sm text-ink-muted">
                  Nilai asli dari model, tidak diubah oleh koreksi petugas.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#FFF1B9] px-3 py-1 text-caption font-semibold text-[#393000]">
                Saran AI
              </span>
            </header>
            <EmptyState
              icon={<span aria-hidden="true">AI</span>}
              title="Belum ada hasil analisis"
              description="Kirim keluhan atau pilih contoh siap pakai, lalu tekan tombol Analisis."
            />
          </section>
        ) : (
          <>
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
              title="Hasil Analisis"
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
            <button
              type="button"
              onClick={handleCreateTicket}
              className={buttonClass({
                variant: "secondary",
                className: "border-[#C0C7D1] bg-[#FFF1B9] text-[#393000] hover:bg-[#FCDF46]",
              })}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
                <path d="M12 5v14m-7-7h14" strokeLinecap="round" />
              </svg>
              Buat tiket dari analisis ini
            </button>
          </>
        )}
      </div>
    </div>
  );
}
