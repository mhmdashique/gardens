"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { LifeBuoy, CheckCircle2 } from "lucide-react";
import { Container } from "@/components/ui/container";

const CATEGORIES = [
  "Order issue",
  "Payment issue",
  "Delivery delay",
  "Damaged or dead plant",
  "Refund or return",
  "Plant care advice",
  "Website problem",
  "Other",
];

function SupportContent() {
  const sp = useSearchParams();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [orderNumber, setOrderNumber] = useState(sp.get("order") || "");
  const [category, setCategory] = useState("Order issue");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [createdTicket, setCreatedTicket] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          orderNumber,
          category,
          subject,
          description,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setCreatedTicket(json.data.ticketNumber);
      } else {
        setError(json.error?.message || "Failed to create ticket");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-20 lg:py-28">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--gn-primary)]">Help Center & Support</h1>
          <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
            Raise a support ticket without logging in, or track an existing ticket.
          </p>
        </div>
        <Link
          href="/support/ticket"
          className="rounded-xl border border-[var(--gn-border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--gn-primary)]"
        >
          Track Existing Ticket →
        </Link>
      </div>

      <div className="mt-10 rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 sm:p-8">
        {createdTicket ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-4 text-2xl font-bold text-[var(--gn-primary)]">
              Ticket Created: {createdTicket}
            </h2>
            <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
              Save your ticket number and use your phone number to track live replies anytime.
            </p>
            <Link
              href={`/support/ticket?ticket=${createdTicket}`}
              className="mt-6 inline-block rounded-xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
            >
              View Ticket Status
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 font-semibold text-[var(--gn-primary)]">
              <LifeBuoy className="h-5 w-5 text-[var(--gn-accent)]" />
              <span>Raise a Support Ticket</span>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name *"
                className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-2.5 text-sm"
              />
              <input
                required
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit Phone Number *"
                className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-2.5 text-sm"
              />
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Email (Optional)"
                className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-2.5 text-sm"
              />
              <input
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="Order ID (Optional)"
                className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-2.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject *"
                className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-2.5 text-sm"
              />
            </div>

            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your issue in detail *"
              className="w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-2.5 text-sm"
            />

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
            >
              {loading ? "Submitting..." : "Submit Ticket"}
            </button>
          </form>
        )}
      </div>
    </Container>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
      <SupportContent />
    </Suspense>
  );
}
