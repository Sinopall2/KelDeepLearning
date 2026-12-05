import type { Metadata } from "next";
import Link from "next/link";

import { CategoryBadge } from "@/components/ai/CategoryBadge";
import { PriorityBadge } from "@/components/ai/PriorityBadge";
import { StatusBadge } from "@/components/tickets/StatusBadge";
import { PageHeader } from "@/components/ui/PageHeader";
import { prisma } from "@/lib/db";
import { buttonClass } from "@/lib/ui";
import { formatDateTimeShortWib } from "@/types/ticket";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [total, baru, perluReview, diproses, selesai, terbaru] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.count({ where: { status: "BARU" } }),
    prisma.ticket.count({ where: { status: "BARU", isReviewed: false } }),
    prisma.ticket.count({ where: { status: "DIPROSES" } }),
    prisma.ticket.count({ where: { status: "SELESAI" } }),
    prisma.ticket.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        kode: true,
        teks: true,
        status: true,
        kategoriFinal: true,
        kategoriAi: true,
        prioritasFinal: true,
        prioritasAi: true,
        isReviewed: true,
        createdAt: true,
      },
    }),
  ]);

  const cards = [
    { label: "Total tiket", value: total, href: "/tickets", note: "Seluruh tiket tersimpan" },
    { label: "Tiket baru", value: baru, href: "/tickets?status=BARU", note: "Belum ditangani" },
    {
      label: "Perlu review",
      value: perluReview,
      href: "/tickets?review=needed",
      note: "Baru dan belum direview",
    },
    { label: "Diproses", value: diproses, href: "/tickets?status=DIPROSES", note: "Sedang ditangani" },
    { label: "Selesai", value: selesai, href: "/tickets?status=SELESAI", note: "Penanganan tuntas" },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Ringkasan cepat antrean tiket. Grafik tren dan distribusi lengkap akan tersedia pada modul dashboard."
        actions={
          <Link href="/tickets/new" className={buttonClass()}>
            <span aria-hidden="true">+</span> Buat tiket
          </Link>
        }
      />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="rounded-lg border border-line bg-surface p-4 shadow-xs transition-colors hover:border-brand-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2"
          >
            <dt className="text-caption font-medium text-ink-muted">{card.label}</dt>
            <dd className="mt-1 text-display font-bold tabular-nums text-ink">{card.value}</dd>
            <p className="mt-1 text-caption text-ink-subtle">{card.note}</p>
          </Link>
        ))}
      </dl>

      <section className="mt-6 rounded-lg border border-line bg-surface shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-h3 font-semibold text-ink">Tiket terbaru</h2>
          <Link
            href="/tickets"
            className="inline-flex min-h-8 items-center text-caption font-semibold text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700"
          >
            Lihat semua →
          </Link>
        </div>
        {terbaru.length === 0 ? (
          <p className="px-4 py-8 text-center text-body-sm text-ink-muted">
            Belum ada tiket. Mulai dengan membuat tiket pertama.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {terbaru.map((ticket) => (
              <li key={ticket.id}>
                <Link
                  href={`/tickets/${ticket.id}`}
                  className="flex flex-col gap-2 px-4 py-3 hover:bg-surface-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-700 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-caption font-semibold text-brand-700">
                        {ticket.kode}
                      </span>
                      <StatusBadge status={ticket.status} />
                    </div>
                    <p className="mt-1 line-clamp-1 text-body-sm text-ink">{ticket.teks}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <CategoryBadge kategori={ticket.kategoriFinal ?? ticket.kategoriAi} />
                      <PriorityBadge
                        prioritas={ticket.prioritasFinal ?? ticket.prioritasAi}
                        isSaranAi={!ticket.isReviewed && Boolean(ticket.prioritasAi)}
                      />
                    </div>
                  </div>
                  <time
                    dateTime={ticket.createdAt.toISOString()}
                    className="shrink-0 text-caption text-ink-subtle"
                  >
                    {formatDateTimeShortWib(ticket.createdAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
