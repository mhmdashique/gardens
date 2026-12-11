"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Filter,
  Info,
  Loader2,
  Search,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/admin/copy-button";

/* -------------------------------------------------------------------------- */
/* Toasts (non-blocking)                                                      */
/* -------------------------------------------------------------------------- */

export type ToastTone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

let toastItems: ToastItem[] = [];
const EMPTY_TOASTS: ToastItem[] = [];
const toastListeners = new Set<() => void>();
let toastId = 0;

function emitToasts() {
  toastListeners.forEach((listener) => listener());
}

export function toast(message: string, tone: ToastTone = "success") {
  const id = ++toastId;
  toastItems = [...toastItems, { id, message, tone }];
  emitToasts();
  window.setTimeout(() => {
    toastItems = toastItems.filter((item) => item.id !== id);
    emitToasts();
  }, 4200);
}

function subscribeToasts(listener: () => void) {
  toastListeners.add(listener);
  return () => toastListeners.delete(listener);
}

export function ToastViewport() {
  const items = useSyncExternalStore(
    subscribeToasts,
    () => toastItems,
    () => EMPTY_TOASTS
  );
  if (items.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[130] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={`gn-pop-in pointer-events-auto flex items-start gap-2.5 rounded-[14px] px-4 py-3 text-[12px] font-medium text-white shadow-[0_20px_50px_-20px_rgba(12,46,31,0.8)] ${
            item.tone === "error"
              ? "bg-[#7f1d1d]"
              : item.tone === "info"
                ? "bg-[#1f4d3b]"
                : "bg-[#0c2e1f]"
          }`}
        >
          {item.tone === "error" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#fca5a5]" />
          ) : item.tone === "info" ? (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#bff0d0]" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3ddc97]" />
          )}
          <span className="min-w-0 flex-1 leading-5">{item.message}</span>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* URL state                                                                  */
/* -------------------------------------------------------------------------- */

export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const get = useCallback(
    (key: string, fallback = "") => searchParams.get(key) ?? fallback,
    [searchParams]
  );

  const set = useCallback(
    (updates: Record<string, string | number | null | undefined>, resetKeys: string[] = ["page"]) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === undefined || value === "") params.delete(key);
        else params.set(key, String(value));
      }
      for (const key of resetKeys) {
        if (!(key in updates)) params.delete(key);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  return { get, set, searchParams, pathname };
}

export function useDebouncedSearch(param = "q", delay = 320) {
  const { get, set } = useUrlState();
  const initial = get(param);
  const [input, setInput] = useState(initial);
  const lastPushed = useRef(initial);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = input.trim();
      if (trimmed !== lastPushed.current) {
        lastPushed.current = trimmed;
        set({ [param]: trimmed || null });
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [input, param, set, delay]);

  useEffect(() => {
    // Keep the field in sync when the URL changes elsewhere (back/forward).
    const current = get(param);
    if (current !== lastPushed.current) {
      lastPushed.current = current;
      setInput(current);
    }
  }, [get, param]);

  return { input, setInput };
}

/* -------------------------------------------------------------------------- */
/* Page header / breadcrumbs                                                  */
/* -------------------------------------------------------------------------- */

export interface Breadcrumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: Breadcrumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--gn-text-muted)]">
      <Link href="/admin" className="transition hover:text-[var(--gn-text)]">
        Admin
      </Link>
      {items.map((item) => (
        <span key={`${item.label}-${item.href ?? ""}`} className="flex items-center gap-1.5">
          <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />
          {item.href ? (
            <Link href={item.href} className="transition hover:text-[var(--gn-text)]">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-[var(--gn-text)]">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  backHref,
  backLabel = "Back",
  breadcrumbs,
  status,
  eyebrow,
  titleCopy,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
  breadcrumbs?: Breadcrumb[];
  status?: ReactNode;
  eyebrow?: string;
  titleCopy?: string;
}) {
  return (
    <div className="space-y-2.5">
      {backHref ? (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--gn-text-muted)] transition hover:text-[var(--gn-text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>
      ) : null}
      {breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumbs items={breadcrumbs} /> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? (
            <p className="text-[11px] font-medium text-[var(--gn-text-muted)]">{eyebrow}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-[24px] font-bold leading-tight tracking-tight text-[var(--gn-text)]">
              {title}
            </h1>
            {titleCopy ? <CopyButton value={titleCopy} label={title} /> : null}
            {status}
          </div>
          {description ? (
            <p className="mt-0.5 max-w-2xl text-[12px] leading-5 text-[var(--gn-text-muted)]">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Buttons                                                                    */
/* -------------------------------------------------------------------------- */

const DISABLED_NEUTRAL =
  "disabled:cursor-not-allowed disabled:border-[var(--gn-border)] disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)] disabled:shadow-none";
const DISABLED_DANGER =
  "disabled:cursor-not-allowed disabled:border-red-300 disabled:bg-red-100 disabled:text-red-600 disabled:shadow-none dark:disabled:border-red-900 dark:disabled:bg-red-950/60 dark:disabled:text-red-300";

const BUTTON_STYLES = {
  primary: `bg-[var(--gn-btn)] text-[var(--gn-btn-text)] shadow-[0_10px_24px_-18px_rgba(12,46,31,0.9)] hover:brightness-110 ${DISABLED_NEUTRAL}`,
  secondary: `border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text)] hover:border-[var(--gn-mint-strong)] hover:bg-[var(--gn-mint)]/40 ${DISABLED_NEUTRAL}`,
  soft: `bg-[var(--gn-mint)] text-[var(--gn-primary)] hover:bg-[var(--gn-mint-strong)]/60 ${DISABLED_NEUTRAL}`,
  ghost: `text-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)] hover:text-[var(--gn-text)] disabled:cursor-not-allowed disabled:bg-transparent disabled:text-[var(--gn-text-muted)]`,
  danger: `border border-red-600 bg-red-600 text-white shadow-[0_10px_24px_-18px_rgba(127,29,29,0.7)] hover:border-red-700 hover:bg-red-700 ${DISABLED_DANGER}`,
  dangerSolid: `border border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700 ${DISABLED_DANGER}`,
} as const;

export type ButtonVariant = keyof typeof BUTTON_STYLES;

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  loading = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gn-app)] ${
        size === "sm"
          ? "px-3 py-1.5 text-[11px]"
          : size === "lg"
            ? "px-5 py-2.5 text-[13px]"
            : "px-4 py-2 text-[12px]"
      } ${BUTTON_STYLES[variant]} ${className}`}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
  target,
}: {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
  target?: string;
}) {
  return (
    <Link
      href={href}
      target={target}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gn-app)] ${
        size === "sm"
          ? "px-3 py-1.5 text-[11px]"
          : size === "lg"
            ? "px-5 py-2.5 text-[13px]"
            : "px-4 py-2 text-[12px]"
      } ${BUTTON_STYLES[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/* Cards, stats, sections                                                     */
/* -------------------------------------------------------------------------- */

export function Card({
  children,
  className = "",
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section
      className={`rounded-[16px] bg-[var(--gn-surface)] shadow-[var(--gn-card-shadow)] ${padded ? "p-5" : ""} ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionCard({
  title,
  description,
  actions,
  children,
  footer,
  className = "",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={className} padded={false}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-2 px-5 pt-4">
          <div className="min-w-0">
            {title ? (
              <h2 className="text-[16px] font-semibold leading-tight text-[var(--gn-text)]">{title}</h2>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-[12px] text-[var(--gn-text-muted)]">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </header>
      )}
      <div className="p-5">{children}</div>
      {footer ? <div className="border-t border-[var(--gn-border)] px-5 py-3">{footer}</div> : null}
    </Card>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "mint",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: typeof Check;
  tone?: "mint" | "green" | "amber" | "pink";
  href?: string;
}) {
  const tones = {
    mint: "bg-[var(--gn-mint)] text-[var(--gn-primary)]",
    green: "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
    pink: "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]",
  } as const;

  const body = (
    <div className="gn-lift flex items-center gap-3 rounded-[16px] bg-[var(--gn-surface)] px-4 py-3.5 shadow-[var(--gn-card-shadow)]">
      {Icon ? (
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-[var(--gn-text-muted)]">{label}</p>
        <p className="truncate text-[20px] font-bold leading-tight tabular-nums text-[var(--gn-text)]">
          {value}
        </p>
        {hint ? <p className="truncate text-[10.5px] text-[var(--gn-text-muted)]">{hint}</p> : null}
      </div>
    </div>
  );

  return href ? (
    <Link href={href} className="block rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50">
      {body}
    </Link>
  ) : (
    body
  );
}

export function StatGrid({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 ${className}`}>{children}</div>;
}

/* -------------------------------------------------------------------------- */
/* Tabs                                                                       */
/* -------------------------------------------------------------------------- */

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

export function Tabs({
  tabs,
  param = "tab",
  fallback = "ALL",
  className = "",
}: {
  tabs: TabItem[];
  param?: string;
  fallback?: string;
  className?: string;
}) {
  const { get, set } = useUrlState();
  const active = get(param, fallback) || fallback;
  return (
    <div className={`flex gap-1 overflow-x-auto pb-0.5 ${className}`} role="tablist">
      {tabs.map((tab) => {
        const selected = active === tab.value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => set({ [param]: tab.value === fallback ? null : tab.value })}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-medium transition ${
              selected
                ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)] shadow-[0_8px_18px_-14px_rgba(12,46,31,0.8)]"
                : "border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/50 hover:text-[var(--gn-text)]"
            }`}
          >
            {tab.label}
            {typeof tab.count === "number" ? (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9.5px] tabular-nums ${
                  selected ? "bg-white/20" : "bg-[var(--gn-surface-sage)] text-[var(--gn-text-muted)]"
                }`}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

export function FilterBar({
  children,
  searchPlaceholder = "Search...",
  searchParam = "q",
  showSearch = true,
  onClear,
  activeCount = 0,
}: {
  children?: ReactNode;
  searchPlaceholder?: string;
  searchParam?: string;
  showSearch?: boolean;
  onClear?: () => void;
  activeCount?: number;
}) {
  const { input, setInput } = useDebouncedSearch(searchParam);
  const [expanded, setExpanded] = useState(false);
  const hasFilters = showSearch || activeCount > 0 || Boolean(children);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {showSearch ? (
          <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--gn-text-muted)]" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={searchPlaceholder}
              type="search"
              className={`${inputClass} h-9 pl-8 pr-8`}
              aria-label={searchPlaceholder}
            />
            {input ? (
              <button
                type="button"
                onClick={() => setInput("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)]"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="hidden flex-wrap items-center gap-2 sm:flex">{children}</div>
        {hasFilters ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3 text-[11px] font-medium text-[var(--gn-text)] sm:hidden"
            aria-expanded={expanded}
          >
            <Filter className="h-3.5 w-3.5" /> Filters
          </button>
        ) : null}
        {onClear && activeCount > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-surface-sage)] hover:text-[var(--gn-text)]"
          >
            <X className="h-3 w-3" /> Clear filters
          </button>
        ) : null}
      </div>
      {children && expanded ? (
        <div className="flex flex-wrap items-center gap-2 rounded-[12px] bg-[var(--gn-mint)]/40 p-2.5 sm:hidden">
          {children}
        </div>
      ) : null}
    </div>
  );
}

const inputClass =
  "w-full rounded-[10px] border border-[var(--gn-border)] bg-[var(--gn-app)] px-3 text-[12px] text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/60 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10";

export { inputClass as fieldClass };

export function FilterSelect({
  param,
  options,
  label,
  fallback = "",
}: {
  param: string;
  options: Array<{ value: string; label: string }>;
  label: string;
  fallback?: string;
}) {
  const { get, set } = useUrlState();
  const value = get(param, fallback);
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => set({ [param]: event.target.value || null })}
        className="h-9 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3 text-[11px] font-medium text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)]"
        aria-label={label}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterDateRange({
  fromParam = "from",
  toParam = "to",
}: {
  fromParam?: string;
  toParam?: string;
}) {
  const { get, set } = useUrlState();
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2 py-1">
      <input
        type="date"
        value={get(fromParam)}
        onChange={(event) => set({ [fromParam]: event.target.value || null })}
        aria-label="From date"
        className="h-6 bg-transparent text-[10.5px] text-[var(--gn-text)] outline-none"
      />
      <span className="text-[10px] text-[var(--gn-text-muted)]">to</span>
      <input
        type="date"
        value={get(toParam)}
        onChange={(event) => set({ [toParam]: event.target.value || null })}
        aria-label="To date"
        className="h-6 bg-transparent text-[10.5px] text-[var(--gn-text)] outline-none"
      />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Dropdowns (non-blocking)                                                    */
/* -------------------------------------------------------------------------- */

export function Dropdown({
  trigger,
  children,
  align = "right",
  label,
}: {
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "left" | "right";
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const [position, setPosition] = useState<{
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const close = useCallback(() => setOpen(false), []);

  const toggle = () => {
    if (open) {
      close();
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openAbove = spaceBelow < 260 && rect.top > 260;
    setPortalTarget(
      (triggerRef.current?.closest(".gn-admin") as HTMLElement | null) ?? document.body
    );
    setPosition({
      ...(openAbove
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
      ...(align === "right"
        ? { right: Math.max(8, window.innerWidth - rect.right) }
        : { left: Math.max(8, rect.left) }),
    });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={toggle}
        className="inline-flex items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
      >
        {trigger}
      </button>
      {open && position && portalTarget
        ? createPortal(
            <>
              <button
                type="button"
                aria-label="Close menu"
                onClick={close}
                className="fixed inset-0 z-[95] cursor-default"
              />
              <div
                role="menu"
                style={{
                  top: position.top,
                  bottom: position.bottom,
                  left: position.left,
                  right: position.right,
                }}
                className="gn-pop-in fixed z-[100] min-w-[180px] max-w-[min(280px,calc(100vw-1rem))] rounded-[14px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-1.5 shadow-[0_24px_60px_-24px_rgba(12,46,31,0.45)]"
              >
                {typeof children === "function" ? children(close) : children}
              </div>
            </>,
            portalTarget
          )
        : null}
    </span>
  );
}

export function MenuItem({
  children,
  onClick,
  href,
  tone = "default",
  icon: Icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  tone?: "default" | "danger";
  icon?: typeof Check;
}) {
  const className = `flex w-full items-center gap-2 rounded-[9px] px-2.5 py-1.5 text-left text-[11.5px] font-medium transition ${
    tone === "danger"
      ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
      : "text-[var(--gn-text)] hover:bg-[var(--gn-mint)]/60"
  }`;
  const content = (
    <>
      {Icon ? <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" /> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </>
  );
  if (href) {
    return (
      <Link href={href} role="menuitem" className={className} onClick={onClick}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" role="menuitem" onClick={onClick} className={className}>
      {content}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Inline confirmation                                                        */
/* -------------------------------------------------------------------------- */

export function InlineConfirm({
  onConfirm,
  label = "Delete",
  pending = false,
  description,
  confirmLabel = "Confirm delete",
}: {
  onConfirm: () => void;
  label?: string;
  pending?: boolean;
  description?: string;
  confirmLabel?: string;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(false), 6000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  if (!armed) {
    return (
      <Button variant="danger" size="sm" onClick={() => setArmed(true)}>
        {label}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2 rounded-full bg-red-50 px-2 py-1 dark:bg-red-950/30">
      {description ? <span className="text-[10.5px] text-red-700 dark:text-red-300">{description}</span> : null}
      <Button variant="dangerSolid" size="sm" onClick={onConfirm} loading={pending}>
        {confirmLabel}
      </Button>
      <button
        type="button"
        onClick={() => setArmed(false)}
        className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--gn-text)] transition hover:border-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)]"
      >
        Cancel
      </button>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Table                                                                      */
/* -------------------------------------------------------------------------- */

export interface TableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  hideable?: boolean;
  className?: string;
  render: (row: T) => ReactNode;
}

export interface SortState {
  key: string;
  dir: "asc" | "desc";
}

export function DataTable<T>({
  rows,
  columns,
  getId,
  isLoading,
  isError,
  error,
  onRetry,
  onRowClick,
  selected,
  onSelectedChange,
  emptyTitle = "Nothing here yet",
  emptyDescription,
  emptyIcon: EmptyIcon = Search,
  emptyAction,
  sort,
  onSortChange,
  hiddenColumns = [],
  onHiddenColumnsChange,
  rowActions,
  skeletonRows = 6,
  footer,
  minWidth = 760,
}: {
  rows: T[];
  columns: TableColumn<T>[];
  getId: (row: T) => string;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  selected?: Set<string>;
  onSelectedChange?: (next: Set<string>) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: typeof Search;
  emptyAction?: ReactNode;
  sort?: SortState | null;
  onSortChange?: (next: SortState | null) => void;
  hiddenColumns?: string[];
  onHiddenColumnsChange?: (next: string[]) => void;
  rowActions?: (row: T) => ReactNode;
  skeletonRows?: number;
  footer?: ReactNode;
  minWidth?: number;
}) {
  const visibleColumns = columns.filter((column) => !hiddenColumns.includes(column.key));
  const selectable = Boolean(selected && onSelectedChange);
  const allSelected = rows.length > 0 && rows.every((row) => selected?.has(getId(row)));

  if (isError) {
    return (
      <ErrorState
        title="Couldn't load this list"
        description={error instanceof Error ? error.message : "The database did not respond."}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-[16px] bg-[var(--gn-surface)] shadow-[var(--gn-card-shadow)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--gn-border)] px-4 py-2.5">
        <p className="text-[11px] text-[var(--gn-text-muted)]">
          <span className="font-semibold tabular-nums text-[var(--gn-text)]">{rows.length}</span> shown
        </p>
        <div className="flex items-center gap-1">
          {onHiddenColumnsChange ? (
            <Dropdown
              align="right"
              label="Choose columns"
              trigger={
                <span className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--gn-border)] px-2 text-[10.5px] font-medium text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/50 hover:text-[var(--gn-text)]">
                  <Columns3 className="h-3 w-3" /> Columns
                </span>
              }
            >
              {columns
                .filter((column) => column.hideable !== false)
                .map((column) => {
                  const hidden = hiddenColumns.includes(column.key);
                  return (
                    <label
                      key={column.key}
                      className="flex cursor-pointer items-center gap-2 rounded-[8px] px-2 py-1.5 text-[11.5px] text-[var(--gn-text)] hover:bg-[var(--gn-mint)]/50"
                    >
                      <input
                        type="checkbox"
                        checked={!hidden}
                        onChange={() =>
                          onHiddenColumnsChange(
                            hidden
                              ? hiddenColumns.filter((key) => key !== column.key)
                              : [...hiddenColumns, column.key]
                          )
                        }
                        className="h-3.5 w-3.5 rounded accent-[var(--gn-primary)]"
                      />
                      <span className="truncate">{column.label}</span>
                    </label>
                  );
                })}
            </Dropdown>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left" style={{ minWidth }}>
          <thead className="sticky top-0 z-10 bg-[var(--gn-app)]/95 backdrop-blur">
            <tr className="border-b border-[var(--gn-border)] text-[10.5px] font-medium text-[var(--gn-text-muted)]">
              {selectable ? (
                <th className="w-10 px-4 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all rows"
                    checked={allSelected}
                    onChange={() =>
                      onSelectedChange?.(
                        allSelected ? new Set() : new Set(rows.map((row) => getId(row)))
                      )
                    }
                    className="h-3.5 w-3.5 rounded accent-[var(--gn-primary)]"
                  />
                </th>
              ) : null}
              {visibleColumns.map((column) => (
                <th key={column.key} className={`whitespace-nowrap px-3 py-2.5 font-medium ${column.className ?? ""}`}>
                  {column.sortable && onSortChange ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSortChange(
                          sort?.key === column.key
                            ? sort.dir === "desc"
                              ? { key: column.key, dir: "asc" }
                              : null
                            : { key: column.key, dir: "desc" }
                        )
                      }
                      className="inline-flex items-center gap-1 transition hover:text-[var(--gn-text)]"
                    >
                      {column.label}
                      {sort?.key === column.key ? (
                        sort.dir === "desc" ? (
                          <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUp className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowDown className="h-3 w-3 opacity-25" />
                      )}
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
              {rowActions ? <th className="w-12 px-3 py-2.5 text-right font-medium">Actions</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--gn-border)]">
            {isLoading ? (
              Array.from({ length: skeletonRows }).map((_, index) => (
                <tr key={`skeleton-${index}`}>
                  {selectable ? <td className="px-4 py-3"><div className="gn-shimmer h-4 w-4 rounded" /></td> : null}
                  {visibleColumns.map((column) => (
                    <td key={column.key} className="px-3 py-3">
                      <div className="gn-shimmer h-4 rounded" style={{ width: `${50 + ((index * 17 + column.key.length * 7) % 40)}%` }} />
                    </td>
                  ))}
                  {rowActions ? <td className="px-3 py-3"><div className="gn-shimmer ml-auto h-6 w-8 rounded-full" /></td> : null}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0)}>
                  <EmptyState
                    icon={EmptyIcon}
                    title={emptyTitle}
                    description={emptyDescription}
                    action={emptyAction}
                  />
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const id = getId(row);
                const isSelected = selected?.has(id);
                return (
                  <tr
                    key={id}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`transition duration-150 ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${isSelected ? "bg-[var(--gn-mint)]/40" : "hover:bg-[var(--gn-mint)]/30"}`}
                  >
                    {selectable ? (
                      <td className="px-4 py-2.5" onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label="Select row"
                          checked={Boolean(isSelected)}
                          onChange={() => {
                            const next = new Set(selected);
                            if (next.has(id)) next.delete(id);
                            else next.add(id);
                            onSelectedChange?.(next);
                          }}
                          className="h-3.5 w-3.5 rounded accent-[var(--gn-primary)]"
                        />
                      </td>
                    ) : null}
                    {visibleColumns.map((column) => (
                      <td key={column.key} className={`px-3 py-2.5 text-[12px] text-[var(--gn-text)] ${column.className ?? ""}`}>
                        {column.render(row)}
                      </td>
                    ))}
                    {rowActions ? (
                      <td className="px-3 py-2.5 text-right" onClick={(event) => event.stopPropagation()}>
                        {rowActions(row)}
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {footer ? <div className="border-t border-[var(--gn-border)] px-4 py-2.5">{footer}</div> : null}
    </div>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-[10.5px] tabular-nums text-[var(--gn-text-muted)]">
        {start}–{end} of {total}
      </p>
      <div className="flex items-center gap-1.5">
        {onPageSizeChange ? (
          <select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            aria-label="Rows per page"
            className="h-7 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2 text-[10.5px] text-[var(--gn-text)] outline-none"
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        ) : null}
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--gn-border)] text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/50 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="px-1 text-[10.5px] tabular-nums text-[var(--gn-text-muted)]">
          {page} / {pageCount}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--gn-border)] text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/50 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)]"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function BulkBar({
  count,
  children,
  onClear,
}: {
  count: number;
  children: ReactNode;
  onClear: () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="gn-pop-in flex flex-wrap items-center gap-2 rounded-[12px] bg-[var(--gn-mint)] px-3 py-2">
      <span className="text-[11.5px] font-semibold tabular-nums text-[var(--gn-primary)]">
        {count} selected
      </span>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
      <button
        type="button"
        onClick={onClear}
        className="ml-auto text-[10.5px] font-medium text-[var(--gn-primary)] underline-offset-2 hover:underline"
      >
        Clear
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Empty / error states                                                       */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon: Icon = Search,
  title,
  description,
  action,
  compact = false,
}: {
  icon?: typeof Search;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center ${compact ? "gap-2 py-7" : "gap-3 py-12"}`}>
      <span className={`flex items-center justify-center rounded-[12px] bg-[var(--gn-mint)] text-[var(--gn-primary)] ${compact ? "h-8 w-8" : "h-10 w-10"}`}>
        <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} />
      </span>
      <div>
        <p className="text-[12.5px] font-semibold text-[var(--gn-text)]">{title}</p>
        {description ? (
          <p className="mx-auto mt-0.5 max-w-sm text-[11px] leading-5 text-[var(--gn-text-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] border border-red-200 bg-red-50/60 px-6 py-10 text-center dark:border-red-900/50 dark:bg-red-950/20">
      <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300">
        <AlertTriangle className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[13px] font-semibold text-red-800 dark:text-red-200">{title}</p>
        {description ? (
          <p className="mx-auto mt-0.5 max-w-md text-[11.5px] leading-5 text-red-700/80 dark:text-red-300/80">
            {description}
          </p>
        ) : null}
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading page">
      <div className="gn-shimmer h-8 w-56 rounded-[10px]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="gn-shimmer h-[72px] rounded-[16px]" />
        ))}
      </div>
      <div className="gn-shimmer h-[320px] rounded-[16px]" />
      {rows > 3 ? <div className="gn-shimmer h-[240px] rounded-[16px]" /> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Forms                                                                      */
/* -------------------------------------------------------------------------- */

export function FormCard({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <SectionCard title={title} description={description} actions={actions}>
      <div className="space-y-4">{children}</div>
    </SectionCard>
  );
}

export function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-[11px] font-medium text-[var(--gn-text-muted)]">
        {label}
        {required ? <span className="ml-0.5 text-[var(--gn-negative-text)]">*</span> : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="mt-1 flex items-center gap-1 text-[10.5px] text-[var(--gn-negative-text)]">
          <AlertTriangle className="h-3 w-3" /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-[10.5px] text-[var(--gn-text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} h-9 ${props.className ?? ""}`} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputClass} min-h-[88px] resize-y py-2 ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputClass} h-9 ${props.className ?? ""}`} />;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-center justify-between gap-3 rounded-[12px] border border-[var(--gn-border)] px-3 py-2.5 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <span className="min-w-0">
        <span className="block text-[12px] font-medium text-[var(--gn-text)]">{label}</span>
        {description ? (
          <span className="block text-[10.5px] text-[var(--gn-text-muted)]">{description}</span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${
          checked ? "bg-[var(--gn-btn)]" : "bg-[var(--gn-surface-sage)]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? "left-[18px]" : "left-0.5"
          }`}
        />
      </button>
    </label>
  );
}

export function StickySummary({
  title = "Summary",
  children,
  footer,
}: {
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <aside className="space-y-4 xl:sticky xl:top-4">
      <SectionCard title={title}>{children}</SectionCard>
      {footer ? <Card>{footer}</Card> : null}
    </aside>
  );
}

export function StickyActionBar({
  children,
  dirty,
  message = "Unsaved changes",
}: {
  children: ReactNode;
  dirty?: boolean;
  message?: string;
}) {
  return (
    <div className="sticky bottom-0 z-20 -mx-1 flex flex-wrap items-center justify-between gap-2 rounded-t-[16px] border-t border-[var(--gn-border)] bg-[var(--gn-app)]/95 px-3 py-2.5 backdrop-blur">
      <span className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--gn-text-muted)]">
        {dirty ? (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {message}
          </>
        ) : (
          <>
            <Check className="h-3 w-3 text-[var(--gn-positive-text)]" />
            All changes saved
          </>
        )}
      </span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function DangerZone({
  title = "Danger zone",
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[16px] border border-red-300 bg-red-50 p-5 dark:border-red-900/60 dark:bg-red-950/25">
      <h2 className="flex items-center gap-2 text-[14px] font-semibold text-red-900 dark:text-red-100">
        <AlertTriangle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-300" />
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-[11.5px] leading-5 text-red-800 dark:text-red-200">{description}</p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function DetailRow({
  label,
  value,
  className = "",
}: {
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-start justify-between gap-3 py-1.5 text-[12px] ${className}`}>
      <dt className="shrink-0 text-[var(--gn-text-muted)]">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-[var(--gn-text)]">{value}</dd>
    </div>
  );
}

export function CountPill({
  count,
  tone = "mint",
}: {
  count: number | string;
  tone?: "mint" | "pink" | "amber" | "neutral";
}) {
  const tones = {
    mint: "bg-[var(--gn-mint)] text-[var(--gn-primary)]",
    pink: "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300",
    neutral: "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]",
  } as const;
  return (
    <span className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums ${tones[tone]}`}>
      {count}
    </span>
  );
}

export function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
