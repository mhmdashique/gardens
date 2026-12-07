"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("gn_cookie_consent")) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const accept = () => {
    localStorage.setItem("gn_cookie_consent", "accepted");
    setVisible(false);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-xl rounded-2xl border border-[#e6e3da] bg-white p-4 shadow-lg sm:left-6 sm:right-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#566259]">
          We use local storage for your cart and wishlist. See our{" "}
          <Link href="/pages/cookie-policy" className="font-semibold text-[#0c2e1f] underline">
            Cookie Policy
          </Link>
          .
        </p>
        <button
          type="button"
          onClick={accept}
          className="shrink-0 rounded-full bg-[#0c2e1f] px-4 py-1.5 text-xs font-semibold text-white"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
