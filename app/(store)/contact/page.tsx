"use client";

import { useState } from "react";
import Image from "next/image";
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
              GreenNest contact center
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Contact Us</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 sm:text-base">
              Get in touch with us — we&apos;re happy to help.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
            We&apos;re here to help
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
            Send us a message
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 shadow-sm sm:p-8">
            {sent ? (
              <div className="py-8 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--gn-surface-sage)] text-emerald-700">
                  <CheckCircle2 className="h-7 w-7" />
                </span>
                <h3 className="mt-4 text-2xl font-bold text-[var(--gn-primary)]">Message Received!</h3>
                <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
                  Our team will reply to your email shortly.
                </p>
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
                    Your Name *
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your Name"
                      className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                  <label className="block text-sm font-medium text-[var(--gn-primary)]">
                    Your Email *
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                  <label className="block text-sm font-medium text-[var(--gn-primary)]">
                    Phone (Optional)
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                  <label className="block text-sm font-medium text-[var(--gn-primary)]">
                    Subject *
                    <input
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="How can we help?"
                      className="mt-2 h-12 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 text-sm font-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                    />
                  </label>
                </div>

                <label className="block text-sm font-medium text-[var(--gn-primary)]">
                  Message *
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message..."
                    className="mt-2 w-full resize-y rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-4 py-3 text-sm font-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--gn-border)] disabled:text-[var(--gn-text-muted)]"
                >
                  {loading ? "Sending..." : "Send Message"} <Send className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>

          <aside className="h-fit rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] p-6 sm:p-7">
            <h2 className="text-lg font-bold text-[var(--gn-primary)]">Get in Touch</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--gn-text-muted)]">
              Our team is ready to help with your questions.
            </p>
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--gn-primary)] shadow-sm">
                  <Mail className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--gn-primary)]">Email Us</p>
                  <p className="mt-1 text-sm text-[var(--gn-text-muted)]">care@greennest.in</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--gn-primary)] shadow-sm">
                  <Phone className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--gn-primary)]">Call Us</p>
                  <p className="mt-1 text-sm text-[var(--gn-text-muted)]">+91 98765 43210</p>
                  <p className="mt-1 text-xs text-[var(--gn-text-muted)]">Mon–Sat, 9 AM – 6 PM</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[var(--gn-primary)] shadow-sm">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[var(--gn-primary)]">Our Location</p>
                  <p className="mt-1 text-sm leading-5 text-[var(--gn-text-muted)]">
                    GreenNest Botanicals, Sarjapur Road, Bengaluru, Karnataka 560035
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <div className="mt-8 overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-sm">
        <div className="flex items-center gap-3 border-b border-[var(--gn-border)] px-5 py-4 sm:px-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
            <MapPin className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-[var(--gn-primary)]">Visit Our Nursery</h2>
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
