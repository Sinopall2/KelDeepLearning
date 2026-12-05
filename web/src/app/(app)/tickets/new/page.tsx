import type { Metadata } from "next";

import { NewTicketForm } from "@/app/(app)/tickets/new/new-ticket-form";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Buat Tiket",
};

export default function NewTicketPage() {
  return (
    <div>
      <PageHeader
        title="Buat Tiket Baru"
        description="Catat keluhan pelanggan secara lengkap. Nilai final kategori dan prioritas ditetapkan petugas di halaman detail."
        backHref="/tickets"
        backLabel="Kembali ke daftar tiket"
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <NewTicketForm />
        </div>
        <aside className="space-y-4">
          <div className="rounded-lg border border-line bg-surface p-4 shadow-xs">
            <h2 className="text-h3 font-semibold text-ink">Panduan singkat</h2>
            <ul className="mt-2 list-inside list-disc space-y-1.5 text-body-sm text-ink-muted">
              <li>Tulis kejadian, lokasi, waktu, dan dampak keluhan.</li>
              <li>Hindari menuliskan data pribadi sungguhan.</li>
              <li>Pilih moda transportasi bila diketahui.</li>
              <li>Panjang teks 10–2000 karakter.</li>
            </ul>
          </div>
          <div className="rounded-lg border border-line bg-surface-muted p-4 text-body-sm text-ink-muted">
            <p className="font-semibold text-ink">Tentang hasil AI</p>
            <p className="mt-1">
              Hasil klasifikasi AI ditampilkan di halaman detail bila tersedia. Prioritas AI hanya
              saran dan tidak pernah menjadi nilai final tanpa persetujuan petugas.
            </p>
            <p className="mt-2">
              Bila layanan AI tidak tersedia, tiket tetap tersimpan dan dapat diklasifikasi manual.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
