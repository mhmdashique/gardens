import { SocialLinks } from "@/components/store/social-links";

export function SocialRail() {
  return (
    <div className="fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 md:block sm:right-5 lg:right-6">
      <div className="flex flex-col items-center gap-2 rounded-full border border-[var(--gn-border)] bg-[var(--gn-surface)]/90 p-2.5 shadow-[0_18px_40px_-24px_rgba(12,46,31,0.55)] backdrop-blur-xl">
        <SocialLinks className="flex-col gap-1.5" />
      </div>
    </div>
  );
}
