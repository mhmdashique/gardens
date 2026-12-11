import type { ComponentType, ReactNode } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

type Icon = ComponentType<{ className?: string }>;

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold leading-tight tracking-tight text-[var(--gn-text)]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-[13px] leading-6 text-[var(--gn-text-muted)]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function AdminPanel({
  title,
  description,
  actions,
  children,
  className = "",
  padded = true,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section
      className={`overflow-hidden rounded-[18px] border border-[var(--gn-border)]/70 bg-[var(--gn-surface)] shadow-[var(--gn-card-shadow)] ${className}`}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-0 pt-5 sm:px-6">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[16px] font-semibold tracking-tight text-[var(--gn-text)]">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-[12px] text-[var(--gn-text-muted)]">{description}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={padded ? "p-5 sm:p-6" : ""}>{children}</div>
    </section>
  );
}

export type TrendDirection = "up" | "down" | "flat";

export function TrendBadge({
  direction,
  label,
}: {
  direction: TrendDirection;
  label: string;
}) {
  const tone =
    direction === "up"
      ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]"
      : direction === "down"
        ? "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]"
        : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]";
  const Arrow = direction === "up" ? ArrowUpRight : direction === "down" ? ArrowDownRight : Minus;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold tabular-nums ${tone}`}
    >
      <Arrow className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}

const ICON_TONES: Record<string, string> = {
  emerald: "text-[#1d9e75]",
  amber: "text-[#d97706]",
  sky: "text-[#0284c7]",
  rose: "text-[#dc2626]",
  violet: "text-[#7c3aed]",
  slate: "text-[#64748b]",
};

export function AdminIconTile({
  icon: Icon,
  tone = "emerald",
  className = "",
}: {
  icon: Icon;
  tone?: keyof typeof ICON_TONES;
  className?: string;
}) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[var(--gn-mint)] ${className}`}
    >
      <Icon className={`h-[18px] w-[18px] ${ICON_TONES[tone] ?? ICON_TONES.emerald}`} />
    </span>
  );
}

export function AdminStatCard({
  label,
  value,
  hint,
  icon,
  tone = "emerald",
  trend,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: Icon;
  tone?: keyof typeof ICON_TONES;
  trend?: { direction: TrendDirection; label: string };
}) {
  return (
    <div className="group relative overflow-hidden rounded-[18px] border border-[var(--gn-border)]/70 bg-[var(--gn-surface)] p-5 shadow-[var(--gn-card-shadow)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-28px_rgba(12,46,31,0.45)]">
      <div className="flex items-start justify-between gap-3">
        <AdminIconTile icon={icon} tone={tone} />
        <p className="pt-1 text-[12px] font-medium text-[var(--gn-text-muted)]">{label}</p>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[30px] font-bold leading-none tracking-tight tabular-nums text-[var(--gn-text)]">
            {value}
          </p>
          {hint && <p className="mt-2 text-[12px] text-[var(--gn-text-muted)]">{hint}</p>}
        </div>
        {trend && <TrendBadge direction={trend.direction} label={trend.label} />}
      </div>
    </div>
  );
}

export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: Icon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-10 text-center">
      <AdminIconTile icon={Icon} className="h-10 w-10" />
      <div>
        <p className="text-[13px] font-semibold text-[var(--gn-text)]">{title}</p>
        {description && (
          <p className="mx-auto mt-1 max-w-sm text-[12px] leading-5 text-[var(--gn-text-muted)]">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function AdminErrorState({
  title = "Something went wrong",
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-red-200 bg-red-50/60 px-6 py-10 text-center dark:border-red-900/50 dark:bg-red-950/20">
      <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300">
        <AlertTriangle className="h-[18px] w-[18px]" />
      </span>
      <div>
        <p className="text-[13px] font-semibold text-red-800 dark:text-red-200">{title}</p>
        {description && (
          <p className="mx-auto mt-1 max-w-md text-[12px] leading-5 text-red-700/80 dark:text-red-300/80">
            {description}
          </p>
        )}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full border border-red-600 bg-red-600 px-4 py-2 text-[12px] font-semibold text-white shadow-[0_10px_24px_-18px_rgba(127,29,29,0.7)] transition hover:border-red-700 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-2"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function AdminSkeleton({ className = "h-24" }: { className?: string }) {
  return (
    <div
      className={`gn-shimmer rounded-[16px] ${className}`}
      aria-hidden="true"
    />
  );
}

export function AdminButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
}) {
  const disabledNeutral =
    "disabled:cursor-not-allowed disabled:border-[var(--gn-border)] disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)] disabled:shadow-none";
  const disabledDanger =
    "disabled:cursor-not-allowed disabled:border-red-300 disabled:bg-red-100 disabled:text-red-600 disabled:shadow-none dark:disabled:border-red-900 dark:disabled:bg-red-950/60 dark:disabled:text-red-300";
  const styles = {
    primary: `bg-[var(--gn-btn)] text-[var(--gn-btn-text)] shadow-[0_10px_24px_-16px_rgba(12,46,31,0.9)] hover:brightness-110 ${disabledNeutral}`,
    secondary: `border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text)] hover:border-[var(--gn-mint-strong)] hover:bg-[var(--gn-mint)]/40 ${disabledNeutral}`,
    ghost: `text-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)] hover:text-[var(--gn-text)] disabled:cursor-not-allowed disabled:bg-transparent disabled:text-[var(--gn-text-muted)]`,
    danger: `border border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700 dark:border-red-500 dark:bg-red-600 dark:text-white dark:hover:bg-red-700 ${disabledDanger}`,
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gn-app)] ${
        size === "sm" ? "px-3.5 py-1.5 text-[11px]" : "px-4 py-2.5 text-[12px]"
      } ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
