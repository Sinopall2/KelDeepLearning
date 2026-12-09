import Link from "next/link";

import { Alert } from "@/components/ui/Alert";
import { formatConfidence } from "@/lib/rules";

export function ReviewAlert({
  reasons,
  threshold,
  correctionHref,
}: {
  reasons: string[];
  threshold: number;
  correctionHref?: string;
}) {
  if (reasons.length === 0) {
    return null;
  }

  return (
    <Alert
      tone="warning"
      title="Perlu review"
      action={
        correctionHref ? (
          <Link
            href={correctionHref}
            className="inline-flex min-h-8 items-center rounded-md border border-feedback-warning/40 bg-surface px-3 py-1.5 text-caption font-semibold text-feedback-warning hover:bg-feedback-warning-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
          >
            Koreksi sekarang
          </Link>
        ) : null
      }
    >
      <ul className="list-inside list-disc space-y-1">
        {reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      <p className="mt-2 text-caption">
        Ambang confidence kategori aktif: <strong>{formatConfidence(threshold)}</strong>.
      </p>
    </Alert>
  );
}

export function RiskPatternHint({ phrase }: { phrase: string | null }) {
  if (!phrase) {
    return null;
  }
  return (
    <Alert tone="info" title="Pola rawan salah klasifikasi">
      Teks mengandung frasa <strong>“{phrase}”</strong>. Pola ini sering salah diklasifikasi oleh
      model. Periksa kembali kategori sebelum memproses tiket.
    </Alert>
  );
}
