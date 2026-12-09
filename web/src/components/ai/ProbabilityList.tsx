import { formatConfidence } from "@/lib/rules";
import {
  isKategori,
  isPrioritas,
  KATEGORI_TAMPILAN,
  PRIORITAS_TAMPILAN,
  type Kategori,
  type Prioritas,
} from "@/types/ticket";

function displayLabel(key: string): string {
  if (isKategori(key)) {
    return KATEGORI_TAMPILAN[key as Kategori];
  }
  if (isPrioritas(key)) {
    return PRIORITAS_TAMPILAN[key as Prioritas];
  }
  return key;
}

export function ProbabilityList({
  title,
  probabilities,
  prediksi,
}: {
  title: string;
  probabilities: Record<string, number> | null;
  prediksi: string | null;
}) {
  if (!probabilities || Object.keys(probabilities).length === 0) {
    return null;
  }

  const sorted = Object.entries(probabilities).sort((a, b) => b[1] - a[1]);

  return (
    <details className="group rounded-md border border-line bg-surface">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-body-sm font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700">
        {title}
        <span aria-hidden="true" className="text-ink-subtle transition-transform group-open:rotate-180">
          ▾
        </span>
      </summary>
      <ul className="space-y-2 border-t border-line px-3 py-3">
        {sorted.map(([key, value]) => {
          const percent = Math.round(value * 100);
          const isPrediction = key === prediksi;
          return (
            <li key={key} className="text-caption">
              <div className="flex items-center justify-between gap-2">
                <span className={isPrediction ? "font-semibold text-ink" : "text-ink-muted"}>
                  {displayLabel(key)}
                  {isPrediction ? (
                    <span className="ml-1.5 inline-flex items-center gap-0.5 text-feedback-success">
                      <span aria-hidden="true">✓</span>
                      <span className="font-normal">prediksi</span>
                    </span>
                  ) : null}
                </span>
                <span className="font-mono tabular-nums text-ink-muted">
                  {value < 0.005 ? "< 0,01" : formatConfidence(value)}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className={`h-full rounded-full ${isPrediction ? "bg-brand-600" : "bg-slate-300"}`}
                  style={{ width: `${Math.max(percent, 1)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
