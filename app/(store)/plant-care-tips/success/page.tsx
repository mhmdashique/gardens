"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  Download,
  Loader2,
  XCircle,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { formatINR } from "@/lib/utils";
import { CARE_PLANS, saveCarePurchase } from "@/lib/care-tips";

interface VerifyResult {
  orderId: string;
  planId: string | null;
  planName: string | null;
  amount: number | null;
  status: string;
}

function CareTipsSuccessContent() {
  const sp = useSearchParams();
  const orderId = sp.get("order_id") || "";
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const verify = useCallback(async () => {
    if (!orderId) {
      setError("No order reference was provided.");
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/care-tips/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const json = await res.json();
      if (json.success) {
        setResult(json.data);
        const plan = CARE_PLANS.find((item) => item.id === json.data.planId);
        if (json.data.status === "PAID" && plan?.id === "starter-guide") {
          saveCarePurchase({
            orderId,
            planId: plan.id,
            planName: json.data.planName ?? plan.name,
            amount: json.data.amount ?? plan.price,
            status: "paid",
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        setError(json.error?.message || "We could not verify this purchase.");
      }
    } catch {
      setError("Network error while verifying your purchase.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    verify();
  }, [verify]);

  const paid = result?.status === "PAID";

  return (
    <Container className="py-20 lg:py-28">
      <div className="mx-auto max-w-5xl text-center">
        {loading ? (
          <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--gn-primary)]" />
            <p className="text-sm text-[var(--gn-text-muted)]">Confirming your payment…</p>
          </div>
        ) : paid ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-5 text-3xl font-bold text-[var(--gn-primary)]">Payment successful</h1>
            <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
              {result?.planName ? `${result.planName} is now unlocked.` : "Your care plan is now unlocked."}
            </p>

            <div className="mt-8 rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 text-left">
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--gn-text-muted)]">Order reference</dt>
                  <dd className="break-all text-right font-medium text-[var(--gn-primary)]">{orderId}</dd>
                </div>
                {result?.planName && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[var(--gn-text-muted)]">Plan</dt>
                    <dd className="font-medium text-[var(--gn-primary)]">{result.planName}</dd>
                  </div>
                )}
                {result?.amount != null && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[var(--gn-text-muted)]">Amount paid</dt>
                    <dd className="font-bold tabular-nums text-[var(--gn-primary)]">
                      {formatINR(result.amount)}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {result?.planId === "starter-guide" && (
                <>
                  <a
                    href={`/api/care-tips/download?order_id=${encodeURIComponent(orderId)}&view=1`}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[var(--gn-accent)] px-6 py-3 text-sm font-semibold text-white"
                  >
                    <BookOpen className="h-4 w-4" /> View your PDF
                  </a>
                  <a
                    href={`/api/care-tips/download?order_id=${encodeURIComponent(orderId)}`}
                    className="inline-flex items-center gap-2 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-3 text-sm font-semibold text-[var(--gn-primary)]"
                  >
                    <Download className="h-4 w-4" /> Download your PDF
                  </a>
                </>
              )}
              <Link
                href="/plant-care-tips"
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
              >
                Back to care plans <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-3 text-sm font-semibold text-[var(--gn-primary)]"
              >
                Continue shopping
              </Link>
            </div>
            {result?.planId === "starter-guide" && (
              <section className="mt-10 overflow-hidden rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] text-left">
                <h2 className="px-5 py-4 text-lg font-bold text-[var(--gn-primary)]">
                  Your GreenNest Plant Care Guide
                </h2>
                <iframe
                  title="GreenNest Plant Care Guide with Grow Bag Sizes"
                  src={`/api/care-tips/download?order_id=${encodeURIComponent(orderId)}&view=1`}
                  className="h-[75vh] min-h-[600px] w-full border-0 bg-white"
                />
              </section>
            )}
          </>
        ) : error ? (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-700">
              <XCircle className="h-9 w-9" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-[var(--gn-primary)]">We could not confirm this purchase</h1>
            <p className="mt-2 text-sm text-[var(--gn-text-muted)]">{error}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={verify}
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
              >
                <Loader2 className="h-4 w-4" /> Try again
              </button>
              <Link
                href="/plant-care-tips"
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-3 text-sm font-semibold text-[var(--gn-primary)]"
              >
                Back to care tips
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Clock3 className="h-9 w-9" />
            </div>
            <h1 className="mt-5 text-2xl font-bold text-[var(--gn-primary)]">Payment is still confirming</h1>
            <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
              Your bank or UPI app may take a moment. Nothing is lost — check again in a few seconds.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={verify}
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
              >
                <Loader2 className="h-4 w-4" /> Check again
              </button>
              <Link
                href="/plant-care-tips"
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-3 text-sm font-semibold text-[var(--gn-primary)]"
              >
                Back to care tips
              </Link>
            </div>
          </>
        )}
      </div>
    </Container>
  );
}

export default function CareTipsSuccessPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center">Loading purchase…</div>}>
      <CareTipsSuccessContent />
    </Suspense>
  );
}
