import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  return apiSuccess({
    adminId: session.adminId,
    username: session.username,
    email: session.email,
    role: session.role,
  });
}
