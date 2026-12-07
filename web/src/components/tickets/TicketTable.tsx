import Link from "next/link";

import { CategoryBadge } from "@/components/ai/CategoryBadge";
import { PriorityBadge } from "@/components/ai/PriorityBadge";
import { ReviewBadge, StatusBadge } from "@/components/tickets/StatusBadge";
import { badgeClass } from "@/lib/ui";
import {
  detectRiskPattern,
  formatDateTimeShortWib,
  MODA_TAMPILAN,
  SUMBER_TAMPILAN,
  type Moda,
  type TicketListItem,
} from "@/types/ticket";

function needsReview(item: TicketListItem, threshold: number): { needed: boolean; reason: string | null } {
  if (item.status !== "BARU" || item.isReviewed) {
    return { needed: false, reason: null };
  }
  if (!item.kategoriAi) {
    return { needed: true, reason: "Klasifikasi manual: layanan AI tidak tersedia." };
  }
  if (item.confidenceKategori !== null && item.confidenceKategori < threshold) {
    return {
      needed: true,
      reason: `Confidence kategori di bawah ambang ${threshold.toFixed(2).replace(".", ",")}.`,
    };
  }
  const risk = detectRiskPattern(item.teks);
  if (risk) {
    return { needed: true, reason: `Pola rawan: ${risk}.` };
  }
  return { needed: false, reason: null };
}

function modaLabel(moda: string | null): string {
  if (!moda) {
    return "—";
  }
  return MODA_TAMPILAN[moda as Moda] ?? moda;
}

function displayKategori(item: TicketListItem): string | null {
  return item.kategoriFinal ?? item.kategoriAi;
}

function displayPrioritas(item: TicketListItem): string | null {
  return item.prioritasFinal ?? item.prioritasAi;
}

function SumberBadge({ sumber }: { sumber: string }) {
  const isWarga = sumber === "WARGA";
  const label = (SUMBER_TAMPILAN as Record<string, string>)[sumber] ?? sumber;
  return (
    <span
      className={`${badgeClass} ${
        isWarga ? "bg-brand-100 text-brand-800" : "bg-surface-muted text-ink-muted"
      }`}
    >
      {label}
    </span>
  );
}

function ReviewMarker({ item, threshold }: { item: TicketListItem; threshold: number }) {
  const review = needsReview(item, threshold);
  if (!review.needed) {
    return null;
  }
  return (
    <span className="mt-1 block">
      <ReviewBadge reason={review.reason} />
    </span>
  );
}

export function TicketTable({
  items,
  threshold,
}: {
  items: TicketListItem[];
  threshold: number;
}) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-lg border border-line bg-surface shadow-xs lg:block">
        <div className="overflow-x-auto" tabIndex={0} aria-label="Tabel daftar tiket">
          <table className="w-full border-collapse text-left text-body-sm">
            <caption className="sr-only">Daftar tiket keluhan transportasi</caption>
            <thead className="bg-surface-muted text-caption uppercase tracking-wide text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Kode</th>
                <th scope="col" className="px-4 py-3 font-semibold">Sumber</th>
                <th scope="col" className="px-4 py-3 font-semibold">Keluhan</th>
                <th scope="col" className="px-4 py-3 font-semibold">Moda</th>
                <th scope="col" className="px-4 py-3 font-semibold">Kategori final</th>
                <th scope="col" className="px-4 py-3 font-semibold">Prioritas final</th>
                <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="px-4 py-3 font-semibold">Waktu</th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => (
                <tr key={item.id} className="align-top hover:bg-surface-muted/70">
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link
                      href={`/tickets/${item.id}`}
                      className="font-mono text-caption font-semibold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
                    >
                      {item.kode}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <SumberBadge sumber={item.sumber} />
                    {item.pelaporNama ? (
                      <span className="mt-1 block text-caption text-ink-muted">
                        {item.pelaporNama}
                      </span>
                    ) : null}
                  </td>
                  <td className="max-w-md px-4 py-3">
                    <Link
                      href={`/tickets/${item.id}`}
                      className="line-clamp-2 text-ink hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
                      title={item.teks}
                    >
                      {item.teks}
                    </Link>
                    <ReviewMarker item={item} threshold={threshold} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-muted">{modaLabel(item.moda)}</td>
                  <td className="px-4 py-3">
                    <CategoryBadge kategori={displayKategori(item)} />
                  </td>
                  <td className="px-4 py-3">
                    <PriorityBadge
                      prioritas={displayPrioritas(item)}
                      isSaranAi={!item.isReviewed && Boolean(item.prioritasAi)}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-caption text-ink-muted">
                    <time dateTime={item.createdAt}>{formatDateTimeShortWib(item.createdAt)}</time>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      href={`/tickets/${item.id}`}
                      className="inline-flex min-h-8 items-center rounded-md px-2 text-caption font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
                    >
                      Buka <span aria-hidden="true">→</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ul className="space-y-3 lg:hidden">
        {items.map((item) => (
          <li key={item.id}>
            <article className="rounded-lg border border-line bg-surface p-4 shadow-xs transition-colors hover:border-brand-500">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link
                  href={`/tickets/${item.id}`}
                  className="font-mono text-caption font-semibold text-brand-700 hover:underline"
                >
                  {item.kode}
                </Link>
                <StatusBadge status={item.status} />
              </div>
              <Link href={`/tickets/${item.id}`} className="mt-2 block text-body-sm text-ink">
                <span className="line-clamp-2">{item.teks}</span>
              </Link>
              <ReviewMarker item={item} threshold={threshold} />
              <dl className="mt-3 grid grid-cols-2 gap-2 text-caption">
                <div className="col-span-2">
                  <dt className="text-ink-subtle">Sumber</dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-2 text-ink">
                    <SumberBadge sumber={item.sumber} />
                    {item.pelaporNama ? <span>{item.pelaporNama}</span> : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Kategori</dt>
                  <dd className="mt-1">
                    <CategoryBadge kategori={displayKategori(item)} />
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Prioritas</dt>
                  <dd className="mt-1">
                    <PriorityBadge
                      prioritas={displayPrioritas(item)}
                      isSaranAi={!item.isReviewed && Boolean(item.prioritasAi)}
                    />
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Moda</dt>
                  <dd className="mt-1 text-ink">{modaLabel(item.moda)}</dd>
                </div>
                <div>
                  <dt className="text-ink-subtle">Waktu</dt>
                  <dd className="mt-1 text-ink">
                    <time dateTime={item.createdAt}>{formatDateTimeShortWib(item.createdAt)}</time>
                  </dd>
                </div>
              </dl>
              <Link
                href={`/tickets/${item.id}`}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md border border-line bg-surface px-3 text-label font-medium text-brand-700 hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
              >
                Buka detail tiket
              </Link>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
