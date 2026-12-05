import { formatConfidence } from "@/lib/rules";

function toneFor(value: number): { bar: string; text: string; label: string } {
  if (value < 0.7) {
    return { bar: "bg-feedback-danger", text: "text-feedback-danger", label: "Rendah" };
  }
  if (value < 0.85) {
    return { bar: "bg-feedback-warning", text: "text-feedback-warning", label: "Sedang" };
  }
  return { bar: "bg-feedback-success", text: "text-feedback-success", label: "Tinggi" };
}

export function ConfidenceBar({
  value,
  label,
  showValue = true,
  size = "md",
}: {
  value: number;
  label?: string;
  showValue?: boolean;
  size?: "sm" | "md";
}) {
  const clamped = Math.max(0, Math.min(1, value));
  const percent = Math.round(clamped * 100);
  const tone = toneFor(clamped);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        {label ? <span className="text-caption text-ink-muted">{label}</span> : <span />}
        {showValue ? (
          <span className={`font-mono text-caption tabular-nums ${tone.text}`}>
            {formatConfidence(clamped)} · {tone.label}
          </span>
        ) : null}
      </div>
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`Confidence ${percent} persen, ${tone.label}`}
        aria-label={label ? `Confidence ${label}` : "Confidence"}
        className={`mt-1 w-full overflow-hidden rounded-full bg-surface-muted ${
          size === "sm" ? "h-1.5" : "h-2.5"
        }`}
      >
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
