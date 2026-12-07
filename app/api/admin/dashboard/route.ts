import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Authentication required", 401);
  }

  try {
    const [
      ordersRes,
      pendingRes,
      custRes,
      lowStockRes,
      ticketsRes,
      msgRes,
      notifRes,
      recentRes,
    ] = await Promise.all([
      supabaseAdmin.from("orders").select("total_amount", { count: "exact" }).neq("order_status", "CANCELLED"),
      supabaseAdmin.from("orders").select("*", { count: "exact", head: true }).in("order_status", ["PLACED", "CONFIRMED", "PROCESSING"]),
      supabaseAdmin.from("customers").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("inventory").select("*", { count: "exact", head: true }).lte("available", 10),
      supabaseAdmin.from("support_tickets").select("*", { count: "exact", head: true }).in("status", ["OPEN", "IN_PROGRESS", "REOPENED"]),
      supabaseAdmin.from("contact_messages").select("*", { count: "exact", head: true }).eq("status", "UNREAD"),
      supabaseAdmin.from("notifications").select("*", { count: "exact", head: true }).eq("is_read", false),
      supabaseAdmin
        .from("orders")
        .select("id, order_number, customer_name, customer_phone, total_amount, order_status, payment_status, payment_method, created_at")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

    const totalRevenue = (ordersRes.data || []).reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
    const totalOrders = ordersRes.count ?? 0;
    const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    return apiSuccess({
      kpis: {
        totalRevenue,
        totalOrders,
        newCustomers: custRes.count ?? 0,
        pendingOrders: pendingRes.count ?? 0,
        lowStockCount: lowStockRes.count ?? 0,
        aov,
        openTickets: ticketsRes.count ?? 0,
      },
      badges: {
        pendingOrders: pendingRes.count ?? 0,
        openTickets: ticketsRes.count ?? 0,
        unreadMessages: msgRes.count ?? 0,
        lowStockCount: lowStockRes.count ?? 0,
        unreadNotifications: notifRes.count ?? 0,
      },
      recentOrders: (recentRes.data || []).map((o) => ({
        id: o.id,
        orderNumber: o.order_number,
        customerName: o.customer_name,
        customerPhone: o.customer_phone,
        totalAmount: o.total_amount,
        orderStatus: o.order_status,
        paymentStatus: o.payment_status,
        paymentMethod: o.payment_method,
        createdAt: o.created_at,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/dashboard error:", err);
    return apiError("INTERNAL_ERROR", "Failed to load dashboard", 500);
  }
}
