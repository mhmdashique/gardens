import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { supportTicketSchema } from "@/lib/validators";
import { generateSecureToken, generateTicketNumber, normalizePhone } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAdminNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`ticket:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many ticket submissions. Please wait.", 429);
    }

    const body = await req.json();
    const parsed = supportTicketSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please fill all required ticket fields", 400);
    }

    const data = parsed.data;
    const phone = normalizePhone(data.customerPhone);
    const ticketNumber = generateTicketNumber();
    const accessToken = generateSecureToken(16);

    let priority = "MEDIUM";
    if (data.category === "Damaged or dead plant" || data.category === "Payment issue") {
      priority = "HIGH";
    } else if (data.category === "Plant care advice") {
      priority = "LOW";
    }

    let orderId: string | null = null;
    if (data.orderNumber) {
      const { data: ord } = await supabaseAdmin
        .from("orders")
        .select("id")
        .eq("order_number", data.orderNumber.trim().toUpperCase())
        .eq("customer_phone", phone)
        .single();
      if (ord) orderId = ord.id;
    }

    const { data: ticket, error } = await supabaseAdmin
      .from("support_tickets")
      .insert({
        ticket_number: ticketNumber,
        access_token: accessToken,
        customer_name: data.customerName,
        customer_phone: phone,
        customer_email: data.customerEmail || null,
        order_id: orderId,
        category: data.category,
        priority,
        subject: data.subject,
      })
      .select()
      .single();

    if (error || !ticket) throw error;

    await supabaseAdmin.from("ticket_messages").insert({
      ticket_id: ticket.id,
      sender_type: "CUSTOMER",
      sender_name: data.customerName,
      content: data.description,
    });

    await createAdminNotification({
      type: "new_ticket",
      title: `New Support Ticket ${ticket.ticket_number}`,
      message: `${data.category}: ${data.subject}`,
      entityType: "support_ticket",
      entityId: ticket.id,
    });

    return apiSuccess({ ticketNumber: ticket.ticket_number, accessToken: ticket.access_token }, undefined, 201);
  } catch (err) {
    console.error("POST /api/support/tickets error:", err);
    return apiError("INTERNAL_ERROR", "Failed to create support ticket", 500);
  }
}
