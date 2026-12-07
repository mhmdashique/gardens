"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { load } from "@cashfreepayments/cashfree-js";
import { MapPin, ShieldCheck, Lock, Loader2, CheckCircle2 } from "lucide-react";
import { useGuestStore } from "@/hooks/use-guest-store";
import { formatINR } from "@/lib/utils";
import { Container } from "@/components/ui/container";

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
      <Container className="py-20 text-center lg:py-28">
        <h1 className="text-2xl font-bold text-[var(--gn-primary)]">Your cart is empty</h1>
        <p className="mt-2 text-sm text-[var(--gn-text-muted)]">Add plants or grow bags before checking out.</p>
      </Container>
    );
  }

  return (
    <Container className="py-20 lg:py-28">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-[var(--gn-primary)]">Guest Checkout</h1>
          <p className="mt-1 text-sm text-[var(--gn-text-muted)]">
            No account or password needed. Fast, secure checkout.
          </p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <Lock className="h-4 w-4" /> 256-bit Encrypted
        </span>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* 1. Customer Info */}
          <section className="rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6">
            <h2 className="text-lg font-bold text-[var(--gn-primary)]">1. Contact Details</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Full Name *</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Phone Number *</label>
                <input
                  required
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Email (for order confirmation & invoice)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* 2. Delivery Address */}
          <section className="rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[var(--gn-primary)]">2. Delivery Address</h2>
              <button
                type="button"
                onClick={handleUseLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--gn-surface-sage)] px-3.5 py-2 text-xs font-semibold text-[var(--gn-primary)] hover:opacity-90"
              >
                {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
                Use my current location
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Street / House / Flat *</label>
                <input
                  required
                  value={shippingStreet}
                  onChange={(e) => setShippingStreet(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">Landmark (Optional)</label>
                <input
                  value={shippingLandmark}
                  onChange={(e) => setShippingLandmark(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">PIN Code *</label>
                <input
                  required
                  maxLength={6}
                  value={shippingPincode}
                  onChange={(e) => handleCheckPincode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">City *</label>
                <input
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--gn-text-muted)]">State *</label>
                <input
                  required
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <label className="mt-4 flex items-center gap-2 text-xs text-[var(--gn-text-muted)]">
              <input
                type="checkbox"
                checked={rememberDetails}
                onChange={(e) => setRememberDetails(e.target.checked)}
                className="rounded"
              />
              Remember my details on this device for faster future checkouts
            </label>
          </section>

          {/* 3. Payment Method */}
          <section className="rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6">
            <h2 className="text-lg font-bold text-[var(--gn-primary)]">3. Payment Method</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
                  paymentMethod === "CASHFREE"
                    ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)]"
                    : "border-[var(--gn-border)]"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "CASHFREE"}
                  onChange={() => setPaymentMethod("CASHFREE")}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-semibold">Pay Online (Cashfree)</p>
                  <p className="text-xs text-[var(--gn-text-muted)]">UPI, Credit/Debit Card, NetBanking, Wallets</p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
                  paymentMethod === "COD"
                    ? "border-[var(--gn-primary)] bg-[var(--gn-surface-sage)]"
                    : "border-[var(--gn-border)]"
                } ${!codEligible ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  disabled={!codEligible}
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-semibold">Cash on Delivery (COD)</p>
                  <p className="text-xs text-[var(--gn-text-muted)]">
                    {codEligible ? "Pay cash when your plants arrive" : "Not available for this PIN code"}
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Sticky Order Summary */}
        <div className="h-fit rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-[var(--gn-primary)]">Order Summary</h2>
          <div className="mt-4 space-y-3">
            {cart.map((i) => (
              <div key={`${i.productId}-${i.variantId ?? "base"}`} className="flex justify-between text-sm">
                <span className="line-clamp-1 flex-1 pr-2">
                  {i.name} × {i.quantity}
                </span>
                <span className="font-semibold tabular-nums">{formatINR(i.unitPrice * i.quantity)}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex gap-2 border-t border-[var(--gn-border)] pt-4">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="Coupon code"
              className="flex-1 rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={applyCoupon}
              className="rounded-xl bg-[var(--gn-surface-sage)] px-4 py-2 text-xs font-semibold text-[var(--gn-primary)]"
            >
              Apply
            </button>
          </div>
          {couponMsg && <p className="mt-1.5 text-xs text-[var(--gn-accent)]">{couponMsg}</p>}

          <dl className="mt-4 space-y-2 border-t border-[var(--gn-border)] pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--gn-text-muted)]">Subtotal</dt>
              <dd className="tabular-nums">{formatINR(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount</dt>
                <dd className="tabular-nums">-{formatINR(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[var(--gn-text-muted)]">Shipping</dt>
              <dd className="tabular-nums">{shipping === 0 ? "Free" : formatINR(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-[var(--gn-border)] pt-3 text-base font-bold text-[var(--gn-primary)]">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatINR(total)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gn-primary)] py-3.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Processing...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {paymentMethod === "CASHFREE" ? `Pay ${formatINR(total)}` : `Place COD Order (${formatINR(total)})`}
              </>
            )}
          </button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[var(--gn-text-muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
            Safe & live-plant transit guarantee
          </p>
        </div>
      </form>
    </Container>
  );
}
