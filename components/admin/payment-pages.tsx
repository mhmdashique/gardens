"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Receipt,
  RefreshCw,
  RotateCcw,
  Scale,
  XCircle,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import type { AdminOrder } from "@/lib/order-mapper";
import {
  Button,
  DataTable,
  DetailRow,
  Dropdown,
  ErrorState,
  LinkButton,
  MenuItem,
  PageHeader,
  PageSkeleton,
  Pagination,
  SectionCard,
  StatCard,
  StatGrid,
  Tabs,
  formatDate,
  formatDateTime,
  toast,
  useUrlState,
  type TableColumn,
} from "@/components/admin/kit";

interface Payment {
  id: string;
  order_id: string;
  gateway: string;
  gateway_order_id: string | null;
  gateway_payment_id: string | null;
  method: string | null;
  amount: number;
  status: string;
  raw_response: unknown;
  created_at: string;
  order?: { id: string; order_number: string; customer_name: string; total_amount: number; payment_method: string; payment_status: string; order_status: string } | null;
}

function isSuccess(status: string) {
  return ["SUCCESS", "PAID", "CAPTURED", "COMPLETED"].includes(status.toUpperCase());
}
function isFailed(status: string) {
  return ["FAILED", "FAILURE", "USER_DROPPED", "CANCELLED"].includes(status.toUpperCase());
}

async function fetchPayments(): Promise<Payment[]> {
  const res = await fetch("/api/admin/resources/payments");
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Failed to load payments");
  return json.data;
}

async function fetchOrders(): Promise<AdminOrder[]> {
  const res = await fetch("/api/admin/orders?status=ALL&search=");
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Failed to load orders");
  return json.data;
}

/* -------------------------------------------------------------------------- */
/* Transactions                                                               */
/* -------------------------------------------------------------------------- */

function PaymentsListInner() {
  const router = useRouter();
  const { get, set } = useUrlState();
  const tab = get("tab", "ALL");
  const search = get("q").toLowerCase();
  const page = Math.max(1, Number(get("page", "1")));
  const pageSize = Math.max(10, Number(get("size", "20")));
  const { data: payments = [], isLoading, isFetching, isError, error, refetch } = useQuery<Payment[]>({
    queryKey: ["admin-resource", "payments"],
    queryFn: fetchPayments,
    refetchInterval: 20000,
  });

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: payments.length };
    for (const payment of payments) {
      const key = isSuccess(payment.status) ? "SUCCESS" : isFailed(payment.status) ? "FAILED" : payment.status.toUpperCase();
      map[key] = (map[key] || 0) + 1;
      if (payment.method === "COD" || payment.order?.payment_method === "COD") map.COD = (map.COD || 0) + 1;
      if (payment.status.toUpperCase().includes("REFUND")) map.REFUNDED = (map.REFUNDED || 0) + 1;
    }
    return map;
  }, [payments]);

  const stats = useMemo(() => {
    const success = payments.filter((payment) => isSuccess(payment.status));
    const failed = payments.filter((payment) => isFailed(payment.status));
    const refunded = payments.filter((payment) => payment.status.toUpperCase().includes("REFUND"));
    return {
      collected: success.reduce((sum, payment) => sum + Number(payment.amount), 0),
      success: success.length,
      failed: failed.length,
      refunded: refunded.reduce((sum, payment) => sum + Number(payment.amount), 0),
    };
  }, [payments]);

  const filtered = useMemo(
    () =>
      payments.filter((payment) => {
        if (tab === "SUCCESS" && !isSuccess(payment.status)) return false;
        if (tab === "FAILED" && !isFailed(payment.status)) return false;
        if (tab === "REFUNDED" && !payment.status.toUpperCase().includes("REFUND")) return false;
        if (tab === "COD" && !(payment.method === "COD" || payment.order?.payment_method === "COD")) return false;
        if (search && !`${payment.gateway_payment_id ?? ""} ${payment.gateway_order_id ?? ""} ${payment.order?.order_number ?? ""} ${payment.order?.customer_name ?? ""}`.toLowerCase().includes(search)) return false;
        return true;
      }),
    [payments, tab, search]
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const columns: TableColumn<Payment>[] = [
    {
      key: "txn",
      label: "Transaction",
      render: (payment) => (
        <span className="block">
          <span className="block max-w-[180px] truncate font-mono text-[10.5px] font-semibold text-[var(--gn-text)]">{payment.gateway_payment_id || payment.gateway_order_id || payment.id.slice(0, 8)}</span>
          <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{payment.gateway}</span>
        </span>
      ),
    },
    {
      key: "order",
      label: "Order",
      render: (payment) =>
        payment.order ? (
          <Link href={`/admin/orders/${payment.order.id}`} onClick={(event) => event.stopPropagation()} className="block hover:underline">
            <span className="block font-semibold text-[var(--gn-text)]">{payment.order.order_number}</span>
            <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{payment.order.customer_name}</span>
          </Link>
        ) : <span className="text-[var(--gn-text-muted)]">{payment.order_id.slice(0, 8)}</span>,
    },
    { key: "method", label: "Method", render: (payment) => <span className="text-[10.5px] text-[var(--gn-text-muted)]">{payment.method || payment.order?.payment_method || "—"}</span> },
    { key: "amount", label: "Amount", sortable: true, render: (payment) => <span className="font-semibold tabular-nums">{formatINR(payment.amount)}</span> },
    { key: "status", label: "Status", render: (payment) => <StatusBadge status={payment.status} /> },
    { key: "created_at", label: "Date", sortable: true, render: (payment) => <span className="whitespace-nowrap text-[10.5px] text-[var(--gn-text-muted)]">{formatDateTime(payment.created_at)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments"
        description="Every gateway transaction and COD collection."
        actions={
          <>
            <LinkButton href="/admin/payments/reconciliation" variant="secondary"><Scale className="h-3.5 w-3.5" /> Reconciliation</LinkButton>
            <LinkButton href="/admin/payments/refunds" variant="secondary"><RotateCcw className="h-3.5 w-3.5" /> Refunds</LinkButton>
            <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </>
        }
      />

      <StatGrid>
        <StatCard label="Collected" value={formatINR(stats.collected)} icon={IndianRupee} tone="green" />
        <StatCard label="Successful" value={stats.success} icon={BadgeCheck} tone="mint" />
        <StatCard label="Failed" value={stats.failed} icon={XCircle} tone="pink" />
        <StatCard label="Refunded" value={formatINR(stats.refunded)} icon={RotateCcw} tone="amber" />
      </StatGrid>

      <Tabs
        tabs={[
          { value: "ALL", label: "All", count: counts.ALL ?? 0 },
          { value: "SUCCESS", label: "Successful", count: counts.SUCCESS ?? 0 },
          { value: "FAILED", label: "Failed", count: counts.FAILED ?? 0 },
          { value: "REFUNDED", label: "Refunded", count: counts.REFUNDED ?? 0 },
          { value: "COD", label: "COD", count: counts.COD ?? 0 },
        ]}
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={get("q")}
          onChange={(event) => set({ q: event.target.value || null })}
          placeholder="Search transaction, order or customer..."
          aria-label="Search payments"
          className="h-9 w-full max-w-xs rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 text-[11.5px] outline-none focus:border-[var(--gn-accent)]"
        />
        <LinkButton href="/admin/payments/cod" variant="soft" size="sm"><Banknote className="h-3.5 w-3.5" /> COD tracker</LinkButton>
        <LinkButton href="/admin/payments/reconciliation" variant="soft" size="sm"><Scale className="h-3.5 w-3.5" /> Reconcile</LinkButton>
      </div>

      <DataTable
        rows={paged}
        columns={columns}
        getId={(payment) => payment.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        onRowClick={(payment) => router.push(`/admin/payments/${payment.id}`)}
        emptyTitle="No payments in this view"
        emptyDescription="Transactions appear here as customers pay."
        emptyIcon={CreditCard}
        rowActions={(payment) => (
          <Dropdown
            trigger={<span className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)]"><ArrowRight className="h-3.5 w-3.5 -rotate-45" /></span>}
            label={`Actions for payment ${payment.id.slice(0, 8)}`}
          >
            {(close) => (
              <>
                <MenuItem href={`/admin/payments/${payment.id}`} icon={Receipt} onClick={close}>View transaction</MenuItem>
                {payment.order ? <MenuItem href={`/admin/orders/${payment.order.id}`} icon={ArrowRight} onClick={close}>Open order</MenuItem> : null}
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

export function PaymentsListPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PaymentsListInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Transaction detail                                                         */
/* -------------------------------------------------------------------------- */

function PaymentDetailInner() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { data: payment, isLoading, isError, error, refetch } = useQuery<Payment>({
    queryKey: ["admin-resource", "payments", "record", id],
    queryFn: async () => {
      const res = await fetch(`/api/admin/resources/payments?id=${encodeURIComponent(id)}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Payment not found");
      return json.data;
    },
    enabled: Boolean(id),
  });

  const { data: refunds = [] } = useQuery<Record<string, unknown>[]>({
    queryKey: ["admin-resource", "refunds", payment?.order_id],
    queryFn: async () => {
      const res = await fetch(`/api/admin/resources/refunds?field=order_id&value=${encodeURIComponent(payment?.order_id ?? "")}`);
      const json = await res.json();
      return json.success ? json.data : [];
    },
    enabled: Boolean(payment?.order_id),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError || !payment) return <ErrorState title="Couldn't load this transaction" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  const raw = payment.raw_response ? JSON.stringify(payment.raw_response, null, 2) : "";

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/payments"
        backLabel="Back to payments"
        breadcrumbs={[{ label: "Payments", href: "/admin/payments" }, { label: payment.id.slice(0, 8) }]}
        title="Transaction detail"
        description={`${payment.gateway} · ${formatDateTime(payment.created_at)}`}
        status={<StatusBadge status={payment.status} />}
        actions={payment.order ? <LinkButton href={`/admin/orders/${payment.order.id}`} variant="secondary">Open order <ArrowRight className="h-3.5 w-3.5" /></LinkButton> : undefined}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <SectionCard title="Gateway response">
            {raw ? (
              <pre className="max-h-[420px] overflow-auto rounded-[10px] bg-[var(--gn-app)] p-3 font-mono text-[10px] leading-4 text-[var(--gn-text)]">{raw}</pre>
            ) : (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No raw gateway response was stored.</p>
            )}
          </SectionCard>
          <SectionCard title="Refund history" description="Refunds recorded against this order.">
            {refunds.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No refunds for this order.</p>
            ) : (
              <ul className="divide-y divide-[var(--gn-border)]">
                {refunds.map((refund) => (
                  <li key={String(refund.id)} className="flex items-center justify-between gap-2 py-2 text-[11.5px]">
                    <span>
                      <span className="block font-semibold tabular-nums">{formatINR(Number(refund.amount))}</span>
                      <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{String(refund.reason || "No reason")} · {formatDateTime(String(refund.created_at))}</span>
                    </span>
                    <StatusBadge status={String(refund.status)} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Transaction">
            <dl>
              <DetailRow label="Amount" value={<span className="text-[14px] font-bold tabular-nums">{formatINR(payment.amount)}</span>} />
              <DetailRow label="Status" value={<StatusBadge status={payment.status} />} />
              <DetailRow label="Method" value={payment.method || "—"} />
              <DetailRow label="Gateway" value={payment.gateway} />
              <DetailRow label="Gateway order" value={<span className="font-mono text-[10px]">{payment.gateway_order_id || "—"}</span>} />
              <DetailRow label="Gateway payment" value={<span className="font-mono text-[10px]">{payment.gateway_payment_id || "—"}</span>} />
              <DetailRow label="Created" value={formatDateTime(payment.created_at)} />
            </dl>
          </SectionCard>
          {payment.order ? (
            <SectionCard title="Order">
              <dl>
                <DetailRow label="Number" value={payment.order.order_number} />
                <DetailRow label="Customer" value={payment.order.customer_name} />
                <DetailRow label="Total" value={formatINR(payment.order.total_amount)} />
                <DetailRow label="Payment" value={<StatusBadge status={payment.order.payment_status} />} />
                <DetailRow label="Fulfilment" value={<StatusBadge status={payment.order.order_status} />} />
              </dl>
            </SectionCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function PaymentDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <PaymentDetailInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Reconciliation                                                             */
/* -------------------------------------------------------------------------- */

interface Mismatch {
  key: string;
  orderId: string;
  orderNumber: string;
  type: string;
  details: string;
  resolved: boolean;
  severity: "warning" | "error";
}

function ReconciliationInner() {
  const qc = useQueryClient();
  const { data: payments = [], isLoading: loadingPayments } = useQuery<Payment[]>({
    queryKey: ["admin-resource", "payments"],
    queryFn: fetchPayments,
  });
  const { data: orders = [], isLoading: loadingOrders } = useQuery<AdminOrder[]>({
    queryKey: ["admin-orders", "reconciliation"],
    queryFn: fetchOrders,
  });

  const mismatches = useMemo(() => {
    const list: Mismatch[] = [];
    const orderMap = new Map(orders.map((order) => [order.id, order]));
    for (const payment of payments) {
      const order = orderMap.get(payment.order_id);
      if (!order) {
        list.push({ key: `missing-order-${payment.id}`, orderId: payment.order_id, orderNumber: payment.order_id.slice(0, 8), type: "Missing order", details: `Payment ${payment.id.slice(0, 8)} points to an order that no longer exists.`, resolved: false, severity: "error" });
        continue;
      }
      const resolved = order.history.some((entry) => entry.note?.startsWith("Reconciliation resolved:") && entry.note.includes(payment.id));
      if (isSuccess(payment.status) && !["PAID", "COD_COLLECTED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(order.paymentStatus)) {
        list.push({ key: `status-${payment.id}`, orderId: order.id, orderNumber: order.orderNumber, type: "Payment not reflected", details: `Gateway says ${payment.status} but the order is ${order.paymentStatus}.`, resolved, severity: "error" });
      }
      if (isSuccess(payment.status) && Math.abs(Number(payment.amount) - Number(order.totalAmount)) > 0.5) {
        list.push({ key: `amount-${payment.id}`, orderId: order.id, orderNumber: order.orderNumber, type: "Amount mismatch", details: `Gateway ${formatINR(payment.amount)} vs order ${formatINR(order.totalAmount)}.`, resolved, severity: "warning" });
      }
    }
    for (const order of orders) {
      if (["PAID", "COD_COLLECTED"].includes(order.paymentStatus) && !payments.some((payment) => payment.order_id === order.id && isSuccess(payment.status))) {
        const resolved = order.history.some((entry) => entry.note?.startsWith("Reconciliation resolved:") && entry.note.includes(order.id));
        list.push({ key: `no-payment-${order.id}`, orderId: order.id, orderNumber: order.orderNumber, type: "No gateway record", details: `Order is ${order.paymentStatus} but no successful gateway payment exists.`, resolved, severity: "warning" });
      }
    }
    return list;
  }, [payments, orders]);

  const resolve = useMutation({
    mutationFn: async (mismatch: Mismatch) => {
      const order = orders.find((item) => item.id === mismatch.orderId);
      const res = await fetch(`/api/admin/orders/${mismatch.orderId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus: order?.orderStatus ?? "PLACED",
          note: `Reconciliation resolved: ${mismatch.type} (${mismatch.key})`,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not mark as resolved");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders", "reconciliation"] });
      toast("Mismatch marked as resolved");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const open = mismatches.filter((item) => !item.resolved).length;

  const columns: TableColumn<Mismatch>[] = [
    { key: "order", label: "Order", render: (row) => <Link href={`/admin/orders/${row.orderId}`} className="font-semibold hover:underline">{row.orderNumber}</Link> },
    { key: "type", label: "Issue", render: (row) => <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9.5px] font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">{row.type}</span> },
    { key: "details", label: "Details", render: (row) => <span className="block max-w-[420px] text-[11px] text-[var(--gn-text-muted)]">{row.details}</span> },
    { key: "resolved", label: "State", render: (row) => row.resolved ? <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--gn-positive-text)]"><CheckCircle2 className="h-3 w-3" /> Resolved</span> : <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--gn-negative-text)]"><AlertTriangle className="h-3 w-3" /> Open</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/payments"
        backLabel="Back to payments"
        breadcrumbs={[{ label: "Payments", href: "/admin/payments" }, { label: "Reconciliation" }]}
        title="Reconciliation"
        description="Compare gateway records with the orders stored in your store."
      />
      <StatGrid>
        <StatCard label="Payments checked" value={payments.length} icon={CreditCard} tone="mint" />
        <StatCard label="Orders checked" value={orders.length} icon={Receipt} tone="green" />
        <StatCard label="Open mismatches" value={open} icon={AlertTriangle} tone="amber" />
        <StatCard label="Resolved" value={mismatches.length - open} icon={CheckCircle2} tone="pink" />
      </StatGrid>
      <DataTable
        rows={mismatches}
        columns={columns}
        getId={(row) => row.key}
        isLoading={loadingPayments || loadingOrders}
        emptyTitle="Everything reconciles"
        emptyDescription="No mismatches between the gateway and your orders."
        emptyIcon={BadgeCheck}
        minWidth={720}
        rowActions={(row) =>
          row.resolved ? (
            <span className="text-[10px] text-[var(--gn-text-muted)]">Resolved</span>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => resolve.mutate(row)} loading={resolve.isPending}>
              Mark resolved
            </Button>
          )
        }
      />
    </div>
  );
}

export function ReconciliationPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReconciliationInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* COD tracker                                                                */
/* -------------------------------------------------------------------------- */

function CodInner() {
  const qc = useQueryClient();
  const { data: orders = [], isLoading, isError, error, refetch } = useQuery<AdminOrder[]>({
    queryKey: ["admin-orders", "cod"],
    queryFn: fetchOrders,
  });
  const [armed, setArmed] = useState<string | null>(null);

  const codOrders = orders.filter((order) => order.paymentMethod === "COD" && !["PAID", "COD_COLLECTED"].includes(order.paymentStatus));
  const collected = orders.filter((order) => order.paymentMethod === "COD" && ["PAID", "COD_COLLECTED"].includes(order.paymentStatus));
  const toCollect = codOrders.reduce((sum, order) => sum + Number(order.totalAmount), 0);
  const collectedAmount = collected.reduce((sum, order) => sum + Number(order.totalAmount), 0);

  const markCollected = useMutation({
    mutationFn: async (order: AdminOrder) => {
      const res = await fetch(`/api/admin/orders/${order.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus: order.orderStatus, markCodPaid: true, note: "COD cash collected" }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not update COD");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders", "cod"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
      setArmed(null);
      toast("COD marked as collected");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const columns: TableColumn<AdminOrder>[] = [
    { key: "order", label: "Order", render: (order) => <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">{order.orderNumber}</Link> },
    { key: "customer", label: "Customer", render: (order) => <span className="block"><span className="block text-[11.5px] font-medium">{order.customerName}</span><span className="block text-[9.5px] text-[var(--gn-text-muted)]">{order.customerPhone}</span></span> },
    { key: "amount", label: "To collect", render: (order) => <span className="font-semibold tabular-nums">{formatINR(order.totalAmount)}</span> },
    { key: "status", label: "Order status", render: (order) => <StatusBadge status={order.orderStatus} /> },
    { key: "date", label: "Placed", render: (order) => <span className="text-[10.5px] text-[var(--gn-text-muted)]">{formatDate(order.createdAt)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/payments"
        backLabel="Back to payments"
        breadcrumbs={[{ label: "Payments", href: "/admin/payments" }, { label: "COD" }]}
        title="COD collections"
        description="Track cash that still needs to be collected on delivery."
      />
      <StatGrid>
        <StatCard label="COD to collect" value={formatINR(toCollect)} icon={Banknote} tone="amber" />
        <StatCard label="Orders pending" value={codOrders.length} icon={Receipt} tone="pink" />
        <StatCard label="Collected" value={formatINR(collectedAmount)} icon={CheckCircle2} tone="green" />
        <StatCard label="Orders collected" value={collected.length} icon={BadgeCheck} tone="mint" />
      </StatGrid>
      <DataTable
        rows={codOrders}
        columns={columns}
        getId={(order) => order.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        emptyTitle="No COD orders pending"
        emptyDescription="Every cash-on-delivery order has been collected."
        emptyIcon={Banknote}
        rowActions={(order) =>
          armed === order.id ? (
            <span className="inline-flex items-center gap-1">
              <Button size="sm" variant="primary" onClick={() => markCollected.mutate(order)} loading={markCollected.isPending}>Confirm</Button>
              <button type="button" onClick={() => setArmed(null)} className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-2 py-1 text-[9.5px] font-medium text-[var(--gn-text)] transition hover:bg-[var(--gn-surface-sage)]">Cancel</button>
            </span>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setArmed(order.id)}>Mark collected</Button>
          )
        }
      />
    </div>
  );
}

export function CodTrackerPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CodInner />
    </Suspense>
  );
}
