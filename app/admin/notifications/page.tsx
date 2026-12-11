"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Boxes,
  CheckCheck,
  CreditCard,
  LifeBuoy,
  Loader2,
  Mail,
  Settings2,
  ShoppingCart,
} from "lucide-react";
import {
  AdminButton,
  AdminEmptyState,
  AdminErrorState,
  AdminPageHeader,
  AdminPanel,
  AdminSkeleton,
} from "@/components/admin/ui";
import {
  type AdminNotification,
  useAdminNotifications,
} from "@/components/admin/notifications-menu";

const TABS = ["All", "Unread", "Orders", "Payments", "Support", "Stock", "Messages"] as const;
type Tab = (typeof TABS)[number];

const CATEGORY: Record<string, Exclude<Tab, "All" | "Unread">> = {
  new_order: "Orders",
  order_cancelled: "Orders",
  order_expired: "Orders",
  payment_success: "Payments",
  payment_failed: "Payments",
  refund_processed: "Payments",
  refund_failed: "Payments",
  payment_mismatch: "Payments",
  coupon_expiring: "Payments",
  new_ticket: "Support",
  ticket_reply: "Support",
  ticket_overdue: "Support",
  new_review: "Support",
  low_stock: "Stock",
  out_of_stock: "Stock",
  new_message: "Messages",
};

const CATEGORY_ICONS = {
  Orders: ShoppingCart,
  Payments: CreditCard,
  Support: LifeBuoy,
  Stock: Boxes,
  Messages: Mail,
};

const PREFERENCE_TYPES = [
  { key: "new_order", label: "New orders" },
  { key: "payment_success", label: "Payments" },
  { key: "low_stock", label: "Low stock" },
  { key: "new_ticket", label: "Support tickets" },
  { key: "new_message", label: "Contact messages" },
  { key: "new_review", label: "Reviews" },
  { key: "security_alert", label: "Security alerts" },
];

function categoryFor(type: string): Exclude<Tab, "All" | "Unread"> | null {
  return CATEGORY[type] || null;
}

function timeAgo(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

interface Preference {
  notification_type: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
}

export default function AdminNotificationsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("All");
  const [showPreferences, setShowPreferences] = useState(false);
  const { data = [], isLoading, isError, refetch } = useAdminNotifications();

  const markRead = useMutation({
    mutationFn: async (payload: { id?: string; markAll?: boolean }) => {
      const res = await fetch("/api/admin/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not update notifications");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-notifications"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
    },
  });

  const preferences = useQuery<Preference[]>({
    queryKey: ["admin-notification-preferences"],
    enabled: showPreferences,
    queryFn: async () => {
      const res = await fetch("/api/admin/notification-preferences");
      const json = await res.json();
      return json.success ? json.data : [];
    },
  });

  const savePreference = useMutation({
    mutationFn: async (payload: {
      notificationType: string;
      inAppEnabled: boolean;
      emailEnabled: boolean;
    }) => {
      const res = await fetch("/api/admin/notification-preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not save preference");
      return json.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-notification-preferences"] }),
  });

  const unread = data.filter((item) => !item.isRead).length;

  const visible = useMemo(
    () =>
      data.filter((item) => {
        if (tab === "All") return true;
        if (tab === "Unread") return !item.isRead;
        return categoryFor(item.type) === tab;
      }),
    [data, tab]
  );

  const preferenceFor = (type: string) =>
    preferences.data?.find((preference) => preference.notification_type === type);

  const openNotification = (notification: AdminNotification) => {
    if (!notification.isRead) markRead.mutate({ id: notification.id });
    router.push(notification.link || "/admin");
  };

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Notifications"
        description="Every store alert in one history, linked to the exact page it came from."
        actions={
          <>
            <AdminButton variant="secondary" onClick={() => setShowPreferences((value) => !value)}>
              <Settings2 className="h-3.5 w-3.5" /> Preferences
            </AdminButton>
            <AdminButton
              onClick={() => markRead.mutate({ markAll: true })}
              disabled={unread === 0 || markRead.isPending}
            >
              {markRead.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5" />
              )}
              Mark all read
            </AdminButton>
          </>
        }
      />

      {showPreferences && (
        <AdminPanel
          title="Notification preferences"
          description="Choose how each alert reaches you. In-app alerts always appear in the bell above."
        >
          {preferences.isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <AdminSkeleton key={i} className="h-10" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-[var(--gn-border)]">
              {PREFERENCE_TYPES.map((type) => {
                const preference = preferenceFor(type.key);
                const inApp = preference?.in_app_enabled ?? true;
                const email = preference?.email_enabled ?? false;
                return (
                  <li
                    key={type.key}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <span className="text-[12px] font-medium text-[var(--gn-text)]">
                      {type.label}
                    </span>
                    <span className="flex items-center gap-4">
                      {[
                        { label: "In-app", value: inApp, field: "inAppEnabled" as const },
                        { label: "Email", value: email, field: "emailEnabled" as const },
                      ].map((toggle) => (
                        <label
                          key={toggle.field}
                          className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--gn-text-muted)]"
                        >
                          <input
                            type="checkbox"
                            checked={toggle.value}
                            onChange={(event) =>
                              savePreference.mutate({
                                notificationType: type.key,
                                inAppEnabled:
                                  toggle.field === "inAppEnabled" ? event.target.checked : inApp,
                                emailEnabled:
                                  toggle.field === "emailEnabled" ? event.target.checked : email,
                              })
                            }
                            className="h-3.5 w-3.5 rounded accent-[var(--gn-accent)]"
                          />
                          {toggle.label}
                        </label>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminPanel>
      )}

      <AdminPanel padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--gn-border)] p-4">
          <div className="flex gap-1 overflow-x-auto">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                  tab === item
                    ? "bg-[var(--gn-accent)] text-white"
                    : "text-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)]"
                }`}
              >
                {item}
                {item === "Unread" && unread > 0 ? ` · ${unread}` : ""}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[var(--gn-text-muted)]">
            {visible.length} notification{visible.length === 1 ? "" : "s"}
          </span>
        </div>

        {isError ? (
          <div className="p-5">
            <AdminErrorState
              title="Couldn't load notifications"
              description="The notification feed is temporarily unavailable."
              onRetry={() => refetch()}
            />
          </div>
        ) : isLoading ? (
          <div className="space-y-2 p-4">
            {[1, 2, 3, 4].map((i) => (
              <AdminSkeleton key={i} className="h-14" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-5">
            <AdminEmptyState
              icon={Bell}
              title={tab === "Unread" ? "You're all caught up" : "No notifications here"}
              description="New alerts from orders, payments, support and stock will land here."
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--gn-border)]">
            {visible.map((notification) => {
              const category = categoryFor(notification.type);
              const Icon =
                (category && CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS]) || Bell;
              return (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => openNotification(notification)}
                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-[var(--gn-surface-sage)]/50 ${
                      notification.isRead ? "" : "bg-[var(--gn-mint)]/30"
                    }`}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-accent)]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-semibold text-[var(--gn-text)]">
                          {notification.title}
                        </span>
                        {!notification.isRead && (
                          <span className="rounded-full bg-[var(--gn-positive-bg)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--gn-positive-text)]">
                            New
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-5 text-[var(--gn-text-muted)]">
                        {notification.message}
                      </span>
                    </span>
                    <span className="shrink-0 text-[10px] text-[var(--gn-text-muted)]">
                      {timeAgo(notification.createdAt)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </AdminPanel>
    </div>
  );
}
