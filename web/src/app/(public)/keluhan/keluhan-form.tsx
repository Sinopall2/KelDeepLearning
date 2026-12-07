"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import {
  buttonClass,
  errorTextClass,
  helpTextClass,
  inputClass,
  labelClass,
  selectClass,
  textareaClass,
} from "@/lib/ui";
import { MODA_LABELS, MODA_TAMPILAN } from "@/types/ticket";

const MIN_TEKS = 20;
const MAX_TEKS = 1000;

interface FieldError {
  path: string;
  message: string;
}

interface ApiErrorResponse {
  error?: {
    message?: string;
    fields?: FieldError[];
  };
}

interface SuccessResult {
  kode: string;
  token: string;
  message: string;
}

export function KeluhanForm() {
  const [nama, setNama] = useState("");
  const [kontak, setKontak] = useState("");
  const [moda, setModa] = useState("");
  const [teks, setTeks] = useState("");
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SuccessResult | null>(null);
  const [copied, setCopied] = useState(false);

  function fieldError(path: string): string | null {
    return errors.find((item) => item.path === path)?.message ?? null;
  }

  function resetForNewReport() {
    setNama("");
    setKontak("");
    setModa("");
    setTeks("");
    setWebsite("");
    setErrors([]);
    setFormError(null);
    setResult(null);
    setCopied(false);
  }

  async function copyToken() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.token);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    setFormError(null);

    if (nama.trim().length < 2) {
      setErrors([{ path: "nama", message: "Nama wajib diisi, minimal 2 karakter." }]);
      document.getElementById("keluhan-nama")?.focus();
      return;
    }
    if (teks.trim().length < MIN_TEKS) {
      setErrors([
        { path: "teks", message: `Teks keluhan minimal ${MIN_TEKS} karakter.` },
      ]);
      document.getElementById("keluhan-teks")?.focus();
      return;
    }
    if (teks.trim().length > MAX_TEKS) {
      setErrors([
        { path: "teks", message: `Teks keluhan maksimal ${MAX_TEKS} karakter.` },
      ]);
      document.getElementById("keluhan-teks")?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/public/keluhan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: nama.trim(),
          kontak: kontak.trim() || undefined,
          moda: moda || undefined,
          teks: teks.trim(),
          website,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | (SuccessResult & Partial<ApiErrorResponse>)
        | ApiErrorResponse
        | null;

      if (!response.ok) {
        const errorPayload = payload as ApiErrorResponse | null;
        setFormError(
          errorPayload?.error?.message ?? "Keluhan gagal dikirim. Silakan coba lagi.",
        );
        setErrors(errorPayload?.error?.fields ?? []);
        setLoading(false);
        const firstPath = errorPayload?.error?.fields?.[0]?.path;
        if (firstPath) {
          document.getElementById(`keluhan-${firstPath}`)?.focus();
        }
        return;
      }

      const success = payload as SuccessResult;
      if (!success?.kode || !success?.token) {
        setFormError("Keluhan gagal dikirim. Silakan coba lagi.");
        setLoading(false);
        return;
      }
      setResult(success);
      setLoading(false);
    } catch {
      setFormError("Tidak dapat menghubungi server. Isian Anda belum hilang; coba lagi.");
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="rounded-lg border border-feedback-success/30 bg-feedback-success-soft p-5 sm:p-6">
        <h2 className="text-h2 font-semibold text-ink">Keluhan berhasil dikirim</h2>
        <p className="mt-1 text-body-sm text-ink-muted">{result.message}</p>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-caption font-semibold uppercase tracking-wide text-ink-muted">
              Kode tiket
            </dt>
            <dd className="mt-1">
              <code className="inline-block rounded-md border border-line bg-surface px-3 py-1.5 font-mono text-label text-ink">
                {result.kode}
              </code>
            </dd>
          </div>
          <div>
            <dt className="text-caption font-semibold uppercase tracking-wide text-ink-muted">
              Token status
            </dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2">
              <code className="inline-block max-w-full break-all rounded-md border border-line bg-surface px-3 py-1.5 font-mono text-label text-ink">
                {result.token}
              </code>
              <button
                type="button"
                onClick={copyToken}
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                {copied ? "Tersalin" : "Salin token"}
              </button>
            </dd>
          </div>
        </dl>

        <div className="mt-5 rounded-md border border-line bg-surface px-3 py-2 text-caption text-ink-muted">
          Simpan kode dan token ini. Token hanya ditampilkan sekali dan tidak dimasukkan ke
          tautan. Tanpa token, status tiket tidak dapat dibuka.
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Link
            href={`/cek-status?kode=${encodeURIComponent(result.kode)}`}
            className={buttonClass()}
          >
            Cek status tiket
          </Link>
          <button
            type="button"
            onClick={resetForNewReport}
            className={buttonClass({ variant: "secondary" })}
          >
            Kirim keluhan lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-6"
      noValidate
    >
      {formError ? (
        <p
          role="alert"
          className="mb-4 rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger"
        >
          {formError}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="keluhan-nama" className={labelClass}>
            Nama <span className="text-feedback-danger">*</span>
          </label>
          <input
            id="keluhan-nama"
            name="nama"
            required
            maxLength={80}
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            className={inputClass}
            placeholder="Nama Anda"
            autoComplete="name"
            aria-invalid={fieldError("nama") ? true : undefined}
            aria-describedby="keluhan-nama-help"
          />
          <p id="keluhan-nama-help" className={helpTextClass}>
            Nama hanya terlihat oleh admin, tidak ditampilkan di cek status.
          </p>
          {fieldError("nama") ? (
            <p className={errorTextClass} role="alert">{fieldError("nama")}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="keluhan-kontak" className={labelClass}>
            Kontak (opsional)
          </label>
          <input
            id="keluhan-kontak"
            name="kontak"
            maxLength={120}
            value={kontak}
            onChange={(event) => setKontak(event.target.value)}
            className={inputClass}
            placeholder="Email atau nomor telepon"
            autoComplete="email"
            aria-invalid={fieldError("kontak") ? true : undefined}
          />
          <p className={helpTextClass}>Dipakai admin bila perlu menghubungi Anda.</p>
          {fieldError("kontak") ? (
            <p className={errorTextClass} role="alert">{fieldError("kontak")}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="keluhan-moda" className={labelClass}>
          Moda transportasi
        </label>
        <select
          id="keluhan-moda"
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
        {fieldError("moda") ? (
          <p className={errorTextClass} role="alert">{fieldError("moda")}</p>
        ) : null}
      </div>

      <div className="mt-5">
        <label htmlFor="keluhan-teks" className={labelClass}>
          Teks keluhan <span className="text-feedback-danger">*</span>
        </label>
        <textarea
          id="keluhan-teks"
          name="teks"
          required
          maxLength={MAX_TEKS}
          value={teks}
          onChange={(event) => setTeks(event.target.value)}
          className={textareaClass}
          placeholder="Ceritakan kejadian, lokasi, waktu, dan dampaknya. Contoh: Bus yang saya tunggu di halte terlambat lebih dari satu jam tanpa penjelasan."
          aria-invalid={fieldError("teks") ? true : undefined}
          aria-describedby="keluhan-teks-help keluhan-teks-count"
        />
        <div className="flex items-start justify-between gap-3">
          <p id="keluhan-teks-help" className={helpTextClass}>
            Minimal {MIN_TEKS} karakter, maksimal {MAX_TEKS} karakter. Jangan mencantumkan data
            sensitif seperti NIK, nomor kartu, atau alamat lengkap.
          </p>
          <p
            id="keluhan-teks-count"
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

      {/* Honeypot anti-bot: disembunyikan dari pengguna dan pembaca layar. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="keluhan-website">Website</label>
        <input
          id="keluhan-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Link href="/" className={buttonClass({ variant: "secondary" })}>
          Batal
        </Link>
        <button type="submit" className={buttonClass()} disabled={loading} aria-busy={loading}>
          {loading ? "Mengirim…" : "Kirim keluhan"}
        </button>
      </div>
    </form>
  );
}
