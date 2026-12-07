import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission } from "@/lib/auth";
import { z } from "zod";

export async function GET() {
  const session = await getAdminSession();
  if (!hasPermission(session, "support", "view")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const { data, error } = await supabaseAdmin
    .from("support_tickets")
    .select("*, messages:ticket_messages(*)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return apiError("INTERNAL_ERROR", "Failed to load tickets", 500);
  return apiSuccess(data || []);
}

const updateSchema = z.object({
  ticketId: z.string().min(1),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED", "REOPENED"]),
  reply: z.string().max(4000).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasPermission(session, "support", "edit")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid ticket update", 400);
  }

  const { ticketId, status, reply } = parsed.data;

  await supabaseAdmin
    .from("support_tickets")
    .update({ status, last_activity: new Date().toISOString() })
    .eq("id", ticketId);

  if (reply && reply.trim()) {
    await supabaseAdmin.from("ticket_messages").insert({
      ticket_id: ticketId,
      sender_type: "ADMIN",
      sender_name: session?.username || "GreenNest Support",
      content: reply.trim(),
    });
  }

  return apiSuccess({ updated: true });
}
