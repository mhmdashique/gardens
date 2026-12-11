import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, signSupabaseAdminRealtimeToken } from "@/lib/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const token = await signSupabaseAdminRealtimeToken(session.adminId);
  return apiSuccess({ token });
}
