import type { ReactNode } from "react";

type AlertTone = "info" | "warning" | "danger" | "success";

const TONES: Record<AlertTone, { wrapper: string; title: string; icon: string }> = {
  info: {
    wrapper: "border-feedback-info/30 bg-feedback-info-soft",
    title: "text-feedback-info",
    icon: "ℹ",
  },
  warning: {
    wrapper: "border-feedback-warning/30 bg-feedback-warning-soft",
    title: "text-feedback-warning",
    icon: "⚠",
  },
  danger: {
    wrapper: "border-feedback-danger/30 bg-feedback-danger-soft",
    title: "text-feedback-danger",
    icon: "!",
  },
  success: {
    wrapper: "border-feedback-success/30 bg-feedback-success-soft",
    title: "text-feedback-success",
    icon: "✓",
  },
};

export function Alert({
  tone = "info",
  title,
  children,
  action,
  role = "status",
}: {
  tone?: AlertTone;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  role?: "status" | "alert";
}) {
  const styles = TONES[tone];
  return (
    <div role={role} className={`rounded-lg border p-4 ${styles.wrapper}`}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/70 text-caption font-bold ${styles.title}`}
        >
          {styles.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-label font-semibold ${styles.title}`}>{title}</p>
          {children ? <div className="mt-1 text-body-sm text-ink-muted">{children}</div> : null}
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}
