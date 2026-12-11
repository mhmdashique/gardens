import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { getCashfreeOrderStatus } from "@/lib/cashfree";
import { planIdFromOrderId } from "@/lib/care-tips";
import { checkRateLimit } from "@/lib/rate-limit";
import { supabaseAdmin } from "@/lib/supabase";

const orderIdSchema = z.string().regex(/^CARE-starter-guide-[A-Z0-9]+$/);
const PDF_FILENAME = "GreenNest_Plant_Care_Guide_with_Grow_Bag_Sizes.pdf";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rateLimit = checkRateLimit(`care-tips-download:${ip}`, 20, 60_000);
  if (!rateLimit.allowed) {
    return apiError("RATE_LIMITED", "Too many download attempts. Please try again later.", 429);
  }

  const parsedOrderId = orderIdSchema.safeParse(req.nextUrl.searchParams.get("order_id"));
  if (!parsedOrderId.success) {
    return apiError("VALIDATION_ERROR", "A valid order reference is required.", 400);
  }

  const orderId = parsedOrderId.data;
  if (planIdFromOrderId(orderId) !== "starter-guide") {
    return apiError("NOT_FOUND", "This guide is not available for that purchase.", 404);
  }

  const { data: purchase, error: purchaseError } = await supabaseAdmin
    .from("care_tip_purchases")
    .select("plan_id, payment_status")
    .eq("order_id", orderId)
    .maybeSingle();

  if (purchase && purchase.plan_id !== "starter-guide") {
    return apiError("NOT_FOUND", "This guide is not available for that purchase.", 404);
  }

  if (purchase?.payment_status === "REFUNDED") {
    return apiError("PAYMENT_REQUIRED", "A completed payment is required to download this guide.", 403);
  }

  let paid = purchase?.payment_status === "PAID";
  if (!paid) {
    if (!process.env.CASHFREE_CLIENT_ID) {
      return apiError("PAYMENT_REQUIRED", "A completed payment is required to download this guide.", 403);
    }

    let cashfreeOrder;
    try {
      cashfreeOrder = await getCashfreeOrderStatus(orderId);
    } catch (error) {
      console.error("GET /api/care-tips/download payment verification error:", error);
      return apiError("PAYMENT_VERIFY_FAILED", "We could not verify this payment. Please try again.", 503);
    }

    if (cashfreeOrder.order_status !== "PAID") {
      return apiError("PAYMENT_REQUIRED", "A completed payment is required to download this guide.", 403);
    }

    paid = true;
    if (!purchaseError) {
      const { error: updateError } = await supabaseAdmin
        .from("care_tip_purchases")
        .update({ payment_status: "PAID", paid_at: new Date().toISOString() })
        .eq("order_id", orderId);
      if (updateError) {
        console.error("GET /api/care-tips/download purchase update error:", updateError);
      }
    }
  }

  if (!paid) {
    return apiError("PAYMENT_REQUIRED", "A completed payment is required to download this guide.", 403);
  }

  try {
    const pdf = await readFile(
      join(process.cwd(), "private-assets", "greennest-plant-care-guide-with-grow-bag-sizes.pdf")
    );
    const disposition = req.nextUrl.searchParams.get("view") === "1" ? "inline" : "attachment";

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${PDF_FILENAME}"`,
        "Content-Length": String(pdf.byteLength),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/care-tips/download file error:", error);
    return apiError("GUIDE_UNAVAILABLE", "The guide could not be downloaded right now.", 500);
  }
}
