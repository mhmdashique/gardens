"use client";

import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";

export function CartDrawer() {
  const { cart, isCartOpen, setCartOpen, updateCartQuantity, removeFromCart } = useGuestStore();

  if (!isCartOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-[var(--gn-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--gn-border)] px-5 py-4">
          <div className="flex items-center gap-2 font-semibold text-[var(--gn-primary)]">
            <ShoppingBag className="h-5 w-5" />
            <span>Your Cart ({cart.reduce((a, b) => a + b.quantity, 0)})</span>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="rounded-lg p-1.5 hover:bg-[var(--gn-surface-sage)]"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-12 w-12 text-[var(--gn-text-muted)] opacity-40" />
              <p className="font-medium text-[var(--gn-text)]">Your cart is empty</p>
              <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
                Explore our live plants and UV-stabilized grow bags.
              </p>
              <Link
                href="/shop"
                onClick={() => setCartOpen(false)}
                className="mt-5 rounded-xl bg-[var(--gn-primary)] px-5 py-2.5 text-sm font-medium text-white"
              >
                Shop Plants
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId ?? "base"}`}
                  className="flex gap-3 rounded-2xl border border-[var(--gn-border)] p-3"
                >
                  <img
                    src={item.imageUrl || "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=200&q=80"}
                    alt={item.name}
                    className="h-20 w-20 rounded-xl object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="line-clamp-1 text-sm font-semibold hover:text-[var(--gn-accent)]"
                      >
                        {item.name}
                      </Link>
                      {item.variantName && (
                        <p className="text-xs text-[var(--gn-text-muted)]">{item.variantName}</p>
                      )}
                      <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--gn-primary)]">
                        {formatINR(item.unitPrice)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2 rounded-lg border border-[var(--gn-border)] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.variantId, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        className="text-[var(--gn-text-muted)] hover:text-[var(--gn-error)]"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[var(--gn-border)] p-5">
            <div className="mb-4 flex items-center justify-between text-sm">
              <span className="text-[var(--gn-text-muted)]">Subtotal</span>
              <span className="text-lg font-bold tabular-nums text-[var(--gn-primary)]">
                {formatINR(subtotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="flex items-center justify-center rounded-xl border border-[var(--gn-border)] py-3 text-sm font-medium hover:bg-[var(--gn-surface-sage)]"
              >
                View Cart
              </Link>
              <Link
                href="/checkout"
                onClick={() => setCartOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--gn-primary)] py-3 text-sm font-medium text-white hover:opacity-95"
              >
                Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
