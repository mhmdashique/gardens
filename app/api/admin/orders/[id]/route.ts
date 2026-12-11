import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { mapOrder } from "@/lib/order-mapper";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!hasPermission(session, "orders", "view")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const { id } = await context.params;
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select(
      "*, items:order_items(*), history:order_status_history(*), payments:payments(*), notes:order_notes(*), refunds:refunds(*)"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("GET /api/admin/orders/[id] error:", error);
    return apiError("DATABASE_UNAVAILABLE", "Could not load the order", 503);
  }
  if (!data) return apiError("NOT_FOUND", "Order not found", 404);

  return apiSuccess(mapOrder(data as Record<string, unknown>));
}
