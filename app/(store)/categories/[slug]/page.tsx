import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase";
import { ProductCard } from "@/components/store/product-card";
import { LOCAL_CATALOG_PRODUCTS, GROW_BAG_SIZE_GUIDE } from "@/lib/catalog-data";
import Link from "next/link";
import { Container } from "@/components/ui/container";

export const instant = false;

const LOCAL_CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "indoor-plants":
    "Bring calm, colour, and cleaner air into your home with easy-care indoor plants raised in our nursery.",
  "outdoor-plants":
    "Sun-loving plants for balconies, terraces, and gardens — hardy, healthy, and ready to grow.",
  "flowering-plants":
    "Seasonal bloomers that add colour and fragrance to every corner of your space.",
  "plant-cuttings":
    "Fresh, viable cuttings for growers who love to propagate and watch new life take root.",
  "plant-pots":
    "Thoughtfully sized pots that pair beautifully with your plants and your home.",
  "plant-covers":
    "Protective covers that keep your plants safe and hydrated through every season.",
  "grow-bags":
    "UV-stabilized HDPE grow bags built for terrace and kitchen gardens — priced per kilogram.",
  "gardening-accessories":
    "The everyday essentials that make gardening simpler, cleaner, and more rewarding.",
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const { data: category, error: categoryError } = await supabaseAdmin
    .from("categories")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();
  if (categoryError && categoryError.code !== "PGRST116") {
    console.error("Category page category query failed:", categoryError);
  }

  const localProducts = LOCAL_CATALOG_PRODUCTS.filter((p) => p.category?.slug === slug);
  const localCategory = localProducts[0]?.category ?? null;

  if (!category && !localCategory) notFound();

  const categoryName = category?.name ?? localCategory!.name;
  const categoryDescription =
    category?.description ?? LOCAL_CATEGORY_DESCRIPTIONS[slug] ?? null;

  let dbProducts: Array<{
    id: string;
    name: string;
    slug: string;
    regular_price: number | string;
    sale_price: number | string | null;
    rating_avg: number | string | null;
    rating_count: number | null;
    images?: Array<{ url: string; altText?: string | null }>;
    inventory?: { available: number } | { available: number }[] | null;
    category?: { name: string; slug: string } | null;
  }> = [];

  let useLocalProducts = !category;
  if (category) {
    const { data: products, error } = await supabaseAdmin
      .from("products")
      .select(
        "*, category:categories(name, slug), images:product_images(url, sort_order), inventory(available)"
      )
      .eq("category_id", category.id)
      .eq("status", "PUBLISHED")
      .is("deleted_at", null);

    if (error) {
      console.error("Category page products query failed:", error);
      useLocalProducts = true;
    }
    dbProducts = products || [];
  }
  const displayedProducts = useLocalProducts ? localProducts : dbProducts;

  return (
    <Container className="py-20 lg:py-28">
      <div className="rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] p-8 sm:p-10">
        <nav className="text-xs text-[var(--gn-text-muted)]">
          <Link href="/" className="hover:underline">Home</Link> /{" "}
          <Link href="/shop" className="hover:underline">Shop</Link> /{" "}
          <span className="font-medium text-[var(--gn-primary)]">{categoryName}</span>
        </nav>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
          {categoryName}
        </h1>
        {categoryDescription && (
          <p className="mt-2 max-w-2xl text-sm text-[var(--gn-text-muted)] sm:text-base">
            {categoryDescription}
          </p>
        )}
      </div>

      {displayedProducts.length === 0 && (
        <div className="mt-10 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-12 text-center">
          <p className="text-lg font-semibold text-[var(--gn-primary)]">Coming soon</p>
          <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
            We are restocking this collection. Browse the full shop in the meantime.
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-block rounded-xl bg-[var(--gn-primary)] px-5 py-2.5 text-sm font-medium text-white"
          >
            Shop All Plants
          </Link>
        </div>
      )}

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {displayedProducts.map((p) =>
          "regular_price" in p ? (
          <ProductCard
            key={p.id}
            product={{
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
            }}
          />
          ) : (
            <ProductCard key={p.id} product={p} />
          )
        )}
      </div>

      {slug === "grow-bags" && (
        <div className="mt-12 rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-[var(--gn-primary)]">
            Common Grow Bag Sizes &amp; Suitable Plants
          </h2>
          <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
            Reference guide for choosing the right grow bag size (inches) for your plants.
          </p>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--gn-border)] text-xs uppercase text-[var(--gn-text-muted)]">
                <tr>
                  <th className="py-3 pr-4">Grow bag size (inches)</th>
                  <th className="py-3">Suitable plants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--gn-border)]">
                {GROW_BAG_SIZE_GUIDE.map((row) => (
                  <tr key={row.size}>
                    <td className="py-2.5 pr-4 font-semibold text-[var(--gn-primary)] tabular-nums">{row.size}</td>
                    <td className="py-2.5 text-[var(--gn-text-muted)]">{row.plants}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Container>
  );
}
