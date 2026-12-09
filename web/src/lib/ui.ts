export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-700 text-white hover:bg-brand-600 active:bg-brand-800 shadow-xs",
  secondary:
    "border border-line bg-surface text-ink hover:bg-surface-muted active:bg-slate-100",
  ghost: "text-ink-muted hover:bg-surface-muted hover:text-ink",
  danger: "bg-feedback-danger text-white hover:bg-red-800 active:bg-red-900",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 py-1.5 text-caption",
  md: "min-h-10 px-4 py-2 text-label",
  lg: "min-h-11 px-5 py-2.5 text-label",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: ButtonOptions = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors",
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

export const inputClass =
  "min-h-10 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink shadow-xs placeholder:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30";

export const selectClass = `${inputClass} pr-9`;

export const textareaClass = `${inputClass} min-h-28 resize-y leading-relaxed`;

export const labelClass = "mb-1.5 block text-label text-ink";

export const helpTextClass = "mt-1.5 text-caption text-ink-muted";

export const errorTextClass = "mt-1.5 text-caption font-medium text-feedback-danger";

export const badgeClass =
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-medium leading-4";
