import Link from "next/link";
import { Leaf, ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e1f5ee] text-[#0c2e1f]">
        <Leaf className="h-8 w-8 text-[#1d9e75]" />
      </div>
      <h1 className="mt-6 text-4xl font-bold tracking-tight text-[#0c2e1f]">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-[#566259]">
        We couldn&apos;t find the page you&apos;re looking for. Explore our live plants and UV-stabilized grow bags instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-full bg-[#0c2e1f] px-6 py-3 text-sm font-semibold text-white"
        >
          Browse Plants <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#e6e3da] bg-white px-6 py-3 text-sm font-semibold text-[#0c2e1f]"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
