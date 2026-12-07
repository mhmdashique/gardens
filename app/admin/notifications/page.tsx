"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";

export default function AdminNotificationsPage() {
  const router = useRouter();
  const qc = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: async () => {
      const res = await fetch("/api/admin/notifications");
      const json = await res.json();
      return json.success ? json.data : [];
    },
    refetchInterval: 10000,
  });

  const markRead = useMutation({
    mutationFn: async (payload: { id?: string; markAll?: boolean }) => {
      await fetch("/api/admin/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-notifications"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--gn-primary)]">Notification Center</h1>
        <button
          type="button"
          onClick={() => markRead.mutate({ markAll: true })}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--gn-surface-sage)] px-4 py-2 text-xs font-semibold text-[var(--gn-primary)]"
        >
          <CheckCheck className="h-4 w-4" /> Mark all as read
        </button>
      </div>

      <div className="space-y-2">
        {notifications.map((n: {
          id: string;
          title: string;
          message: string;
          link: string;
          isRead: boolean;
          createdAt: string;
        }) => (
          <button
            key={n.id}
            type="button"
            onClick={() => {
              markRead.mutate({ id: n.id });
              router.push(n.link);
            }}
            className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
              n.isRead
                ? "border-[var(--gn-border)] bg-[var(--gn-surface)] opacity-75"
                : "border-[var(--gn-accent)]/40 bg-[var(--gn-surface-sage)]"
            }`}
          >
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gn-accent)]" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[var(--gn-primary)]">{n.title}</p>
                <span className="text-xs text-[var(--gn-text-muted)]">
                  {new Date(n.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--gn-text-muted)]">{n.message}</p>
            </div>
          </button>
        ))}
        {notifications.length === 0 && (
          <p className="py-12 text-center text-sm text-[var(--gn-text-muted)]">
            No notifications yet.
          </p>
        )}
      </div>
    </div>
  );
}
