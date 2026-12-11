import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import {
  getAdminSession,
  hashPassword,
  recordAuditLog,
  verifyPassword,
} from "@/lib/auth";

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const body = await req.json().catch(() => null);
  const currentPassword =
    body && typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = body && typeof body.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword || newPassword.length < 8) {
    return apiError(
      "VALIDATION_ERROR",
      "Provide your current password and a new password of at least 8 characters",
      400
    );
  }

  const { data: admin, error: lookupError } = await supabaseAdmin
    .from("admins")
    .select("id, password_hash")
    .eq("id", session.adminId)
    .maybeSingle();

  if (lookupError || !admin) {
    return apiError("NOT_FOUND", "Administrator account not found", 404);
  }

  const valid = await verifyPassword(currentPassword, admin.password_hash);
  if (!valid) {
    return apiError("INVALID_CREDENTIALS", "Your current password is incorrect", 400);
  }

  const passwordHash = await hashPassword(newPassword);
  const { error: updateError } = await supabaseAdmin
    .from("admins")
    .update({ password_hash: passwordHash, updated_at: new Date().toISOString() })
    .eq("id", admin.id);

  if (updateError) {
    console.error("PUT /api/admin/auth/password error:", updateError);
    return apiError("UPDATE_FAILED", "Could not update the password", 503);
  }

  await recordAuditLog({
    adminId: session.adminId,
    action: "ADMIN_PASSWORD_CHANGED",
    entityType: "admin",
    entityId: session.adminId,
  });

  return apiSuccess({ updated: true });
}
