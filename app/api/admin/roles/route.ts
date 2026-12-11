import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";

const roleSchema = z.object({
  name: z.string().min(2).max(60),
  description: z.string().max(300).optional().or(z.literal("")),
  permissionIds: z.array(z.string().uuid()).default([]),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "view"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const [rolesRes, permissionsRes, linksRes, adminsRes] = await Promise.all([
    supabaseAdmin.from("roles").select("*").order("name"),
    supabaseAdmin.from("permissions").select("*").order("module").order("action"),
    supabaseAdmin.from("role_permissions").select("role_id, permission_id"),
    supabaseAdmin.from("admins").select("id, role_id"),
  ]);
  const failed = [rolesRes, permissionsRes, linksRes, adminsRes].find((result) => result.error);
  if (failed?.error) {
    console.error("GET /api/admin/roles error:", failed.error);
    return apiError("DATABASE_UNAVAILABLE", "Could not load roles", 503);
  }
  const links = linksRes.data || [];
  const admins = adminsRes.data || [];
  return apiSuccess({
    roles: (rolesRes.data || []).map((role) => ({
      ...role,
      permissionIds: links.filter((link) => link.role_id === role.id).map((link) => link.permission_id),
      userCount: admins.filter((admin) => admin.role_id === role.id).length,
    })),
    permissions: permissionsRes.data || [],
  });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "edit"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const parsed = roleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid role", 400);

  const { data: role, error } = await supabaseAdmin
    .from("roles")
    .insert({ name: parsed.data.name.toUpperCase().replace(/\s+/g, "_"), description: parsed.data.description || null })
    .select()
    .single();
  if (error) {
    if (error.code === "23505") return apiError("VALIDATION_ERROR", "A role with that name already exists", 409);
    return apiError("CREATE_FAILED", "Could not create the role", 400);
  }
  if (parsed.data.permissionIds.length > 0) {
    await supabaseAdmin.from("role_permissions").insert(
      parsed.data.permissionIds.map((permissionId) => ({ role_id: role.id, permission_id: permissionId }))
    );
  }
  await recordAuditLog({ adminId: session.adminId, action: "ROLE_CREATED", entityType: "role", entityId: role.id });
  return apiSuccess(role);
}
