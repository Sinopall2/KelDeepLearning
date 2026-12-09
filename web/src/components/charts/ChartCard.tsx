import Link from "next/link";
import { useId } from "react";
import type { ReactNode } from "react";

import { cardClass } from "@/lib/ui";

export function ChartCard({
  title,
  description,
  summary,
  action,
  children,
}: {
  title: string;
  description?: string;
  summary?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const headingId = useId();

  return (
    <section className={`${cardClass} p-5 sm:p-6`} aria-labelledby={headingId}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={headingId} className="text-h3 font-bold text-ink">
            {title}
          </h2>
          {description ? <p className="mt-1 text-body-sm text-ink-muted">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      {summary ? <p className="mt-2 text-caption text-ink-subtle">{summary}</p> : null}
      <div className="mt-5 h-[260px] w-full">{children}</div>
    </section>
  );
}
