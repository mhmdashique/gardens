import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hashPassword, hasPermission, recordAuditLog } from "@/lib/auth";

const SAFE_FIELDS = "id, username, email, name, role_id, is_active, last_login_at, created_at, updated_at, role:roles(id, name)";

const updateSchema = z.object({
  username: z.string().min(2).max(60).optional(),
  email: z.string().email().optional(),
  name: z.string().min(2).max(120).optional(),
  password: z.string().min(8).max(120).optional(),
  roleId: z.string().uuid().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "view"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const { id } = await context.params;
  const { data, error } = await supabaseAdmin.from("admins").select(SAFE_FIELDS).eq("id", id).maybeSingle();
  if (error) return apiError("DATABASE_UNAVAILABLE", "Could not load the admin user", 503);
  if (!data) return apiError("NOT_FOUND", "Admin user not found", 404);
  return apiSuccess(data);
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "edit"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid user", 400);
  }
  const input = parsed.data;
  const values: Record<string, unknown> = {};
  if (input.username !== undefined) values.username = input.username;
  if (input.email !== undefined) values.email = input.email.toLowerCase();
  if (input.name !== undefined) values.name = input.name;
  if (input.roleId !== undefined) values.role_id = input.roleId;
  if (input.isActive !== undefined) values.is_active = input.isActive;
  if (input.password) values.password_hash = await hashPassword(input.password);
  if (Object.keys(values).length === 0) return apiError("VALIDATION_ERROR", "Nothing to update", 400);
  values.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin.from("admins").update(values).eq("id", id).select(SAFE_FIELDS).single();
  if (error) {
    if (error.code === "23505") return apiError("VALIDATION_ERROR", "That username or email already exists", 409);
    return apiError("UPDATE_FAILED", "Could not update the admin user", 400);
  }

  await recordAuditLog({ adminId: session.adminId, action: "ADMIN_USER_UPDATED", entityType: "admin", entityId: id });
  return apiSuccess(data);
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "edit"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const { id } = await context.params;
  if (id === session.adminId) return apiError("VALIDATION_ERROR", "You cannot delete your own account", 400);
  const { error } = await supabaseAdmin.from("admins").delete().eq("id", id);
  if (error) return apiError("DELETE_FAILED", "Could not delete the admin user", 400);
  await recordAuditLog({ adminId: session.adminId, action: "ADMIN_USER_DELETED", entityType: "admin", entityId: id });
  return apiSuccess({ deleted: true });
}
