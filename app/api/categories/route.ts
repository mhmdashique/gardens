import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });
    if (error) throw error;
    return apiSuccess(data || []);
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return apiError("INTERNAL_ERROR", "Failed to load categories", 500);
  }
}
