import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  FileText,
  Headphones,
  Leaf,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { supabaseAdmin } from "@/lib/supabase";
import { ProductCard } from "@/components/store/product-card";
import { SpacesWeServe } from "@/components/store/spaces-we-serve";
import { CareOfferModal } from "@/components/store/care-offer-modal";
import { GrowBagMarquee } from "@/components/store/grow-bag-marquee";
import { GrowBagSizeGuide } from "@/components/store/grow-bag-size-guide";
import { LOCAL_CATALOG_PRODUCTS } from "@/lib/catalog-data";
import { CARE_PLANS } from "@/lib/care-tips";
import {
  HOMEPAGE_FAQ_SEEDS,
  resolveHomepageContent,
} from "@/lib/homepage-content";
import { formatINR } from "@/lib/utils";
import { Container } from "@/components/ui/container";

export const instant = false;

const PROOF_POINT_ICONS = {
  leaf: Leaf,
  shield: ShieldCheck,
  support: Headphones,
  truck: Truck,
} as const;

function formatGrowBagPrices(text: string, regularPrice: number, salePrice: number) {
  return text
    .replace(/\{\{bag_mrp\}\}/g, String(regularPrice))
    .replace(/\{\{bag_offer\}\}/g, String(salePrice));
}

export default async function HomePage() {
  const [productsRes, blogRes, sectionsRes, faqsRes] = await Promise.all([
    supabaseAdmin
      .from("products")
      .select("*, category:categories(name, slug), images:product_images(url, sort_order), inventory(available)")
      .eq("status", "PUBLISHED")
      .is("deleted_at", null)
      .order("is_best_seller", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(12),
    supabaseAdmin
      .from("blog_posts")
      .select("*, category:blog_categories(name)")
      .eq("status", "PUBLISHED")
      .order("published_at", { ascending: false })
      .limit(3),
    supabaseAdmin
      .from("homepage_sections")
      .select("section_key, content, is_active"),
    supabaseAdmin
      .from("faqs")
      .select("id, question, answer, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
  ]);

  if (productsRes.error) console.error("Home page products query failed:", productsRes.error);
  if (blogRes.error) console.error("Home page blog query failed:", blogRes.error);
  if (sectionsRes.error) console.error("Home page content query failed:", sectionsRes.error);
  if (faqsRes.error) console.error("Home page FAQs query failed:", faqsRes.error);

  const dbProducts = (productsRes.data || []).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    regularPrice: Number(p.regular_price),
    salePrice: p.sale_price == null ? null : Number(p.sale_price),
    ratingAvg: Number(p.rating_avg || 4.8),
    ratingCount: p.rating_count || 0,
    images: p.images || [],
    inventory: Array.isArray(p.inventory) ? p.inventory[0] : p.inventory,
    category: p.category,
  }));

  const allProducts = productsRes.error ? LOCAL_CATALOG_PRODUCTS : dbProducts;
  const homepage = resolveHomepageContent(sectionsRes.data || []);
  const faqs =
    faqsRes.error || !faqsRes.data?.length ? HOMEPAGE_FAQ_SEEDS : faqsRes.data;
  const growBagProduct = (productsRes.data || []).find(
    (product) => product.category?.slug === "grow-bags"
  );
  const growBagRegularPrice = Number(growBagProduct?.regular_price ?? 249);
  const growBagSalePrice = Number(
    growBagProduct?.sale_price ?? growBagProduct?.regular_price ?? 170
  );
  const blogPosts = blogRes.data || [];
  const carePlan = CARE_PLANS[0];
  const careDiscount = carePlan.originalPrice
    ? Math.round((1 - carePlan.price / carePlan.originalPrice) * 100)
    : 0;

  return (
    <div>
      {/* Top offers: care guide + grow bags */}
      {homepage.enabled.offers && (
      <div className="gn-offer-bar bg-[var(--gn-primary)] text-white">
        <Container className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 py-3 text-center text-[10px] font-medium tracking-wide sm:py-3.5 sm:text-xs">
          <Link
            href={homepage.care_guide.buttonHref}
            className="group inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
          >
            <span className="gn-blink inline-flex items-center gap-1 rounded-full bg-[var(--gn-accent)] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white sm:text-[10px]">
              <Sparkles className="h-3 w-3" /> {homepage.offers.careLabel}
            </span>
            <span>
              {homepage.offers.careCopy}{" "}
              <span className="font-bold">{formatINR(carePlan.price)}</span>{" "}
              {carePlan.originalPrice && (
                <span className="text-white/55 line-through">
                  {formatINR(carePlan.originalPrice)}
                </span>
              )}
            </span>
            <span className="hidden items-center gap-1 font-semibold text-white/85 underline-offset-2 group-hover:underline md:inline-flex">
              {homepage.offers.careAction} <ArrowRight className="h-3 w-3" />
            </span>
          </Link>

          <span aria-hidden="true" className="hidden h-3 w-px bg-white/25 sm:block" />

          <Link
            href={homepage.offers.growBagHref}
            className="group inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
          >
            <span className="gn-pulse-soft inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-white sm:text-[10px]">
              <Leaf className="h-3 w-3" /> {homepage.offers.growBagLabel}
            </span>
            <span>
              {homepage.offers.growBagCopy}{" "}
              <span className="text-white/55 line-through">
                {formatINR(growBagRegularPrice)}
              </span>{" "}
              <span className="font-bold">{formatINR(growBagSalePrice)}</span>/kg
            </span>
            <span className="hidden items-center gap-1 font-semibold text-white/85 underline-offset-2 group-hover:underline md:inline-flex">
              {homepage.offers.growBagAction} <ArrowRight className="h-3 w-3" />
            </span>
          </Link>
        </Container>
      </div>
      )}

      {/* Hero Section */}
      {homepage.enabled.hero && (
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f4f3ee] via-[#f8f7f3] to-[#e9efe8] py-16 lg:py-24">
        <Container className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-[80px]">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3eedf] px-3.5 py-1.5 text-xs font-semibold text-[#1d5e3a]">
              <Leaf className="h-3.5 w-3.5 text-[#2d8a4e]" />
              {homepage.hero.eyebrow}
            </span>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-[#0c2e1f] sm:text-5xl lg:max-w-[700px] lg:text-[54px] lg:leading-[1.08]">
              {homepage.hero.headingLead}{" "}
              <span className="relative inline-block text-[#4a8c38]">
                {homepage.hero.headingHighlight}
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
              {homepage.hero.headingTail}
            </h1>
            <p className="mt-5 max-w-xl text-base text-[var(--gn-text-muted)] sm:text-lg">
              {homepage.hero.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={homepage.hero.primaryCtaHref}
                className="inline-flex items-center gap-2 rounded-full bg-[#0c2e1f] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              >
                {homepage.hero.primaryCtaLabel} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={homepage.hero.secondaryCtaHref}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--gn-border)] bg-white/80 px-7 py-3.5 text-sm font-semibold text-[#0c2e1f] transition hover:bg-white"
              >
                {homepage.hero.secondaryCtaLabel}
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4 border-t border-[#e6e3da] pt-6 sm:grid-cols-4">
              {homepage.hero.proofPoints.map((point) => {
                const Icon = PROOF_POINT_ICONS[point.icon];
                return (
                  <div
                    key={point.label}
                    className="flex items-center gap-2 text-xs font-medium text-[#0c2e1f]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#2d8a4e]" />
                    <span>{point.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative mx-auto aspect-[5/6] max-h-[576px] w-[90%] max-w-[480px] overflow-hidden rounded-[28px] border border-[var(--gn-border)] bg-white shadow-xl">
            <Image
              src={homepage.hero.imageUrl}
              alt={homepage.hero.imageAlt}
              fill
              preload
              sizes="(min-width: 1280px) 480px, (min-width: 1024px) 38vw, (min-width: 640px) 480px, 82vw"
              className="object-cover"
            />
          </div>
        </Container>
      </section>
      )}

      {/* Grow Bag Price Marquee */}
      {homepage.enabled.grow_bag_marquee && <GrowBagMarquee
        content={homepage.grow_bag_marquee}
        regularPrice={growBagRegularPrice}
        salePrice={growBagSalePrice}
      />}

      {/* All Products Grid on Main Page */}
      {homepage.enabled.products && (
      <section className="py-20 lg:py-28">
        <Container>
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              {homepage.products.title}
            </h2>
            <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
              {formatGrowBagPrices(
                homepage.products.description,
                growBagRegularPrice,
                growBagSalePrice
              )}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {allProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <Link
            href={homepage.products.viewAllHref}
            className="mx-auto mt-10 flex w-fit items-center gap-2 rounded-full bg-[var(--gn-primary)] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
          >
            {homepage.products.viewAllLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        </Container>
      </section>
      )}

      {/* Grow Bag Size Guide */}
      {homepage.enabled.grow_bag_sizes && (
        <GrowBagSizeGuide content={homepage.grow_bag_sizes} />
      )}

      {/* Places We Serve */}
      {homepage.enabled.spaces_we_serve && (
        <SpacesWeServe content={homepage.spaces_we_serve} />
      )}

      {/* About GreenNest Section */}
      {homepage.enabled.about && (
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-[#e6e3da] bg-[#eef4ef] p-8 lg:grid-cols-2 lg:p-12">
          <div className="overflow-hidden rounded-2xl border border-[#e6e3da] bg-white shadow-sm">
            <img
              src={homepage.about.imageUrl}
              alt={homepage.about.imageAlt}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
              <Leaf className="h-3.5 w-3.5" /> {homepage.about.eyebrow}
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#0c2e1f] sm:text-4xl">
              {homepage.about.title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#566259]">
              {homepage.about.description}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {homepage.about.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0c2e1f]"
                >
                  {formatGrowBagPrices(tag, growBagRegularPrice, growBagSalePrice)}
                </span>
              ))}
            </div>
            <Link
              href={homepage.about.ctaHref}
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#0c2e1f] px-7 py-3 text-sm font-semibold text-white transition hover:opacity-95"
            >
              {homepage.about.ctaLabel} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        </Container>
      </section>
      )}

      {/* Care Tips PDF Pricing */}
      {homepage.enabled.care_guide && (
      <section className="py-20 lg:py-28">
        <Container>
          <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
            {/* Visual */}
            <div className="relative mx-auto w-full max-w-[420px]">
              <div className="relative overflow-hidden rounded-t-[210px] rounded-b-[32px] border border-[var(--gn-border)] bg-[var(--gn-surface-sage)]">
                <div className="relative aspect-[4/5]">
                  <Image
                    src={homepage.care_guide.imageUrl}
                    alt={homepage.care_guide.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 420px, 82vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c2e1f]/25 via-transparent to-transparent" />
                </div>
                <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--gn-primary)] backdrop-blur">
                  <FileText className="h-3.5 w-3.5" /> {homepage.care_guide.badge}
                </span>
              </div>

              {/* Secondary image */}
              <div className="absolute -right-3 top-28 hidden h-28 w-28 overflow-hidden rounded-[24px] border-4 border-[var(--gn-bg)] shadow-lg sm:block lg:-right-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={homepage.care_guide.secondaryImageUrl}
                  alt={homepage.care_guide.secondaryImageAlt}
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Price card */}
              <div className="relative z-10 -mt-12 rounded-[28px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 shadow-[0_30px_60px_-40px_rgba(12,46,31,0.45)] sm:p-7">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--gn-text-muted)]">
                    One-time payment
                  </span>
                  {careDiscount > 0 && (
                    <span className="rounded-full bg-[var(--gn-surface-sage)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--gn-accent)]">
                      Limited offer · Save {careDiscount}%
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-end justify-between gap-3">
                  <div className="flex items-end gap-2">
                    <span className="text-4xl font-bold leading-none tabular-nums text-[var(--gn-primary)]">
                      {formatINR(carePlan.price)}
                    </span>
                    {carePlan.originalPrice && (
                      <span className="pb-1 text-sm line-through text-[var(--gn-text-muted)]">
                        {formatINR(carePlan.originalPrice)}
                      </span>
                    )}
                  </div>
                  <Leaf className="h-5 w-5 text-[var(--gn-accent)]" />
                </div>

                <Link
                  href="/plant-care-tips"
                  className="group mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-95"
                >
                  {homepage.care_guide.buttonLabel}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[var(--gn-text-muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--gn-accent)]" />{" "}
                  {homepage.care_guide.paymentNote}
                </p>
              </div>
            </div>

            {/* Content */}
            <div>
              <span className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--gn-accent)]">
                <span className="h-px w-8 bg-[var(--gn-accent)]" /> {homepage.care_guide.eyebrow}
              </span>

              <h2 className="mt-4 text-3xl font-bold leading-[1.1] tracking-tight text-[var(--gn-primary)] sm:text-4xl lg:text-[2.9rem]">
                {homepage.care_guide.title}
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--gn-text-muted)] sm:text-base">
                {homepage.care_guide.description}
              </p>

              <div className="mt-8 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--gn-text-muted)]">
                Inside the guide
                <span className="h-px flex-1 bg-[var(--gn-border)]" />
              </div>

              <ul className="mt-5 grid grid-cols-1 gap-x-8 gap-y-3.5 text-sm sm:grid-cols-2">
                {homepage.care_guide.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gn-accent)]"
                      strokeWidth={2.5}
                    />
                    <span className="leading-snug text-[var(--gn-text-muted)]">{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[var(--gn-border)] pt-6 text-xs font-medium text-[var(--gn-text-muted)]">
                {homepage.care_guide.benefits.map((benefit, index) => {
                  const BenefitIcon = [Download, RefreshCw, Headphones][index % 3];
                  return (
                    <span key={benefit} className="inline-flex items-center gap-1.5">
                      <BenefitIcon className="h-4 w-4 text-[var(--gn-accent)]" /> {benefit}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </Container>
      </section>
      )}

      {/* FAQ Section */}
      {homepage.enabled.faq && (
      <section className="py-20 lg:py-28">
        <Container>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:gap-12">
          <div>
            <span className="inline-flex items-center rounded-full bg-[var(--gn-surface-sage)] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#267A45]">
            {homepage.faq.eyebrow}
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
            {homepage.faq.title}
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-[var(--gn-text-muted)]">
            {homepage.faq.description}
            </p>
            <Link
            href={homepage.faq.helpHref}
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--gn-accent)] hover:underline"
            >
            {homepage.faq.helpLabel} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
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
                  {formatGrowBagPrices(
                    faq.answer,
                    growBagRegularPrice,
                    growBagSalePrice
                  )}
                </p>
              </details>
            ))}
          </div>
        </div>
        </Container>
      </section>
      )}

      {/* Dark Green Promo Banner */}
      {homepage.enabled.promo && (
      <section className="py-20 lg:py-28">
        <Container>
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-[var(--gn-primary)] px-8 py-10 text-white sm:flex-row">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
              <Leaf className="h-6 w-6 text-[var(--gn-accent)]" />
            </span>
            <div>
              <h3 className="text-xl font-bold sm:text-2xl">{homepage.promo.title}</h3>
              <p className="text-sm text-white/75">{homepage.promo.description}</p>
            </div>
          </div>
          <Link
            href={homepage.promo.buttonHref}
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[var(--gn-primary)] transition hover:opacity-90"
          >
            {homepage.promo.buttonLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        </Container>
      </section>
      )}

      {/* Blog Previews */}
      {homepage.enabled.blog && blogPosts.length > 0 && (
        <section className="py-20 lg:py-28">
          <Container>
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-3xl">
              {homepage.blog.title}
            </h2>
            <Link
              href={homepage.blog.viewAllHref}
              className="text-sm font-semibold text-[var(--gn-accent)] hover:underline"
            >
              {homepage.blog.viewAllLabel}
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

      {homepage.enabled.care_guide && <CareOfferModal />}
    </div>
  );
}
