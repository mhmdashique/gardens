"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Clock,
  FileText,
  LifeBuoy,
  Mail,
  MessageSquare,
  Paperclip,
  Phone,
  Plus,
  RefreshCw,
  Send,
  ShoppingCart,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { CopyButton } from "@/components/admin/copy-button";
import { formatINR } from "@/lib/utils";
import {
  Button,
  DataTable,
  DetailRow,
  Dropdown,
  ErrorState,
  Field,
  FilterBar,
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
  formatDate,
  formatDateTime,
  toast,
  useUrlState,
  type TableColumn,
} from "@/components/admin/kit";

interface TicketMessage {
  id: string;
  sender_type: string;
  sender_name: string;
  content: string;
  created_at: string;
}

interface Attachment {
  id: string;
  file_name: string;
  file_url: string;
  message_id: string | null;
}

interface Ticket {
  id: string;
  ticket_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  order_id: string | null;
  category: string;
  priority: string;
  status: string;
  subject: string;
  last_activity: string;
  created_at: string;
  updated_at: string;
  messages: TicketMessage[];
  attachments: Attachment[];
  order?: { id: string; order_number: string; total_amount: number; order_status: string; payment_status: string } | null;
}

const TABS = [
  { value: "ALL", label: "All" },
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "WAITING_ON_CUSTOMER", label: "Waiting on customer" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

const STATUS_OPTIONS = ["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED"];
const PRIORITY_OPTIONS = ["LOW", "MEDIUM", "HIGH", "URGENT"];

function isOverdue(ticket: Ticket) {
  if (["RESOLVED", "CLOSED"].includes(ticket.status)) return false;
  return Date.now() - new Date(ticket.last_activity).getTime() > 24 * 60 * 60 * 1000;
}

function useTickets() {
  return useQuery<Ticket[]>({
    queryKey: ["admin-support-tickets"],
    queryFn: async () => {
      const res = await fetch("/api/admin/support");
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load tickets");
      return json.data as Ticket[];
    },
    refetchInterval: 15000,
  });
}

function useTicket(id: string) {
  return useQuery<Ticket>({
    queryKey: ["admin-support-ticket", id],
    queryFn: async () => {
      const res = await fetch(`/api/admin/support?id=${encodeURIComponent(id)}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load ticket");
      return json.data as Ticket;
    },
    enabled: Boolean(id),
    refetchInterval: 10000,
  });
}

/* -------------------------------------------------------------------------- */
/* List                                                                       */
/* -------------------------------------------------------------------------- */

function SupportListInner() {
  const router = useRouter();
  const { get, set } = useUrlState();
  const tab = get("tab", "ALL");
  const priority = get("priority", "ALL");
  const category = get("category", "ALL");
  const search = get("q").toLowerCase();
  const page = Math.max(1, Number(get("page", "1")));
  const pageSize = Math.max(10, Number(get("size", "20")));
  const { data: tickets = [], isLoading, isFetching, isError, error, refetch } = useTickets();

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: tickets.length };
    for (const ticket of tickets) map[ticket.status] = (map[ticket.status] || 0) + 1;
    return map;
  }, [tickets]);

  const categories = useMemo(
    () => [...new Set(tickets.map((ticket) => ticket.category).filter(Boolean))].sort(),
    [tickets]
  );

  const stats = useMemo(() => {
    const open = tickets.filter((ticket) => ticket.status === "OPEN").length;
    const progress = tickets.filter((ticket) => ticket.status === "IN_PROGRESS").length;
    const waiting = tickets.filter((ticket) => ticket.status === "WAITING_ON_CUSTOMER").length;
    const overdue = tickets.filter(isOverdue).length;
    return { open, progress, waiting, overdue };
  }, [tickets]);

  const filtered = useMemo(
    () =>
      tickets.filter((ticket) => {
        if (tab !== "ALL" && ticket.status !== tab) return false;
        if (priority !== "ALL" && ticket.priority !== priority) return false;
        if (category !== "ALL" && ticket.category !== category) return false;
        if (
          search &&
          !`${ticket.ticket_number} ${ticket.subject} ${ticket.customer_name} ${ticket.customer_phone}`
            .toLowerCase()
            .includes(search)
        )
          return false;
        return true;
      }),
    [tickets, tab, priority, category, search]
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const columns: TableColumn<Ticket>[] = [
    {
      key: "ticket",
      label: "Ticket",
      sortable: true,
      render: (ticket) => (
        <span className="block">
          <span className="block font-semibold text-[var(--gn-text)]">{ticket.subject}</span>
          <span className="flex items-center gap-1 text-[9.5px] text-[var(--gn-text-muted)]">
            <span>{ticket.ticket_number}</span>
            <CopyButton value={ticket.ticket_number} label="ticket number" />
            <span>· {ticket.category || "General"}</span>
          </span>
        </span>
      ),
    },
    {
      key: "customer",
      label: "Customer",
      render: (ticket) => (
        <span className="block">
          <span className="block max-w-[140px] truncate font-medium">{ticket.customer_name}</span>
          <span className="block text-[9.5px] text-[var(--gn-text-muted)]">{ticket.customer_phone}</span>
        </span>
      ),
    },
    { key: "priority", label: "Priority", render: (ticket) => <StatusBadge status={ticket.priority} /> },
    { key: "status", label: "Status", render: (ticket) => <StatusBadge status={ticket.status} /> },
    {
      key: "last_activity",
      label: "Last activity",
      sortable: true,
      render: (ticket) => (
        <span className={`whitespace-nowrap text-[10.5px] ${isOverdue(ticket) ? "font-semibold text-amber-700 dark:text-amber-300" : "text-[var(--gn-text-muted)]"}`}>
          {isOverdue(ticket) ? "Overdue · " : ""}
          {formatDateTime(ticket.last_activity)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Support tickets"
        description="Every conversation from the storefront help centre, in one queue."
        actions={
          <>
            <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Refresh
            </Button>
            <LinkButton href="/admin/support/new">
              <Plus className="h-3.5 w-3.5" /> New ticket
            </LinkButton>
          </>
        }
      />

      <StatGrid>
        <StatCard label="Open" value={stats.open} hint="Awaiting first response" icon={LifeBuoy} tone="mint" />
        <StatCard label="In progress" value={stats.progress} hint="Being worked on" icon={Clock} tone="amber" />
        <StatCard label="Waiting on customer" value={stats.waiting} hint="Customer reply needed" icon={MessageSquare} tone="green" />
        <StatCard label="Overdue" value={stats.overdue} hint="No activity for 24h" icon={FileText} tone="pink" />
      </StatGrid>

      <Tabs tabs={TABS.map((item) => ({ ...item, count: counts[item.value] ?? 0 }))} />

      <FilterBar
        searchPlaceholder="Search ticket, customer..."
        activeCount={[search, tab !== "ALL" ? tab : "", priority !== "ALL" ? priority : "", category !== "ALL" ? category : ""].filter(Boolean).length}
        onClear={() => set({ q: null, tab: null, priority: null, category: null, page: null }, [])}
      >
        <FilterSelect param="priority" label="Priority" options={[{ value: "ALL", label: "All priorities" }, ...PRIORITY_OPTIONS.map((value) => ({ value, label: value[0] + value.slice(1).toLowerCase() }))]} />
        <FilterSelect param="category" label="Category" options={[{ value: "ALL", label: "All categories" }, ...categories.map((value) => ({ value, label: value }))]} />
      </FilterBar>

      <DataTable
        rows={paged}
        columns={columns}
        getId={(ticket) => ticket.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => refetch()}
        onRowClick={(ticket) => router.push(`/admin/support/${ticket.id}`)}
        emptyTitle={search ? "No tickets match your search" : "No tickets in this view"}
        emptyDescription="New support conversations appear here automatically."
        emptyIcon={LifeBuoy}
        emptyAction={<LinkButton href="/admin/support/new" size="sm"><Plus className="h-3 w-3" /> New ticket</LinkButton>}
        rowActions={(ticket) => (
          <Dropdown
            trigger={<span className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)]"><ArrowRight className="h-3.5 w-3.5 -rotate-45" /></span>}
            label={`Actions for ${ticket.ticket_number}`}
          >
            {(close) => (
              <>
                <MenuItem href={`/admin/support/${ticket.id}`} icon={FileText} onClick={close}>View ticket</MenuItem>
                <MenuItem href={`/admin/support/canned-replies`} icon={MessageSquare} onClick={close}>Canned replies</MenuItem>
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

export function SupportListPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SupportListInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Detail                                                                     */
/* -------------------------------------------------------------------------- */

function SupportDetailInner() {
  const params = useParams<{ id: string }>();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const { data: ticket, isLoading, isError, error, refetch } = useTicket(id);
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [reply, setReply] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [statusOverride, setStatusOverride] = useState<string | null>(null);
  const [priorityOverride, setPriorityOverride] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement | null>(null);

  const status = statusOverride ?? ticket?.status ?? "";
  const priority = priorityOverride ?? ticket?.priority ?? "";

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [ticket?.messages.length]);

  const { data: canned = [] } = useQuery<Record<string, unknown>[]>({
    queryKey: ["admin-resource", "canned-replies", "picker"],
    queryFn: async () => {
      const res = await fetch("/api/admin/resources/canned-replies");
      const json = await res.json();
      return json.success ? json.data : [];
    },
  });

  const send = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "note"
            ? { action: "note", ticketId: id, content: reply }
            : { action: "update", ticketId: id, status, priority, reply, ...(attachmentUrl ? { attachmentUrl } : {}) }
        ),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not send");
      return json.data;
    },
    onSuccess: () => {
      setReply("");
      setAttachmentUrl("");
      qc.invalidateQueries({ queryKey: ["admin-support-ticket", id] });
      qc.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
      toast(mode === "note" ? "Internal note added" : "Reply sent");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={3} />;
  if (isError || !ticket) {
    return <ErrorState title="Couldn't load this ticket" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;
  }

  const thread = [...ticket.messages].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
  const visible = thread.filter((message) =>
    mode === "note" ? message.sender_type === "INTERNAL" : message.sender_type !== "INTERNAL"
  );

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/support"
        backLabel="Back to tickets"
        breadcrumbs={[{ label: "Support Tickets", href: "/admin/support" }, { label: ticket.ticket_number }]}
        title={ticket.subject}
        description={
          <span className="inline-flex flex-wrap items-center gap-1">
            <span>{ticket.ticket_number}</span>
            <CopyButton value={ticket.ticket_number} label="ticket number" />
            <span>· {ticket.category || "General"} · opened {formatDate(ticket.created_at)}</span>
          </span>
        }
        status={
          <span className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={ticket.status} />
            <StatusBadge status={ticket.priority} />
            {isOverdue(ticket) ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[9.5px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">Overdue</span> : null}
          </span>
        }
        actions={
          <Button variant="secondary" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <SectionCard
            title="Conversation"
            description={`${ticket.messages.length} message${ticket.messages.length === 1 ? "" : "s"}`}
            actions={
              <span className="inline-flex items-center gap-0.5 rounded-full border border-[var(--gn-border)] p-0.5">
                {(["reply", "note"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMode(value)}
                    aria-pressed={mode === value}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium transition ${mode === value ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)]" : "text-[var(--gn-text-muted)] hover:text-[var(--gn-text)]"}`}
                  >
                    {value === "reply" ? "Reply" : "Internal notes"}
                  </button>
                ))}
              </span>
            }
          >
            <div ref={threadRef} className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {visible.length === 0 ? (
                <p className="py-6 text-center text-[11px] text-[var(--gn-text-muted)]">
                  {mode === "note" ? "No internal notes yet." : "No messages yet."}
                </p>
              ) : (
                visible.map((message) => {
                  const mine = message.sender_type === "ADMIN";
                  const internal = message.sender_type === "INTERNAL";
                  return (
                    <div key={message.id} className={`flex ${mine || internal ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-[14px] px-3.5 py-2.5 text-[11.5px] leading-5 ${
                          internal
                            ? "border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100"
                            : mine
                              ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)]"
                              : "bg-[var(--gn-app)] text-[var(--gn-text)]"
                        }`}
                      >
                        <p className={`mb-1 text-[9.5px] font-semibold ${mine ? "text-white/70" : internal ? "text-amber-700 dark:text-amber-300" : "text-[var(--gn-text-muted)]"}`}>
                          {message.sender_name} · {internal ? "internal note · " : ""}{formatDateTime(message.created_at)}
                        </p>
                        <p className="whitespace-pre-wrap">{message.content}</p>
                        {ticket.attachments.filter((attachment) => attachment.message_id === message.id).map((attachment) => (
                          <a key={attachment.id} href={attachment.file_url} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 underline underline-offset-2">
                            <Paperclip className="h-3 w-3" /> {attachment.file_name}
                          </a>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              {mode === "reply" && canned.length > 0 ? (
                <Dropdown
                  align="left"
                  label="Insert canned reply"
                  trigger={
                    <span className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--gn-border)] px-3 text-[10.5px] font-medium text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/50">
                      <MessageSquare className="h-3 w-3" /> Canned reply
                    </span>
                  }
                >
                  {(close) => (
                    <div className="max-h-[240px] overflow-y-auto">
                      {canned.map((item) => (
                        <MenuItem
                          key={String(item.id)}
                          onClick={() => {
                            setReply(String(item.content));
                            close();
                          }}
                        >
                          {String(item.title)}
                        </MenuItem>
                      ))}
                    </div>
                  )}
                </Dropdown>
              ) : null}
              <TextArea
                rows={4}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder={mode === "note" ? "Add a note only the team can see..." : "Write a reply to the customer..."}
              />
              {mode === "reply" ? (
                <TextInput
                  value={attachmentUrl}
                  onChange={(event) => setAttachmentUrl(event.target.value)}
                  placeholder="Attachment URL (optional)"
                  aria-label="Attachment URL"
                />
              ) : null}
              <div className="flex justify-end">
                <Button size="sm" onClick={() => send.mutate()} disabled={reply.trim().length < 1} loading={send.isPending}>
                  <Send className="h-3.5 w-3.5" /> {mode === "note" ? "Add note" : "Send reply"}
                </Button>
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Ticket controls">
            <div className="space-y-3">
              <Field label="Status">
                <Select value={status} onChange={(event) => setStatusOverride(event.target.value)}>
                  {STATUS_OPTIONS.map((option) => <option key={option} value={option}>{option.replace(/_/g, " ").toLowerCase()}</option>)}
                </Select>
              </Field>
              <Field label="Priority">
                <Select value={priority} onChange={(event) => setPriorityOverride(event.target.value)}>
                  {PRIORITY_OPTIONS.map((option) => <option key={option} value={option}>{option.toLowerCase()}</option>)}
                </Select>
              </Field>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  fetch("/api/admin/support", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "update", ticketId: id, status, priority }),
                  })
                    .then((res) => res.json())
                    .then((json) => {
                      if (!json.success) throw new Error(json.error?.message || "Could not update");
                      qc.invalidateQueries({ queryKey: ["admin-support-ticket", id] });
                      toast("Ticket updated");
                    })
                    .catch((err: Error) => toast(err.message, "error"));
                }}
              >
                Save status &amp; priority
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Customer">
            <dl>
              <DetailRow label="Name" value={ticket.customer_name} />
              <DetailRow label="Phone" value={<a href={`tel:${ticket.customer_phone}`} className="hover:underline">{ticket.customer_phone}</a>} />
              <DetailRow label="Email" value={ticket.customer_email || "—"} />
            </dl>
            <div className="mt-2 flex gap-1.5">
              <LinkButton href={`tel:${ticket.customer_phone}`} variant="secondary" size="sm" className="flex-1"><Phone className="h-3 w-3" /> Call</LinkButton>
              {ticket.customer_email ? <LinkButton href={`mailto:${ticket.customer_email}`} variant="secondary" size="sm" className="flex-1"><Mail className="h-3 w-3" /> Email</LinkButton> : null}
            </div>
          </SectionCard>

          {ticket.order ? (
            <SectionCard title="Linked order">
              <Link href={`/admin/orders/${ticket.order.id}`} className="flex items-center gap-2.5 rounded-[10px] bg-[var(--gn-app)] p-2.5 transition hover:bg-[var(--gn-mint)]/60">
                <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[var(--gn-mint)] text-[var(--gn-primary)]"><ShoppingCart className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] font-semibold text-[var(--gn-text)]">{ticket.order.order_number}</span>
                  <span className="block text-[10px] text-[var(--gn-text-muted)]">{formatINR(ticket.order.total_amount)} · {ticket.order.order_status}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-[var(--gn-text-muted)]" />
              </Link>
            </SectionCard>
          ) : null}

          <SectionCard title="Activity">
            <ol className="space-y-2 text-[10.5px] text-[var(--gn-text-muted)]">
              {thread.slice(-6).reverse().map((message) => (
                <li key={message.id} className="flex gap-2">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--gn-mint-strong)]" />
                  <span><span className="font-medium text-[var(--gn-text)]">{message.sender_name}</span> · {message.sender_type.toLowerCase()} · {formatDateTime(message.created_at)}</span>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function SupportDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <SupportDetailInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* New ticket                                                                 */
/* -------------------------------------------------------------------------- */

function SupportNewInner() {
  const router = useRouter();
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    subject: "",
    category: "General",
    priority: "MEDIUM",
    message: "",
    orderId: "",
  });

  const create = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          customerEmail: form.customerEmail || null,
          subject: form.subject,
          category: form.category,
          priority: form.priority,
          message: form.message,
          orderId: form.orderId || null,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not create ticket");
      return json.data as { id: string; ticket_number: string };
    },
    onSuccess: (data) => {
      toast(`Ticket ${data.ticket_number} created`);
      router.push(`/admin/support/${data.id}`);
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  const valid = form.customerName.trim().length >= 2 && form.customerPhone.trim().length >= 6 && form.subject.trim().length >= 3 && form.message.trim().length >= 3;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/support"
        backLabel="Back to tickets"
        breadcrumbs={[{ label: "Support Tickets", href: "/admin/support" }, { label: "New ticket" }]}
        title="New support ticket"
        description="Create a ticket on behalf of a customer."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <FormCard title="Customer">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Name" required><TextInput value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} /></Field>
              <Field label="Phone" required><TextInput value={form.customerPhone} onChange={(event) => setForm({ ...form, customerPhone: event.target.value })} /></Field>
              <Field label="Email" className="sm:col-span-2"><TextInput type="email" value={form.customerEmail} onChange={(event) => setForm({ ...form, customerEmail: event.target.value })} /></Field>
            </div>
          </FormCard>
          <FormCard title="Ticket">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Subject" required className="sm:col-span-2"><TextInput value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} /></Field>
              <Field label="Category">
                <Select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {["General", "Orders", "Payments", "Shipping", "Products", "Returns"].map((option) => <option key={option} value={option}>{option}</option>)}
                </Select>
              </Field>
              <Field label="Priority">
                <Select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
                  {PRIORITY_OPTIONS.map((option) => <option key={option} value={option}>{option.toLowerCase()}</option>)}
                </Select>
              </Field>
              <Field label="Linked order ID (optional)" className="sm:col-span-2"><TextInput value={form.orderId} onChange={(event) => setForm({ ...form, orderId: event.target.value })} placeholder="UUID of the order" /></Field>
              <Field label="First message" required className="sm:col-span-2"><TextArea rows={5} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} /></Field>
            </div>
          </FormCard>
        </div>
        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Summary">
            <dl>
              <DetailRow label="Customer" value={form.customerName || "—"} />
              <DetailRow label="Priority" value={<StatusBadge status={form.priority} />} />
              <DetailRow label="Category" value={form.category} />
            </dl>
            <div className="mt-3 space-y-2 border-t border-[var(--gn-border)] pt-3">
              <Button className="w-full" onClick={() => create.mutate()} disabled={!valid} loading={create.isPending}>
                <Send className="h-3.5 w-3.5" /> Create ticket
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => router.push("/admin/support")}>Cancel</Button>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function SupportNewPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <SupportNewInner />
    </Suspense>
  );
}
