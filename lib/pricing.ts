import { supabaseAdmin } from "@/lib/supabase";
import { normalizePhone } from "@/lib/utils";
import { getGrowBagVariantSize } from "@/lib/catalog-data";

export interface CartItemInput {
  productId: string;
  variantId?: string | null;
  quantity: number;
  weightKg?: number | null;
}

export interface PricedCartItem {
  productId: string;
  variantId: string | null;
  name: string;
  sku: string;
  slug: string;
  imageUrl: string | null;
  variantName: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  availableStock: number;
  inStock: boolean;
}

export async function priceCartItems(items: CartItemInput[]): Promise<{
  pricedItems: PricedCartItem[];
  subtotal: number;
  hasStockIssue: boolean;
}> {
  const pricedItems: PricedCartItem[] = [];
  let subtotal = 0;
  let hasStockIssue = false;

  for (const item of items) {
    const { data: product } = await supabaseAdmin
      .from("products")
      .select("*, category:categories(slug), images:product_images(*), inventory(*), variants:product_variants(*)")
      .eq("id", item.productId)
      .is("deleted_at", null)
      .single();

    if (!product || product.status !== "PUBLISHED") {
      hasStockIssue = true;
      continue;
    }

    let unitPrice = Number(product.sale_price ?? product.regular_price);
    let sku = product.sku;
    let variantName: string | null = null;
    let variantId: string | null = item.variantId ?? null;
    const inv = Array.isArray(product.inventory) ? product.inventory[0] : product.inventory;
    let availableStock = inv?.available ?? 0;
    const imgs = (product.images || []) as Array<{ url: string; is_cover: boolean }>;
    let imageUrl = imgs.find((i) => i.is_cover)?.url ?? imgs[0]?.url ?? null;

    const growBagSize = getGrowBagVariantSize(item.variantId);
    if (growBagSize) {
      if (product.pricing_type !== "PER_KG" || product.category?.slug !== "grow-bags") {
        hasStockIssue = true;
        continue;
      }
      variantName = growBagSize;
      variantId = null;
      unitPrice = Number(product.price_per_kg ?? product.regular_price);
    } else if (item.variantId) {
      const variants = (product.variants || []) as Array<{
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
      const variant = variants.find((v) => v.id === item.variantId && v.is_active);
      if (!variant) {
        hasStockIssue = true;
        continue;
      }
      unitPrice = Number(variant.sale_price ?? variant.regular_price);
      sku = variant.sku;
      variantName = variant.name;
      availableStock = Math.max(0, variant.stock - variant.reserved);
      if (variant.image_url) imageUrl = variant.image_url;
    } else if (product.pricing_type === "PER_KG" && product.price_per_kg && item.weightKg) {
      unitPrice = Number(product.price_per_kg) * item.weightKg;
    }

    const inStock = availableStock >= item.quantity;
    if (!inStock) hasStockIssue = true;

    const totalPrice = Number((unitPrice * item.quantity).toFixed(2));
    subtotal += totalPrice;

    pricedItems.push({
      productId: product.id,
      variantId,
      name: product.name,
      sku,
      slug: product.slug,
      imageUrl,
      variantName,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
      availableStock,
      inStock,
    });
  }

  return {
    pricedItems,
    subtotal: Number(subtotal.toFixed(2)),
    hasStockIssue,
  };
}

export async function calculateCouponDiscount(params: {
  code: string;
  subtotal: number;
  phone?: string;
}): Promise<{ valid: boolean; discount: number; message?: string }> {
  const code = params.code.trim().toUpperCase();
  if (!code) return { valid: false, discount: 0, message: "Enter a coupon code" };

  const { data: coupon } = await supabaseAdmin
    .from("coupons")
    .select("*")
    .eq("code", code)
    .single();

  if (!coupon || !coupon.is_active) {
    return { valid: false, discount: 0, message: "Invalid or inactive coupon code" };
  }

  const now = new Date();
  if (coupon.starts_at && new Date(coupon.starts_at) > now) {
    return { valid: false, discount: 0, message: "This coupon is not active yet" };
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return { valid: false, discount: 0, message: "This coupon has expired" };
  }
  if (coupon.usage_limit !== null && coupon.usage_count >= coupon.usage_limit) {
    return { valid: false, discount: 0, message: "Coupon usage limit reached" };
  }
  if (coupon.min_order_value && params.subtotal < Number(coupon.min_order_value)) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order value of ₹${Number(coupon.min_order_value)} required`,
    };
  }

  if (params.phone) {
    const normalized = normalizePhone(params.phone);
    if (coupon.per_phone_limit !== null) {
      const { count } = await supabaseAdmin
        .from("coupon_usage")
        .select("*", { count: "exact", head: true })
        .eq("coupon_id", coupon.id)
        .eq("phone", normalized);
      if ((count ?? 0) >= coupon.per_phone_limit) {
        return { valid: false, discount: 0, message: "You have already used this coupon" };
      }
    }
  }

  let discount =
    coupon.discount_type === "PERCENTAGE"
      ? (params.subtotal * Number(coupon.discount_value)) / 100
      : Number(coupon.discount_value);

  if (coupon.max_discount) {
    discount = Math.min(discount, Number(coupon.max_discount));
  }
  discount = Math.min(discount, params.subtotal);

  return {
    valid: true,
    discount: Number(discount.toFixed(2)),
  };
}
