import { Fragment, type ReactNode } from "react";
import { Leaf } from "lucide-react";
import {
  HOME_CONTENT_DEFAULTS,
  type GrowBagMarqueeContent,
} from "@/lib/homepage-content";

function MarqueeItem({
  children,
  highlight = false,
}: {
  children: ReactNode;
  highlight?: boolean;
}) {
  return (
    <span className="flex shrink-0 items-center gap-3 px-4 text-xs font-medium uppercase tracking-[0.14em] sm:text-[13px]">
      <span
        className={
          highlight
            ? "rounded-full bg-white/10 px-3 py-1 font-semibold text-[#a9edc9]"
            : "text-white/85"
        }
      >
        {children}
      </span>
      <Leaf aria-hidden="true" className="h-3 w-3 shrink-0 text-white/30" />
    </span>
  );
}

function MarqueeHalf({
  content,
  regularPrice,
  salePrice,
}: {
  content: GrowBagMarqueeContent;
  regularPrice: number;
  salePrice: number;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <MarqueeItem highlight>
        Plant Grow Bags · Wholesale &amp; Retail · ₹{regularPrice} → ₹{salePrice}/kg
      </MarqueeItem>
      {content.types.map((label) => (
        <MarqueeItem key={label}>{label}</MarqueeItem>
      ))}
      {content.sizes.map((row, index) => (
        <Fragment key={row.size}>
          <MarqueeItem>{row.size} Grow Bag</MarqueeItem>
          {(index + 1) % 5 === 0 && (
            <MarqueeItem highlight>
              Offer ₹{salePrice}/kg · MRP ₹{regularPrice}
            </MarqueeItem>
          )}
        </Fragment>
      ))}
    </div>
  );
}

export function GrowBagMarquee({
  content = HOME_CONTENT_DEFAULTS.grow_bag_marquee,
  regularPrice = 249,
  salePrice = 170,
}: {
  content?: GrowBagMarqueeContent;
  regularPrice?: number;
  salePrice?: number;
}) {
  return (
    <section className="gn-marquee bg-[var(--gn-primary)] py-3 text-white">
      <p className="sr-only">
        All types of plant grow bags are available for wholesale and retail at an offer price of
        ₹{salePrice} per kilogram, down from the MRP of ₹{regularPrice}. Sizes range from{" "}
        {content.sizes[0]?.size} to {content.sizes[content.sizes.length - 1]?.size} inches, including{" "}
        {content.types.join(", ")}.
      </p>
      <div aria-hidden="true" className="gn-marquee-track">
        <MarqueeHalf content={content} regularPrice={regularPrice} salePrice={salePrice} />
        <MarqueeHalf content={content} regularPrice={regularPrice} salePrice={salePrice} />
      </div>
    </section>
  );
}
