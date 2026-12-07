import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  orderStatus: z.enum([
    "PENDING_PAYMENT",
    "PLACED",
    "CONFIRMED",
    "PROCESSING",
    "PACKED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
  ]),
  note: z.string().max(300).optional(),
  courierName: z.string().max(100).optional(),
  trackingNumber: z.string().max(100).optional(),
  trackingUrl: z.string().max(300).optional(),
  markCodPaid: z.boolean().optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!hasPermission(session, "orders", "edit")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid status update", 400);
  }

  const { data: existing } = await supabaseAdmin.from("orders").select("*").eq("id", id).single();
  if (!existing) return apiError("NOT_FOUND", "Order not found", 404);

  const d = parsed.data;
  const { data: updated } = await supabaseAdmin
    .from("orders")
    .update({
      order_status: d.orderStatus,
      ...(d.courierName !== undefined ? { courier_name: d.courierName } : {}),
      ...(d.trackingNumber !== undefined ? { tracking_number: d.trackingNumber } : {}),
      ...(d.trackingUrl !== undefined ? { tracking_url: d.trackingUrl } : {}),
      ...(d.markCodPaid ? { payment_status: "PAID" } : {}),
    })
    .eq("id", id)
    .select()
    .single();

  await supabaseAdmin.from("order_status_history").insert({
    order_id: id,
    status: d.orderStatus,
    note: d.note || `Updated to ${d.orderStatus} by ${session?.username}`,
    changed_by: session?.username || "ADMIN",
  });

  await recordAuditLog({
    adminId: session?.adminId,
    action: "ORDER_STATUS_UPDATE",
    entityType: "order",
    entityId: id,
    before: { orderStatus: existing.order_status },
    after: { orderStatus: d.orderStatus },
  });

  return apiSuccess(updated);
}
