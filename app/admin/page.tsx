"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { IndianRupee, ShoppingCart, Users, AlertTriangle, LifeBuoy, TrendingUp } from "lucide-react";
import { formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/status-badge";

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard");
      const json = await res.json();
      if (!json.success) throw new Error("Failed to load");
      return json.data;
    },
    refetchInterval: 15000,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-[var(--gn-surface)]" />
        ))}
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const recentOrders = data?.recentOrders || [];

  const cards = [
    { label: "Total Revenue", value: formatINR(kpis.totalRevenue || 0), icon: IndianRupee },
    { label: "Total Orders", value: kpis.totalOrders || 0, icon: ShoppingCart },
    { label: "Pending Orders", value: kpis.pendingOrders || 0, icon: TrendingUp },
    { label: "Customers", value: kpis.newCustomers || 0, icon: Users },
    { label: "Low Stock Items", value: kpis.lowStockCount || 0, icon: AlertTriangle },
    { label: "Open Tickets", value: kpis.openTickets || 0, icon: LifeBuoy },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--gn-primary)]">Dashboard Overview</h1>
        <p className="text-sm text-[var(--gn-text-muted)]">
          Live metrics computed directly from PostgreSQL.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[var(--gn-text-muted)]">
                <span>{c.label}</span>
                <Icon className="h-4 w-4 text-[var(--gn-accent)]" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--gn-primary)]">
                {c.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-[var(--gn-primary)]">Recent Orders</h2>
          <Link href="/admin/orders" className="text-xs font-semibold text-[var(--gn-accent)] hover:underline">
            View all orders →
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--gn-border)] text-xs text-[var(--gn-text-muted)]">
              <tr>
                <th className="py-3 pr-4">Order ID</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--gn-border)]">
              {recentOrders.map((o: {
                id: string;
                orderNumber: string;
                customerName: string;
                totalAmount: string;
                paymentStatus: string;
                orderStatus: string;
              }) => (
                <tr key={o.id}>
                  <td className="py-3 pr-4 font-semibold text-[var(--gn-primary)]">
                    <Link href={`/admin/orders?open=${o.id}`} className="hover:underline">
                      {o.orderNumber}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">{o.customerName}</td>
                  <td className="py-3 pr-4 font-semibold tabular-nums">{formatINR(o.totalAmount)}</td>
                  <td className="py-3 pr-4"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="py-3"><StatusBadge status={o.orderStatus} /></td>
                </tr>
              ))}
              {recentOrders.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[var(--gn-text-muted)]">
                    No orders yet. Orders placed on the storefront appear here immediately.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
