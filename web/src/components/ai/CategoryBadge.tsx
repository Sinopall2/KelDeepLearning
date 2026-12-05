import { badgeClass } from "@/lib/ui";
import {
  isKategori,
  KATEGORI_TAMPILAN,
  KATEGORI_TONE,
  type Kategori,
} from "@/types/ticket";

export function CategoryBadge({
  kategori,
  sumber,
  size = "sm",
}: {
  kategori: string | null;
  sumber?: "ai" | "manual" | "final";
  size?: "sm" | "md";
}) {
  if (!kategori || !isKategori(kategori)) {
    return (
      <span className={`${badgeClass} bg-surface-muted text-ink-muted`}>
        Belum diklasifikasi
      </span>
    );
  }

  const kategoriValid: Kategori = kategori;
  return (
    <span
      className={`${badgeClass} ${KATEGORI_TONE[kategoriValid]} ${
        size === "md" ? "px-2.5 py-1 text-body-sm" : ""
      }`}
    >
      {KATEGORI_TAMPILAN[kategoriValid]}
      {sumber === "manual" ? (
        <span className="inline-flex items-center gap-0.5 font-normal opacity-80">
          <span aria-hidden="true">✎</span> manual
        </span>
      ) : null}
    </span>
  );
}
