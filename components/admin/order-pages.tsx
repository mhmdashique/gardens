"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Ban,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  IndianRupee,
  Loader2,
  MapPin,
  Package,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Truck,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { CopyButton } from "@/components/admin/copy-button";
import type { AdminOrder } from "@/lib/order-mapper";
import {
  Button,
  Card,
  DangerZone,
  DataTable,
  DetailRow,
  Dropdown,
  ErrorState,
  Field,
  FilterBar,
  FilterDateRange,
  FilterSelect,
  FormCard,
  LinkButton,
  MenuItem,
  PageHeader,
  PageSkeleton,
  Pagination,
  SectionCard,
  Select,
  StatCard,
  StatGrid,
  Tabs,
  TextArea,
  TextInput,
  Toggle,
  formatDate,
  formatDateTime,
  toast,
  useUrlState,
  type TableColumn,
} from "@/components/admin/kit";

const STATUS_FLOW = [
  "PENDING_PAYMENT",
  "PLACED",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Pending payment",
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  PACKED: "Packed",
  SHIPPED: "Shipped",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const TABS = [
  { value: "ALL", label: "All" },
  { value: "PENDING_PAYMENT", label: "Pending payment" },
  { value: "PLACED", label: "Placed" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "PACKED", label: "Packed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "OUT_FOR_DELIVERY", label: "Out for delivery" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

function nextStatus(status: string): string | null {
  if (status === "CANCELLED" || status === "DELIVERED") return null;
  const index = STATUS_FLOW.indexOf(status);
  if (index < 0) return "PLACED";
  return STATUS_FLOW[Math.min(index + 1, STATUS_FLOW.length - 1)];
}

export function PaymentBadge({ status, method }: { status: string; method?: string }) {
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

function downloadOrdersCsv(orders: AdminOrder[]) {
  const headers = ["Order", "Customer", "Phone", "Date", "Items", "Total", "Payment", "Status"];
  const rows = orders.map((order) => [
    order.orderNumber,
    order.customerName,
    order.customerPhone,
    order.createdAt,
    String(order.items.reduce((sum, item) => sum + item.quantity, 0)),
    String(order.totalAmount),
    order.paymentStatus,
    order.orderStatus,
  ]);
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `greennest-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function useOrders(search: string) {
  return useQuery<AdminOrder[]>({
    queryKey: ["admin-orders", search],
    queryFn: async () => {
      const res = await fetch(`/api/admin/orders?status=ALL&search=${encodeURIComponent(search)}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load orders");
      return json.data as AdminOrder[];
    },
    refetchInterval: 15000,
  });
}

function useOrder(id: string) {
  return useQuery<AdminOrder>({
    queryKey: ["admin-order", id],
    queryFn: async () => {
      const res = await fetch(`/api/admin/orders/${id}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load order");
      return json.data as AdminOrder;
    },
    enabled: Boolean(id),
  });
}

/* -------------------------------------------------------------------------- */
/* List                                                                       */
/* -------------------------------------------------------------------------- */

function OrdersListInner() {
  const router = useRouter();
  const { get, set } = useUrlState();
  const qc = useQueryClient();
  const search = get("q");
  const tab = get("tab", "ALL");
  const payment = get("pay", "ALL");
  const from = get("from");
  const to = get("to");
  const page = Math.max(1, Number(get("page", "1")));
  const pageSize = Math.max(10, Number(get("size", "20")));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("PROCESSING");
  const [bulkArmed, setBulkArmed] = useState(false);

  const { data: orders = [], isLoading, isFetching, isError, error, refetch } = useOrders(search);

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: orders.length };
    for (const order of orders) map[order.orderStatus] = (map[order.orderStatus] || 0) + 1;
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    return orders.filter((order) => {
      if (tab !== "ALL" && order.orderStatus !== tab) return false;
      if (payment !== "ALL") {
        if (payment === "COD" && order.paymentMethod !== "COD") return false;
        if (payment !== "COD" && order.paymentStatus !== payment) return false;
      }
      const created = new Date(order.createdAt).getTime();
      if (from && created < new Date(`${from}T00:00:00`).getTime()) return false;
      if (to && created > new Date(`${to}T23:59:59.999`).getTime()) return false;
      return true;
    });
  }, [orders, tab, payment, from, to]);

  const stats = useMemo(() => {
    const pending = orders.filter((order) =>
      ["PENDING_PAYMENT", "PLACED", "CONFIRMED", "PROCESSING"].includes(order.orderStatus)
    ).length;
    const toShip = orders.filter((order) =>
      ["CONFIRMED", "PROCESSING", "PACKED"].includes(order.orderStatus)
    ).length;
    const today = new Date().toDateString();
    const deliveredToday = orders.filter((order) =>
      order.history.some(
        (entry) => entry.status === "DELIVERED" && new Date(entry.createdAt).toDateString() === today
      )
    ).length;
    const revenue = orders
      .filter((order) => order.orderStatus !== "CANCELLED")
      .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
    return { pending, toShip, deliveredToday, revenue };
  }, [orders]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const bulkUpdate = useMutation({
    mutationFn: async () => {
      const ids = [...selected];
      for (const id of ids) {
        const res = await fetch(`/api/admin/orders/${id}/status`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderStatus: bulkStatus, note: "Bulk status update from admin" }),
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.error?.message || "Bulk update failed");
      }
      return ids.length;
    },
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
      setSelected(new Set());
      setBulkArmed(false);
      toast(`${count} order${count === 1 ? "" : "s"} updated`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const columns: TableColumn<AdminOrder>[] = [
    {
      key: "orderNumber",
      label: "Order ID",
      sortable: true,
      render: (order) => (
        <span className="block">
          <span className="flex items-center gap-1">
            <span className="block font-semibold text-[var(--gn-text)]">{order.orderNumber}</span>
            <CopyButton value={order.orderNumber} label="order number" />
          </span>
          <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{order.items.length} line item{order.items.length === 1 ? "" : "s"}</span>
        </span>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (order) => (
        <span className="block">
          <span className="block max-w-[150px] truncate font-medium text-[var(--gn-text)]">{order.customerName}</span>
          <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{order.customerPhone}</span>
        </span>
      ),
    },
    { key: "createdAt", label: "Date", sortable: true, render: (order) => <span className="whitespace-nowrap text-[11px] text-[var(--gn-text-muted)]">{formatDate(order.createdAt)}</span> },
    { key: "items", label: "Items", render: (order) => <span className="tabular-nums text-[11px] text-[var(--gn-text-muted)]">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</span> },
    { key: "totalAmount", label: "Total", sortable: true, render: (order) => <span className="whitespace-nowrap font-semibold tabular-nums">{formatINR(order.totalAmount)}</span> },
    { key: "paymentStatus", label: "Payment", render: (order) => <PaymentBadge status={order.paymentStatus} method={order.paymentMethod} /> },
    { key: "orderStatus", label: "Status", render: (order) => <StatusBadge status={order.orderStatus} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Orders"
        description="Track every order, update fulfilment, and manage deliveries in one place."
        actions={
          <>
            <Button variant="secondary" onClick={() => downloadOrdersCsv(filtered)} disabled={filtered.length === 0}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
            <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Refresh
            </Button>
            <LinkButton href="/admin/orders/new">
              <Plus className="h-3.5 w-3.5" /> Create order
            </LinkButton>
          </>
        }
      />

      <StatGrid>
        <StatCard label="Pending" value={stats.pending} hint="Awaiting fulfilment" icon={Package} tone="amber" />
        <StatCard label="To ship" value={stats.toShip} hint="Confirmed or packed" icon={Truck} tone="mint" />
        <StatCard label="Delivered today" value={stats.deliveredToday} hint="Completed today" icon={CheckCircle2} tone="green" />
        <StatCard label="Revenue" value={formatINR(stats.revenue)} hint="Excluding cancelled" icon={IndianRupee} tone="pink" />
      </StatGrid>

      <Tabs tabs={TABS.map((item) => ({ ...item, count: counts[item.value] ?? 0 }))} />

      <FilterBar
        searchPlaceholder="Search order ID, name or phone..."
        activeCount={[search, tab !== "ALL" ? tab : "", payment !== "ALL" ? payment : "", from, to].filter(Boolean).length}
        onClear={() => set({ q: null, tab: null, pay: null, from: null, to: null, page: null }, [])}
      >
        <FilterSelect
          param="pay"
          label="Payment status"
          options={[
            { value: "ALL", label: "All payments" },
            { value: "PAID", label: "Paid" },
            { value: "PENDING", label: "Pending" },
            { value: "FAILED", label: "Failed" },
            { value: "REFUNDED", label: "Refunded" },
            { value: "COD", label: "Cash on delivery" },
          ]}
        />
        <FilterDateRange />
      </FilterBar>

      {selected.size > 0 ? (
        <div className="gn-pop-in flex flex-wrap items-center gap-2 rounded-[12px] bg-[var(--gn-mint)] px-3 py-2">
          <span className="text-[11.5px] font-semibold text-[var(--gn-primary)]">{selected.size} selected</span>
          <Select value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value)} className="h-8 max-w-[170px] bg-white/70">
            {STATUS_FLOW.concat("CANCELLED").map((status) => (
              <option key={status} value={status}>{STATUS_LABEL[status]}</option>
            ))}
          </Select>
          {bulkArmed ? (
            <span className="flex items-center gap-1.5">
              <Button size="sm" variant="dangerSolid" onClick={() => bulkUpdate.mutate()} loading={bulkUpdate.isPending}>
                Confirm update
              </Button>
              <button type="button" onClick={() => setBulkArmed(false)} className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--gn-text)] transition hover:bg-[var(--gn-surface-sage)]">Cancel</button>
            </span>
          ) : (
            <Button size="sm" variant="soft" onClick={() => setBulkArmed(true)}>
              Update status
            </Button>
          )}
          <button type="button" onClick={() => setSelected(new Set())} className="ml-auto text-[10.5px] font-medium text-[var(--gn-primary)] hover:underline">
            Clear
          </button>
        </div>
      ) : null}

      <DataTable
        rows={paged}
        columns={columns}
        getId={(order) => order.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        onRowClick={(order) => router.push(`/admin/orders/${order.id}`)}
        selected={selected}
        onSelectedChange={setSelected}
        emptyTitle={search ? "No orders match your search" : "No orders in this view"}
        emptyDescription={search ? "Try another order number, name or phone." : "Orders appear here as soon as customers check out."}
        emptyIcon={ShoppingCart}
        emptyAction={<LinkButton href="/admin/orders/new" size="sm"><Plus className="h-3 w-3" /> Create order</LinkButton>}
        minWidth={880}
        rowActions={(order) => (
          <Dropdown
            trigger={<span className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)]"><ArrowRight className="h-3.5 w-3.5 -rotate-45" /></span>}
            label={`Actions for ${order.orderNumber}`}
          >
            {(close) => (
              <>
                <MenuItem href={`/admin/orders/${order.id}`} icon={FileText} onClick={close}>View order</MenuItem>
                <MenuItem href={`/admin/orders/${order.id}/invoice`} icon={Printer} onClick={close}>Invoice &amp; packing slip</MenuItem>
                <MenuItem href={`/admin/orders/${order.id}/refund`} icon={RotateCcw} onClick={close}>Refund</MenuItem>
                <MenuItem href={`/admin/orders/${order.id}/cancel`} icon={Ban} tone="danger" onClick={close}>Cancel order</MenuItem>
              </>
            )}
          </Dropdown>
        )}
        footer={
          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={(next) => set({ page: next })}
            onPageSizeChange={(size) => set({ size, page: null })}
          />
        }
      />
    </div>
  );
}

export function OrdersListPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrdersListInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail                                                                     */
/* -------------------------------------------------------------------------- */

function StatusStepper({ status }: { status: string }) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-2 rounded-[10px] bg-[var(--gn-negative-bg)] px-3 py-2 text-[11px] font-medium text-[var(--gn-negative-text)]">
        <Ban className="h-3.5 w-3.5" /> This order was cancelled
      </div>
    );
  }
  const currentIndex = STATUS_FLOW.indexOf(status);
  return (
    <ol className="space-y-0.5">
      {STATUS_FLOW.map((step, index) => {
        const done = index < currentIndex;
        const current = index === currentIndex;
        return (
          <li key={step} className="relative flex items-center gap-2.5 py-1">
            {index < STATUS_FLOW.length - 1 ? (
              <span className={`absolute left-[7px] top-5 h-full w-px ${done ? "bg-[var(--gn-primary)]" : "bg-[var(--gn-border)]"}`} aria-hidden="true" />
            ) : null}
            <span className={`relative flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[8px] font-bold ${current ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)] ring-4 ring-[var(--gn-mint)]" : done ? "bg-[var(--gn-primary)] text-white" : "border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text-muted)]"}`}>
              {done ? <CheckCircle2 className="h-2.5 w-2.5" /> : index + 1}
            </span>
            <span className={`text-[11px] ${current ? "font-semibold text-[var(--gn-text)]" : done ? "text-[var(--gn-text-muted)]" : "text-[var(--gn-text-muted)]/60"}`}>
              {STATUS_LABEL[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderDetailInner() {
  const params = useParams<{ id: string }>();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const { data: order, isLoading, isError, error, refetch } = useOrder(id);
  const [courier, setCourier] = useState({ courierName: "", trackingNumber: "", trackingUrl: "" });
  const [note, setNote] = useState("");

  const updateStatus = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not update order");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-order", id] });
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast("Order updated");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const addNote = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/resources/order-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: id, note, is_internal: true }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save note");
      return json.data;
    },
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["admin-order", id] });
      toast("Note added");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={3} />;
  if (isError || !order) {
    return <ErrorState title="Couldn't load this order" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;
  }

  const next = nextStatus(order.orderStatus);
  const address = [order.shipping.street, order.shipping.landmark, order.shipping.city, order.shipping.state, order.shipping.pincode].filter(Boolean).join(", ");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/orders"
        backLabel="Back to orders"
        breadcrumbs={[{ label: "Orders", href: "/admin/orders" }, { label: order.orderNumber }]}
        title={order.orderNumber}
        titleCopy={order.orderNumber}
        description={`Placed ${formatDateTime(order.createdAt)} · ${order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod}`}
        status={<StatusBadge status={order.orderStatus} />}
        actions={
          <>
            <LinkButton href={`/admin/orders/${id}/invoice`} variant="secondary">
              <Printer className="h-3.5 w-3.5" /> Invoice
            </LinkButton>
            <LinkButton href={`/admin/orders/${id}/refund`} variant="secondary">
              <RotateCcw className="h-3.5 w-3.5" /> Refund
            </LinkButton>
            <LinkButton href={`/admin/orders/${id}/cancel`} variant="danger">
              <Ban className="h-3.5 w-3.5" /> Cancel
            </LinkButton>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <SectionCard title="Customer" description="Contact details captured at checkout.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[12px] bg-[var(--gn-app)] p-3">
                <p className="text-[10.5px] text-[var(--gn-text-muted)]">Name</p>
                <p className="text-[13px] font-semibold text-[var(--gn-text)]">{order.customerName}</p>
                <a href={`tel:${order.customerPhone}`} className="mt-1 flex items-center gap-1 text-[11px] text-[var(--gn-text-muted)] hover:text-[var(--gn-primary)]">
                  <Phone className="h-3 w-3" /> {order.customerPhone}
                </a>
                {order.customerEmail ? <p className="mt-0.5 break-all text-[11px] text-[var(--gn-text-muted)]">{order.customerEmail}</p> : null}
              </div>
              <div className="rounded-[12px] bg-[var(--gn-app)] p-3">
                <p className="text-[10.5px] text-[var(--gn-text-muted)]">Delivery address</p>
                <p className="mt-0.5 flex items-start gap-1 text-[11.5px] leading-5 text-[var(--gn-text)]">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {address || "No address recorded"}
                </p>
                <a href={mapUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--gn-primary)] hover:underline">
                  Open in Maps <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Items" description={`${order.items.length} line item${order.items.length === 1 ? "" : "s"}`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left">
                <thead>
                  <tr className="border-b border-[var(--gn-border)] text-[10px] font-medium text-[var(--gn-text-muted)]">
                    <th className="py-2 pr-2 font-medium">Product</th>
                    <th className="px-2 py-2 font-medium">SKU</th>
                    <th className="px-2 py-2 text-right font-medium">Qty</th>
                    <th className="px-2 py-2 text-right font-medium">Rate</th>
                    <th className="py-2 pl-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--gn-border)]">
                  {order.items.map((item) => (
                    <tr key={item.id} className="text-[11.5px]">
                      <td className="py-2 pr-2">
                        <span className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[var(--gn-mint)] text-[var(--gn-primary)]">
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                            ) : <Package className="h-3.5 w-3.5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-[var(--gn-text)]">{item.name}</span>
                            {item.variantName ? <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{item.variantName}</span> : null}
                          </span>
                        </span>
                      </td>
                      <td className="px-2 py-2 text-[10px] text-[var(--gn-text-muted)]">{item.sku || "—"}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{item.quantity}</td>
                      <td className="px-2 py-2 text-right tabular-nums">{formatINR(item.unitPrice)}</td>
                      <td className="py-2 pl-2 text-right font-semibold tabular-nums">{formatINR(item.totalPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="ml-auto mt-3 w-full max-w-[300px] border-t border-[var(--gn-border)] pt-2">
              <DetailRow label="Subtotal" value={formatINR(order.subtotal)} />
              <DetailRow label="Discount" value={`− ${formatINR(order.discountAmount)}`} />
              <DetailRow label="Shipping" value={formatINR(order.shippingAmount)} />
              <DetailRow label="Total" value={<span className="text-[14px] font-bold">{formatINR(order.totalAmount)}</span>} />
            </dl>
          </SectionCard>

          <SectionCard title="Payment" description="Gateway references and attempts.">
            <div className="flex flex-wrap items-center gap-2">
              <PaymentBadge status={order.paymentStatus} method={order.paymentMethod} />
              <span className="rounded-full bg-[var(--gn-mint)] px-2.5 py-1 text-[10px] font-semibold text-[var(--gn-primary)]">{order.paymentMethod}</span>
              <span className="text-[12px] font-bold tabular-nums text-[var(--gn-text)]">{formatINR(order.totalAmount)}</span>
            </div>
            <dl className="mt-2">
              <DetailRow label="Cashfree order" value={<span className="font-mono text-[10px]">{order.cashfreeOrderId || "—"}</span>} />
              <DetailRow label="Cashfree session" value={<span className="font-mono text-[10px]">{order.cashfreeSessionId || "—"}</span>} />
              <DetailRow label="Coupon" value={order.couponCode || "—"} />
            </dl>
            {order.payments.length > 0 ? (
              <ul className="mt-2 divide-y divide-[var(--gn-border)] border-t border-[var(--gn-border)] pt-1">
                {order.payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-2 py-1.5 text-[10.5px]">
                    <span className="min-w-0 truncate text-[var(--gn-text-muted)]">
                      {payment.gateway} · {payment.method || "—"} · {payment.gatewayPaymentId || payment.gatewayOrderId || payment.id}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-medium text-[var(--gn-text)]">{formatINR(payment.amount)}</span>
                      <StatusBadge status={payment.status} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </SectionCard>

          <SectionCard title="Internal notes" description="Only visible to the admin team.">
            <div className="space-y-2">
              {order.notes.length === 0 ? (
                <p className="text-[11px] text-[var(--gn-text-muted)]">No notes yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {order.notes.map((entry) => (
                    <li key={entry.id} className="rounded-[10px] bg-[var(--gn-app)] px-3 py-2 text-[11px] text-[var(--gn-text)]">
                      <p>{entry.note}</p>
                      <p className="mt-0.5 text-[9.5px] text-[var(--gn-text-muted)]">{formatDateTime(entry.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-col gap-1.5 sm:flex-row">
                <TextInput value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note for the team..." />
                <Button size="sm" onClick={() => addNote.mutate()} disabled={note.trim().length < 2} loading={addNote.isPending}>
                  Add note
                </Button>
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard
            title="Fulfilment"
            actions={<PaymentBadge status={order.paymentStatus} method={order.paymentMethod} />}
          >
            <StatusStepper status={order.orderStatus} />
            {next ? (
              <Button
                className="mt-3 w-full"
                onClick={() => updateStatus.mutate({ orderStatus: next, note: `Moved to ${STATUS_LABEL[next]} from the order page` })}
                loading={updateStatus.isPending}
              >
                Move to {STATUS_LABEL[next]} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </SectionCard>

          <SectionCard title="Courier & tracking" description="Saved with the order.">
            <div className="space-y-2">
              <Field label="Courier">
                <TextInput value={courier.courierName || order.courierName || ""} onChange={(event) => setCourier({ ...courier, courierName: event.target.value })} placeholder="e.g. Delhivery" />
              </Field>
              <Field label="Tracking number">
                <TextInput value={courier.trackingNumber || order.trackingNumber || ""} onChange={(event) => setCourier({ ...courier, trackingNumber: event.target.value })} placeholder="AWB number" />
              </Field>
              <Field label="Tracking URL">
                <TextInput value={courier.trackingUrl || order.trackingUrl || ""} onChange={(event) => setCourier({ ...courier, trackingUrl: event.target.value })} placeholder="https://..." />
              </Field>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() =>
                  updateStatus.mutate({
                    orderStatus: order.orderStatus,
                    courierName: courier.courierName || order.courierName || undefined,
                    trackingNumber: courier.trackingNumber || order.trackingNumber || undefined,
                    trackingUrl: courier.trackingUrl || order.trackingUrl || undefined,
                    note: "Courier details updated",
                  })
                }
                loading={updateStatus.isPending}
              >
                <Truck className="h-3.5 w-3.5" /> Save tracking
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Payment actions">
            <Toggle
              checked={["PAID", "COD_COLLECTED"].includes(order.paymentStatus)}
              onChange={(checked) => {
                if (checked) updateStatus.mutate({ orderStatus: order.orderStatus, markCodPaid: true, note: "COD payment marked as collected" });
              }}
              label="COD payment collected"
              description="Marks the order as paid."
            />
          </SectionCard>

          <SectionCard title="Activity" description="Status history.">
            <ol className="space-y-2.5">
              {order.history.length === 0 ? (
                <li className="text-[11px] text-[var(--gn-text-muted)]">No history recorded.</li>
              ) : (
                [...order.history].reverse().map((entry) => (
                  <li key={entry.id} className="flex gap-2 text-[11px]">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--gn-mint-strong)]" />
                    <span className="min-w-0">
                      <span className="block font-medium text-[var(--gn-text)]">{STATUS_LABEL[entry.status] ?? entry.status}</span>
                      {entry.note ? <span className="block text-[10.5px] leading-4 text-[var(--gn-text-muted)]">{entry.note}</span> : null}
                      <span className="block text-[9.5px] text-[var(--gn-text-muted)]/80">{formatDateTime(entry.createdAt)} · {entry.changedBy}</span>
                    </span>
                  </li>
                ))
              )}
            </ol>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function OrderDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <OrderDetailInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Invoice                                                                    */
/* -------------------------------------------------------------------------- */

function InvoiceInner() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { data: order, isLoading, isError, refetch } = useOrder(id);
  const [kind, setKind] = useState<"invoice" | "packing">("invoice");

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError || !order) return <ErrorState title="Couldn't load this order" onRetry={() => refetch()} />;

  const rows = order.items;

  return (
    <div className="space-y-4">
      <div className="gn-no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href={`/admin/orders/${id}`} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--gn-text-muted)] hover:text-[var(--gn-text)]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to order
          </Link>
          <h1 className="mt-1 text-[24px] font-bold tracking-tight text-[var(--gn-text)]">Invoice &amp; packing slip</h1>
          <p className="text-[12px] text-[var(--gn-text-muted)]">{order.orderNumber} · {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] p-0.5">
            {(["invoice", "packing"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setKind(value)}
                aria-pressed={kind === value}
                className={`rounded-full px-3 py-1.5 text-[11px] font-medium capitalize transition ${kind === value ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)]" : "text-[var(--gn-text-muted)] hover:text-[var(--gn-text)]"}`}
              >
                {value === "invoice" ? "Invoice" : "Packing slip"}
              </button>
            ))}
          </span>
          <Button onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print
          </Button>
        </div>
      </div>

      <div className="print-area mx-auto w-full max-w-[820px] rounded-[16px] bg-white p-8 text-[#17211b] shadow-[var(--gn-card-shadow)]">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e8ebe9] pb-5">
          <div>
            <p className="text-[18px] font-bold text-[#0c2e1f]">GreenNest</p>
            <p className="text-[11px] text-[#6b7a71]">Live plants, grow bags &amp; gardening essentials</p>
          </div>
          <div className="text-right">
            <p className="text-[20px] font-bold">{kind === "invoice" ? "Invoice" : "Packing slip"}</p>
            <p className="text-[11px] text-[#6b7a71]">{order.orderNumber}</p>
            <p className="text-[11px] text-[#6b7a71]">{formatDateTime(order.createdAt)}</p>
          </div>
        </header>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[10px] border border-[#e8ebe9] p-4 text-[11.5px]">
            <p className="mb-1 text-[10px] font-semibold text-[#6b7a71]">Customer</p>
            <p className="font-semibold">{order.customerName}</p>
            <p>{order.customerPhone}</p>
            {order.customerEmail ? <p>{order.customerEmail}</p> : null}
          </div>
          <div className="rounded-[10px] border border-[#e8ebe9] p-4 text-[11.5px]">
            <p className="mb-1 text-[10px] font-semibold text-[#6b7a71]">Ship to</p>
            <p>{order.shipping.street}{order.shipping.landmark ? `, ${order.shipping.landmark}` : ""}</p>
            <p>{order.shipping.city}, {order.shipping.state} — {order.shipping.pincode}</p>
          </div>
        </div>

        <table className="mt-5 w-full text-left text-[11.5px]">
          <thead>
            <tr className="border-b border-[#e8ebe9] text-[9.5px] uppercase tracking-wide text-[#6b7a71]">
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 font-medium">SKU</th>
              <th className="py-2 text-right font-medium">Qty</th>
              {kind === "invoice" ? <th className="py-2 text-right font-medium">Rate</th> : null}
              {kind === "invoice" ? <th className="py-2 text-right font-medium">Amount</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id} className="border-b border-[#eef1ef]">
                <td className="py-2">{item.name}{item.variantName ? <span className="text-[#6b7a71]"> ({item.variantName})</span> : null}</td>
                <td className="py-2 text-[10px] text-[#6b7a71]">{item.sku || "—"}</td>
                <td className="py-2 text-right tabular-nums">{item.quantity}</td>
                {kind === "invoice" ? <td className="py-2 text-right tabular-nums">{formatINR(item.unitPrice)}</td> : null}
                {kind === "invoice" ? <td className="py-2 text-right tabular-nums">{formatINR(item.totalPrice)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>

        {kind === "invoice" ? (
          <div className="ml-auto mt-4 w-full max-w-[280px] text-[11.5px]">
            <div className="flex justify-between py-0.5"><span className="text-[#6b7a71]">Subtotal</span><span className="tabular-nums">{formatINR(order.subtotal)}</span></div>
            {Number(order.discountAmount) > 0 ? <div className="flex justify-between py-0.5"><span className="text-[#6b7a71]">Discount {order.couponCode ? `(${order.couponCode})` : ""}</span><span className="tabular-nums">− {formatINR(order.discountAmount)}</span></div> : null}
            <div className="flex justify-between py-0.5"><span className="text-[#6b7a71]">Shipping</span><span className="tabular-nums">{formatINR(order.shippingAmount)}</span></div>
            <div className="mt-1 flex justify-between border-t border-[#17211b] pt-1.5 text-[13px] font-bold"><span>Total</span><span className="tabular-nums">{formatINR(order.totalAmount)}</span></div>
          </div>
        ) : null}

        <footer className="mt-6 border-t border-[#e8ebe9] pt-3 text-[10px] text-[#6b7a71]">
          Payment method: {order.paymentMethod} · Payment status: {order.paymentStatus} · Order status: {order.orderStatus}
          <br />Thank you for shopping with GreenNest.
        </footer>
      </div>
    </div>
  );
}

export function OrderInvoicePage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <InvoiceInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Refund                                                                     */
/* -------------------------------------------------------------------------- */

function RefundInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const { data: order, isLoading, isError, refetch } = useOrder(id);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const refunded = order?.refunds.filter((refund) => !["FAILED", "CANCELLED"].includes(refund.status)).reduce((sum, refund) => sum + Number(refund.amount), 0) ?? 0;
  const refundable = Math.max(0, Number(order?.totalAmount ?? 0) - refunded);
  const value = Number(amount || 0);

  const submit = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/orders/${id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: value, reason }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Refund failed");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-order", id] });
      toast("Refund recorded");
      router.push(`/admin/orders/${id}`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError || !order) return <ErrorState title="Couldn't load this order" onRetry={() => refetch()} />;

  const validation = value <= 0 ? "Enter a refund amount" : value > refundable ? `At most ${formatINR(refundable)} can be refunded` : reason.trim().length < 3 ? "Add a short reason" : "";

  return (
    <div className="space-y-4">
      <PageHeader
        backHref={`/admin/orders/${id}`}
        backLabel="Back to order"
        breadcrumbs={[{ label: "Orders", href: "/admin/orders" }, { label: order.orderNumber, href: `/admin/orders/${id}` }, { label: "Refund" }]}
        title="Refund order"
        description={`Issue a full or partial refund for ${order.orderNumber}.`}
        status={<PaymentBadge status={order.paymentStatus} method={order.paymentMethod} />}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <FormCard title="Refund details" description="Cashfree refunds are submitted automatically when gateway credentials are configured.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Refund amount (₹)" required error={amount && value > refundable ? `Max ${formatINR(refundable)}` : undefined} hint={`Refundable: ${formatINR(refundable)}`}>
                <TextInput type="number" min="0" max={refundable} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={String(refundable)} />
              </Field>
              <Field label="Order total">
                <TextInput value={formatINR(order.totalAmount)} readOnly />
              </Field>
              <Field label="Reason" required className="sm:col-span-2" error={reason.length > 0 && reason.trim().length < 3 ? "Please add a little more detail" : undefined}>
                <TextArea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Why is this order being refunded?" />
              </Field>
            </div>
          </FormCard>

          <SectionCard title="Previous refunds" description="All refund attempts against this order.">
            {order.refunds.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No refunds have been issued yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--gn-border)]">
                {order.refunds.map((refund) => (
                  <li key={refund.id} className="flex items-center justify-between gap-2 py-2 text-[11.5px]">
                    <span className="min-w-0">
                      <span className="block font-semibold tabular-nums">{formatINR(refund.amount)}</span>
                      <span className="block truncate text-[10px] text-[var(--gn-text-muted)]">{refund.reason || "No reason"} · {formatDateTime(refund.createdAt)}</span>
                    </span>
                    <StatusBadge status={refund.status} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Summary">
            <dl>
              <DetailRow label="Order" value={<span className="inline-flex items-center gap-1">{order.orderNumber}<CopyButton value={order.orderNumber} label="order number" /></span>} />
              <DetailRow label="Customer" value={order.customerName} />
              <DetailRow label="Paid" value={formatINR(Number(order.totalAmount))} />
              <DetailRow label="Already refunded" value={formatINR(refunded)} />
              <DetailRow label="Refundable" value={<span className="font-bold">{formatINR(refundable)}</span>} />
              <DetailRow label="This refund" value={<span className="font-bold text-[var(--gn-negative-text)]">{formatINR(value)}</span>} />
            </dl>
            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              <Button className="w-full" onClick={() => submit.mutate()} disabled={Boolean(validation)} loading={submit.isPending}>
                <RotateCcw className="h-3.5 w-3.5" /> Submit refund
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push(`/admin/orders/${id}`)}>
                Cancel
              </Button>
              {validation ? <p className="text-center text-[10px] text-[var(--gn-text-muted)]">{validation}</p> : null}
            </div>
          </SectionCard>
          <Card>
            <p className="flex items-start gap-2 text-[10.5px] leading-5 text-[var(--gn-text-muted)]">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0" /> Refunds are recorded against the order immediately. Gateway settlement can take 5–7 business days.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function OrderRefundPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <RefundInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Cancel                                                                     */
/* -------------------------------------------------------------------------- */

function CancelInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const { data: order, isLoading, isError, refetch } = useOrder(id);
  const [reason, setReason] = useState("");
  const [restoreStock, setRestoreStock] = useState(true);
  const [notifyCustomer, setNotifyCustomer] = useState(true);

  const submit = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/orders/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, restoreStock, notifyCustomer }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not cancel the order");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-order", id] });
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      toast("Order cancelled");
      router.push(`/admin/orders/${id}`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError || !order) return <ErrorState title="Couldn't load this order" onRetry={() => refetch()} />;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref={`/admin/orders/${id}`}
        backLabel="Back to order"
        breadcrumbs={[{ label: "Orders", href: "/admin/orders" }, { label: order.orderNumber, href: `/admin/orders/${id}` }, { label: "Cancel" }]}
        title="Cancel order"
        description={`${order.orderNumber} · ${order.customerName} · ${formatINR(order.totalAmount)}`}
        status={<StatusBadge status={order.orderStatus} />}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <FormCard title="Cancellation" description="The order moves to Cancelled and the reason is added to its history.">
            <Field label="Reason" required error={reason.length > 0 && reason.trim().length < 3 ? "Please add a little more detail" : undefined}>
              <TextArea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Customer request, out of stock, payment issue..." />
            </Field>
            <Toggle checked={restoreStock} onChange={setRestoreStock} label="Restore stock" description="Return every item to available inventory." />
            <Toggle checked={notifyCustomer} onChange={setNotifyCustomer} label="Notify the customer" description="Queue a cancellation notification." />
          </FormCard>
          <DangerZone title="This cannot be undone" description="A cancelled order can still be viewed, but its fulfilment cannot continue.">
            <Button variant="dangerSolid" onClick={() => submit.mutate()} disabled={reason.trim().length < 3} loading={submit.isPending}>
              <Ban className="h-3.5 w-3.5" /> Cancel this order
            </Button>
          </DangerZone>
        </div>
        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Order summary">
            <dl>
              <DetailRow label="Items" value={order.items.reduce((sum, item) => sum + item.quantity, 0)} />
              <DetailRow label="Total" value={formatINR(order.totalAmount)} />
              <DetailRow label="Payment" value={<PaymentBadge status={order.paymentStatus} method={order.paymentMethod} />} />
              <DetailRow label="Placed" value={formatDate(order.createdAt)} />
            </dl>
            <Button variant="secondary" className="mt-3 w-full" onClick={() => router.push(`/admin/orders/${id}`)}>
              Keep order
            </Button>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function OrderCancelPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <CancelInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* New manual order                                                           */
/* -------------------------------------------------------------------------- */

interface ManualLine {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
}

function ManualOrderInner() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<ManualLine[]>([]);
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" });
  const [address, setAddress] = useState({ street: "", landmark: "", city: "", state: "", pincode: "" });
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "ONLINE">("COD");
  const [shipping, setShipping] = useState("0");
  const [discount, setDiscount] = useState("0");
  const [note, setNote] = useState("");

  const { data: products = [] } = useQuery<Record<string, unknown>[]>({
    queryKey: ["admin-resource", "products", "order-picker", search],
    queryFn: async () => {
      const res = await fetch(`/api/admin/resources/products?search=${encodeURIComponent(search)}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not load products");
      return json.data;
    },
  });

  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const total = Math.max(subtotal + Number(shipping || 0) - Number(discount || 0), 0);

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/orders/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customer.name,
          customerPhone: customer.phone,
          customerEmail: customer.email || null,
          street: address.street,
          landmark: address.landmark || null,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity, unitPrice: line.unitPrice })),
          paymentMethod,
          shippingAmount: Number(shipping || 0),
          discountAmount: Number(discount || 0),
          note: note || undefined,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not create the order");
      return json.data as { id: string; orderNumber: string };
    },
    onSuccess: (data) => {
      toast(`Order ${data.orderNumber} created`);
      router.push(`/admin/orders/${data.id}`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const valid =
    customer.name.trim().length >= 2 &&
    customer.phone.trim().length >= 6 &&
    address.street.trim().length >= 3 &&
    address.city &&
    address.state &&
    address.pincode &&
    lines.length > 0;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/orders"
        backLabel="Back to orders"
        breadcrumbs={[{ label: "Orders", href: "/admin/orders" }, { label: "Create order" }]}
        title="Create order"
        description="Record an order taken over the phone or WhatsApp."
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <FormCard title="Customer" description="Existing customers are matched by phone number.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Full name" required><TextInput value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} /></Field>
              <Field label="Phone" required><TextInput value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} /></Field>
              <Field label="Email" className="sm:col-span-2"><TextInput type="email" value={customer.email} onChange={(event) => setCustomer({ ...customer, email: event.target.value })} /></Field>
            </div>
          </FormCard>

          <FormCard title="Delivery address">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Street address" required className="sm:col-span-2"><TextInput value={address.street} onChange={(event) => setAddress({ ...address, street: event.target.value })} /></Field>
              <Field label="Landmark"><TextInput value={address.landmark} onChange={(event) => setAddress({ ...address, landmark: event.target.value })} /></Field>
              <Field label="City" required><TextInput value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} /></Field>
              <Field label="State" required><TextInput value={address.state} onChange={(event) => setAddress({ ...address, state: event.target.value })} /></Field>
              <Field label="Pincode" required><TextInput value={address.pincode} onChange={(event) => setAddress({ ...address, pincode: event.target.value })} /></Field>
            </div>
          </FormCard>

          <FormCard title="Products" description="Search the catalogue and add line items.">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--gn-text-muted)]" />
              <TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products by name or SKU..." className="pl-8" />
            </div>
            {search.trim().length > 0 ? (
              <ul className="max-h-[220px] space-y-1 overflow-y-auto rounded-[10px] border border-[var(--gn-border)] p-1.5">
                {products.length === 0 ? (
                  <li className="px-3 py-4 text-center text-[11px] text-[var(--gn-text-muted)]">No products found.</li>
                ) : (
                  products.slice(0, 12).map((product) => {
                    const price = Number(product.sale_price ?? product.regular_price ?? 0);
                    return (
                      <li key={String(product.id)}>
                        <button
                          type="button"
                          onClick={() => {
                            setLines((current) => {
                              const existing = current.find((line) => line.productId === String(product.id));
                              if (existing) return current.map((line) => line.productId === existing.productId ? { ...line, quantity: line.quantity + 1 } : line);
                              return [...current, { productId: String(product.id), name: String(product.name), sku: String(product.sku ?? ""), quantity: 1, unitPrice: price }];
                            });
                            setSearch("");
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[11.5px] hover:bg-[var(--gn-mint)]/60"
                        >
                          <span className="min-w-0 truncate font-medium text-[var(--gn-text)]">{String(product.name)}</span>
                          <span className="shrink-0 tabular-nums text-[var(--gn-text-muted)]">{formatINR(price)}</span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            ) : null}

            {lines.length === 0 ? (
              <p className="rounded-[10px] bg-[var(--gn-app)] px-3 py-4 text-center text-[11px] text-[var(--gn-text-muted)]">No products added yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--gn-border)] rounded-[10px] border border-[var(--gn-border)]">
                {lines.map((line) => (
                  <li key={line.productId} className="flex flex-wrap items-center gap-2 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium">{line.name}</span>
                    <TextInput
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(event) => setLines((current) => current.map((item) => item.productId === line.productId ? { ...item, quantity: Math.max(1, Number(event.target.value)) } : item))}
                      className="h-7 w-[60px] text-center"
                      aria-label={`Quantity for ${line.name}`}
                    />
                    <TextInput
                      type="number"
                      min={0}
                      value={line.unitPrice}
                      onChange={(event) => setLines((current) => current.map((item) => item.productId === line.productId ? { ...item, unitPrice: Number(event.target.value) } : item))}
                      className="h-7 w-[90px] text-right"
                      aria-label={`Price for ${line.name}`}
                    />
                    <span className="w-[80px] text-right text-[11.5px] font-semibold tabular-nums">{formatINR(line.quantity * line.unitPrice)}</span>
                    <button type="button" onClick={() => setLines((current) => current.filter((item) => item.productId !== line.productId))} aria-label={`Remove ${line.name}`} className="rounded-full border border-red-200 bg-red-50 p-1 text-red-600 transition hover:border-red-300 hover:bg-red-100 hover:text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </FormCard>

          <FormCard title="Payment & notes">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Payment method">
                <Select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as "COD" | "ONLINE")}>
                  <option value="COD">Cash on delivery</option>
                  <option value="ONLINE">Online payment</option>
                </Select>
              </Field>
              <Field label="Shipping (₹)"><TextInput type="number" value={shipping} onChange={(event) => setShipping(event.target.value)} /></Field>
              <Field label="Discount (₹)"><TextInput type="number" value={discount} onChange={(event) => setDiscount(event.target.value)} /></Field>
              <Field label="Internal note" className="sm:col-span-2"><TextArea rows={2} value={note} onChange={(event) => setNote(event.target.value)} /></Field>
            </div>
          </FormCard>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Order summary">
            <dl>
              <DetailRow label="Items" value={lines.reduce((sum, line) => sum + line.quantity, 0)} />
              <DetailRow label="Subtotal" value={formatINR(subtotal)} />
              <DetailRow label="Shipping" value={formatINR(Number(shipping || 0))} />
              <DetailRow label="Discount" value={`− ${formatINR(Number(discount || 0))}`} />
              <DetailRow label="Total" value={<span className="text-[14px] font-bold">{formatINR(total)}</span>} />
            </dl>
            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              <Button className="w-full" onClick={() => create.mutate()} disabled={!valid} loading={create.isPending}>
                <ShoppingCart className="h-3.5 w-3.5" /> Create order
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/orders")}>
                Cancel
              </Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function ManualOrderPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <ManualOrderInner />
    </Suspense>
  );
}
