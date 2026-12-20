"use client";

import { useState, type FormEvent } from "react";

import { Icon } from "@/components/ui/Icon";
import { buttonClass, inputClass } from "@/lib/ui";
import { isStatus, type Status } from "@/types/ticket";

interface StatusResult {
  kode: string;
  status: string;
  statusLabel: string;
  catatanPublik: string;
}

const STATUS_PILL: Record<Status, string> = {
  BARU: "bg-surface text-brand-800",
  DIPROSES: "bg-sunbeam-soft text-sunbeam-ink",
  SELESAI: "bg-feedback-success-soft text-status-selesai",
  DITOLAK: "bg-feedback-danger-soft text-status-ditolak",
};

const smallLabel = "mb-1.5 block text-label-sm text-ink-muted";

/** Kartu lacak tiket di beranda: kode + token, hasil tampil di tempat. */
export function TrackerCard() {
  const [kode, setKode] = useState("");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StatusResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!kode.trim() || !token.trim()) {
      setResult(null);
      setError("Isi kode tiket dan token yang Anda terima saat melapor.");
      setAttempt((n) => n + 1);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ kode: kode.trim().toUpperCase(), token: token.trim() });
      const response = await fetch(`/api/public/status?${params.toString()}`, { cache: "no-store" });
      const payload = (await response.json().catch(() => null)) as
        | (StatusResult & { error?: { message?: string } })
        | null;
      if (!response.ok || !payload?.status) {
        setResult(null);
        setError(
          payload?.error?.message ?? "Tiket tidak ditemukan. Periksa kembali kode tiket dan token Anda.",
        );
      } else {
        setResult(payload);
      }
    } catch {
      setResult(null);
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
    } finally {
      setLoading(false);
      setAttempt((n) => n + 1);
    }
  }

  const status = result && isStatus(result.status) ? result.status : null;

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-title-md text-ink">Lacak status tiket Anda</h2>
        <span className="rounded-full bg-sunbeam-soft px-2.5 py-0.5 text-label-sm text-sunbeam-ink">
          Waktu WIB
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate>
        <div>
          <label htmlFor="lacak-kode" className={smallLabel}>
            Kode tiket laporan
          </label>
          <div className="relative">
            <Icon
              name="search"
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              id="lacak-kode"
              value={kode}
              onChange={(event) => setKode(event.target.value)}
              maxLength={40}
              autoComplete="off"
              spellCheck={false}
              placeholder="TKT-20261206-0022"
              className={`${inputClass} pl-10 font-mono text-mono uppercase placeholder:normal-case`}
            />
          </div>
        </div>
        <div>
          <label htmlFor="lacak-token" className={smallLabel}>
            Token
          </label>
          <input
            id="lacak-token"
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            placeholder="Token Anda"
            className={`${inputClass} font-mono text-mono`}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className={buttonClass({ variant: "accent", className: "border border-line-strong" })}
        >
          {loading ? "Mencari…" : "Lacak tiket"}
        </button>
      </form>

      <div
        key={attempt}
        role="status"
        aria-live="polite"
        className="flex animate-fade-in flex-col gap-2 rounded-md border border-line bg-surface-tint p-4"
      >
        {result && status ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-brand-700">{result.kode}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-label-sm ${STATUS_PILL[status]}`}>
                {result.statusLabel}
              </span>
            </div>
            <p className="text-body-md text-ink">{result.catatanPublik}</p>
          </>
        ) : error ? (
          <p className="flex items-start gap-2 text-body-md text-status-ditolak">
            <Icon name="close" size={18} className="mt-0.5" />
            {error}
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-brand-700">TKT-XXXXXXXX-XXXX</span>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-label-sm text-ink-muted">
                Menunggu kode
              </span>
            </div>
            <p className="text-body-md text-ink-muted">
              Status dan catatan petugas tampil di sini. Kode dan token didapat setelah mengirim
              laporan.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
