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

    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseSecret =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const hasSupabaseUrl = Boolean(supabaseUrl && !supabaseUrl.includes("your-project-ref"));
    const hasSupabaseSecret = Boolean(
      supabaseSecret && !/^(your-|placeholder)/i.test(supabaseSecret)
    );
    if (!hasSupabaseUrl || !hasSupabaseSecret) {
      return apiError(
        "SUPABASE_CONFIG_MISSING",
        "Replace the Supabase placeholders in .env.local with real values, then restart the server.",
        503
      );
    }

    const { identifier, password } = parsed.data;
    const { data: admin, error: adminLookupError } = await supabaseAdmin
      .from("admins")
      .select("*, role:roles(name)")
      .or(`email.eq.${identifier.toLowerCase()},username.eq.${identifier}`)
      .maybeSingle();

    if (adminLookupError) {
      console.error("Admin lookup failed:", adminLookupError);
      if (adminLookupError.code === "PGRST205") {
        return apiError(
          "ADMIN_SCHEMA_MISSING",
          "Admin login tables are missing. Run supabase/migrations/003_admin_auth_schema.sql in the Supabase SQL Editor.",
          503
        );
      }
      return apiError(
        "ADMIN_DATABASE_UNAVAILABLE",
        "Admin login storage is unavailable. Confirm the admins and roles tables exist and Supabase is configured.",
        503
      );
    }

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
    const { data: session, error: sessionError } = await supabaseAdmin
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

    if (sessionError) {
      console.error("Admin session creation failed:", sessionError);
      if (sessionError.code === "PGRST205") {
        return apiError(
          "ADMIN_SCHEMA_MISSING",
          "Admin login tables are missing. Run supabase/migrations/003_admin_auth_schema.sql in the Supabase SQL Editor.",
          503
        );
      }
      return apiError(
        "ADMIN_SESSION_STORAGE_UNAVAILABLE",
        "Admin session storage is unavailable. Check the Supabase connection and admin schema.",
        503
      );
    }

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
