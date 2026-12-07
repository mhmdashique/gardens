import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Unauthorized", 401);

  const { data } = await supabaseAdmin
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return apiSuccess(
    (data || []).map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      link: n.link,
      isRead: n.is_read,
      createdAt: n.created_at,
    }))
  );
}

export async function PUT(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Unauthorized", 401);

  const body = await req.json();
  if (body.markAll) {
    await supabaseAdmin.from("notifications").update({ is_read: true }).eq("is_read", false);
  } else if (body.id) {
    await supabaseAdmin.from("notifications").update({ is_read: true }).eq("id", body.id);
  }

  return apiSuccess({ ok: true });
}
