"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/shared/status-badge";
import { Send, CheckCircle2 } from "lucide-react";

interface Ticket {
  id: string;
  ticket_number: string;
  customer_name: string;
  customer_phone: string;
  category: string;
  priority: string;
  status: string;
  subject: string;
  created_at: string;
  messages: Array<{
    id: string;
    sender_type: string;
    sender_name: string;
    content: string;
    created_at: string;
  }>;
}

export default function AdminSupportPage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [reply, setReply] = useState("");
  const [status, setStatus] = useState("RESOLVED");

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["admin-support-tickets"],
    queryFn: async () => {
      const res = await fetch("/api/admin/support");
      const json = await res.json();
      return json.success ? (json.data as Ticket[]) : [];
    },
    refetchInterval: 10000,
  });

  const updateTicket = useMutation({
    mutationFn: async (payload: { ticketId: string; status: string; reply?: string }) => {
      const res = await fetch("/api/admin/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      return res.json();
    },
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--gn-primary)]">Support Tickets</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Ticket List */}
        <div className="space-y-3 lg:col-span-1">
          {isLoading ? (
            <p className="text-sm text-[var(--gn-text-muted)]">Loading tickets...</p>
          ) : tickets.length === 0 ? (
            <div className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 text-center text-sm text-[var(--gn-text-muted)]">
              No support tickets yet.
            </div>
          ) : (
            tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelected(t);
                  setStatus(t.status);
                }}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  selected?.id === t.id
                    ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)]"
                    : "border-[var(--gn-border)] bg-[var(--gn-surface)] hover:bg-[var(--gn-surface-sage)]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--gn-primary)]">{t.ticket_number}</span>
                  <StatusBadge status={t.status} />
                </div>
                <p className="mt-1.5 font-semibold text-sm line-clamp-1">{t.subject}</p>
                <p className="mt-1 text-xs text-[var(--gn-text-muted)]">
                  {t.customer_name} • {t.customer_phone}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Ticket Detail & Reply */}
        <div className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 lg:col-span-2">
          {!selected ? (
            <p className="py-12 text-center text-sm text-[var(--gn-text-muted)]">
              Select a ticket from the left to view messages, reply, and close it.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gn-border)] pb-4">
                <div>
                  <p className="text-xs text-[var(--gn-text-muted)]">
                    {selected.ticket_number} • {selected.category}
                  </p>
                  <h2 className="text-lg font-bold text-[var(--gn-primary)]">{selected.subject}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={selected.status} />
                  <StatusBadge status={selected.priority} />
                </div>
              </div>

              <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                {(selected.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl p-3.5 text-sm ${
                      m.sender_type === "ADMIN"
                        ? "bg-[var(--gn-surface-sage)]"
                        : "border border-[var(--gn-border)] bg-[var(--gn-bg)]"
                    }`}
                  >
                    <div className="flex justify-between text-xs text-[var(--gn-text-muted)]">
                      <span className="font-semibold text-[var(--gn-primary)]">{m.sender_name}</span>
                      <span>{new Date(m.created_at).toLocaleString("en-IN")}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-[var(--gn-border)] pt-4">
                <textarea
                  rows={3}
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write your reply to the customer..."
                  className="w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] p-3 text-sm"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_ON_CUSTOMER">Waiting on Customer</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateTicket.mutate({
                          ticketId: selected.id,
                          status: "CLOSED",
                          reply,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gn-border)] px-4 py-2 text-xs font-semibold text-[var(--gn-primary)]"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Close Ticket
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateTicket.mutate({
                          ticketId: selected.id,
                          status,
                          reply,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--gn-primary)] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Send className="h-4 w-4" /> Send &amp; Update
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
