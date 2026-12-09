"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

interface StatusResult {
  kode: string;
  status: string;
  statusLabel: string;
  createdAt: string;
  updatedAt: string;
}

export function CekStatusForm({ initialKode = "" }: { initialKode?: string }) {
  const [kode, setKode] = useState(initialKode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<StatusResult | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const response = await fetch("/api/public/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error?.message ?? "Status laporan tidak dapat ditemukan.");
        return;
      }
      setResult(payload);
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-xl">
      <form
        onSubmit={submit}
        className="rounded-[24px] border border-[#25364A] bg-white p-5 shadow-[7px_7px_0_#25364A] sm:p-7"
      >
        {error ? (
          <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        <label htmlFor="status-kode" className="mb-2 block text-sm font-bold text-[#25364A]">
          Kode laporan
        </label>
        <input
          id="status-kode"
          value={kode}
          onChange={(event) => setKode(event.target.value.toUpperCase())}
          placeholder="TKT-YYYYMMDD-0001"
          className="min-h-12 w-full rounded-xl border border-[#D9E5EF] bg-[#FFFDF8] px-4 font-mono text-[#25364A] outline-none placeholder:text-[#7B8997] focus:border-[#2F78A8] focus:ring-4 focus:ring-[#A9D6F5]/45"
        />
        <button
          type="submit"
          disabled={loading || kode.trim().length === 0}
          className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#FFD84D] px-5 py-3 text-sm font-black text-[#25364A] shadow-[4px_4px_0_#25364A] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Memeriksa…" : "Cek status"}
        </button>
      </form>

      {result ? (
        <section
          className="mt-6 rounded-[24px] border border-[#25364A]/15 bg-[#E5F3FC] p-5 sm:p-7"
          aria-live="polite"
          data-reveal
        >
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#5D6B7A]">Status terkini</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl font-black text-[#25364A]">{result.statusLabel}</h2>
            <span className="rounded-full bg-white px-3 py-2 font-mono text-xs font-bold text-[#25364A]">
              {result.kode}
            </span>
          </div>
          <dl className="mt-5 grid gap-3 border-t border-[#25364A]/10 pt-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#7B8997]">Dibuat</dt>
              <dd className="mt-1 text-sm font-bold">{result.createdAt} WIB</dd>
            </div>
            <div>
              <dt className="text-xs text-[#7B8997]">Terakhir diperbarui</dt>
              <dd className="mt-1 text-sm font-bold">{result.updatedAt} WIB</dd>
            </div>
          </dl>
        </section>
      ) : null}
    </div>
  );
}
