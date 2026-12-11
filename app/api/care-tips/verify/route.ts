import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getCashfreeOrderStatus } from "@/lib/cashfree";
import { getCarePlan, planIdFromOrderId, planTier } from "@/lib/care-tips";

const schema = z.object({
  orderId: z.string().min(4),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Order ID is required", 400);
    }

    const { orderId } = parsed.data;
    const derivedPlanId = planIdFromOrderId(orderId);

    let purchase: {
      order_id: string;
      plan_id: string;
      plan_name: string;
      amount: number;
      payment_status: string;
    } | null = null;

    const { data, error } = await supabaseAdmin
      .from("care_tip_purchases")
      .select("order_id, plan_id, plan_name, amount, payment_status")
      .eq("order_id", orderId)
      .maybeSingle();

    if (!error && data) {
      purchase = data;
    }

    let status = purchase?.payment_status ?? "PENDING";

    // Ask Cashfree directly when the database is not reachable or the row is still pending.
    if (status !== "PAID" && process.env.CASHFREE_CLIENT_ID) {
      try {
        const cfOrder = await getCashfreeOrderStatus(orderId);
        if (cfOrder.order_status === "PAID") {
          status = "PAID";
          await supabaseAdmin
            .from("care_tip_purchases")
            .update({ payment_status: "PAID", paid_at: new Date().toISOString() })
            .eq("order_id", orderId);
        } else if (cfOrder.order_status === "EXPIRED" || cfOrder.order_status === "TERMINATED") {
          status = "FAILED";
        }
      } catch {
        // Unknown order at the gateway; keep the stored status.
      }
    }

    const planId = purchase?.plan_id ?? derivedPlanId ?? null;
    const plan = getCarePlan(planId);

    if (!plan && status !== "PAID") {
      return apiError("NOT_FOUND", "We could not find that purchase", 404);
    }

    return apiSuccess({
      orderId,
      planId: plan?.id ?? planId,
      planName: purchase?.plan_name ?? plan?.name ?? null,
      amount: purchase?.amount ?? plan?.price ?? null,
      status,
      unlockedTier: status === "PAID" ? planTier(plan?.id ?? planId) : 0,
    });
  } catch (err) {
    console.error("POST /api/care-tips/verify error:", err);
    return apiError("INTERNAL_ERROR", "Could not verify this purchase", 500);
  }
}
