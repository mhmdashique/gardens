"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, ShieldCheck, X } from "lucide-react";
import { CARE_PLANS } from "@/lib/care-tips";
import { formatINR } from "@/lib/utils";

const SEEN_KEY = "gn-care-offer-seen";
const SHOW_AFTER_MS = 7000;

export function CareOfferModal() {
  const [open, setOpen] = useState(false);
  const plan = CARE_PLANS[0];
  const discount = plan.originalPrice
    ? Math.round((1 - plan.price / plan.originalPrice) * 100)
    : 0;

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return;
    } catch {
      // sessionStorage can be unavailable; show the offer anyway.
    }

    const timer = window.setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const dismiss = useCallback(() => {
    setOpen(false);
    try {
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, dismiss]);

  if (!open) return null;

  return (
    <div className="gn-fade-in fixed inset-0 z-[75] flex items-end justify-center bg-[#0b1410]/40 p-4 font-sans sm:items-center">
      <button
        type="button"
        aria-label="Close offer"
        onClick={dismiss}
        className="absolute inset-0 h-full w-full cursor-default"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Plant care guide offer"
        className="gn-rise relative grid w-full max-w-[720px] overflow-hidden rounded-[16px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-[0_24px_60px_-30px_rgba(7,25,17,0.35)] sm:grid-cols-[0.78fr_1.22fr]"
      >
        <div className="relative hidden min-h-[360px] bg-[var(--gn-surface-sage)] sm:block">
          <Image
            src="/calathea plant.jpg"
            alt="GreenNest plant care guide"
            fill
            sizes="(min-width: 640px) 280px, 100vw"
            className="object-cover"
          />
        </div>

        <div className="relative px-6 py-7 sm:px-8 sm:py-8">
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close offer"
            className="absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-surface-sage)] hover:text-[var(--gn-text)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <p className="text-[11px] font-medium text-[var(--gn-text-muted)]">
            Plant care guide · PDF
          </p>

          <h2 className="mt-2 pr-6 text-[24px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--gn-primary)] sm:text-[28px]">
            Your plants deserve a little more care.
          </h2>
          <p className="mt-2 text-[13px] leading-6 text-[var(--gn-text-muted)]">
            {plan.tagline} Watering, light, pests, seasonal care and grow bag sizes for 25+ plants
            — all in one PDF.
          </p>

          <div className="mt-5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="text-[30px] font-semibold leading-none tracking-tight tabular-nums text-[var(--gn-primary)]">
              {formatINR(plan.price)}
            </span>
            {plan.originalPrice && (
              <span className="text-[13px] line-through text-[var(--gn-text-muted)]">
                {formatINR(plan.originalPrice)}
              </span>
            )}
            {discount > 0 && (
              <span className="text-[11px] font-medium text-[var(--gn-accent)]">
                Save {discount}%
              </span>
            )}
          </div>

          <ul className="mt-4 space-y-1.5 text-[12px] text-[var(--gn-text-muted)]">
            {["Instant PDF download", "Lifetime access with free updates", "Priority support"].map(
              (item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-3 w-3 shrink-0 text-[var(--gn-accent)]" strokeWidth={2.5} />
                  {item}
                </li>
              )
            )}
          </ul>

          <Link
            href="/plant-care-tips"
            onClick={dismiss}
            className="group mt-6 flex w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--gn-primary)] px-5 py-3 text-[13px] font-medium text-white transition hover:opacity-90"
          >
            Claim the offer
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--gn-text-muted)]">
            <button
              type="button"
              onClick={dismiss}
              className="underline-offset-2 hover:text-[var(--gn-text)] hover:underline"
            >
              Maybe later
            </button>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" /> Secure checkout
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
