import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/shared/providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GreenNest — Live Plants, Grow Bags & Gardening Essentials",
    template: "%s | GreenNest",
  },
  description:
    "Bring living green into every corner. Shop healthy live plants, plant cuttings, pots, plant covers, UV-stabilized grow bags, and gardening accessories with fast delivery across India.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[var(--gn-bg)] text-[var(--gn-text)]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
