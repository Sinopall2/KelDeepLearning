"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { buttonClass } from "@/lib/ui";

interface ApiResponse {
  error?: { code?: string; message?: string };
}

/**
 * Tombol untuk menjalankan ulang prediksi AI pada tiket yang belum direview.
 * Dipakai terutama saat tiket dibuat ketika layanan AI sedang mati.
 */
export function ReanalyzeButton({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const response = await fetch(`/api/tickets/${ticketId}/reanalyze`, {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const payload = (await response.json().catch(() => null)) as ApiResponse | null;

      if (response.status === 401) {
        router.replace(`/login?next=/tickets/${ticketId}`);
        return;
      }
      if (!response.ok) {
        setError(
          payload?.error?.message ??
            "Analisis ulang gagal. Pastikan layanan AI berjalan lalu coba lagi.",
        );
        setLoading(false);
        return;
      }

      setSuccess("Hasil AI berhasil diperbarui.");
      setLoading(false);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        aria-busy={loading}
        className={buttonClass({ variant: "secondary" })}
      >
        {loading ? "Menganalisis…" : "Analisis ulang dengan AI"}
      </button>
      {error ? (
        <p role="alert" className="text-caption text-feedback-danger">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="text-caption text-feedback-success">
          {success}
        </p>
      ) : null}
    </div>
  );
}
