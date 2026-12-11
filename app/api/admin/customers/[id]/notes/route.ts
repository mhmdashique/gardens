import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";

const schema = z.object({ note: z.string().min(1).max(1000) });

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);
  const { id } = await context.params;
  const { data, error } = await supabaseAdmin
    .from("customer_notes")
    .select("*")
    .eq("customer_id", id)
    .order("created_at", { ascending: false });
  if (error) {
    return apiError(
      "DATABASE_UNAVAILABLE",
      error.code === "PGRST205"
        ? "Customer notes are not set up. Run supabase/migrations/005_admin_full_pages.sql."
        : "Could not load notes",
      503
    );
  }
  return apiSuccess(data || []);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);
  const { id } = await context.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("VALIDATION_ERROR", "Write a note first", 400);

  const { data, error } = await supabaseAdmin
    .from("customer_notes")
    .insert({ customer_id: id, admin_id: session.adminId, note: parsed.data.note })
    .select()
    .single();
  if (error) {
    return apiError(
      "DATABASE_UNAVAILABLE",
      error.code === "PGRST205"
        ? "Customer notes are not set up. Run supabase/migrations/005_admin_full_pages.sql."
        : "Could not save the note",
      503
    );
  }
  return apiSuccess(data);
}
