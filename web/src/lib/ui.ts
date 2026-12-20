export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-600 active:bg-brand-800 shadow-sm",
  accent:
    "bg-sunbeam text-sunbeam-ink hover:bg-[#F3D43A] active:bg-[#E8C92E] shadow-sm",
  secondary:
    "border border-line-strong bg-surface text-ink hover:bg-surface-tint active:bg-surface-high",
  ghost: "text-ink-muted hover:bg-surface-tint hover:text-ink",
  danger: "bg-feedback-danger text-white hover:bg-[#93000A] active:bg-[#690005]",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 py-1.5 text-label-sm",
  md: "min-h-11 px-4 py-2 text-label",
  lg: "min-h-12 px-5 py-2.5 text-label",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: ButtonOptions = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-md font-semibold",
    "transition-[background-color,color,transform,box-shadow] duration-140 ease-standard active:scale-[0.98]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700 focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export const cardClass = "rounded-lg border border-line bg-surface shadow-xs";

/** Kartu tonal (latar biru muda) untuk panel sekunder. */
export const tonalCardClass = "rounded-lg border border-line bg-surface-tint";

export const inputClass =
  "min-h-11 w-full rounded-md border border-line bg-surface-tint px-3 py-2 text-base text-ink placeholder:text-ink-subtle transition-colors duration-140 ease-standard hover:border-line-strong focus:border-brand-700 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand-700/25";

export const selectClass = `${inputClass} pr-9`;

export const textareaClass = `${inputClass} min-h-28 resize-y leading-relaxed`;

export const labelClass = "mb-1.5 block text-label text-ink";

export const helpTextClass = "mt-1.5 text-caption text-ink-muted";

export const errorTextClass = "mt-1.5 text-caption font-medium text-feedback-danger";

export const badgeClass =
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-label-sm leading-4";

/** Label kecil berhuruf kapital di atas judul (eyebrow). */
export const eyebrowClass = "text-label-sm uppercase tracking-[0.14em] text-brand-700";
