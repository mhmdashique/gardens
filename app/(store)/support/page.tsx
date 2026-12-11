"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileQuestion,
  Headphones,
} from "lucide-react";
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

const SUPPORT_FAQS = [
  {
    question: "How do I place an order?",
    answer:
      "Browse the shop, add your chosen plants or gardening essentials to the cart, and complete checkout with your delivery details. You can check out as a guest.",
  },
  {
    question: "What is your return policy?",
    answer:
      "Returns and refunds depend on the product and its condition. Please review our Return & Refund Policy for eligibility and the steps to request help.",
  },
  {
    question: "How long does delivery take?",
    answer:
      "Delivery timing depends on your location and the items in your order. Available delivery details are shown during checkout, and you can follow an order from the Track Order page.",
  },
  {
    question: "Do you offer plant care advice?",
    answer:
      "Yes. Visit our Plant Care Tips page for practical guidance on watering, sunlight, and keeping your plants healthy.",
  },
  {
    question: "Can I track my order?",
    answer:
      "Yes. Open Track Order and enter your order ID along with the phone number used at checkout to see the latest status.",
  },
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
    <Container className="py-10 lg:py-16">
      <section className="relative isolate overflow-hidden rounded-[30px]">
        <Image
          src="/Background image.jpg"
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover object-[center_34%] blur-[1px]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c2e1f]/85 via-[#0c2e1f]/55 to-[#0c2e1f]/20" />
        <div className="relative z-10 flex min-h-[230px] items-center px-6 py-10 sm:min-h-[270px] sm:px-10 lg:px-14">
          <div className="max-w-2xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
              GreenNest help center
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Support Center</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 sm:text-base">
              We&apos;re here to help you grow with confidence.
            </p>
          </div>
        </div>
      </section>

      <section id="create-ticket" className="mt-16 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
              Still need help?
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              Raise a Support Ticket
            </h2>
            <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
              Tell us what you need and our team will get back to you.
            </p>
          </div>
          <Link
            href="/support/ticket"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] bg-white px-5 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-surface-sage)]"
          >
            Track Existing Ticket <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 shadow-sm sm:p-8">
          {createdTicket ? (
            <div className="py-8 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--gn-surface-sage)] text-emerald-700">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <h3 className="mt-4 text-2xl font-bold text-[var(--gn-primary)]">
                Ticket Created: {createdTicket}
              </h3>
              <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
                Save your ticket number and use your phone number to track live replies anytime.
              </p>
              <Link
                href={`/support/ticket?ticket=${createdTicket}`}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-95"
              >
                View Ticket Status <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-[var(--gn-primary)]">
                  Full Name *
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </label>
                <label className="block text-sm font-medium text-[var(--gn-primary)]">
                  Phone Number *
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit Phone Number"
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </label>
                <label className="block text-sm font-medium text-[var(--gn-primary)]">
                  Email (Optional)
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email Address"
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </label>
                <label className="block text-sm font-medium text-[var(--gn-primary)]">
                  Order ID (Optional)
                  <input
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                    placeholder="Order ID"
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-[var(--gn-primary)]">
                  Issue Category
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm font-medium text-[var(--gn-primary)]">
                  Subject *
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject"
                    className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </label>
              </div>

              <label className="block text-sm font-medium text-[var(--gn-primary)]">
                Describe your issue *
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your issue in detail"
                  className="mt-2 w-full resize-y rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-3 text-sm font-normal text-[var(--gn-text)] outline-none transition focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                />
              </label>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--gn-border)] disabled:text-[var(--gn-text-muted)]"
              >
                <FileQuestion className="h-4 w-4" />
                {loading ? "Submitting..." : "Submit Ticket"}
              </button>
            </form>
          )}
        </div>
      </section>

      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              Find quick answers to common questions.
            </h2>
          </div>
          <div className="mt-6 space-y-3">
            {SUPPORT_FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-5 shadow-sm transition open:shadow-md"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold text-[var(--gn-primary)] marker:hidden">
                  {faq.question}
                  <ChevronDown className="h-4 w-4 shrink-0 text-[var(--gn-accent)] transition-transform group-open:rotate-180" />
                </summary>
                <p className="max-w-3xl border-t border-[var(--gn-border)] pb-5 pt-4 text-sm leading-6 text-[var(--gn-text-muted)]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <aside className="h-fit rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] p-6 text-center sm:p-7">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[var(--gn-primary)] shadow-sm">
            <Headphones className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-[var(--gn-primary)]">Need More Help?</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--gn-text-muted)]">
            Our support team is here to help with orders, delivery, and plant care.
          </p>
          <Link
            href="/contact"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95"
          >
            Contact Us <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/support/ticket"
            className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-[var(--gn-border)] bg-white px-5 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-bg)]"
          >
            Track Existing Ticket
          </Link>
        </aside>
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
