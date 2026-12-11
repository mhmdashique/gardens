import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { describeDbError } from "@/lib/db-errors";

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(value: Date): Date {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(value: Date, days: number): Date {
  return new Date(value.getTime() + days * DAY);
}

function resolveRange(searchParams: URLSearchParams) {
  const key = searchParams.get("range") || "7d";
  const now = new Date();
  let start = startOfDay(addDays(now, -6));
  let end = now;
  let label = "Last 7 days";

  if (key === "today") {
    start = startOfDay(now);
    label = "Today";
  } else if (key === "30d") {
    start = startOfDay(addDays(now, -29));
    label = "Last 30 days";
  } else if (key === "month") {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    label = "This month";
  } else if (key === "custom") {
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const fromDate = from ? new Date(`${from}T00:00:00`) : null;
    const toDate = to ? new Date(`${to}T23:59:59.999`) : null;
    if (fromDate && toDate && !Number.isNaN(fromDate.getTime()) && !Number.isNaN(toDate.getTime())) {
      start = fromDate;
      end = toDate;
      label = `${fromDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} – ${toDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}`;
    }
  }

  const span = Math.max(end.getTime() - start.getTime(), DAY);
  const previousEnd = new Date(start.getTime());
  const previousStart = new Date(start.getTime() - span);

  return { key, start, end, previousStart, previousEnd, label };
}

function inWindow(value: unknown, start: Date, end: Date): boolean {
  const time = new Date(String(value)).getTime();
  return !Number.isNaN(time) && time >= start.getTime() && time <= end.getTime();
}

function sumRevenue(orders: Array<Record<string, unknown>>): number {
  return orders.reduce(
    (total, order) =>
      order.order_status === "CANCELLED" ? total : total + Number(order.total_amount || 0),
    0
  );
}

interface SeriesPoint {
  date: string;
  label: string;
  revenue: number;
  orders: number;
}

function buildRevenueSeries(
  orders: Array<Record<string, unknown>>,
  start: Date,
  days: number,
  labelMode: "weekday" | "day"
): SeriesPoint[] {
  const series: SeriesPoint[] = Array.from({ length: days }, (_, index) => {
    const date = startOfDay(addDays(start, index));
    return {
      date: date.toISOString().slice(0, 10),
      label:
        labelMode === "weekday"
          ? date.toLocaleDateString("en-IN", { weekday: "short" })
          : String(date.getDate()),
      revenue: 0,
      orders: 0,
    };
  });
  const bucketByDate = new Map(series.map((bucket) => [bucket.date, bucket]));
  for (const order of orders) {
    if (order.order_status === "CANCELLED") continue;
    const bucket = bucketByDate.get(String(order.created_at).slice(0, 10));
    if (bucket) {
      bucket.revenue += Number(order.total_amount || 0);
      bucket.orders += 1;
    }
  }
  return series;
}

function statusBreakdown(
  orders: Array<Record<string, unknown>>,
  start?: Date,
  end?: Date
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const order of orders) {
    if (start && end && !inWindow(order.created_at, start, end)) continue;
    const status = String(order.order_status || "UNKNOWN");
    counts[status] = (counts[status] || 0) + 1;
  }
  return counts;
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return apiError("UNAUTHORIZED", "Authentication required", 401);
  }

  const range = resolveRange(req.nextUrl.searchParams);

  try {
    const [
      ordersRes,
      customersRes,
      inventoryRes,
      ticketsRes,
      msgRes,
      notifRes,
      recentRes,
      itemsRes,
      reviewsRes,
      settingsRes,
    ] = await Promise.all([
      supabaseAdmin
        .from("orders")
        .select("total_amount, order_status, payment_status, created_at"),
      supabaseAdmin.from("customers").select("id, created_at, first_order_at"),
      supabaseAdmin.from("inventory").select("available, low_stock_threshold"),
      supabaseAdmin.from("support_tickets").select("status, created_at"),
      supabaseAdmin
        .from("contact_messages")
        .select("*", { count: "exact", head: true })
        .eq("status", "UNREAD"),
      supabaseAdmin
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("is_read", false),
      supabaseAdmin
        .from("orders")
        .select(
          "id, order_number, customer_name, customer_phone, total_amount, order_status, payment_status, payment_method, created_at, shipping_city, shipping_state"
        )
        .order("created_at", { ascending: false })
        .limit(8),
      supabaseAdmin
        .from("order_items")
        .select("order_id, product_id, name, quantity, total_price, image_url"),
      supabaseAdmin
        .from("reviews")
        .select("*", { count: "exact", head: true })
        .eq("is_approved", false),
      supabaseAdmin.from("store_settings").select("settings").limit(1),
    ]);

    const failedQuery = [
      ordersRes,
      customersRes,
      inventoryRes,
      ticketsRes,
      msgRes,
      notifRes,
      recentRes,
      itemsRes,
      reviewsRes,
    ].find((result) => result.error);
    if (failedQuery?.error) throw failedQuery.error;

    const allOrders = ordersRes.data || [];
    const activeOrders = allOrders.filter((order) => order.order_status !== "CANCELLED");

    const currentOrders = activeOrders.filter((order) =>
      inWindow(order.created_at, range.start, range.end)
    );
    const previousOrders = activeOrders.filter((order) =>
      inWindow(order.created_at, range.previousStart, range.previousEnd)
    );

    const totalRevenue = sumRevenue(currentOrders);
    const previousRevenue = sumRevenue(previousOrders);
    const totalOrders = currentOrders.length;
    const aov = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    const statusCounts: Record<string, number> = {};
    const paymentMix: Record<string, number> = {};
    for (const order of allOrders) {
      const status = order.order_status || "UNKNOWN";
      statusCounts[status] = (statusCounts[status] || 0) + 1;
      const payment = order.payment_status || "UNKNOWN";
      paymentMix[payment] = (paymentMix[payment] || 0) + 1;
    }
    const pendingOrders =
      (statusCounts.PLACED || 0) + (statusCounts.CONFIRMED || 0) + (statusCounts.PROCESSING || 0);

    const customers = customersRes.data || [];
    const customersInRange = customers.filter((customer) =>
      inWindow(customer.created_at, range.start, range.end)
    ).length;
    const customersInPrevious = customers.filter((customer) =>
      inWindow(customer.created_at, range.previousStart, range.previousEnd)
    ).length;

    const tickets = ticketsRes.data || [];
    const openTickets = tickets.filter((ticket) =>
      ["OPEN", "IN_PROGRESS", "REOPENED"].includes(ticket.status)
    ).length;
    const ticketsInRange = tickets.filter((ticket) =>
      inWindow(ticket.created_at, range.start, range.end)
    ).length;
    const ticketsInPrevious = tickets.filter((ticket) =>
      inWindow(ticket.created_at, range.previousStart, range.previousEnd)
    ).length;

    const lowStockCount = (inventoryRes.data || []).filter(
      (row) => Number(row.available) <= Number(row.low_stock_threshold ?? 10)
    ).length;

    const todayStart = startOfDay(new Date());
    const todayOrders = activeOrders.filter((order) =>
      inWindow(order.created_at, todayStart, new Date())
    );
    const today = {
      revenue: sumRevenue(todayOrders),
      orders: todayOrders.length,
    };

    const revenueSeries = Array.from({ length: 7 }, (_, index) => {
      const date = startOfDay(addDays(new Date(), -(6 - index)));
      return {
        date: date.toISOString().slice(0, 10),
        label: date.toLocaleDateString("en-IN", { weekday: "short" }),
        revenue: 0,
        orders: 0,
      };
    });
    const bucketByDate = new Map(revenueSeries.map((bucket) => [bucket.date, bucket]));
    for (const order of activeOrders) {
      const bucket = bucketByDate.get(String(order.created_at).slice(0, 10));
      if (bucket) {
        bucket.revenue += Number(order.total_amount || 0);
        bucket.orders += 1;
      }
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const last30Start = startOfDay(addDays(now, -29));
    const revenueSeriesByRange = {
      sevenDays: buildRevenueSeries(activeOrders, startOfDay(addDays(now, -6)), 7, "weekday"),
      thirtyDays: buildRevenueSeries(activeOrders, last30Start, 30, "day"),
      month: buildRevenueSeries(activeOrders, monthStart, now.getDate(), "day"),
    };

    const statusCountsByPeriod = {
      month: statusBreakdown(allOrders, monthStart, now),
      last30: statusBreakdown(allOrders, last30Start, now),
      all: statusCounts,
    };

    const itemsByOrder = new Map<string, number>();
    for (const item of itemsRes.data || []) {
      if (!item.order_id) continue;
      itemsByOrder.set(
        item.order_id,
        (itemsByOrder.get(item.order_id) || 0) + Number(item.quantity || 0)
      );
    }

    const productMap = new Map<
      string,
      { productId: string | null; name: string; imageUrl: string | null; quantity: number; revenue: number }
    >();
    for (const item of itemsRes.data || []) {
      const name = item.name || "Unknown product";
      const key = item.product_id || name;
      const current = productMap.get(key) || {
        productId: item.product_id || null,
        name,
        imageUrl: item.image_url || null,
        quantity: 0,
        revenue: 0,
      };
      current.quantity += Number(item.quantity || 0);
      current.revenue += Number(item.total_price || 0);
      if (!current.imageUrl && item.image_url) current.imageUrl = item.image_url;
      productMap.set(key, current);
    }
    const topProducts = [...productMap.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const settings = (settingsRes.data?.[0]?.settings || {}) as Record<string, unknown>;
    const configuredTarget = Number(settings.monthly_sales_target) || 0;
    const salesGoals = buildSalesGoals(activeOrders, configuredTarget);

    return apiSuccess({
      range: {
        key: range.key,
        label: range.label,
        from: range.start.toISOString(),
        to: range.end.toISOString(),
      },
      kpis: {
        totalRevenue,
        totalOrders,
        newCustomers: customersInRange,
        totalCustomers: customers.length,
        pendingOrders,
        lowStockCount,
        aov,
        openTickets,
        trends: {
          revenue: { current: totalRevenue, previous: previousRevenue },
          orders: { current: totalOrders, previous: previousOrders.length },
          customers: { current: customersInRange, previous: customersInPrevious },
          tickets: { current: ticketsInRange, previous: ticketsInPrevious },
        },
      },
      today,
      badges: {
        pendingOrders,
        openTickets,
        unreadMessages: msgRes.count ?? 0,
        lowStockCount,
        unreadNotifications: notifRes.count ?? 0,
      },
      statusCounts,
      statusCountsByPeriod,
      paymentMix,
      topProducts,
      revenueSeries: revenueSeriesByRange,
      salesGoals,
      salesTarget: {
        configured: configuredTarget || null,
        source: configuredTarget ? "settings" : "previous-period",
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
        city: o.shipping_city,
        state: o.shipping_state,
        itemsCount: itemsByOrder.get(o.id) || 0,
      })),
      attention: {
        pendingOrders,
        lowStockCount,
        openTickets,
        unreadMessages: msgRes.count ?? 0,
        pendingReviews: reviewsRes.count ?? 0,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/dashboard error:", err);
    return apiError(
      "INTERNAL_ERROR",
      describeDbError(err as { code?: string; message?: string }),
      500
    );
  }
}

type OrderRow = { total_amount: unknown; order_status: unknown; created_at: unknown };

function buildSalesGoals(orders: OrderRow[], monthlyTarget: number) {
  const now = new Date();
  const todayStart = startOfDay(now);

  const bucket = (start: Date, end: Date, label: string, target: number) => {
    const achieved = orders
      .filter((order) => inWindow(order.created_at, start, end))
      .reduce((total, order) => total + Number(order.total_amount || 0), 0);
    return { key: start.toISOString().slice(0, 10), label, achieved, target: Math.round(target) };
  };

  const sumBetween = (start: Date, end: Date) =>
    orders
      .filter((order) => inWindow(order.created_at, start, end))
      .reduce((total, order) => total + Number(order.total_amount || 0), 0);

  // Daily: last 7 days
  const dailyBase = monthlyTarget ? monthlyTarget / 30 : sumBetween(addDays(todayStart, -7), todayStart) / 7;
  const daily = Array.from({ length: 7 }, (_, index) => {
    const start = addDays(todayStart, -(6 - index));
    const end = addDays(start, 1);
    return bucket(start, end, start.toLocaleDateString("en-IN", { weekday: "short" }), dailyBase);
  });

  // Weekly: last 8 rolling weeks
  const weeklyBase = monthlyTarget
    ? (monthlyTarget * 12) / 52
    : sumBetween(addDays(todayStart, -56), todayStart) / 8;
  const weekly = Array.from({ length: 8 }, (_, index) => {
    const start = addDays(todayStart, -(7 * (8 - index)) + 1);
    const end = addDays(start, 7);
    return bucket(
      start,
      end,
      start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      weeklyBase
    );
  });

  // Monthly: last 6 calendar months
  const monthStart = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth() - offset, 1);
  const monthlyBase = monthlyTarget
    ? monthlyTarget
    : sumBetween(monthStart(12), monthStart(6)) / 6;
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const start = monthStart(5 - index);
    const end = monthStart(4 - index);
    return bucket(
      start,
      end,
      start.toLocaleDateString("en-IN", { month: "short" }),
      monthlyBase
    );
  });

  return { daily, weekly, monthly };
}
