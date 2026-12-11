import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";
import { revalidateStorefront } from "@/lib/storefront-revalidate";

const schema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullish(),
  mode: z.enum(["add", "remove", "set"]),
  quantity: z.number().int().nonnegative(),
  reason: z.string().min(1).max(60),
  note: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasPermission(session, "inventory", "edit")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid stock adjustment", 400);
  }
  const { productId, variantId, mode, quantity, reason, note } = parsed.data;

  const { data: stock } = await supabaseAdmin
    .from("inventory")
    .select("id, available")
    .eq("product_id", productId)
    .maybeSingle();

  if (!stock) {
    return apiError("NOT_FOUND", "This product has no inventory record yet", 404);
  }

  const before = Number(stock.available || 0);
  const next = mode === "set" ? quantity : mode === "add" ? before + quantity : before - quantity;
  if (next < 0) {
    return apiError("VALIDATION_ERROR", `Only ${before} unit${before === 1 ? "" : "s"} available`, 400);
  }

  const { error } = await supabaseAdmin
    .from("inventory")
    .update({ available: next, updated_at: new Date().toISOString() })
    .eq("id", stock.id);
  if (error) {
    console.error("Inventory adjust error:", error);
    return apiError("DATABASE_UNAVAILABLE", "Could not update stock", 503);
  }

  const delta = next - before;

  if (variantId) {
    const { data: variant } = await supabaseAdmin
      .from("product_variants")
      .select("id, stock")
      .eq("id", variantId)
      .maybeSingle();
    if (variant) {
      await supabaseAdmin
        .from("product_variants")
        .update({ stock: Math.max(0, Number(variant.stock || 0) + delta) })
        .eq("id", variantId);
    }
  }

  await supabaseAdmin.from("stock_movements").insert({
    product_id: productId,
    variant_id: variantId || null,
    movement_type: reason,
    quantity_change: delta,
    reference_type: "manual",
    note: note || `Manual adjustment (${mode} ${quantity})`,
    changed_by: session?.username || "ADMIN",
  });

  await recordAuditLog({
    adminId: session?.adminId,
    action: "INVENTORY_ADJUSTED",
    entityType: "inventory",
    entityId: stock.id,
    before: { available: before },
    after: { available: next, reason },
  });

  revalidateStorefront();
  return apiSuccess({ available: next, delta });
}
