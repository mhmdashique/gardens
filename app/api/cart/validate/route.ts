import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api-response";
import { priceCartItems } from "@/lib/pricing";
import { cartItemSchema } from "@/lib/validators";
import { z } from "zod";

const bodySchema = z.object({
  items: z.array(cartItemSchema),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid cart items", 400);
    }

    const result = await priceCartItems(parsed.data.items);
    return apiSuccess(result);
  } catch (err) {
    console.error("POST /api/cart/validate error:", err);
    return apiError("INTERNAL_ERROR", "Failed to validate cart", 500);
  }
}
