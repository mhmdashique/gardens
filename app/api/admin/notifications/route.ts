import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { describeDbError } from "@/lib/db-errors";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Unauthorized", 401);

  const { data, error } = await supabaseAdmin
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("GET /api/admin/notifications error:", error);
    return apiError("DATABASE_UNAVAILABLE", describeDbError(error), 503);
  }

  return apiSuccess(
    (data || []).map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      entityType: n.entity_type,
      entityId: n.entity_id,
      link: n.link,
      isRead: n.is_read,
      createdAt: n.created_at,
    }))
  );
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Unauthorized", 401);

  const body = await req.json().catch(() => ({}));
  const markAll = Boolean(body.markAll);
  const id = typeof body.id === "string" ? body.id : null;

  if (!markAll && !id) {
    return apiError("VALIDATION_ERROR", "Provide a notification id or markAll", 400);
  }

  let query = supabaseAdmin.from("notifications").update({ is_read: true });
  query = markAll ? query.eq("is_read", false) : query.eq("id", id);
  const { error } = await query;

  if (error) {
    console.error("PUT /api/admin/notifications error:", error);
    return apiError("DATABASE_UNAVAILABLE", "Could not update notifications", 503);
  }

  return apiSuccess({ ok: true });
}
