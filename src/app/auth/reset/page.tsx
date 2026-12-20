"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const json = (await res.json()) as { error?: string };
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Could not reset password.");
      return;
    }
    setDone(true);
  };

  return (
    <div className="nd-surface-card p-6 sm:p-8 space-y-5">
      {done ? (
        <div className="text-center space-y-3 py-4">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
          <h2 className="text-lg font-semibold">Password updated</h2>
          <p className="text-xs text-neutral-600">
            You can now sign in with your new password.
          </p>
          <Link href="/auth" className="nd-pill inline-flex px-6 py-2.5 mt-2">
            <span>Go to Log in</span>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 characters"
              className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !token}
            className="nd-pill w-full justify-center py-3"
          >
            <span>{loading ? "Updating..." : "Reset password"}</span>
          </button>
          {!token && (
            <p className="text-xs text-red-600 text-center">
              Missing reset token. Please request a new link from Log in.
            </p>
          )}
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-md px-[clamp(1rem,3vw,2.5rem)] pt-28 pb-20">
        <div className="mb-7 text-center">
          <p className="nd-eyebrow text-[#5a31b2]">Account Recovery</p>
          <h1 className="nd-title mt-2 text-4xl">Set a new password.</h1>
        </div>
        <Suspense
          fallback={<div className="h-48 rounded-3xl bg-white/70 animate-pulse" />}
        >
          <ResetForm />
        </Suspense>
      </main>
    </div>
  );
}
