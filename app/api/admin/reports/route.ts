import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { getAdminSession } from "@/lib/auth";
import { describeDbError } from "@/lib/db-errors";

const DAY = 24 * 60 * 60 * 1000;

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function addDays(value: Date, days: number) {
  return new Date(value.getTime() + days * DAY);
}

function inWindow(value: unknown, from: Date, to: Date) {
  const time = new Date(String(value)).getTime();
  return !Number.isNaN(time) && time >= from.getTime() && time <= to.getTime();
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return apiError("UNAUTHORIZED", "Authentication required", 401);

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const fromParam = searchParams.get("from");
  const toParam = searchParams.get("to");
  const from = fromParam ? new Date(`${fromParam}T00:00:00`) : startOfDay(addDays(now, -29));
  const to = toParam ? new Date(`${toParam}T23:59:59.999`) : now;
  const span = Math.max(to.getTime() - from.getTime(), DAY);
  const previousTo = new Date(from.getTime() - 1);
  const previousFrom = new Date(from.getTime() - span);

  try {
    const [
      ordersRes,
      itemsRes,
      productsRes,
      categoriesRes,
      inventoryRes,
      customersRes,
      usageRes,
      couponsRes,
      paymentsRes,
    ] = await Promise.all([
      supabaseAdmin
        .from("orders")
        .select("id, order_number, customer_name, customer_phone, total_amount, discount_amount, shipping_amount, order_status, payment_status, payment_method, coupon_code, created_at"),
      supabaseAdmin.from("order_items").select("order_id, product_id, name, quantity, total_price"),
      supabaseAdmin.from("products").select("id, name, category_id, regular_price, sale_price, status"),
      supabaseAdmin.from("categories").select("id, name"),
      supabaseAdmin.from("inventory").select("id, product_id, available, reserved, low_stock_threshold"),
      supabaseAdmin.from("customers").select("id, name, phone, email, orders_count, total_spent, created_at, first_order_at"),
      supabaseAdmin.from("coupon_usage").select("coupon_id, order_id, phone, discount_amount, created_at"),
      supabaseAdmin.from("coupons").select("id, code, discount_type, discount_value, usage_count"),
      supabaseAdmin.from("payments").select("amount, status, method, created_at"),
    ]);

    const failed = [ordersRes, itemsRes, productsRes, categoriesRes, inventoryRes, customersRes, usageRes, couponsRes, paymentsRes].find((result) => result.error);
    if (failed?.error) throw failed.error;

    const orders = ordersRes.data || [];
    const items = itemsRes.data || [];
    const products = productsRes.data || [];
    const categories = categoriesRes.data || [];
    const inventory = inventoryRes.data || [];
    const customers = customersRes.data || [];
    const usage = usageRes.data || [];
    const coupons = couponsRes.data || [];
    const payments = paymentsRes.data || [];

    const active = orders.filter((order) => order.order_status !== "CANCELLED");
    const rangeOrders = active.filter((order) => inWindow(order.created_at, from, to));
    const previousOrders = active.filter((order) => inWindow(order.created_at, previousFrom, previousTo));

    const revenue = rangeOrders.reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
    const previousRevenue = previousOrders.reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
    const discount = rangeOrders.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0);
    const shipping = rangeOrders.reduce((sum, order) => sum + Number(order.shipping_amount || 0), 0);
    const aov = rangeOrders.length > 0 ? revenue / rangeOrders.length : 0;
    const previousAov = previousOrders.length > 0 ? previousRevenue / previousOrders.length : 0;

    const statusCounts: Record<string, number> = {};
    for (const order of orders) {
      const status = order.order_status || "UNKNOWN";
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    }

    const paymentMix: Record<string, number> = {};
    for (const order of rangeOrders) {
      const key = order.payment_method === "COD" ? "COD" : order.payment_status || "UNKNOWN";
      paymentMix[key] = (paymentMix[key] || 0) + 1;
    }

    // Daily (or weekly for long ranges) revenue series.
    const days = Math.max(1, Math.round((to.getTime() - from.getTime()) / DAY) + 1);
    const bucketDays = days > 45 ? 7 : 1;
    const bucketCount = Math.ceil(days / bucketDays);
    const series = Array.from({ length: bucketCount }, (_, index) => {
      const start = startOfDay(addDays(from, index * bucketDays));
      return {
        key: start.toISOString().slice(0, 10),
        label:
          bucketDays === 1
            ? start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
            : `Week of ${start.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}`,
        from: start,
        to: addDays(start, bucketDays),
        revenue: 0,
        orders: 0,
      };
    });
    for (const order of rangeOrders) {
      const created = new Date(order.created_at);
      const bucket = series.find((entry) => created >= entry.from && created < entry.to);
      if (bucket) {
        bucket.revenue += Number(order.total_amount || 0);
        bucket.orders += 1;
      }
    }

    const monthly = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - (5 - index));
      return {
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
        label: date.toLocaleDateString("en-IN", { month: "short" }),
        revenue: 0,
        orders: 0,
      };
    });
    const monthByKey = new Map(monthly.map((month) => [month.key, month]));
    for (const order of active) {
      const bucket = monthByKey.get(String(order.created_at).slice(0, 7));
      if (bucket) {
        bucket.revenue += Number(order.total_amount || 0);
        bucket.orders += 1;
      }
    }

    const rangeOrderIds = new Set(rangeOrders.map((order) => order.id));
    const productMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    const categoryMap = new Map<string, { name: string; orders: Set<string>; units: number; revenue: number }>();
    const productCategory = new Map(products.map((product) => [product.id, product.category_id]));
    const categoryName = new Map(categories.map((category) => [category.id, category.name]));

    for (const item of items) {
      if (!rangeOrderIds.has(item.order_id)) continue;
      const name = item.name || "Unknown product";
      const current = productMap.get(name) || { name, quantity: 0, revenue: 0 };
      current.quantity += Number(item.quantity || 0);
      current.revenue += Number(item.total_price || 0);
      productMap.set(name, current);

      const categoryId = item.product_id ? productCategory.get(item.product_id) : undefined;
      const catName = (categoryId && categoryName.get(categoryId)) || "Uncategorised";
      const cat = categoryMap.get(catName) || { name: catName, orders: new Set<string>(), units: 0, revenue: 0 };
      cat.orders.add(item.order_id);
      cat.units += Number(item.quantity || 0);
      cat.revenue += Number(item.total_price || 0);
      categoryMap.set(catName, cat);
    }

    const couponMap = new Map<string, { code: string; uses: number; discount: number; revenue: number }>();
    for (const coupon of coupons) {
      couponMap.set(coupon.id, { code: coupon.code, uses: 0, discount: 0, revenue: 0 });
    }
    for (const entry of usage) {
      if (!inWindow(entry.created_at, from, to)) continue;
      const bucket = couponMap.get(entry.coupon_id);
      if (!bucket) continue;
      bucket.uses += 1;
      bucket.discount += Number(entry.discount_amount || 0);
    }
    for (const order of rangeOrders) {
      if (!order.coupon_code) continue;
      const bucket = [...couponMap.values()].find((entry) => entry.code === order.coupon_code);
      if (bucket) bucket.revenue += Number(order.total_amount || 0);
    }

    const ordersByPhone = new Map<string, { count: number; last: string }>();
    for (const order of active) {
      const entry = ordersByPhone.get(order.customer_phone) || { count: 0, last: order.created_at };
      entry.count += 1;
      if (new Date(order.created_at) > new Date(entry.last)) entry.last = order.created_at;
      ordersByPhone.set(order.customer_phone, entry);
    }
    const customerRows = customers
      .map((customer) => ({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        orders: ordersByPhone.get(customer.phone)?.count ?? customer.orders_count ?? 0,
        spent: Number(customer.total_spent || 0),
        lastOrder: ordersByPhone.get(customer.phone)?.last ?? customer.first_order_at,
        createdAt: customer.created_at,
      }))
      .sort((a, b) => b.spent - a.spent);

    const productName = new Map(products.map((product) => [product.id, product.name]));
    const inventoryRows = inventory.map((row) => {
      const available = Number(row.available || 0);
      const threshold = Number(row.low_stock_threshold || 0);
      return {
        id: row.id,
        productId: row.product_id,
        name: productName.get(row.product_id) || row.product_id,
        available,
        reserved: Number(row.reserved || 0),
        threshold,
        status: available === 0 ? "OUT_OF_STOCK" : available <= threshold ? "LOW_STOCK" : "IN_STOCK",
      };
    });

    const successfulPayments = payments.filter((payment) =>
      ["SUCCESS", "PAID", "CAPTURED", "COMPLETED"].includes(String(payment.status).toUpperCase())
    );

    return apiSuccess({
      range: { from: from.toISOString(), to: to.toISOString(), days },
      totals: {
        revenue,
        orders: rangeOrders.length,
        aov,
        delivered: statusCounts.DELIVERED || 0,
        cancelled: statusCounts.CANCELLED || 0,
        discount,
        shipping,
        items: [...productMap.values()].reduce((sum, entry) => sum + entry.quantity, 0),
        customers: customerRows.length,
        payments: successfulPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
      },
      previous: { revenue: previousRevenue, orders: previousOrders.length, aov: previousAov },
      series,
      monthly,
      statusCounts,
      paymentMix,
      topProducts: [...productMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      categories: [...categoryMap.values()]
        .map((category) => ({ name: category.name, orders: category.orders.size, units: category.units, revenue: category.revenue }))
        .sort((a, b) => b.revenue - a.revenue),
      coupons: [...couponMap.values()].sort((a, b) => b.uses - a.uses),
      customers: customerRows.slice(0, 50),
      inventory: inventoryRows,
      lowStock: inventoryRows.filter((row) => row.status === "LOW_STOCK").length,
      outOfStock: inventoryRows.filter((row) => row.status === "OUT_OF_STOCK").length,
    });
  } catch (err) {
    console.error("GET /api/admin/reports error:", err);
    return apiError("INTERNAL_ERROR", describeDbError(err as { code?: string; message?: string }), 500);
  }
}
