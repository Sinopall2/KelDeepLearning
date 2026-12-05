"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { StatusBadge } from "@/components/tickets/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { buttonClass, errorTextClass, helpTextClass, labelClass, textareaClass } from "@/lib/ui";
import { STATUS_TAMPILAN, type Status } from "@/types/ticket";

type Mode = "start" | "finish" | "reject";

const MODE_CONFIG: Record<
  Mode,
  { title: string; target: "DIPROSES" | "SELESAI" | "DITOLAK"; submitLabel: string; noteLabel: string; required: boolean; consequence: string }
> = {
  start: {
    title: "Mulai proses tiket",
    target: "DIPROSES",
    submitLabel: "Mulai proses",
    noteLabel: "Catatan awal (opsional)",
    required: false,
    consequence: "Status tiket berubah menjadi DIPROSES dan waktu mulai dicatat.",
  },
  finish: {
    title: "Selesaikan tiket",
    target: "SELESAI",
    submitLabel: "Selesaikan tiket",
    noteLabel: "Catatan penanganan (wajib, minimal 10 karakter)",
    required: true,
    consequence: "Tiket ditandai SELESAI dan waktu penyelesaian dipakai dalam rata-rata laporan.",
  },
  reject: {
    title: "Tolak tiket",
    target: "DITOLAK",
    submitLabel: "Tolak tiket",
    noteLabel: "Alasan penolakan (wajib, minimal 10 karakter)",
    required: true,
    consequence: "Tiket DITOLAK tidak dihitung dalam rata-rata penyelesaian. Data tetap tersimpan untuk audit.",
  },
};

interface StatusActionProps {
  ticketId: string;
  status: string;
  kategoriFinal: string | null;
  prioritasFinal: string | null;
  isReviewed: boolean;
  updatedAt: string;
}

interface ApiResponse {
  error?: { code?: string; message?: string };
}

export function StatusAction({
  ticketId,
  status,
  kategoriFinal,
  prioritasFinal,
  isReviewed,
  updatedAt,
}: StatusActionProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);

  const isFinal = status === "SELESAI" || status === "DITOLAK";
  const canStart = Boolean(kategoriFinal && prioritasFinal && isReviewed);

  const config = mode ? MODE_CONFIG[mode] : null;

  const noteTooShort = useMemo(() => {
    if (!config?.required) {
      return false;
    }
    return catatan.trim().length < 10;
  }, [catatan, config?.required]);

  useEffect(() => {
    if (!mode) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading) {
        setMode(null);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mode, loading]);

  function openMode(nextMode: Mode) {
    setMode(nextMode);
    setCatatan("");
    setError(null);
    setSuccess(null);
    setConflict(false);
  }

  async function submitTransition() {
    if (!config) {
      return;
    }
    if (config.required && catatan.trim().length < 10) {
      setError(`Catatan minimal 10 karakter.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/tickets/${ticketId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: config.target,
          catatan: catatan.trim() || undefined,
          expectedUpdatedAt: updatedAt,
        }),
      });
      const payload = (await response.json().catch(() => null)) as ApiResponse | null;

      if (response.status === 401) {
        router.replace(`/login?next=/tickets/${ticketId}`);
        return;
      }
      if (response.status === 409) {
        setConflict(true);
        setError(payload?.error?.message ?? "Tiket telah diperbarui petugas lain. Muat ulang halaman.");
        setLoading(false);
        return;
      }
      if (!response.ok) {
        setError(payload?.error?.message ?? "Perubahan status gagal disimpan.");
        setLoading(false);
        return;
      }

      setMode(null);
      setSuccess(`Status tiket berhasil diubah menjadi ${STATUS_TAMPILAN[config.target]}.`);
      setLoading(false);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-line bg-surface shadow-xs">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-h3 font-semibold text-ink">Tindakan</h2>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-body-sm text-ink-muted">Status saat ini</span>
          <StatusBadge status={status} />
        </div>

        {success ? (
          <Alert tone="success" title="Berhasil">
            {success}
          </Alert>
        ) : null}

        {isFinal ? (
          <p className="text-body-sm text-ink-muted">
            Tiket sudah final. Untuk keluhan lanjutan, buat tiket baru dan tautkan di catatan.
          </p>
        ) : (
          <div className="space-y-2">
            {status === "BARU" ? (
              <button
                type="button"
                onClick={() => openMode("start")}
                className={buttonClass({ fullWidth: true })}
                disabled={!canStart}
              >
                Mulai proses
              </button>
            ) : null}

            {status === "DIPROSES" ? (
              <button
                type="button"
                onClick={() => openMode("finish")}
                className={buttonClass({ fullWidth: true })}
              >
                Selesaikan tiket
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => openMode("reject")}
              className={buttonClass({ variant: "danger", fullWidth: true })}
            >
              Tolak tiket
            </button>

            {status === "BARU" && !canStart ? (
              <p className="text-caption text-ink-subtle">
                Isi kategori dan prioritas final, lalu simpan koreksi/approval agar tiket dapat
                mulai diproses.
              </p>
            ) : null}
          </div>
        )}

        {conflict ? (
          <button
            type="button"
            onClick={() => router.refresh()}
            className={buttonClass({ variant: "secondary", fullWidth: true })}
          >
            Muat ulang data tiket
          </button>
        ) : null}
      </div>

      {mode && config ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-dialog-title"
            className="w-full max-w-lg rounded-xl border border-line bg-surface p-5 shadow-lg"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="status-dialog-title" className="text-h2 font-semibold text-ink">
                  {config.title}
                </h2>
                <p className="mt-1 text-body-sm text-ink-muted">{config.consequence}</p>
              </div>
              <button
                type="button"
                onClick={() => setMode(null)}
                disabled={loading}
                aria-label="Tutup dialog"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            {error ? (
              <p role="alert" className="mt-4 rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger">
                {error}
              </p>
            ) : null}

            <div className="mt-4">
              <label htmlFor="status-catatan" className={labelClass}>
                {config.noteLabel}
              </label>
              <textarea
                id="status-catatan"
                autoFocus
                value={catatan}
                maxLength={1000}
                onChange={(event) => setCatatan(event.target.value)}
                className={textareaClass}
                placeholder={
                  mode === "reject"
                    ? "Contoh: Laporan duplikat dengan tiket TKT-20261205-0002."
                    : mode === "finish"
                      ? "Contoh: Petugas telah membersihkan area dan memasang papan informasi baru."
                      : "Contoh: Tiket mulai ditangani tim fasilitas."
                }
                aria-describedby="status-catatan-help"
                aria-invalid={noteTooShort && catatan.length > 0 ? true : undefined}
              />
              <div className="flex items-start justify-between gap-3">
                <p id="status-catatan-help" className={helpTextClass}>
                  {config.required
                    ? "Wajib diisi minimal 10 karakter agar audit penanganan lengkap."
                    : "Opsional, maksimal 1000 karakter."}
                </p>
                <span className="mt-1.5 shrink-0 font-mono text-caption tabular-nums text-ink-subtle">
                  {catatan.length}/1000
                </span>
              </div>
              {noteTooShort && catatan.length > 0 ? (
                <p className={errorTextClass}>Catatan minimal 10 karakter.</p>
              ) : null}
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setMode(null)}
                className={buttonClass({ variant: "secondary" })}
                disabled={loading}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={submitTransition}
                className={buttonClass({ variant: mode === "reject" ? "danger" : "primary" })}
                disabled={loading || noteTooShort}
                aria-busy={loading}
              >
                {loading ? "Menyimpan…" : config.submitLabel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
