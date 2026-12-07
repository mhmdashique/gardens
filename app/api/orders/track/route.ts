import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { trackOrderSchema } from "@/lib/validators";
import { normalizePhone } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`track:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many lookup attempts. Please wait a minute.", 429);
    }

    const body = await req.json();
    const parsed = trackOrderSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Enter both Order ID and phone number", 400);
    }

    const phone = normalizePhone(parsed.data.phone);
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("*, items:order_items(*), statusHistory:order_status_history(*)")
      .eq("order_number", parsed.data.orderNumber.trim().toUpperCase())
      .eq("customer_phone", phone)
      .single();

    if (!order) {
      return apiError("NOT_FOUND", "Order not found or details don't match", 404);
    }

    return apiSuccess({
      id: order.id,
      orderNumber: order.order_number,
      orderStatus: order.order_status,
      paymentStatus: order.payment_status,
      paymentMethod: order.payment_method,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      shippingStreet: order.shipping_street,
      shippingCity: order.shipping_city,
      shippingState: order.shipping_state,
      shippingPincode: order.shipping_pincode,
      subtotal: order.subtotal,
      discountAmount: order.discount_amount,
      shippingAmount: order.shipping_amount,
      totalAmount: order.total_amount,
      courierName: order.courier_name,
      trackingNumber: order.tracking_number,
      trackingUrl: order.tracking_url,
      items: (order.items || []).map((i: Record<string, unknown>) => ({
        id: i.id,
        productId: i.product_id,
        variantId: i.variant_id,
        name: i.name,
        imageUrl: i.image_url,
        variantName: i.variant_name,
        quantity: i.quantity,
        unitPrice: i.unit_price,
        totalPrice: i.total_price,
      })),
      statusHistory: (order.statusHistory || []).map((h: Record<string, unknown>) => ({
        id: h.id,
        status: h.status,
        note: h.note,
        createdAt: h.created_at,
      })),
    });
  } catch (err) {
    console.error("POST /api/orders/track error:", err);
    return apiError("INTERNAL_ERROR", "Failed to track order", 500);
  }
}
