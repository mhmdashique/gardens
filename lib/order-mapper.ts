type Row = Record<string, unknown>;

/**
 * Normalises a Supabase order row (with embedded items, history and payments)
 * into the shape consumed by the admin order pages.
 */
export function mapOrder(o: Row) {
  const history = ((o.history || []) as Row[])
    .map((entry) => ({
      id: String(entry.id),
      status: String(entry.status),
      note: (entry.note as string | null) ?? null,
      changedBy: String(entry.changed_by ?? "SYSTEM"),
      createdAt: String(entry.created_at),
    }))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return {
    id: String(o.id),
    orderNumber: String(o.order_number),
    customerName: String(o.customer_name),
    customerPhone: String(o.customer_phone),
    customerEmail: (o.customer_email as string | null) ?? null,
    totalAmount: o.total_amount as number | string,
    subtotal: o.subtotal as number | string,
    discountAmount: o.discount_amount as number | string,
    shippingAmount: o.shipping_amount as number | string,
    taxAmount: (o.tax_amount as number | string) ?? 0,
    couponCode: (o.coupon_code as string | null) ?? null,
    paymentStatus: String(o.payment_status),
    orderStatus: String(o.order_status),
    paymentMethod: String(o.payment_method),
    createdAt: String(o.created_at),
    updatedAt: String(o.updated_at ?? o.created_at),
    cashfreeOrderId: (o.cashfree_order_id as string | null) ?? null,
    cashfreeSessionId: (o.cashfree_session_id as string | null) ?? null,
    courierName: (o.courier_name as string | null) ?? null,
    trackingNumber: (o.tracking_number as string | null) ?? null,
    trackingUrl: (o.tracking_url as string | null) ?? null,
    shipping: {
      street: String(o.shipping_street ?? ""),
      landmark: (o.shipping_landmark as string | null) ?? null,
      city: String(o.shipping_city ?? ""),
      state: String(o.shipping_state ?? ""),
      pincode: String(o.shipping_pincode ?? ""),
    },
    history,
    payments: ((o.payments || []) as Row[]).map((payment) => ({
      id: String(payment.id),
      gateway: String(payment.gateway),
      method: (payment.method as string | null) ?? null,
      amount: payment.amount as number | string,
      status: String(payment.status),
      gatewayOrderId: (payment.gateway_order_id as string | null) ?? null,
      gatewayPaymentId: (payment.gateway_payment_id as string | null) ?? null,
      createdAt: String(payment.created_at),
    })),
    items: ((o.items || []) as Row[]).map((item) => ({
      id: String(item.id),
      productId: (item.product_id as string | null) ?? null,
      variantId: (item.variant_id as string | null) ?? null,
      name: String(item.name),
      variantName: (item.variant_name as string | null) ?? null,
      sku: String(item.sku ?? ""),
      imageUrl: (item.image_url as string | null) ?? null,
      quantity: Number(item.quantity),
      unitPrice: item.unit_price as number | string,
      totalPrice: item.total_price as number | string,
    })),
    notes: ((o.notes || []) as Row[]).map((note) => ({
      id: String(note.id),
      note: String(note.note),
      isInternal: Boolean(note.is_internal),
      createdAt: String(note.created_at),
    })),
    refunds: ((o.refunds || []) as Row[]).map((refund) => ({
      id: String(refund.id),
      amount: refund.amount as number | string,
      status: String(refund.status),
      reason: (refund.reason as string | null) ?? null,
      gatewayRefundId: (refund.gateway_refund_id as string | null) ?? null,
      createdAt: String(refund.created_at),
    })),
  };
}

export type AdminOrder = ReturnType<typeof mapOrder>;
