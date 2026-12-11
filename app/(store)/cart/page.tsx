"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Leaf,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Tag,
  Trash2,
  Truck,
} from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";
import { Container } from "@/components/ui/container";

const FREE_SHIPPING_THRESHOLD = 999;

export default function CartPage() {
  const { cart, updateCartQuantity, removeFromCart } = useGuestStore();
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : 79;
  const total = Math.max(0, subtotal - discount + shipping);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  const applyCoupon = async () => {
    setCouponMsg("");
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal }),
    });
    const json = await res.json();
    if (json.success) {
      setDiscount(json.data.discount);
      setCouponMsg(`Coupon applied: -${formatINR(json.data.discount)}`);
    } else {
      setDiscount(0);
      setCouponMsg(json.error?.message || "Invalid coupon");
    }
  };

  return (
    <Container className="py-16 lg:py-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gn-accent)]">
            Your selection
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
            Shopping cart
          </h1>
          <p className="mt-1.5 text-sm text-[var(--gn-text-muted)]">
            {cart.length === 0
              ? "Your green corner is waiting for its first plant."
              : `${itemCount} ${itemCount === 1 ? "item" : "items"} · Free delivery over ${formatINR(FREE_SHIPPING_THRESHOLD)}`}
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-surface-sage)]"
        >
          <ArrowLeft className="h-4 w-4" /> Continue shopping
        </Link>
      </div>

      {cart.length === 0 ? (
        <div className="gn-rise mt-10 overflow-hidden rounded-[32px] border border-[var(--gn-border)] bg-[var(--gn-surface)]">
          <div className="flex flex-col items-center px-6 py-20 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
              <Sprout className="h-9 w-9" />
            </span>
            <h2 className="mt-6 text-xl font-bold text-[var(--gn-primary)]">Your cart is empty</h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--gn-text-muted)]">
              Browse nursery-grown plants, UV-stabilized grow bags, and organic care essentials to
              start your collection.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Shop plants <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/plant-care-tips"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] px-6 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-surface-sage)]"
              >
                Read care tips
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Items */}
          <div className="gn-rise space-y-4">
            {cart.map((item) => (
              <article
                key={`${item.productId}-${item.variantId ?? "base"}`}
                className="flex flex-col gap-4 rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-4 sm:flex-row sm:items-center sm:p-5"
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="relative h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-[var(--gn-surface-sage)] sm:h-24 sm:w-24"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      item.imageUrl ||
                      "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=400&q=80"
                    }
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <Link
                      href={`/products/${item.slug}`}
                      className="text-base font-semibold text-[var(--gn-primary)] hover:text-[var(--gn-accent)]"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-0.5 text-sm text-[var(--gn-text-muted)]">
                      {item.variantName || "Standard"}
                    </p>
                    <p className="mt-1.5 text-sm font-semibold tabular-nums text-[var(--gn-primary)]">
                      {formatINR(item.unitPrice)}
                      <span className="ml-1 text-xs font-normal text-[var(--gn-text-muted)]">each</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="flex items-center rounded-full border border-[var(--gn-border)] bg-[var(--gn-bg)]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:text-[var(--gn-primary)]"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:text-[var(--gn-primary)]"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="min-w-[72px] text-right text-base font-bold tabular-nums text-[var(--gn-primary)]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-full border border-red-200 bg-red-50 p-2 text-red-600 transition hover:border-red-300 hover:bg-red-100 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}

            <div className="flex items-start gap-3 rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface-sage)]/60 p-5">
              <Leaf className="mt-0.5 h-5 w-5 shrink-0 text-[var(--gn-accent)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--gn-primary)]">Packed for living things</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--gn-text-muted)]">
                  Every plant is inspected, wrapped, and cushioned before dispatch. If a plant arrives
                  damaged, we replace it — no questions asked.
                </p>
              </div>
            </div>
          </div>

          {/* Summary */}
          <aside className="gn-rise rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 sm:p-6 lg:sticky lg:top-28">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--gn-primary)]">Order summary</h2>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
                <ShoppingBag className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-4 rounded-2xl bg-[var(--gn-surface-sage)]/70 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--gn-primary)]">
                <span className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[var(--gn-accent)]" />
                  {remaining > 0 ? (
                    <>
                      Add <span className="font-bold">{formatINR(remaining)}</span> for free delivery
                    </>
                  ) : (
                    <>Free delivery unlocked</>
                  )}
                </span>
                <span className="tabular-nums text-[var(--gn-text-muted)]">{progress}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80">
                <div
                  className="h-full rounded-full bg-[var(--gn-accent)] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  className="w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--gn-accent)]"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-xl bg-[var(--gn-surface-sage)] px-4 py-2 text-sm font-semibold text-[var(--gn-primary)] transition hover:opacity-90"
              >
                Apply
              </button>
            </div>
            {couponMsg && <p className="mt-2 text-xs font-medium text-[var(--gn-accent)]">{couponMsg}</p>}

            <dl className="mt-5 space-y-3 border-t border-[var(--gn-border)] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--gn-text-muted)]">Subtotal</dt>
                <dd className="font-semibold tabular-nums">{formatINR(subtotal)}</dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount</dt>
                  <dd className="font-semibold tabular-nums">-{formatINR(discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[var(--gn-text-muted)]">Delivery</dt>
                <dd className="font-semibold tabular-nums">
                  {shipping === 0 ? (
                    <span className="text-[var(--gn-accent)]">Free</span>
                  ) : (
                    formatINR(shipping)
                  )}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-[var(--gn-border)] pt-3">
                <dt className="text-base font-bold text-[var(--gn-primary)]">Total</dt>
                <dd className="text-xl font-bold tabular-nums text-[var(--gn-primary)]">
                  {formatINR(total)}
                </dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--gn-primary)] py-3.5 text-sm font-semibold text-white transition hover:opacity-95"
            >
              Proceed to checkout <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-2.5 text-center text-[11px] text-[var(--gn-text-muted)]">
              Guest checkout · No account needed
            </p>

            <ul className="mt-5 space-y-2.5 border-t border-[var(--gn-border)] pt-4 text-xs text-[var(--gn-text-muted)]">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
                Secure payments via UPI, cards & net banking
              </li>
              <li className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[var(--gn-accent)]" />
                Dispatch within 2–4 working days
              </li>
              <li className="flex items-center gap-2">
                <Leaf className="h-4 w-4 text-[var(--gn-accent)]" />
                Live-plant arrival guarantee
              </li>
            </ul>
          </aside>
        </div>
      )}
    </Container>
  );
}
