"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { buttonClass, errorTextClass, helpTextClass, labelClass, textareaClass } from "@/lib/ui";

export function NoteEditor({
  ticketId,
  disabled,
}: {
  ticketId: string;
  disabled: boolean;
}) {
  const router = useRouter();
  const [catatan, setCatatan] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (disabled) {
    return (
      <section className="rounded-lg border border-line bg-surface p-4 shadow-xs">
        <h2 className="text-h3 font-semibold text-ink">Tambah catatan penanganan</h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          Tiket final tidak menerima catatan baru. Riwayat penanganan tetap tersedia di bawah.
        </p>
      </section>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (catatan.trim().length < 3) {
      setError("Catatan minimal 3 karakter.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/tickets/${ticketId}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catatan: catatan.trim() }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;

      if (response.status === 401) {
        router.replace(`/login?next=/tickets/${ticketId}`);
        return;
      }
      if (!response.ok) {
        setError(payload?.error?.message ?? "Catatan gagal disimpan.");
        setLoading(false);
        return;
      }

      setCatatan("");
      setSuccess("Catatan penanganan tersimpan.");
      setLoading(false);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-5">
      <h2 className="text-h3 font-semibold text-ink">Tambah catatan penanganan</h2>
      <p className="mt-1 text-body-sm text-ink-muted">
        Catatan akan tercatat di riwayat bersama nama petugas dan waktu.
      </p>

      {error ? (
        <p role="alert" className="mt-3 rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="mt-3 rounded-md border border-feedback-success/30 bg-feedback-success-soft px-3 py-2 text-body-sm text-feedback-success">
          {success}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-4">
        <label htmlFor="catatan-penanganan" className={labelClass}>
          Catatan
        </label>
        <textarea
          id="catatan-penanganan"
          value={catatan}
          maxLength={1000}
          onChange={(event) => setCatatan(event.target.value)}
          className={textareaClass}
          placeholder="Tulis perkembangan penanganan, koordinasi, atau tindak lanjut…"
          aria-describedby="catatan-penanganan-help"
        />
        <div className="flex items-start justify-between gap-3">
          <p id="catatan-penanganan-help" className={helpTextClass}>
            Minimal 3 karakter, maksimal 1000 karakter.
          </p>
          <span className="mt-1.5 shrink-0 font-mono text-caption tabular-nums text-ink-subtle">
            {catatan.length}/1000
          </span>
        </div>
        {catatan.length > 0 && catatan.trim().length < 3 ? (
          <p className={errorTextClass}>Catatan minimal 3 karakter.</p>
        ) : null}
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            className={buttonClass({ variant: "secondary" })}
            disabled={loading || catatan.trim().length < 3}
            aria-busy={loading}
          >
            {loading ? "Menyimpan…" : "Simpan catatan"}
          </button>
        </div>
      </form>
    </section>
  );
}
