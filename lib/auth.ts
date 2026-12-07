import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase";

const ADMIN_COOKIE_NAME = "gn_admin_session";

function getAdminJwtSecret(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET || "dev-only-greennest-admin-secret-change-me";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export interface AdminSessionPayload {
  adminId: string;
  username: string;
  email: string;
  role: string;
  permissions: string[];
  sessionId: string;
}

export async function signAdminToken(payload: AdminSessionPayload): Promise<string> {
  const ttlMinutes = Number(process.env.ADMIN_SESSION_TTL_MINUTES || "30");
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ttlMinutes}m`)
    .sign(getAdminJwtSecret());
}

export async function verifyAdminToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAdminJwtSecret());
    return payload as unknown as AdminSessionPayload;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export function hasPermission(
  session: AdminSessionPayload | null,
  module: string,
  action: string
): boolean {
  if (!session) return false;
  if (session.role === "SUPER_ADMIN") return true;
  return session.permissions.includes(`${module}:${action}`);
}

export async function setAdminSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

/**
 * Issues a short-lived Supabase-compatible JWT with app_role='admin'
 * so the admin browser can subscribe to Supabase Realtime with RLS enabled.
 */
export async function signSupabaseAdminRealtimeToken(adminId: string): Promise<string> {
  const secret = process.env.SUPABASE_JWT_SECRET || "dev-only-supabase-jwt-secret";
  return new SignJWT({
    sub: adminId,
    role: "authenticated",
    app_role: "admin",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(new TextEncoder().encode(secret));
}

export async function recordAuditLog(params: {
  adminId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string;
}) {
  try {
    await supabaseAdmin.from("audit_logs").insert({
      admin_id: params.adminId ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      before: params.before ?? null,
      after: params.after ?? null,
      ip_address: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
