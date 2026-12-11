"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  FolderTree,
  Home,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  Menu,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShoppingCart,
  Sprout,
  Star,
  Sun,
  TicketPercent,
  Users,
  X,
} from "lucide-react";
import { CommandPalette } from "@/components/admin/command-palette";
import { NotificationsMenu } from "@/components/admin/notifications-menu";
import { ToastViewport } from "@/components/admin/kit";
import { useAdminRealtime } from "@/hooks/use-admin-realtime";

type BadgeKey =
  | "pendingOrders"
  | "openTickets"
  | "unreadMessages"
  | "lowStockCount"
  | "unreadNotifications";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badgeKey?: BadgeKey;
  badgeTone?: "green" | "red";
};

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },  {
    label: "Commerce",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart, badgeKey: "pendingOrders", badgeTone: "green" },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: FolderTree },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes, badgeKey: "lowStockCount", badgeTone: "red" },
      { href: "/admin/customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Growth",
    items: [
      { href: "/admin/coupons", label: "Offers & Coupons", icon: TicketPercent },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/payments", label: "Payments", icon: CreditCard },
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/homepage", label: "Homepage", icon: Home },
      { href: "/admin/content", label: "Content CMS", icon: FileText },
      { href: "/admin/support", label: "Support Tickets", icon: LifeBuoy, badgeKey: "openTickets", badgeTone: "red" },
      { href: "/admin/messages", label: "Contact Messages", icon: Mail, badgeKey: "unreadMessages", badgeTone: "green" },
    ],
  },
  {
    label: "System",
    items: [{ href: "/admin/settings", label: "Settings", icon: Settings }],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

const THEME_KEY = "gn-admin-theme";
const SIDEBAR_KEY = "gn-admin-sidebar-collapsed";
const themeListeners = new Set<() => void>();
const sidebarListeners = new Set<() => void>();

function subscribeTheme(listener: () => void) {
  themeListeners.add(listener);
  return () => themeListeners.delete(listener);
}

function getThemeSnapshot() {
  return typeof window !== "undefined" && localStorage.getItem(THEME_KEY) === "dark";
}

function setThemePreference(dark: boolean) {
  localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  themeListeners.forEach((listener) => listener());
}

function subscribeSidebar(listener: () => void) {
  sidebarListeners.add(listener);
  return () => sidebarListeners.delete(listener);
}

function getSidebarSnapshot() {
  if (typeof window === "undefined") return false;
  const stored = localStorage.getItem(SIDEBAR_KEY);
  return stored !== null ? stored === "1" : window.innerWidth < 1280;
}

function setSidebarPreference(collapsed: boolean) {
  localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
  sidebarListeners.forEach((listener) => listener());
}

function useIsDesktop() {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia("(min-width: 1024px)");
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false
  );
}

function useDashboardBadges(enabled: boolean) {
  const { data } = useQuery({
    queryKey: ["admin-dashboard-badges"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard");
      const json = await res.json();
      return json.success ? json.data : null;
    },
    refetchInterval: 15000,
    enabled,
  });
  return (data?.badges || {}) as Partial<Record<BadgeKey, number>>;
}

function titleCase(value: string) {
  return value
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function SidebarLink({
  item,
  active,
  collapsed,
  count,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  count: number;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      className={`group relative flex h-11 items-center gap-2.5 rounded-[12px] px-3 text-[14px] font-medium transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gn-accent)]/50 ${
        active
          ? "bg-[var(--gn-pill)] font-semibold text-[var(--gn-pill-text)] shadow-[0_12px_26px_-20px_rgba(12,46,31,0.9)]"
          : "text-[var(--gn-text-muted)] hover:bg-[var(--gn-mint)]/70 hover:text-[var(--gn-text)]"
      } ${collapsed ? "justify-center px-0" : ""}`}
    >
      <Icon
        className={`h-[17px] w-[17px] shrink-0 transition ${
          active
            ? "text-[var(--gn-pill-text)]"
            : "text-[var(--gn-text-muted)] group-hover:text-[var(--gn-text)]"
        }`}
      />
      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {count > 0 &&
        (collapsed ? (
          <span
            className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ring-2 ring-[var(--gn-surface)] ${
              item.badgeTone === "red" ? "bg-[var(--gn-negative-text)]" : "bg-[var(--gn-positive-text)]"
            }`}
          />
        ) : (
          <span
            className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums ${
              active
                ? "bg-white/20 text-[var(--gn-pill-text)]"
                : item.badgeTone === "red"
                  ? "bg-[var(--gn-negative-bg)] text-[var(--gn-negative-text)]"
                  : "bg-[var(--gn-mint)] text-[var(--gn-primary)]"
            }`}
          >
            {count > 99 ? "99+" : count}
          </span>
        ))}
      {collapsed && (
        <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-md bg-[var(--gn-pill)] px-2 py-1 text-[11px] font-medium text-[var(--gn-pill-text)] shadow-lg group-hover:block group-focus-visible:block">
          {item.label}
        </span>
      )}
    </Link>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const dark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => false);
  const collapsed = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, () => false);
  const isDesktop = useIsDesktop();
  const compact = collapsed && isDesktop;

  const isLogin = pathname === "/admin/login";
  const badges = useDashboardBadges(!isLogin);
  useAdminRealtime(!isLogin);

  const { data: me } = useQuery({
    queryKey: ["admin-me"],
    queryFn: async () => {
      const res = await fetch("/api/admin/auth/me");
      const json = await res.json();
      return json.success ? json.data : null;
    },
    enabled: !isLogin,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((value) => !value);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (isLogin) return <>{children}</>;

  const toggleDark = () => setThemePreference(!dark);
  const toggleCollapsed = () => setSidebarPreference(!collapsed);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const current =
    [...ALL_NAV_ITEMS]
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) =>
        item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href)
      ) ?? ALL_NAV_ITEMS[0];

  const isDashboard = pathname === "/admin";
  const initials = (me?.username || "Admin").slice(0, 2).toUpperCase();
  const roleLabel = titleCase(me?.role || "Admin");

  return (
    <div className={dark ? "gn-admin dark" : "gn-admin"}>
      <div className="h-screen overflow-hidden bg-[var(--gn-bg)] p-2 text-[var(--gn-text)] sm:p-3">
        <div className="flex h-full overflow-hidden rounded-[20px] bg-[var(--gn-app)] shadow-[0_30px_80px_-60px_rgba(12,46,31,0.5)]">
          {mobileOpen && (
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-30 bg-black/35 backdrop-blur-sm lg:hidden"
            />
          )}

          <aside
            className={`fixed inset-y-2 left-2 z-40 flex w-[230px] flex-col rounded-[16px] border border-[var(--gn-border)]/60 bg-[var(--gn-surface)] transition-[width,transform] duration-200 sm:inset-y-3 sm:left-3 lg:static lg:inset-auto lg:left-auto lg:m-2 lg:mr-0 lg:translate-x-0 ${
              mobileOpen ? "translate-x-0" : "-translate-x-[110%]"
            } ${collapsed ? "lg:w-[76px]" : "lg:w-[230px]"}`}
          >
            <div
              className={`flex shrink-0 items-center gap-2 px-4 pb-2 pt-5 ${
                compact ? "justify-center px-2" : "justify-between"
              }`}
            >
              <Link
                href="/admin"
                className="flex min-w-0 items-center gap-2.5"
                aria-label="GreenNest admin home"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--gn-pill)] text-[var(--gn-pill-text)] shadow-[0_10px_24px_-16px_rgba(12,46,31,0.9)]">
                  <Sprout className="h-[18px] w-[18px]" />
                </span>
                {!compact && (
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-bold leading-tight tracking-tight text-[var(--gn-text)]">
                      GreenNest
                    </span>
                    <span className="block text-[10px] font-medium text-[var(--gn-text-muted)]">
                      Admin workspace
                    </span>
                  </span>
                )}
              </Link>
              {!compact && (
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full p-1.5 text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)] hover:text-[var(--gn-text)] lg:hidden"
                  aria-label="Close sidebar"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <nav
              aria-label="Admin sections"
              className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-2"
            >
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="pb-1">
                  {!compact && (
                    <p className="px-3 pb-1.5 pt-3 text-[10.5px] font-medium text-[var(--gn-text-muted)]/80">
                      {group.label}
                    </p>
                  )}
                  {compact && <div className="my-2 h-px bg-[var(--gn-border)]" aria-hidden="true" />}
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active =
                        item.href === "/admin"
                          ? pathname === "/admin"
                          : pathname.startsWith(item.href);
                      const count = item.badgeKey ? badges[item.badgeKey] || 0 : 0;
                      return (
                        <SidebarLink
                          key={item.href}
                          item={item}
                          active={active}
                          collapsed={compact}
                          count={count}
                          onNavigate={() => setMobileOpen(false)}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            <div className="shrink-0 p-2.5 pt-1">
              <div
                className={`rounded-[14px] border border-white/50 bg-gradient-to-br from-[var(--gn-mint)] to-[var(--gn-mint-strong)]/50 ${
                  compact ? "p-2" : "p-3"
                } dark:border-white/5`}
              >
                <div
                  className={
                    compact ? "flex flex-col items-center gap-2" : "flex items-center gap-2.5"
                  }
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--gn-pill)] text-[10px] font-bold text-[var(--gn-pill-text)]">
                    {initials}
                  </span>
                  {!compact && (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] font-semibold leading-tight text-[var(--gn-text)]">
                        {me?.username || "Administrator"}
                      </span>
                      <span className="block truncate text-[10px] leading-tight text-[var(--gn-text-muted)]">
                        {roleLabel}
                      </span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Log out"
                    title="Log out"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:bg-white/60 hover:text-[var(--gn-text)] dark:hover:bg-white/10 ${
                      compact ? "" : "ml-auto"
                    }`}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="z-20 shrink-0 px-4 pt-4 sm:px-6 lg:px-8">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text)] transition hover:bg-[var(--gn-mint)]/60 lg:hidden"
                    aria-label="Open menu"
                  >
                    <Menu className="h-[18px] w-[18px]" />
                  </button>

                  <Link
                    href="/admin"
                    aria-label="GreenNest admin home"
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[var(--gn-pill)] text-[var(--gn-pill-text)] lg:hidden"
                  >
                    <Sprout className="h-4 w-4" />
                  </Link>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--gn-text-muted)]">
                      <Link
                        href="/admin"
                        className="font-medium transition hover:text-[var(--gn-text)]"
                      >
                        Admin
                      </Link>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gn-positive-bg)] px-2 py-0.5 text-[9px] font-semibold text-[var(--gn-positive-text)]">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--gn-positive-text)] opacity-40" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--gn-positive-text)]" />
                        </span>
                        LIVE
                      </span>
                      {!isDashboard && (
                        <>
                          <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                          <span className="truncate font-medium text-[var(--gn-text)]">
                            {current.label}
                          </span>
                        </>
                      )}
                    </div>
                    {isDashboard && (
                      <h1 className="mt-1 text-[22px] font-bold leading-tight tracking-tight text-[var(--gn-text)]">
                        Dashboard
                      </h1>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={toggleCollapsed}
                    className="mr-0.5 hidden h-9 w-9 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/60 hover:text-[var(--gn-text)] lg:flex"
                    aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    aria-pressed={collapsed}
                  >
                    {collapsed ? (
                      <PanelLeftOpen className="h-[17px] w-[17px]" />
                    ) : (
                      <PanelLeftClose className="h-[17px] w-[17px]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    className="hidden h-9 w-[230px] items-center gap-2 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 text-[12px] text-[var(--gn-text-muted)] transition hover:border-[var(--gn-mint-strong)] hover:bg-[var(--gn-mint)]/30 md:flex xl:w-[280px]"
                    aria-label="Search the admin"
                  >
                    <Search className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Search orders, plants, customers...</span>
                    <kbd className="ml-auto shrink-0 rounded-full border border-[var(--gn-border)] bg-[var(--gn-app)] px-1.5 py-0.5 text-[9px] font-medium">
                      Ctrl K
                    </kbd>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaletteOpen(true)}
                    aria-label="Search"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/50 hover:text-[var(--gn-text)] md:hidden"
                  >
                    <Search className="h-[17px] w-[17px]" />
                  </button>

                  <NotificationsMenu open={notificationsOpen} onOpenChange={setNotificationsOpen} />

                  <button
                    type="button"
                    onClick={toggleDark}
                    className="hidden h-9 w-9 items-center justify-center rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-mint)]/50 hover:text-[var(--gn-text)] sm:flex"
                    aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
                    aria-pressed={dark}
                  >
                    {dark ? <Sun className="h-[16px] w-[16px]" /> : <Moon className="h-[16px] w-[16px]" />}
                  </button>

                  <Link
                    href="/"
                    target="_blank"
                    className="hidden items-center gap-1.5 rounded-full bg-[var(--gn-btn)] px-3.5 py-2 text-[11.5px] font-semibold text-[var(--gn-btn-text)] transition hover:brightness-110 md:inline-flex"
                  >
                    View storefront
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setProfileOpen((value) => !value)}
                      aria-label="Open profile menu"
                      aria-expanded={profileOpen}
                      className="flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-[var(--gn-mint)]/50 sm:pl-1"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--gn-pill)] text-[10px] font-bold text-[var(--gn-pill-text)]">
                        {initials}
                      </span>
                      <ChevronDown
                        className={`hidden h-3.5 w-3.5 text-[var(--gn-text-muted)] transition sm:block ${
                          profileOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {profileOpen && (
                      <>
                        <button
                          type="button"
                          aria-label="Close profile menu"
                          onClick={() => setProfileOpen(false)}
                          className="fixed inset-0 z-40 cursor-default"
                        />
                        <div className="gn-pop-in absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-[16px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-1.5 shadow-[0_30px_80px_-30px_rgba(12,46,31,0.5)]">
                          <div className="border-b border-[var(--gn-border)] px-3 py-2">
                            <p className="truncate text-[12px] font-semibold text-[var(--gn-text)]">
                              {me?.username || "Administrator"}
                            </p>
                            <p className="truncate text-[10px] text-[var(--gn-text-muted)]">
                              {me?.email || ""}
                            </p>
                          </div>
                          {[
                            { label: "Profile", icon: Users, action: () => router.push("/admin/profile") },
                            { label: "Change password", icon: KeyRound, action: () => router.push("/admin/profile/password") },
                            {
                              label: "Settings",
                              icon: Settings,
                              action: () => router.push("/admin/settings"),
                            },
                          ].map((entry) => {
                            const Icon = entry.icon;
                            return (
                              <button
                                key={entry.label}
                                type="button"
                                onClick={() => {
                                  setProfileOpen(false);
                                  entry.action();
                                }}
                                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[12px] font-medium text-[var(--gn-text)] transition hover:bg-[var(--gn-mint)]/60"
                              >
                                <Icon className="h-3.5 w-3.5 text-[var(--gn-text-muted)]" />
                                {entry.label}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="mt-1 flex w-full items-center gap-2.5 rounded-[10px] border-t border-[var(--gn-border)] px-3 py-2 pt-2.5 text-left text-[12px] font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            Log out
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </header>

            <main className="min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto w-full max-w-[1400px] px-4 pb-8 pt-5 sm:px-7">
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <ToastViewport />
    </div>
  );
}

