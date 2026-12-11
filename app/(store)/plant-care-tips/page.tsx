import Link from "next/link";
import { ArrowRight, BookOpen, Leaf, ShieldCheck, Sprout, Star } from "lucide-react";
import { Container } from "@/components/ui/container";
import { CareTipsClient } from "@/components/store/care-tips-client";

export const metadata = {
  title: "Plant Care Tips & Guides",
  description:
    "Free plant care habits plus premium guides, personalised care plans, and expert consultations from GreenNest.",
};

export default function PlantCareTipsPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[var(--gn-border)] bg-[var(--gn-bg)]">
        <div className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-[var(--gn-accent)]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/4 h-[320px] w-[320px] rounded-full bg-[#1d9e75]/10 blur-3xl" />

        <Container className="relative grid grid-cols-1 items-center gap-12 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
              <Sprout className="h-4 w-4" />
              Plant care studio
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-[var(--gn-primary)] sm:text-5xl lg:text-[3.4rem]">
              Care that keeps your plants thriving.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--gn-text-muted)]">
              Practical tips you can use today, plus a downloadable care guide from our nursery team
              for plant parents who want their green corner to really flourish.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="#plans"
                className="inline-flex items-center gap-2 rounded-2xl bg-[var(--gn-primary)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Explore care plans <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#free-tips"
                className="inline-flex items-center gap-2 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-3.5 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-surface-sage)]"
              >
                Read free tips
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-[var(--gn-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-[var(--gn-accent)] text-[var(--gn-accent)]" />
                Written by our nursery team
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
                Secure one-time payment
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-[var(--gn-accent)]" />
                Lifetime access & updates
              </span>
            </div>
          </div>

          {/* Decorative arched card */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="rounded-t-[220px] rounded-b-[36px] border border-[var(--gn-border)] bg-gradient-to-b from-[#e8f1ea] via-[#f3f7f2] to-[#fdfcf8] p-6 pb-8 shadow-sm">
              <div className="flex flex-col items-center px-4 pt-16 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--gn-surface)] text-[var(--gn-accent)] shadow-sm">
                  <Leaf className="h-8 w-8" />
                </span>
                <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gn-accent)]">
                  Today&apos;s reminder
                </p>
                <p className="mt-3 text-xl font-semibold leading-snug text-[var(--gn-primary)]">
                  &ldquo;Check the soil before you check your calendar.&rdquo;
                </p>
                <p className="mt-3 text-sm text-[var(--gn-text-muted)]">
                  Water only when the top two inches are dry.
                </p>

                <div className="mt-8 grid w-full grid-cols-3 gap-2">
                  {[
                    { value: "25+", label: "Plants covered" },
                    { value: "40+", label: "Guide pages" },
                    { value: "4.9", label: "Parent rating" },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)]/80 px-2 py-3"
                    >
                      <p className="text-lg font-bold tabular-nums text-[var(--gn-primary)]">{stat.value}</p>
                      <p className="mt-0.5 text-[10px] leading-tight text-[var(--gn-text-muted)]">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <CareTipsClient />
    </>
  );
}
