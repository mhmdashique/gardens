import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { verifyCashfreeWebhookSignature } from "@/lib/cashfree";
import { createAdminNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const timestamp = req.headers.get("x-webhook-timestamp");
    const signature = req.headers.get("x-webhook-signature");

    if (!verifyCashfreeWebhookSignature(rawBody, timestamp, signature)) {
      return apiError("INVALID_SIGNATURE", "Invalid webhook signature", 401);
    }

    const payload = JSON.parse(rawBody);
    const eventType = payload?.type as string;
    const orderNumber = payload?.data?.order?.order_id as string | undefined;
    const cfPaymentId = payload?.data?.payment?.cf_payment_id?.toString();
    const eventId = `${eventType}_${orderNumber}_${cfPaymentId || timestamp}`;

    const { data: existingEvent } = await supabaseAdmin
      .from("webhook_events")
      .select("id")
      .eq("event_id", eventId)
      .single();

    if (existingEvent) {
      return apiSuccess({ received: true, duplicate: true });
    }

    await supabaseAdmin.from("webhook_events").insert({
      event_id: eventId,
      event_type: eventType,
      payload,
    });

    if (!orderNumber) return apiSuccess({ received: true });

    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("order_number", orderNumber)
      .single();

    if (!order) {
      // Care tips purchases are not regular orders; update them separately.
      if (orderNumber.startsWith("CARE-")) {
        if (eventType === "PAYMENT_SUCCESS_WEBHOOK") {
          await supabaseAdmin
            .from("care_tip_purchases")
            .update({ payment_status: "PAID", paid_at: new Date().toISOString() })
            .eq("order_id", orderNumber);
        } else if (
          eventType === "PAYMENT_FAILED_WEBHOOK" ||
          eventType === "PAYMENT_USER_DROPPED_WEBHOOK"
        ) {
          await supabaseAdmin
            .from("care_tip_purchases")
            .update({ payment_status: "FAILED" })
            .eq("order_id", orderNumber);
        }
      }
      return apiSuccess({ received: true });
    }

    if (eventType === "PAYMENT_SUCCESS_WEBHOOK") {
      await supabaseAdmin
        .from("orders")
        .update({ payment_status: "PAID", order_status: "PLACED" })
        .eq("id", order.id);

      await supabaseAdmin.from("order_status_history").insert({
        order_id: order.id,
        status: "PLACED",
        note: "Payment confirmed via Cashfree",
        changed_by: "CASHFREE_WEBHOOK",
      });

      await supabaseAdmin.from("payments").insert({
        order_id: order.id,
        gateway: "CASHFREE",
        gateway_order_id: order.cashfree_order_id,
        gateway_payment_id: cfPaymentId,
        method: payload?.data?.payment?.payment_group || "ONLINE",
        amount: order.total_amount,
        status: "PAID",
        raw_response: payload,
      });

      await createAdminNotification({
        type: "payment_success",
        title: `Payment Received: ${order.order_number}`,
        message: `₹${Number(order.total_amount)} paid via Cashfree`,
        entityType: "order",
        entityId: order.id,
      });
    } else if (
      eventType === "PAYMENT_FAILED_WEBHOOK" ||
      eventType === "PAYMENT_USER_DROPPED_WEBHOOK"
    ) {
      await supabaseAdmin.from("payments").insert({
        order_id: order.id,
        gateway: "CASHFREE",
        gateway_order_id: order.cashfree_order_id,
        gateway_payment_id: cfPaymentId,
        amount: order.total_amount,
        status: "FAILED",
        raw_response: payload,
      });

      await createAdminNotification({
        type: "payment_failed",
        title: `Payment Failed: ${order.order_number}`,
        message: `Payment attempt failed (${eventType})`,
        entityType: "order",
        entityId: order.id,
      });
    }

    return apiSuccess({ received: true });
  } catch (err) {
    console.error("POST /api/payments/webhook error:", err);
    return apiError("WEBHOOK_ERROR", "Webhook processing failed", 500);
  }
}
