import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, { dot: string; bg: string; text: string; label: string }> = {
  // Order statuses
  PENDING_PAYMENT: { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-700", label: "Pending payment" },
  PLACED: { dot: "bg-blue-500", bg: "bg-blue-50", text: "text-blue-700", label: "Placed" },
  CONFIRMED: { dot: "bg-teal-500", bg: "bg-teal-50", text: "text-teal-700", label: "Confirmed" },
  PROCESSING: { dot: "bg-amber-500", bg: "bg-amber-50", text: "text-amber-700", label: "Processing" },
  PACKED: { dot: "bg-yellow-500", bg: "bg-yellow-50", text: "text-yellow-800", label: "Packed" },
  SHIPPED: { dot: "bg-purple-500", bg: "bg-purple-50", text: "text-purple-700", label: "Shipped" },
  OUT_FOR_DELIVERY: { dot: "bg-orange-500", bg: "bg-orange-50", text: "text-orange-700", label: "Out for delivery" },
  DELIVERED: { dot: "bg-emerald-500", bg: "bg-[#e7f7ef]", text: "text-[#12915f]", label: "Delivered" },
  CANCELLED: { dot: "bg-red-500", bg: "bg-[#fdecec]", text: "text-[#d64545]", label: "Cancelled" },

  // Payment statuses
  PENDING: { dot: "bg-amber-500", bg: "bg-amber-50", text: "text-amber-700", label: "Pending" },
  PAID: { dot: "bg-emerald-500", bg: "bg-[#e7f7ef]", text: "text-[#12915f]", label: "Paid" },
  FAILED: { dot: "bg-red-500", bg: "bg-[#fdecec]", text: "text-[#d64545]", label: "Failed" },
  REFUNDED: { dot: "bg-slate-500", bg: "bg-slate-100", text: "text-slate-700", label: "Refunded" },
  PARTIALLY_REFUNDED: { dot: "bg-violet-500", bg: "bg-violet-50", text: "text-violet-700", label: "Partially refunded" },
  COD_PENDING: { dot: "bg-blue-500", bg: "bg-blue-50 border border-blue-200", text: "text-blue-700", label: "COD" },
  COD_COLLECTED: { dot: "bg-emerald-500", bg: "bg-[#e7f7ef]", text: "text-[#12915f]", label: "COD collected" },

  // Support ticket statuses
  OPEN: { dot: "bg-blue-500", bg: "bg-blue-50", text: "text-blue-700", label: "Open" },
  IN_PROGRESS: { dot: "bg-amber-500", bg: "bg-amber-50", text: "text-amber-700", label: "In progress" },
  WAITING_ON_CUSTOMER: { dot: "bg-violet-500", bg: "bg-violet-50", text: "text-violet-700", label: "Waiting on customer" },
  RESOLVED: { dot: "bg-emerald-500", bg: "bg-[#e7f7ef]", text: "text-[#12915f]", label: "Resolved" },
  CLOSED: { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600", label: "Closed" },
  REOPENED: { dot: "bg-orange-500", bg: "bg-orange-50", text: "text-orange-700", label: "Reopened" },

  // Ticket priority
  LOW: { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600", label: "Low" },
  MEDIUM: { dot: "bg-blue-500", bg: "bg-blue-50", text: "text-blue-700", label: "Medium" },
  HIGH: { dot: "bg-orange-500", bg: "bg-orange-50", text: "text-orange-700", label: "High" },
  URGENT: { dot: "bg-red-500", bg: "bg-[#fdecec]", text: "text-[#d64545]", label: "Urgent" },

  // Product & stock
  PUBLISHED: { dot: "bg-emerald-500", bg: "bg-[#e7f7ef]", text: "text-[#12915f]", label: "Active" },
  DRAFT: { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600", label: "Draft" },
  INACTIVE: { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600", label: "Inactive" },
  ARCHIVED: { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600", label: "Archived" },
  IN_STOCK: { dot: "bg-emerald-500", bg: "bg-[#e7f7ef]", text: "text-[#12915f]", label: "In stock" },
  LOW_STOCK: { dot: "bg-amber-500", bg: "bg-amber-50", text: "text-amber-700", label: "Low stock" },
  OUT_OF_STOCK: { dot: "bg-red-500", bg: "bg-[#fdecec]", text: "text-[#d64545]", label: "Out of stock" },

  // Contact messages
  UNREAD: { dot: "bg-blue-500", bg: "bg-blue-50", text: "text-blue-700", label: "Unread" },
  READ: { dot: "bg-gray-400", bg: "bg-gray-100", text: "text-gray-600", label: "Read" },
  REPLIED: { dot: "bg-emerald-500", bg: "bg-[#e7f7ef]", text: "text-[#12915f]", label: "Replied" },
};

export function StatusBadge({
  status,
  className,
  onClick,
  active,
}: {
  status: string;
  className?: string;
  onClick?: () => void;
  active?: boolean;
}) {
  const style = STATUS_STYLES[status] ?? {
    dot: "bg-gray-400",
    bg: "bg-[var(--gn-surface-sage)]",
    text: "text-[var(--gn-text-muted)]",
    label: status.replace(/_/g, " ").toLowerCase(),
  };

  const classes = cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium",
    style.bg,
    style.text,
    onClick &&
      "cursor-pointer transition hover:brightness-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/40",
    active && "ring-1 ring-current",
    className
  );

  const content = (
    <>
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden="true" />
      {style.label}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes} aria-pressed={active}>
        {content}
      </button>
    );
  }

  return <span className={classes}>{content}</span>;
}
