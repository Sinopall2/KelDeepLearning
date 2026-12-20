"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Icon } from "@/components/ui/Icon";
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

/**
 * Topik hanya membantu warga menulis (mengganti contoh teks). Topik tidak dikirim:
 * kategori tetap ditentukan model AI lalu diverifikasi admin.
 */
const TOPIK = [
  {
    label: "Ketepatan Waktu",
    contoh: "Bus yang saya tunggu di halte terlambat lebih dari satu jam tanpa penjelasan.",
  },
  {
    label: "Fasilitas",
    contoh: "Eskalator menuju peron stasiun mati sejak pagi sehingga penumpang lansia kesulitan.",
  },
  {
    label: "Kenyamanan",
    contoh: "Ventilasi di dalam angkot sangat buruk dan penumpang berdesakan.",
  },
  {
    label: "Pelayanan Petugas",
    contoh: "Petugas loket menolak membantu penumpang difabel yang meminta informasi.",
  },
  {
    label: "Keamanan",
    contoh: "Lampu di area tunggu halte mati pada malam hari sehingga terasa tidak aman.",
  },
  {
    label: "Informasi Layanan",
    contoh: "Papan informasi jadwal di stasiun tidak menyala sehingga penumpang bingung.",
  },
] as const;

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

function gabungTeks(teks: string, lokasi: string): string {
  const isi = teks.trim();
  const tempat = lokasi.trim();
  return tempat ? `${isi} Lokasi: ${tempat}.` : isi;
}

/**
 * Formulir keluhan warga.
 * - `hero`: kartu "Buat laporan keluhan" di beranda.
 * - `page`: halaman /keluhan (judul halaman sudah ada, ada tombol Batal).
 */
export function KeluhanForm({ variant = "page" }: { variant?: "hero" | "page" }) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [kontak, setKontak] = useState("");
  const [moda, setModa] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [teks, setTeks] = useState("");
  const [topik, setTopik] = useState<number | null>(null);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SuccessResult | null>(null);
  const [copied, setCopied] = useState(false);

  const teksKirim = gabungTeks(teks, lokasi);
  const contoh =
    topik === null
      ? "Ceritakan kejadian, waktu, dan dampaknya agar petugas dapat segera menindaklanjuti."
      : `Contoh: ${TOPIK[topik].contoh}`;

  function fieldError(path: string): string | null {
    return errors.find((item) => item.path === path)?.message ?? null;
  }

  function resetForNewReport() {
    setNama("");
    setKontak("");
    setModa("");
    setLokasi("");
    setTeks("");
    setTopik(null);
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
      setErrors([{ path: "teks", message: `Kronologi keluhan minimal ${MIN_TEKS} karakter.` }]);
      document.getElementById("keluhan-teks")?.focus();
      return;
    }
    if (teksKirim.length > MAX_TEKS) {
      setErrors([
        {
          path: "teks",
          message: `Kronologi dan lokasi maksimal ${MAX_TEKS} karakter bersama-sama.`,
        },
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
          teks: teksKirim,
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
      // Muat ulang data server agar feed "Laporan warga terbaru" langsung memuat laporan ini.
      router.refresh();
    } catch {
      setFormError("Tidak dapat menghubungi server. Isian Anda belum hilang; coba lagi.");
      setLoading(false);
    }
  }

  const cardClass =
    "rounded-lg border border-line bg-surface p-5 shadow-sm sm:p-8";

  if (result) {
    return (
      <div className={`${cardClass} animate-rise-in`}>
        <div className="flex items-center gap-3 rounded-md bg-feedback-success-soft p-4 text-status-selesai">
          <Icon name="checkCircle" size={22} />
          <h2 className="text-headline-sm">Keluhan berhasil dikirim</h2>
        </div>
        <p className="mt-3 text-body-md text-ink-muted">{result.message}</p>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-label-sm uppercase tracking-[0.14em] text-ink-muted">Kode tiket</dt>
            <dd className="mt-1">
              <code className="inline-block rounded-md border border-line bg-surface-tint px-3 py-1.5 font-mono text-label text-brand-700">
                {result.kode}
              </code>
            </dd>
          </div>
          <div>
            <dt className="text-label-sm uppercase tracking-[0.14em] text-ink-muted">
              Token status
            </dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2">
              <code className="inline-block max-w-full break-all rounded-md border border-line bg-surface-tint px-3 py-1.5 font-mono text-label text-ink">
                {result.token}
              </code>
              <button
                type="button"
                onClick={copyToken}
                className={buttonClass({ variant: "secondary", size: "sm" })}
              >
                <Icon name={copied ? "check" : "file"} size={16} />
                {copied ? "Tersalin" : "Salin token"}
              </button>
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex gap-3 rounded-md border border-sunbeam/60 bg-sunbeam-soft px-4 py-3 text-body-sm text-sunbeam-ink">
          <Icon name="lock" size={18} className="mt-0.5" />
          <p>
            Simpan kode dan token ini. Token hanya ditampilkan sekali dan tidak dimasukkan ke
            tautan. Tanpa token, status tiket tidak dapat dibuka.
          </p>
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

  const chip =
    "inline-flex min-h-8 items-center rounded-full border px-3 py-1.5 text-label-sm transition-[background-color,color,transform] duration-140 ease-standard active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2";

  return (
    <form onSubmit={handleSubmit} className={cardClass} noValidate>
      {variant === "hero" ? (
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-headline-md text-ink">Buat laporan keluhan</h2>
            <p className="mt-1 text-body-md text-ink-muted">
              Langsung masuk ke antrean posko transportasi. Tanpa akun.
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-tint text-brand-700"
          >
            <Icon name="file" size={22} />
          </span>
        </div>
      ) : null}

      {formError ? (
        <p
          role="alert"
          className="mb-4 rounded-md border border-feedback-danger/30 bg-feedback-danger-soft px-3 py-2 text-body-sm text-feedback-danger"
        >
          {formError}
        </p>
      ) : null}

      <div className="flex flex-col gap-5">
        <fieldset>
          <legend className={labelClass}>Topik keluhan (opsional)</legend>
          <div className="flex flex-wrap gap-2">
            {TOPIK.map((item, index) => {
              const active = topik === index;
              return (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTopik(active ? null : index)}
                  className={`${chip} ${
                    active
                      ? "border-brand-700 bg-brand-700 text-white"
                      : "border-line bg-surface-muted text-ink hover:bg-surface-tint"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className={helpTextClass}>
            Hanya membantu menulis. Kategori final ditentukan AI lalu diperiksa admin.
          </p>
        </fieldset>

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
              Hanya terlihat oleh admin.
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

        <div>
          <label htmlFor="keluhan-lokasi" className={labelClass}>
            Lokasi, rute, atau nomor kendaraan (opsional)
          </label>
          <input
            id="keluhan-lokasi"
            name="lokasi"
            maxLength={120}
            value={lokasi}
            onChange={(event) => setLokasi(event.target.value)}
            className={inputClass}
            placeholder="Contoh: Halte Harmoni / Koridor 1"
          />
        </div>

        <div>
          <label htmlFor="keluhan-teks" className={labelClass}>
            Ceritakan kronologi singkat <span className="text-feedback-danger">*</span>
          </label>
          <textarea
            id="keluhan-teks"
            name="teks"
            required
            maxLength={MAX_TEKS}
            rows={4}
            value={teks}
            onChange={(event) => setTeks(event.target.value)}
            className={textareaClass}
            placeholder={contoh}
            aria-invalid={fieldError("teks") ? true : undefined}
            aria-describedby="keluhan-teks-help keluhan-teks-count"
          />
          <div className="flex items-start justify-between gap-3">
            <p id="keluhan-teks-help" className={helpTextClass}>
              Minimal {MIN_TEKS} karakter. Jangan cantumkan NIK, nomor kartu, atau alamat lengkap.
            </p>
            <p
              id="keluhan-teks-count"
              className={`mt-1.5 shrink-0 font-mono text-caption tabular-nums ${
                teksKirim.length > MAX_TEKS ? "text-feedback-danger" : "text-ink-subtle"
              }`}
            >
              {teksKirim.length}/{MAX_TEKS}
            </p>
          </div>
          {fieldError("teks") ? (
            <p className={errorTextClass} role="alert">{fieldError("teks")}</p>
          ) : null}
        </div>

        <div>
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

      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-body-md text-ink-muted">
          Kode tiket &amp; token dibuat otomatis
        </span>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          {variant === "page" ? (
            <Link href="/" className={buttonClass({ variant: "secondary" })}>
              Batal
            </Link>
          ) : null}
          <button
            type="submit"
            className={buttonClass({ size: "lg" })}
            disabled={loading}
            aria-busy={loading}
          >
            <Icon name="send" size={18} />
            {loading ? "Mengirim…" : "Kirim laporan"}
          </button>
        </div>
      </div>
    </form>
  );
}
