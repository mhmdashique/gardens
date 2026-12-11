import { supabaseAdmin } from "@/lib/supabase";
import { ProductCard } from "@/components/store/product-card";
import { LOCAL_CATALOG_PRODUCTS, GROW_BAG_SIZE_GUIDE } from "@/lib/catalog-data";
import Link from "next/link";
import { Container } from "@/components/ui/container";

export const instant = false;

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    category?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1"));
  const pageSize = 12;

  const { data: categories, error: categoriesError } = await supabaseAdmin
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });
  if (categoriesError) console.error("Shop categories query failed:", categoriesError);

  let query = supabaseAdmin
    .from("products")
    .select("*, category:categories(name, slug), images:product_images(url, sort_order), inventory(available)", {
      count: "exact",
    })
    .eq("status", "PUBLISHED")
    .is("deleted_at", null);

  if (sp.category) {
    const cat = (categories || []).find((c) => c.slug === sp.category);
    if (cat) query = query.eq("category_id", cat.id);
  }
  if (sp.search) {
    query = query.ilike("name", `%${sp.search}%`);
  }

  if (sp.sort === "price_asc") query = query.order("regular_price", { ascending: true });
  else if (sp.sort === "price_desc") query = query.order("regular_price", { ascending: false });
  else if (sp.sort === "newest") query = query.order("created_at", { ascending: false });
  else query = query.order("is_best_seller", { ascending: false });

  const { data: products, count: total, error: productsError } = await query.range(
    (page - 1) * pageSize,
    page * pageSize - 1
  );
  if (productsError) console.error("Shop products query failed:", productsError);

  const filteredLocal = LOCAL_CATALOG_PRODUCTS.filter((p) => {
    if (sp.category && p.category?.slug !== sp.category) return false;
    if (sp.search && !p.name.toLowerCase().includes(sp.search.toLowerCase())) return false;
    return true;
  });

  const dbProducts = (products || []).map((p) => ({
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

  const allProducts =
    productsError || categoriesError ? filteredLocal : dbProducts;
  const displayedTotal =
    productsError || categoriesError ? filteredLocal.length : total ?? 0;

  return (
    <Container className="py-20 lg:py-28">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--gn-border)] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--gn-primary)]">
            {sp.search ? `Search: "${sp.search}"` : "Shop All Plants & Grow Bags"}
          </h1>
          <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
            Showing {allProducts.length} of {displayedTotal} products
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/shop?sort=popular"
            className={`rounded-xl px-3 py-1.5 ${!sp.sort || sp.sort === "popular" ? "bg-[var(--gn-primary)] text-white" : "border border-[var(--gn-border)] bg-white"}`}
          >
            Popular
          </Link>
          <Link
            href="/shop?sort=newest"
            className={`rounded-xl px-3 py-1.5 ${sp.sort === "newest" ? "bg-[var(--gn-primary)] text-white" : "border border-[var(--gn-border)] bg-white"}`}
          >
            New Arrivals
          </Link>
          <Link
            href="/shop?sort=price_asc"
            className={`rounded-xl px-3 py-1.5 ${sp.sort === "price_asc" ? "bg-[var(--gn-primary)] text-white" : "border border-[var(--gn-border)] bg-white"}`}
          >
            Price: Low to High
          </Link>
          <Link
            href="/shop?sort=price_desc"
            className={`rounded-xl px-3 py-1.5 ${sp.sort === "price_desc" ? "bg-[var(--gn-primary)] text-white" : "border border-[var(--gn-border)] bg-white"}`}
          >
            Price: High to Low
          </Link>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-4">
        <aside className="space-y-6">
          <div className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5">
            <h2 className="font-semibold text-[var(--gn-primary)]">Categories</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/shop"
                  className={`block rounded-lg px-2.5 py-1.5 ${!sp.category ? "bg-[var(--gn-surface-sage)] font-semibold text-[var(--gn-primary)]" : "hover:bg-[var(--gn-surface-sage)]"}`}
                >
                  All Products
                </Link>
              </li>
              {(categories || []).map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/shop?category=${c.slug}`}
                    className={`block rounded-lg px-2.5 py-1.5 ${sp.category === c.slug ? "bg-[var(--gn-surface-sage)] font-semibold text-[var(--gn-primary)]" : "hover:bg-[var(--gn-surface-sage)]"}`}
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="lg:col-span-3 space-y-10">
          {allProducts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-12 text-center">
              <p className="text-lg font-semibold text-[var(--gn-primary)]">No matching products found</p>
              <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
                Try clearing your filters or searching for another plant or grow bag.
              </p>
              <Link
                href="/shop"
                className="mt-5 inline-block rounded-xl bg-[var(--gn-primary)] px-5 py-2.5 text-sm font-medium text-white"
              >
                Reset Filters
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {allProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {(!sp.category || sp.category === "grow-bags") && (
            <div className="rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6">
              <h2 className="text-xl font-bold text-[var(--gn-primary)]">
                Common Grow Bag Sizes &amp; Suitable Plants
              </h2>
              <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
                Choose the right grow bag size (in inches) for your terrace or kitchen garden.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--gn-border)] text-xs uppercase text-[var(--gn-text-muted)]">
                    <tr>
                      <th className="py-2.5 pr-4">Grow bag size (inches)</th>
                      <th className="py-2.5">Suitable plants</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--gn-border)]">
                    {GROW_BAG_SIZE_GUIDE.map((row) => (
                      <tr key={row.size}>
                        <td className="py-2 pr-4 font-semibold text-[var(--gn-primary)] tabular-nums">{row.size}</td>
                        <td className="py-2 text-[var(--gn-text-muted)]">{row.plants}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
