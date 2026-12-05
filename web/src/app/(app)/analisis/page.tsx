import type { Metadata } from "next";

import { AnalysisPanel } from "@/components/ai/AnalysisPanel";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  title: "Analisis Pesan AI",
};

export default function AnalisisPage() {
  return (
    <div>
      <PageHeader
        title="Analisis Pesan AI"
        description="Uji teks keluhan sebelum membuat tiket. Hasil AI bersifat saran, bukan keputusan final."
      />
      <AnalysisPanel />
    </div>
  );
}
