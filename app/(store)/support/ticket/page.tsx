"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LifeBuoy, MessageSquareText, PackageSearch, Phone, Search, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Container } from "@/components/ui/container";

interface TicketData {
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  messages: Array<{
    id: string;
    senderType: string;
    senderName: string;
    content: string;
    createdAt: string;
  }>;
}

function TrackTicketContent() {
  const sp = useSearchParams();
  const [ticketNumber, setTicketNumber] = useState(sp.get("ticket") || "");
  const [phone, setPhone] = useState("");
  const [ticket, setTicket] = useState<TicketData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/support/tickets/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketNumber, phone }),
      });
      const json = await res.json();
      if (json.success) setTicket(json.data);
      else {
        setTicket(null);
        setError(json.error?.message || "Ticket not found");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-16 lg:py-24">
      <header className="mx-auto max-w-3xl text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-primary)] shadow-sm">
          <LifeBuoy className="h-6 w-6" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gn-accent)]">Support center</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[var(--gn-primary)] sm:text-5xl">
          Track Support Ticket
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
          Enter your Ticket Number and phone number to view replies.
        </p>
      </header>

      <form
        onSubmit={handleTrack}
        className="mx-auto mt-9 max-w-4xl rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-4 shadow-xl shadow-emerald-950/5 sm:p-5"
      >
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="block space-y-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--gn-text-muted)]">
            <span>Ticket number</span>
            <span className="relative block">
              <MessageSquareText className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
              <input
                required
                value={ticketNumber}
                onChange={(e) => setTicketNumber(e.target.value.toUpperCase())}
                placeholder="Ticket # (e.g. GN-T-1042)"
                className="h-12 w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] pl-11 pr-4 text-sm font-normal normal-case tracking-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
              />
            </span>
          </label>
          <label className="block space-y-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--gn-text-muted)]">
            <span>Phone number</span>
            <span className="relative block">
              <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="h-12 w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] pl-11 pr-4 text-sm font-normal normal-case tracking-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
              />
            </span>
          </label>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] px-7 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search className="h-4 w-4" />
            {loading ? "Checking..." : "View Ticket"}
          </button>
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-xs text-[var(--gn-text-muted)] sm:justify-start">
          <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
          Your ticket is matched securely using the phone number on your request.
        </p>
      </form>

      {error && (
        <div role="alert" className="mx-auto mt-6 max-w-4xl rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {ticket && (
        <section className="mx-auto mt-8 max-w-5xl overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-xl shadow-emerald-950/5">
          <header className="flex flex-col gap-5 bg-[var(--gn-primary)] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white">
                <PackageSearch className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/65">
                  {ticket.ticketNumber} <span className="px-1.5">•</span> {ticket.category}
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">{ticket.subject}</h2>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <StatusBadge status={ticket.status} />
              <StatusBadge status={ticket.priority} />
            </div>
          </header>

          <div className="p-5 sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
                <MessageSquareText className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold text-[var(--gn-primary)]">Ticket conversation</h3>
                <p className="mt-0.5 text-xs text-[var(--gn-text-muted)]">Replies for your support request</p>
              </div>
            </div>
            <div className="space-y-4 rounded-[24px] bg-[var(--gn-bg)] p-4 sm:p-6">
              {ticket.messages.map((m) => {
                const isSupportReply = m.senderType === "ADMIN";
                return (
                  <div key={m.id} className={`flex ${isSupportReply ? "justify-start" : "justify-end"}`}>
                    <article
                      className={`max-w-[95%] rounded-[22px] border p-4 text-sm shadow-sm sm:max-w-[85%] ${
                        isSupportReply
                          ? "rounded-tl-md border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text)]"
                          : "rounded-tr-md border-[var(--gn-primary)] bg-[var(--gn-primary)] text-white"
                      }`}
                    >
                      <div className={`flex flex-wrap items-center justify-between gap-x-5 gap-y-1 text-xs ${
                        isSupportReply ? "text-[var(--gn-text-muted)]" : "text-white/70"
                      }`}>
                        <span className={`font-semibold ${
                          isSupportReply ? "text-[var(--gn-primary)]" : "text-white"
                        }`}>{m.senderName}</span>
                        <span>{new Date(m.createdAt).toLocaleString("en-IN")}</span>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap leading-6">{m.content}</p>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </Container>
  );
}

export default function TrackTicketPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
      <TrackTicketContent />
    </Suspense>
  );
}
