import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { calculateCouponDiscount } from "@/lib/pricing";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const schema = z.object({
  code: z.string().min(1),
  subtotal: z.number().nonnegative(),
  phone: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`coupon:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many coupon attempts. Please wait a minute.", 429);
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid coupon request", 400);
    }

    const result = await calculateCouponDiscount(parsed.data);
    if (!result.valid) {
      return apiError("INVALID_COUPON", result.message || "Invalid coupon", 400);
    }

    return apiSuccess(result);
  } catch (err) {
    console.error("POST /api/coupons/validate error:", err);
    return apiError("INTERNAL_ERROR", "Failed to validate coupon", 500);
  }
}
