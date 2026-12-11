import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Unauthorized", 401);

  const { data, error } = await supabaseAdmin
    .from("notification_preferences")
    .select("notification_type, in_app_enabled, email_enabled")
    .eq("admin_id", session.adminId);

  if (error) {
    console.error("GET /api/admin/notification-preferences error:", error);
    return apiSuccess([]);
  }

  return apiSuccess(data || []);
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Unauthorized", 401);

  const body = await req.json().catch(() => null);
  const notificationType =
    body && typeof body.notificationType === "string" ? body.notificationType : null;
  if (!notificationType) {
    return apiError("VALIDATION_ERROR", "notificationType is required", 400);
  }

  const { error } = await supabaseAdmin.from("notification_preferences").upsert(
    {
      admin_id: session.adminId,
      notification_type: notificationType,
      in_app_enabled: Boolean(body.inAppEnabled),
      email_enabled: Boolean(body.emailEnabled),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "admin_id,notification_type" }
  );

  if (error) {
    console.error("PUT /api/admin/notification-preferences error:", error);
    return apiError("DATABASE_UNAVAILABLE", "Could not save preferences", 503);
  }

  return apiSuccess({ saved: true });
}
