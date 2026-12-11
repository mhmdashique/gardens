"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { load } from "@cashfreepayments/cashfree-js";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  User,
} from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";
import { Container } from "@/components/ui/container";

const inputClass =
  "mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--gn-accent)]";
const labelClass = "text-xs font-medium text-[var(--gn-text-muted)]";

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, savedDetails, setSavedDetails, clearCart } = useGuestStore();
  const [mounted, setMounted] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [shippingStreet, setShippingStreet] = useState("");
  const [shippingLandmark, setShippingLandmark] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingPincode, setShippingPincode] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [rememberDetails, setRememberDetails] = useState(true);

  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASHFREE" | "COD">("CASHFREE");
  const [codEligible, setCodEligible] = useState(true);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);
    if (savedDetails) {
      setCustomerName(savedDetails.customerName || "");
      setCustomerPhone(savedDetails.customerPhone || "");
      setCustomerEmail(savedDetails.customerEmail || "");
      setShippingStreet(savedDetails.shippingStreet || "");
      setShippingLandmark(savedDetails.shippingLandmark || "");
      setShippingCity(savedDetails.shippingCity || "");
      setShippingState(savedDetails.shippingState || "");
      setShippingPincode(savedDetails.shippingPincode || "");
    }
  }, [savedDetails]);

  if (!mounted) return null;

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const shipping = subtotal >= 999 || subtotal === 0 ? 0 : 79;
  const total = Math.max(0, subtotal - discount + shipping);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLatitude(lat);
        setLongitude(lng);
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          const geo = await res.json();
          const addr = geo.address || {};
          setShippingStreet(
            [addr.road, addr.suburb, addr.neighbourhood].filter(Boolean).join(", ") ||
              geo.display_name?.split(",").slice(0, 2).join(", ") ||
              ""
          );
          setShippingCity(addr.city || addr.town || addr.village || "");
          setShippingState(addr.state || "");
          if (addr.postcode && /^\d{6}$/.test(addr.postcode)) {
            setShippingPincode(addr.postcode);
          }
        } catch {
          // ignore reverse geocode failure; lat/lng still saved
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setError("Unable to access your location. Please enter address manually.");
      }
    );
  };

  const handleCheckPincode = async (pin: string) => {
    setShippingPincode(pin);
    if (/^\d{6}$/.test(pin)) {
      const res = await fetch("/api/shipping/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pincode: pin, subtotal }),
      });
      const json = await res.json();
      if (json.success) {
        setCodEligible(json.data.codEligible);
        if (!json.data.codEligible && paymentMethod === "COD") {
          setPaymentMethod("CASHFREE");
        }
        if (json.data.city && !shippingCity) setShippingCity(json.data.city);
        if (json.data.state && !shippingState) setShippingState(json.data.state);
      }
    }
  };

  const applyCoupon = async () => {
    setCouponMsg("");
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal, phone: customerPhone }),
    });
    const json = await res.json();
    if (json.success) {
      setDiscount(json.data.discount);
      setCouponMsg(`Applied -${formatINR(json.data.discount)}`);
    } else {
      setDiscount(0);
      setCouponMsg(json.error?.message || "Invalid coupon");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setError("");
    setSubmitting(true);

    if (rememberDetails) {
      setSavedDetails({
        customerName,
        customerPhone,
        customerEmail,
        shippingStreet,
        shippingLandmark,
        shippingCity,
        shippingState,
        shippingPincode,
      });
    } else {
      setSavedDetails(null);
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingStreet,
          shippingLandmark,
          shippingCity,
          shippingState,
          shippingPincode,
          latitude,
          longitude,
          paymentMethod,
          couponCode,
          items: cart.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
            weightKg: i.weightKg,
          })),
        }),
      });

      const json = await res.json();
      if (!json.success) {
        setError(json.error?.message || "Could not place order");
        setSubmitting(false);
        return;
      }

      const { orderNumber, trackingToken, cashfreeSessionId } = json.data;
      clearCart();

      if (paymentMethod === "CASHFREE" && cashfreeSessionId) {
        const cashfree = await load({
          mode: process.env.NEXT_PUBLIC_CASHFREE_ENV === "production" ? "production" : "sandbox",
        });
        await cashfree.checkout({
          paymentSessionId: cashfreeSessionId,
          redirectTarget: "_self",
        });
        return;
      }

      router.push(`/order-success?order_id=${orderNumber}&token=${trackingToken}`);
    } catch {
      setError("Network error while placing order. Please try again.");
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <Container className="py-16 lg:py-24">
        <div className="gn-rise mx-auto max-w-xl rounded-[32px] border border-[var(--gn-border)] bg-[var(--gn-surface)] px-6 py-16 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
            <ShoppingBag className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-2xl font-bold text-[var(--gn-primary)]">Your cart is empty</h1>
          <p className="mt-2 text-sm text-[var(--gn-text-muted)]">
            Add plants or grow bags before checking out.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--gn-primary)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Browse plants <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-12 lg:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--gn-accent)]">
            Guest checkout
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
            Complete your order
          </h1>
          <p className="mt-1.5 text-sm text-[var(--gn-text-muted)]">
            No account needed — we&apos;ll confirm on WhatsApp and email.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--gn-text-muted)]">
          <Lock className="h-4 w-4 text-[var(--gn-accent)]" /> Secure &amp; encrypted
        </span>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]"
      >
        <div className="space-y-5">
          {/* 1. Contact */}
          <section className="gn-rise rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
                <User className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[var(--gn-primary)]">Contact details</h2>
                <p className="text-xs text-[var(--gn-text-muted)]">For order updates and delivery calls</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Full name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phone number *</label>
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Email (order confirmation &amp; invoice)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* 2. Delivery */}
          <section className="gn-rise rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
                  <MapPin className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[var(--gn-primary)]">Delivery address</h2>
                  <p className="text-xs text-[var(--gn-text-muted)]">Where should we send your plants?</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleUseLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--gn-surface-sage)] px-3.5 py-2 text-xs font-semibold text-[var(--gn-primary)] transition hover:opacity-90 disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5" />
                )}
                Use my location
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>Street / house / flat *</label>
                <input
                  required
                  value={shippingStreet}
                  onChange={(e) => setShippingStreet(e.target.value)}
                  placeholder="Building, street, area"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Landmark (optional)</label>
                <input
                  value={shippingLandmark}
                  onChange={(e) => setShippingLandmark(e.target.value)}
                  placeholder="Near a park, temple, etc."
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>PIN code *</label>
                <input
                  required
                  maxLength={6}
                  inputMode="numeric"
                  value={shippingPincode}
                  onChange={(e) => handleCheckPincode(e.target.value)}
                  placeholder="6-digit PIN"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>City *</label>
                <input
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="City"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>State *</label>
                <input
                  required
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value)}
                  placeholder="State"
                  className={inputClass}
                />
              </div>
            </div>

            <label className="mt-4 flex items-start gap-3 rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] p-3.5">
              <input
                type="checkbox"
                checked={rememberDetails}
                onChange={(e) => setRememberDetails(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--gn-accent)]"
              />
              <span className="text-xs leading-relaxed text-[var(--gn-text-muted)]">
                Remember these details on this device for a faster checkout next time. Stored only in
                your browser.
              </span>
            </label>
          </section>

          {/* 3. Payment */}
          <section className="gn-rise rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-accent)]">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[var(--gn-primary)]">Payment method</h2>
                <p className="text-xs text-[var(--gn-text-muted)]">All online payments are encrypted</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                  paymentMethod === "CASHFREE"
                    ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)] ring-1 ring-[var(--gn-primary)]/20"
                    : "border-[var(--gn-border)] hover:border-[var(--gn-accent)]/60"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "CASHFREE"}
                  onChange={() => setPaymentMethod("CASHFREE")}
                  className="mt-1 h-4 w-4 accent-[var(--gn-accent)]"
                />
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--gn-primary)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" /> Pay online
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--gn-text-muted)]">
                    UPI, credit/debit card, net banking &amp; wallets via Cashfree.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                  paymentMethod === "COD"
                    ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)] ring-1 ring-[var(--gn-primary)]/20"
                    : "border-[var(--gn-border)]"
                } ${
                  codEligible
                    ? "cursor-pointer hover:border-[var(--gn-accent)]/60"
                    : "cursor-not-allowed opacity-50"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  disabled={!codEligible}
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-1 h-4 w-4 accent-[var(--gn-accent)]"
                />
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--gn-primary)]">
                    <Banknote className="h-4 w-4 text-[var(--gn-accent)]" /> Cash on delivery
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--gn-text-muted)]">
                    {codEligible
                      ? "Pay in cash when your plants arrive."
                      : "Not available for this PIN code."}
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="gn-rise rounded-[26px] border border-[var(--gn-border)] bg-[var(--gn-surface)] p-5 sm:p-6 lg:sticky lg:top-28">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--gn-primary)]">Order summary</h2>
            <span className="rounded-full bg-[var(--gn-surface-sage)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--gn-text-muted)]">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          </div>

          <ul className="mt-4 max-h-[280px] space-y-3 overflow-y-auto pr-1">
            {cart.map((item) => (
              <li
                key={`${item.productId}-${item.variantId ?? "base"}`}
                className="flex items-center gap-3"
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[var(--gn-surface-sage)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      item.imageUrl ||
                      "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=200&q=80"
                    }
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium text-[var(--gn-primary)]">{item.name}</p>
                  <p className="text-xs text-[var(--gn-text-muted)]">
                    {item.variantName || "Standard"} · Qty {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold tabular-nums text-[var(--gn-primary)]">
                  {formatINR(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex gap-2 border-t border-[var(--gn-border)] pt-4">
            <div className="relative flex-1">
              <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code"
                className="w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[var(--gn-accent)]"
              />
            </div>
            <button
              type="button"
              onClick={applyCoupon}
              className="rounded-xl bg-[var(--gn-surface-sage)] px-4 py-2 text-xs font-semibold text-[var(--gn-primary)] transition hover:opacity-90"
            >
              Apply
            </button>
          </div>
          {couponMsg && <p className="mt-1.5 text-xs font-medium text-[var(--gn-accent)]">{couponMsg}</p>}

          <dl className="mt-4 space-y-3 border-t border-[var(--gn-border)] pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--gn-text-muted)]">Subtotal</dt>
              <dd className="font-semibold tabular-nums">{formatINR(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount</dt>
                <dd className="font-semibold tabular-nums">-{formatINR(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[var(--gn-text-muted)]">Delivery</dt>
              <dd className="font-semibold tabular-nums">
                {shipping === 0 ? (
                  <span className="text-[var(--gn-accent)]">Free</span>
                ) : (
                  formatINR(shipping)
                )}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-[var(--gn-border)] pt-3">
              <dt className="text-base font-bold text-[var(--gn-primary)]">Total</dt>
              <dd className="text-xl font-bold tabular-nums text-[var(--gn-primary)]">
                {formatINR(total)}
              </dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--gn-primary)] py-3.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[var(--gn-border)] disabled:text-[var(--gn-text-muted)]"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Processing…
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {paymentMethod === "CASHFREE"
                  ? `Pay ${formatINR(total)} securely`
                  : `Place COD order · ${formatINR(total)}`}
              </>
            )}
          </button>

          <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--gn-text-muted)]">
            <Lock className="h-3.5 w-3.5 text-[var(--gn-accent)]" />
            Guest checkout · No account needed
          </p>

          <ul className="mt-5 space-y-2.5 border-t border-[var(--gn-border)] pt-4 text-xs text-[var(--gn-text-muted)]">
            <li className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
              Safe &amp; secure — Cashfree protected
            </li>
            <li className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[var(--gn-accent)]" />
              Live-plant transit guarantee
            </li>
          </ul>
        </aside>
      </form>
    </Container>
  );
}
