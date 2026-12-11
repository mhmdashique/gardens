import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";

const updateSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(300).optional().or(z.literal("")),
  permissionIds: z.array(z.string().uuid()).optional(),
});

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "view"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const { id } = await context.params;
  const [roleRes, linksRes, permissionsRes] = await Promise.all([
    supabaseAdmin.from("roles").select("*").eq("id", id).maybeSingle(),
    supabaseAdmin.from("role_permissions").select("permission_id").eq("role_id", id),
    supabaseAdmin.from("permissions").select("*").order("module").order("action"),
  ]);
  if (!roleRes.data) return apiError("NOT_FOUND", "Role not found", 404);
  return apiSuccess({
    role: { ...roleRes.data, permissionIds: (linksRes.data || []).map((link) => link.permission_id) },
    permissions: permissionsRes.data || [],
  });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "edit"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid role", 400);

  const values: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.name !== undefined) values.name = parsed.data.name.toUpperCase().replace(/\s+/g, "_");
  if (parsed.data.description !== undefined) values.description = parsed.data.description || null;
  const { error } = await supabaseAdmin.from("roles").update(values).eq("id", id);
  if (error) return apiError("UPDATE_FAILED", "Could not update the role", 400);

  if (parsed.data.permissionIds) {
    await supabaseAdmin.from("role_permissions").delete().eq("role_id", id);
    if (parsed.data.permissionIds.length > 0) {
      await supabaseAdmin.from("role_permissions").insert(
        parsed.data.permissionIds.map((permissionId) => ({ role_id: id, permission_id: permissionId }))
      );
    }
  }

  await recordAuditLog({ adminId: session.adminId, action: "ROLE_UPDATED", entityType: "role", entityId: id });
  return apiSuccess({ updated: true });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "edit"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const { id } = await context.params;
  const { count } = await supabaseAdmin.from("admins").select("*", { count: "exact", head: true }).eq("role_id", id);
  if ((count ?? 0) > 0) return apiError("VALIDATION_ERROR", "Reassign the admins using this role first", 400);
  const { error } = await supabaseAdmin.from("roles").delete().eq("id", id);
  if (error) return apiError("DELETE_FAILED", "Could not delete the role", 400);
  await recordAuditLog({ adminId: session.adminId, action: "ROLE_DELETED", entityType: "role", entityId: id });
  return apiSuccess({ deleted: true });
}
