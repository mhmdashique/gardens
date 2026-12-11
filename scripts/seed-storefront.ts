import { createHash } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";
import {
  GROW_BAG_SIZE_GUIDE,
  LOCAL_CATALOG_PRODUCTS,
  PLANT_VARIANTS,
} from "../lib/catalog-data";
import {
  HOMEPAGE_FAQ_SEEDS,
  HOMEPAGE_SECTION_SEEDS,
} from "../lib/homepage-content";

loadEnvConfig(process.cwd());

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey || supabaseUrl.includes("placeholder")) {
  throw new Error("Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and a service role key before seeding.");
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function stableUuid(value: string) {
  const bytes = createHash("sha256").update(value).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function localDescription(product: (typeof LOCAL_CATALOG_PRODUCTS)[number]) {
  if (product.isPerKg || product.category?.slug === "grow-bags") {
    return "Heavy-duty, UV-stabilized HDPE grow bags made for terrace and kitchen gardens. Choose your preferred size variant; the same ₹170 per kg offer price (MRP ₹249) applies to every size.";
  }
  return `${product.name} is hand-picked from our nursery and carefully packed to arrive healthy and ready to grow. An easy, beautiful addition to your home, balcony, or garden — delivered straight to your door.`;
}

async function seedStorefront() {
  const categoryMap = new Map<
    string,
    { id: string; name: string; slug: string; description: string; display_order: number; is_active: boolean }
  >();

  for (const product of LOCAL_CATALOG_PRODUCTS) {
    const category = product.category;
    if (!category || categoryMap.has(category.slug)) continue;
    const description =
      category.slug === "indoor-plants"
        ? "Easy-care indoor plants raised in our nursery for brighter, greener homes."
        : category.slug === "outdoor-plants"
          ? "Healthy outdoor plants for balconies, terraces, and gardens."
          : "UV-stabilized grow bags for terrace and kitchen gardens.";
    categoryMap.set(category.slug, {
      id: category.slug,
      name: category.name,
      slug: category.slug,
      description,
      display_order: categoryMap.size * 10,
      is_active: true,
    });
  }

  const categories = [...categoryMap.values()];
  const { error: categoriesError } = await supabase
    .from("categories")
    .upsert(categories, { onConflict: "id" });
  if (categoriesError) throw new Error(`Could not seed categories: ${categoriesError.message}`);

  const products = LOCAL_CATALOG_PRODUCTS.map((product) => {
    const regularPrice = Number(product.regularPrice);
    const salePrice = product.salePrice == null ? null : Number(product.salePrice);
    const isPerKg = product.isPerKg === true || product.category?.slug === "grow-bags";
    const sku = `GN-${product.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;

    return {
      id: product.id,
      category_id: product.category?.slug ?? null,
      name: product.name,
      slug: product.slug,
      sku,
      short_desc: isPerKg
        ? "UV-stabilized HDPE grow bags — choose your preferred size variant."
        : `${product.category?.name ?? "Plant"} · Nursery-fresh and ready to grow.`,
      description: localDescription(product),
      regular_price: regularPrice,
      sale_price: salePrice,
      price_per_kg: isPerKg ? salePrice ?? regularPrice : null,
      pricing_type: isPerKg ? "PER_KG" : "FIXED",
      status: "PUBLISHED",
      is_best_seller: false,
      rating_avg: Number(product.ratingAvg || 4.8),
      rating_count: product.ratingCount ?? 0,
      tags: product.category ? [product.category.slug] : [],
      meta_title: product.name,
      meta_description: product.name,
      deleted_at: null,
    };
  });

  const { error: productsError } = await supabase
    .from("products")
    .upsert(products, { onConflict: "id" });
  if (productsError) throw new Error(`Could not seed products: ${productsError.message}`);

  const images = LOCAL_CATALOG_PRODUCTS.flatMap((product) =>
    (product.images ?? []).map((image, index) => ({
      id: stableUuid(`product-image:${product.id}:${index}:${image.url}`),
      product_id: product.id,
      url: image.url,
      alt_text: image.altText ?? product.name,
      is_cover: index === 0,
      sort_order: index * 10,
    }))
  );
  const { error: imagesError } = await supabase
    .from("product_images")
    .upsert(images, { onConflict: "id" });
  if (imagesError) throw new Error(`Could not seed product images: ${imagesError.message}`);

  const inventory = LOCAL_CATALOG_PRODUCTS.map((product) => ({
    product_id: product.id,
    available: product.inventory?.available ?? 10,
    reserved: 0,
    low_stock_threshold: 5,
  }));
  const { error: inventoryError } = await supabase
    .from("inventory")
    .upsert(inventory, { onConflict: "product_id" });
  if (inventoryError) throw new Error(`Could not seed inventory: ${inventoryError.message}`);

  const variants = LOCAL_CATALOG_PRODUCTS.flatMap((product) => {
    if (product.isPerKg || product.category?.slug === "grow-bags") return [];
    const regularPrice = Number(product.regularPrice);
    const salePrice = product.salePrice == null ? null : Number(product.salePrice);
    const skuBase = `GN-${product.slug.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`;
    const stock = product.inventory?.available ?? 10;

    return PLANT_VARIANTS.map((variant, index) => {
      const suffix =
        variant.id === "with-pot"
          ? "POT"
          : variant.id === "with-plastic-cover"
            ? "COVER"
            : "CUTTINGS";
      return {
        product_id: product.id,
        name: variant.label,
        sku: `${skuBase}-${suffix}`,
        regular_price: Math.round(regularPrice * variant.multiplier),
        sale_price: salePrice == null ? null : Math.round(salePrice * variant.multiplier),
        stock,
        reserved: 0,
        is_active: true,
        sort_order: index * 10,
      };
    });
  });
  const { error: variantsError } = await supabase
    .from("product_variants")
    .upsert(variants, { onConflict: "sku" });
  if (variantsError) throw new Error(`Could not seed product variants: ${variantsError.message}`);

  const { error: sectionsError } = await supabase
    .from("homepage_sections")
    .upsert(HOMEPAGE_SECTION_SEEDS, { onConflict: "section_key", ignoreDuplicates: true });
  if (sectionsError) throw new Error(`Could not seed homepage sections: ${sectionsError.message}`);

  const faqs = HOMEPAGE_FAQ_SEEDS.map((faq) => ({
    ...faq,
    id: stableUuid(faq.id),
  }));
  const { error: faqsError } = await supabase
    .from("faqs")
    .upsert(faqs, { onConflict: "id", ignoreDuplicates: true });
  if (faqsError) throw new Error(`Could not seed homepage FAQs: ${faqsError.message}`);

  console.log(
    `Seeded ${categories.length} categories, ${products.length} products, ${images.length} product images, ${variants.length} plant variants, ${HOMEPAGE_SECTION_SEEDS.length} homepage sections, and ${faqs.length} FAQs.`
  );
  console.log(`Grow-bag guide contains ${GROW_BAG_SIZE_GUIDE.length} size entries.`);
}

seedStorefront().catch((error: unknown) => {
  console.error("Storefront seed failed:", error);
  process.exitCode = 1;
});
