"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  CheckCircle2,
  Headset,
  Inbox,
  LifeBuoy,
  MessageCircleQuestion,
  MessageSquareText,
  Phone,
  Sprout,
  Ticket,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Container } from "@/components/ui/container";
import {
  InfoTip,
  LiveDot,
  LookupCard,
  LookupField,
  MetaRow,
  PaperCard,
  StatusRail,
  TrackAlert,
  TrackingHero,
  formatTrackDate,
  type RailStep,
} from "@/components/store/tracking-ui";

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

const TICKET_STEPS = [
  {
    key: "OPEN",
    label: "Request received",
    description: "Your ticket is in our support queue.",
    icon: Inbox,
  },
  {
    key: "IN_PROGRESS",
    label: "Under review",
    description: "Our support team is looking into it.",
    icon: Headset,
  },
  {
    key: "WAITING_ON_CUSTOMER",
    label: "Waiting on you",
    description: "We need a little more information.",
    icon: MessageCircleQuestion,
  },
  {
    key: "RESOLVED",
    label: "Resolved",
    description: "We have addressed your request.",
    icon: CheckCircle2,
  },
  {
    key: "CLOSED",
    label: "Closed",
    description: "This ticket is complete.",
    icon: Archive,
  },
] as const;

const STATUS_INDEX: Record<string, number> = {
  OPEN: 0,
  REOPENED: 1,
  IN_PROGRESS: 1,
  WAITING_ON_CUSTOMER: 2,
  RESOLVED: 3,
  CLOSED: 4,
};

const STATUS_HINTS: Record<string, string> = {
  OPEN: "We have received your request. Our team usually responds within 1–2 business days.",
  IN_PROGRESS: "Our team is reviewing your request and will reply in this conversation.",
  WAITING_ON_CUSTOMER:
    "We have asked for more information. Please reply to the email from our support team so we can continue.",
  RESOLVED:
    "This request has been marked resolved. If the issue persists, reply to the email and we will reopen it.",
  CLOSED: "This ticket is closed. Start a new ticket if you need further help.",
  REOPENED: "Your ticket was reopened and is back with our support team.",
};

const SEARCH_TIPS = [
  {
    icon: Ticket,
    title: "Find your ticket number",
    text: "It starts with GN-T- and appears in your first confirmation email.",
  },
  {
    icon: Phone,
    title: "Use the same phone number",
    text: "Enter the number you shared when you opened the request.",
  },
  {
    icon: LifeBuoy,
    title: "Still stuck?",
    text: "Visit the help centre to open a new ticket or contact the team.",
  },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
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

  const messages = ticket
    ? [...ticket.messages].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )
    : [];

  const currentIndex = ticket ? (STATUS_INDEX[ticket.status] ?? 0) : 0;
  const progressPercent = Math.round((currentIndex / (TICKET_STEPS.length - 1)) * 100);
  const openedAt = messages[0]?.createdAt ?? null;
  const lastReplyAt = messages.length ? messages[messages.length - 1].createdAt : null;

  const railSteps: RailStep[] = TICKET_STEPS.map((step) => ({
    key: step.key,
    label: step.label,
    icon: step.icon,
  }));

  return (
    <div className="min-h-screen bg-[#f7f4ec] pb-16">
      <TrackingHero
        kicker="Support updates"
        title="Track your ticket"
        description="Follow the progress of your support request and read every reply from the GreenNest team in one place."
        icon={LifeBuoy}
        badges={["No login needed", "Live conversation", "Matched by phone number"]}
      />

      <Container>
        <LookupCard
          onSubmit={handleTrack}
          loading={loading}
          buttonLabel="View ticket"
          loadingLabel="Checking..."
          buttonIcon={LifeBuoy}
          hint="Your ticket is matched securely using the phone number on your request."
        >
          <LookupField
            label="Ticket number"
            icon={MessageSquareText}
            required
            value={ticketNumber}
            onChange={(e) => setTicketNumber(e.target.value.toUpperCase())}
            placeholder="GN-T-1042"
            autoComplete="off"
          />
          <LookupField
            label="Phone number"
            icon={Phone}
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            autoComplete="tel"
          />
        </LookupCard>

        {!ticket && !error && (
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {SEARCH_TIPS.map((tip) => (
              <InfoTip key={tip.title} icon={tip.icon} title={tip.title} text={tip.text} />
            ))}
          </div>
        )}

        {error && (
          <div className="mt-5">
            <TrackAlert
              title="We couldn't find that ticket"
              description={`${error} Double-check the ticket number and use the same phone number you submitted.`}
            />
          </div>
        )}

        {ticket && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-[11px] text-[var(--gn-text-muted)]">
                Showing updates for{" "}
                <span className="font-semibold text-[#0c2e1f]">{ticket.ticketNumber}</span>
                {lastReplyAt ? ` · last activity ${formatTrackDate(lastReplyAt, true)}` : ""}
              </p>
              <LiveDot />
            </div>

            <StatusRail steps={railSteps} currentIndex={currentIndex} />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              <PaperCard
                title="Conversation"
                eyebrow={`${messages.length} message${messages.length === 1 ? "" : "s"}`}
                actions={<StatusBadge status={ticket.status} />}
              >
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-[11.5px] text-[var(--gn-text-muted)]">
                    No messages yet. Our team will reply here soon.
                  </p>
                ) : (
                  <ol>
                    {messages.map((message, index) => {
                      const isSupport = message.senderType === "ADMIN";
                      const isInternal = message.senderType === "INTERNAL";
                      if (isInternal) {
                        return (
                          <li
                            key={message.id}
                            className="mb-3 rounded-[9px] border border-amber-200 bg-amber-50 px-3 py-2 text-[10.5px] leading-4 text-amber-900"
                          >
                            <span className="font-semibold">Internal note</span> ·{" "}
                            {formatTrackDate(message.createdAt, true)}
                            <p className="mt-0.5 whitespace-pre-wrap">{message.content}</p>
                          </li>
                        );
                      }
                      return (
                        <li
                          key={message.id}
                          className="relative grid grid-cols-[30px_minmax(0,1fr)] gap-3 pb-5 last:pb-0"
                        >
                          <span className="relative flex flex-col items-center">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-bold ${
                                isSupport
                                  ? "bg-[#0c2e1f] text-[#bff0d0]"
                                  : "bg-[#eef4ee] text-[#0c2e1f]"
                              }`}
                            >
                              {isSupport ? <Sprout className="h-3.5 w-3.5" /> : initials(message.senderName)}
                            </span>
                            {index < messages.length - 1 && (
                              <span className="mt-1 w-px flex-1 bg-[#e4e1d6]" aria-hidden />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px]">
                              <span className="font-semibold text-[#0c2e1f]">
                                {message.senderName}
                              </span>
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[8.5px] font-medium ${
                                  isSupport
                                    ? "bg-[#eef4ee] text-[#0c2e1f]"
                                    : "bg-[#faf8f2] text-[var(--gn-text-muted)]"
                                }`}
                              >
                                {isSupport ? "GreenNest team" : "You"}
                              </span>
                              <span className="tabular-nums text-[var(--gn-text-muted)]">
                                {formatTrackDate(message.createdAt, true)}
                              </span>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap rounded-[9px] bg-[#faf8f2] px-3 py-2.5 text-[11.5px] leading-5 text-[var(--gn-text)]">
                              {message.content}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </PaperCard>

              <div className="space-y-5">
                <PaperCard
                  title={ticket.ticketNumber}
                  eyebrow="Ticket summary"
                  actions={<StatusBadge status={ticket.priority} />}
                >
                  <p className="text-[13px] font-semibold leading-5 text-[#0c2e1f]">
                    {ticket.subject}
                  </p>
                  <dl className="mt-2">
                    <MetaRow label="Category" value={ticket.category || "General"} mono={false} />
                    <MetaRow label="Opened" value={openedAt ? formatTrackDate(openedAt) : "—"} />
                    <MetaRow
                      label="Last activity"
                      value={lastReplyAt ? formatTrackDate(lastReplyAt, true) : "—"}
                    />
                    <MetaRow label="Progress" value={`${progressPercent}%`} />
                  </dl>

                  <div className="my-3 border-t border-dashed border-[#e4e1d6]" />

                  <div className="rounded-[9px] bg-[#eef4ee] px-3 py-2.5 text-[10.5px] leading-5 text-[#0c2e1f]">
                    {STATUS_HINTS[ticket.status] ?? "Our team is working on your request."}
                  </div>
                </PaperCard>

                <PaperCard title="Need more help?" eyebrow="Help centre">
                  <p className="text-[10.5px] leading-5 text-[var(--gn-text-muted)]">
                    Browse care guides, shipping answers and common questions, or open a new
                    request if this ticket doesn&apos;t cover it.
                  </p>
                  <Link
                    href="/support"
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#0c2e1f] px-4 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-[#17452f]"
                  >
                    Visit the help centre <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </PaperCard>

                <div className="flex items-center gap-2 px-1 text-[10px] text-[var(--gn-text-muted)]">
                  <LifeBuoy className="h-3.5 w-3.5" />
                  Replies are also sent to the email on your request.
                </div>
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}

export default function TrackTicketPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
      <TrackTicketContent />
    </Suspense>
  );
}
