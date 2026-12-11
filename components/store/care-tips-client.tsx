"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { load } from "@cashfreepayments/cashfree-js";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bug,
  Check,
  CheckCircle2,
  Download,
  Droplets,
  Layers,
  Loader2,
  Lock,
  Scissors,
  ShieldCheck,
  Sparkles,
  Sun,
  Video,
  Wind,
  X,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { formatINR } from "@/lib/utils";
import {
  CARE_PLANS,
  FREE_TIPS,
  PLAN_TIER,
  readCarePurchases,
  saveCarePurchase,
  updateCarePurchase,
  type CarePlan,
  type CarePurchase,
  type FreeTip,
} from "@/lib/care-tips";

const FREE_ICONS: Record<FreeTip["icon"], typeof Droplets> = {
  droplet: Droplets,
  sun: Sun,
  soil: Layers,
  wind: Wind,
  bug: Bug,
  prune: Scissors,
};

const PLAN_ICONS = [BookOpen, Sparkles, Video];

export function CareTipsClient() {
  const [purchases, setPurchases] = useState<CarePurchase[]>([]);
  const [activePlan, setActivePlan] = useState<CarePlan | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [checkingOrderId, setCheckingOrderId] = useState<string | null>(null);

  const verifyPurchase = useCallback(async (purchase: CarePurchase) => {
    setCheckingOrderId(purchase.orderId);
    setVerificationError("");

    try {
      const res = await fetch("/api/care-tips/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: purchase.orderId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setVerificationError(json.error?.message || "We could not verify this purchase.");
        return false;
      }

      if (json.data?.status !== "PAID") {
        setVerificationError(
          "Payment is not confirmed yet. If you were charged, check again in a moment."
        );
        return false;
      }

      const planName = json.data.planName ?? purchase.planName;
      saveCarePurchase({
        ...purchase,
        status: "paid",
        planName,
        amount: json.data.amount ?? purchase.amount,
      });
      setPurchases(readCarePurchases());
      setNotice(`Payment confirmed — ${planName} is unlocked.`);
      return true;
    } catch {
      setVerificationError("Network error while checking payment. Please try again.");
      return false;
    } finally {
      setCheckingOrderId(null);
    }
  }, []);

  useEffect(() => {
    const initial = readCarePurchases();
    setPurchases(initial);

    const unverifiedPurchases = initial.filter(
      (purchase) =>
        purchase.status === "pending" ||
        (purchase.planId === "starter-guide" && purchase.status !== "paid")
    );
    void (async () => {
      for (const purchase of unverifiedPurchases) {
        const paid = await verifyPurchase(purchase);
        if (purchase.planId === "starter-guide" && paid) break;
      }
    })();
  }, [verifyPurchase]);

  const unlockedTier = useMemo(() => {
    return purchases.reduce((max, purchase) => {
      if (purchase.status !== "paid" && purchase.status !== "demo") return max;
      return Math.max(max, PLAN_TIER[purchase.planId] ?? 0);
    }, 0);
  }, [purchases]);
  const paidStarterGuide = purchases.find(
    (purchase) => purchase.planId === "starter-guide" && purchase.status === "paid"
  );
  const unverifiedStarterGuide = purchases.find(
    (purchase) => purchase.planId === "starter-guide" && purchase.status !== "paid"
  );

  const handlePurchase = async () => {
    if (!activePlan) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/care-tips/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: activePlan.id,
          customerName,
          customerPhone,
          customerEmail,
        }),
      });
      const json = await res.json();

      if (!json.success) {
        setError(json.error?.message || "Could not start the payment.");
        setSubmitting(false);
        return;
      }

      const data = json.data as {
        orderId: string;
        planId: string;
        planName: string;
        amount: number;
        cashfreeSessionId: string | null;
        paymentConfigured: boolean;
      };

      saveCarePurchase({
        orderId: data.orderId,
        planId: data.planId,
        planName: data.planName,
        amount: data.amount,
        status: "pending",
        createdAt: new Date().toISOString(),
      });
      setPurchases(readCarePurchases());

      if (data.paymentConfigured && data.cashfreeSessionId) {
        const cashfree = await load({
          mode: process.env.NEXT_PUBLIC_CASHFREE_ENV === "production" ? "production" : "sandbox",
        });
        await cashfree.checkout({
          paymentSessionId: data.cashfreeSessionId,
          redirectTarget: "_self",
        });
        return;
      }

      if (activePlan.id === "starter-guide") {
        updateCarePurchase(data.orderId, { status: "failed" });
        setPurchases(readCarePurchases());
        setError("Secure payment is not configured, so the PDF cannot be unlocked yet.");
        setSubmitting(false);
        return;
      }

      // No gateway keys configured yet: unlock locally so the flow is testable.
      updateCarePurchase(data.orderId, { status: "demo" });
      setPurchases(readCarePurchases());
      setActivePlan(null);
      setNotice(`Preview unlocked — ${data.planName} is now available.`);
      setSubmitting(false);
    } catch {
      setError("Network error while starting the payment. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Plans */}
      <section id="plans" className="py-16 lg:py-24">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gn-accent)]">
              Care plans
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
              Go deeper with paid care
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--gn-text-muted)]">
              One-time purchase. No account, no subscription. Pay securely with UPI, cards, or net
              banking.
            </p>
          </div>

          {notice && (
            <div className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}
          {verificationError && (
            <div
              role="alert"
              className="mx-auto mt-4 max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              {verificationError}
            </div>
          )}

          <div className="mx-auto mt-10 max-w-md">
            {CARE_PLANS.map((plan, index) => {
              const Icon = PLAN_ICONS[index] ?? BookOpen;
              const owned =
                  plan.id === "starter-guide"
                    ? purchases.some(
                        (purchase) =>
                          purchase.planId === plan.id && purchase.status === "paid"
                      )
                    : unlockedTier >= (PLAN_TIER[plan.id] ?? 0) && unlockedTier > 0;
              const secondaryButtonClass = `inline-flex items-center justify-center gap-2 rounded-2xl border px-5 py-3 text-sm font-semibold transition ${
                plan.popular
                  ? "border-white/30 text-white hover:bg-white/10"
                  : "border-[var(--gn-border)] text-[var(--gn-primary)] hover:bg-[var(--gn-surface-sage)]"
              }`;
              return (
                <article
                  key={plan.id}
                  className={`relative flex flex-col rounded-3xl border p-7 ${
                    plan.popular
                      ? "border-[var(--gn-primary)] bg-[var(--gn-primary)] text-white shadow-lg"
                      : "border-[var(--gn-border)] bg-[var(--gn-surface)]"
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--gn-accent)] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                      Most loved
                    </span>
                  )}

                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                      plan.popular
                        ? "bg-white/10 text-[var(--gn-accent)]"
                        : "bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  <h3 className={`mt-4 text-lg font-bold ${plan.popular ? "text-white" : "text-[var(--gn-primary)]"}`}>
                    {plan.name}
                  </h3>
                  <p className={`mt-1 text-sm leading-relaxed ${plan.popular ? "text-white/70" : "text-[var(--gn-text-muted)]"}`}>
                    {plan.tagline}
                  </p>

                  <div className="mt-5 flex items-end gap-2">
                    <span className={`text-3xl font-bold tabular-nums ${plan.popular ? "text-white" : "text-[var(--gn-primary)]"}`}>
                      {formatINR(plan.price)}
                    </span>
                    {plan.originalPrice && (
                      <>
                        <span className={`pb-1 text-sm line-through ${plan.popular ? "text-white/50" : "text-[var(--gn-text-muted)]"}`}>
                          {formatINR(plan.originalPrice)}
                        </span>
                        <span className="mb-1 rounded-full bg-[var(--gn-accent)]/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--gn-accent)]">
                          Limited time
                        </span>
                      </>
                    )}
                  </div>
                  <p className={`mt-1 text-xs font-medium ${plan.popular ? "text-[var(--gn-accent)]" : "text-[var(--gn-accent)]"}`}>
                    {plan.delivery}
                  </p>

                  <ul className={`mt-5 space-y-2.5 text-sm ${plan.popular ? "text-white/80" : "text-[var(--gn-text-muted)]"}`}>
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gn-accent)]" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={owned}
                    onClick={() => {
                      setError("");
                      setActivePlan(plan);
                    }}
                    className={`mt-7 inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition disabled:cursor-default ${
                      plan.popular
                        ? "bg-[var(--gn-accent)] text-white hover:opacity-90"
                        : "bg-[var(--gn-primary)] text-white hover:opacity-90"
                    }`}
                  >
                    {owned ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Purchased
                      </>
                    ) : (
                      <>
                        Get this plan <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                  {plan.id === "starter-guide" && paidStarterGuide && (
                    <div className="mt-3 grid gap-2">
                      <a
                        href={`/api/care-tips/download?order_id=${encodeURIComponent(paidStarterGuide.orderId)}&view=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={secondaryButtonClass}
                      >
                        <BookOpen className="h-4 w-4" />
                        View your PDF
                      </a>
                      <a
                        href={`/api/care-tips/download?order_id=${encodeURIComponent(paidStarterGuide.orderId)}`}
                        className={secondaryButtonClass}
                      >
                        <Download className="h-4 w-4" />
                        Download your PDF
                      </a>
                    </div>
                  )}
                  {plan.id === "starter-guide" && unverifiedStarterGuide && (
                    <button
                      type="button"
                      disabled={checkingOrderId === unverifiedStarterGuide.orderId}
                      onClick={() => void verifyPurchase(unverifiedStarterGuide)}
                      className={`mt-3 ${secondaryButtonClass} disabled:cursor-wait disabled:opacity-70`}
                    >
                      {checkingOrderId === unverifiedStarterGuide.orderId ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Checking payment…
                        </>
                      ) : (
                        "Check payment & restore PDF access"
                      )}
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-[var(--gn-text-muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
            Secure checkout powered by Cashfree. Your purchase unlocks instantly.
          </p>

          <div className="mx-auto mt-10 max-w-md rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] p-6 text-center">
            <h3 className="text-base font-bold text-[var(--gn-primary)]">Questions about plant care?</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--gn-text-muted)]">
              Contact a GreenNest representative for help with the guide or your plants.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--gn-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Contact our representative <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </section>

      {/* Free tips */}
      <section
        id="free-tips"
        className="border-t border-[var(--gn-border)] bg-[var(--gn-surface-sage)]/60 py-16 lg:py-24"
      >
        <Container>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gn-accent)]">
              Always free
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              Six habits that keep plants alive
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--gn-text-muted)]">
              Start here. These basics prevent most plant problems before they ever begin.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FREE_TIPS.map((tip) => {
              const Icon = FREE_ICONS[tip.icon];
              return (
                <article
                  key={tip.id}
                  className="rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 transition hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-[var(--gn-primary)]">{tip.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--gn-text-muted)]">{tip.body}</p>
                </article>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Checkout modal */}
      {activePlan && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/45 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Checkout for ${activePlan.name}`}
            className="w-full max-w-lg rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gn-accent)]">
                  Secure checkout
                </p>
                <h2 className="mt-2 text-xl font-bold text-[var(--gn-primary)]">{activePlan.name}</h2>
                <p className="mt-1 text-sm text-[var(--gn-text-muted)]">{activePlan.delivery}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!submitting) setActivePlan(null);
                }}
                aria-label="Close checkout"
                className="rounded-full p-1.5 text-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-between rounded-2xl bg-[var(--gn-surface-sage)] px-4 py-3">
              <span className="text-sm font-medium text-[var(--gn-primary)]">Total payable</span>
              <span className="text-lg font-bold tabular-nums text-[var(--gn-primary)]">
                {formatINR(activePlan.price)}
              </span>
            </div>

            {error && (
              <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form
              className="mt-5 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                handlePurchase();
              }}
            >
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Full name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                  placeholder="Your name"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Phone number *</label>
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                  placeholder="10-digit mobile number"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Email (payment receipt)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                  placeholder="you@example.com"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--gn-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Starting secure payment…
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" /> Pay {formatINR(activePlan.price)} securely
                  </>
                )}
              </button>
            </form>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-[var(--gn-text-muted)]">
              By continuing you agree to our Terms. Payment is processed by Cashfree — GreenNest never
              stores your card details.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
