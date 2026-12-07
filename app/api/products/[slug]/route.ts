import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { data: product } = await supabaseAdmin
      .from("products")
      .select("*, category:categories(*), images:product_images(*), variants:product_variants(*), inventory(*)")
      .eq("slug", slug)
      .eq("status", "PUBLISHED")
      .is("deleted_at", null)
      .single();

    if (!product) return apiError("NOT_FOUND", "Product not found", 404);
    return apiSuccess(product);
  } catch (err) {
    console.error("GET /api/products/[slug] error:", err);
    return apiError("INTERNAL_ERROR", "Failed to load product", 500);
  }
}
