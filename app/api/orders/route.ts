import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { apiError, apiSuccess } from "@/lib/api-response";
import { checkoutSchema } from "@/lib/validators";
import { priceCartItems, calculateCouponDiscount } from "@/lib/pricing";
import {
  generateOrderNumber,
  generateSecureToken,
  normalizePhone,
} from "@/lib/utils";
import { createCashfreeOrder } from "@/lib/cashfree";
import { createAdminNotification } from "@/lib/notifications";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    const rl = checkRateLimit(`order:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return apiError("RATE_LIMITED", "Too many order attempts. Please wait a minute.", 429);
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please check your checkout details", 400);
    }

    const data = parsed.data;
    const phone = normalizePhone(data.customerPhone);

    if (data.idempotencyKey) {
      const { data: existing } = await supabaseAdmin
        .from("orders")
        .select("*")
        .eq("idempotency_key", data.idempotencyKey)
        .single();
      if (existing) {
        return apiSuccess({
          orderNumber: existing.order_number,
          trackingToken: existing.tracking_token,
          paymentMethod: existing.payment_method,
          cashfreeSessionId: existing.cashfree_session_id,
          totalAmount: Number(existing.total_amount),
        });
      }
    }

    const { data: existingCustomer } = await supabaseAdmin
      .from("customers")
      .select("*")
      .eq("phone", phone)
      .single();

    if (existingCustomer?.is_blocked) {
      return apiError("BLOCKED", "Unable to place order with this phone number.", 403);
    }

    const { pricedItems, subtotal, hasStockIssue } = await priceCartItems(data.items);
    if (pricedItems.length === 0 || hasStockIssue) {
      return apiError(
        "STOCK_ERROR",
        "Some items in your cart are out of stock or unavailable.",
        409
      );
    }

    let discountAmount = 0;
    let appliedCoupon: string | null = null;
    if (data.couponCode) {
      const couponRes = await calculateCouponDiscount({
        code: data.couponCode,
        subtotal,
        phone,
      });
      if (couponRes.valid) {
        discountAmount = couponRes.discount;
        appliedCoupon = data.couponCode.trim().toUpperCase();
      }
    }

    const shippingAmount = subtotal >= 999 ? 0 : 79;
    const totalAmount = Math.max(0, Number((subtotal - discountAmount + shippingAmount).toFixed(2)));
    const orderNumber = generateOrderNumber();
    const trackingToken = generateSecureToken(16);
    const isOnline = data.paymentMethod === "CASHFREE";
    const expiresAt = isOnline ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;

    // Upsert customer
    let customerId = existingCustomer?.id;
    if (existingCustomer) {
      await supabaseAdmin
        .from("customers")
        .update({
          name: data.customerName,
          email: data.customerEmail || existingCustomer.email,
          orders_count: (existingCustomer.orders_count || 0) + 1,
          total_spent: Number(existingCustomer.total_spent || 0) + totalAmount,
        })
        .eq("id", existingCustomer.id);
    } else {
      const { data: newCust } = await supabaseAdmin
        .from("customers")
        .insert({
          phone,
          name: data.customerName,
          email: data.customerEmail || null,
          first_order_at: new Date().toISOString(),
          orders_count: 1,
          total_spent: totalAmount,
        })
        .select()
        .single();
      customerId = newCust?.id;
    }

    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .insert({
        order_number: orderNumber,
        tracking_token: trackingToken,
        customer_id: customerId ?? null,
        customer_name: data.customerName,
        customer_phone: phone,
        customer_email: data.customerEmail || null,
        shipping_street: data.shippingStreet,
        shipping_landmark: data.shippingLandmark || null,
        shipping_city: data.shippingCity,
        shipping_state: data.shippingState,
        shipping_pincode: data.shippingPincode,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        subtotal,
        discount_amount: discountAmount,
        shipping_amount: shippingAmount,
        tax_amount: 0,
        total_amount: totalAmount,
        coupon_code: appliedCoupon,
        payment_method: data.paymentMethod,
        payment_status: isOnline ? "PENDING" : "COD_PENDING",
        order_status: isOnline ? "PENDING_PAYMENT" : "PLACED",
        idempotency_key: data.idempotencyKey || null,
        expires_at: expiresAt,
      })
      .select()
      .single();

    if (orderErr || !order) {
      throw new Error(orderErr?.message || "Failed to create order");
    }

    await supabaseAdmin.from("order_items").insert(
      pricedItems.map((i) => ({
        order_id: order.id,
        product_id: i.productId,
        variant_id: i.variantId,
        name: i.name,
        sku: i.sku,
        image_url: i.imageUrl,
        variant_name: i.variantName,
        quantity: i.quantity,
        unit_price: i.unitPrice,
        total_price: i.totalPrice,
      }))
    );

    await supabaseAdmin.from("order_status_history").insert({
      order_id: order.id,
      status: isOnline ? "PENDING_PAYMENT" : "PLACED",
      note: isOnline ? "Awaiting online payment" : "Order placed (Cash on Delivery)",
      changed_by: "CUSTOMER",
    });

    let cashfreeSessionId: string | null = null;
    if (isOnline && process.env.CASHFREE_CLIENT_ID) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const cf = await createCashfreeOrder({
        orderId: order.order_number,
        orderAmount: totalAmount,
        customerName: data.customerName,
        customerPhone: phone,
        customerEmail: data.customerEmail,
        returnUrl: `${appUrl}/order-success?order_id={order_id}&token=${order.tracking_token}`,
        notifyUrl: `${appUrl}/api/payments/webhook`,
      });
      cashfreeSessionId = cf.payment_session_id;
      await supabaseAdmin
        .from("orders")
        .update({
          cashfree_order_id: cf.cf_order_id,
          cashfree_session_id: cf.payment_session_id,
        })
        .eq("id", order.id);
    }

    await createAdminNotification({
      type: "new_order",
      title: `New Order ${order.order_number}`,
      message: `${data.customerName} placed an order for ₹${totalAmount} (${data.paymentMethod})`,
      entityType: "order",
      entityId: order.id,
    });

    return apiSuccess(
      {
        orderNumber: order.order_number,
        trackingToken: order.tracking_token,
        paymentMethod: order.payment_method,
        cashfreeSessionId,
        totalAmount,
      },
      undefined,
      201
    );
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return apiError(
      "ORDER_FAILED",
      err instanceof Error ? err.message : "Failed to create order",
      500
    );
  }
}
