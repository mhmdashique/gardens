import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiSuccess, apiError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const q = new URL(req.url).searchParams.get("q")?.trim() || "";
    if (q.length < 2) return apiSuccess([]);

    const { data, error } = await supabaseAdmin
      .from("products")
      .select("id, name, slug, regular_price, sale_price")
      .eq("status", "PUBLISHED")
      .is("deleted_at", null)
      .ilike("name", `%${q}%`)
      .limit(6);

    if (error) throw error;
    return apiSuccess(
      (data || []).map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        regularPrice: p.regular_price,
        salePrice: p.sale_price,
      }))
    );
  } catch (err) {
    console.error("GET /api/products/suggest error:", err);
    return apiError("INTERNAL_ERROR", "Failed to fetch suggestions", 500);
  }
}
