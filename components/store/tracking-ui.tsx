"use client";

import type { ComponentType, ReactNode } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/container";

/* Palette used by the tracking pages:
   ink #0c2e1f · paper #f7f4ec · card #ffffff · line #e4e1d6
   soft #faf8f2 · lime #bff0d0 · accent #1d9e75 */

export function TrackingHero({
  kicker,
  title,
  description,
  icon: Icon,
  badges = [],
}: {
  kicker: string;
  title: ReactNode;
  description: string;
  icon: ComponentType<{ className?: string }>;
  badges?: string[];
}) {
  return (
    <section className="relative overflow-hidden bg-[#0c2e1f] text-white">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, #bff0d0 1px, transparent 0)",
          backgroundSize: "22px 22px",
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-28 h-[320px] w-[320px] rounded-full bg-[#1d9e75]/30 blur-3xl"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-36 -left-24 h-[300px] w-[300px] rounded-full bg-[#bff0d0]/10 blur-3xl"
      />
      <Container className="relative py-11 sm:py-14 lg:py-16">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-[#bff0d0]">
            <Icon className="h-3.5 w-3.5" />
            {kicker}
          </span>
          <h1 className="mt-4 text-[30px] font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-[44px]">
            {title}
          </h1>
          <p className="mt-3 max-w-xl text-[13px] leading-6 text-white/60 sm:text-sm">
            {description}
          </p>
          {badges.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[10.5px] text-white/45">
              {badges.map((badge) => (
                <li key={badge} className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-[#bff0d0]/60" />
                  {badge}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </section>
  );
}

export function LookupCard({
  onSubmit,
  children,
  loading,
  buttonLabel,
  loadingLabel,
  buttonIcon: ButtonIcon,
  hint,
}: {
  onSubmit: (event: React.FormEvent) => void;
  children: ReactNode;
  loading: boolean;
  buttonLabel: string;
  loadingLabel: string;
  buttonIcon: ComponentType<{ className?: string }>;
  hint: string;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="relative z-10 mt-[-26px] rounded-[18px] border border-[#e4e1d6] bg-white p-4 shadow-[0_30px_60px_-45px_rgba(12,46,31,0.45)] sm:p-5"
    >
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        {children}
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#0c2e1f] px-6 text-[12.5px] font-semibold text-white transition hover:bg-[#17452f] disabled:cursor-not-allowed disabled:bg-[var(--gn-border)] disabled:text-[var(--gn-text-muted)]"
        >
          {loading ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <ButtonIcon className="h-3.5 w-3.5" />
          )}
          {loading ? loadingLabel : buttonLabel}
        </button>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-[var(--gn-text-muted)]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#1d9e75]" />
        {hint}
      </p>
    </form>
  );
}

export function LookupField({
  label,
  icon: Icon,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium text-[var(--gn-text-muted)]">
        {label}
      </span>
      <span className="relative block">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
        <input
          {...props}
          className="h-11 w-full rounded-[11px] border border-[#e4e1d6] bg-[#faf8f2] pl-10 pr-3 text-[13px] text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/60 focus:border-[#1d9e75] focus:bg-white focus:ring-4 focus:ring-[#1d9e75]/10"
        />
      </span>
    </label>
  );
}

export interface RailStep {
  key: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

export function StatusRail({
  steps,
  currentIndex,
  halted = false,
}: {
  steps: RailStep[];
  currentIndex: number;
  halted?: boolean;
}) {
  return (
    <section className="rounded-[16px] border border-[#e4e1d6] bg-white px-4 py-5 sm:px-6">
      <div className="overflow-x-auto pb-1">
        <ol className="flex min-w-[600px] items-start">
          {steps.map((step, index) => {
            const done = index < currentIndex;
            const current = index === currentIndex;
            const Icon = step.icon;
            return (
              <li key={step.key} className="relative flex flex-1 flex-col items-center text-center">
                {index > 0 && (
                  <span
                    aria-hidden
                    className={`absolute right-1/2 top-[17px] h-[2px] w-full ${
                      index <= currentIndex ? "bg-[#1d9e75]" : "bg-[#e4e1d6]"
                    }`}
                  />
                )}
                <span
                  className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border transition ${
                    halted && current
                      ? "border-red-300 bg-red-50 text-red-600"
                      : done
                        ? "border-[#0c2e1f] bg-[#0c2e1f] text-white"
                        : current
                          ? "border-[#1d9e75] bg-white text-[#0c2e1f] ring-4 ring-[#1d9e75]/15"
                          : "border-[#e4e1d6] bg-white text-[#a7b0a9]"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </span>
                <span
                  className={`mt-2 max-w-[96px] text-[10px] leading-4 ${
                    current
                      ? "font-semibold text-[#0c2e1f]"
                      : done
                        ? "text-[#0c2e1f]/70"
                        : "text-[#9aa69e]"
                  }`}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export function PaperCard({
  title,
  eyebrow,
  actions,
  children,
  className = "",
  bodyClassName = "",
  dashed = true,
}: {
  title?: string;
  eyebrow?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  dashed?: boolean;
}) {
  return (
    <section
      className={`overflow-hidden rounded-[16px] border border-[#e4e1d6] bg-white ${className}`}
    >
      {(title || actions) && (
        <header
          className={`flex flex-wrap items-start justify-between gap-2 px-5 py-4 ${
            dashed ? "border-b border-dashed border-[#e4e1d6]" : ""
          }`}
        >
          <div className="min-w-0">
            {eyebrow && (
              <p className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-[#9aa69e]">
                {eyebrow}
              </p>
            )}
            {title && (
              <h2 className="text-[14px] font-semibold tracking-tight text-[#0c2e1f]">
                {title}
              </h2>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
        </header>
      )}
      <div className={`px-5 py-4 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

export function MetaRow({
  label,
  value,
  strong = false,
  mono = true,
}: {
  label: string;
  value: ReactNode;
  strong?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-[11.5px]">
      <dt className="shrink-0 text-[var(--gn-text-muted)]">{label}</dt>
      <dd
        className={`min-w-0 text-right ${
          strong ? "text-[13px] font-bold text-[#0c2e1f]" : "font-medium text-[var(--gn-text)]"
        } ${mono ? "tabular-nums" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}

export function TrackAlert({
  title,
  description,
  tone = "error",
}: {
  title: string;
  description?: string;
  tone?: "error" | "warning" | "info";
}) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-700",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
    info: "border-[#e4e1d6] bg-[#faf8f2] text-[var(--gn-text)]",
  } as const;
  return (
    <div role="alert" className={`flex items-start gap-2.5 rounded-[12px] border px-4 py-3 text-[12px] ${styles[tone]}`}>
      <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 border-current" />
      <div>
        <p className="font-semibold">{title}</p>
        {description && <p className="mt-0.5 text-[11px] opacity-80">{description}</p>}
      </div>
    </div>
  );
}

export function InfoTip({
  icon: Icon,
  title,
  text,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  text: string;
}) {
  return (
    <div className="flex gap-3 rounded-[14px] border border-[#e4e1d6] bg-white p-4">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#eef4ee] text-[#0c2e1f]">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-[#0c2e1f]">{title}</p>
        <p className="mt-0.5 text-[10.5px] leading-5 text-[var(--gn-text-muted)]">{text}</p>
      </div>
    </div>
  );
}

export function LiveDot({ label = "Live updates" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-[#1d9e75]">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1d9e75] opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#1d9e75]" />
      </span>
      {label}
    </span>
  );
}

export function formatTrackDate(value?: string | null, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}
