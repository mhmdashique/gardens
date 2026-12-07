import { supabaseAdmin } from "@/lib/supabase";

export type NotificationType =
  | "new_order"
  | "payment_success"
  | "payment_failed"
  | "order_cancelled"
  | "order_expired"
  | "refund_processed"
  | "refund_failed"
  | "low_stock"
  | "out_of_stock"
  | "new_ticket"
  | "ticket_reply"
  | "ticket_overdue"
  | "new_message"
  | "new_review"
  | "coupon_expiring"
  | "payment_mismatch"
  | "security_alert";

export function getNotificationRoute(type: string, entityId: string): string {
  switch (type) {
    case "new_order":
    case "order_cancelled":
    case "order_expired":
      return `/admin/orders?open=${entityId}`;
    case "payment_success":
    case "payment_failed":
      return `/admin/orders?open=${entityId}&tab=payment`;
    case "refund_processed":
    case "refund_failed":
      return `/admin/orders?open=${entityId}&tab=refund`;
    case "low_stock":
    case "out_of_stock":
      return `/admin/inventory?open=${entityId}`;
    case "new_ticket":
    case "ticket_reply":
    case "ticket_overdue":
      return `/admin/support/${entityId}`;
    case "new_message":
      return `/admin/messages/${entityId}`;
    case "new_review":
      return `/admin/reviews?open=${entityId}`;
    case "coupon_expiring":
      return `/admin/coupons?open=${entityId}`;
    case "payment_mismatch":
      return `/admin/payments?open=${entityId}`;
    case "security_alert":
      return `/admin/settings/security`;
    default:
      return `/admin/notifications`;
  }
}

export async function createAdminNotification(params: {
  type: NotificationType;
  title: string;
  message: string;
  entityType: string;
  entityId: string;
  adminId?: string;
}) {
  const link = getNotificationRoute(params.type, params.entityId);
  const { data } = await supabaseAdmin
    .from("notifications")
    .insert({
      admin_id: params.adminId ?? null,
      type: params.type,
      title: params.title,
      message: params.message,
      entity_type: params.entityType,
      entity_id: params.entityId,
      link,
    })
    .select()
    .single();
  return data;
}
