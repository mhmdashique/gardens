import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, { dot: string; bg: string; text: string; label: string }> = {
  // Order statuses
  PENDING_PAYMENT: { dot: "bg-gray-500", bg: "bg-gray-100", text: "text-gray-700", label: "Pending payment" },
  PLACED: { dot: "bg-blue-600", bg: "bg-blue-50", text: "text-blue-700", label: "Placed" },
  CONFIRMED: { dot: "bg-teal-600", bg: "bg-teal-50", text: "text-teal-700", label: "Confirmed" },
  PROCESSING: { dot: "bg-amber-600", bg: "bg-amber-50", text: "text-amber-700", label: "Processing" },
  PACKED: { dot: "bg-yellow-600", bg: "bg-yellow-50", text: "text-yellow-800", label: "Packed" },
  SHIPPED: { dot: "bg-purple-600", bg: "bg-purple-50", text: "text-purple-700", label: "Shipped" },
  OUT_FOR_DELIVERY: { dot: "bg-orange-600", bg: "bg-orange-50", text: "text-orange-700", label: "Out for delivery" },
  DELIVERED: { dot: "bg-emerald-600", bg: "bg-emerald-50", text: "text-emerald-700", label: "Delivered" },
  CANCELLED: { dot: "bg-red-600", bg: "bg-red-50", text: "text-red-700", label: "Cancelled" },

  // Payment statuses
  PENDING: { dot: "bg-amber-600", bg: "bg-amber-50", text: "text-amber-700", label: "Pending" },
  PAID: { dot: "bg-emerald-600", bg: "bg-emerald-50", text: "text-emerald-700", label: "Paid" },
  FAILED: { dot: "bg-red-600", bg: "bg-red-50", text: "text-red-700", label: "Failed" },
  REFUNDED: { dot: "bg-slate-600", bg: "bg-slate-100", text: "text-slate-700", label: "Refunded" },
  PARTIALLY_REFUNDED: { dot: "bg-violet-600", bg: "bg-violet-50", text: "text-violet-700", label: "Partially refunded" },
  COD_PENDING: { dot: "bg-blue-600", bg: "bg-blue-50 border border-blue-200", text: "text-blue-700", label: "COD" },

  // Support ticket statuses
  OPEN: { dot: "bg-blue-600", bg: "bg-blue-50", text: "text-blue-700", label: "Open" },
  IN_PROGRESS: { dot: "bg-amber-600", bg: "bg-amber-50", text: "text-amber-700", label: "In progress" },
  WAITING_ON_CUSTOMER: { dot: "bg-violet-600", bg: "bg-violet-50", text: "text-violet-700", label: "Waiting on customer" },
  RESOLVED: { dot: "bg-emerald-600", bg: "bg-emerald-50", text: "text-emerald-700", label: "Resolved" },
  CLOSED: { dot: "bg-gray-500", bg: "bg-gray-100", text: "text-gray-700", label: "Closed" },
  REOPENED: { dot: "bg-orange-600", bg: "bg-orange-50", text: "text-orange-700", label: "Reopened" },

  // Ticket priority
  LOW: { dot: "bg-gray-500", bg: "bg-gray-100", text: "text-gray-700", label: "Low" },
  MEDIUM: { dot: "bg-blue-600", bg: "bg-blue-50", text: "text-blue-700", label: "Medium" },
  HIGH: { dot: "bg-orange-600", bg: "bg-orange-50", text: "text-orange-700", label: "High" },
  URGENT: { dot: "bg-red-600", bg: "bg-red-50", text: "text-red-700", label: "Urgent" },

  // Product & Stock
  PUBLISHED: { dot: "bg-emerald-600", bg: "bg-emerald-50", text: "text-emerald-700", label: "Active" },
  DRAFT: { dot: "bg-gray-500", bg: "bg-gray-100", text: "text-gray-700", label: "Draft" },
  INACTIVE: { dot: "bg-gray-500", bg: "bg-gray-100", text: "text-gray-700", label: "Inactive" },
  IN_STOCK: { dot: "bg-emerald-600", bg: "bg-emerald-50", text: "text-emerald-700", label: "In stock" },
  LOW_STOCK: { dot: "bg-amber-600", bg: "bg-amber-50", text: "text-amber-700", label: "Low stock" },
  OUT_OF_STOCK: { dot: "bg-red-600", bg: "bg-red-50", text: "text-red-700", label: "Out of stock" },
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const style = STATUS_STYLES[status] ?? {
    dot: "bg-gray-500",
    bg: "bg-gray-100",
    text: "text-gray-700",
    label: status.replace(/_/g, " "),
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        style.bg,
        style.text,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden="true" />
      {style.label}
    </span>
  );
}
