import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Leaf,
  Sprout,
  PackageCheck,
  Headphones,
  Shovel,
  Target,
  Eye,
  Recycle,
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
    desc: "UV-stabilized HDPE & nursery grow bags at ₹170/kg for terrace gardens.",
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

export default function AboutPage() {
  return (
    <div className="bg-[#F7F8F2] text-[#172B23]">
      {/* Section 1: About Hero */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e1f5ee] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              <Leaf className="h-3.5 w-3.5" /> Our Story
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[#123D2B] sm:text-5xl lg:leading-[1.08]">
              Growing Greener Spaces, One Plant at a Time.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#68766D] sm:text-lg">
              GreenNest is an online plant nursery and gardening destination built to make bringing living green into homes, balconies, and terraces simple and rewarding.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#123D2B] px-7 py-3.5 text-sm font-semibold text-white transition hover:opacity-95"
              >
                Explore Our Collection <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-[#123D2B] px-7 py-3.5 text-sm font-semibold text-[#123D2B] transition hover:bg-white"
              >
                Contact Us
              </Link>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#e6e3da] bg-white shadow-sm">
            <img
              src="/palm.jpg"
              alt="GreenNest botanical nursery plants"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
        </Container>
      </section>

      {/* Section 2: Who We Are */}
      <section className="border-y border-[#e6e3da] bg-white py-20 lg:py-28">
        <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              Who We Are
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#123D2B]">
              A Little More About GreenNest
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#68766D]">
              GreenNest is a plant and gardening destination dedicated to bringing nature closer to everyday life. From beautiful indoor plants to outdoor greenery and essential gardening products, we make it easier to create healthier, greener spaces.
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#68766D]">
              Whether you are styling a sunlit apartment corner, propagating cuttings, or building a productive terrace kitchen garden with UV-stabilized grow bags, our focus is on healthy plants, honest pricing, and practical care guidance.
            </p>
          </div>

          <div className="overflow-hidden rounded-3xl border border-[#e6e3da] bg-[#F7F8F2]">
            <img
              src="/calathea plant.jpg"
              alt="Indoor Calathea plant at GreenNest"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </Container>
      </section>

      {/* Section 3: Our Story */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="order-2 overflow-hidden rounded-3xl border border-[#e6e3da] bg-white lg:order-1">
            <img
              src="/aloevera plant.png"
              alt="Nursery-grown Aloe Vera plant"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              Rooted in Passion
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#123D2B]">
              Rooted in Nature, Growing with Purpose.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#68766D]">
              GreenNest began with a simple observation: finding healthy plants and durable gardening supplies online often felt complicated. We set out to bridge the gap between local nurseries and modern home gardeners.
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#68766D]">
              Today, we pair nursery-acclimated plants, propagation cuttings, and heavy-duty grow bags with a frictionless guest shopping experience — so anyone can start growing with confidence.
            </p>
          </div>
        </div>
        </Container>
      </section>

      {/* Section 4: Mission & Vision */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#e6e3da] bg-[#eef4ef] p-8 sm:p-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#123D2B] shadow-xs">
              <Target className="h-6 w-6 text-[#267A45]" />
            </div>
            <h3 className="mt-5 text-2xl font-bold text-[#123D2B]">Our Mission</h3>
            <p className="mt-3 text-base leading-relaxed text-[#172B23]/80">
              Make quality plants and gardening essentials accessible to everyone, helping people create greener and more beautiful spaces.
            </p>
          </div>

          <div className="rounded-3xl border border-[#e6e3da] bg-[#eef4ef] p-8 sm:p-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#123D2B] shadow-xs">
              <Eye className="h-6 w-6 text-[#267A45]" />
            </div>
            <h3 className="mt-5 text-2xl font-bold text-[#123D2B]">Our Vision</h3>
            <p className="mt-3 text-base leading-relaxed text-[#172B23]/80">
              To inspire a greener lifestyle by encouraging plant care, home gardening, and a closer connection with nature.
            </p>
          </div>
        </div>
        </Container>
      </section>

      {/* Section 5: What We Offer */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
            What We Offer
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#123D2B]">
            Everything You Need to Grow.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {OFFERINGS.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group flex flex-col overflow-hidden rounded-3xl border border-[#e6e3da] bg-white transition hover:shadow-md"
            >
              <div className="aspect-[4/3] overflow-hidden bg-[#eef4ef]">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="font-bold text-[#123D2B]">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-[#68766D]">{item.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#267A45]">
                  {item.cta} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
        </Container>
      </section>

      {/* Section 6: Why Choose GreenNest */}
      <section className="border-y border-[#e6e3da] bg-white py-20 lg:py-28">
        <Container>
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              Why GreenNest
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#123D2B]">
              Growing with Care, Delivering with Purpose.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE.map((w) => {
              const Icon = w.icon;
              return (
                <div
                  key={w.title}
                  className="rounded-2xl border border-[#e6e3da] bg-[#F7F8F2] p-6"
                >
                  <Icon className="h-6 w-6 text-[#267A45]" />
                  <h3 className="mt-4 font-bold text-[#123D2B]">{w.title}</h3>
                  <p className="mt-1.5 text-sm text-[#68766D]">{w.desc}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Section 8: Sustainability */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-[#e6e3da] bg-white p-8 lg:grid-cols-2 lg:p-12">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              <Recycle className="h-4 w-4" /> Sustainability
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#123D2B]">
              Small Steps Towards a Greener Tomorrow.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#68766D]">
              We believe that growing green starts with everyday choices. Through gardening essentials and a love for plants, we encourage more people to bring nature into their surroundings.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-[#172B23]">
              <li>• Reusable, long-lasting UV-stabilized grow bags</li>
              <li>• Breathable packaging designed to protect live plants</li>
              <li>• Practical plant care guides to help every plant thrive</li>
            </ul>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#e6e3da]">
            <img
              src="/chinese evergreen.png"
              alt="Thriving indoor greenery"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
        </Container>
      </section>

      {/* Section 9: Customer Testimonials */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
            Testimonials
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#123D2B]">
            What Our Customers Say.
          </h2>
        </div>
        <TestimonialSlider />
        </Container>
      </section>

      {/* Section 10: Final Call to Action */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="rounded-3xl bg-[#123D2B] px-8 py-14 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Let&apos;s Make Your Space Greener.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-white/80">
            Discover beautiful plants and gardening essentials to bring more life into your everyday spaces.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#123D2B] transition hover:opacity-90"
            >
              Shop All Plants <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/categories/grow-bags"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Explore Grow Bags
            </Link>
          </div>
        </div>
        </Container>
      </section>
    </div>
  );
}
