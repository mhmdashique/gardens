"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  CreditCard,
  FileText,
  FolderTree,
  Home,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  Mail,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Star,
  TicketPercent,
  Users,
} from "lucide-react";

type PaletteItem = {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  href: string;
};

const QUICK_LINKS: PaletteItem[] = [
  { id: "nav-dashboard", group: "Pages", title: "Dashboard", href: "/admin", subtitle: "Overview" },
  { id: "nav-orders", group: "Pages", title: "Orders", href: "/admin/orders", subtitle: "Commerce" },
  { id: "nav-products", group: "Pages", title: "Products", href: "/admin/products", subtitle: "Commerce" },
  { id: "nav-inventory", group: "Pages", title: "Inventory", href: "/admin/inventory", subtitle: "Commerce" },
  { id: "nav-customers", group: "Pages", title: "Customers", href: "/admin/customers", subtitle: "Commerce" },
  { id: "nav-support", group: "Pages", title: "Support tickets", href: "/admin/support", subtitle: "Operations" },
  { id: "nav-messages", group: "Pages", title: "Contact messages", href: "/admin/messages", subtitle: "Operations" },
  { id: "nav-reviews", group: "Pages", title: "Reviews", href: "/admin/reviews", subtitle: "Growth" },
  { id: "nav-payments", group: "Pages", title: "Payments", href: "/admin/payments", subtitle: "Growth" },
  { id: "nav-reports", group: "Pages", title: "Reports", href: "/admin/reports", subtitle: "Growth" },
  { id: "nav-settings", group: "Pages", title: "Settings", href: "/admin/settings", subtitle: "System" },
];

export const COMMAND_PALETTE_ICONS = {
  Orders: ShoppingCart,
  Products: Package,
  Customers: Users,
  Tickets: LifeBuoy,
  Pages: LayoutDashboard,
} as const;

async function fetchJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Request failed");
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || "Request failed");
  return json.data;
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setDebounced("");
      setActiveIndex(0);
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 220);
    return () => window.clearTimeout(timer);
  }, [query]);

  const searchQuery = useQuery<PaletteItem[]>({
    queryKey: ["admin-palette", debounced],
    enabled: open && debounced.length >= 2,
    staleTime: 20_000,
    queryFn: async () => {
      const term = encodeURIComponent(debounced);
      const [orders, products, customers, tickets] = await Promise.allSettled([
        fetchJson(`/api/admin/orders?status=ALL&search=${term}`),
        fetchJson(`/api/admin/resources/products?search=${term}`),
        fetchJson(`/api/admin/resources/customers?search=${term}`),
        fetchJson(`/api/admin/support`),
      ]);

      const items: PaletteItem[] = [];

      if (orders.status === "fulfilled") {
        for (const order of (orders.value as Array<Record<string, unknown>>).slice(0, 4)) {
          items.push({
            id: `order-${order.id}`,
            group: "Orders",
            title: String(order.orderNumber),
            subtitle: `${order.customerName} · ${order.customerPhone}`,
            href: `/admin/orders/${order.id}`,
          });
        }
      }
      if (products.status === "fulfilled") {
        for (const product of (products.value as Array<Record<string, unknown>>).slice(0, 4)) {
          items.push({
            id: `product-${product.id}`,
            group: "Products",
            title: String(product.name),
            subtitle: product.sku ? `SKU ${product.sku}` : undefined,
            href: `/admin/products/${product.id}`,
          });
        }
      }
      if (customers.status === "fulfilled") {
        for (const customer of (customers.value as Array<Record<string, unknown>>).slice(0, 4)) {
          items.push({
            id: `customer-${customer.id}`,
            group: "Customers",
            title: String(customer.name),
            subtitle: [customer.phone, customer.email].filter(Boolean).join(" · "),
            href: `/admin/customers/${customer.id}`,
          });
        }
      }
      if (tickets.status === "fulfilled") {
        const lower = debounced.toLowerCase();
        for (const ticket of (tickets.value as Array<Record<string, unknown>>)
          .filter((t) =>
            `${t.ticket_number} ${t.subject} ${t.customer_name} ${t.customer_phone}`
              .toLowerCase()
              .includes(lower)
          )
          .slice(0, 4)) {
          items.push({
            id: `ticket-${ticket.id}`,
            group: "Tickets",
            title: String(ticket.subject),
            subtitle: `${ticket.ticket_number} · ${ticket.customer_name}`,
            href: `/admin/support/${ticket.id}`,
          });
        }
      }
      return items;
    },
  });

  const items = useMemo(
    () => (debounced.length < 2 ? QUICK_LINKS : searchQuery.data || []),
    [debounced, searchQuery.data]
  );

  useEffect(() => setActiveIndex(0), [debounced, open]);

  const grouped = useMemo(() => {
    const map = new Map<string, PaletteItem[]>();
    items.forEach((item) => {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    });
    return [...map.entries()];
  }, [items]);

  const go = (item: PaletteItem) => {
    onOpenChange(false);
    router.push(item.href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onOpenChange(false);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter" && items[activeIndex]) {
      event.preventDefault();
      go(items[activeIndex]);
    }
  };

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (!open) return null;

  let flatIndex = -1;

  return (
    <div
      className="fixed inset-0 z-[120]"
      onMouseDown={() => onOpenChange(false)}
    >
      <div
        role="dialog"
        aria-label="Command palette"
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={onKeyDown}
        className="gn-pop-in absolute right-3 top-[62px] w-[calc(100vw-1.5rem)] max-w-xl overflow-hidden rounded-[16px] border border-[var(--gn-border)] bg-[var(--gn-surface)] shadow-[0_40px_120px_-30px_rgba(12,46,31,0.55)] sm:right-6 lg:right-8"
      >
        <div className="flex items-center gap-3 border-b border-[var(--gn-border)] px-4">
          <Search className="h-4 w-4 shrink-0 text-[var(--gn-text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search orders, plants, customers, tickets…"
            aria-label="Search the admin"
            className="h-12 w-full bg-transparent text-[14px] text-[var(--gn-text)] outline-none placeholder:text-[var(--gn-text-muted)]/70"
          />
          {searchQuery.isFetching && (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--gn-text-muted)]" />
          )}
          <kbd className="hidden shrink-0 rounded-md border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--gn-text-muted)] sm:block">
            Esc
          </kbd>
        </div>

        <div ref={listRef} className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
          {debounced.length >= 2 && items.length === 0 ? (
            <p className="px-3 py-8 text-center text-[12px] text-[var(--gn-text-muted)]">
              {searchQuery.isLoading ? "Searching…" : `No results for “${debounced}”`}
            </p>
          ) : (
            grouped.map(([group, groupItems]) => (
              <div key={group} className="mb-1 last:mb-0">
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--gn-text-muted)]/80">
                  {group}
                </p>
                {groupItems.map((item) => {
                  flatIndex += 1;
                  const index = flatIndex;
                  const Icon =
                    COMMAND_PALETTE_ICONS[group as keyof typeof COMMAND_PALETTE_ICONS] || Search;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-index={index}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => go(item)}
                      className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition ${
                        activeIndex === index
                          ? "bg-[var(--gn-surface-sage)] text-[var(--gn-text)]"
                          : "text-[var(--gn-text)] hover:bg-[var(--gn-surface-sage)]/60"
                      }`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--gn-border)] bg-[var(--gn-surface)]">
                        <Icon className="h-3.5 w-3.5 text-[var(--gn-accent)]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{item.title}</span>
                        {item.subtitle && (
                          <span className="block truncate text-[11px] text-[var(--gn-text-muted)]">
                            {item.subtitle}
                          </span>
                        )}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--gn-text-muted)]" />
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--gn-border)] px-4 py-2 text-[10px] text-[var(--gn-text-muted)]">
          <span className="flex items-center gap-2">
            <kbd className="rounded border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] px-1 py-0.5">↑</kbd>
            <kbd className="rounded border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] px-1 py-0.5">↓</kbd>
            navigate
          </span>
          <span className="flex items-center gap-2">
            <kbd className="rounded border border-[var(--gn-border)] bg-[var(--gn-surface-sage)] px-1 py-0.5">↵</kbd>
            open
          </span>
        </div>
      </div>
    </div>
  );
}

export const QUICK_ACTION_ICONS = {
  product: Package,
  orders: ShoppingCart,
  coupon: TicketPercent,
  category: FolderTree,
  content: FileText,
  stock: Boxes,
  payment: CreditCard,
  review: Star,
  support: LifeBuoy,
  message: Mail,
  report: BarChart3,
  homepage: Home,
  settings: Settings,
} as const;
