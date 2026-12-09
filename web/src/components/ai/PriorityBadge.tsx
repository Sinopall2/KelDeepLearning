import { badgeClass } from "@/lib/ui";
import {
  isPrioritas,
  PRIORITAS_TAMPILAN,
  PRIORITAS_TONE,
  type Prioritas,
} from "@/types/ticket";

export function PriorityBadge({
  prioritas,
  isSaranAi = false,
  sumber,
  size = "sm",
}: {
  prioritas: string | null;
  isSaranAi?: boolean;
  sumber?: "ai" | "final" | "manual";
  size?: "sm" | "md";
}) {
  if (!prioritas || !isPrioritas(prioritas)) {
    return (
      <span className={`${badgeClass} bg-surface-muted text-ink-muted`}>Belum ditentukan</span>
    );
  }

  const prioritasValid: Prioritas = prioritas;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span
        className={`${badgeClass} ${PRIORITAS_TONE[prioritasValid]} ${
          size === "md" ? "px-2.5 py-1 text-body-sm" : ""
        }`}
        title="Prioritas dari AI hanya saran. Petugas menetapkan nilai final."
      >
        {PRIORITAS_TAMPILAN[prioritasValid]}
      </span>
      {isSaranAi ? (
        <span className={`${badgeClass} bg-surface-muted text-ink-subtle font-normal`}>
          Saran AI
        </span>
      ) : null}
      {sumber === "manual" ? (
        <span className={`${badgeClass} bg-surface-muted text-ink-muted font-normal`}>
          <span aria-hidden="true">✎</span> manual
        </span>
      ) : null}
    </span>
  );
}
