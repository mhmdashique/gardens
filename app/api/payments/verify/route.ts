import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCashfreeOrderStatus } from "@/lib/cashfree";
import { z } from "zod";

const schema = z.object({
  orderNumber: z.string().min(4),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Order number is required", 400);
    }

    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("order_number", parsed.data.orderNumber)
      .single();

    if (!order) {
      return apiError("NOT_FOUND", "Order not found", 404);
    }

    if (order.payment_method === "CASHFREE" && order.payment_status !== "PAID" && process.env.CASHFREE_CLIENT_ID) {
      const cfOrder = await getCashfreeOrderStatus(order.order_number);
      if (cfOrder.order_status === "PAID") {
        await supabaseAdmin
          .from("orders")
          .update({ payment_status: "PAID", order_status: "PLACED" })
          .eq("id", order.id);

        await supabaseAdmin.from("order_status_history").insert({
          order_id: order.id,
          status: "PLACED",
          note: "Payment verified with Cashfree",
          changed_by: "PAYMENT_VERIFY",
        });
      }
    }

    return apiSuccess({
      orderNumber: order.order_number,
      orderStatus: order.order_status,
      paymentStatus: order.payment_status,
      totalAmount: order.total_amount,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      shippingCity: order.shipping_city,
      shippingPincode: order.shipping_pincode,
    });
  } catch (err) {
    console.error("POST /api/payments/verify error:", err);
    return apiError("INTERNAL_ERROR", "Failed to verify payment", 500);
  }
}
