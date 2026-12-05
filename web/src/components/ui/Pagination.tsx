import Link from "next/link";

function pageWindow(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 3) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
  }
  if (current >= total - 2) {
    pages.add(total - 1);
    pages.add(total - 2);
    pages.add(total - 3);
  }
  const sorted = Array.from(pages)
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);

  const result: Array<number | "ellipsis"> = [];
  for (const page of sorted) {
    const previous = result[result.length - 1];
    if (typeof previous === "number" && page - previous > 1) {
      result.push("ellipsis");
    }
    result.push(page);
  }
  return result;
}

export function Pagination({
  page,
  totalPages,
  total,
  perPage,
  query,
}: {
  page: number;
  totalPages: number;
  total: number;
  perPage: number;
  query: string;
}) {
  if (total === 0) {
    return null;
  }

  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);

  function href(target: number): string {
    const params = new URLSearchParams(query);
    if (target <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(target));
    }
    const result = params.toString();
    return result ? `/tickets?${result}` : "/tickets";
  }

  const linkClass =
    "inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border border-line bg-surface px-2 text-caption font-medium text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2";

  return (
    <nav
      aria-label="Navigasi halaman tiket"
      className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-caption text-ink-muted" aria-live="polite">
        Menampilkan {start}–{end} dari {total} tiket
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        {page > 1 ? (
          <Link href={href(page - 1)} className={linkClass} rel="prev">
            <span aria-hidden="true">←</span>
            <span className="sr-only">Sebelumnya</span>
          </Link>
        ) : (
          <span className={`${linkClass} pointer-events-none opacity-40`} aria-hidden="true">
            ←
          </span>
        )}

        {pageWindow(page, totalPages).map((entry, index) =>
          entry === "ellipsis" ? (
            <span key={`ellipsis-${index}`} className="px-1 text-caption text-ink-subtle" aria-hidden="true">
              …
            </span>
          ) : (
            <Link
              key={entry}
              href={href(entry)}
              aria-current={entry === page ? "page" : undefined}
              className={
                entry === page
                  ? "inline-flex min-h-9 min-w-9 items-center justify-center rounded-md bg-brand-700 px-2 text-caption font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
                  : linkClass
              }
            >
              {entry}
            </Link>
          ),
        )}

        {page < totalPages ? (
          <Link href={href(page + 1)} className={linkClass} rel="next">
            <span aria-hidden="true">→</span>
            <span className="sr-only">Berikutnya</span>
          </Link>
        ) : (
          <span className={`${linkClass} pointer-events-none opacity-40`} aria-hidden="true">
            →
          </span>
        )}
      </div>
    </nav>
  );
}
