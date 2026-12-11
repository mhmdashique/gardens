import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { describeDbError } from "@/lib/db-errors";

function sanitize(values: unknown): Record<string, unknown> {
  if (!values || typeof values !== "object" || Array.isArray(values)) return {};
  const clean = { ...(values as Record<string, unknown>) };
  delete clean.id;
  delete clean.created_at;
  delete clean.updated_at;
  return clean;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const { data, error } = await supabaseAdmin.from("store_settings").select("*").limit(1);
  if (error) {
    console.error("GET /api/admin/settings error:", error);
    return apiError("DATABASE_UNAVAILABLE", describeDbError(error), 503);
  }

  return apiSuccess(data?.[0] ?? null);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const values = sanitize(await req.json().catch(() => null));
  if (Object.keys(values).length === 0) {
    return apiError("VALIDATION_ERROR", "No settings values provided", 400);
  }

  const { data, error } = await supabaseAdmin
    .from("store_settings")
    .insert(values)
    .select()
    .single();

  if (error) {
    console.error("POST /api/admin/settings error:", error);
    return apiError("CREATE_FAILED", error.message, 400);
  }

  return apiSuccess(data);
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const body = await req.json().catch(() => null);
  const id = body && typeof body.id === "string" ? body.id : null;
  const values = sanitize(body?.values);
  if (!id || Object.keys(values).length === 0) {
    return apiError("VALIDATION_ERROR", "Provide a settings id and values", 400);
  }

  const { data, error } = await supabaseAdmin
    .from("store_settings")
    .update(values)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("PATCH /api/admin/settings error:", error);
    return apiError("UPDATE_FAILED", error.message, 400);
  }

  return apiSuccess(data);
}
