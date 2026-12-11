"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CalendarDays,
  ChevronDown,
  Filter,
  IndianRupee,
  LifeBuoy,
  Loader2,
  Mail,
  Minus,
  RefreshCw,
  Search,
  ShoppingCart,
  Star,
  Users,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  AdminErrorState,
  AdminSkeleton,
} from "@/components/admin/ui";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface SeriesPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
}

interface DashboardData {
  range: { key: string; label: string; from: string; to: string };
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    newCustomers: number;
    totalCustomers: number;
    pendingOrders: number;
    lowStockCount: number;
    aov: number;
    openTickets: number;
    trends: {
      revenue: { current: number; previous: number };
      orders: { current: number; previous: number };
      customers: { current: number; previous: number };
      tickets: { current: number; previous: number };
    };
  };
  statusCounts: Record<string, number>;
  statusCountsByPeriod: {
    month: Record<string, number>;
    last30: Record<string, number>;
    all: Record<string, number>;
  };
  revenueSeries: {
    sevenDays: SeriesPoint[];
    thirtyDays: SeriesPoint[];
    month: SeriesPoint[];
  };
  recentOrders: RecentOrder[];
  attention: {
    pendingOrders: number;
    lowStockCount: number;
    openTickets: number;
    unreadMessages: number;
    pendingReviews: number;
  };
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  totalAmount: string | number;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  city?: string;
  state?: string;
  itemsCount: number;
}

interface AdminMe {
  username?: string;
  email?: string;
  role?: string;
}

type Trend = { direction: "up" | "down" | "flat"; label: string };

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const RANGE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "month", label: "This month" },
  { value: "custom", label: "Custom" },
];

const DONUT_GROUPS = [
  { key: "pending", label: "Pending", statuses: ["PENDING_PAYMENT", "PLACED"], color: "#e7a84b" },
  { key: "confirmed", label: "Confirmed", statuses: ["CONFIRMED"], color: "#79d6ab" },
  { key: "processing", label: "Processing", statuses: ["PROCESSING"], color: "#c9f2da" },
  { key: "packed", label: "Packed", statuses: ["PACKED"], color: "#48a97c" },
  { key: "shipped", label: "Shipped", statuses: ["SHIPPED"], color: "#8fe0b8" },
  { key: "out_for_delivery", label: "Out for delivery", statuses: ["OUT_FOR_DELIVERY"], color: "#266b4d" },
  { key: "delivered", label: "Delivered", statuses: ["DELIVERED"], color: "#1f4d3b" },
  { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED"], color: "#e08b8b" },
];

const PAYMENT_FILTERS = ["ALL", "PAID", "PENDING", "FAILED", "COD"] as const;

const numberFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
}

function useCountUp(value: number, duration = 750) {
  const reducedMotion = usePrefersReducedMotion();
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (reducedMotion) {
      fromRef.current = value;
      return;
    }
    const from = fromRef.current;
    if (from === value) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reducedMotion]);

  return reducedMotion ? value : display;
}

function MoneyValue({ amount }: { amount: number }) {
  const animated = useCountUp(amount);
  return (
    <>
      <span className="mr-0.5 align-baseline text-[16px] font-semibold text-[var(--gn-text-muted)]">
        ₹
      </span>
      {numberFormatter.format(Math.round(animated))}
    </>
  );
}

function NumberValue({ value }: { value: number }) {
  const animated = useCountUp(value);
  return <>{numberFormatter.format(Math.round(animated))}</>;
}

function trendOf(current: number, previous: number): Trend {
  if (previous <= 0) return { direction: "flat", label: "No change" };
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return { direction: "flat", label: "0%" };
  return { direction: pct > 0 ? "up" : "down", label: `${pct > 0 ? "+" : ""}${pct}%` };
}

function compactINR(value: number) {
  const trim = (text: string) => text.replace(/\.0$/, "");
  if (value >= 1_00_00_000) return `₹${trim((value / 1_00_00_000).toFixed(1))}Cr`;
  if (value >= 1_00_000) return `₹${trim((value / 1_00_000).toFixed(1))}L`;
  if (value >= 1_000) return `₹${trim((value / 1_000).toFixed(1))}k`;
  return `₹${Math.round(value)}`;
}

function titleCase(value: string) {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                      */
/* -------------------------------------------------------------------------- */

function DeltaBadge({ trend }: { trend: Trend }) {
  const tone =
    trend.direction === "up"
      ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]"
      : trend.direction === "down"
        ? "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]"
        : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]";
  const Icon =
    trend.direction === "up" ? ArrowUpRight : trend.direction === "down" ? ArrowDownRight : Minus;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums ${tone}`}
    >
      <Icon className="h-2.5 w-2.5" aria-hidden="true" />
      {trend.label}
    </span>
  );
}

function LiveChip() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gn-positive-bg)] px-2 py-0.5 text-[9px] font-semibold text-[var(--gn-positive-text)]">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--gn-positive-text)] opacity-40" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--gn-positive-text)]" />
      </span>
      LIVE
    </span>
  );
}

function PillMenu<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const active = options.find((option) => option.value === value);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="inline-flex items-center gap-1 rounded-full bg-[var(--gn-mint)] px-2.5 py-1.5 text-[10.5px] font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-mint-strong)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
      >
        {active?.label}
        <ChevronDown className={`h-3 w-3 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 cursor-default"
          />
          <div
            role="menu"
            className="gn-pop-in absolute right-0 top-9 z-40 w-40 rounded-[14px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-1.5 shadow-[0_24px_60px_-24px_rgba(12,46,31,0.45)]"
          >
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={option.value === value}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-[9px] px-2.5 py-1.5 text-left text-[11px] transition ${
                  option.value === value
                    ? "bg-[var(--gn-mint)] font-semibold text-[var(--gn-text)]"
                    : "text-[var(--gn-text)] hover:bg-[var(--gn-surface-sage)]"
                }`}
              >
                {option.label}
                {option.value === value && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--gn-primary)]" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MiniKpi({
  label,
  icon: Icon,
  value,
  trend,
  caption,
}: {
  label: string;
  icon: typeof IndianRupee;
  value: React.ReactNode;
  trend?: Trend;
  caption: string;
}) {
  return (
    <div className="gn-lift h-full rounded-[14px] bg-[var(--gn-surface)] p-3.5 shadow-[0_1px_2px_rgba(12,46,31,0.04)]">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate pt-1 text-[11px] font-medium text-[var(--gn-text-muted)]">
          {label}
        </p>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--gn-btn)] text-[var(--gn-btn-text)]">
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className="mt-2 truncate text-[26px] font-bold leading-none tracking-tight tabular-nums text-[var(--gn-text)]">
        {value}
      </p>
      <div className="mt-2 flex min-h-[18px] flex-wrap items-center gap-1.5">
        {trend && (
          <>
            <DeltaBadge trend={trend} />
            <span className="text-[9.5px] text-[var(--gn-text-muted)]">vs last period</span>
          </>
        )}
      </div>
      <p className="mt-1 truncate text-[10.5px] text-[var(--gn-text-muted)]">{caption}</p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Welcome banner + KPI cards                                                 */
/* -------------------------------------------------------------------------- */

function WelcomeBanner({
  name,
  kpis,
  className = "",
}: {
  name: string;
  kpis: DashboardData["kpis"] | undefined;
  className?: string;
}) {
  const revenueTrend = trendOf(kpis?.trends.revenue.current || 0, kpis?.trends.revenue.previous || 0);
  const ordersTrend = trendOf(kpis?.trends.orders.current || 0, kpis?.trends.orders.previous || 0);
  const customersTrend = trendOf(
    kpis?.trends.customers.current || 0,
    kpis?.trends.customers.previous || 0
  );
  const ticketsTrend = trendOf(kpis?.trends.tickets.current || 0, kpis?.trends.tickets.previous || 0);

  return (
    <section
      className={`flex flex-col rounded-[18px] bg-[var(--gn-mint)] p-4 sm:p-5 ${className}`}
      aria-label="Welcome summary"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold leading-tight text-[var(--gn-text)]">
            Welcome back, {name}!
          </h2>
          <p className="mt-0.5 text-[11.5px] text-[var(--gn-text-muted)]">
            Here&apos;s what&apos;s happening across your store today.
          </p>
        </div>
        <Link
          href="/admin/reports"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--gn-btn)] px-3.5 py-2 text-[11px] font-semibold text-[var(--gn-btn-text)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gn-mint)]"
        >
          View reports
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-4 grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <MiniKpi
          label="Total Revenue"
          icon={IndianRupee}
          value={<MoneyValue amount={kpis?.totalRevenue || 0} />}
          trend={revenueTrend}
          caption={`Avg order ${formatINR(kpis?.aov || 0)}`}
        />
        <MiniKpi
          label="Total Orders"
          icon={ShoppingCart}
          value={<NumberValue value={kpis?.totalOrders || 0} />}
          trend={ordersTrend}
          caption={`${kpis?.pendingOrders || 0} awaiting action`}
        />
        <MiniKpi
          label="Customers"
          icon={Users}
          value={<NumberValue value={kpis?.totalCustomers || 0} />}
          trend={customersTrend}
          caption="Registered in your store"
        />
        <MiniKpi
          label="Open Tickets"
          icon={LifeBuoy}
          value={<NumberValue value={kpis?.openTickets || 0} />}
          trend={ticketsTrend}
          caption="Support conversations open"
        />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Orders by status donut                                                     */
/* -------------------------------------------------------------------------- */

function StatusDonut({
  periods,
  className = "",
}: {
  periods: DashboardData["statusCountsByPeriod"] | undefined;
  className?: string;
}) {
  const [period, setPeriod] = useState<"month" | "last30" | "all">("month");
  const counts = useMemo(() => periods?.[period] || {}, [periods, period]);

  const groups = useMemo(
    () =>
      DONUT_GROUPS.map((group) => ({
        ...group,
        count: group.statuses.reduce((sum, status) => sum + (counts[status] || 0), 0),
      })),
    [counts]
  );
  const total = groups.reduce((sum, group) => sum + group.count, 0);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <section
      className={`gn-lift flex flex-col rounded-[18px] bg-[var(--gn-surface)] p-5 shadow-[var(--gn-card-shadow)] ${className}`}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-tight text-[var(--gn-text)]">
            Orders by status
          </h2>
          <p className="mt-0.5 text-[11px] text-[var(--gn-text-muted)]">Current pipeline</p>
        </div>
        <PillMenu
          value={period}
          onChange={setPeriod}
          ariaLabel="Order status period"
          options={[
            { value: "month", label: "This month" },
            { value: "last30", label: "Last 30 days" },
            { value: "all", label: "All time" },
          ]}
        />
      </header>

      <div className="mt-3 flex justify-center">
        <div className="relative">
          <svg
            viewBox="0 0 120 120"
            className="h-[148px] w-[148px] -rotate-90"
            role="img"
            aria-label={
              total > 0
                ? `Orders by status: ${groups.map((group) => `${group.label} ${group.count}`).join(", ")}`
                : "No orders yet"
            }
          >
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="var(--gn-track)"
              strokeWidth="14"
            />
            {total > 0 &&
              groups.map((group) => {
                if (group.count === 0) return null;
                const fraction = group.count / total;
                const dash = Math.max(fraction * circumference - 2, 1);
                const segment = (
                  <circle
                    key={group.key}
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={group.color}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={-offset}
                    className="transition-all duration-500"
                  />
                );
                offset += fraction * circumference;
                return segment;
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[24px] font-bold leading-none tabular-nums text-[var(--gn-text)]">
              {total}
            </span>
            <span className="mt-1 text-[10px] text-[var(--gn-text-muted)]">orders</span>
          </div>
        </div>
      </div>

      {total === 0 ? (
        <p className="mt-1 text-center text-[10.5px] text-[var(--gn-text-muted)]">No orders yet</p>
      ) : (
        <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 min-[420px]:grid-cols-2">
          {groups.map((group) => (
            <li key={group.key} className="flex min-w-0 items-center gap-1.5 text-[10.5px]">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: group.color }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate text-[var(--gn-text-muted)]">
                {group.label}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-[var(--gn-text)]">
                {group.count}
              </span>
              <span className="w-7 shrink-0 text-right tabular-nums text-[var(--gn-text-muted)]">
                {Math.round((group.count / total) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Revenue chart                                                              */
/* -------------------------------------------------------------------------- */

type RevenueMode = "sevenDays" | "thirtyDays" | "month";

function RevenueCard({
  series,
  className = "",
}: {
  series: DashboardData["revenueSeries"] | undefined;
  className?: string;
}) {
  const [mode, setMode] = useState<RevenueMode>("sevenDays");
  const points = series?.[mode] || [];
  const total = points.reduce((sum, point) => sum + point.revenue, 0);
  const max = Math.max(...points.map((point) => point.revenue), 0);
  const peakIndex = points.reduce(
    (best, point, index) => (point.revenue > (points[best]?.revenue || 0) ? index : best),
    0
  );
  const hasRevenue = total > 0;

  const title =
    mode === "sevenDays"
      ? "Revenue · last 7 days"
      : mode === "thirtyDays"
        ? "Revenue · last 30 days"
        : "Revenue · this month";
  const totalCaption =
    mode === "sevenDays"
      ? "across the week"
      : mode === "thirtyDays"
        ? "across 30 days"
        : "this month";

  return (
    <section
      className={`gn-lift rounded-[18px] bg-[var(--gn-surface)] p-5 shadow-[var(--gn-card-shadow)] ${className}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold leading-tight text-[var(--gn-text)]">
              {title}
            </h2>
            <LiveChip />
          </div>
          <p className="mt-0.5 text-[11px] text-[var(--gn-text-muted)]">
            <span className="font-semibold tabular-nums text-[var(--gn-text)]">
              {formatINR(total)}
            </span>{" "}
            {totalCaption}
          </p>
        </div>
        <PillMenu
          value={mode}
          onChange={setMode}
          ariaLabel="Revenue chart range"
          options={[
            { value: "sevenDays", label: "7 days" },
            { value: "thirtyDays", label: "30 days" },
            { value: "month", label: "This month" },
          ]}
        />
      </header>

      <div className="relative mt-4">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-[22px] top-[40px] flex flex-col justify-between"
          aria-hidden="true"
        >
          {[0, 1, 2, 3].map((line) => (
            <div key={line} className="border-t border-dashed border-[var(--gn-border)]" />
          ))}
        </div>

        <div className="relative flex h-[206px] items-stretch gap-1 sm:gap-2">
          {points.map((point, index) => {
            const height = max > 0 ? (point.revenue / max) * 100 : 0;
            const isPeak = hasRevenue && index === peakIndex;
            const showLabel =
              points.length <= 7 || index === peakIndex || index % 5 === 0;
            const share = total > 0 ? Math.round((point.revenue / total) * 100) : 0;
            return (
              <div
                key={point.date}
                className="group flex min-w-0 flex-1 flex-col items-center"
                title={`${point.label}: ${formatINR(point.revenue)} · ${point.orders} order${
                  point.orders === 1 ? "" : "s"
                }`}
              >
                <div className="flex h-[40px] flex-col items-center justify-end gap-0.5 pb-1">
                  {showLabel && (
                    <>
                      <span
                        className={`whitespace-nowrap text-[8.5px] font-semibold tabular-nums ${
                          isPeak ? "text-[var(--gn-text)]" : "text-[var(--gn-text-muted)]"
                        }`}
                      >
                        {compactINR(point.revenue)}
                      </span>
                      <span
                        className={`rounded-full px-1 text-[7.5px] font-semibold tabular-nums ${
                          isPeak
                            ? "bg-[var(--gn-mint)] text-[var(--gn-primary)]"
                            : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"
                        }`}
                      >
                        {share}%
                      </span>
                    </>
                  )}
                </div>
                <div className="relative flex w-full flex-1 items-end justify-center">
                  <div
                    className={`gn-chart-bar w-full max-w-[34px] rounded-t-[7px] transition-[filter] duration-150 group-hover:brightness-95 ${
                      isPeak ? "gn-bar-mint-strong" : "gn-bar-dotted"
                    }`}
                    style={{
                      height:
                        point.revenue > 0 ? `${Math.max(height, 3)}%` : "6px",
                      animationDelay: `${index * 40}ms`,
                    }}
                  />
                </div>
                <span className="mt-1.5 h-4 whitespace-nowrap text-[9px] text-[var(--gn-text-muted)]">
                  {point.label}
                </span>
              </div>
            );
          })}
        </div>

        {!hasRevenue && (
          <p className="mt-1 text-center text-[10.5px] text-[var(--gn-text-muted)]">
            No revenue recorded yet
          </p>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Needs attention                                                            */
/* -------------------------------------------------------------------------- */

function AttentionCard({
  attention,
  className = "",
}: {
  attention: DashboardData["attention"] | undefined;
  className?: string;
}) {
  const rows = [
    {
      href: "/admin/orders",
      label: "Pending orders",
      count: attention?.pendingOrders || 0,
      icon: ShoppingCart,
      always: true,
    },
    {
      href: "/admin/inventory",
      label: "Low stock items",
      count: attention?.lowStockCount || 0,
      icon: Boxes,
      always: true,
    },
    {
      href: "/admin/support",
      label: "Open tickets",
      count: attention?.openTickets || 0,
      icon: LifeBuoy,
      always: true,
    },
    {
      href: "/admin/messages",
      label: "Unread messages",
      count: attention?.unreadMessages || 0,
      icon: Mail,
      always: false,
    },
    {
      href: "/admin/reviews",
      label: "Pending reviews",
      count: attention?.pendingReviews || 0,
      icon: Star,
      always: false,
    },
  ].filter((row) => row.always || row.count > 0);

  return (
    <section
      className={`gn-lift flex flex-col rounded-[18px] bg-[var(--gn-surface)] p-5 shadow-[var(--gn-card-shadow)] ${className}`}
    >
      <header>
        <h2 className="text-[15px] font-semibold leading-tight text-[var(--gn-text)]">
          Needs attention
        </h2>
        <p className="mt-0.5 text-[11px] text-[var(--gn-text-muted)]">
          Jump straight to what matters
        </p>
      </header>

      <ul className="mt-2.5 flex-1 space-y-0.5">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <li key={row.href}>
              <Link
                href={row.href}
                className="group flex items-center gap-2.5 rounded-[12px] px-1.5 py-2.5 transition hover:bg-[var(--gn-mint)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[var(--gn-text)]">
                  {row.label}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                    row.count > 0
                      ? "bg-[var(--gn-mint)] text-[var(--gn-primary)]"
                      : "bg-[var(--gn-neutral-bg)] text-[var(--gn-neutral-text)]"
                  }`}
                >
                  {row.count}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--gn-text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--gn-text)]" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Recent orders table                                                        */
/* -------------------------------------------------------------------------- */

function PaymentBadge({ status, method }: { status: string; method: string }) {
  if (method === "COD" && !["PAID", "COD_COLLECTED"].includes(status)) {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-500" aria-hidden="true" />
        COD
      </span>
    );
  }
  return <StatusBadge status={status} />;
}

function RecentOrdersCard({
  orders,
  onSelect,
}: {
  orders: RecentOrder[];
  onSelect: (order: RecentOrder) => void;
}) {
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<(typeof PAYMENT_FILTERS)[number]>("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const seen = useRef<Set<string>>(new Set());
  const [freshIds, setFreshIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (orders.length === 0) return;
    const firstLoad = seen.current.size === 0;
    const fresh = orders.filter((order) => !seen.current.has(order.id)).map((order) => order.id);
    orders.forEach((order) => seen.current.add(order.id));
    if (!firstLoad && fresh.length > 0) {
      setFreshIds(new Set(fresh));
      const timer = window.setTimeout(() => setFreshIds(new Set()), 2400);
      return () => window.clearTimeout(timer);
    }
  }, [orders]);

  const visible = useMemo(
    () =>
      orders.filter((order) => {
        if (search && !order.orderNumber.toLowerCase().includes(search.toLowerCase())) return false;
        if (paymentFilter === "ALL") return true;
        if (paymentFilter === "PAID") return order.paymentStatus === "PAID";
        if (paymentFilter === "PENDING") return order.paymentStatus === "PENDING";
        if (paymentFilter === "FAILED") return order.paymentStatus === "FAILED";
        return order.paymentMethod === "COD";
      }),
    [orders, search, paymentFilter]
  );

  const allChecked = visible.length > 0 && visible.every((order) => checked.has(order.id));
  const toggleAll = () => {
    setChecked((current) => {
      const next = new Set(current);
      if (allChecked) visible.forEach((order) => next.delete(order.id));
      else visible.forEach((order) => next.add(order.id));
      return next;
    });
  };
  const toggleChecked = (id: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section className="gn-lift overflow-hidden rounded-[18px] bg-[var(--gn-surface)] shadow-[var(--gn-card-shadow)]">
      <header className="flex flex-col gap-3 p-5 pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-tight text-[var(--gn-text)]">
            Recent orders
          </h2>
          <p className="mt-0.5 text-[11px] text-[var(--gn-text-muted)]">
            The latest activity in your store
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--gn-text-muted)]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by order ID"
              aria-label="Search recent orders by order ID"
              className="h-9 w-[178px] rounded-full border border-[var(--gn-border)] bg-[var(--gn-app)] pl-8 pr-3 text-[11px] text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((current) => !current)}
              aria-label="Filter recent orders"
              aria-expanded={filterOpen}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                paymentFilter === "ALL"
                  ? "border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/50"
                  : "border-[var(--gn-primary)] bg-[var(--gn-mint)] text-[var(--gn-primary)]"
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
            </button>
            {filterOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close filter"
                  onClick={() => setFilterOpen(false)}
                  className="fixed inset-0 z-30 cursor-default"
                />
                <div className="gn-pop-in absolute right-0 top-10 z-40 w-40 rounded-[14px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-1.5 shadow-[0_24px_60px_-24px_rgba(12,46,31,0.45)]">
                  <p className="px-2.5 pb-1 pt-1 text-[9.5px] font-medium text-[var(--gn-text-muted)]">
                    Payment
                  </p>
                  {PAYMENT_FILTERS.map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => {
                        setPaymentFilter(filter);
                        setFilterOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-[9px] px-2.5 py-1.5 text-left text-[11px] transition ${
                        paymentFilter === filter
                          ? "bg-[var(--gn-mint)] font-semibold text-[var(--gn-text)]"
                          : "text-[var(--gn-text)] hover:bg-[var(--gn-surface-sage)]"
                      }`}
                    >
                      {filter === "ALL" ? "All payments" : filter === "COD" ? "Cash on delivery" : titleCase(filter)}
                      {paymentFilter === filter && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--gn-primary)]" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <Link
            href="/admin/orders"
            className="inline-flex h-9 items-center gap-1 rounded-full bg-[var(--gn-btn)] px-3.5 text-[11px] font-semibold text-[var(--gn-btn-text)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
          >
            View all
          </Link>
        </div>
      </header>

      {visible.length === 0 ? (
        <div className="flex items-center justify-center gap-3 border-t border-[var(--gn-border)] px-5 py-9 text-center">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
            <ShoppingCart className="h-4 w-4" />
          </span>
          <p className="max-w-sm text-[11.5px] leading-5 text-[var(--gn-text-muted)]">
            {orders.length === 0
              ? "No orders yet. Orders placed on the storefront will appear here immediately."
              : "No orders match this search or filter."}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="border-y border-[var(--gn-border)] bg-[var(--gn-app)]/70 text-[10px] font-medium text-[var(--gn-text-muted)]">
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      aria-label="Select all recent orders"
                      checked={allChecked}
                      onChange={toggleAll}
                      className="h-3.5 w-3.5 rounded accent-[var(--gn-primary)]"
                    />
                  </th>
                  <th className="px-3 py-2.5 font-medium">Order ID</th>
                  <th className="px-3 py-2.5 font-medium">Customer</th>
                  <th className="px-3 py-2.5 font-medium">Items</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Time</th>
                  <th className="px-3 py-2.5 font-medium">Payment method</th>
                  <th className="px-3 py-2.5 font-medium">Total</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--gn-border)]">
                {visible.map((order) => {
                  const created = new Date(order.createdAt);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => onSelect(order)}
                      className={`cursor-pointer transition hover:bg-[var(--gn-mint)]/40 ${
                        freshIds.has(order.id) ? "gn-row-highlight" : ""
                      }`}
                    >
                      <td className="px-4 py-2.5" onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select order ${order.orderNumber}`}
                          checked={checked.has(order.id)}
                          onChange={() => toggleChecked(order.id)}
                          className="h-3.5 w-3.5 rounded accent-[var(--gn-primary)]"
                        />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => onSelect(order)}
                          className="text-[11.5px] font-semibold text-[var(--gn-text)] hover:underline"
                        >
                          {order.orderNumber}
                        </button>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="max-w-[150px] truncate text-[11.5px] font-medium text-[var(--gn-text)]">
                          {order.customerName}
                        </p>
                        <p className="text-[9.5px] text-[var(--gn-text-muted)]">
                          {order.customerPhone}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11px] tabular-nums text-[var(--gn-text-muted)]">
                        {order.itemsCount} item{order.itemsCount === 1 ? "" : "s"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-[var(--gn-text-muted)]">
                        {created.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11px] tabular-nums text-[var(--gn-text-muted)]">
                        {created.toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-[var(--gn-text-muted)]">
                        {order.paymentMethod === "COD"
                          ? "Cash on delivery"
                          : titleCase(order.paymentMethod)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11.5px] font-semibold tabular-nums text-[var(--gn-text)]">
                        {formatINR(order.totalAmount)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-col items-start gap-1">
                          <PaymentBadge
                            status={order.paymentStatus}
                            method={order.paymentMethod}
                          />
                          <StatusBadge status={order.orderStatus} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-[var(--gn-border)] border-t border-[var(--gn-border)] md:hidden">
            {visible.map((order) => {
              const created = new Date(order.createdAt);
              return (
                <li key={order.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(order)}
                    className={`flex w-full flex-col gap-2 px-4 py-3 text-left transition hover:bg-[var(--gn-mint)]/40 ${
                      freshIds.has(order.id) ? "gn-row-highlight" : ""
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold text-[var(--gn-text)]">
                        {order.orderNumber}
                      </span>
                      <span className="text-[11.5px] font-semibold tabular-nums text-[var(--gn-text)]">
                        {formatINR(order.totalAmount)}
                      </span>
                    </span>
                    <span className="flex items-center justify-between gap-2 text-[10px] text-[var(--gn-text-muted)]">
                      <span className="truncate">
                        {order.customerName} · {order.itemsCount} item
                        {order.itemsCount === 1 ? "" : "s"}
                      </span>
                      <span className="shrink-0">
                        {created.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <PaymentBadge status={order.paymentStatus} method={order.paymentMethod} />
                      <StatusBadge status={order.orderStatus} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Range picker                                                               */
/* -------------------------------------------------------------------------- */

function RangePicker({
  range,
  onRangeChange,
  appliedCustom,
  onCustomApply,
}: {
  range: string;
  onRangeChange: (range: string) => void;
  appliedCustom: { from: string; to: string } | null;
  onCustomApply: (value: { from: string; to: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(appliedCustom?.from || "");
  const [to, setTo] = useState(appliedCustom?.to || "");

  const label =
    range === "custom" && appliedCustom
      ? `${new Date(appliedCustom.from).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        })} – ${new Date(appliedCustom.to).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        })}`
      : RANGE_OPTIONS.find((option) => option.value === range)?.label || "7 days";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Choose dashboard date range"
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--gn-mint)] px-3.5 text-[11.5px] font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-mint-strong)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
      >
        <CalendarDays className="h-3.5 w-3.5" />
        {label}
        <ChevronDown className={`h-3 w-3 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close date range"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-30 cursor-default"
          />
          <div className="gn-pop-in absolute right-0 top-10 z-40 w-60 rounded-[14px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-2 shadow-[0_24px_60px_-24px_rgba(12,46,31,0.45)]">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onRangeChange(option.value);
                  if (option.value !== "custom") setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-[9px] px-3 py-2 text-left text-[12px] transition ${
                  range === option.value
                    ? "bg-[var(--gn-mint)] font-semibold text-[var(--gn-text)]"
                    : "text-[var(--gn-text)] hover:bg-[var(--gn-surface-sage)]"
                }`}
              >
                {option.label}
                {range === option.value && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--gn-primary)]" />
                )}
              </button>
            ))}
            {range === "custom" && (
              <div className="mt-2 space-y-2 border-t border-[var(--gn-border)] p-2 pb-1">
                <label className="block text-[10px] text-[var(--gn-text-muted)]">
                  From
                  <input
                    type="date"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                    className="mt-1 h-8 w-full rounded-[8px] border border-[var(--gn-border)] bg-[var(--gn-app)] px-2 text-[11px] text-[var(--gn-text)] outline-none focus:border-[var(--gn-accent)]"
                  />
                </label>
                <label className="block text-[10px] text-[var(--gn-text-muted)]">
                  To
                  <input
                    type="date"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                    className="mt-1 h-8 w-full rounded-[8px] border border-[var(--gn-border)] bg-[var(--gn-app)] px-2 text-[11px] text-[var(--gn-text)] outline-none focus:border-[var(--gn-accent)]"
                  />
                </label>
                <button
                  type="button"
                  disabled={!from || !to}
                  onClick={() => {
                    onCustomApply({ from, to });
                    setOpen(false);
                  }}
                  className="w-full rounded-full bg-[var(--gn-btn)] px-3 py-1.5 text-[11px] font-semibold text-[var(--gn-btn-text)] transition disabled:cursor-not-allowed disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)]"
                >
                  Apply range
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminDashboardPage() {
  const router = useRouter();
  const [range, setRange] = useState("7d");
  const [appliedCustom, setAppliedCustom] = useState<{ from: string; to: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery<DashboardData>({
    queryKey: ["admin-dashboard", range, appliedCustom],
    queryFn: async () => {
      const params = new URLSearchParams({ range });
      if (range === "custom" && appliedCustom) {
        params.set("from", appliedCustom.from);
        params.set("to", appliedCustom.to);
      }
      const res = await fetch(`/api/admin/dashboard?${params.toString()}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load dashboard");
      return json.data;
    },
    refetchInterval: 15000,
  });

  const { data: me } = useQuery<AdminMe>({
    queryKey: ["admin-me"],
    queryFn: async () => {
      const res = await fetch("/api/admin/auth/me");
      const json = await res.json();
      return json.success ? json.data : null;
    },
    staleTime: 5 * 60 * 1000,
  });

  const refresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12.5px] text-[var(--gn-text-muted)]">
          A live view of your store, orders, and support queue.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <RangePicker
            range={range}
            onRangeChange={setRange}
            appliedCustom={appliedCustom}
            onCustomApply={setAppliedCustom}
          />
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 text-[11.5px] font-semibold text-[var(--gn-text)] transition hover:bg-[var(--gn-mint)]/60 disabled:cursor-not-allowed disabled:bg-[var(--gn-neutral-bg)] disabled:text-[var(--gn-neutral-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
          >
            {refreshing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh
          </button>
        </div>
      </div>

      {isError ? (
        <AdminErrorState
          title="Couldn't load dashboard data"
          description={
            error instanceof Error
              ? error.message
              : "Check the database connection and try again."
          }
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <div className="space-y-5" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <AdminSkeleton className="h-[286px] xl:col-span-8" />
            <AdminSkeleton className="h-[286px] xl:col-span-4" />
          </div>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <AdminSkeleton className="h-[320px] xl:col-span-8" />
            <AdminSkeleton className="h-[320px] xl:col-span-4" />
          </div>
          <AdminSkeleton className="h-[300px]" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <WelcomeBanner
              name={me?.username || "Administrator"}
              kpis={data?.kpis}
              className="xl:col-span-8"
            />
            <StatusDonut periods={data?.statusCountsByPeriod} className="xl:col-span-4" />
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <RevenueCard series={data?.revenueSeries} className="xl:col-span-8" />
            <AttentionCard attention={data?.attention} className="xl:col-span-4" />
          </div>

          <RecentOrdersCard
            orders={data?.recentOrders || []}
            onSelect={(order) => router.push(`/admin/orders/${order.id}`)}
          />
        </div>
      )}
    </div>
  );
}
