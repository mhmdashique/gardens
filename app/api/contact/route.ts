import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { contactSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAdminNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`contact:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many messages. Please try again later.", 429);
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please check your contact form fields", 400);
    }

    const { data: msg, error } = await supabaseAdmin
      .from("contact_messages")
      .insert({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      })
      .select()
      .single();

    if (error || !msg) throw error;

    await createAdminNotification({
      type: "new_message",
      title: `New Contact Message: ${msg.subject}`,
      message: `From ${msg.name} (${msg.email})`,
      entityType: "contact_message",
      entityId: msg.id,
    });

    return apiSuccess({ id: msg.id }, undefined, 201);
  } catch (err) {
    console.error("POST /api/contact error:", err);
    return apiError("INTERNAL_ERROR", "Failed to send message", 500);
  }
}
