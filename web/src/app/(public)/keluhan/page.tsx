import type { Metadata } from "next";

import { KeluhanForm } from "@/app/(public)/keluhan/keluhan-form";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Sampaikan Keluhan",
};

export default function KeluhanPage() {
  return (
    <div>
      <PageHeader
        title="Sampaikan Keluhan"
        description="Isi formulir berikut untuk mengirim keluhan layanan transportasi. Tidak perlu membuat akun."
        backHref="/"
        backLabel="Kembali ke beranda"
      />
      <KeluhanForm />
    </div>
  );
}
