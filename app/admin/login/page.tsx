"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Sprout, Lock, Loader2, Mail, ShieldCheck, Eye, EyeOff } from "lucide-react";

function AdminLoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
        body: JSON.stringify({ identifier: email.trim(), password }),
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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#92c797] px-4 py-6 sm:px-6 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(255,255,255,0.22),transparent_30%),radial-gradient(circle_at_90%_88%,rgba(12,46,31,0.12),transparent_32%)]"
      />
      <main className="relative grid w-full max-w-[1360px] grid-cols-1 overflow-hidden rounded-[30px] bg-white p-3 shadow-[0_32px_100px_rgba(12,46,31,0.22)] sm:p-4 lg:min-h-[min(820px,calc(100vh-4rem))] lg:grid-cols-2">
        <section className="relative isolate min-h-[300px] overflow-hidden rounded-[22px] sm:min-h-[380px] lg:min-h-0">
          <Image
            src="/chinese evergreen.png"
            alt="Lush Chinese evergreen plant in a pot"
            fill
            preload
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,31,21,0.2)_0%,rgba(5,31,21,0.34)_40%,rgba(5,31,21,0.92)_100%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-emerald-950/15 mix-blend-multiply"
          />
          <div className="relative z-10 flex h-full min-h-[300px] flex-col justify-between p-6 text-white sm:min-h-[380px] sm:p-9 lg:min-h-0 lg:p-10 xl:p-12">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm">
                <Sprout className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold tracking-wide">GreenNest</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65">
                  Admin portal
                </p>
              </div>
            </div>
            <div className="max-w-lg pb-1">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100">
                Protected Store Operations
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl xl:text-5xl">
                Welcome back!
              </h2>
              <p className="mt-4 max-w-md text-sm leading-6 text-white/75 sm:text-base sm:leading-7">
                Sign in to manage your GreenNest store and keep every order growing smoothly.
              </p>
              <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white/90 backdrop-blur-sm">
                <ShieldCheck className="h-4 w-4 text-emerald-200" />
                Secure administrator access
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 sm:py-12 lg:px-12 xl:px-16">
          <div className="w-full max-w-md">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--gn-surface-sage)] text-[var(--gn-primary)]">
                <Sprout className="h-6 w-6" />
              </span>
              <div>
                <p className="text-lg font-bold tracking-tight text-[var(--gn-primary)]">GreenNest</p>
                <p className="text-xs font-medium text-[var(--gn-text-muted)]">Protected Store Operations</p>
              </div>
            </div>

            <div className="mt-10 sm:mt-12">
              <p className="text-sm font-medium text-[var(--gn-accent)]">Welcome back</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--gn-primary)] sm:text-4xl">
                Sign in to your account
              </h1>
              <p className="mt-3 text-sm leading-6 text-[var(--gn-text-muted)]">
                Please enter your login details to continue.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <label htmlFor="admin-email" className="block text-sm font-medium text-[var(--gn-primary)]">
                Email or username
                <span className="relative mt-2 block">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
                  <input
                    id="admin-email"
                    required
                    type="text"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@greennest.in or username"
                    className="h-12 w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] pl-11 pr-4 text-sm font-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                </span>
              </label>
              <label htmlFor="admin-password" className="block text-sm font-medium text-[var(--gn-primary)]">
                Password
                <span className="relative mt-2 block">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gn-text-muted)]" />
                  <input
                    id="admin-password"
                    required
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-12 w-full rounded-2xl border border-[var(--gn-border)] bg-[var(--gn-bg)] pl-11 pr-12 text-sm font-normal text-[var(--gn-text)] outline-none transition placeholder:text-[var(--gn-text-muted)]/70 focus:border-[var(--gn-accent)] focus:ring-4 focus:ring-emerald-600/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--gn-text-muted)] transition hover:bg-[var(--gn-surface-sage)] hover:text-[var(--gn-primary)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
              </label>
              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--gn-primary)] text-sm font-semibold text-white shadow-lg shadow-emerald-950/10 transition hover:-translate-y-0.5 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <p className="mt-6 flex items-center justify-center gap-2 text-xs text-[var(--gn-text-muted)]">
              <ShieldCheck className="h-4 w-4 text-[var(--gn-accent)]" />
              Authorized administrators only
            </p>
            <p className="mt-3 text-center">
              <Link
                href="/"
                className="text-xs font-semibold text-[var(--gn-accent)] hover:underline"
              >
                ← Back to GreenNest store
              </Link>
            </p>
          </div>
        </section>
      </main>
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
