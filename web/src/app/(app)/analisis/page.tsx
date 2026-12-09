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
        actions={
          <span className="inline-flex min-h-8 items-center gap-2 self-start rounded-full border border-[#C0C7D1] bg-[#FFF1B9] px-3 text-caption font-semibold text-[#393000]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
              <path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z" strokeLinejoin="round" />
              <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" strokeLinejoin="round" />
            </svg>
            Sandbox Triase AI
          </span>
        }
      />
      <AnalysisPanel />
    </div>
  );
}
