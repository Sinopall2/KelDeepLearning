export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <div>
        <p className="text-sm font-medium text-brand-700">Tahap 5 · System Engineer</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">
          AI Customer Service &amp; Ticket Management
        </h1>
        <p className="mt-3 max-w-prose text-body text-ink-muted">
          Fondasi web, database tiket, dan integrasi layanan IndoBERT sudah disiapkan.
          Halaman operasional akan dibangun pada fase berikutnya.
        </p>
      </div>

      <div className="rounded-lg border border-line bg-surface p-5 shadow-xs">
        <h2 className="text-lg font-semibold text-ink">Status integrasi</h2>
        <ul className="mt-3 space-y-2 text-sm text-ink-muted">
          <li>
            <span className="font-medium text-ink">Database:</span> Prisma + SQLite, seed
            data demo.
          </li>
          <li>
            <span className="font-medium text-ink">Service AI:</span> FastAPI IndoBERT dengan
            fallback mock dan penanda <code className="font-mono text-xs">is_mock</code>.
          </li>
          <li>
            <span className="font-medium text-ink">Endpoint web:</span>{" "}
            <code className="font-mono text-xs">POST /api/ai/analyze</code>.
          </li>
        </ul>
      </div>

      <p className="text-sm text-ink-subtle">
        Prioritas AI hanya saran. Petugas selalu dapat mengoreksi kategori dan prioritas.
      </p>
    </main>
  );
}
