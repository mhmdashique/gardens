import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";
import { revalidateStorefront } from "@/lib/storefront-revalidate";

const schema = z.object({
  reason: z.string().min(3).max(500),
  restoreStock: z.boolean().default(true),
  notifyCustomer: z.boolean().default(true),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!hasPermission(session, "orders", "edit")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const { id } = await context.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Provide a cancellation reason", 400);
  }

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("*, items:order_items(*)")
    .eq("id", id)
    .maybeSingle();
  if (!order) return apiError("NOT_FOUND", "Order not found", 404);
  if (order.order_status === "CANCELLED") {
    return apiError("VALIDATION_ERROR", "This order is already cancelled", 400);
  }

  const { reason, restoreStock, notifyCustomer } = parsed.data;

  if (restoreStock) {
    for (const item of (order.items || []) as Array<Record<string, unknown>>) {
      const quantity = Number(item.quantity || 0);
      if (quantity <= 0) continue;
      const productId = item.product_id ? String(item.product_id) : null;
      const variantId = item.variant_id ? String(item.variant_id) : null;

      if (productId) {
        const { data: stock } = await supabaseAdmin
          .from("inventory")
          .select("id, available")
          .eq("product_id", productId)
          .maybeSingle();
        if (stock) {
          await supabaseAdmin
            .from("inventory")
            .update({ available: Number(stock.available || 0) + quantity, updated_at: new Date().toISOString() })
            .eq("id", stock.id);
        }
        await supabaseAdmin.from("stock_movements").insert({
          product_id: productId,
          variant_id: variantId,
          movement_type: "RETURN",
          quantity_change: quantity,
          reference_type: "order",
          reference_id: id,
          note: `Stock restored after cancelling ${order.order_number}`,
          changed_by: session?.username || "ADMIN",
        });
      }

      if (variantId) {
        const { data: variant } = await supabaseAdmin
          .from("product_variants")
          .select("id, stock")
          .eq("id", variantId)
          .maybeSingle();
        if (variant) {
          await supabaseAdmin
            .from("product_variants")
            .update({ stock: Number(variant.stock || 0) + quantity })
            .eq("id", variantId);
        }
      }
    }
  }

  const { error } = await supabaseAdmin
    .from("orders")
    .update({ order_status: "CANCELLED", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    console.error("Cancel order failed:", error);
    return apiError("DATABASE_UNAVAILABLE", "Could not cancel the order", 503);
  }

  await supabaseAdmin.from("order_status_history").insert({
    order_id: id,
    status: "CANCELLED",
    note: `Cancelled by ${session?.username || "admin"}: ${reason}${restoreStock ? " · stock restored" : ""}`,
    changed_by: session?.username || "ADMIN",
  });

  if (notifyCustomer) {
    await supabaseAdmin.from("order_status_history").insert({
      order_id: id,
      status: "CANCELLED",
      note: "Cancellation notification queued for the customer.",
      changed_by: "SYSTEM",
    });
  }

  await recordAuditLog({
    adminId: session?.adminId,
    action: "ORDER_CANCELLED",
    entityType: "order",
    entityId: id,
    before: { status: order.order_status },
    after: { status: "CANCELLED", reason, restoreStock, notifyCustomer },
  });

  revalidateStorefront();
  return apiSuccess({ cancelled: true });
}
