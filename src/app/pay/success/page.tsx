"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";

function SuccessInner() {
  const params = useSearchParams();
  const ref = params.get("reference") || "";

  return (
    <div className="nd-surface-card p-8 sm:p-10 text-center space-y-4">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <CheckCircle2 className="h-7 w-7" />
      </div>
      <h1 className="nd-title text-3xl">Payment Confirmed</h1>
      <p className="text-sm text-neutral-600">
        Your Paystack payment is complete. Your verified QR receipt is issued
        automatically and will appear in your Student Receipt Wallet.
      </p>
      {ref && (
        <p className="font-mono text-xs bg-neutral-100 rounded-xl px-4 py-2 inline-block">
          Ref: {ref}
        </p>
      )}
      <div className="pt-3 flex flex-wrap justify-center gap-3">
        <Link href="/dashboard" className="nd-pill px-6 py-2.5">
          <span>Open my receipts</span>
        </Link>
        <Link
          href="/"
          className="rounded-full bg-black/5 px-5 py-2.5 text-xs font-semibold"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}

export default function PaySuccessPage() {
  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-lg px-6 pt-28 pb-20">
        <Suspense
          fallback={<div className="h-64 rounded-3xl bg-white/70 animate-pulse" />}
        >
          <SuccessInner />
        </Suspense>
      </main>
    </div>
  );
}
