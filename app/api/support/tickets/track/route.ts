import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { normalizePhone } from "@/lib/utils";
import { z } from "zod";

const schema = z.object({
  ticketNumber: z.string().min(4),
  phone: z.string().min(10),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Ticket number and phone are required", 400);
    }

    const phone = normalizePhone(parsed.data.phone);
    const { data: ticket } = await supabaseAdmin
      .from("support_tickets")
      .select("*, messages:ticket_messages(*)")
      .eq("ticket_number", parsed.data.ticketNumber.trim().toUpperCase())
      .eq("customer_phone", phone)
      .single();

    if (!ticket) {
      return apiError("NOT_FOUND", "Ticket not found or details don't match", 404);
    }

    return apiSuccess({
      ticketNumber: ticket.ticket_number,
      subject: ticket.subject,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      messages: (ticket.messages || [])
        .filter((m: { is_internal: boolean }) => !m.is_internal)
        .map((m: Record<string, unknown>) => ({
          id: m.id,
          senderType: m.sender_type,
          senderName: m.sender_name,
          content: m.content,
          createdAt: m.created_at,
        })),
    });
  } catch (err) {
    console.error("POST /api/support/tickets/track error:", err);
    return apiError("INTERNAL_ERROR", "Failed to track ticket", 500);
  }
}
