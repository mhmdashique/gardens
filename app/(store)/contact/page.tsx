"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, Send, CheckCircle2 } from "lucide-react";
import { Container } from "@/components/ui/container";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const json = await res.json();
      if (json.success) {
        setSent(true);
      } else {
        setError(json.error?.message || "Failed to send message");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-16 lg:py-24">
      <section className="relative isolate overflow-hidden rounded-[32px] bg-[var(--gn-primary)] px-6 py-10 text-white shadow-xl shadow-emerald-950/10 sm:px-10 lg:px-14 lg:py-14">
        <div aria-hidden="true" className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -bottom-36 right-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white/85">
            <Mail className="h-3.5 w-3.5" />
            Get in touch
          </span>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">Contact GreenNest</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
            Have a question about plant care, bulk grow bag orders, or nursery visits? Reach out below.
          </p>
        </div>
      </section>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[0.85fr_1.5fr] lg:gap-8">
        <aside className="space-y-4">
          <div className="rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-[var(--gn-primary)]">Nursery &amp; Dispatch Center</h2>
                <p className="mt-2 text-sm leading-6 text-[var(--gn-text-muted)]">
                  GreenNest Botanicals, Sarjapur Road, Bengaluru, Karnataka 560035
                </p>
              </div>
            </div>
          </div>
          <div className="rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
                <Phone className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-[var(--gn-primary)]">Phone &amp; WhatsApp</h2>
                <p className="mt-2 text-sm leading-6 text-[var(--gn-text-muted)]">+91 98765 43210</p>
                <p className="mt-1 text-xs font-medium text-[var(--gn-text-muted)]">Mon–Sat, 9 AM – 6 PM</p>
              </div>
            </div>
          </div>
          <div className="rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-semibold text-[var(--gn-primary)]">Email</h2>
                <p className="mt-2 text-sm text-[var(--gn-text-muted)]">care@greennest.in</p>
              </div>
            </div>
          </div>
        </aside>

        <section className="rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 shadow-lg shadow-emerald-950/5 sm:p-8 lg:p-10">
          {sent ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] px-6 py-12 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h2 className="mt-5 text-2xl font-bold text-[var(--gn-primary)]">Message Received!</h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--gn-text-muted)]">
                Our team will reply to your email shortly.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">Send a message</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
                  We&apos;re here to help.
                </h2>
              </div>
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </p>
                )}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <label className="block space-y-2 text-sm font-medium text-[var(--gn-primary)]">
                    <span>Your Name *</span>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your Name *"
                      className="w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[var(--gn-primary)]">
                    <span>Email Address *</span>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address *"
                      className="w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[var(--gn-primary)]">
                    <span>Phone (Optional)</span>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone (Optional)"
                      className="w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                  <label className="block space-y-2 text-sm font-medium text-[var(--gn-primary)]">
                    <span>Subject *</span>
                    <input
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Subject *"
                      className="w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                </div>
                <label className="block space-y-2 text-sm font-medium text-[var(--gn-primary)]">
                  <span>How can we help you? *</span>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help you? *"
                    className="w-full resize-y rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-3 text-sm outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </label>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                >
                  <Send className="h-4 w-4" /> {loading ? "Sending..." : "Send Message"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      <div className="mt-8 overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-lg shadow-emerald-950/5">
        <div className="flex items-center gap-3 border-b border-[var(--gn-border)] px-5 py-4 sm:px-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
            <MapPin className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[var(--gn-primary)]">Nursery &amp; Dispatch Center</h2>
            <p className="mt-0.5 text-xs text-[var(--gn-text-muted)]">Sarjapur Road, Bengaluru, Karnataka 560035</p>
          </div>
        </div>
        <iframe
          title="GreenNest Nursery Location"
          src="https://www.google.com/maps?q=Sarjapur+Road,Bengaluru,Karnataka+560035&output=embed"
          className="h-72 w-full border-0 sm:h-80"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </Container>
  );
}
