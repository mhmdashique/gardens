import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission } from "@/lib/auth";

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
    .select("*, items:order_items(*)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (status && status !== "ALL") query = query.eq("order_status", status);
  if (search) query = query.or(`order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_phone.ilike.%${search}%`);

  const { data } = await query;

  return apiSuccess(
    (data || []).map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      customerName: o.customer_name,
      customerPhone: o.customer_phone,
      totalAmount: o.total_amount,
      paymentStatus: o.payment_status,
      orderStatus: o.order_status,
    }))
  );
}
