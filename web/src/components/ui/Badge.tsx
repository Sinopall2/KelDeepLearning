import type { ReactNode } from "react";

import { badgeClass } from "@/lib/ui";

type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink-muted",
  success: "bg-feedback-success-soft text-feedback-success",
  warning: "bg-feedback-warning-soft text-feedback-warning",
  danger: "bg-feedback-danger-soft text-feedback-danger",
  info: "bg-feedback-info-soft text-feedback-info",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return <span className={`${badgeClass} ${TONES[tone]} ${className}`}>{children}</span>;
}
