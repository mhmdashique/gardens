import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Headphones,
  PackageCheck,
  Recycle,
  Shovel,
  Sprout,
  Target,
} from "lucide-react";
import { TestimonialSlider } from "@/components/store/testimonial-slider";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "About Us — Our Story, Mission & Botanical Nursery",
  description:
    "Growing Greener Spaces, One Plant at a Time. Learn about GreenNest's mission, vision, nursery-grown plants, and UV-stabilized grow bags.",
};

const OFFERINGS = [
  {
    title: "Indoor & Outdoor Plants",
    desc: "Air-purifying houseplants and hardy balcony greenery grown for Indian homes.",
    cta: "Explore Plants",
    href: "/categories/indoor-plants",
    image: "/chinese evergreen.png",
  },
  {
    title: "Plant Cuttings",
    desc: "Healthy, propagation-ready cuttings for hands-on gardeners and collectors.",
    cta: "Explore Cuttings",
    href: "/categories/plant-cuttings",
    image: "/lucky bamboo.jpg",
  },
  {
    title: "Pots & Covers",
    desc: "Minimal planters and protective covers designed for healthy root growth.",
    cta: "Explore Accessories",
    href: "/categories/plant-pots",
    image: "/calathea plant.jpg",
  },
  {
    title: "Grow Bags",
    desc: "UV-stabilized HDPE & nursery grow bags at ₹170/kg (MRP ₹249) for terrace gardens.",
    cta: "Explore Grow Bags",
    href: "/categories/grow-bags",
    image: "/plant bags1.jpg",
  },
];

const WHY_CHOOSE = [
  {
    title: "Quality Plants",
    desc: "Carefully selected plants and gardening products.",
    icon: Sprout,
  },
  {
    title: "Careful Packaging",
    desc: "Packaging designed to protect products during delivery.",
    icon: PackageCheck,
  },
  {
    title: "Customer Support",
    desc: "Helpful assistance with plant selection and customer queries.",
    icon: Headphones,
  },
  {
    title: "Gardening Essentials",
    desc: "Practical products for everyday gardening needs.",
    icon: Shovel,
  },
];

const SUSTAINABILITY_POINTS = [
  "Reusable, long-lasting UV-stabilized grow bags",
  "Breathable packaging designed to protect live plants",
  "Practical plant care guides to help every plant thrive",
];

export default function AboutPage() {
  return (
    <Container className="py-10 lg:py-16">
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-[30px]">
        <Image
          src="/Background image.jpg"
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover object-[center_42%] blur-[1px]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c2e1f]/85 via-[#0c2e1f]/55 to-[#0c2e1f]/20" />
        <div className="relative z-10 flex min-h-[250px] items-center px-6 py-10 sm:min-h-[290px] sm:px-10 lg:px-14">
          <div className="max-w-2xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
              About GreenNest
            </p>
            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Growing a Greener Tomorrow Together.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 sm:text-base">
              Nursery-grown plants, UV-stabilized grow bags, and honest care guidance for greener
              Indian homes.
            </p>
          </div>
        </div>
      </section>

      {/* Our story */}
      <section className="mt-16 grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
            Our Story
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
            A Little More About GreenNest
          </h2>
          <p className="mt-4 text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
            GreenNest is a plant and gardening destination dedicated to bringing nature closer to
            everyday life. From beautiful indoor plants to outdoor greenery and essential gardening
            products, we make it easier to create healthier, greener spaces.
          </p>
          <p className="mt-4 text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
            Whether you are styling a sunlit apartment corner, propagating cuttings, or building a
            productive terrace kitchen garden with UV-stabilized grow bags, our focus is on healthy
            plants, honest pricing, and practical care guidance.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { icon: Sprout, label: "Nursery-acclimated plants" },
              { icon: Recycle, label: "Reusable grow bags" },
              { icon: Headphones, label: "Real human support" },
            ].map((pill) => {
              const Icon = pill.icon;
              return (
                <span
                  key={pill.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 py-2 text-xs font-medium text-[var(--gn-text-muted)]"
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--gn-accent)]" />
                  {pill.label}
                </span>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface-sage)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/calathea plant.jpg"
            alt="Indoor Calathea plant at GreenNest"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      </section>

      {/* Rooted in nature */}
      <section className="mt-16 grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <div className="order-2 overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] lg:order-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/aloevera plant.png"
            alt="Nursery-grown Aloe Vera plant"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
        <div className="order-1 lg:order-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
            Rooted in Passion
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
            Rooted in Nature, Growing with Purpose.
          </h2>
          <p className="mt-4 text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
            GreenNest began with a simple observation: finding healthy plants and durable gardening
            supplies online often felt complicated. We set out to bridge the gap between local
            nurseries and modern home gardeners.
          </p>
          <p className="mt-4 text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
            Today, we pair nursery-acclimated plants, propagation cuttings, and heavy-duty grow bags
            with a frictionless guest shopping experience — so anyone can start growing with
            confidence.
          </p>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
              What drives us
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              Mission &amp; Vision
            </h2>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 shadow-sm sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
              <Target className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-xl font-bold text-[var(--gn-primary)]">Our Mission</h3>
            <p className="mt-2 text-sm leading-7 text-[var(--gn-text-muted)]">
              Make quality plants and gardening essentials accessible to everyone, helping people
              create greener and more beautiful spaces.
            </p>
          </div>

          <div className="rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] p-6 sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[var(--gn-accent)] shadow-sm">
              <Eye className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-xl font-bold text-[var(--gn-primary)]">Our Vision</h3>
            <p className="mt-2 text-sm leading-7 text-[var(--gn-text-muted)]">
              To inspire a greener lifestyle by encouraging plant care, home gardening, and a closer
              connection with nature.
            </p>
          </div>
        </div>
      </section>

      {/* What we offer */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
              What we offer
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              Everything you need to grow.
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-5 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:bg-[var(--gn-surface-sage)]"
          >
            Shop all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OFFERINGS.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group flex flex-col overflow-hidden rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-sm transition hover:shadow-md"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[var(--gn-surface-sage)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-sm font-bold text-[var(--gn-primary)]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-[var(--gn-text-muted)]">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--gn-accent)]">
                  {item.cta}
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Why GreenNest */}
      <section className="mt-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
            Why GreenNest
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
            Growing with care, delivering with purpose.
          </h2>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[24px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 shadow-sm"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-sm font-bold text-[var(--gn-primary)]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-6 text-[var(--gn-text-muted)]">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sustainability */}
      <section className="mt-16 grid grid-cols-1 items-center gap-10 rounded-[30px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 shadow-sm sm:p-10 lg:grid-cols-2 lg:p-12">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
            <Recycle className="h-4 w-4" /> Sustainability
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
            Small steps towards a greener tomorrow.
          </h2>
          <p className="mt-4 text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
            We believe that growing green starts with everyday choices. Through gardening essentials
            and a love for plants, we encourage more people to bring nature into their surroundings.
          </p>
          <ul className="mt-5 space-y-2.5 text-sm text-[var(--gn-text-muted)]">
            {SUSTAINABILITY_POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gn-accent)]" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="overflow-hidden rounded-2xl border border-[var(--gn-border)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/chinese evergreen.png"
            alt="Thriving indoor greenery"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      </section>

      {/* Testimonials */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--gn-accent)]">
              Testimonials
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              What our customers say.
            </h2>
          </div>
        </div>
        <div className="mt-6">
          <TestimonialSlider />
        </div>
      </section>

      {/* CTA */}
      <section className="mt-16 rounded-[30px] bg-[var(--gn-primary)] px-8 py-14 text-center text-white sm:px-12">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Let&apos;s make your space greener.
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/80 sm:text-base">
          Discover beautiful plants and gardening essentials to bring more life into your everyday
          spaces.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[var(--gn-primary)] transition hover:opacity-90"
          >
            Shop all plants <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/categories/grow-bags"
            className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Explore grow bags
          </Link>
        </div>
      </section>
    </Container>
  );
}
