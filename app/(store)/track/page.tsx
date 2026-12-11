"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  PackageSearch,
  Truck,
  RotateCcw,
  XCircle,
  HelpCircle,
  Package,
  Phone,
  ShieldCheck,
  ClipboardList,
  BadgeCheck,
  Sprout,
  Bike,
  PartyPopper,
  Copy,
  Check,
  MapPin,
  Loader2,
  ArrowRight,
  CalendarDays,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatINR } from "@/lib/utils";
import { useGuestStore } from "@/hooks/use-guest-store";
import { Container } from "@/components/ui/container";
import {
  InfoTip,
  LiveDot,
  LookupCard,
  LookupField,
  MetaRow,
  PaperCard,
  StatusRail,
  TrackAlert,
  TrackingHero,
  formatTrackDate,
  type RailStep,
} from "@/components/store/tracking-ui";

interface TrackedOrder {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  shippingStreet: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  subtotal: string;
  discountAmount: string;
  shippingAmount: string;
  totalAmount: string;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  items: Array<{
    id: string;
    productId: string;
    variantId: string | null;
    name: string;
    imageUrl: string | null;
    variantName: string | null;
    quantity: number;
    unitPrice: string;
    totalPrice: string;
  }>;
  statusHistory: Array<{
    id: string;
    status: string;
    note: string | null;
    createdAt: string;
  }>;
}

const ORDER_STEPS = [
  { key: "PLACED", label: "Order placed", description: "We received your order.", icon: ClipboardList },
  { key: "CONFIRMED", label: "Confirmed", description: "Your order and payment are confirmed.", icon: BadgeCheck },
  { key: "PROCESSING", label: "Processing", description: "Your plants are being prepared.", icon: Sprout },
  { key: "PACKED", label: "Packed", description: "Packed with care for a safe journey.", icon: Package },
  { key: "SHIPPED", label: "Shipped", description: "Handed over to our delivery partner.", icon: Truck },
  { key: "OUT_FOR_DELIVERY", label: "Out for delivery", description: "On the way to your address.", icon: Bike },
  { key: "DELIVERED", label: "Delivered", description: "Enjoy your new green friends!", icon: PartyPopper },
] as const;

const SEARCH_TIPS = [
  {
    icon: ClipboardList,
    title: "Find your Order ID",
    text: "It is in your order confirmation email or SMS, formatted like GN-240915-4821.",
  },
  {
    icon: Phone,
    title: "Use the checkout number",
    text: "Enter the same phone number you gave while placing the order.",
  },
  {
    icon: ShieldCheck,
    title: "Private and secure",
    text: "Details are only shown when the Order ID and phone number match.",
  },
];

function JourneyTimeline({
  steps,
  currentIndex,
  halted,
}: {
  steps: Array<{ key: string; label: string; description: string; icon: typeof Package; timestamp?: string | null; note?: string | null }>;
  currentIndex: number;
  halted: boolean;
}) {
  return (
    <ol>
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const current = index === currentIndex;
        const Icon = step.icon;
        return (
          <li key={step.key} className="relative flex gap-3 pb-5 last:pb-0">
            {index < steps.length - 1 && (
              <span
                aria-hidden
                className={`absolute left-[15px] top-8 h-[calc(100%-1.75rem)] w-px ${
                  done ? "bg-[#1d9e75]" : "bg-[#e4e1d6]"
                }`}
              />
            )}
            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                halted && current
                  ? "border-red-300 bg-red-50 text-red-600"
                  : done
                    ? "border-[#0c2e1f] bg-[#0c2e1f] text-white"
                    : current
                      ? "border-[#1d9e75] bg-white text-[#0c2e1f] ring-4 ring-[#1d9e75]/15"
                      : "border-[#e4e1d6] bg-white text-[#a7b0a9]"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <p
                  className={`text-[12px] ${
                    current ? "font-semibold text-[#0c2e1f]" : "font-medium text-[#0c2e1f]/80"
                  }`}
                >
                  {step.label}
                </p>
                {step.timestamp && (
                  <span className="text-[9.5px] tabular-nums text-[var(--gn-text-muted)]">
                    {formatTrackDate(step.timestamp, true)}
                  </span>
                )}
              </div>
              <p className="text-[10.5px] leading-4 text-[var(--gn-text-muted)]">
                {step.description}
              </p>
              {step.note && (
                <p className="mt-1 rounded-[7px] bg-[#faf8f2] px-2 py-1 text-[10px] leading-4 text-[var(--gn-text-muted)]">
                  {step.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function TrackOrderContent() {
  const sp = useSearchParams();
  const router = useRouter();
  const { addToCart } = useGuestStore();

  const [orderNumber, setOrderNumber] = useState(sp.get("order") || "");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const fetchOrder = useCallback(async (ord: string, ph: string, silent = false) => {
    setError("");
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: ord, phone: ph }),
      });
      const json = await res.json();
      if (json.success) {
        setOrder(json.data);
      } else {
        setOrder(null);
        setError(json.error?.message || "Order not found or details don't match");
      }
    } catch {
      setError("Unable to look up order right now.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Live polling fallback every 15s when an order is open
  useEffect(() => {
    if (!order || !phone) return;
    const timer = setInterval(() => {
      fetchOrder(order.orderNumber, phone, true);
    }, 15000);
    return () => clearInterval(timer);
  }, [order, phone, fetchOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(orderNumber, phone);
  };

  const doCancel = async () => {
    if (!order) return;
    setCancelling(true);
    setCancelError("");
    try {
      const res = await fetch(`/api/orders/${order.orderNumber}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const json = await res.json();
      if (json.success) {
        setConfirmCancel(false);
        await fetchOrder(order.orderNumber, phone);
      } else {
        setCancelError(json.error?.message || "This order can no longer be cancelled.");
      }
    } catch {
      setCancelError("Could not cancel the order right now. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = () => {
    if (!order) return;
    for (const item of order.items) {
      addToCart({
        productId: item.productId,
        variantId: item.variantId,
        name: item.name,
        slug: item.productId,
        imageUrl: item.imageUrl,
        variantName: item.variantName,
        unitPrice: Number(item.unitPrice),
        quantity: item.quantity,
      });
    }
    router.push("/cart");
  };

  const copyOrderNumber = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const history = order
    ? [...order.statusHistory].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      )
    : [];

  const isCancelled = order?.orderStatus === "CANCELLED";
  const currentIndex = order
    ? isCancelled
      ? Math.max(0, ...history.map((h) => ORDER_STEPS.findIndex((s) => s.key === h.status)))
      : Math.max(0, ORDER_STEPS.findIndex((s) => s.key === order.orderStatus))
    : 0;

  const progressPercent = Math.round((currentIndex / (ORDER_STEPS.length - 1)) * 100);
  const latestUpdate = history.length ? history[history.length - 1] : null;
  const placedAt = history.length ? history[0].createdAt : null;
  const itemCount = order?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  const steps = ORDER_STEPS.map((step) => {
    const entry = history.find((h) => h.status === step.key);
    return {
      key: step.key as string,
      label: step.label as string,
      description: step.description as string,
      icon: step.icon,
      timestamp: entry?.createdAt ?? null,
      note: entry?.note ?? null,
    };
  });

  if (order && isCancelled) {
    const cancelEntry = history.find((h) => h.status === "CANCELLED");
    steps[currentIndex] = {
      ...steps[currentIndex],
      label: "Order cancelled",
      description: "This order was cancelled.",
      timestamp: cancelEntry?.createdAt ?? steps[currentIndex].timestamp,
      note: cancelEntry?.note ?? null,
    };
  }

  const railSteps: RailStep[] = ORDER_STEPS.map((step) => ({
    key: step.key,
    label: step.label,
    icon: step.icon,
  }));

  const canCancel =
    order && !["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].includes(order.orderStatus);

  return (
    <div className="min-h-screen bg-[#f7f4ec] pb-16">
      <TrackingHero
        kicker="Order updates"
        title="Track your order"
        description="Enter your Order ID and the phone number used at checkout to follow your plants from our nursery to your door — no login required."
        icon={PackageSearch}
        badges={["No login needed", "Live status updates", "Private & secure"]}
      />

      <Container>
        <LookupCard
          onSubmit={handleSubmit}
          loading={loading}
          buttonLabel="Track order"
          loadingLabel="Searching..."
          buttonIcon={PackageSearch}
          hint="Your order details are securely matched to your checkout phone number."
        >
          <LookupField
            label="Order ID"
            icon={Package}
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="GN-240915-4821"
            autoComplete="off"
          />
          <LookupField
            label="Phone number"
            icon={Phone}
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            autoComplete="tel"
          />
        </LookupCard>

        {!order && !error && (
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {SEARCH_TIPS.map((tip) => (
              <InfoTip key={tip.title} icon={tip.icon} title={tip.title} text={tip.text} />
            ))}
          </div>
        )}

        {error && (
          <div className="mt-5">
            <TrackAlert
              title="We couldn't find that order"
              description={`${error} Double-check the Order ID and use the same phone number you checked out with.`}
            />
          </div>
        )}

        {order && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-[11px] text-[var(--gn-text-muted)]">
                Showing updates for{" "}
                <span className="font-semibold text-[#0c2e1f]">{order.orderNumber}</span>
                {latestUpdate ? ` · last update ${formatTrackDate(latestUpdate.createdAt, true)}` : ""}
              </p>
              <LiveDot />
            </div>

            <StatusRail steps={railSteps} currentIndex={currentIndex} halted={Boolean(isCancelled)} />

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <div className="space-y-5">
                <PaperCard
                  title="Order journey"
                  eyebrow={`${isCancelled ? "Cancelled" : `${progressPercent}% complete`}`}
                  actions={<StatusBadge status={order.orderStatus} />}
                >
                  <JourneyTimeline steps={steps} currentIndex={currentIndex} halted={Boolean(isCancelled)} />
                </PaperCard>

                <PaperCard title="Items" eyebrow={`${order.items.length} products · ${itemCount} units`}>
                  <ul className="divide-y divide-dashed divide-[#e4e1d6]">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            width={48}
                            height={48}
                            unoptimized
                            className="h-11 w-11 shrink-0 rounded-[9px] border border-[#e4e1d6] object-cover"
                          />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[9px] bg-[#eef4ee] text-[#0c2e1f]">
                            <Package className="h-4 w-4" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-medium text-[var(--gn-text)]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[var(--gn-text-muted)]">
                            {item.variantName ? `${item.variantName} · ` : ""}Qty {item.quantity} ·{" "}
                            {formatINR(item.unitPrice)}
                          </p>
                        </div>
                        <span className="shrink-0 text-[12px] font-semibold tabular-nums">
                          {formatINR(item.totalPrice)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </PaperCard>

                {(order.courierName || order.trackingNumber) && (
                  <PaperCard title="Delivery partner" eyebrow="Courier">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#eef4ee] text-[#0c2e1f]">
                        <Truck className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-[#0c2e1f]">
                          {order.courierName || "Delivery partner"}
                        </p>
                        <p className="text-[10.5px] text-[var(--gn-text-muted)]">
                          {order.trackingNumber ? `AWB ${order.trackingNumber}` : "Tracking number pending"}
                        </p>
                      </div>
                    </div>
                    {order.trackingUrl && (
                      <a
                        href={order.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1d9e75] hover:underline"
                      >
                        Open courier tracking <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </PaperCard>
                )}
              </div>

              <div className="space-y-5">
                <PaperCard
                  title={order.orderNumber}
                  eyebrow="Order receipt"
                  actions={
                    <>
                      <button
                        type="button"
                        onClick={copyOrderNumber}
                        aria-label="Copy order number"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#e4e1d6] text-[var(--gn-text-muted)] transition hover:bg-[#faf8f2] hover:text-[#0c2e1f]"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                      <StatusBadge status={order.paymentStatus} />
                    </>
                  }
                >
                  <dl>
                    <MetaRow label="Placed" value={placedAt ? formatTrackDate(placedAt) : "—"} />
                    <MetaRow label="Items" value={`${itemCount} units`} />
                    <MetaRow
                      label="Payment"
                      value={order.paymentMethod === "COD" ? "Cash on delivery" : "Paid online"}
                    />
                    <MetaRow label="Coupon" value="—" />
                  </dl>

                  <div className="my-3 border-t border-dashed border-[#e4e1d6]" />

                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1d9e75]" />
                    <div className="min-w-0 text-[11px] leading-5 text-[var(--gn-text-muted)]">
                      <p className="font-semibold text-[var(--gn-text)]">{order.customerName}</p>
                      <p>
                        {order.shippingStreet}, {order.shippingCity}, {order.shippingState}{" "}
                        {order.shippingPincode}
                      </p>
                      <p className="tabular-nums">+91 {order.customerPhone}</p>
                    </div>
                  </div>

                  <div className="my-3 border-t border-dashed border-[#e4e1d6]" />

                  <dl>
                    <MetaRow label="Subtotal" value={formatINR(order.subtotal)} />
                    {Number(order.discountAmount) > 0 && (
                      <MetaRow label="Discount" value={`− ${formatINR(order.discountAmount)}`} />
                    )}
                    <MetaRow
                      label="Delivery"
                      value={Number(order.shippingAmount) > 0 ? formatINR(order.shippingAmount) : "Free"}
                    />
                    <MetaRow label="Total" value={formatINR(order.totalAmount)} strong />
                  </dl>
                </PaperCard>

                <PaperCard title="Order actions" eyebrow="Manage this order">
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleReorder}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#0c2e1f] px-4 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-[#17452f]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reorder items
                    </button>
                    <Link
                      href={`/support?order=${encodeURIComponent(order.orderNumber)}`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#e4e1d6] px-4 py-2.5 text-[11.5px] font-semibold text-[#0c2e1f] transition hover:bg-[#faf8f2]"
                    >
                      <HelpCircle className="h-3.5 w-3.5" /> Need help with this order?
                    </Link>
                    {canCancel && !confirmCancel && (
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(true)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-red-600 bg-red-600 px-4 py-2.5 text-[11.5px] font-semibold text-white shadow-[0_10px_24px_-18px_rgba(127,29,29,0.7)] transition hover:border-red-700 hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-2"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel order
                      </button>
                    )}
                    {confirmCancel && (
                      <div className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-[11px] text-red-700">
                        <p className="font-semibold">Cancel this order?</p>
                        <p className="mt-0.5 text-[10.5px] text-red-600/90">
                          Stock is returned to the nursery and this cannot be undone.
                        </p>
                        <div className="mt-2 flex gap-1.5">
                          <button
                            type="button"
                            onClick={doCancel}
                            disabled={cancelling}
                            className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1.5 text-[10.5px] font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-400"
                          >
                            {cancelling ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
                            Yes, cancel order
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancel(false)}
                            className="rounded-full border border-red-200 bg-white px-3 py-1.5 text-[10.5px] font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-50"
                          >
                            Keep order
                          </button>
                        </div>
                      </div>
                    )}
                    {cancelError && (
                      <p role="alert" className="text-[10.5px] text-red-600">
                        {cancelError}
                      </p>
                    )}
                  </div>
                </PaperCard>

                <div className="flex items-center gap-2 px-1 text-[10px] text-[var(--gn-text-muted)]">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Updates refresh automatically while this page is open.
                </div>
              </div>
            </div>
          </div>
        )}
      </Container>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
