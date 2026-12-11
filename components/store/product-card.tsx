"use client";

import Link from "next/link";
import { ShoppingBag, Star } from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  regularPrice: number | string;
  salePrice?: number | string | null;
  ratingAvg?: number | string;
  ratingCount?: number;
  images?: Array<{ url: string; altText?: string | null }>;
  inventory?: { available: number } | null;
  category?: { name: string; slug: string } | null;
  isPlant?: boolean;
  isPerKg?: boolean;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addToCart } = useGuestStore();

  const showPlantVariants =
    product.isPlant !== false && product.category?.slug !== "grow-bags";
  const isPerKg = product.isPerKg || product.category?.slug === "grow-bags";
  const hasMoreVariants = showPlantVariants || isPerKg;

  const regular = Number(product.regularPrice);
  const sale = product.salePrice ? Number(product.salePrice) : null;
  const displayPrice = sale ?? regular;
  const discountPct = sale && regular > sale ? Math.round(((regular - sale) / regular) * 100) : 0;
  const available = product.inventory?.available ?? 10;
  const inStock = available > 0;
  const imageUrl = product.images?.[0]?.url || "/aloevera plant.png";

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-[1.5rem] border border-[var(--gn-border)] bg-[var(--gn-surface)] transition-all duration-500 hover:-translate-y-1 hover:border-[var(--gn-primary)]/15 hover:shadow-[0_30px_60px_-38px_rgba(12,46,31,0.55)]">
      {/* Image */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[var(--gn-surface-sage)]"
      >
        <img
          src={imageUrl}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c2e1f]/40 via-transparent to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-90" />

        {discountPct > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0c2e1f] shadow-sm backdrop-blur">
            Save {discountPct}%
          </span>
        )}

        <span
          className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur ${
            inStock
              ? "bg-white/90 text-emerald-800"
              : "bg-white/90 text-red-600"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              inStock ? "bg-emerald-600" : "bg-red-500"
            }`}
          />
          {inStock ? "In stock" : "Sold out"}
        </span>

      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          {product.category ? (
            <Link
              href={`/categories/${product.category.slug}`}
              className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--gn-accent)] transition-colors hover:text-[var(--gn-primary)]"
            >
              {product.category.name}
            </Link>
          ) : (
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--gn-text-muted)]">
              GreenNest
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums text-amber-600">
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
            {Number(product.ratingAvg || 4.8).toFixed(1)}
            <span className="font-normal text-[var(--gn-text-muted)]">
              ({product.ratingCount || 12})
            </span>
          </span>
        </div>

        <Link href={`/products/${product.slug}`}>
          <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-[var(--gn-text)] transition-colors group-hover:text-[var(--gn-primary)]">
            {product.name}
          </h3>
        </Link>

        {hasMoreVariants && (
          <p className="mt-2.5 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--gn-text-muted)]">
            <span className="h-1 w-1 rounded-full bg-[var(--gn-accent)]" />
            More variants available
          </p>
        )}

        <div className="mt-auto pt-4">
          <div
            className={`flex items-end justify-between gap-3 ${
              isPerKg ? "flex-col items-stretch gap-2.5" : ""
            }`}
          >
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--gn-text-muted)]">
                {isPerKg ? "Per kg" : "From"}
              </p>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-lg font-bold tracking-tight tabular-nums text-[var(--gn-primary)]">
                  {formatINR(displayPrice)}
                </span>
                {sale !== null && regular > sale && (
                  <span className="text-xs font-medium text-[var(--gn-text-muted)] line-through tabular-nums">
                    {formatINR(regular)}
                  </span>
                )}
              </div>
            </div>

            {isPerKg ? (
              <Link
                href={`/products/${product.slug}`}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--gn-primary)] px-4 py-2.5 text-[11px] font-semibold text-white shadow-[0_12px_26px_-16px_rgba(12,46,31,0.9)] transition-all hover:gap-2 hover:opacity-95"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Choose Variant
              </Link>
            ) : (
              <button
                type="button"
                disabled={!inStock}
                onClick={() =>
                  addToCart({
                    productId: product.id,
                    variantId: null,
                    variantName: null,
                    name: product.name,
                    slug: product.slug,
                    imageUrl,
                    unitPrice: displayPrice,
                    quantity: 1,
                    weightKg: null,
                  })
                }
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--gn-primary)] px-4 py-2.5 text-[11px] font-semibold text-white shadow-[0_12px_26px_-16px_rgba(12,46,31,0.9)] transition-all hover:gap-2 hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--gn-border)] disabled:text-[var(--gn-text-muted)] disabled:shadow-none"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Add
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
