import type { ComponentProps } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase";
import { ProductDetailClient } from "@/components/store/product-detail-client";
import { ProductCard, type ProductCardData } from "@/components/store/product-card";
import { LOCAL_CATALOG_PRODUCTS, GROW_BAG_SIZE_GUIDE } from "@/lib/catalog-data";
import { Container } from "@/components/ui/container";

export const instant = false;

const GROW_BAG_SIZE_GUIDE_INTRO =
  "Here is an expanded list of common grow bag sizes, including small, medium, large and extra-large variants suitable for home gardening, terrace gardening and commercial farming.";

type DetailProduct = ComponentProps<typeof ProductDetailClient>["product"];

const LOCAL_VARIANT_PRICES = [
  { suffix: "POT", name: "With Pot", multiplier: 1.0 },
  { suffix: "COVER", name: "With Plastic Cover", multiplier: 0.6 },
  { suffix: "CUTTINGS", name: "Cuttings", multiplier: 0.5 },
] as const;

function localSku(slug: string) {
  return `GN-${slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;
}

function localDescription(product: ProductCardData) {
  if (product.isPerKg || product.category?.slug === "grow-bags") {
    return "Heavy-duty, UV-stabilized HDPE grow bags made for terrace and kitchen gardens. Choose your preferred size variant; the same ₹170 per kg offer price (MRP ₹249) applies to every size.";
  }
  return `${product.name} is hand-picked from our nursery and carefully packed to arrive healthy and ready to grow. An easy, beautiful addition to your home, balcony, or garden — delivered straight to your door.`;
}

function buildLocalDetail(product: ProductCardData): DetailProduct {
  const isGrowBag = Boolean(product.isPerKg || product.category?.slug === "grow-bags");
  const regular = Number(product.regularPrice);
  const sale = product.salePrice != null ? Number(product.salePrice) : null;
  const stock = product.inventory?.available ?? 10;
  const imageUrl = product.images?.[0]?.url ?? "/aloevera plant.png";
  const sku = localSku(product.slug);

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    sku,
    shortDesc: isGrowBag
      ? "UV-stabilized HDPE grow bags — choose your preferred size variant."
      : `${product.category?.name ?? "Plant"} · Nursery-fresh and ready to grow.`,
    description: localDescription(product),
    regularPrice: regular,
    salePrice: sale,
    pricingType: isGrowBag ? "PER_KG" : "FIXED",
    pricePerKg: isGrowBag ? (sale ?? regular) : null,
    availableStock: stock,
    images: [{ id: `${product.id}-image`, url: imageUrl, altText: product.name }],
    variants: isGrowBag
      ? []
      : LOCAL_VARIANT_PRICES.map((v) => ({
          id: `${product.id}-${v.suffix.toLowerCase()}`,
          name: v.name,
          sku: `${sku}-${v.suffix}`,
          regularPrice: Math.round(regular * v.multiplier),
          salePrice: sale != null ? Math.round(sale * v.multiplier) : null,
          stock,
          imageUrl: null,
        })),
    attributes: isGrowBag
      ? [
          { key: "material", label: "Material", value: "UV-stabilized HDPE" },
          { key: "price", label: "Price", value: "₹170 per kg (MRP ₹249)" },
          { key: "best-for", label: "Best For", value: "Terrace & kitchen gardens" },
          { key: "delivery", label: "Delivery", value: "2–5 business days" },
        ]
      : [
          { key: "category", label: "Category", value: product.category?.name ?? "Plants" },
          { key: "light", label: "Light", value: "Bright, indirect sunlight" },
          { key: "water", label: "Water", value: "2–3 times a week" },
          { key: "care", label: "Care Level", value: "Easy" },
          { key: "delivery", label: "Delivery", value: "2–5 business days" },
        ],
  };
}

function ProductView({
  detail,
  related,
  showGrowBagGuide = false,
}: {
  detail: DetailProduct;
  related: ProductCardData[];
  showGrowBagGuide?: boolean;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: detail.name,
    sku: detail.sku,
    description: detail.shortDesc || detail.description || "",
    image: detail.images.map((i) => i.url),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: Number(detail.salePrice ?? detail.regularPrice),
      availability:
        detail.availableStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <Container className="py-20 lg:py-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="mb-6 flex items-center gap-2 text-xs text-[var(--gn-text-muted)]">
        <Link href="/" className="transition-colors hover:text-[var(--gn-primary)]">
          Home
        </Link>
        <span className="text-[var(--gn-border)]">/</span>
        <Link href="/shop" className="transition-colors hover:text-[var(--gn-primary)]">
          Shop
        </Link>
        <span className="text-[var(--gn-border)]">/</span>
        <span className="truncate font-medium text-[var(--gn-primary)]">{detail.name}</span>
      </nav>

      <ProductDetailClient
        product={detail}
        sizeGuide={showGrowBagGuide ? GROW_BAG_SIZE_GUIDE : undefined}
        sizeGuideIntro={showGrowBagGuide ? GROW_BAG_SIZE_GUIDE_INTRO : undefined}
      />

      {related.length > 0 && (
        <section className="mt-24 border-t border-[var(--gn-border)] pt-12 lg:mt-32">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--gn-primary)]">
                You may also like
              </h2>
              <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
                More nursery favourites picked for you.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center rounded-full border border-[var(--gn-border)] px-4 py-2 text-xs font-semibold text-[var(--gn-primary)] transition-colors hover:bg-[var(--gn-surface-sage)]"
            >
              View all plants
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}

function dbCard(p: {
  id: string;
  name: string;
  slug: string;
  regular_price: number | string;
  sale_price: number | string | null;
  rating_avg?: number | string | null;
  rating_count?: number | null;
  images?: ProductCardData["images"];
  inventory?: ProductCardData["inventory"];
  category?: ProductCardData["category"];
}): ProductCardData {
  return {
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
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const { data: dbProduct } = await supabaseAdmin
    .from("products")
    .select(
      "*, category:categories(*), images:product_images(*), variants:product_variants(*), attributes:product_attributes(*, attribute:attribute_definitions(*)), inventory(*)"
    )
    .eq("slug", slug)
    .eq("status", "PUBLISHED")
    .is("deleted_at", null)
    .single();

  if (dbProduct) {
    const { data: related } = await supabaseAdmin
      .from("products")
      .select("*, category:categories(name, slug), images:product_images(url, sort_order), inventory(available)")
      .eq("category_id", dbProduct.category_id)
      .neq("id", dbProduct.id)
      .eq("status", "PUBLISHED")
      .is("deleted_at", null)
      .limit(4);

    const inv = Array.isArray(dbProduct.inventory)
      ? dbProduct.inventory[0]
      : dbProduct.inventory;
    const images = (dbProduct.images || []) as Array<{
      id: string;
      url: string;
      alt_text: string | null;
    }>;
    const variants = (dbProduct.variants || []) as Array<{
      id: string;
      name: string;
      sku: string;
      regular_price: number;
      sale_price: number | null;
      stock: number;
      reserved: number;
      image_url: string | null;
      is_active: boolean;
    }>;
    const attrs = (dbProduct.attributes || []) as Array<{
      value: string;
      attribute: { key: string; label: string };
    }>;

    return (
      <ProductView
        detail={{
          id: dbProduct.id,
          name: dbProduct.name,
          slug: dbProduct.slug,
          sku: dbProduct.sku,
          shortDesc: dbProduct.short_desc,
          description: dbProduct.description,
          regularPrice: Number(dbProduct.regular_price),
          salePrice: dbProduct.sale_price ? Number(dbProduct.sale_price) : null,
          pricingType: dbProduct.pricing_type,
          pricePerKg: dbProduct.price_per_kg ? Number(dbProduct.price_per_kg) : null,
          availableStock: inv?.available ?? 0,
          images: images.map((i) => ({ id: i.id, url: i.url, altText: i.alt_text })),
          variants: variants
            .filter((v) => v.is_active)
            .map((v) => ({
              id: v.id,
              name: v.name,
              sku: v.sku,
              regularPrice: Number(v.regular_price),
              salePrice: v.sale_price ? Number(v.sale_price) : null,
              stock: Math.max(0, v.stock - v.reserved),
              imageUrl: v.image_url,
            })),
          attributes: attrs.map((a) => ({
            key: a.attribute.key,
            label: a.attribute.label,
            value: a.value,
          })),
        }}
        related={(related || []).map(dbCard)}
        showGrowBagGuide={
          dbProduct.category?.slug === "grow-bags" || dbProduct.pricing_type === "PER_KG"
        }
      />
    );
  }

  // Fall back to the built-in nursery catalogue (used when the database has no
  // matching product, including local/offline development).
  const local = LOCAL_CATALOG_PRODUCTS.find((p) => p.slug === slug);
  if (!local) notFound();

  const sameCategory = LOCAL_CATALOG_PRODUCTS.filter(
    (p) => p.slug !== local.slug && p.category?.slug === local.category?.slug
  );
  const others = LOCAL_CATALOG_PRODUCTS.filter(
    (p) => p.slug !== local.slug && p.category?.slug !== local.category?.slug
  );

  return (
    <ProductView
      detail={buildLocalDetail(local)}
      related={[...sameCategory, ...others].slice(0, 4)}
      showGrowBagGuide={Boolean(local.isPerKg || local.category?.slug === "grow-bags")}
    />
  );
}
