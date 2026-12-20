import type { Metadata } from "next";

import { KeluhanForm } from "@/app/(public)/keluhan/keluhan-form";
import { PortalLive } from "@/components/portal/PortalLive";
import { TrackerCard } from "@/components/portal/TrackerCard";
import { getPublicPortalOverview } from "@/lib/public-ticket";

export const metadata: Metadata = {
  title: "Beranda",
};

export const dynamic = "force-dynamic";

function formatDurasi(menit: number): string {
  const bulat = Math.max(0, Math.round(menit));
  const jam = Math.floor(bulat / 60);
  const sisa = bulat % 60;
  if (jam >= 48) {
    return `${Math.round(jam / 24)} hari`;
  }
  return jam > 0 ? `${jam} jam ${sisa} menit` : `${sisa} menit`;
}

export default async function PublicHomePage() {
  const overview = await getPublicPortalOverview();
  const rataRata =
    overview.rataRataSelesaiMenit === null
      ? "Lapor tanpa akun"
      : `Rata-rata selesai ${formatDurasi(overview.rataRataSelesaiMenit)}`;

  return (
    <div className="flex flex-col gap-section">
      <section id="lapor-cepat" className="scroll-mt-24">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="flex flex-col gap-6 lg:col-span-6">
            <span className="inline-flex animate-rise-in items-center gap-2 self-start rounded-full border border-line bg-surface-tint px-3 py-1.5 text-label-sm text-brand-800">
              <span
                className="h-2.5 w-2.5 animate-pulse-soft rounded-full bg-feedback-success"
                aria-hidden="true"
              />
              <span className="tabular">Posko aktif • {rataRata}</span>
            </span>
            <h1
              className="animate-rise-in text-balance text-display-lg-mobile text-ink md:text-display-lg"
              style={{ animationDelay: "80ms" }}
            >
              Suarakan kendala transportasi publik,{" "}
              <span className="bg-[linear-gradient(transparent_62%,#FCDF46_62%,#FCDF46_92%,transparent_92%)] box-decoration-clone">
                pantau tuntasnya.
              </span>
            </h1>
            <p
              className="max-w-prose animate-rise-in text-pretty text-body-lg text-ink-muted"
              style={{ animationDelay: "160ms" }}
            >
              Bus terlambat, eskalator stasiun mati, atau layanan petugas bermasalah? Kirim laporan
              langsung ke posko tanpa membuat akun, lalu lacak penanganannya dengan kode tiket dan
              token.
            </p>
            <div className="animate-rise-in" style={{ animationDelay: "240ms" }}>
              <TrackerCard />
            </div>
          </div>

          <div className="animate-rise-in lg:col-span-6" style={{ animationDelay: "200ms" }}>
            <KeluhanForm variant="hero" />
          </div>
        </div>
      </section>

      <PortalLive aktifPerModa={overview.aktifPerModa} terbaru={overview.terbaru} />
    </div>
  );
}
