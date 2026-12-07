"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { Container } from "@/components/ui/container";

export default function WishlistPage() {
  const { wishlist, toggleWishlist } = useGuestStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <Container className="py-20 lg:py-28">
      <h1 className="text-3xl font-bold text-[var(--gn-primary)]">Your Wishlist</h1>
      <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
        Saved locally on this device — no account needed.
      </p>

      {wishlist.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-12 text-center">
          <Heart className="mx-auto h-12 w-12 text-[var(--gn-text-muted)] opacity-40" />
          <p className="mt-4 text-lg font-semibold">Your wishlist is empty</p>
          <Link
            href="/shop"
            className="mt-5 inline-block rounded-xl bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white"
          >
            Explore Plants
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.map((id) => (
            <div
              key={id}
              className="flex items-center justify-between rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-4"
            >
              <span className="text-sm font-medium">Saved Product ({id.slice(0, 8)}…)</span>
              <button
                type="button"
                onClick={() => toggleWishlist(id)}
                className="text-xs font-semibold text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </Container>
  );
}
