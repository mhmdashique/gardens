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
  ShoppingCart,
} from "lucide-react";

export interface AdminNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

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
  Other: Bell,
};

function categoryFor(type: string): Exclude<Tab, "All" | "Unread"> | "Other" {
  return CATEGORY[type] || "Other";
}

function timeAgo(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function useAdminNotifications(enabled = true) {
  return useQuery<AdminNotification[]>({
    queryKey: ["admin-notifications"],
    queryFn: async () => {
      const res = await fetch("/api/admin/notifications");
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Failed to load notifications");
      return json.data as AdminNotification[];
    },
    refetchInterval: 30_000,
    enabled,
  });
}

export function NotificationsMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("All");
  const { data = [], isLoading, isError } = useAdminNotifications();

  const markRead = useMutation({
    mutationFn: async (payload: { id?: string; markAll?: boolean }) => {
      const res = await fetch("/api/admin/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not update notification");
      return json.data;
    },
    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: ["admin-notifications"] });
      const previous = qc.getQueryData<AdminNotification[]>(["admin-notifications"]);
      qc.setQueryData<AdminNotification[]>(["admin-notifications"], (old = []) =>
        old.map((n) =>
          payload.markAll || n.id === payload.id ? { ...n, isRead: true } : n
        )
      );
      return { previous };
    },
    onError: (_error, _payload, context) => {
      if (context?.previous) qc.setQueryData(["admin-notifications"], context.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["admin-notifications"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
    },
  });

  const unread = data.filter((n) => !n.isRead).length;

  const visible = useMemo(() => {
    return data.filter((n) => {
      if (tab === "All") return true;
      if (tab === "Unread") return !n.isRead;
      return categoryFor(n.type) === tab;
    });
  }, [data, tab]);

  const openNotification = (notification: AdminNotification) => {
    if (!notification.isRead) markRead.mutate({ id: notification.id });
    onOpenChange(false);
    router.push(notification.link || "/admin");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-surface-sage)] hover:text-[var(--gn-text)]"
      >
        <Bell className="h-[17px] w-[17px]" />
        {unread > 0 && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-[var(--gn-surface)]" />
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="gn-pop-in absolute right-0 top-11 z-50 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-[14px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-[0_30px_80px_-30px_rgba(12,46,31,0.5)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--gn-border)] px-4 py-3">
              <p className="text-[14px] font-semibold text-[var(--gn-text)]">
                Notifications
                {unread > 0 && (
                  <span className="ml-2 rounded-full bg-[var(--gn-positive-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--gn-positive-text)]">
                    {unread} new
                  </span>
                )}
              </p>
              <button
                type="button"
                onClick={() => markRead.mutate({ markAll: true })}
                disabled={unread === 0 || markRead.isPending}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--gn-accent)] transition hover:underline disabled:cursor-not-allowed disabled:text-[var(--gn-text-muted)] disabled:no-underline"
              >
                {markRead.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" />
                )}
                Mark all read
              </button>
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-[var(--gn-border)] px-3 py-2">
              {TABS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    tab === item
                      ? "bg-[var(--gn-accent)] text-white"
                      : "text-[var(--gn-text-muted)] hover:bg-[var(--gn-surface-sage)]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="max-h-[min(420px,60vh)] overflow-y-auto">
              {isLoading ? (
                <div className="space-y-2 p-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 animate-pulse rounded-[10px] bg-[var(--gn-surface-sage)]" />
                  ))}
                </div>
              ) : isError ? (
                <p className="px-4 py-8 text-center text-[12px] text-[var(--gn-text-muted)]">
                  Notifications are unavailable right now.
                </p>
              ) : visible.length === 0 ? (
                <p className="px-4 py-8 text-center text-[12px] text-[var(--gn-text-muted)]">
                  {tab === "Unread" ? "You're all caught up." : "Nothing here yet."}
                </p>
              ) : (
                <ul>
                  {visible.map((notification) => {
                    const category = categoryFor(notification.type);
                    const Icon =
                      CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] ||
                      CATEGORY_ICONS.Other;
                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          onClick={() => openNotification(notification)}
                          className={`flex w-full items-start gap-3 border-b border-[var(--gn-border)] px-4 py-3 text-left transition last:border-0 hover:bg-[var(--gn-surface-sage)]/60 ${
                            notification.isRead ? "" : "bg-[var(--gn-mint)]/40"
                          }`}
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-accent)]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className="truncate text-[12px] font-semibold text-[var(--gn-text)]">
                                {notification.title}
                              </span>
                              <span className="shrink-0 text-[10px] text-[var(--gn-text-muted)]">
                                {timeAgo(notification.createdAt)}
                              </span>
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-[11px] leading-4 text-[var(--gn-text-muted)]">
                              {notification.message}
                            </span>
                          </span>
                          {!notification.isRead && (
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--gn-accent)]" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                router.push("/admin/notifications");
              }}
              className="flex w-full items-center justify-center gap-1.5 border-t border-[var(--gn-border)] px-4 py-2.5 text-[11px] font-semibold text-[var(--gn-accent)] transition hover:bg-[var(--gn-surface-sage)]"
            >
              View all notifications
            </button>
          </div>
        </>
      )}
    </div>
  );
}
