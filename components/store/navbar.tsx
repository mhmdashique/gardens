"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  ShoppingBag,
  PackageSearch,
  Menu,
  X,
  Sprout,
  ArrowUpRight,
} from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { Container } from "@/components/ui/container";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/support", label: "Help & Support" },
];

const MOBILE_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop All" },
  { href: "/track", label: "Track Order" },
  { href: "/support", label: "Help Center" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const { cart, setCartOpen } = useGuestStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const cartCount = mounted ? cart.reduce((acc, i) => acc + i.quantity, 0) : 0;

  return (
    <header className="sticky top-0 z-40 pt-4">
      <Container className="relative">
        {/* Floating pill navbar */}
        <div className="grid h-[72px] grid-cols-[1fr_auto] items-center gap-3 rounded-full border border-[var(--gn-border)]/80 bg-[var(--gn-surface)]/85 px-2.5 shadow-[0_18px_50px_-30px_rgba(12,46,31,0.45)] backdrop-blur-xl sm:gap-4 sm:px-4 lg:grid-cols-[1fr_auto_1fr] lg:px-6">
          {/* Left: mobile menu + logo */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="-ml-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--gn-text)] transition-colors hover:bg-[var(--gn-surface-sage)] lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              href="/"
              className="group flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--gn-primary)] text-white shadow-[0_8px_20px_-12px_rgba(12,46,31,0.9)] transition-transform duration-300 group-hover:-rotate-6">
                <Sprout className="h-5 w-5" />
              </span>
              <span className="text-[19px] font-bold tracking-tight text-[var(--gn-primary)]">
                GreenNest
              </span>
            </Link>
          </div>

          {/* Center: desktop nav */}
          <nav className="hidden items-center justify-self-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative rounded-full px-4 py-2 text-sm transition-colors ${
                    active
                      ? "font-semibold text-[var(--gn-primary)]"
                      : "font-medium text-[var(--gn-text)] hover:text-[var(--gn-primary)]"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute inset-x-4 -bottom-0.5 h-0.5 rounded-full bg-[var(--gn-primary)] transition-transform duration-300 ${
                      active ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right: actions */}
          <div className="flex items-center justify-self-end gap-1.5 sm:gap-2">
            <Link
              href="/track"
              className="hidden items-center gap-2 rounded-full px-3 py-2 text-[13px] font-semibold text-[var(--gn-text)] transition-colors hover:bg-[var(--gn-surface-sage)] sm:inline-flex"
            >
              <PackageSearch className="h-[18px] w-[18px]" />
              <span>Track Order</span>
            </Link>

            <span className="hidden h-6 w-px bg-[var(--gn-border)] sm:block" />

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary)] py-1.5 pl-3.5 pr-1.5 text-[13px] font-semibold text-white shadow-[0_12px_30px_-16px_rgba(12,46,31,0.9)] transition-all hover:opacity-95"
              aria-label="Open cart"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white/15 px-1.5 text-[11px] tabular-nums">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <div className="mt-3 overflow-hidden rounded-3xl border border-[var(--gn-border)]/80 bg-[var(--gn-surface)]/95 shadow-[0_24px_60px_-40px_rgba(12,46,31,0.5)] backdrop-blur-xl lg:hidden">
            <nav className="p-2.5">
              {MOBILE_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="group flex items-center justify-between rounded-2xl px-4 py-3 text-[15px] font-medium text-[var(--gn-text)] transition-colors hover:bg-[var(--gn-surface-sage)]"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-[var(--gn-text-muted)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              ))}
            </nav>
          </div>
        )}
      </Container>
    </header>
  );
}
