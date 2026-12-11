import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { describeDbError } from "@/lib/db-errors";
import { mapOrder } from "@/lib/order-mapper";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasPermission(session, "orders", "view")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.trim();

  let query = supabaseAdmin
    .from("orders")
    .select("*, items:order_items(*), history:order_status_history(*), payments:payments(*)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (status && status !== "ALL") query = query.eq("order_status", status);
  if (search) {
    query = query.or(
      `order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_phone.ilike.%${search}%`
    );
  }

  const { data, error } = await query;
  if (error) {
    console.error("GET /api/admin/orders error:", error);
    return apiError("DATABASE_UNAVAILABLE", describeDbError(error), 503);
  }

  return apiSuccess((data || []).map((o) => mapOrder(o as Record<string, unknown>)));
}
