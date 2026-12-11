import { Navbar } from "@/components/store/navbar";
import { Footer } from "@/components/store/footer";
import { CartDrawer } from "@/components/store/cart-drawer";
import { SocialRail } from "@/components/store/social-rail";
import { WhatsAppFloat } from "@/components/store/whatsapp-float";
import { CookieBanner } from "@/components/store/cookie-banner";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <SocialRail />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <WhatsAppFloat />
      <CookieBanner />
    </div>
  );
}
