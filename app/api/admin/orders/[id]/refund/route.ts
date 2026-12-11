import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";
import { createCashfreeRefund } from "@/lib/cashfree";
import { revalidateStorefront } from "@/lib/storefront-revalidate";

const schema = z.object({
  amount: z.number().positive(),
  reason: z.string().min(3).max(500),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!hasPermission(session, "orders", "edit")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const { id } = await context.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Provide a valid refund amount and reason", 400);
  }

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("*, payments:payments(*)")
    .eq("id", id)
    .maybeSingle();
  if (!order) return apiError("NOT_FOUND", "Order not found", 404);

  const { data: existingRefunds } = await supabaseAdmin
    .from("refunds")
    .select("amount, status")
    .eq("order_id", id);
  const alreadyRefunded = (existingRefunds || [])
    .filter((refund) => !["FAILED", "CANCELLED"].includes(String(refund.status)))
    .reduce((sum, refund) => sum + Number(refund.amount || 0), 0);
  const refundable = Number(order.total_amount || 0) - alreadyRefunded;
  if (parsed.data.amount > refundable + 0.01) {
    return apiError(
      "VALIDATION_ERROR",
      `Only ${refundable.toFixed(2)} is still refundable on this order`,
      400
    );
  }

  const payments = (order.payments || []) as Array<Record<string, unknown>>;
  const payment =
    payments.find((item) => String(item.status).toUpperCase() === "SUCCESS") ||
    payments.find((item) => String(item.status).toUpperCase() === "PAID") ||
    payments[payments.length - 1];

  const isCod =
    order.payment_method === "COD" || String(order.payment_status).startsWith("COD");
  const gatewayOrderId = String(
    payment?.gateway_order_id || order.cashfree_order_id || ""
  );
  const canRefundGateway =
    !isCod && Boolean(payment) && Boolean(gatewayOrderId) && Boolean(process.env.CASHFREE_CLIENT_ID);

  const refundId = `RF-${Date.now()}`;
  let gatewayResponse: unknown = null;
  let status = "PENDING";

  if (canRefundGateway) {
    try {
      gatewayResponse = await createCashfreeRefund({
        orderId: gatewayOrderId,
        refundId,
        refundAmount: parsed.data.amount,
        refundNote: parsed.data.reason,
      });
      status = "PROCESSED";
    } catch (error) {
      return apiError(
        "REFUND_FAILED",
        error instanceof Error ? error.message : "Cashfree refund failed",
        502
      );
    }
  }

  const { data: refund, error: insertError } = await supabaseAdmin
    .from("refunds")
    .insert({
      order_id: id,
      payment_id: payment?.id ?? null,
      gateway_refund_id: refundId,
      amount: parsed.data.amount,
      status,
      reason: parsed.data.reason,
      raw_response: gatewayResponse ?? { source: "manual" },
    })
    .select()
    .single();

  if (insertError) {
    console.error("Refund insert failed:", insertError);
    return apiError("REFUND_FAILED", "Could not record the refund", 500);
  }

  const fullyRefunded = alreadyRefunded + parsed.data.amount >= Number(order.total_amount || 0) - 0.01;
  await supabaseAdmin
    .from("orders")
    .update({
      payment_status: fullyRefunded ? "REFUNDED" : "PARTIALLY_REFUNDED",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  await supabaseAdmin.from("order_status_history").insert({
    order_id: id,
    status: order.order_status,
    note: `Refund of ₹${parsed.data.amount.toFixed(2)} requested by ${session?.username || "admin"}: ${parsed.data.reason}`,
    changed_by: session?.username || "ADMIN",
  });

  await recordAuditLog({
    adminId: session?.adminId,
    action: "ORDER_REFUND",
    entityType: "order",
    entityId: id,
    before: { refunded: alreadyRefunded },
    after: { refunded: alreadyRefunded + parsed.data.amount, status },
  });

  revalidateStorefront();
  return apiSuccess(refund);
}
