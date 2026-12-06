import { formatDateTimeWib, isPrioritas, isStatus, PRIORITAS_TAMPILAN, STATUS_TAMPILAN, type Status } from "@/types/ticket";

export interface TimelineEvent {
  id: string;
  tipe: string;
  nilaiLama: string | null;
  nilaiBaru: string | null;
  catatan: string | null;
  metadata: string | null;
  createdAt: string;
  actorNama: string | null;
  actorPeran: string | null;
}

function displayValue(value: string | null, tipe: string, metadata: string | null): string {
  if (!value) {
    return "—";
  }
  if (tipe === "STATUS" && isStatus(value)) {
    return STATUS_TAMPILAN[value];
  }
  if (tipe === "KOREKSI") {
    let field: string | null = null;
    if (metadata) {
      try {
        const parsed = JSON.parse(metadata) as { field?: string };
        field = parsed.field ?? null;
      } catch {
        field = null;
      }
    }
    if (field === "prioritas" && isPrioritas(value)) {
      return PRIORITAS_TAMPILAN[value];
    }
    return value
      .toLowerCase()
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
  return value;
}

const TIPE_LABEL: Record<string, string> = {
  DIBUAT: "Tiket dibuat",
  REVIEW: "Review petugas",
  KOREKSI: "Koreksi nilai",
  STATUS: "Perubahan status",
  CATATAN: "Catatan penanganan",
  ANALISIS_ULANG: "Analisis ulang AI",
};

const TIPE_DOT: Record<string, string> = {
  DIBUAT: "bg-brand-600",
  REVIEW: "bg-feedback-success",
  KOREKSI: "bg-feedback-warning",
  STATUS: "bg-status-diproses",
  CATATAN: "bg-ink-subtle",
  ANALISIS_ULANG: "bg-brand-500",
};

export function TicketTimeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return (
      <section className="rounded-lg border border-line bg-surface p-4 shadow-xs">
        <h2 className="text-h3 font-semibold text-ink">Riwayat</h2>
        <p className="mt-1 text-body-sm text-ink-muted">Belum ada riwayat perubahan.</p>
      </section>
    );
  }

  return (
    <section className="rounded-lg border border-line bg-surface p-4 shadow-xs sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-h3 font-semibold text-ink">Riwayat</h2>
        <span className="text-caption text-ink-subtle">{events.length} entri</span>
      </div>

      <ol role="list" className="mt-4 space-y-4">
        {events.map((event) => {
          const actor = event.actorNama ?? "Sistem";
          const isStatusEvent = event.tipe === "STATUS";
          return (
            <li key={event.id} className="relative flex gap-3">
              <span
                aria-hidden="true"
                className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${TIPE_DOT[event.tipe] ?? "bg-ink-subtle"}`}
              />
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <p className="text-body-sm font-semibold text-ink">
                    {TIPE_LABEL[event.tipe] ?? event.tipe}
                  </p>
                  <time dateTime={event.createdAt} className="text-caption text-ink-subtle">
                    {formatDateTimeWib(event.createdAt)}
                  </time>
                </div>
                <p className="mt-0.5 text-caption text-ink-muted">
                  oleh {actor}
                  {event.actorPeran ? ` · ${
                    event.actorPeran === "admin" ? "Admin" : "Petugas"
                  }` : ""}
                </p>

                {event.nilaiLama || event.nilaiBaru ? (
                  <p className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 rounded-md bg-surface-muted px-2 py-1 text-caption text-ink">
                    <span>{displayValue(event.nilaiLama, event.tipe, event.metadata)}</span>
                    <span aria-hidden="true">→</span>
                    <span className="font-semibold">{displayValue(event.nilaiBaru, event.tipe, event.metadata)}</span>
                  </p>
                ) : null}

                {event.catatan ? (
                  <p className="mt-1.5 whitespace-pre-line text-body-sm text-ink-muted">
                    {event.catatan}
                  </p>
                ) : null}

                {isStatusEvent && event.nilaiBaru && isStatus(event.nilaiBaru) ? (
                  <p className="mt-1 text-caption text-ink-subtle">
                    Status kini {STATUS_TAMPILAN[event.nilaiBaru as Status]}.
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
