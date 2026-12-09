import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AIResultPanel } from "@/components/ai/AIResultPanel";
import { CategoryBadge } from "@/components/ai/CategoryBadge";
import { ConfidenceBar } from "@/components/ai/ConfidenceBar";
import { PriorityBadge } from "@/components/ai/PriorityBadge";
import { ReviewAlert, RiskPatternHint } from "@/components/ai/ReviewAlert";
import { ReviewBadge, StatusBadge } from "@/components/tickets/StatusBadge";
import { CorrectionForm } from "@/components/tickets/CorrectionForm";
import { NoteEditor } from "@/components/tickets/NoteEditor";
import { StatusAction } from "@/components/tickets/StatusAction";
import { TicketTimeline, type TimelineEvent } from "@/components/tickets/TicketTimeline";
import { Alert } from "@/components/ui/Alert";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatConfidence } from "@/lib/rules";
import { getActiveConfidenceThreshold } from "@/lib/settings";
import { getTicketDetail, isRiskPatternHintEnabled, parseJsonObject } from "@/lib/tickets";
import {
  detectRiskPattern,
  formatDateTimeWib as formatDateTime,
  KATEGORI_TAMPILAN,
  MODA_TAMPILAN as MODA_TAMPIL,
  parseCitizenReportMetadata,
  stripLegacyComplaintMetadata,
} from "@/types/ticket";

export const metadata: Metadata = {
  title: "Detail Tiket",
};

export const dynamic = "force-dynamic";

interface TicketDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function TicketDetailPage({ params }: TicketDetailPageProps) {
  const { id } = await params;
  const ticket = await getTicketDetail(id);
  if (!ticket) {
    notFound();
  }

  const threshold = await getActiveConfidenceThreshold();
  const riskHintEnabled = await isRiskPatternHintEnabled();
  const latestPrediction = ticket.predictionLogs[0] ?? null;
  const probabilitiesKategori = parseJsonObject(latestPrediction?.probabilitasKategori);
  const probabilitiesPrioritas = parseJsonObject(latestPrediction?.probabilitasPrioritas);
  const complaintText = stripLegacyComplaintMetadata(ticket.teks);
  const createdEvent = ticket.events.find((event) => event.tipe === "DIBUAT");
  const citizenReportMetadata = parseCitizenReportMetadata(createdEvent?.metadata);
  const riskPhrase = detectRiskPattern(complaintText);
  const isMock = latestPrediction?.isMock ?? false;

  const reviewReasons: string[] = [];
  const badgeReasons: string[] = [];
  if (ticket.status === "BARU" && !ticket.isReviewed) {
    if (!ticket.kategoriAi) {
      reviewReasons.push("Klasifikasi manual: layanan AI tidak tersedia saat tiket dibuat.");
    }
    if (ticket.confidenceKategori !== null && ticket.confidenceKategori < threshold) {
      const reason = `Confidence kategori ${formatConfidence(
        ticket.confidenceKategori,
      )} — di bawah ambang ${formatConfidence(threshold)}.`;
      reviewReasons.push(reason);
      badgeReasons.push(reason);
    }
    if (isMock) {
      reviewReasons.push("Hasil MODE DEMO — bukan prediksi model IndoBERT.");
    }
    if (riskHintEnabled && riskPhrase) {
      const reason = `Pola rawan: “${riskPhrase}”.`;
      reviewReasons.push(reason);
      badgeReasons.push(reason);
    }
    if (!ticket.kategoriAi) {
      badgeReasons.push("Klasifikasi manual.");
    }
  }

  const events: TimelineEvent[] = ticket.events.map((event) => ({
    id: event.id,
    tipe: event.tipe,
    nilaiLama: event.nilaiLama,
    nilaiBaru: event.nilaiBaru,
    catatan: event.catatan,
    metadata: event.metadata,
    createdAt: event.createdAt.toISOString(),
    actorNama: event.actor?.nama ?? null,
    actorPeran: event.actor?.peran ?? null,
  }));

  const finalKategori = ticket.kategoriFinal ?? ticket.kategoriAi;
  const finalPrioritas = ticket.prioritasFinal ?? ticket.prioritasAi;
  const finalIsSementara = !ticket.isReviewed && Boolean(ticket.kategoriAi || ticket.prioritasAi);
  const canStart = Boolean(ticket.kategoriFinal && ticket.prioritasFinal && ticket.isReviewed);
  const canReanalyze =
    !ticket.isReviewed && ticket.status !== "SELESAI" && ticket.status !== "DITOLAK";
  const moda = ticket.moda ? MODA_TAMPIL[String(ticket.moda) as keyof typeof MODA_TAMPIL] ?? ticket.moda : "—";

  return (
    <div>
      <PageHeader
        title={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="font-mono text-h1 font-semibold tracking-tight">{ticket.kode}</span>
            <StatusBadge status={ticket.status} />
            {ticket.status === "BARU" && !ticket.isReviewed ? (
              <ReviewBadge reason={badgeReasons[0] ?? null} />
            ) : null}
          </span>
        }
        description={
          <span>
            Dibuat {formatDateTime(ticket.createdAt)} · {moda}
            {ticket.pelaporNama ? ` · Pelapor: ${ticket.pelaporNama}` : ""}
          </span>
        }
        backHref="/tickets"
        backLabel="Kembali ke tiket"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <section className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-5">
            <h2 className="text-h3 font-semibold text-ink">Keluhan</h2>
            <p className="mt-2 whitespace-pre-line text-body leading-relaxed text-ink">
              {complaintText}
            </p>
            <dl className="mt-4 grid grid-cols-1 gap-2 border-t border-line pt-3 text-caption sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-ink-subtle">Moda transportasi</dt>
                <dd className="mt-0.5 text-ink">{moda}</dd>
              </div>
              {citizenReportMetadata.lokasi ? (
                <div>
                  <dt className="text-ink-subtle">Lokasi</dt>
                  <dd className="mt-0.5 text-ink">{citizenReportMetadata.lokasi}</dd>
                </div>
              ) : null}
              {citizenReportMetadata.kategoriWarga ? (
                <div>
                  <dt className="text-ink-subtle">Kategori dari pelapor</dt>
                  <dd className="mt-0.5 text-ink">
                    {KATEGORI_TAMPILAN[citizenReportMetadata.kategoriWarga]}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-ink-subtle">Dibuat oleh</dt>
                <dd className="mt-0.5 text-ink">{ticket.createdBy?.nama ?? "Sistem"}</dd>
              </div>
              <div>
                <dt className="text-ink-subtle">Terakhir diperbarui</dt>
                <dd className="mt-0.5 text-ink">
                  <time dateTime={ticket.updatedAt.toISOString()}>
                    {formatDateTime(ticket.updatedAt)}
                  </time>
                </dd>
              </div>
            </dl>
          </section>

          {reviewReasons.length > 0 ? (
            <ReviewAlert
              reasons={reviewReasons}
              threshold={threshold}
              correctionHref="#koreksi"
            />
          ) : null}

          {riskHintEnabled ? <RiskPatternHint phrase={riskPhrase} /> : null}

          <section className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-5">
            <h2 className="text-h3 font-semibold text-ink">Hasil AI vs Nilai Final</h2>
            <p className="mt-1 text-body-sm text-ink-muted">
              Panel AI bersifat baca-saja. Nilai final dipakai untuk antrean, dashboard, dan laporan.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-line bg-surface-muted p-3">
                <p className="text-caption font-semibold uppercase tracking-wide text-ink-subtle">
                  Hasil AI (asli)
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <CategoryBadge kategori={ticket.kategoriAi} />
                  <PriorityBadge prioritas={ticket.prioritasAi} isSaranAi={!ticket.isReviewed} />
                </div>
                <div className="mt-3 space-y-2">
                  {ticket.confidenceKategori !== null ? (
                    <ConfidenceBar value={ticket.confidenceKategori} label="Kategori" size="sm" />
                  ) : null}
                  {ticket.confidencePrioritas !== null ? (
                    <ConfidenceBar value={ticket.confidencePrioritas} label="Prioritas" size="sm" />
                  ) : null}
                  {ticket.kategoriAi === null && ticket.prioritasAi === null ? (
                    <p className="text-caption text-ink-muted">Tidak ada prediksi AI.</p>
                  ) : null}
                </div>
              </div>

              <div className="rounded-md border border-brand-100 bg-brand-50 p-3">
                <p className="text-caption font-semibold uppercase tracking-wide text-brand-700">
                  Nilai final (dipakai)
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <CategoryBadge kategori={finalKategori} sumber={ticket.isReviewed ? "final" : undefined} />
                  <PriorityBadge
                    prioritas={finalPrioritas}
                    isSaranAi={finalIsSementara}
                    sumber={ticket.isReviewed ? "final" : undefined}
                  />
                </div>
                <p className="mt-3 text-caption text-ink-muted">
                  {ticket.isReviewed
                    ? `Sudah direview · ${ticket.updatedBy?.nama ?? "Petugas"}`
                    : finalIsSementara
                      ? "Sementara · Saran AI"
                      : "Belum ditentukan (manual)"}
                </p>
                {!canStart && ticket.status === "BARU" ? (
                  <p className="mt-1 text-caption text-ink-subtle">
                    Simpan nilai final agar tiket dapat mulai diproses.
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <CorrectionForm
            ticketId={ticket.id}
            status={ticket.status}
            kategoriAi={ticket.kategoriAi}
            prioritasAi={ticket.prioritasAi}
            kategoriFinal={ticket.kategoriFinal}
            prioritasFinal={ticket.prioritasFinal}
            isReviewed={ticket.isReviewed}
          />

          <NoteEditor
            ticketId={ticket.id}
            disabled={ticket.status === "SELESAI" || ticket.status === "DITOLAK"}
          />

          <TicketTimeline events={events} />
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <StatusAction
            ticketId={ticket.id}
            status={ticket.status}
            kategoriFinal={ticket.kategoriFinal}
            prioritasFinal={ticket.prioritasFinal}
            isReviewed={ticket.isReviewed}
            updatedAt={ticket.updatedAt.toISOString()}
          />

          <AIResultPanel
            ticketId={ticket.id}
            canReanalyze={canReanalyze}
            kategoriAi={ticket.kategoriAi}
            prioritasAi={ticket.prioritasAi}
            confidenceKategori={ticket.confidenceKategori}
            confidencePrioritas={ticket.confidencePrioritas}
            isReviewed={ticket.isReviewed}
            modelVersion={ticket.modelVersion ?? latestPrediction?.modelVersion ?? null}
            latencyMs={latestPrediction?.latencyMs ?? null}
            isMock={isMock}
            probabilitiesKategori={probabilitiesKategori}
            probabilitiesPrioritas={probabilitiesPrioritas}
          />

          <section className="rounded-lg border border-line bg-surface p-4 shadow-xs">
            <h2 className="text-h3 font-semibold text-ink">Informasi tiket</h2>
            <dl className="mt-3 space-y-2 text-caption">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Kode</dt>
                <dd className="font-mono text-ink">{ticket.kode}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Pelapor</dt>
                <dd className="text-right text-ink">{ticket.pelaporNama ?? "—"}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-muted">Dibuat</dt>
                <dd className="text-right text-ink">
                  <time dateTime={ticket.createdAt.toISOString()}>
                    {formatDateTime(ticket.createdAt)}
                  </time>
                </dd>
              </div>
              {ticket.startedAt ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Mulai diproses</dt>
                  <dd className="text-right text-ink">
                    <time dateTime={ticket.startedAt.toISOString()}>
                      {formatDateTime(ticket.startedAt)}
                    </time>
                  </dd>
                </div>
              ) : null}
              {ticket.resolvedAt ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Selesai</dt>
                  <dd className="text-right text-ink">
                    <time dateTime={ticket.resolvedAt.toISOString()}>
                      {formatDateTime(ticket.resolvedAt)}
                    </time>
                  </dd>
                </div>
              ) : null}
              {ticket.rejectedAt ? (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted">Ditolak</dt>
                  <dd className="text-right text-ink">
                    <time dateTime={ticket.rejectedAt.toISOString()}>
                      {formatDateTime(ticket.rejectedAt)}
                    </time>
                  </dd>
                </div>
              ) : null}
            </dl>

            {ticket.corrections.length > 0 ? (
              <div className="mt-4 border-t border-line pt-3">
                <p className="text-caption font-semibold text-ink">Koreksi terakhir</p>
                <ul className="mt-1.5 space-y-1.5 text-caption text-ink-muted">
                  {ticket.corrections.slice(0, 3).map((correction) => (
                    <li key={correction.id}>
                      <span className="font-medium text-ink">
                        {correction.field === "kategori" ? "Kategori" : "Prioritas"}:
                      </span>{" "}
                      {correction.nilaiAi ?? "—"} → {correction.nilaiFinal}
                      {correction.actor?.nama ? ` · ${correction.actor.nama}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          {!ticket.kategoriAi && !ticket.prioritasAi ? (
            <Alert tone="warning" title="Klasifikasi manual">
              Tiket belum memiliki hasil AI. Isi kategori dan prioritas final melalui form koreksi
              sebelum memproses tiket.
            </Alert>
          ) : null}
        </aside>
      </div>

      <p className="mt-6 text-caption text-ink-subtle">
        Butuh bantuan memahami label?{" "}
        <Link href="/laporan#evaluasi-model" className="text-brand-700 hover:underline">
          Lihat catatan evaluasi model
        </Link>
        . Angka performa tidak ditampilkan di halaman operasional.
      </p>
    </div>
  );
}
