import { Check, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProgressStep {
  key: string;
  label: string;
  description?: string;
  timestamp?: string | null;
  note?: string | null;
  icon?: LucideIcon;
}

function formatTimestamp(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ProgressSteps({
  steps,
  currentIndex,
  halted = false,
  className,
}: {
  steps: ProgressStep[];
  currentIndex: number;
  /** Renders the current step as a stopped/cancelled state. */
  halted?: boolean;
  className?: string;
}) {
  const safeIndex = Math.max(0, Math.min(currentIndex, steps.length - 1));

  return (
    <ol className={className}>
      {steps.map((step, index) => {
        const isDone = index < safeIndex;
        const isCurrent = index === safeIndex;
        const isHalted = halted && isCurrent;
        const Icon = step.icon;

        return (
          <li key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
            {index < steps.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute left-5 top-10 h-[calc(100%-2.25rem)] w-px",
                  isDone ? "bg-[var(--gn-accent)]" : "bg-[var(--gn-border)]"
                )}
              />
            )}

            <span
              className={cn(
                "relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors",
                isDone &&
                  "border-[var(--gn-primary)] bg-[var(--gn-primary)] text-[var(--gn-primary-foreground)]",
                isCurrent &&
                  !isHalted &&
                  "border-[var(--gn-primary)] bg-[var(--gn-surface)] text-[var(--gn-primary)] ring-4 ring-emerald-600/10",
                isHalted && "border-red-500 bg-red-50 text-red-600",
                !isDone &&
                  !isCurrent &&
                  "border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text-muted)]"
              )}
            >
              {isDone ? (
                <Check className="h-4 w-4" />
              ) : isHalted ? (
                <X className="h-4 w-4" />
              ) : Icon ? (
                <Icon className="h-4 w-4" />
              ) : (
                <span className="text-xs font-bold">{index + 1}</span>
              )}
              {isCurrent && !isHalted && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[var(--gn-accent)] ring-2 ring-[var(--gn-surface)]" />
              )}
            </span>

            <div className="min-w-0 pt-1">
              <p
                className={cn(
                  "text-sm font-semibold",
                  isHalted
                    ? "text-red-600"
                    : isDone || isCurrent
                      ? "text-[var(--gn-text)]"
                      : "text-[var(--gn-text-muted)]"
                )}
              >
                {step.label}
              </p>
              {step.description && (
                <p className="mt-0.5 text-xs leading-5 text-[var(--gn-text-muted)]">
                  {step.description}
                </p>
              )}
              {step.note && (
                <p className="mt-1 rounded-lg bg-[var(--gn-bg)] px-2.5 py-1.5 text-xs leading-5 text-[var(--gn-text-muted)]">
                  {step.note}
                </p>
              )}
              {step.timestamp && (
                <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-[var(--gn-text-muted)]/80">
                  {formatTimestamp(step.timestamp)}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
