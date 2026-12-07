"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, PackageSearch, ArrowRight, Loader2 } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";
import { Container } from "@/components/ui/container";

function OrderSuccessContent() {
  const sp = useSearchParams();
  const orderId = sp.get("order_id") || "";
  const [order, setOrder] = useState<{
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    totalAmount: string;
    customerName: string;
    customerPhone: string;
    shippingCity: string;
    shippingPincode: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderNumber: orderId }),
    })
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setOrder(json.data);
      })
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--gn-primary)]" />
      </div>
    );
  }

  return (
    <Container className="py-20 text-center lg:py-28">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <CheckCircle2 className="h-9 w-9" />
      </div>
      <h1 className="mt-5 text-3xl font-bold text-[var(--gn-primary)]">
        Thank you for your order!
      </h1>
      <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
        Your plants and gardening essentials are being prepared with care.
      </p>

      {order && (
        <div className="mt-10 rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 text-left">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--gn-border)] pb-4">
            <div>
              <p className="text-xs text-[var(--gn-text-muted)]">Order ID</p>
              <p className="text-lg font-bold text-[var(--gn-primary)]">{order.orderNumber}</p>
            </div>
            <div className="flex gap-2">
              <StatusBadge status={order.orderStatus} />
              <StatusBadge status={order.paymentStatus} />
            </div>
          </div>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--gn-text-muted)]">Customer</dt>
              <dd className="font-medium">{order.customerName}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--gn-text-muted)]">Delivery to</dt>
              <dd className="font-medium">
                {order.shippingCity} - {order.shippingPincode}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--gn-text-muted)]">Total Amount</dt>
              <dd className="font-bold tabular-nums text-[var(--gn-primary)]">
                {formatINR(order.totalAmount)}
              </dd>
            </div>
          </dl>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link
          href={`/track?order=${encodeURIComponent(orderId)}`}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
        >
          <PackageSearch className="h-4 w-4" /> Track Order
        </Link>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--gn-border)] bg-white px-6 py-3 text-sm font-semibold text-[var(--gn-primary)]"
        >
          Continue Shopping <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Container>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center">Loading order...</div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
