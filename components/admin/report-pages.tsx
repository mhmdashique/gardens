"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CalendarDays,
  Download,
  FileSpreadsheet,
  FolderTree,
  IndianRupee,
  Package,
  ShoppingCart,
  TicketPercent,
  Users,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import {
  Button,
  Card,
  DataTable,
  ErrorState,
  PageHeader,
  PageSkeleton,
  SectionCard,
  StatCard,
  StatGrid,
  formatDate,
  useUrlState,
  type TableColumn,
} from "@/components/admin/kit";

interface ReportData {
  range: { from: string; to: string; days: number };
  totals: {
    revenue: number;
    orders: number;
    aov: number;
    delivered: number;
    cancelled: number;
    discount: number;
    shipping: number;
    items: number;
    customers: number;
    payments: number;
  };
  previous: { revenue: number; orders: number; aov: number };
  series: Array<{ key: string; label: string; revenue: number; orders: number }>;
  monthly: Array<{ key: string; label: string; revenue: number; orders: number }>;
  statusCounts: Record<string, number>;
  paymentMix: Record<string, number>;
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
  categories: Array<{ name: string; orders: number; units: number; revenue: number }>;
  coupons: Array<{ code: string; uses: number; discount: number; revenue: number }>;
  customers: Array<{ id: string; name: string; phone: string; email: string | null; orders: number; spent: number; lastOrder: string | null }>;
  inventory: Array<{ id: string; productId: string; name: string; available: number; reserved: number; threshold: number; status: string }>;
  lowStock: number;
  outOfStock: number;
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function rangeForPreset(preset: string): { from: string; to: string } {
  const now = new Date();
  const to = isoDate(now);
  if (preset === "today") return { from: to, to };
  if (preset === "7d") return { from: isoDate(new Date(now.getTime() - 6 * 86400000)), to };
  if (preset === "month") {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: isoDate(first), to };
  }
  return { from: isoDate(new Date(now.getTime() - 29 * 86400000)), to };
}

function useReport() {
  const { get } = useUrlState();
  const preset = get("range", "30d");
  const fallback = rangeForPreset(preset);
  const from = get("from", fallback.from);
  const to = get("to", fallback.to);
  return useQuery<ReportData>({
    queryKey: ["admin-reports-full", from, to],
    queryFn: async () => {
      const res = await fetch(`/api/admin/reports?from=${from}&to=${to}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to build report");
      return json.data as ReportData;
    },
  });
}

function RangePicker() {
  const { get, set } = useUrlState();
  const active = get("range", "30d");
  const presets = [
    { value: "today", label: "Today" },
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "month", label: "This month" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] p-0.5">
        {presets.map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => {
              const range = rangeForPreset(preset.value);
              set({ range: preset.value, from: range.from, to: range.to }, []);
            }}
            aria-pressed={active === preset.value}
            className={`rounded-full px-2.5 py-1.5 text-[10.5px] font-medium transition ${active === preset.value ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)]" : "text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)]"}`}
          >
            {preset.label}
          </button>
        ))}
      </span>
      <label className="inline-flex items-center gap-1 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2.5 py-1.5 text-[10.5px] text-[var(--gn-text-muted)]">
        <CalendarDays className="h-3 w-3" />
        <input type="date" value={get("from")} onChange={(event) => set({ from: event.target.value, range: "custom" }, [])} aria-label="From date" className="h-5 bg-transparent text-[10.5px] text-[var(--gn-text)] outline-none" />
        <span>→</span>
        <input type="date" value={get("to")} onChange={(event) => set({ to: event.target.value, range: "custom" }, [])} aria-label="To date" className="h-5 bg-transparent text-[10.5px] text-[var(--gn-text)] outline-none" />
      </label>
    </div>
  );
}

function Delta({ current, previous }: { current: number; previous: number }) {
  if (previous <= 0) {
    return <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--gn-neutral-bg)] px-1.5 py-0.5 text-[9.5px] font-semibold text-[var(--gn-neutral-text)]">No change</span>;
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums ${up ? "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]" : "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]"}`}>
      <Icon className="h-2.5 w-2.5" /> {pct > 0 ? "+" : ""}{pct}%
    </span>
  );
}

function Bars({ points, valueKey = "revenue" }: { points: Array<Record<string, unknown>>; valueKey?: string }) {
  const values = points.map((point) => Number(point[valueKey] || 0));
  const max = Math.max(...values, 0);
  const peak = values.indexOf(Math.max(...values));
  return (
    <div className="relative mt-3">
      <div className="pointer-events-none absolute inset-x-0 top-0 bottom-[20px] flex flex-col justify-between" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <div key={line} className="border-t border-dashed border-[var(--gn-border)]" />)}
      </div>
      <div className="relative flex h-[190px] items-stretch gap-1 sm:gap-1.5">
        {points.map((point, index) => {
          const value = Number(point[valueKey] || 0);
          const height = max > 0 ? (value / max) * 100 : 0;
          const isPeak = max > 0 && index === peak;
          return (
            <div key={String(point.key ?? index)} className="group flex min-w-0 flex-1 flex-col items-center" title={`${point.label}: ${formatINR(value)}`}>
              <div className="flex h-[20px] items-end justify-center pb-1">
                {isPeak ? <span className="whitespace-nowrap text-[8.5px] font-semibold tabular-nums text-[var(--gn-text)]">{formatINR(value)}</span> : null}
              </div>
              <div className="relative flex w-full flex-1 items-end justify-center">
                <div
                  className={`gn-chart-bar w-full max-w-[38px] rounded-t-[6px] ${isPeak ? "gn-bar-mint-strong" : "gn-bar-dotted"}`}
                  style={{ height: value > 0 ? `${Math.max(height, 3)}%` : "6px", animationDelay: `${index * 35}ms` }}
                />
              </div>
              <span className="mt-1 h-4 truncate text-[8.5px] text-[var(--gn-text-muted)]">{String(point.label)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

async function download(kind: "csv" | "xlsx", filename: string, headers: string[], rows: Array<Array<string | number>>) {
  if (kind === "csv") {
    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const XLSX = await import("xlsx");
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Report");
  XLSX.writeFile(book, `${filename}.xlsx`);
}

function ExportButtons({ filename, headers, rows }: { filename: string; headers: string[]; rows: Array<Array<string | number>> }) {
  return (
    <span className="flex items-center gap-1.5">
      <Button variant="secondary" size="sm" onClick={() => download("csv", filename, headers, rows)}>
        <Download className="h-3 w-3" /> CSV
      </Button>
      <Button variant="secondary" size="sm" onClick={() => download("xlsx", filename, headers, rows)}>
        <FileSpreadsheet className="h-3 w-3" /> Excel
      </Button>
    </span>
  );
}

const REPORT_META: Record<string, { title: string; description: string }> = {
  sales: { title: "Sales report", description: "Revenue, orders and average order value for the selected period." },
  revenue: { title: "Revenue report", description: "How money arrives: daily revenue, payment mix and monthly totals." },
  orders: { title: "Orders report", description: "Order volume and fulfilment status distribution." },
  products: { title: "Products report", description: "Best selling products by revenue and units." },
  inventory: { title: "Inventory report", description: "Stock health across the catalogue." },
  customers: { title: "Customers report", description: "Customer value, order counts and recency." },
  categories: { title: "Categories report", description: "Revenue split across catalogue categories." },
  coupons: { title: "Coupons report", description: "Redemptions, discounts given and revenue influenced." },
};

function ReportBody({ kind }: { kind: string }) {
  const { data, isLoading, isError, error, refetch } = useReport();

  if (isLoading) return <PageSkeleton rows={3} />;
  if (isError || !data) return <ErrorState title="Couldn't build this report" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  const meta = REPORT_META[kind] ?? REPORT_META.sales;
  const revenueTrend = (data.totals.revenue - data.previous.revenue) / Math.max(data.previous.revenue, 1);

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/reports"
        backLabel="Back to reports"
        title={meta.title}
        description={meta.description}
        actions={<RangePicker />}
      />

      {kind === "sales" ? (
        <>
          <StatGrid>
            <StatCard label="Revenue" value={formatINR(data.totals.revenue)} icon={IndianRupee} tone="green" />
            <StatCard label="Orders" value={data.totals.orders} icon={ShoppingCart} tone="mint" />
            <StatCard label="Average order" value={formatINR(data.totals.aov)} icon={BarChart3} tone="amber" />
            <StatCard label="Items sold" value={data.totals.items} icon={Package} tone="pink" />
          </StatGrid>
          <SectionCard title="Revenue over time" description={`${data.range.days} day range · previous period ${formatINR(data.previous.revenue)}`} actions={<span className="text-[10.5px] text-[var(--gn-text-muted)]"><Delta current={data.totals.revenue} previous={data.previous.revenue} /></span>}>
            <Bars points={data.series} />
          </SectionCard>
          <ReportTable
            title="Top products"
            rows={data.topProducts}
            headers={["Product", "Units", "Revenue"]}
            csvHeaders={["Product", "Units", "Revenue"]}
            filename="greennest-sales"
            columns={[
              { key: "name", label: "Product", render: (row) => <span className="font-medium">{row.name}</span> },
              { key: "quantity", label: "Units", render: (row) => <span className="tabular-nums">{row.quantity}</span> },
              { key: "revenue", label: "Revenue", render: (row) => <span className="font-semibold tabular-nums">{formatINR(row.revenue)}</span> },
            ]}
            toCsv={(row) => [row.name, row.quantity, row.revenue]}
          />
        </>
      ) : null}

      {kind === "revenue" ? (
        <>
          <StatGrid>
            <StatCard label="Revenue" value={formatINR(data.totals.revenue)} icon={IndianRupee} tone="green" />
            <StatCard label="Collected via payments" value={formatINR(data.totals.payments)} icon={ShoppingCart} tone="mint" />
            <StatCard label="Discounts given" value={formatINR(data.totals.discount)} icon={TicketPercent} tone="amber" />
            <StatCard label="Shipping collected" value={formatINR(data.totals.shipping)} icon={Package} tone="pink" />
          </StatGrid>
          <SectionCard title="Revenue over time" description={`Trend ${revenueTrend >= 0 ? "up" : "down"} versus the previous period`}>
            <Bars points={data.series} />
          </SectionCard>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <ReportTable
              title="Monthly revenue"
              rows={data.monthly}
              headers={["Month", "Orders", "Revenue"]}
              csvHeaders={["Month", "Orders", "Revenue"]}
              filename="greennest-revenue-monthly"
              columns={[
                { key: "label", label: "Month", render: (row) => row.label },
                { key: "orders", label: "Orders", render: (row) => <span className="tabular-nums">{row.orders}</span> },
                { key: "revenue", label: "Revenue", render: (row) => <span className="font-semibold tabular-nums">{formatINR(row.revenue)}</span> },
              ]}
              toCsv={(row) => [row.label, row.orders, row.revenue]}
            />
            <ReportTable
              title="Payment mix"
              rows={Object.entries(data.paymentMix).map(([method, count]) => ({ method, count }))}
              headers={["Method", "Orders"]}
              csvHeaders={["Method", "Orders"]}
              filename="greennest-revenue-payments"
              columns={[
                { key: "method", label: "Method", render: (row) => row.method },
                { key: "count", label: "Orders", render: (row) => <span className="tabular-nums">{row.count}</span> },
              ]}
              toCsv={(row) => [row.method, row.count]}
            />
          </div>
        </>
      ) : null}

      {kind === "orders" ? (
        <>
          <StatGrid>
            <StatCard label="Orders" value={data.totals.orders} icon={ShoppingCart} tone="mint" />
            <StatCard label="Delivered" value={data.totals.delivered} icon={Package} tone="green" />
            <StatCard label="Cancelled" value={data.totals.cancelled} icon={Boxes} tone="pink" />
            <StatCard label="Average order" value={formatINR(data.totals.aov)} icon={IndianRupee} tone="amber" />
          </StatGrid>
          <SectionCard title="Orders over time">
            <Bars points={data.series} valueKey="orders" />
          </SectionCard>
          <ReportTable
            title="By fulfilment status"
            rows={Object.entries(data.statusCounts).map(([status, count]) => ({ status, count })).sort((a, b) => b.count - a.count)}
            headers={["Status", "Orders"]}
            csvHeaders={["Status", "Orders"]}
            filename="greennest-orders-status"
            columns={[
              { key: "status", label: "Status", render: (row) => row.status.replace(/_/g, " ").toLowerCase() },
              { key: "count", label: "Orders", render: (row) => <span className="tabular-nums">{row.count}</span> },
            ]}
            toCsv={(row) => [row.status, row.count]}
          />
        </>
      ) : null}

      {kind === "products" ? (
        <>
          <StatGrid>
            <StatCard label="Products sold" value={data.topProducts.length} icon={Package} tone="mint" />
            <StatCard label="Units sold" value={data.totals.items} icon={Boxes} tone="green" />
            <StatCard label="Product revenue" value={formatINR(data.topProducts.reduce((sum, row) => sum + row.revenue, 0))} icon={IndianRupee} tone="amber" />
            <StatCard label="Average unit price" value={formatINR(data.totals.items ? data.topProducts.reduce((sum, row) => sum + row.revenue, 0) / data.totals.items : 0)} icon={BarChart3} tone="pink" />
          </StatGrid>
          <SectionCard title="Revenue by product">
            <Bars points={data.topProducts.map((row) => ({ key: row.name, label: row.name.slice(0, 8), revenue: row.revenue }))} />
          </SectionCard>
          <ReportTable
            title="Product performance"
            rows={data.topProducts}
            headers={["Product", "Units", "Revenue"]}
            csvHeaders={["Product", "Units", "Revenue"]}
            filename="greennest-products"
            columns={[
              { key: "name", label: "Product", render: (row) => <span className="font-medium">{row.name}</span> },
              { key: "quantity", label: "Units", render: (row) => <span className="tabular-nums">{row.quantity}</span> },
              { key: "revenue", label: "Revenue", render: (row) => <span className="font-semibold tabular-nums">{formatINR(row.revenue)}</span> },
            ]}
            toCsv={(row) => [row.name, row.quantity, row.revenue]}
          />
        </>
      ) : null}

      {kind === "inventory" ? (
        <>
          <StatGrid>
            <StatCard label="Stock records" value={data.inventory.length} icon={Boxes} tone="mint" />
            <StatCard label="Low stock" value={data.lowStock} icon={Boxes} tone="amber" />
            <StatCard label="Out of stock" value={data.outOfStock} icon={Boxes} tone="pink" />
            <StatCard label="Units available" value={data.inventory.reduce((sum, row) => sum + row.available, 0)} icon={Package} tone="green" />
          </StatGrid>
          <ReportTable
            title="Stock health"
            rows={data.inventory}
            headers={["Product", "Available", "Reserved", "Threshold", "Status"]}
            csvHeaders={["Product", "Available", "Reserved", "Threshold", "Status"]}
            filename="greennest-inventory"
            columns={[
              { key: "name", label: "Product", render: (row) => <Link href={`/admin/inventory/${row.productId}`} className="font-medium hover:underline">{row.name}</Link> },
              { key: "available", label: "Available", render: (row) => <span className="tabular-nums">{row.available}</span> },
              { key: "reserved", label: "Reserved", render: (row) => <span className="tabular-nums">{row.reserved}</span> },
              { key: "threshold", label: "Threshold", render: (row) => <span className="tabular-nums">{row.threshold}</span> },
              { key: "status", label: "Status", render: (row) => row.status === "OUT_OF_STOCK" ? <span className="text-[10px] font-medium text-[var(--gn-negative-text)]">Out of stock</span> : row.status === "LOW_STOCK" ? <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">Low stock</span> : <span className="text-[10px] font-medium text-[var(--gn-positive-text)]">Healthy</span> },
            ]}
            toCsv={(row) => [row.name, row.available, row.reserved, row.threshold, row.status]}
          />
        </>
      ) : null}

      {kind === "customers" ? (
        <>
          <StatGrid>
            <StatCard label="Customers" value={data.totals.customers} icon={Users} tone="mint" />
            <StatCard label="Customer revenue" value={formatINR(data.customers.reduce((sum, row) => sum + row.spent, 0))} icon={IndianRupee} tone="green" />
            <StatCard label="Repeat orders" value={data.customers.filter((row) => row.orders > 1).length} icon={ShoppingCart} tone="amber" />
            <StatCard label="Average spend" value={formatINR(data.customers.length ? data.customers.reduce((sum, row) => sum + row.spent, 0) / data.customers.length : 0)} icon={BarChart3} tone="pink" />
          </StatGrid>
          <ReportTable
            title="Customer value"
            rows={data.customers}
            headers={["Customer", "Phone", "Orders", "Spent", "Last order"]}
            csvHeaders={["Customer", "Phone", "Orders", "Spent", "Last order"]}
            filename="greennest-customers"
            columns={[
              { key: "name", label: "Customer", render: (row) => <Link href={`/admin/customers/${row.id}`} className="font-medium hover:underline">{row.name}</Link> },
              { key: "phone", label: "Phone", render: (row) => <span className="tabular-nums">{row.phone}</span> },
              { key: "orders", label: "Orders", render: (row) => <span className="tabular-nums">{row.orders}</span> },
              { key: "spent", label: "Spent", render: (row) => <span className="font-semibold tabular-nums">{formatINR(row.spent)}</span> },
              { key: "lastOrder", label: "Last order", render: (row) => <span className="text-[10.5px] text-[var(--gn-text-muted)]">{formatDate(row.lastOrder)}</span> },
            ]}
            toCsv={(row) => [row.name, row.phone, row.orders, row.spent, row.lastOrder ?? ""]}
          />
        </>
      ) : null}

      {kind === "categories" ? (
        <>
          <StatGrid>
            <StatCard label="Categories" value={data.categories.length} icon={FolderTree} tone="mint" />
            <StatCard label="Revenue" value={formatINR(data.categories.reduce((sum, row) => sum + row.revenue, 0))} icon={IndianRupee} tone="green" />
            <StatCard label="Units" value={data.categories.reduce((sum, row) => sum + row.units, 0)} icon={Package} tone="amber" />
            <StatCard label="Top category" value={data.categories[0]?.name ?? "—"} icon={BarChart3} tone="pink" />
          </StatGrid>
          <SectionCard title="Revenue by category">
            <Bars points={data.categories.map((row) => ({ key: row.name, label: row.name.slice(0, 8), revenue: row.revenue }))} />
          </SectionCard>
          <ReportTable
            title="Category breakdown"
            rows={data.categories}
            headers={["Category", "Orders", "Units", "Revenue"]}
            csvHeaders={["Category", "Orders", "Units", "Revenue"]}
            filename="greennest-categories"
            columns={[
              { key: "name", label: "Category", render: (row) => <span className="font-medium">{row.name}</span> },
              { key: "orders", label: "Orders", render: (row) => <span className="tabular-nums">{row.orders}</span> },
              { key: "units", label: "Units", render: (row) => <span className="tabular-nums">{row.units}</span> },
              { key: "revenue", label: "Revenue", render: (row) => <span className="font-semibold tabular-nums">{formatINR(row.revenue)}</span> },
            ]}
            toCsv={(row) => [row.name, row.orders, row.units, row.revenue]}
          />
        </>
      ) : null}

      {kind === "coupons" ? (
        <>
          <StatGrid>
            <StatCard label="Coupons" value={data.coupons.length} icon={TicketPercent} tone="mint" />
            <StatCard label="Redemptions" value={data.coupons.reduce((sum, row) => sum + row.uses, 0)} icon={ShoppingCart} tone="green" />
            <StatCard label="Discount given" value={formatINR(data.coupons.reduce((sum, row) => sum + row.discount, 0))} icon={IndianRupee} tone="amber" />
            <StatCard label="Revenue influenced" value={formatINR(data.coupons.reduce((sum, row) => sum + row.revenue, 0))} icon={BarChart3} tone="pink" />
          </StatGrid>
          <ReportTable
            title="Coupon performance"
            rows={data.coupons}
            headers={["Code", "Uses", "Discount", "Revenue"]}
            csvHeaders={["Code", "Uses", "Discount", "Revenue"]}
            filename="greennest-coupons"
            columns={[
              { key: "code", label: "Code", render: (row) => <span className="font-mono text-[11px] font-semibold">{row.code}</span> },
              { key: "uses", label: "Uses", render: (row) => <span className="tabular-nums">{row.uses}</span> },
              { key: "discount", label: "Discount", render: (row) => <span className="tabular-nums">{formatINR(row.discount)}</span> },
              { key: "revenue", label: "Revenue", render: (row) => <span className="font-semibold tabular-nums">{formatINR(row.revenue)}</span> },
            ]}
            toCsv={(row) => [row.code, row.uses, row.discount, row.revenue]}
          />
        </>
      ) : null}
    </div>
  );
}

function ReportTable<T extends Record<string, unknown>>({
  title,
  rows,
  columns,
  headers,
  csvHeaders,
  filename,
  toCsv,
}: {
  title: string;
  rows: T[];
  columns: TableColumn<T>[];
  headers: string[];
  csvHeaders: string[];
  filename: string;
  toCsv: (row: T) => Array<string | number>;
}) {
  void headers;
  return (
    <SectionCard
      title={title}
      actions={<ExportButtons filename={filename} headers={csvHeaders} rows={rows.map(toCsv)} />}
    >
      <DataTable
        rows={rows}
        columns={columns}
        getId={(row) => String(row.id ?? row.name ?? row.code ?? row.method ?? row.status ?? row.label)}
        minWidth={520}
        emptyTitle="No data for this period"
        emptyDescription="Try a wider date range."
      />
    </SectionCard>
  );
}

export function ReportPage({ kind }: { kind: string }) {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <ReportBody kind={kind} />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Hub                                                                        */
/* -------------------------------------------------------------------------- */

const HUB = [
  { kind: "sales", title: "Sales", description: "Revenue, orders and top products.", icon: BarChart3 },
  { kind: "revenue", title: "Revenue", description: "Daily revenue, payment mix and monthly totals.", icon: IndianRupee },
  { kind: "orders", title: "Orders", description: "Volume and fulfilment status.", icon: ShoppingCart },
  { kind: "products", title: "Products", description: "Best sellers by revenue and units.", icon: Package },
  { kind: "inventory", title: "Inventory", description: "Stock health and low-stock items.", icon: Boxes },
  { kind: "customers", title: "Customers", description: "Value, order counts and recency.", icon: Users },
  { kind: "categories", title: "Categories", description: "Revenue split by collection.", icon: FolderTree },
  { kind: "coupons", title: "Coupons", description: "Redemptions and discount impact.", icon: TicketPercent },
];

function ReportsHubInner() {
  const { data, isLoading } = useReport();
  const values: Record<string, string | number> = {
    sales: data ? formatINR(data.totals.revenue) : "…",
    revenue: data ? formatINR(data.totals.payments) : "…",
    orders: data?.totals.orders ?? "…",
    products: data?.topProducts.length ?? "…",
    inventory: data ? `${data.lowStock} low · ${data.outOfStock} out` : "…",
    customers: data?.totals.customers ?? "…",
    categories: data?.categories.length ?? "…",
    coupons: data?.coupons.length ?? "…",
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Reports" description="Every GreenNest report, built from live store data." actions={<RangePicker />} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {HUB.map((entry) => {
          const Icon = entry.icon;
          return (
            <Link
              key={entry.kind}
              href={`/admin/reports/${entry.kind}`}
              className="gn-lift group flex flex-col gap-2 rounded-[16px] bg-[var(--gn-surface)] p-4 shadow-[var(--gn-card-shadow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50"
            >
              <span className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
                  <Icon className="h-4 w-4" />
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--gn-text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--gn-text)]" />
              </span>
              <span className="text-[13px] font-semibold text-[var(--gn-text)]">{entry.title}</span>
              <span className="text-[10.5px] leading-4 text-[var(--gn-text-muted)]">{entry.description}</span>
              <span className="mt-1 text-[13px] font-bold tabular-nums text-[var(--gn-text)]">
                {isLoading ? <span className="gn-shimmer inline-block h-4 w-16 rounded" /> : values[entry.kind]}
              </span>
            </Link>
          );
        })}
      </div>
      <Card>
        <p className="text-[10.5px] leading-5 text-[var(--gn-text-muted)]">
          Reports use the same date range controls as the dashboard. Every figure is calculated from Supabase records; nothing is sampled or mocked.
        </p>
      </Card>
    </div>
  );
}

export function ReportsHubPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReportsHubInner />
    </Suspense>
  );
}
