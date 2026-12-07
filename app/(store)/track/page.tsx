"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  PackageSearch,
  Truck,
  RotateCcw,
  XCircle,
  HelpCircle,
  Package,
  Phone,
  Search,
  ShieldCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatINR } from "@/lib/utils";
import { useGuestStore } from "@/hooks/use-guest-store";
import { Container } from "@/components/ui/container";

interface TrackedOrder {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  shippingStreet: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  subtotal: string;
  discountAmount: string;
  shippingAmount: string;
  totalAmount: string;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  items: Array<{
    id: string;
    productId: string;
    variantId: string | null;
    name: string;
    imageUrl: string | null;
    variantName: string | null;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }>;
  statusHistory: Array<{
    id: string;
    status: string;
    note: string | null;
    createdAt: string;
  }>;
}

function TrackOrderContent() {
  const sp = useSearchParams();
  const router = useRouter();
  const { addToCart } = useGuestStore();

  const [orderNumber, setOrderNumber] = useState(sp.get("order") || "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fetchOrder = async (ord: string, ph: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: ord, phone: ph }),
      });
      const json = await res.json();
      if (json.success) {
        setOrder(json.data);
      } else {
        setOrder(null);
        setError(json.error?.message || "Order not found or details don't match");
      }
    } catch {
      setError("Unable to look up order right now.");
    } finally {
      setLoading(false);
    }
  };

  // Live polling fallback every 15s when an order is open
  useEffect(() => {
    if (!order || !phone) return;
    const timer = setInterval(() => {
      fetchOrder(order.orderNumber, phone);
    }, 15000);
    return () => clearInterval(timer);
  }, [order, phone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(orderNumber, phone);
  };

  const handleCancel = async () => {
    if (!order) return;
    if (!confirm("Are you sure you want to cancel this order?")) return;
    const res = await fetch(`/api/orders/${order.orderNumber}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const json = await res.json();
    if (json.success) {
      fetchOrder(order.orderNumber, phone);
    } else {
      alert(json.error?.message || "Cannot cancel order");
    }
  };

  const handleReorder = () => {
    if (!order) return;
    for (const item of order.items) {
      addToCart({
        productId: item.productId,
        variantId: item.variantId,
        name: item.name,
        slug: item.productId,
        imageUrl: item.imageUrl,
        variantName: item.variantName,
        unitPrice: Number(item.unitPrice),
        quantity: item.quantity,
      });
    }
    router.push("/cart");
  };

  return (
    <Container className="py-16 lg:py-24">
      <header className="mx-auto max-w-3xl text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-primary)] shadow-sm">
          <PackageSearch className="h-6 w-6" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gn-accent)]">Order updates</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[var(--gn-primary)] sm:text-5xl">
          Track Your Order
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
          Enter your Order ID and the phone number used at checkout — no login required.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-9 max-w-5xl rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-4 shadow-xl shadow-emerald-950/5 sm:p-5"
      >
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
          <label className="block space-y-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--gn-text-muted)]">
            <span>Order ID</span>
            <span className="relative block">
              <Package className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
              <input
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="Order ID (e.g. GN-240915-4821)"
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
                placeholder="10-digit Phone Number"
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
            {loading ? "Searching..." : "Track Order"}
          </button>
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-xs text-[var(--gn-text-muted)] sm:justify-start">
          <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
          Your order details are securely matched to your checkout phone number.
        </p>
      </form>

      {error && (
        <div role="alert" className="mx-auto mt-6 max-w-5xl rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]">
          <div className="overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-lg shadow-emerald-950/5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--gn-border)] bg-[var(--gn-surface-sage)] p-6 sm:p-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--gn-text-muted)]">Order ID</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--gn-primary)]">{order.orderNumber}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={order.orderStatus} />
                <StatusBadge status={order.paymentStatus} />
              </div>
            </div>

            <div className="p-6 sm:p-7">
            {order.courierName && order.trackingNumber && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] p-4 text-sm">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-[var(--gn-primary)]" />
                  <span className="leading-6">
                    Courier: <strong>{order.courierName}</strong> • Tracking:{" "}
                    <strong>{order.trackingNumber}</strong>
                  </span>
                </div>
                {order.trackingUrl && (
                  <a
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--gn-accent)] hover:underline"
                  >
                    Track on Courier →
                  </a>
                )}
              </div>
            )}

            {/* 7-Step Visual Progress */}
            <div className="mt-7">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--gn-text-muted)]">
                Order Progress
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-7">
                {[
                  { key: "PLACED", label: "Placed" },
                  { key: "CONFIRMED", label: "Confirmed" },
                  { key: "PROCESSING", label: "Processing" },
                  { key: "PACKED", label: "Packed" },
                  { key: "SHIPPED", label: "Shipped" },
                  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
                  { key: "DELIVERED", label: "Delivered" },
                ].map((step, idx, arr) => {
                  const currentIdx = arr.findIndex((s) => s.key === order.orderStatus);
                  const completed = currentIdx >= idx;
                  return (
                    <div
                      key={step.key}
                      className={`rounded-2xl border px-2 py-3 text-center text-[10px] font-semibold leading-4 sm:px-2.5 sm:text-[11px] ${
                        completed
                          ? "border-[var(--gn-primary)] bg-[var(--gn-primary)] text-white shadow-sm"
                          : "border-[var(--gn-border)] bg-[var(--gn-bg)] text-[var(--gn-text-muted)]"
                      }`}
                    >
                      {step.label}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Timeline */}
            <div className="mt-7 space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--gn-text-muted)]">
                Live Timeline
              </h2>
              <div className="space-y-4 border-l-2 border-[var(--gn-border)] pl-5">
                {order.statusHistory.map((h) => (
                  <div key={h.id} className="relative before:absolute before:-left-[1.65rem] before:top-1.5 before:h-2 before:w-2 before:rounded-full before:bg-[var(--gn-accent)] before:ring-4 before:ring-[var(--gn-surface)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={h.status} />
                      <span className="text-xs text-[var(--gn-text-muted)]">
                        {new Date(h.createdAt).toLocaleString("en-IN")}
                      </span>
                    </div>
                    {h.note && <p className="mt-1 text-xs text-[var(--gn-text-muted)]">{h.note}</p>}
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-7 flex flex-wrap gap-3 border-t border-[var(--gn-border)] pt-5">
              {!["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].includes(order.orderStatus) && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                >
                  <XCircle className="h-4 w-4" /> Cancel Order
                </button>
              )}
              <button
                type="button"
                onClick={handleReorder}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gn-primary)] px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-95"
              >
                <RotateCcw className="h-4 w-4" /> Reorder Items
              </button>
              <Link
                href={`/support?order=${encodeURIComponent(order.orderNumber)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gn-border)] px-4 py-2.5 text-xs font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-bg)]"
              >
                <HelpCircle className="h-4 w-4" /> Need help with this order?
              </Link>
            </div>
            </div>
          </div>

          {/* Items & Total */}
          <div className="h-fit rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 shadow-lg shadow-emerald-950/5">
            <div className="flex items-center gap-3 border-b border-[var(--gn-border)] pb-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
                <Package className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-bold text-[var(--gn-primary)]">Items</h2>
                <p className="mt-0.5 text-xs text-[var(--gn-text-muted)]">{order.items.length} products in this order</p>
              </div>
            </div>
            <div className="mt-5 space-y-4">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 text-sm">
                  <span className="min-w-0 leading-6">
                    {item.name} {item.variantName ? `(${item.variantName})` : ""} × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">{formatINR(item.totalPrice)}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-between border-t border-[var(--gn-border)] pt-5 text-base font-bold text-[var(--gn-primary)]">
              <span>Total</span>
              <span className="tabular-nums">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </Container>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
