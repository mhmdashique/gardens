import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hashPassword, hasPermission, recordAuditLog } from "@/lib/auth";

const SAFE_FIELDS = "id, username, email, name, role_id, is_active, last_login_at, created_at, updated_at, role:roles(id, name)";

const createSchema = z.object({
  username: z.string().min(2).max(60),
  email: z.string().email(),
  name: z.string().min(2).max(120),
  password: z.string().min(8).max(120),
  roleId: z.string().uuid(),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "view"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const { data, error } = await supabaseAdmin.from("admins").select(SAFE_FIELDS).order("created_at", { ascending: true });
  if (error) {
    console.error("GET /api/admin/users error:", error);
    return apiError("DATABASE_UNAVAILABLE", "Could not load admin users", 503);
  }
  return apiSuccess(data || []);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session || !(session.role === "SUPER_ADMIN" || hasPermission(session, "settings", "edit"))) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid user", 400);
  }
  const input = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("admins")
    .insert({
      username: input.username,
      email: input.email.toLowerCase(),
      name: input.name,
      password_hash: await hashPassword(input.password),
      role_id: input.roleId,
      is_active: input.isActive,
    })
    .select(SAFE_FIELDS)
    .single();

  if (error) {
    if (error.code === "23505") return apiError("VALIDATION_ERROR", "That username or email already exists", 409);
    console.error("POST /api/admin/users error:", error);
    return apiError("CREATE_FAILED", "Could not create the admin user", 400);
  }

  await recordAuditLog({
    adminId: session.adminId,
    action: "ADMIN_USER_CREATED",
    entityType: "admin",
    entityId: data.id,
  });
  return apiSuccess(data);
}
