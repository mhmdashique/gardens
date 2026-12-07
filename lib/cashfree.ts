import crypto from "crypto";

function getCashfreeBaseUrl(): string {
  return process.env.CASHFREE_ENV === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";
}

function getCashfreeHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-client-id": process.env.CASHFREE_CLIENT_ID || "",
    "x-client-secret": process.env.CASHFREE_CLIENT_SECRET || "",
    "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
  };
}

export interface CreateCashfreeOrderInput {
  orderId: string;
  orderAmount: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  returnUrl: string;
  notifyUrl: string;
}

export async function createCashfreeOrder(input: CreateCashfreeOrderInput) {
  const res = await fetch(`${getCashfreeBaseUrl()}/orders`, {
    method: "POST",
    headers: getCashfreeHeaders(),
    body: JSON.stringify({
      order_id: input.orderId,
      order_amount: Number(input.orderAmount.toFixed(2)),
      order_currency: "INR",
      customer_details: {
        customer_id: `cust_${input.customerPhone}`,
        customer_name: input.customerName,
        customer_phone: input.customerPhone,
        customer_email: input.customerEmail || "guest@greennest.in",
      },
      order_meta: {
        return_url: input.returnUrl,
        notify_url: input.notifyUrl,
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Cashfree order creation failed");
  }
  return data as {
    cf_order_id: string;
    order_id: string;
    payment_session_id: string;
    order_status: string;
  };
}

export async function getCashfreeOrderStatus(orderId: string) {
  const res = await fetch(`${getCashfreeBaseUrl()}/orders/${orderId}`, {
    method: "GET",
    headers: getCashfreeHeaders(),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Failed to fetch Cashfree order");
  }
  return data as {
    order_id: string;
    cf_order_id: string;
    order_status: "ACTIVE" | "PAID" | "EXPIRED" | "TERMINATED";
    order_amount: number;
  };
}

export async function createCashfreeRefund(params: {
  orderId: string;
  refundId: string;
  refundAmount: number;
  refundNote?: string;
}) {
  const res = await fetch(`${getCashfreeBaseUrl()}/orders/${params.orderId}/refunds`, {
    method: "POST",
    headers: getCashfreeHeaders(),
    body: JSON.stringify({
      refund_id: params.refundId,
      refund_amount: Number(params.refundAmount.toFixed(2)),
      refund_note: params.refundNote || "Admin initiated refund",
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Cashfree refund failed");
  }
  return data;
}

/**
 * Verifies Cashfree webhook signature:
 * Base64(HMAC_SHA256(timestamp + rawBody, CASHFREE_CLIENT_SECRET))
 */
export function verifyCashfreeWebhookSignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null
): boolean {
  if (!timestamp || !signature) return false;
  const secret = process.env.CASHFREE_CLIENT_SECRET || "";
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(timestamp + rawBody)
    .digest("base64");

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}
