import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { normalizePhone } from "@/lib/utils";
import { createAdminNotification } from "@/lib/notifications";
import { z } from "zod";

const schema = z.object({
  phone: z.string().min(10),
  reason: z.string().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await context.params;
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Phone number is required", 400);
    }

    const phone = normalizePhone(parsed.data.phone);
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("order_number", orderNumber)
      .eq("customer_phone", phone)
      .single();

    if (!order) {
      return apiError("NOT_FOUND", "Order not found or details don't match", 404);
    }

    const nonCancellable = ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];
    if (nonCancellable.includes(order.order_status)) {
      return apiError("CANNOT_CANCEL", "This order can no longer be cancelled", 400);
    }

    await supabaseAdmin
      .from("orders")
      .update({ order_status: "CANCELLED" })
      .eq("id", order.id);

    await supabaseAdmin.from("order_status_history").insert({
      order_id: order.id,
      status: "CANCELLED",
      note: parsed.data.reason || "Cancelled by customer",
      changed_by: "CUSTOMER",
    });

    await createAdminNotification({
      type: "order_cancelled",
      title: `Order Cancelled: ${order.order_number}`,
      message: `${order.customer_name} cancelled their order.`,
      entityType: "order",
      entityId: order.id,
    });

    return apiSuccess({ cancelled: true });
  } catch (err) {
    console.error("POST /api/orders/[orderNumber]/cancel error:", err);
    return apiError("INTERNAL_ERROR", "Failed to cancel order", 500);
  }
}
