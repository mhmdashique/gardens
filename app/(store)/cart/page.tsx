"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Trash2, Plus, Minus, ArrowRight, ShoppingBag, Tag } from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";
import { Container } from "@/components/ui/container";

export default function CartPage() {
  const { cart, updateCartQuantity, removeFromCart } = useGuestStore();
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 79;
  const total = Math.max(0, subtotal - discount + shipping);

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
    <Container className="py-20 lg:py-28">
      <h1 className="text-3xl font-bold text-[var(--gn-primary)]">Shopping Cart</h1>

      {cart.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-12 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-[var(--gn-text-muted)] opacity-40" />
          <p className="mt-4 text-lg font-semibold">Your cart is empty</p>
          <Link
            href="/shop"
            className="mt-5 inline-block rounded-xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantId ?? "base"}`}
                className="flex items-center gap-4 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-4"
              >
                <img
                  src={item.imageUrl || "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=200&q=80"}
                  alt={item.name}
                  className="h-24 w-24 rounded-xl object-cover"
                />
                <div className="flex-1">
                  <Link href={`/products/${item.slug}`} className="font-semibold hover:text-[var(--gn-accent)]">
                    {item.name}
                  </Link>
                  {item.variantName && (
                    <p className="text-xs text-[var(--gn-text-muted)]">{item.variantName}</p>
                  )}
                  <p className="mt-1 font-bold tabular-nums text-[var(--gn-primary)]">
                    {formatINR(item.unitPrice)}
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[var(--gn-border)] px-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId, item.variantId)}
                  className="p-2 text-[var(--gn-text-muted)] hover:text-[var(--gn-error)]"
                  aria-label="Remove"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="h-fit rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6">
            <h2 className="text-lg font-bold text-[var(--gn-primary)]">Order Summary</h2>

            <div className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-2.5 h-4 w-4 text-[var(--gn-text-muted)]" />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Coupon (e.g. GREEN10)"
                  className="w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-xl bg-[var(--gn-surface-sage)] px-4 py-2 text-sm font-semibold text-[var(--gn-primary)]"
              >
                Apply
              </button>
            </div>
            {couponMsg && <p className="mt-2 text-xs text-[var(--gn-accent)]">{couponMsg}</p>}

            <dl className="mt-6 space-y-3 border-t border-[var(--gn-border)] pt-4 text-sm">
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
                <dt className="text-[var(--gn-text-muted)]">Shipping Estimate</dt>
                <dd className="font-semibold tabular-nums">
                  {shipping === 0 ? "Free" : formatINR(shipping)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[var(--gn-border)] pt-3 text-base font-bold text-[var(--gn-primary)]">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatINR(total)}</dd>
              </div>
            </dl>

            <Link
              href="/checkout"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gn-primary)] py-3.5 text-sm font-semibold text-white hover:opacity-95"
            >
              Proceed to Guest Checkout <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </Container>
  );
}
