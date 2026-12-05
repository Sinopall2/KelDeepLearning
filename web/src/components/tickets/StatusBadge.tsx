import { badgeClass } from "@/lib/ui";
import { isStatus, STATUS_TAMPILAN, STATUS_TONE } from "@/types/ticket";

export function StatusBadge({ status }: { status: string }) {
  if (!isStatus(status)) {
    return <span className={`${badgeClass} bg-surface-muted text-ink-muted`}>{status}</span>;
  }
  return (
    <span className={`${badgeClass} ${STATUS_TONE[status]}`}>{STATUS_TAMPILAN[status]}</span>
  );
}

export function ReviewBadge({ reason }: { reason?: string | null }) {
  return (
    <span
      className={`${badgeClass} bg-status-review-soft text-status-review`}
      title={reason ?? "Hasil AI perlu diperiksa petugas."}
    >
      <span aria-hidden="true">⚠</span> Perlu Review
    </span>
  );
}
