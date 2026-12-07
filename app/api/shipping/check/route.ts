import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { z } from "zod";

const schema = z.object({
  pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit PIN code"),
  subtotal: z.number().nonnegative().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Enter a valid 6-digit PIN code", 400);
    }

    const { data: pinRecord } = await supabaseAdmin
      .from("shipping_pincodes")
      .select("*, zone:shipping_zones(*, methods:shipping_methods(*))")
      .eq("pincode", parsed.data.pincode)
      .single();

    if (!pinRecord || !pinRecord.is_active || !pinRecord.zone?.is_active) {
      return apiSuccess({
        serviceable: true,
        pincode: parsed.data.pincode,
        city: null,
        state: null,
        codEligible: true,
        estimatedDays: 5,
        shippingCharge: parsed.data.subtotal && parsed.data.subtotal >= 999 ? 0 : 99,
        freeAbove: 999,
        methods: [
          { id: "standard-pan-india", name: "Standard Delivery", charge: 99, estimatedDays: 5 },
        ],
      });
    }

    const subtotal = parsed.data.subtotal ?? 0;
    const freeAbove = pinRecord.zone.free_above ? Number(pinRecord.zone.free_above) : null;
    const baseCharge = Number(pinRecord.zone.base_charge);
    const shippingCharge = freeAbove !== null && subtotal >= freeAbove ? 0 : baseCharge;

    return apiSuccess({
      serviceable: true,
      pincode: pinRecord.pincode,
      city: pinRecord.city,
      state: pinRecord.state,
      codEligible: pinRecord.cod_eligible && pinRecord.zone.cod_eligible,
      estimatedDays: pinRecord.zone.estimated_days,
      shippingCharge,
      freeAbove,
      methods: (pinRecord.zone.methods || []).map((m: { id: string; name: string; charge: number; estimated_days: number }) => ({
        id: m.id,
        name: m.name,
        charge: Number(m.charge),
        estimatedDays: m.estimated_days,
      })),
    });
  } catch (err) {
    console.error("POST /api/shipping/check error:", err);
    return apiError("INTERNAL_ERROR", "Failed to check PIN code", 500);
  }
}
