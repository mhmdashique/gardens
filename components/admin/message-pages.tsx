"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  CheckCheck,
  Mail,
  MailOpen,
  MessageSquare,
  Reply,
  Trash2,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Button,
  Card,
  DangerZone,
  DetailRow,
  EmptyState,
  ErrorState,
  Field,
  FormCard,
  PageHeader,
  PageSkeleton,
  SectionCard,
  StatCard,
  StatGrid,
  Tabs,
  TextArea,
  formatDateTime,
  toast,
  useUrlState,
} from "@/components/admin/kit";

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

async function fetchMessages(): Promise<ContactMessage[]> {
  const res = await fetch("/api/admin/resources/messages");
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Failed to load messages");
  return json.data as ContactMessage[];
}

async function fetchMessage(id: string): Promise<ContactMessage> {
  const res = await fetch(`/api/admin/resources/messages?id=${encodeURIComponent(id)}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Message not found");
  return json.data as ContactMessage;
}

function useUpdateMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Record<string, unknown> }) => {
      const res = await fetch("/api/admin/resources/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, values }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not update message");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-resource", "messages"] });
      qc.invalidateQueries({ queryKey: ["admin-message"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
      toast("Message updated");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });
}

/* -------------------------------------------------------------------------- */
/* Inbox                                                                      */
/* -------------------------------------------------------------------------- */

function InboxInner() {
  const router = useRouter();
  const { get, set } = useUrlState();
  const tab = get("tab", "ALL");
  const selectedId = get("selected");
  const update = useUpdateMessage();

  const { data: messages = [], isLoading, isError, error, refetch } = useQuery<ContactMessage[]>({
    queryKey: ["admin-resource", "messages"],
    queryFn: fetchMessages,
    refetchInterval: 20000,
  });

  const counts = useMemo(() => {
    const map: Record<string, number> = { ALL: messages.length };
    for (const message of messages) map[message.status] = (map[message.status] || 0) + 1;
    map.UNREAD = messages.filter((message) => message.status === "UNREAD").length;
    map.RESOLVED = messages.filter((message) => ["REPLIED", "ARCHIVED"].includes(message.status)).length;
    return map;
  }, [messages]);

  const filtered = useMemo(() => {
    if (tab === "UNREAD") return messages.filter((message) => message.status === "UNREAD");
    if (tab === "RESOLVED") return messages.filter((message) => ["REPLIED", "ARCHIVED"].includes(message.status));
    return messages;
  }, [messages, tab]);

  const selected = filtered.find((message) => message.id === selectedId) ?? filtered[0];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Contact messages"
        description="Questions sent from the storefront contact form."
        actions={
          <Button variant="secondary" onClick={() => refetch()}>
            <MailOpen className="h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      <StatGrid>
        <StatCard label="All messages" value={messages.length} icon={Mail} tone="mint" />
        <StatCard label="Unread" value={counts.UNREAD ?? 0} icon={Mail} tone="amber" />
        <StatCard label="Replied" value={counts.REPLIED ?? 0} icon={Reply} tone="green" />
        <StatCard label="Archived" value={counts.ARCHIVED ?? 0} icon={CheckCheck} tone="pink" />
      </StatGrid>

      <Tabs
        tabs={[
          { value: "ALL", label: "All", count: messages.length },
          { value: "UNREAD", label: "Unread", count: counts.UNREAD ?? 0 },
          { value: "RESOLVED", label: "Resolved", count: counts.RESOLVED ?? 0 },
        ]}
      />

      {isError ? (
        <ErrorState title="Couldn't load messages" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
      ) : isLoading ? (
        <PageSkeleton rows={2} />
      ) : messages.length === 0 ? (
        <Card><EmptyState icon={MessageSquare} title="No messages yet" description="Messages sent through the storefront contact form appear here." /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
          <Card padded={false} className="max-h-[640px] overflow-y-auto">
            <ul className="divide-y divide-[var(--gn-border)]">
              {filtered.map((message) => {
                const active = message.id === selected?.id;
                return (
                  <li key={message.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== "undefined" && window.matchMedia("(min-width: 1280px)").matches) {
                          set({ selected: message.id });
                        } else {
                          router.push(`/admin/messages/${message.id}`);
                        }
                      }}
                      className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition ${active ? "bg-[var(--gn-mint)]/55" : "hover:bg-[var(--gn-mint)]/30"}`}
                    >
                      <span className="flex items-center gap-1.5">
                        {message.status === "UNREAD" ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--gn-primary)]" aria-label="Unread" /> : null}
                        <span className={`min-w-0 flex-1 truncate text-[12px] ${message.status === "UNREAD" ? "font-semibold text-[var(--gn-text)]" : "font-medium text-[var(--gn-text)]"}`}>
                          {message.subject}
                        </span>
                        <span className="shrink-0 text-[9px] text-[var(--gn-text-muted)]">{formatDateTime(message.created_at)}</span>
                      </span>
                      <span className="truncate text-[10.5px] text-[var(--gn-text-muted)]">{message.name} · {message.email}</span>
                      <span className="line-clamp-1 text-[10.5px] text-[var(--gn-text-muted)]/80">{message.message}</span>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 ? (
                <li className="p-6"><EmptyState compact icon={MailOpen} title="Nothing in this tab" /></li>
              ) : null}
            </ul>
          </Card>

          <div className="hidden xl:block">
            {selected ? (
              <SectionCard
                title={selected.subject}
                description={`${selected.name} · ${selected.email}`}
                actions={<StatusBadge status={selected.status} />}
              >
                <div className="space-y-3">
                  <div className="rounded-[12px] bg-[var(--gn-app)] p-4 text-[12px] leading-6 text-[var(--gn-text)] whitespace-pre-wrap">
                    {selected.message}
                  </div>
                  <dl>
                    <DetailRow label="Phone" value={selected.phone || "—"} />
                    <DetailRow label="Received" value={formatDateTime(selected.created_at)} />
                  </dl>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/admin/messages/${selected.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gn-btn)] px-3.5 py-2 text-[11.5px] font-semibold text-[var(--gn-btn-text)] transition hover:brightness-110"
                    >
                      Open message <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    {selected.status === "UNREAD" ? (
                      <Button variant="secondary" size="sm" onClick={() => update.mutate({ id: selected.id, values: { status: "READ" } })}>
                        Mark read
                      </Button>
                    ) : null}
                    {selected.status !== "ARCHIVED" ? (
                      <Button variant="secondary" size="sm" onClick={() => update.mutate({ id: selected.id, values: { status: "ARCHIVED" } })}>
                        Archive
                      </Button>
                    ) : null}
                  </div>
                </div>
              </SectionCard>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

export function MessagesInboxPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InboxInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Full message                                                               */
/* -------------------------------------------------------------------------- */

function MessageDetailInner() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const id = params?.id ?? "";
  const [reply, setReply] = useState("");
  const update = useUpdateMessage();

  const { data: message, isLoading, isError, error, refetch } = useQuery<ContactMessage>({
    queryKey: ["admin-message", id],
    queryFn: () => fetchMessage(id),
    enabled: Boolean(id),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/resources/messages?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not delete message");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-resource", "messages"] });
      toast("Message deleted");
      router.push("/admin/messages");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError || !message) return <ErrorState title="Couldn't load this message" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  const mailto = `mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}&body=${encodeURIComponent(reply)}`;

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/messages"
        backLabel="Back to inbox"
        breadcrumbs={[{ label: "Contact Messages", href: "/admin/messages" }, { label: message.subject }]}
        title={message.subject}
        description={`${message.name} · ${message.email}`}
        status={<StatusBadge status={message.status} />}
        actions={
          <>
            {message.status === "UNREAD" ? (
              <Button variant="secondary" onClick={() => update.mutate({ id, values: { status: "READ" } })}>
                <MailOpen className="h-3.5 w-3.5" /> Mark read
              </Button>
            ) : null}
            <Button variant="secondary" onClick={() => update.mutate({ id, values: { status: "ARCHIVED" } })}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark resolved
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <SectionCard title="Message">
            <div className="rounded-[12px] bg-[var(--gn-app)] p-4 text-[12.5px] leading-6 text-[var(--gn-text)] whitespace-pre-wrap">
              {message.message}
            </div>
            <dl className="mt-3">
              <DetailRow label="From" value={message.name} />
              <DetailRow label="Email" value={<a href={`mailto:${message.email}`} className="hover:underline">{message.email}</a>} />
              <DetailRow label="Phone" value={message.phone || "—"} />
              <DetailRow label="Received" value={formatDateTime(message.created_at)} />
            </dl>
          </SectionCard>

          <FormCard title="Reply by email" description="Compose a reply; sending opens your mail app and marks the message as replied.">
            <Field label="Reply">
              <TextArea rows={5} value={reply} onChange={(event) => setReply(event.target.value)} placeholder={`Hi ${message.name.split(" ")[0]},`} />
            </Field>
            <div className="flex justify-end">
              <a
                href={mailto}
                onClick={() => update.mutate({ id, values: { status: "REPLIED" } })}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold transition ${reply.trim() ? "bg-[var(--gn-btn)] text-[var(--gn-btn-text)] hover:brightness-110" : "pointer-events-none bg-[var(--gn-surface-sage)] text-[var(--gn-text-muted)]"}`}
              >
                <Reply className="h-3.5 w-3.5" /> Send reply
              </a>
            </div>
          </FormCard>

          <DangerZone title="Delete message" description="Removes the message from the inbox permanently.">
            <Button variant="dangerSolid" onClick={() => remove.mutate()} loading={remove.isPending}>
              <Trash2 className="h-3.5 w-3.5" /> Delete message
            </Button>
          </DangerZone>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Sender">
            <dl>
              <DetailRow label="Name" value={message.name} />
              <DetailRow label="Email" value={<span className="break-all">{message.email}</span>} />
              <DetailRow label="Phone" value={message.phone || "—"} />
            </dl>
            <div className="mt-2 flex gap-1.5">
              <a href={`mailto:${message.email}`} className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[var(--gn-border)] px-3 py-2 text-[11px] font-semibold transition hover:bg-[var(--gn-mint)]/50">
                <Mail className="h-3 w-3" /> Email
              </a>
              {message.phone ? (
                <a href={`tel:${message.phone}`} className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-[var(--gn-border)] px-3 py-2 text-[11px] font-semibold transition hover:bg-[var(--gn-mint)]/50">
                  <ArrowLeft className="h-3 w-3" /> Call
                </a>
              ) : null}
            </div>
          </SectionCard>
          <Card>
            <p className="text-[10.5px] leading-5 text-[var(--gn-text-muted)]">
              Replies are sent from your own mail app so the customer receives them from a real inbox. The message is marked as replied automatically.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function MessageDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <MessageDetailInner />
    </Suspense>
  );
}
