"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Trash2,
  X,
} from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const { cart, isCartOpen, setCartOpen, updateCartQuantity, removeFromCart } = useGuestStore();

  useEffect(() => {
    if (!isCartOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCartOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isCartOpen, setCartOpen]);

  if (!isCartOpen) return null;

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const close = () => setCartOpen(false);

  return (
    <div className="gn-fade-in fixed inset-0 z-[70] flex justify-end bg-[#071911]/55 backdrop-blur-sm">
      <button
        type="button"
        aria-label="Close cart"
        onClick={close}
        className="absolute inset-0 h-full w-full cursor-default"
      />

      <aside className="gn-drawer-in relative flex h-full w-full max-w-[440px] flex-col border-l border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-[0_0_60px_-15px_rgba(7,25,17,0.5)] sm:rounded-l-[28px]">
        <header className="flex items-center justify-between border-b border-[var(--gn-border)] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--gn-primary)]">Your cart</p>
              <p className="text-xs text-[var(--gn-text-muted)]">
                {itemCount === 0 ? "Nothing here yet" : `${itemCount} ${itemCount === 1 ? "item" : "items"} ready to grow`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-surface-sage)] hover:text-[var(--gn-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
                <Sprout className="h-9 w-9" />
              </span>
              <p className="mt-5 text-lg font-semibold text-[var(--gn-primary)]">Your cart is empty</p>
              <p className="mt-1.5 max-w-[260px] text-sm leading-relaxed text-[var(--gn-text-muted)]">
                Bring home a little green — live plants, grow bags, and care essentials are waiting.
              </p>
              <Link
                href="/shop"
                onClick={close}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Explore plants <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/plant-care-tips"
                onClick={close}
                className="mt-3 text-xs font-semibold text-[var(--gn-accent)] hover:underline"
              >
                Read free plant care tips
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {cart.map((item) => (
                  <article
                    key={`${item.productId}-${item.variantId ?? "base"}`}
                    className="flex gap-3 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-3"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={close}
                      className="relative h-[84px] w-[76px] shrink-0 overflow-hidden rounded-xl bg-[var(--gn-surface-sage)]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          item.imageUrl ||
                          "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=200&q=80"
                        }
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={close}
                            className="line-clamp-1 text-sm font-semibold text-[var(--gn-primary)] hover:text-[var(--gn-accent)]"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--gn-text-muted)]">
                            {item.variantName || "Standard"}
                          </p>
                          <p className="mt-1 text-xs font-medium tabular-nums text-[var(--gn-text-muted)]">
                            {formatINR(item.unitPrice)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.variantId)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded-full border border-red-200 bg-red-50 p-1.5 text-red-600 transition hover:border-red-300 hover:bg-red-100 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-[var(--gn-border)] bg-[var(--gn-bg)]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.variantId, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:text-[var(--gn-primary)]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.productId, item.variantId, item.quantity + 1)
                            }
                            aria-label="Increase quantity"
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:text-[var(--gn-primary)]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold tabular-nums text-[var(--gn-primary)]">
                          {formatINR(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface-sage)]/50 p-3.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gn-accent)]" />
                <p className="text-xs leading-relaxed text-[var(--gn-text-muted)]">
                  Live-plant transit guarantee. Plants are packed with care and replaced if they arrive
                  damaged.
                </p>
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <footer className="border-t border-[var(--gn-border)] bg-[var(--gn-surface)] px-5 pb-5 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--gn-text-muted)]">Subtotal</p>
                <p className="text-xl font-bold tabular-nums text-[var(--gn-primary)]">
                  {formatINR(subtotal)}
                </p>
              </div>
              <p className="max-w-[150px] text-right text-[11px] leading-snug text-[var(--gn-text-muted)]">
                Taxes and delivery calculated at checkout.
              </p>
            </div>

            <Link
              href="/checkout"
              onClick={close}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--gn-primary)] py-3.5 text-sm font-semibold text-white transition hover:opacity-95"
            >
              Checkout securely <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/cart"
              onClick={close}
              className="mt-2 flex w-full items-center justify-center rounded-2xl border border-[var(--gn-border)] py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-surface-sage)]"
            >
              View full cart
            </Link>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[var(--gn-text-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--gn-accent)]" />
              Secure payments · UPI, cards & net banking
            </p>
          </footer>
        )}
      </aside>
    </div>
  );
}
