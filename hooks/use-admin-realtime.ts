"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createBrowserSupabaseClient } from "@/lib/supabase";

const LIVE_TABLES = [
  "orders",
  "order_items",
  "payments",
  "inventory",
  "support_tickets",
  "ticket_messages",
  "contact_messages",
  "reviews",
  "notifications",
] as const;

const DEFAULT_CHANNEL = "greennest-admin-live";

/**
 * Subscribes the admin browser to Supabase Realtime (postgres_changes) and
 * invalidates the dashboard queries when anything changes. The dashboard keeps
 * its polling interval as a fallback, so a missing realtime configuration never
 * breaks the page.
 */
export function useAdminRealtime(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;
    let invalidateTimer: number | undefined;

    const invalidate = () => {
      window.clearTimeout(invalidateTimer);
      invalidateTimer = window.setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-badges"] });
        queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      }, 350);
    };

    (async () => {
      try {
        const res = await fetch("/api/admin/realtime-token");
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled || !json.success || !json.data?.token) return;

        const supabase = createBrowserSupabaseClient(json.data.token);
        const channel = supabase.channel(DEFAULT_CHANNEL);

        for (const table of LIVE_TABLES) {
          channel.on(
            "postgres_changes",
            { event: "*", schema: "public", table },
            invalidate
          );
        }
        channel.subscribe();

        cleanup = () => {
          void supabase.removeChannel(channel);
        };
      } catch {
        // Realtime is optional; polling keeps the dashboard fresh.
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(invalidateTimer);
      cleanup?.();
    };
  }, [enabled, queryClient]);
}
