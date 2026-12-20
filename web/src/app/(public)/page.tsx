import type { Metadata } from "next";
import Link from "next/link";

import { Icon, type IconName } from "@/components/ui/Icon";
import { getSessionUser } from "@/lib/auth";
import { buttonClass, cardClass, eyebrowClass, inputClass, labelClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Beranda",
};

export const dynamic = "force-dynamic";

const LANGKAH: Array<{ icon: IconName; judul: string; teks: string }> = [
  {
    icon: "file",
    judul: "Tulis keluhan",
    teks: "Formulir singkat: nama, kontak opsional, moda, dan teks keluhan. Tanpa akun.",
  },
  {
    icon: "ticket",
    judul: "Simpan kode & token",
    teks: "Setelah mengirim, Anda menerima kode tiket dan token acak untuk mengecek status.",
  },
  {
    icon: "search",
    judul: "Pantau penanganan",
    teks: "Cek status kapan saja. Identitas dan isi keluhan tidak ditampilkan di halaman publik.",
  },
];

const ALUR = ["Baru", "Diproses", "Selesai"] as const;

export default async function PublicHomePage() {
  const user = await getSessionUser();

  return (
    <div className="space-y-section">
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <div className="animate-rise-in">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-label-sm text-ink">
            <span className="h-2 w-2 rounded-full bg-feedback-success" aria-hidden="true" />
            Posko keluhan transportasi publik
          </span>
          <h1 className="mt-5 max-w-2xl text-display-lg-mobile text-ink sm:text-display-lg">
            Sampaikan keluhan Anda,{" "}
            <span className="bg-[linear-gradient(transparent_62%,#FCDF46_62%,#FCDF46_92%,transparent_92%)] box-decoration-clone">
              pantau penanganannya.
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-body-lg text-ink-muted">
            Portal ini menerima keluhan layanan transportasi dari warga, mulai dari KRL, bus kota,
            angkot, hingga fasilitas halte dan stasiun. Anda tidak perlu membuat akun.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/keluhan" className={buttonClass({ variant: "accent", size: "lg" })}>
              <Icon name="megaphone" size={18} />
              Sampaikan Keluhan
            </Link>
            <Link href="/cek-status" className={buttonClass({ variant: "secondary", size: "lg" })}>
              Cek Status Tiket
              <Icon name="arrowRight" size={18} />
            </Link>
          </div>
        </div>

        <div className={`${cardClass} animate-rise-in p-5 shadow-md sm:p-6`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={eyebrowClass}>Sudah melapor?</p>
              <h2 className="mt-1 text-headline-sm text-ink">Lacak status tiket Anda</h2>
            </div>
            <span
              aria-hidden="true"
              className="flex h-10 w-10 items-center justify-center rounded-md bg-surface-tint text-brand-700"
            >
              <Icon name="search" />
            </span>
          </div>
          <form action="/cek-status" method="get" className="mt-5 space-y-3">
            <div>
              <label htmlFor="beranda-kode" className={labelClass}>
                Kode tiket
              </label>
              <input
                id="beranda-kode"
                name="kode"
                required
                maxLength={40}
                autoComplete="off"
                spellCheck={false}
                placeholder="TKT-20261206-0022"
                className={`${inputClass} font-mono uppercase`}
              />
              <p className="mt-1.5 text-caption text-ink-muted">
                Token diminta di halaman berikutnya agar tidak tersimpan di alamat URL.
              </p>
            </div>
            <button type="submit" className={buttonClass({ fullWidth: true })}>
              Lanjut cek status
              <Icon name="arrowRight" size={18} />
            </button>
          </form>
          <ol
            aria-label="Alur status tiket"
            className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-label-sm text-ink-muted"
          >
            {ALUR.map((tahap, index) => (
              <li key={tahap} className="flex items-center gap-2">
                <span className="rounded-full bg-surface-tint px-2.5 py-0.5 text-brand-700">
                  {tahap}
                </span>
                {index < ALUR.length - 1 ? (
                  <Icon name="arrowRight" size={14} className="text-ink-subtle" />
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="cara-kerja">
        <p className={eyebrowClass}>Cara kerja</p>
        <h2 id="cara-kerja" className="mt-1 text-headline-md text-ink">
          Tiga langkah, tanpa akun
        </h2>
        <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {LANGKAH.map((langkah, index) => (
            <li key={langkah.judul} className={`${cardClass} p-5 sm:p-6`}>
              <div className="flex items-center justify-between">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-md bg-surface-tint text-brand-700"
                >
                  <Icon name={langkah.icon} />
                </span>
                <span className="font-mono text-mono-sm text-ink-subtle">0{index + 1}</span>
              </div>
              <h3 className="mt-4 text-headline-sm text-ink">{langkah.judul}</h3>
              <p className="mt-2 text-body-md text-ink-muted">{langkah.teks}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid grid-cols-1 items-start gap-4 md:grid-cols-[1fr_1.4fr]">
        <div className="rounded-lg border border-line bg-brand-700 p-6 text-white">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-md bg-sunbeam text-sunbeam-ink"
          >
            <Icon name="shield" />
          </span>
          <h2 className="mt-4 text-headline-sm">Untuk admin layanan</h2>
          <p className="mt-2 text-body-md text-white/80">
            Admin masuk untuk meninjau tiket, mengoreksi hasil AI, memperbarui status, dan melihat
            dashboard serta laporan.
          </p>
          <div className="mt-5">
            {user ? (
              <Link href="/dashboard" className={buttonClass({ variant: "accent" })}>
                Buka Dashboard
              </Link>
            ) : (
              <Link href="/login" className={buttonClass({ variant: "accent" })}>
                Login Admin
              </Link>
            )}
          </div>
        </div>

        <div className="flex gap-4 rounded-lg border border-sunbeam/60 bg-sunbeam-soft p-6 text-sunbeam-ink">
          <Icon name="lock" className="mt-0.5" />
          <div>
            <h2 className="text-title-md">Jangan mencantumkan data sensitif.</h2>
            <p className="mt-2 text-body-md">
              Hindari menulis NIK, nomor kartu, alamat lengkap, atau data pribadi orang lain.
              Kontak bersifat opsional dan hanya terlihat oleh admin.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
