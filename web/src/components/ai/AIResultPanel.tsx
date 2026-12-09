import Link from "next/link";
import type { ReactNode } from "react";

import { CategoryBadge } from "@/components/ai/CategoryBadge";
import { ConfidenceBar } from "@/components/ai/ConfidenceBar";
import { PriorityBadge } from "@/components/ai/PriorityBadge";
import { ProbabilityList } from "@/components/ai/ProbabilityList";
import { ReanalyzeButton } from "@/components/tickets/ReanalyzeButton";
import { Alert } from "@/components/ui/Alert";
import { formatLatency } from "@/types/ticket";

export function MockModeBanner() {
  return (
    <Alert tone="warning" title="MODE DEMO">
      Hasil berasal dari aturan kata kunci, bukan model IndoBERT. Jangan dipakai untuk menilai
      performa model.
    </Alert>
  );
}

export function AIUnavailableBanner({ action }: { action?: ReactNode }) {
  return (
    <Alert tone="danger" title="Layanan AI tidak tersedia">
      <p>
        Tiket tetap dapat dibuat dan diklasifikasi manual. Periksa kembali kategori dan prioritas
        sebelum memproses tiket.
      </p>
      {action ? <div className="mt-2">{action}</div> : null}
    </Alert>
  );
}

export interface AIResultPanelProps {
  /** Diisi hanya saat panel dipakai pada tiket yang sudah tersimpan. */
  ticketId?: string;
  canReanalyze?: boolean;
  title?: string;
  kategoriAi: string | null;
  prioritasAi: string | null;
  confidenceKategori: number | null;
  confidencePrioritas: number | null;
  isReviewed: boolean;
  modelVersion: string | null;
  latencyMs: number | null;
  isMock: boolean;
  probabilitiesKategori: Record<string, number> | null;
  probabilitiesPrioritas: Record<string, number> | null;
}

export function AIResultPanel({
  ticketId,
  canReanalyze,
  title = "Hasil AI",
  kategoriAi,
  prioritasAi,
  confidenceKategori,
  confidencePrioritas,
  isReviewed,
  modelVersion,
  latencyMs,
  isMock,
  probabilitiesKategori,
  probabilitiesPrioritas,
}: AIResultPanelProps) {
  const hasPrediction = Boolean(kategoriAi || prioritasAi);

  return (
    <section className={`rounded-lg border border-line bg-surface shadow-xs`}>
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-h3 font-semibold text-ink">{title}</h2>
        <p className="mt-0.5 text-caption text-ink-muted">
          Nilai asli dari model, tidak diubah oleh koreksi petugas.
        </p>
      </div>

      <div className="space-y-4 p-4">
        {isMock ? <MockModeBanner /> : null}

        {!hasPrediction ? (
          <div className="rounded-md border border-dashed border-line bg-surface-muted p-3 text-body-sm text-ink-muted">
            <p className="font-medium text-ink">Tidak ada prediksi AI</p>
            <p className="mt-1">
              Tiket ini dibuat saat layanan AI tidak tersedia atau belum dianalisis. Isi kategori
              dan prioritas final secara manual.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge kategori={kategoriAi} size="md" />
              <PriorityBadge
                prioritas={prioritasAi}
                isSaranAi={!isReviewed}
                sumber="ai"
                size="md"
              />
            </div>

            {confidenceKategori !== null ? (
              <ConfidenceBar
                value={confidenceKategori}
                label="Confidence kategori"
                size="sm"
              />
            ) : null}
            {confidencePrioritas !== null ? (
              <ConfidenceBar
                value={confidencePrioritas}
                label="Confidence prioritas"
                size="sm"
              />
            ) : null}

            <div className="space-y-2">
              <ProbabilityList
                title="Probabilitas kategori"
                probabilities={probabilitiesKategori}
                prediksi={kategoriAi}
              />
              <ProbabilityList
                title="Probabilitas prioritas"
                probabilities={probabilitiesPrioritas}
                prediksi={prioritasAi}
              />
            </div>
          </>
        )}

        <dl className="space-y-1.5 border-t border-line pt-3 text-caption">
          <div className="flex items-start justify-between gap-3">
            <dt className="text-ink-muted">Versi model</dt>
            <dd className="max-w-[65%] break-all text-right font-mono text-ink">
              {modelVersion ?? "—"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-muted">Waktu inferensi</dt>
            <dd className="font-mono tabular-nums text-ink">{formatLatency(latencyMs)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-muted">Mode</dt>
            <dd className={isMock ? "font-medium text-feedback-warning" : "font-medium text-ink"}>
              {isMock ? "MODE DEMO" : "Model asli"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-muted">Status review</dt>
            <dd className="font-medium text-ink">
              {isReviewed ? "Sudah direview" : "Belum direview"}
            </dd>
          </div>
        </dl>

        {canReanalyze && ticketId ? (
          <div className="border-t border-line pt-3">
            <ReanalyzeButton ticketId={ticketId} />
            <p className="mt-1.5 text-caption text-ink-subtle">
              Gunakan bila tiket dibuat saat layanan AI tidak tersedia atau hasil AI perlu
              diperbarui. Hanya tersedia sebelum tiket direview.
            </p>
          </div>
        ) : null}

        <p className="text-caption text-ink-subtle">
          Prioritas hanya saran AI. Petugas menetapkan prioritas final.{" "}
          <Link href="/laporan#evaluasi-model" className="text-brand-700 hover:underline">
            Lihat catatan evaluasi model
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
