"use client";

import { useState, type FormEvent } from "react";

import { StatusBadge } from "@/components/tickets/StatusBadge";
import {
  buttonClass,
  errorTextClass,
  helpTextClass,
  inputClass,
  labelClass,
} from "@/lib/ui";

interface StatusResult {
  kode: string;
  status: string;
  statusLabel: string;
  catatanPublik: string;
}

interface ApiResponse {
  error?: { message?: string };
}

export function CekStatusForm({ initialKode = "" }: { initialKode?: string }) {
  const [kode, setKode] = useState(initialKode);
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<StatusResult | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    if (!kode.trim() || !token.trim()) {
      setError("Kode tiket dan token wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ kode: kode.trim(), token: token.trim() });
      const response = await fetch(`/api/public/status?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as
        | (StatusResult & Partial<ApiResponse>)
        | ApiResponse
        | null;

      if (!response.ok) {
        const errorPayload = payload as ApiResponse | null;
        setError(
          errorPayload?.error?.message ??
            "Status tiket tidak dapat dibuka. Periksa kode dan token Anda.",
        );
        setLoading(false);
        return;
      }

      const status = payload as StatusResult;
      if (!status?.status) {
        setError("Status tiket tidak dapat dibuka. Periksa kode dan token Anda.");
        setLoading(false);
        return;
      }
      setResult(status);
      setLoading(false);
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-6"
        noValidate
      >
        {error ? (
          <p
            role="alert"
            className="mb-4 rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger"
          >
            {error}
          </p>
        ) : null}

        <div>
          <label htmlFor="status-kode" className={labelClass}>
            Kode tiket <span className="text-feedback-danger">*</span>
          </label>
          <input
            id="status-kode"
            name="kode"
            required
            value={kode}
            onChange={(event) => setKode(event.target.value.toUpperCase())}
            className={`${inputClass} font-mono`}
            placeholder="TKT-20261207-0001"
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <div className="mt-5">
          <label htmlFor="status-token" className={labelClass}>
            Token status <span className="text-feedback-danger">*</span>
          </label>
          <input
            id="status-token"
            name="token"
            required
            value={token}
            onChange={(event) => setToken(event.target.value.trim())}
            className={`${inputClass} font-mono`}
            placeholder="Token yang Anda terima saat mengirim keluhan"
            autoComplete="off"
            spellCheck={false}
          />
          <p className={helpTextClass}>
            Token bersifat rahasia dan hanya ditampilkan sekali saat keluhan dikirim.
          </p>
        </div>

        <div className="mt-6 flex justify-end">
          <button type="submit" className={buttonClass()} disabled={loading} aria-busy={loading}>
            {loading ? "Memeriksa…" : "Cek status"}
          </button>
        </div>
      </form>

      {result ? (
        <div className="rounded-lg border border-line bg-surface p-5 shadow-xs sm:p-6" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-caption font-semibold uppercase tracking-wide text-ink-muted">
                Kode tiket
              </p>
              <p className="mt-1 font-mono text-label text-ink">{result.kode}</p>
            </div>
            <StatusBadge status={result.status} />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <p className="text-caption font-semibold uppercase tracking-wide text-ink-muted">
              Catatan publik
            </p>
            <p className="mt-1 whitespace-pre-line text-body-sm text-ink-muted">
              {result.catatanPublik}
            </p>
          </div>
          <p className={helpTextClass}>
            Halaman ini hanya menampilkan status dan catatan publik. Untuk pertanyaan lebih
            lanjut, hubungi layanan terkait.
          </p>
        </div>
      ) : null}
    </div>
  );
}
