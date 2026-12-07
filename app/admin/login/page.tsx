"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Sprout, Lock, Loader2 } from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/admin";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const json = await res.json();
      if (json.success) {
        router.push(next);
        router.refresh();
      } else {
        setError(json.error?.message || "Invalid credentials");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--gn-bg)] px-4">
      <div className="w-full max-w-md rounded-3xl border border-[var(--gn-border)] bg-[var(--gn-surface)] p-8 shadow-sm">
        <div className="flex items-center gap-2.5 text-[var(--gn-primary)]">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--gn-primary)] text-white">
            <Sprout className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold">GreenNest Admin</h1>
            <p className="text-xs text-[var(--gn-text-muted)]">Protected Store Operations</p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-[var(--gn-text-muted)]">
              Username or Email
            </label>
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="admin@greennest.in"
              className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--gn-text-muted)]">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--gn-border)] bg-[var(--gn-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--gn-primary)] py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}
