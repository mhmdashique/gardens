import Link from "next/link";
import { Sprout } from "lucide-react";
import { Container } from "@/components/ui/container";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[var(--gn-border)] bg-[var(--gn-primary)] text-white lg:mt-32">
      <Container className="pt-20 pb-28 lg:pt-28 2xl:pb-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2 text-xl font-bold">
              <Sprout className="h-6 w-6 text-[var(--gn-accent)]" />
              <span>GreenNest</span>
            </Link>
            <p className="mt-3 text-sm text-white/75 leading-relaxed">
              Nursery-grown live plants, UV-stabilized grow bags, and organic gardening essentials delivered with care across India.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">Shop</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link href="/categories/indoor-plants" className="hover:text-white">Indoor Plants</Link></li>
              <li><Link href="/categories/outdoor-plants" className="hover:text-white">Outdoor Plants</Link></li>
              <li><Link href="/categories/grow-bags" className="hover:text-white">Grow Bags</Link></li>
              <li><Link href="/categories/plant-pots" className="hover:text-white">Plant Pots</Link></li>
              <li><Link href="/categories/gardening-accessories" className="hover:text-white">Gardening Accessories</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">Customer Care</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link href="/track" className="hover:text-white">Track Order</Link></li>
              <li><Link href="/support" className="hover:text-white">Help Center & FAQs</Link></li>
              <li><Link href="/support/ticket" className="hover:text-white">Track Support Ticket</Link></li>
              <li><Link href="/plant-finder" className="hover:text-white">Plant Finder Quiz</Link></li>
              <li><Link href="/plant-care-tips" className="hover:text-white">Plant Care Tips</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white/90">Policies</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-white/75">
              <li><Link href="/pages/shipping-policy" className="hover:text-white">Shipping Policy</Link></li>
              <li><Link href="/pages/return-policy" className="hover:text-white">Return & Refund Policy</Link></li>
              <li><Link href="/pages/cancellation-policy" className="hover:text-white">Cancellation Policy</Link></li>
              <li><Link href="/pages/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/pages/terms" className="hover:text-white">Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-8 text-xs text-white/65 sm:flex-row">
          <p>© 2026 GreenNest Botanicals. All rights reserved.</p>
          <p>Payments secured by Cashfree (UPI, Cards, NetBanking) & COD</p>
        </div>
      </Container>
    </footer>
  );
}
