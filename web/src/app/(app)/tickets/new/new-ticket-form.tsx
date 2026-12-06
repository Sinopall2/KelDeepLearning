"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { buttonClass, errorTextClass, helpTextClass, inputClass, labelClass, selectClass, textareaClass } from "@/lib/ui";
import { MODA_LABELS, MODA_TAMPILAN } from "@/types/ticket";

const MAX_TEKS = 2000;

interface FieldError {
  path: string;
  message: string;
}

interface ApiResponse {
  ticket?: { id: string; kode: string };
  error?: { message?: string; fields?: FieldError[] };
}

interface NewTicketFormProps {
  initialTeks?: string;
  initialModa?: string;
}

export function NewTicketForm({ initialTeks = "", initialModa = "" }: NewTicketFormProps) {
  const router = useRouter();
  const [teks, setTeks] = useState(initialTeks);
  const [moda, setModa] = useState(initialModa);
  const [pelaporNama, setPelaporNama] = useState("");
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function fieldError(path: string): string | null {
    return errors.find((error) => error.path === path)?.message ?? null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setFormError(null);

    if (teks.trim().length < 10) {
      setErrors([{ path: "teks", message: "Teks keluhan minimal 10 karakter." }]);
      document.getElementById("ticket-teks")?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teks,
          moda: moda || undefined,
          pelaporNama: pelaporNama.trim() || undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as ApiResponse | null;

      if (response.status === 401) {
        router.replace("/login?next=/tickets/new");
        return;
      }

      if (!response.ok || !payload?.ticket) {
        setFormError(payload?.error?.message ?? "Tiket gagal disimpan. Silakan coba lagi.");
        setErrors(payload?.error?.fields ?? []);
        setLoading(false);
        const firstPath = payload?.error?.fields?.[0]?.path;
        if (firstPath) {
          document.getElementById(`ticket-${firstPath}`)?.focus();
        }
        return;
      }

      router.push(`/tickets/${payload.ticket.id}`);
      router.refresh();
    } catch {
      setFormError("Tidak dapat menghubungi server. Teks keluhan Anda belum hilang; coba lagi.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-6" noValidate>
      {formError ? (
        <p role="alert" className="mb-4 rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger">
          {formError}
        </p>
      ) : null}

      <div>
        <label htmlFor="ticket-teks" className={labelClass}>
          Teks keluhan <span className="text-feedback-danger">*</span>
        </label>
        <textarea
          id="ticket-teks"
          name="teks"
          required
          maxLength={MAX_TEKS}
          value={teks}
          onChange={(event) => setTeks(event.target.value)}
          className={textareaClass}
          placeholder="Contoh: Bus yang saya tunggu di halte terlambat lebih dari satu jam tanpa penjelasan petugas."
          aria-invalid={fieldError("teks") ? true : undefined}
          aria-describedby="teks-help teks-count"
        />
        <div className="flex items-start justify-between gap-3">
          <p id="teks-help" className={helpTextClass}>
            Tulis kejadian, lokasi, waktu, dan dampak keluhan. Minimal 10 karakter.
          </p>
          <p
            id="teks-count"
            className={`mt-1.5 shrink-0 font-mono text-caption tabular-nums ${
              teks.length > MAX_TEKS ? "text-feedback-danger" : "text-ink-subtle"
            }`}
          >
            {teks.length}/{MAX_TEKS}
          </p>
        </div>
        {fieldError("teks") ? (
          <p className={errorTextClass} role="alert">{fieldError("teks")}</p>
        ) : null}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="ticket-moda" className={labelClass}>
            Moda transportasi
          </label>
          <select
            id="ticket-moda"
            name="moda"
            value={moda}
            onChange={(event) => setModa(event.target.value)}
            className={selectClass}
            aria-invalid={fieldError("moda") ? true : undefined}
          >
            <option value="">Pilih moda (opsional)</option>
            {MODA_LABELS.map((item) => (
              <option key={item} value={item}>
                {MODA_TAMPILAN[item]}
              </option>
            ))}
          </select>
          {fieldError("moda") ? <p className={errorTextClass}>{fieldError("moda")}</p> : null}
        </div>

        <div>
          <label htmlFor="ticket-pelaporNama" className={labelClass}>
            Nama pelapor (opsional, fiktif)
          </label>
          <input
            id="ticket-pelaporNama"
            name="pelaporNama"
            maxLength={80}
            value={pelaporNama}
            onChange={(event) => setPelaporNama(event.target.value)}
            className={inputClass}
            placeholder="Contoh: Sari"
            aria-invalid={fieldError("pelaporNama") ? true : undefined}
            aria-describedby="pelapor-help"
          />
          <p id="pelapor-help" className={helpTextClass}>
            Jangan menuliskan identitas asli. Data demo harus fiktif.
          </p>
          {fieldError("pelaporNama") ? (
            <p className={errorTextClass}>{fieldError("pelaporNama")}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 rounded-md border border-line bg-surface-muted px-3 py-2 text-caption text-ink-muted">
        Tiket tetap dapat dibuat bila layanan AI tidak tersedia. Klasifikasi manual diisi di
        halaman detail sebelum tiket diproses.
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => router.push("/tickets")}
          className={buttonClass({ variant: "secondary" })}
          disabled={loading}
        >
          Batal
        </button>
        <button type="submit" className={buttonClass()} disabled={loading} aria-busy={loading}>
          {loading ? "Menyimpan…" : "Simpan tiket"}
        </button>
      </div>
    </form>
  );
}
