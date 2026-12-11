import { NextRequest } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession, hasPermission, recordAuditLog } from "@/lib/auth";
import { describeDbError } from "@/lib/db-errors";
import { generateSecureToken, generateTicketNumber } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasPermission(session, "support", "view")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const id = new URL(req.url).searchParams.get("id");
  let query = supabaseAdmin
    .from("support_tickets")
    .select(
      "*, messages:ticket_messages(*), attachments:ticket_attachments(*), order:orders(id, order_number, total_amount, order_status, payment_status)"
    )
    .order("created_at", { ascending: false })
    .limit(id ? 1 : 100);

  if (id) query = query.eq("id", id);

  const { data, error } = await query;
  if (error) {
    console.error("GET /api/admin/support error:", error);
    return apiError("DATABASE_UNAVAILABLE", describeDbError(error), 503);
  }
  if (id) {
    if (!data || data.length === 0) return apiError("NOT_FOUND", "Ticket not found", 404);
    return apiSuccess(data[0]);
  }
  return apiSuccess(data || []);
}

const updateSchema = z.object({
  action: z.literal("update").optional(),
  ticketId: z.string().min(1),
  status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED", "REOPENED"]),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  reply: z.string().max(4000).optional(),
  attachmentUrl: z.string().url().optional(),
});

const noteSchema = z.object({
  action: z.literal("note"),
  ticketId: z.string().min(1),
  content: z.string().min(1).max(4000),
});

const createSchema = z.object({
  action: z.literal("create"),
  customerName: z.string().min(2).max(120),
  customerPhone: z.string().min(6).max(20),
  customerEmail: z.string().email().nullish().or(z.literal("")),
  subject: z.string().min(3).max(200),
  category: z.string().min(1).max(60),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  message: z.string().min(3).max(4000),
  orderId: z.string().uuid().nullish(),
});

const bodySchema = z.union([createSchema, noteSchema, updateSchema]);

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!hasPermission(session, "support", "edit")) {
    return apiError("FORBIDDEN", "Insufficient permissions", 403);
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid ticket update", 400);
  }
  const body = parsed.data;

  if ("action" in body && body.action === "create") {
    const { data: ticket, error } = await supabaseAdmin
      .from("support_tickets")
      .insert({
        ticket_number: generateTicketNumber(),
        access_token: generateSecureToken(24),
        customer_name: body.customerName,
        customer_phone: body.customerPhone,
        customer_email: body.customerEmail || null,
        subject: body.subject,
        category: body.category,
        priority: body.priority,
        order_id: body.orderId || null,
        status: "OPEN",
        last_activity: new Date().toISOString(),
      })
      .select()
      .single();
    if (error || !ticket) {
      console.error("Create ticket error:", error);
      return apiError("CREATE_FAILED", "Could not create the ticket", 500);
    }
    await supabaseAdmin.from("ticket_messages").insert({
      ticket_id: ticket.id,
      sender_type: "CUSTOMER",
      sender_name: body.customerName,
      content: body.message,
    });
    await recordAuditLog({
      adminId: session?.adminId,
      action: "SUPPORT_TICKET_CREATED",
      entityType: "support_ticket",
      entityId: ticket.id,
    });
    return apiSuccess(ticket);
  }

  if ("action" in body && body.action === "note") {
    const { error } = await supabaseAdmin.from("ticket_messages").insert({
      ticket_id: body.ticketId,
      sender_type: "INTERNAL",
      sender_name: session?.username || "GreenNest Support",
      content: body.content,
    });
    if (error) {
      console.error("Ticket note error:", error);
      return apiError("DATABASE_UNAVAILABLE", "Could not save the note", 503);
    }
    await supabaseAdmin
      .from("support_tickets")
      .update({ last_activity: new Date().toISOString() })
      .eq("id", body.ticketId);
    return apiSuccess({ noted: true });
  }

  const update = body as z.infer<typeof updateSchema>;
  const { ticketId, status, priority, reply, attachmentUrl } = update;

  const { error: updateError } = await supabaseAdmin
    .from("support_tickets")
    .update({
      status,
      ...(priority ? { priority } : {}),
      last_activity: new Date().toISOString(),
    })
    .eq("id", ticketId);

  if (updateError) {
    console.error("POST /api/admin/support update error:", updateError);
    return apiError("DATABASE_UNAVAILABLE", "Could not update the ticket", 503);
  }

  if (reply && reply.trim()) {
    const { data: message, error: replyError } = await supabaseAdmin
      .from("ticket_messages")
      .insert({
        ticket_id: ticketId,
        sender_type: "ADMIN",
        sender_name: session?.username || "GreenNest Support",
        content: reply.trim(),
      })
      .select()
      .single();
    if (replyError) {
      console.error("POST /api/admin/support reply error:", replyError);
      return apiError("DATABASE_UNAVAILABLE", "Ticket updated, but the reply could not be saved", 503);
    }
    if (attachmentUrl && message) {
      await supabaseAdmin.from("ticket_attachments").insert({
        ticket_id: ticketId,
        message_id: message.id,
        file_name: attachmentUrl.split("/").pop() || "Attachment",
        file_url: attachmentUrl,
      });
    }
  }

  return apiSuccess({ updated: true });
}
