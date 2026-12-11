"use client";

import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { KeyRound, Mail, Save, ShieldCheck, User } from "lucide-react";
import {
  Button,
  Card,
  DetailRow,
  ErrorState,
  Field,
  FormCard,
  LinkButton,
  PageHeader,
  PageSkeleton,
  SectionCard,
  TextInput,
  toast,
} from "@/components/admin/kit";

interface Me {
  adminId?: string;
  username?: string;
  email?: string;
  role?: string;
}

function useMe() {
  return useQuery<Me>({
    queryKey: ["admin-me"],
    queryFn: async () => {
      const res = await fetch("/api/admin/auth/me");
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not load your profile");
      return json.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

function ProfileInner() {
  const { data: me, isLoading, isError, error, refetch } = useMe();

  if (isLoading) return <PageSkeleton rows={2} />;
  if (isError) return <ErrorState title="Couldn't load your profile" description={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />;

  const initials = (me?.username || "Admin").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin"
        backLabel="Back to dashboard"
        breadcrumbs={[{ label: "Profile" }]}
        title="Your profile"
        description="Account details for the signed-in administrator."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <SectionCard title="Account">
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--gn-pill)] text-[16px] font-bold text-[var(--gn-pill-text)]">{initials}</span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold text-[var(--gn-text)]">{me?.username || "Administrator"}</p>
              <p className="truncate text-[11.5px] text-[var(--gn-text-muted)]">{me?.email || "No email"}</p>
            </div>
          </div>
          <dl className="mt-3 border-t border-[var(--gn-border)] pt-2">
            <DetailRow label="Role" value={(me?.role || "Admin").replace(/_/g, " ").toLowerCase()} />
            <DetailRow label="Admin ID" value={<span className="font-mono text-[10px]">{me?.adminId || "—"}</span>} />
            <DetailRow label="Email" value={me?.email || "—"} />
          </dl>
        </SectionCard>
        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Actions">
            <div className="space-y-1.5">
              <LinkButton href="/admin/profile/password" variant="secondary" size="sm" className="w-full"><KeyRound className="h-3 w-3" /> Change password</LinkButton>
              <LinkButton href="/admin/settings" variant="ghost" size="sm" className="w-full"><ShieldCheck className="h-3 w-3" /> Open settings</LinkButton>
            </div>
          </SectionCard>
          <Card>
            <p className="text-[10.5px] leading-5 text-[var(--gn-text-muted)]">Your session is secured with an httpOnly cookie. Sign out from the sidebar when you&apos;re done on a shared device.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <ProfileInner />
    </Suspense>
  );
}

/* -------------------------------------------------------------------------- */
/* Change password                                                            */
/* -------------------------------------------------------------------------- */

function PasswordInner() {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const change = useMutation({
    mutationFn: async () => {
      if (next.length < 8) throw new Error("New password must be at least 8 characters");
      if (next !== confirm) throw new Error("New passwords do not match");
      const res = await fetch("/api/admin/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error?.message || "Could not change password");
      return json.data;
    },
    onSuccess: () => {
      toast("Password updated");
      router.push("/admin/profile");
    },
    onError: (err: Error) => toast(err.message, "error"),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        backHref="/admin/profile"
        backLabel="Back to profile"
        breadcrumbs={[{ label: "Profile", href: "/admin/profile" }, { label: "Change password" }]}
        title="Change password"
        description="Use at least 8 characters. You stay signed in after changing it."
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <FormCard title="New password">
          <Field label="Current password" required>
            <TextInput type="password" autoComplete="current-password" value={current} onChange={(event) => setCurrent(event.target.value)} />
          </Field>
          <Field label="New password" required hint="At least 8 characters.">
            <TextInput type="password" autoComplete="new-password" value={next} onChange={(event) => setNext(event.target.value)} />
          </Field>
          <Field label="Confirm new password" required>
            <TextInput type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          </Field>
        </FormCard>
        <div className="xl:sticky xl:top-4 xl:self-start">
          <SectionCard title="Summary">
            <div className="flex items-center gap-2 text-[11px] text-[var(--gn-text-muted)]">
              <User className="h-3.5 w-3.5" /> Signed in administrator
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--gn-text-muted)]">
              <Mail className="h-3.5 w-3.5" /> Password is stored hashed
            </div>
            <Button className="mt-3 w-full" onClick={() => change.mutate()} loading={change.isPending} disabled={!current || next.length < 8 || next !== confirm}>
              <Save className="h-3.5 w-3.5" /> Update password
            </Button>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

export function ChangePasswordPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <PasswordInner />
    </Suspense>
  );
}
