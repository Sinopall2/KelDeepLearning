import { Icon } from "@/components/ui/Icon";

/** Logo laporIN!: ikon megafon di kotak kuning (sunbeam) + wordmark. */
export function BrandMark({
  subtitle,
  size = "md",
}: {
  subtitle?: string;
  size?: "sm" | "md";
}) {
  const box = size === "sm" ? "h-9 w-9" : "h-10 w-10";
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`flex ${box} items-center justify-center rounded-md border border-line-strong bg-sunbeam text-sunbeam-ink`}
      >
        <Icon name="megaphone" size={20} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-headline-sm font-extrabold text-brand-700">laporIN!</span>
        {subtitle ? (
          <span className="mt-1 hidden text-label-sm text-ink-muted min-[400px]:block">{subtitle}</span>
        ) : null}
      </span>
    </span>
  );
}
