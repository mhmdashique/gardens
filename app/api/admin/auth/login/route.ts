import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { adminLoginSchema } from "@/lib/validators";
import {
  verifyPassword,
  signAdminToken,
  setAdminSessionCookie,
  recordAuditLog,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { generateSecureToken } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`admin-login:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many login attempts. Please wait.", 429);
    }

    const body = await req.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid credentials", 400);
    }

    const { identifier, password } = parsed.data;
    const { data: admin } = await supabaseAdmin
      .from("admins")
      .select("*, role:roles(name)")
      .or(`email.eq.${identifier.toLowerCase()},username.eq.${identifier}`)
      .single();

    if (!admin || !admin.is_active) {
      return apiError("INVALID_CREDENTIALS", "Invalid username/email or password", 401);
    }

    if (admin.locked_until && new Date(admin.locked_until) > new Date()) {
      return apiError("ACCOUNT_LOCKED", "Account temporarily locked due to failed attempts", 423);
    }

    const valid = await verifyPassword(password, admin.password_hash);
    if (!valid) {
      const attempts = (admin.failed_attempts || 0) + 1;
      await supabaseAdmin
        .from("admins")
        .update({
          failed_attempts: attempts,
          locked_until: attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null,
        })
        .eq("id", admin.id);
      return apiError("INVALID_CREDENTIALS", "Invalid username/email or password", 401);
    }

    const sessionTokenHash = generateSecureToken(16);
    const { data: session } = await supabaseAdmin
      .from("admin_sessions")
      .insert({
        admin_id: admin.id,
        token_hash: sessionTokenHash,
        ip_address: ip,
        user_agent: req.headers.get("user-agent") || null,
        expires_at: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      })
      .select()
      .single();

    await supabaseAdmin
      .from("admins")
      .update({ failed_attempts: 0, locked_until: null, last_login_at: new Date().toISOString() })
      .eq("id", admin.id);

    const roleName = admin.role?.name || "SUPER_ADMIN";
    const jwt = await signAdminToken({
      adminId: admin.id,
      username: admin.username,
      email: admin.email,
      role: roleName,
      permissions: [],
      sessionId: session?.id || sessionTokenHash,
    });

    await setAdminSessionCookie(jwt);
    await recordAuditLog({
      adminId: admin.id,
      action: "ADMIN_LOGIN",
      entityType: "admin",
      entityId: admin.id,
      ipAddress: ip,
    });

    return apiSuccess({
      admin: {
        id: admin.id,
        name: admin.name,
        username: admin.username,
        email: admin.email,
        role: roleName,
      },
    });
  } catch (err) {
    console.error("POST /api/admin/auth/login error:", err);
    return apiError("INTERNAL_ERROR", "Login failed", 500);
  }
}
