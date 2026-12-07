import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Leaf, ShieldCheck, Headphones, Truck, ChevronDown } from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { ProductCard } from "@/components/store/product-card";
import { LOCAL_CATALOG_PRODUCTS } from "@/lib/catalog-data";
import { Container } from "@/components/ui/container";

export const instant = false;

export default async function HomePage() {
  const [productsRes, blogRes] = await Promise.all([
    supabaseAdmin
      .from("products")
      .select("*, category:categories(name, slug), images:product_images(url, sort_order), inventory(available)")
      .eq("status", "PUBLISHED")
      .is("deleted_at", null)
      .limit(12),
    supabaseAdmin
      .from("blog_posts")
      .select("*, category:blog_categories(name)")
      .eq("status", "PUBLISHED")
      .order("published_at", { ascending: false })
      .limit(3),
  ]);

  const dbProducts = (productsRes.data || []).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    regularPrice: Number(p.regular_price),
    salePrice: p.sale_price ? Number(p.sale_price) : null,
    ratingAvg: Number(p.rating_avg || 4.8),
    ratingCount: p.rating_count || 0,
    images: p.images || [],
    inventory: Array.isArray(p.inventory) ? p.inventory[0] : p.inventory,
    category: p.category,
  }));

  const allProducts = [...LOCAL_CATALOG_PRODUCTS, ...dbProducts];
  const blogPosts = blogRes.data || [];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f4f3ee] via-[#f8f7f3] to-[#e9efe8] py-16 lg:py-24">
        <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-[80px]">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3eedf] px-3.5 py-1.5 text-xs font-semibold text-[#1d5e3a]">
              <Leaf className="h-3.5 w-3.5 text-[#2d8a4e]" />
              Bring Nature Home
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[#0c2e1f] sm:text-5xl lg:max-w-[700px] lg:text-[54px] lg:leading-[1.08]">
              Bring living green into{" "}
              <span className="relative inline-block text-[#4a8c38]">
                every
                <svg
                  viewBox="0 0 120 12"
                  className="absolute -bottom-1 left-0 w-full text-[#4a8c38]"
                  fill="none"
                >
                  <path
                    d="M2 9C35 3 85 3 118 8"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{" "}
              corner.
            </h1>
            <p className="mt-5 max-w-xl text-base text-[var(--gn-text-muted)] sm:text-lg">
              Premium quality plants for a healthier, happier, and more beautiful space — delivered directly from our nursery with zero-friction guest checkout.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#0c2e1f] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              >
                Shop All Plants <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] bg-white/80 px-7 py-3.5 text-sm font-semibold text-[#0c2e1f] transition hover:bg-white"
              >
                ▶ Learn More
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[#e6e3da] pt-6 sm:grid-cols-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#0c2e1f]">
                <Leaf className="h-4 w-4 shrink-0 text-[#2d8a4e]" />
                <span>Premium Quality Plants</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#0c2e1f]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#2d8a4e]" />
                <span>Trusted by Garden Lovers</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#0c2e1f]">
                <Headphones className="h-4 w-4 shrink-0 text-[#2d8a4e]" />
                <span>Expert Support</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#0c2e1f]">
                <Truck className="h-4 w-4 shrink-0 text-[#2d8a4e]" />
                <span>Fast &amp; Reliable Delivery</span>
              </div>
            </div>
          </div>

          <div className="relative mx-auto aspect-[5/6] max-h-[576px] w-[90%] max-w-[480px] overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-white shadow-xl">
            <Image
              src="/calathea plant.jpg"
              alt="Calathea plant in a pot"
              fill
              preload
              sizes="(min-width: 1280px) 480px, (min-width: 1024px) 38vw, (min-width: 640px) 480px, 82vw"
              className="object-cover"
            />
          </div>
        </Container>
      </section>

      {/* All Products Grid on Main Page */}
      <section className="py-20 lg:py-28">
        <Container>
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              All Plants &amp; Grow Bags
            </h2>
            <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
              Choose With Pot (100%), Plastic Cover (60%), or Cuttings (50%) — Grow Bags at ₹170/kg.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {allProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <Link
            href="/shop"
            className="mx-auto mt-10 flex w-fit items-center gap-2 rounded-full bg-[var(--gn-primary)] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </Container>
      </section>

      {/* About GreenNest Section */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-[#e6e3da] bg-[#eef4ef] p-8 lg:grid-cols-2 lg:p-12">
          <div className="overflow-hidden rounded-2xl border border-[#e6e3da] bg-white shadow-sm">
            <img
              src="/calathea plant.jpg"
              alt="About GreenNest botanical nursery"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              <Leaf className="h-3.5 w-3.5" /> About GreenNest
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#0c2e1f] sm:text-4xl">
              Growing Greener Spaces, One Plant at a Time.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#566259]">
              GreenNest is a plant and gardening destination dedicated to bringing nature closer to everyday life. From nursery-grown indoor and outdoor plants to propagation cuttings and UV-stabilized grow bags, we make it easy to create healthier, greener spaces.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0c2e1f]">
                Nursery-Grown Plants
              </span>
              <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0c2e1f]">
                UV-Stabilized Grow Bags (₹170/kg)
              </span>
            </div>
            <Link
              href="/about"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#0c2e1f] px-7 py-3 text-sm font-semibold text-white transition hover:opacity-95"
            >
              Explore Our Story <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        </Container>
      </section>

      {/* FAQ Section */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-12">
          <div>
            <span className="inline-flex items-center rounded-full bg-[var(--gn-surface-sage)] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              Frequently Asked Questions
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
              Answers for every kind of gardener.
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--gn-text-muted)]">
              From choosing the right plant to delivery and plant care, here are answers to the questions we hear most often.
            </p>
            <Link
              href="/support"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--gn-accent)] hover:underline"
            >
              Visit the Help Center <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-3">
            {[
              {
                question: "How do I choose the right plant for my home?",
                answer:
                  "Consider the amount of natural light, available space, and how often you can water. Indoor plants such as Aglaonema and Philodendron suit lower-light homes, while outdoor plants and succulents generally need brighter conditions.",
              },
              {
                question: "Do you deliver plants across India?",
                answer:
                  "Delivery availability depends on your location and the plant type. Enter your delivery address during checkout to confirm shipping availability and see the applicable delivery charge.",
              },
              {
                question: "How are plants packed for delivery?",
                answer:
                  "Plants are securely packed to protect the foliage, soil, and pots during transit. Grow bags and heavier items are packed separately where required.",
              },
              {
                question: "What should I do when my plant arrives?",
                answer:
                  "Open the package carefully, remove loose packing material, and place the plant in bright, indirect light for a day. Check the soil moisture and avoid repotting or fertilizing immediately.",
              },
              {
                question: "What is included with a cutting or grow bag order?",
                answer:
                  "Each product page lists exactly what is included. A cutting may be offered with or without a pot or growing medium, while grow bags are sold at ₹170/kg unless otherwise shown.",
              },
              {
                question: "Can I get help if my plant arrives damaged?",
                answer:
                  "Yes. Please contact us through the Help Center and include your order number and clear photos of the package and plant. Our support team will review the issue and guide you on the next steps.",
              },
            ].map((faq, index) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-5 py-1"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold text-[var(--gn-text)] marker:hidden">
                  <span>
                    <span className="mr-3 text-xs text-[var(--gn-accent)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {faq.question}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-[var(--gn-accent)] transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="pb-5 pr-8 text-sm leading-relaxed text-[var(--gn-text-muted)]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
        </Container>
      </section>

      {/* Dark Green Promo Banner */}
      <section className="py-20 lg:py-28">
        <Container>
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-[var(--gn-primary)] px-8 py-10 text-white sm:flex-row">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
              <Leaf className="h-6 w-6 text-[var(--gn-accent)]" />
            </span>
            <div>
              <h3 className="text-xl font-bold sm:text-2xl">A Greener Home. A Happier You.</h3>
              <p className="text-sm text-white/75">Let nature be part of your life.</p>
            </div>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:opacity-90"
          >
            Shop Now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        </Container>
      </section>

      {/* Blog Previews */}
      {blogPosts.length > 0 && (
        <section className="py-20 lg:py-28">
          <Container>
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              Gardening Guides &amp; Plant Care
            </h2>
            <Link href="/blog" className="text-sm font-semibold text-[var(--gn-accent)] hover:underline">
              View All →
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {blogPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 transition hover:shadow-md"
              >
                <span className="text-xs font-semibold text-[var(--gn-accent)]">
                  {post.category?.name}
                </span>
                <h3 className="mt-2 font-semibold text-[var(--gn-text)]">{post.title}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-[var(--gn-text-muted)]">{post.excerpt}</p>
              </Link>
            ))}
          </div>
          </Container>
        </section>
      )}
    </div>
  );
}
