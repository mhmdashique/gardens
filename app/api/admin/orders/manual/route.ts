import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";
import { generateOrderNumber, generateSecureToken } from "@/lib/utils";
import { revalidateStorefront } from "@/lib/storefront-revalidate";

const itemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullish(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
});

const schema = z.object({
  customerName: z.string().min(2).max(120),
  customerPhone: z.string().min(6).max(20),
  customerEmail: z.string().email().nullish().or(z.literal("")),
  street: z.string().min(3).max(200),
  landmark: z.string().max(120).nullish(),
  city: z.string().min(1).max(80),
  state: z.string().min(1).max(80),
  pincode: z.string().min(4).max(10),
  items: z.array(itemSchema).min(1),
  paymentMethod: z.enum(["COD", "ONLINE"]),
  shippingAmount: z.number().nonnegative().default(0),
  discountAmount: z.number().nonnegative().default(0),
  note: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasPermission(session, "orders", "create") && !hasPermission(session, "orders", "edit")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid order", 400);
  }
  const input = parsed.data;

  const productIds = [...new Set(input.items.map((item) => item.productId))];
  const { data: products, error: productError } = await supabaseAdmin
    .from("products")
    .select("id, name, sku")
    .in("id", productIds);
  if (productError) {
    return apiError("DATABASE_UNAVAILABLE", "Could not read products", 503);
  }
  const productMap = new Map((products || []).map((product) => [String(product.id), product]));
  for (const item of input.items) {
    if (!productMap.has(item.productId)) {
      return apiError("VALIDATION_ERROR", "One of the selected products no longer exists", 400);
    }
  }

  const variantIds = input.items.map((item) => item.variantId).filter(Boolean) as string[];
  const variantMap = new Map<string, Record<string, unknown>>();
  if (variantIds.length > 0) {
    const { data: variants } = await supabaseAdmin
      .from("product_variants")
      .select("id, name, sku")
      .in("id", variantIds);
    for (const variant of variants || []) variantMap.set(String(variant.id), variant);
  }

  const subtotal = input.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const total = Math.max(subtotal + input.shippingAmount - input.discountAmount, 0);
  const orderNumber = generateOrderNumber();
  const trackingToken = generateSecureToken(24);

  const { data: customer } = await supabaseAdmin
    .from("customers")
    .select("id, orders_count, total_spent")
    .eq("phone", input.customerPhone)
    .maybeSingle();

  let customerId: string | null = customer?.id ?? null;
  if (customer) {
    await supabaseAdmin
      .from("customers")
      .update({
        name: input.customerName,
        email: input.customerEmail || null,
        orders_count: Number(customer.orders_count || 0) + 1,
        total_spent: Number(customer.total_spent || 0) + total,
        updated_at: new Date().toISOString(),
      })
      .eq("id", customer.id);
  } else {
    const { data: created } = await supabaseAdmin
      .from("customers")
      .insert({
        phone: input.customerPhone,
        name: input.customerName,
        email: input.customerEmail || null,
        orders_count: 1,
        total_spent: total,
        first_order_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    customerId = created?.id ?? null;
  }

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .insert({
      order_number: orderNumber,
      tracking_token: trackingToken,
      customer_id: customerId,
      customer_name: input.customerName,
      customer_phone: input.customerPhone,
      customer_email: input.customerEmail || null,
      shipping_street: input.street,
      shipping_landmark: input.landmark || null,
      shipping_city: input.city,
      shipping_state: input.state,
      shipping_pincode: input.pincode,
      subtotal,
      discount_amount: input.discountAmount,
      shipping_amount: input.shippingAmount,
      total_amount: total,
      payment_method: input.paymentMethod,
      payment_status: "PENDING",
      order_status: input.paymentMethod === "COD" ? "CONFIRMED" : "PENDING_PAYMENT",
    })
    .select()
    .single();

  if (error || !order) {
    console.error("Manual order insert failed:", error);
    return apiError("CREATE_FAILED", "Could not create the order", 500);
  }

  for (const item of input.items) {
    const product = productMap.get(item.productId);
    const variant = item.variantId ? variantMap.get(item.variantId) : undefined;
    await supabaseAdmin.from("order_items").insert({
      order_id: order.id,
      product_id: item.productId,
      variant_id: item.variantId || null,
      name: String(product?.name || "Product"),
      sku: String(variant?.sku || product?.sku || ""),
      variant_name: variant ? String(variant.name) : null,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      total_price: item.quantity * item.unitPrice,
    });

    const { data: stock } = await supabaseAdmin
      .from("inventory")
      .select("id, available")
      .eq("product_id", item.productId)
      .maybeSingle();
    if (stock) {
      await supabaseAdmin
        .from("inventory")
        .update({ available: Math.max(0, Number(stock.available || 0) - item.quantity), updated_at: new Date().toISOString() })
        .eq("id", stock.id);
    }
    await supabaseAdmin.from("stock_movements").insert({
      product_id: item.productId,
      variant_id: item.variantId || null,
      movement_type: "SALE",
      quantity_change: -item.quantity,
      reference_type: "order",
      reference_id: order.id,
      note: `Manual order ${orderNumber}`,
      changed_by: session?.username || "ADMIN",
    });
  }

  await supabaseAdmin.from("order_status_history").insert({
    order_id: order.id,
    status: order.order_status,
    note: input.note || `Manual order created by ${session?.username || "admin"}`,
    changed_by: session?.username || "ADMIN",
  });

  await recordAuditLog({
    adminId: session?.adminId,
    action: "ORDER_CREATED_MANUAL",
    entityType: "order",
    entityId: order.id,
    after: { orderNumber, total },
  });

  revalidateStorefront();
  return apiSuccess({ id: order.id, orderNumber, total });
}
