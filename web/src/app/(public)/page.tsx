import type { Metadata } from "next";
import Link from "next/link";

import { getSessionUser } from "@/lib/auth";
import { buttonClass, cardClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Beranda",
};

export const dynamic = "force-dynamic";

export default async function PublicHomePage() {
  const user = await getSessionUser();

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-line bg-surface p-6 shadow-xs sm:p-10">
        <p className="text-caption font-semibold uppercase tracking-wide text-brand-700">
          Layanan Keluhan Transportasi
        </p>
        <h1 className="mt-3 max-w-2xl text-h1 font-semibold tracking-tight text-ink sm:text-3xl">
          Sampaikan keluhan Anda, pantau penanganannya.
        </h1>
        <p className="mt-3 max-w-2xl text-body-sm text-ink-muted sm:text-body">
          Portal ini menerima keluhan layanan transportasi dari warga. Anda tidak perlu membuat
          akun. Setelah mengirim, simpan kode tiket dan token untuk mengecek status penanganan.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link href="/keluhan" className={buttonClass({ size: "lg" })}>
            Sampaikan Keluhan
          </Link>
          <Link href="/cek-status" className={buttonClass({ variant: "secondary", size: "lg" })}>
            Cek Status Tiket
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={`${cardClass} p-5 sm:p-6`}>
          <h2 className="text-h2 font-semibold text-ink">Untuk Warga</h2>
          <p className="mt-2 text-body-sm text-ink-muted">
            Kirim keluhan tanpa login, lalu cek status dengan kode tiket dan token. Identitas dan
            isi keluhan Anda tidak ditampilkan di halaman publik.
          </p>
          <ul className="mt-4 space-y-2 text-body-sm text-ink-muted">
            <li className="flex gap-2">
              <span aria-hidden="true" className="text-brand-700">•</span>
              Formulir singkat: nama, kontak opsional, moda, dan teks keluhan.
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true" className="text-brand-700">•</span>
              Dapatkan kode tiket dan token acak setelah mengirim.
            </li>
            <li className="flex gap-2">
              <span aria-hidden="true" className="text-brand-700">•</span>
              Cek status kapan saja tanpa akun.
            </li>
          </ul>
        </div>

        <div className={`${cardClass} p-5 sm:p-6`}>
          <h2 className="text-h2 font-semibold text-ink">Untuk Admin Layanan</h2>
          <p className="mt-2 text-body-sm text-ink-muted">
            Admin masuk untuk meninjau tiket, mengoreksi hasil AI, memperbarui status, dan melihat
            dashboard serta laporan.
          </p>
          <div className="mt-4">
            {user ? (
              <Link href="/dashboard" className={buttonClass({ variant: "secondary" })}>
                Buka Dashboard
              </Link>
            ) : (
              <Link href="/login" className={buttonClass({ variant: "secondary" })}>
                Login Admin
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-surface-muted p-4 text-body-sm text-ink-muted">
        <strong className="font-semibold text-ink">Jangan mencantumkan data sensitif.</strong>{" "}
        Hindari menulis NIK, nomor kartu, alamat lengkap, atau data pribadi orang lain. Kontak
        bersifat opsional dan hanya terlihat oleh admin.
      </section>
    </div>
  );
}
