import { NextRequest } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { createCashfreeOrder } from "@/lib/cashfree";
import { getCarePlan } from "@/lib/care-tips";
import { normalizePhone } from "@/lib/utils";

const schema = z.object({
  planId: z.string().min(1),
  customerName: z.string().min(2, "Your name is required").max(120),
  customerPhone: z.string().min(10, "Enter a valid 10-digit phone number").max(16),
  customerEmail: z.string().email("Enter a valid email").optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`care-tips:${ip}`, 8, 60_000);
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many attempts. Please wait a minute and try again.", 429);
    }

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please check your details and try again.", 400);
    }

    const plan = getCarePlan(parsed.data.planId);
    if (!plan) {
      return apiError("NOT_FOUND", "That care plan is not available.", 404);
    }

    const phone = normalizePhone(parsed.data.customerPhone);
    const orderId = `CARE-${plan.id}-${Date.now().toString(36).toUpperCase()}${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const paymentConfigured = Boolean(process.env.CASHFREE_CLIENT_ID);

    // Store the purchase intent so the webhook/verify steps can find it later.
    // A missing table (or unconfigured database) should not block checkout.
    const { error: insertError } = await supabaseAdmin.from("care_tip_purchases").insert({
      order_id: orderId,
      plan_id: plan.id,
      plan_name: plan.name,
      amount: plan.price,
      customer_name: parsed.data.customerName,
      customer_phone: phone,
      customer_email: parsed.data.customerEmail || null,
      payment_status: "PENDING",
    });
    if (insertError) {
      console.warn("care_tip_purchases insert skipped:", insertError.message);
    }

    let cashfreeSessionId: string | null = null;
    if (paymentConfigured) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const cf = await createCashfreeOrder({
        orderId,
        orderAmount: plan.price,
        customerName: parsed.data.customerName,
        customerPhone: phone,
        customerEmail: parsed.data.customerEmail || null,
        returnUrl: `${appUrl}/plant-care-tips/success?order_id={order_id}`,
        notifyUrl: `${appUrl}/api/payments/webhook`,
      });
      cashfreeSessionId = cf.payment_session_id;

      await supabaseAdmin
        .from("care_tip_purchases")
        .update({
          cashfree_order_id: cf.cf_order_id,
          cashfree_session_id: cf.payment_session_id,
        })
        .eq("order_id", orderId);
    }

    return apiSuccess(
      {
        orderId,
        planId: plan.id,
        planName: plan.name,
        amount: plan.price,
        cashfreeSessionId,
        paymentConfigured,
      },
      undefined,
      201
    );
  } catch (err) {
    console.error("POST /api/care-tips/checkout error:", err);
    return apiError(
      "CHECKOUT_FAILED",
      err instanceof Error ? err.message : "Could not start the payment",
      500
    );
  }
}
