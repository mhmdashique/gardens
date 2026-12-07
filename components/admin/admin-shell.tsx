"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Boxes,
  Users,
  TicketPercent,
  Star,
  Truck,
  CreditCard,
  BarChart3,
  FileText,
  LifeBuoy,
  Mail,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
  Sprout,
  Moon,
  Sun,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart, badgeKey: "pendingOrders" as const },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes, badgeKey: "lowStockCount" as const },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Offers & Coupons", icon: TicketPercent },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/content", label: "Content CMS", icon: FileText },
  { href: "/admin/support", label: "Support Tickets", icon: LifeBuoy, badgeKey: "openTickets" as const },
  { href: "/admin/messages", label: "Contact Messages", icon: Mail, badgeKey: "unreadMessages" as const },
  { href: "/admin/notifications", label: "Notifications", icon: Bell, badgeKey: "unreadNotifications" as const },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(false);

  const { data: dash } = useQuery({
    queryKey: ["admin-dashboard-badges"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard");
      const json = await res.json();
      return json.success ? json.data : null;
    },
    refetchInterval: 15000,
    enabled: pathname !== "/admin/login",
  });

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const toggleDark = () => {
    setDark(!dark);
    document.documentElement.classList.toggle("dark");
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  const badges = dash?.badges || {};

  return (
    <div className="flex min-h-screen bg-[var(--gn-bg)] text-[var(--gn-text)]">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-[#0c2e1f] text-white transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/admin" className="flex items-center gap-2 font-bold">
            <Sprout className="h-5 w-5 text-[#1d9e75]" />
            <span>GreenNest Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="h-[calc(100vh-8rem)] overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
            const count = item.badgeKey ? badges[item.badgeKey] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-[#1d9e75] text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {count > 0 && (
                  <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold tabular-nums">
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-[var(--gn-border)] bg-[var(--gn-surface)] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="text-xs font-medium text-[var(--gn-text-muted)]">
            Live Store Operations • All changes sync immediately
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleDark}
              className="rounded-xl border border-[var(--gn-border)] p-2 hover:bg-[var(--gn-surface-sage)]"
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/admin/notifications"
              className="relative rounded-xl border border-[var(--gn-border)] p-2 hover:bg-[var(--gn-surface-sage)]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {(badges.unreadNotifications || 0) > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {badges.unreadNotifications}
                </span>
              )}
            </Link>
            <Link
              href="/"
              target="_blank"
              className="rounded-xl bg-[var(--gn-surface-sage)] px-3 py-1.5 text-xs font-semibold text-[var(--gn-primary)]"
            >
              View Storefront →
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
