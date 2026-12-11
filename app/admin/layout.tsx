import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata = {
  robots: { index: false, follow: false },
};

// The admin shell is a client workspace that reads the current pathname for
// its navigation state. Dynamic admin routes are therefore allowed to block
// prerendering instead of needing a Suspense boundary in every page.
export const instant = false;

function AdminLoading() {
  return (
    <div className="flex h-screen items-center justify-center bg-[#e9f3ec] text-[12px] font-medium text-[#1f4d3b]">
      Loading the GreenNest admin…
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
