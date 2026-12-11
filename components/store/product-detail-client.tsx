"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Heart, ShoppingBag, Zap, MessageCircle } from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";
import {
  GROW_BAG_SIZE_GUIDE,
  GROW_BAG_VARIANT_ID_PREFIX,
} from "@/lib/catalog-data";

interface Variant {
  id: string;
  name: string;
  sku: string;
  regularPrice: number;
  salePrice: number | null;
  stock: number;
  imageUrl: string | null;
}

export function ProductDetailClient({
  product,
  sizeGuide,
  sizeGuideIntro,
}: {
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    shortDesc: string | null;
    description: string | null;
    regularPrice: number;
    salePrice: number | null;
    pricingType: string;
    pricePerKg: number | null;
    availableStock: number;
    images: Array<{ id: string; url: string; altText: string | null }>;
    variants: Variant[];
    attributes: Array<{ key: string; label: string; value: string }>;
  };
  sizeGuide?: Array<{ size: string; plants: string }>;
  sizeGuideIntro?: string;
}) {
  const router = useRouter();
  const { addToCart, wishlist, toggleWishlist, addRecentlyViewed } = useGuestStore();
  const growBagVariants: Variant[] =
    product.pricingType === "PER_KG"
      ? GROW_BAG_SIZE_GUIDE.map(({ size }) => ({
          id: `${GROW_BAG_VARIANT_ID_PREFIX}${size}`,
          name: size,
          sku: `${product.sku}-${size.replace(/\s+/g, "")}`,
          regularPrice: product.pricePerKg ?? product.regularPrice,
          salePrice: null,
          stock: product.availableStock,
          imageUrl: null,
        }))
      : [];
  const variants =
    product.pricingType === "PER_KG" ? growBagVariants : product.variants;
  const [selectedImage, setSelectedImage] = useState(
    product.images[0]?.url ||
      "https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&w=900&q=80"
  );
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(
    product.pricingType === "PER_KG" ? null : product.variants[0] ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    addRecentlyViewed(product.id);
  }, [product.id, addRecentlyViewed]);

  const activeRegular = selectedVariant ? selectedVariant.regularPrice : product.regularPrice;
  const activeSale = selectedVariant ? selectedVariant.salePrice : product.salePrice;
  const basePrice = activeSale ?? activeRegular;
  const unitPrice = selectedVariant
    ? basePrice
    : product.pricingType === "PER_KG" && product.pricePerKg
      ? product.pricePerKg
      : basePrice;
  const stock = selectedVariant ? selectedVariant.stock : product.availableStock;
  const canPurchase =
    stock > 0 && (product.pricingType !== "PER_KG" || selectedVariant !== null);
  const isWishlisted = mounted && wishlist.includes(product.id);

  const handleAdd = (goCheckout = false) => {
    addToCart({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      name: product.name,
      slug: product.slug,
      imageUrl: selectedVariant?.imageUrl || selectedImage,
      variantName: selectedVariant?.name ?? null,
      unitPrice,
      quantity,
      weightKg: null,
    });
    if (goCheckout) {
      router.push("/checkout");
    }
  };

  const waPhone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";
  const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    `Hi GreenNest! I'd like to order: ${product.name} (${formatINR(unitPrice)})`
  )}`;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
      {/* Gallery */}
      <div>
        <div className="aspect-square overflow-hidden rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)]">
          <img src={selectedImage} alt={product.name} className="h-full w-full object-cover" />
        </div>
        {product.images.length > 1 && (
          <div className="mt-4 flex gap-3 overflow-x-auto">
            {product.images.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setSelectedImage(img.url)}
                className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${
                  selectedImage === img.url ? "border-[var(--gn-primary)]" : "border-[var(--gn-border)]"
                }`}
              >
                <img src={img.url} alt={img.altText || product.name} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div>
        <p className="text-xs font-medium text-[var(--gn-text-muted)]">
          SKU: {selectedVariant?.sku || product.sku}
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--gn-primary)]">
          {product.name}
        </h1>
        {product.shortDesc && (
          <p className="mt-3 text-base text-[var(--gn-text-muted)]">{product.shortDesc}</p>
        )}

        <div className="mt-5 flex items-baseline gap-3">
          <span className="text-3xl font-bold tabular-nums text-[var(--gn-primary)]">
            {formatINR(unitPrice)}
          </span>
          {activeSale && activeRegular > activeSale && (
            <span className="text-lg text-[var(--gn-text-muted)] line-through tabular-nums">
              {formatINR(activeRegular)}
            </span>
          )}
          <span className={`ml-auto text-sm font-semibold ${stock > 0 ? "text-emerald-700" : "text-red-600"}`}>
            {stock > 0 ? `In Stock (${stock} available)` : "Out of Stock"}
          </span>
        </div>

        {/* Variants */}
        {variants.length > 0 && (
          <div className="mt-6">
            <p className="text-sm font-semibold">
              {product.pricingType === "PER_KG" ? "Select Grow Bag Variant" : "Select Option"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedVariant(v);
                    if (v.imageUrl) setSelectedImage(v.imageUrl);
                  }}
                  className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                    selectedVariant?.id === v.id
                      ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]"
                      : "border-[var(--gn-border)] bg-white"
                  }`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quantity & Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-xl border border-[var(--gn-border)] bg-white px-3 py-2">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="px-2 text-lg font-medium"
            >
              -
            </button>
            <span className="w-8 text-center text-sm font-semibold tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity(Math.min(stock || 1, quantity + 1))}
              className="px-2 text-lg font-medium"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={!canPurchase}
            onClick={() => handleAdd(false)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--gn-primary)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--gn-border)] disabled:text-[var(--gn-text-muted)]"
          >
            <ShoppingBag className="h-4 w-4" />
            Add to Cart
          </button>

          <button
            type="button"
            disabled={!canPurchase}
            onClick={() => handleAdd(true)}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--gn-accent)] px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--gn-border)] disabled:text-[var(--gn-text-muted)]"
          >
            <Zap className="h-4 w-4" />
            Buy Now
          </button>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label="Wishlist"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--gn-border)] bg-white"
          >
            <Heart className={`h-5 w-5 ${isWishlisted ? "fill-red-500 text-red-500" : ""}`} />
          </button>
        </div>

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/40 bg-[#25D366]/10 py-2.5 text-sm font-semibold text-[#128C7E]"
        >
          <MessageCircle className="h-4 w-4" /> Order on WhatsApp
        </a>

        {/* Attributes */}
        {product.attributes.length > 0 && (
          <div className="mt-7 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5">
            <h2 className="font-semibold text-[var(--gn-primary)]">Specifications & Care</h2>
            <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {product.attributes.map((a) => (
                <div key={a.key} className="rounded-xl bg-[var(--gn-bg)] p-3">
                  <dt className="text-xs text-[var(--gn-text-muted)]">{a.label}</dt>
                  <dd className="mt-0.5 text-sm font-semibold">{a.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {product.description && (
          <div className="mt-6 text-sm leading-relaxed text-[var(--gn-text-muted)]">
            <h2 className="mb-2 font-semibold text-[var(--gn-primary)]">About this item</h2>
            <p>{product.description}</p>
          </div>
        )}
      </div>

      {sizeGuide && sizeGuide.length > 0 && (
        <div className="lg:col-span-2 mx-auto mt-6 w-full max-w-4xl rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 sm:p-8">
          <div className="text-center">
            <h2 className="text-xl font-bold text-[var(--gn-primary)]">
              Common grow bag sizes and suitable plants
            </h2>
            {sizeGuideIntro && (
              <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-[var(--gn-text-muted)]">
                {sizeGuideIntro}
              </p>
            )}
          </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--gn-border)] text-xs uppercase text-[var(--gn-text-muted)]">
                  <tr>
                    <th className="py-3 pr-4">Grow bag size (inches)</th>
                    <th className="py-3">Suitable plants</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--gn-border)]">
                  {sizeGuide.map((row) => (
                    <tr key={row.size}>
                      <td className="py-2.5 pr-4 font-semibold text-[var(--gn-primary)] tabular-nums">
                        {row.size}
                      </td>
                      <td className="py-2.5 text-[var(--gn-text-muted)]">{row.plants}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
    </div>
  );
}
