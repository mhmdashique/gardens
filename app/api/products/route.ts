import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const pageSize = Math.min(48, Math.max(1, Number(searchParams.get("pageSize") || "12")));
    const search = searchParams.get("search")?.trim();
    const sort = searchParams.get("sort") || "popular";

    let query = supabaseAdmin
      .from("products")
      .select("*, category:categories(id, name, slug), images:product_images(url, sort_order), inventory(available, low_stock_threshold)", {
        count: "exact",
      })
      .eq("status", "PUBLISHED")
      .is("deleted_at", null);

    if (search) query = query.ilike("name", `%${search}%`);
    if (sort === "price_asc") query = query.order("regular_price", { ascending: true });
    else if (sort === "price_desc") query = query.order("regular_price", { ascending: false });
    else if (sort === "newest") query = query.order("created_at", { ascending: false });
    else query = query.order("is_best_seller", { ascending: false });

    const { data, count, error } = await query.range((page - 1) * pageSize, page * pageSize - 1);
    if (error) throw error;

    return apiSuccess(data || [], { page, pageSize, total: count ?? 0 });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return apiError("INTERNAL_ERROR", "Failed to load products", 500);
  }
}
