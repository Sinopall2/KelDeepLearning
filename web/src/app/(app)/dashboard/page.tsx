import type { Metadata } from "next";
import Link from "next/link";

import { DashboardContent } from "@/components/dashboard/DashboardContent";
import { PageHeader } from "@/components/ui/PageHeader";
import { buttonClass } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Ringkasan cepat antrean tiket, distribusi kategori dan prioritas, tren tiket per hari, serta tiket prioritas tinggi."
        actions={
          <Link href="/tickets/new" className={buttonClass()}>
            <span aria-hidden="true">+</span> Buat tiket
          </Link>
        }
      />
      <DashboardContent />
    </div>
  );
}
