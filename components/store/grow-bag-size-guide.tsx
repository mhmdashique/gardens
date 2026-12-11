"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp, Ruler } from "lucide-react";
import { GROW_BAG_SIZE_GUIDE } from "@/lib/catalog-data";
import type { HomepageContent } from "@/lib/homepage-content";
import { Container } from "@/components/ui/container";

const PREVIEW_COUNT = 8;

/**
 * A small grow-bag illustration whose rendered size grows with the bag size,
 * e.g. 4 × 4 renders tiny and 24 × 24 renders large.
 */
function BagGlyph({ size, className }: { size: string; className?: string }) {
  const [widthIn, heightIn] = size
    .split("×")
    .map((part) => parseInt(part.trim(), 10) || 0);
  const width = Math.min(56, 20 + widthIn * 1.5);
  const height = Math.min(56, 18 + heightIn * 1.5);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 40 40"
      aria-hidden
      className={className}
    >
      <path
        d="M6 13h28l-3.2 21.4A3 3 0 0 1 27.8 37H12.2a3 3 0 0 1-3-2.6L6 13Z"
        fill="currentColor"
        opacity="0.12"
      />
      <path
        d="M6 13h28l-3.2 21.4A3 3 0 0 1 27.8 37H12.2a3 3 0 0 1-3-2.6L6 13Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M4 13h32" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20 13V8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M20 8c0-3.5 2.7-6 6.5-6 0 3.8-2.7 6-6.5 6Z"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M9 19h22"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="2 3"
        opacity="0.5"
      />
    </svg>
  );
}

export function GrowBagSizeGuide({
  content,
}: {
  content: HomepageContent["grow_bag_sizes"];
}) {
  const [expanded, setExpanded] = useState(false);
  const visibleRows = expanded
    ? GROW_BAG_SIZE_GUIDE
    : GROW_BAG_SIZE_GUIDE.slice(0, PREVIEW_COUNT);
  const hiddenCount = GROW_BAG_SIZE_GUIDE.length - visibleRows.length;

  return (
    <section className="py-20 lg:py-28">
      <Container>
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-16">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--gn-accent)]">
              <span className="h-px w-8 bg-[var(--gn-accent)]" /> {content.eyebrow}
            </span>
            <h2 className="mt-4 text-3xl font-bold leading-[1.1] tracking-tight text-[var(--gn-primary)] sm:text-4xl lg:text-[2.9rem]">
              {content.title}
            </h2>
          </div>
          <p className="max-w-md text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base md:text-right">
            {content.description}
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:mt-12 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-8">
          {/* Side panel: note + CTA */}
          <aside className="relative flex h-fit flex-col justify-between overflow-hidden rounded-[28px] bg-[var(--gn-primary)] p-7 text-[var(--gn-primary-foreground)] sm:p-8 lg:sticky lg:top-24">
            <BagGlyph
              size="24 × 24"
              className="pointer-events-none absolute -bottom-8 -right-6 h-48 w-48 rotate-6 text-[var(--gn-primary-foreground)] opacity-10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full border border-current opacity-10"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-4 -top-6 h-32 w-32 rounded-full border border-current opacity-10"
            />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary-foreground)]/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em]">
                <Ruler className="h-3.5 w-3.5" />
                {GROW_BAG_SIZE_GUIDE.length} sizes
              </span>
              <p className="mt-6 text-sm leading-7 opacity-90">
                <strong className="font-semibold">Note:</strong> {content.note}
              </p>
            </div>

            <div className="relative mt-8">
              <Link
                href={content.ctaHref}
                className="group inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary-foreground)] px-6 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:opacity-90"
              >
                {content.ctaLabel}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </aside>

          {/* Size ledger */}
          <div className="overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-lg shadow-emerald-950/5">
            <div className="flex items-center justify-between gap-4 border-b border-[var(--gn-border)] bg-[var(--gn-surface-sage)] px-5 py-3.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--gn-text-muted)]">
              <span>Grow bag size (inches)</span>
              <span>Suitable plants</span>
            </div>
            <ul id="grow-bag-size-list" className="divide-y divide-[var(--gn-border)]">
              {visibleRows.map((row) => (
                <li
                  key={row.size}
                  className="group flex items-center gap-4 px-5 py-3 transition-colors hover:bg-[var(--gn-surface-sage)]/70"
                >
                  <span className="flex h-12 w-12 shrink-0 items-end">
                    <BagGlyph
                      size={row.size}
                      className="text-[var(--gn-accent)] transition-transform duration-300 group-hover:-translate-y-0.5"
                    />
                  </span>
                  <span className="w-[68px] shrink-0 text-sm font-bold tabular-nums text-[var(--gn-primary)]">
                    {row.size}
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-5 text-[var(--gn-text-muted)]">
                    {row.plants}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-[var(--gn-border)] p-3">
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
                aria-controls="grow-bag-size-list"
                className="mx-auto flex items-center gap-1.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-4 py-2 text-xs font-semibold text-[var(--gn-primary)] transition-colors hover:bg-[var(--gn-surface-sage)]"
              >
                {expanded ? (
                  <>
                    Show less <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    View more sizes ({hiddenCount}) <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
