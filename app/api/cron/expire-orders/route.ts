import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  const secret = req.headers.get("authorization")?.replace("Bearer ", "");
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return apiError("UNAUTHORIZED", "Invalid cron secret", 401);
  }

  const now = new Date().toISOString();
  const { data: expiredOrders } = await supabaseAdmin
    .from("orders")
    .select("id")
    .eq("order_status", "PENDING_PAYMENT")
    .lt("expires_at", now);

  for (const order of expiredOrders || []) {
    await supabaseAdmin
      .from("orders")
      .update({ order_status: "CANCELLED" })
      .eq("id", order.id);

    await supabaseAdmin.from("order_status_history").insert({
      order_id: order.id,
      status: "CANCELLED",
      note: "Unpaid online order expired",
      changed_by: "CRON",
    });
  }

  return apiSuccess({ expiredCount: (expiredOrders || []).length });
}
