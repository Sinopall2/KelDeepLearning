"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { CategoryBadge } from "@/components/ai/CategoryBadge";
import { PriorityBadge } from "@/components/ai/PriorityBadge";
import { buttonClass, errorTextClass, helpTextClass, labelClass, selectClass, textareaClass } from "@/lib/ui";
import {
  KATEGORI_LABELS,
  KATEGORI_TAMPILAN,
  PRIORITAS_LABELS,
  PRIORITAS_TAMPILAN,
  STATUS_TAMPILAN,
  type Status,
} from "@/types/ticket";

interface CorrectionFormProps {
  ticketId: string;
  status: string;
  kategoriAi: string | null;
  prioritasAi: string | null;
  kategoriFinal: string | null;
  prioritasFinal: string | null;
  isReviewed: boolean;
}

interface ApiResponse {
  error?: { code?: string; message?: string };
}

export function CorrectionForm({
  ticketId,
  status,
  kategoriAi,
  prioritasAi,
  kategoriFinal,
  prioritasFinal,
  isReviewed,
}: CorrectionFormProps) {
  const router = useRouter();
  const [kategori, setKategori] = useState(kategoriFinal ?? "");
  const [prioritas, setPrioritas] = useState(prioritasFinal ?? "");
  const [alasan, setAlasan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setKategori(kategoriFinal ?? "");
    setPrioritas(prioritasFinal ?? "");
  }, [kategoriFinal, prioritasFinal]);

  if (status === "SELESAI" || status === "DITOLAK") {
    return (
      <section className="rounded-lg border border-line bg-surface p-4 shadow-xs">
        <h2 className="text-h3 font-semibold text-ink">Koreksi kategori/prioritas</h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          Tiket berstatus {STATUS_TAMPILAN[status as Status] ?? status} bersifat final. Koreksi
          tidak tersedia agar jejak audit tetap utuh.
        </p>
      </section>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!kategori || !prioritas) {
      setError("Kategori dan prioritas final wajib dipilih.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/tickets/${ticketId}/correction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kategoriFinal: kategori,
          prioritasFinal: prioritas,
          alasan: alasan.trim() || undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as ApiResponse | null;

      if (response.status === 401) {
        router.replace(`/login?next=/tickets/${ticketId}`);
        return;
      }
      if (!response.ok) {
        setError(payload?.error?.message ?? "Koreksi gagal disimpan.");
        setLoading(false);
        return;
      }

      setSuccess(
        isReviewed
          ? "Nilai final berhasil diperbarui."
          : "Nilai final disimpan. Tiket sudah ditandai direview.",
      );
      setAlasan("");
      setLoading(false);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <section id="koreksi" className="scroll-mt-24 rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-h3 font-semibold text-ink">Koreksi kategori/prioritas</h2>
          <p className="mt-1 text-body-sm text-ink-muted">
            Tetapkan nilai final yang dipakai dashboard dan laporan.
          </p>
        </div>
        <span className="rounded-full bg-surface-muted px-2 py-1 text-caption text-ink-muted">
          {isReviewed ? "Sudah direview" : "Belum direview"}
        </span>
      </div>

      {error ? (
        <p role="alert" className="mt-4 rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="mt-4 rounded-md border border-feedback-success/30 bg-feedback-success-soft px-3 py-2 text-body-sm text-feedback-success">
          {success}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="koreksi-kategori" className={labelClass}>
              Kategori final <span className="text-feedback-danger">*</span>
            </label>
            <select
              id="koreksi-kategori"
              value={kategori}
              onChange={(event) => setKategori(event.target.value)}
              className={selectClass}
              required
            >
              <option value="">Pilih kategori</option>
              {KATEGORI_LABELS.map((item) => (
                <option key={item} value={item}>
                  {KATEGORI_TAMPILAN[item]}
                </option>
              ))}
            </select>
            <div className="mt-2 flex items-center gap-2 text-caption text-ink-muted">
              <span>Nilai AI:</span>
              <CategoryBadge kategori={kategoriAi} />
            </div>
          </div>

          <div>
            <label htmlFor="koreksi-prioritas" className={labelClass}>
              Prioritas final <span className="text-feedback-danger">*</span>
            </label>
            <select
              id="koreksi-prioritas"
              value={prioritas}
              onChange={(event) => setPrioritas(event.target.value)}
              className={selectClass}
              required
            >
              <option value="">Pilih prioritas</option>
              {PRIORITAS_LABELS.map((item) => (
                <option key={item} value={item}>
                  {PRIORITAS_TAMPILAN[item]}
                </option>
              ))}
            </select>
            <div className="mt-2 flex items-center gap-2 text-caption text-ink-muted">
              <span>Nilai AI:</span>
              <PriorityBadge prioritas={prioritasAi} isSaranAi={!isReviewed} />
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="koreksi-alasan" className={labelClass}>
            Alasan koreksi (opsional)
          </label>
          <textarea
            id="koreksi-alasan"
            value={alasan}
            maxLength={500}
            onChange={(event) => setAlasan(event.target.value)}
            className={textareaClass}
            placeholder="Contoh: Kerusakan bagasi termasuk masalah keamanan, bukan keterlambatan."
            aria-describedby="koreksi-alasan-help"
          />
          <p id="koreksi-alasan-help" className={helpTextClass}>
            Alasan membantu evaluasi model dan pelatihan ulang. Maksimal 500 karakter.
          </p>
        </div>

        <div className="rounded-md border border-line bg-surface-muted px-3 py-2 text-caption text-ink-muted">
          Nilai AI asli tetap disimpan untuk audit dan pelatihan ulang. Koreksi hanya mengubah
          nilai final.
        </div>

        <div className="flex justify-end">
          <button type="submit" className={buttonClass()} disabled={loading} aria-busy={loading}>
            {loading ? "Menyimpan…" : "Simpan koreksi"}
          </button>
        </div>
      </form>
    </section>
  );
}
