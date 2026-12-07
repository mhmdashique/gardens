import { apiSuccess } from "@/lib/api-response";
import { clearAdminSessionCookie } from "@/lib/auth";

export async function POST() {
  await clearAdminSessionCookie();
  return apiSuccess({ loggedOut: true });
}
