"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  LifeBuoy,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import type { AdminOrder } from "@/lib/order-mapper";
import {
  Button,
  DetailRow,
  ErrorState,
  Field,
  PageHeader,
  PageSkeleton,
  SectionCard,
  StatCard,
  StatGrid,
  TextArea,
  formatDate,
  formatDateTime,
  toast,
} from "@/components/admin/kit";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  is_blocked: boolean;
  orders_count: number;
  total_spent: number;
  first_order_at: string | null;
  created_at: string;
  updated_at: string;
}

interface Ticket {
  id: string;
  ticket_number: string;
  subject: string;
  status: string;
  priority: string;
  created_at: string;
  customer_phone: string;
}

interface Note {
  id: string;
  note: string;
  created_at: string;
}

async function fetchCustomer(id: string): Promise<Customer> {
  const res = await fetch(`/api/admin/resources/customers?id=${encodeURIComponent(id)}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Customer not found");
  return json.data;
}

function CustomerDetailInner() {
  const params = useParams<{ id: string }>();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const [note, setNote] = useState("");
  const [blockArmed, setBlockArmed] = useState(false);

  const { data: customer, isLoading, isError, error, refetch } = useQuery<Customer>({
    queryKey: ["admin-resource", "customers", "record", id],
    queryFn: () => fetchCustomer(id),
    enabled: Boolean(id),
  });

  const { data: orders = [] } = useQuery<AdminOrder[]>({
    queryKey: ["admin-orders", "customer", customer?.phone],
    queryFn: async () => {
      const res = await fetch(`/api/admin/orders?status=ALL&search=${encodeURIComponent(customer?.phone ?? "")}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load orders");
      return (json.data as AdminOrder[]).filter((order) => order.customerPhone === customer?.phone);
    },
    enabled: Boolean(customer?.phone),
  });

  const { data: tickets = [] } = useQuery<Ticket[]>({
    queryKey: ["admin-support-tickets", "customer", customer?.phone],
    queryFn: async () => {
      const res = await fetch("/api/admin/support");
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load tickets");
      return (json.data as Ticket[]).filter((ticket) => ticket.customer_phone === customer?.phone);
    },
    enabled: Boolean(customer?.phone),
  });

  const { data: notes = [] } = useQuery<Note[]>({
    queryKey: ["customer-notes", id],
    queryFn: async () => {
      const res = await fetch(`/api/admin/customers/${id}/notes`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load notes");
      return json.data as Note[];
    },
    enabled: Boolean(id),
    retry: false,
  });

  const toggleBlocked = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/resources/customers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, values: { is_blocked: !customer?.is_blocked } }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not update customer");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-resource", "customers"] });
      setBlockArmed(false);
      toast(customer?.is_blocked ? "Customer unblocked" : "Customer blocked");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const addNote = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/customers/${id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save note");
      return json.data;
    },
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["customer-notes", id] });
      toast("Note added");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const addresses = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{ address: string; city: string; state: string; pincode: string }> = [];
    for (const order of orders) {
      const key = `${order.shipping.street}|${order.shipping.pincode}`;
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ address: order.shipping.street, city: order.shipping.city, state: order.shipping.state, pincode: order.shipping.pincode });
    }
    return list;
  }, [orders]);

  if (isLoading) return <PageSkeleton rows={3} />;
  if (isError || !customer) return <ErrorState title="Couldn't load this customer" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  const average = customer.orders_count > 0 ? Number(customer.total_spent) / customer.orders_count : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/customers"
        backLabel="Back to customers"
        breadcrumbs={[{ label: "Customers", href: "/admin/customers" }, { label: customer.name }]}
        title={customer.name}
        description={`${customer.phone}${customer.email ? ` · ${customer.email}` : ""}`}
        status={
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${customer.is_blocked ? "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]" : "bg-[var(--gn-positive-bg)] text-[var(--gn-positive-text)]"}`}>
            {customer.is_blocked ? "Blocked" : "Active"}
          </span>
        }
        actions={
          <>
            <a href={`tel:${customer.phone}`} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 py-2 text-[11.5px] font-semibold transition hover:bg-[var(--gn-mint)]/50">
              <Phone className="h-3.5 w-3.5" /> Call
            </a>
            {customer.email ? (
              <a href={`mailto:${customer.email}`} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 py-2 text-[11.5px] font-semibold transition hover:bg-[var(--gn-mint)]/50">
                <Mail className="h-3.5 w-3.5" /> Email
              </a>
            ) : null}
          </>
        }
      />

      <StatGrid>
        <StatCard label="Orders" value={customer.orders_count} icon={ShoppingCart} tone="mint" />
        <StatCard label="Total spent" value={formatINR(customer.total_spent)} icon={CheckCircle2} tone="green" />
        <StatCard label="Average order" value={formatINR(average)} icon={ArrowRight} tone="amber" />
        <StatCard label="Support tickets" value={tickets.length} icon={LifeBuoy} tone="pink" />
      </StatGrid>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <SectionCard title="Order history" description={`${orders.length} order${orders.length === 1 ? "" : "s"} placed with this phone number.`}>
            {orders.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead>
                    <tr className="border-b border-[var(--gn-border)] text-[10px] font-medium text-[var(--gn-text-muted)]">
                      <th className="py-2 pr-2 font-medium">Order</th>
                      <th className="px-2 py-2 font-medium">Date</th>
                      <th className="px-2 py-2 font-medium">Status</th>
                      <th className="px-2 py-2 text-right font-medium">Total</th>
                      <th className="py-2 pl-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--gn-border)]">
                    {orders.map((order) => (
                      <tr key={order.id} className="text-[11.5px] transition hover:bg-[var(--gn-mint)]/30">
                        <td className="py-2 pr-2 font-semibold">{order.orderNumber}</td>
                        <td className="px-2 py-2 text-[10.5px] text-[var(--gn-text-muted)]">{formatDate(order.createdAt)}</td>
                        <td className="px-2 py-2"><StatusBadge status={order.orderStatus} /></td>
                        <td className="px-2 py-2 text-right tabular-nums">{formatINR(order.totalAmount)}</td>
                        <td className="py-2 pl-2 text-right">
                          <Link href={`/admin/orders/${order.id}`} aria-label={`Open ${order.orderNumber}`} className="inline-flex rounded-full p-1 text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)] hover:text-[var(--gn-text)]">
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Addresses used" description="Unique delivery addresses from this customer's orders.">
            {addresses.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No addresses yet.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {addresses.map((address) => (
                  <li key={`${address.address}-${address.pincode}`} className="rounded-[12px] bg-[var(--gn-app)] p-3 text-[11px] leading-5 text-[var(--gn-text)]">
                    <MapPin className="mb-1 h-3.5 w-3.5 text-[var(--gn-primary)]" />
                    {address.address}<br />
                    {address.city}, {address.state} — {address.pincode}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Support tickets" description="Conversations opened by this customer.">
            {tickets.length === 0 ? (
              <p className="text-[11.5px] text-[var(--gn-text-muted)]">No tickets for this customer.</p>
            ) : (
              <ul className="divide-y divide-[var(--gn-border)]">
                {tickets.map((ticket) => (
                  <li key={ticket.id} className="py-2">
                    <Link href={`/admin/support/${ticket.id}`} className="flex items-center justify-between gap-2 text-[11.5px] hover:text-[var(--gn-primary)]">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{ticket.subject}</span>
                        <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{ticket.ticket_number} · {formatDate(ticket.created_at)}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <StatusBadge status={ticket.priority} />
                        <StatusBadge status={ticket.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Internal notes" description="Only the admin team can see these.">
            <div className="space-y-2">
              <Field label="Add a note">
                <TextArea rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder="VIP customer, prefers WhatsApp, ..." />
              </Field>
              <div className="flex justify-end">
                <Button size="sm" onClick={() => addNote.mutate()} disabled={note.trim().length < 1} loading={addNote.isPending}>Add note</Button>
              </div>
              {notes.length > 0 ? (
                <ul className="space-y-1.5 border-t border-[var(--gn-border)] pt-2">
                  {notes.map((entry) => (
                    <li key={entry.id} className="rounded-[10px] bg-[var(--gn-app)] px-3 py-2 text-[11px]">
                      <p>{entry.note}</p>
                      <p className="mt-0.5 text-[9.5px] text-[var(--gn-text-muted)]">{formatDateTime(entry.created_at)}</p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Profile">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--gn-pill)] text-[12px] font-bold text-[var(--gn-pill-text)]">
                {customer.name.slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">{customer.name}</p>
                <p className="truncate text-[10.5px] text-[var(--gn-text-muted)]">{customer.email || customer.phone}</p>
              </div>
            </div>
            <dl className="mt-3">
              <DetailRow label="Phone" value={customer.phone} />
              <DetailRow label="Email" value={customer.email || "—"} />
              <DetailRow label="First order" value={customer.first_order_at ? formatDate(customer.first_order_at) : "—"} />
              <DetailRow label="Joined" value={formatDate(customer.created_at)} />
            </dl>
          </SectionCard>

          <SectionCard title={customer.is_blocked ? "Unblock customer" : "Block customer"} description={customer.is_blocked ? "Restores checkout access." : "Prevents new orders from this phone number."}>
            {blockArmed ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="dangerSolid" size="sm" onClick={() => toggleBlocked.mutate()} loading={toggleBlocked.isPending}>
                  Confirm {customer.is_blocked ? "unblock" : "block"}
                </Button>
                <button type="button" onClick={() => setBlockArmed(false)} className="rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--gn-text)] transition hover:bg-[var(--gn-surface-sage)]">Cancel</button>
              </div>
            ) : (
              <Button variant={customer.is_blocked ? "secondary" : "danger"} size="sm" onClick={() => setBlockArmed(true)}>
                {customer.is_blocked ? <ShieldCheck className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                {customer.is_blocked ? "Unblock" : "Block"} customer
              </Button>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function CustomerDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <CustomerDetailInner />
    </Suspense>
  );
}
