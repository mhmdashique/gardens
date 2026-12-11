"use client";

import { useState } from "react";
import Link from "next/link";
import type { ComponentType } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  ChevronDown,
  Dumbbell,
  GraduationCap,
  Home,
  Hotel,
  Store,
  Sun,
  UtensilsCrossed,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import {
  HOME_CONTENT_DEFAULTS,
  type SpacesWeServeContent,
} from "@/lib/homepage-content";

type PlaceIcon = ComponentType<{ className?: string }>;

const INITIAL_VISIBLE_COUNT = 5;

const PLACE_ICONS: Record<SpacesWeServeContent["places"][number]["icon"], PlaceIcon> = {
  home: Home,
  building: Building2,
  briefcase: Briefcase,
  store: Store,
  fitness: Dumbbell,
  hotel: Hotel,
  restaurant: UtensilsCrossed,
  school: GraduationCap,
  sun: Sun,
};

export function SpacesWeServe({
  content = HOME_CONTENT_DEFAULTS.spaces_we_serve,
}: {
  content?: SpacesWeServeContent;
}) {
  const [expanded, setExpanded] = useState(false);
  const visiblePlaces = expanded
    ? content.places
    : content.places.slice(0, INITIAL_VISIBLE_COUNT);

  return (
    <section id="spaces-we-serve" className="py-20 lg:py-28">
      <Container>
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gn-surface-sage)] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
            <Home className="h-3.5 w-3.5" /> {content.eyebrow}
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
            {content.title}
          </h2>
          <p className="mt-2 text-sm text-[var(--gn-text-muted)] sm:text-base">
            {content.description}
          </p>
        </div>

        <div
          id="spaces-we-serve-grid"
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {visiblePlaces.map(({ name, description, image, icon }) => {
            const Icon = PLACE_ICONS[icon];
            return (
            <article
              key={name}
              className="group flex flex-col overflow-hidden rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] transition duration-300 hover:-translate-y-0.5 hover:border-[var(--gn-primary)]/15 hover:shadow-[0_24px_50px_-32px_rgba(12,46,31,0.55)]"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-[var(--gn-surface-sage)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image}
                  alt={name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 text-[var(--gn-accent)] shadow-sm backdrop-blur">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="p-5">
                <h3 className="text-sm font-semibold text-[var(--gn-text)]">{name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--gn-text-muted)]">
                  {description}
                </p>
              </div>
            </article>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-controls="spaces-we-serve-grid"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-surface-sage)]"
          >
            {expanded ? content.viewLessLabel : content.viewMoreLabel}
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
            />
          </button>
          <Link
            href={content.contactHref}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-95"
          >
            {content.contactLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Container>
    </section>
  );
}
