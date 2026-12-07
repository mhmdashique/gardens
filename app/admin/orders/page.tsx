"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatINR } from "@/lib/utils";

const STATUSES = [
  "ALL",
  "PENDING_PAYMENT",
  "PLACED",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin-orders", statusFilter, search],
    queryFn: async () => {
      const res = await fetch(
        `/api/admin/orders?status=${statusFilter}&search=${encodeURIComponent(search)}`
      );
      const json = await res.json();
      return json.success ? json.data : [];
    },
    refetchInterval: 10000,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, orderStatus }: { id: string; orderStatus: string }) => {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus }),
      });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-[var(--gn-primary)]">Orders</h1>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Order ID, name, phone..."
          className="rounded-xl border border-[var(--gn-border)] bg-[var(--gn-surface)] px-4 py-2 text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              statusFilter === s
                ? "bg-[var(--gn-primary)] text-white"
                : "border border-[var(--gn-border)] bg-[var(--gn-surface)]"
            }`}
          >
            {s.replace(/_/g, " ")}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-4 overflow-x-auto">
        {isLoading ? (
          <p className="py-8 text-center text-sm text-[var(--gn-text-muted)]">Loading orders...</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--gn-border)] text-xs text-[var(--gn-text-muted)]">
              <tr>
                <th className="py-3 pr-4">Order ID</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Total</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--gn-border)]">
              {orders.map((o: {
                id: string;
                orderNumber: string;
                customerName: string;
                customerPhone: string;
                totalAmount: string;
                paymentStatus: string;
                orderStatus: string;
              }) => (
                <tr key={o.id}>
                  <td className="py-3 pr-4 font-semibold text-[var(--gn-primary)]">{o.orderNumber}</td>
                  <td className="py-3 pr-4">
                    <div>{o.customerName}</div>
                    <div className="text-xs text-[var(--gn-text-muted)]">{o.customerPhone}</div>
                  </td>
                  <td className="py-3 pr-4 font-semibold tabular-nums">{formatINR(o.totalAmount)}</td>
                  <td className="py-3 pr-4"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="py-3 pr-4"><StatusBadge status={o.orderStatus} /></td>
                  <td className="py-3">
                    <select
                      value={o.orderStatus}
                      onChange={(e) => updateStatus.mutate({ id: o.id, orderStatus: e.target.value })}
                      className="rounded-lg border border-[var(--gn-border)] bg-[var(--gn-bg)] px-2.5 py-1.5 text-xs"
                    >
                      {STATUSES.filter((s) => s !== "ALL").map((s) => (
                        <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
