"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Copy, Printer, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  ReceiptCard,
  type LiveOrgViewData,
  type LiveReceiptViewData,
} from "@/components/ReceiptCard";

interface ApiResponse {
  receipt: LiveReceiptViewData;
  department: {
    receiptHeader: string;
    chapterLabel: string;
    addressLine: string;
    primaryColor: string;
    accentColor: string;
    logoUrl: string | null;
  };
  faculty: { logoUrl: string | null };
  school: { logoUrl: string | null };
}

export default function ReceiptPage() {
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code ?? "");
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/receipts/${encodeURIComponent(code)}`)
      .then(async (r) => (r.ok ? ((await r.json()) as ApiResponse) : null))
      .then((json) => {
        setData(json);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [code]);

  const handleCopyLink = async () => {
    if (!data) return;
    const url = `${window.location.origin}/verify/${data.receipt.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const org: LiveOrgViewData | null = data
    ? {
        header: data.department.receiptHeader,
        chapterLabel: data.department.chapterLabel,
        addressLine: data.department.addressLine,
        primaryColor: data.department.primaryColor,
        accentColor: data.department.accentColor,
        schoolLogoUrl: data.school.logoUrl,
        secondaryLogoUrl: data.department.logoUrl ?? data.faculty.logoUrl,
      }
    : null;

  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-[clamp(1rem,3vw,2.5rem)] pt-24 pb-20">
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-[#0b0b0b]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>

          {data && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#0b0b0b] shadow-xs ring-1 ring-black/8 hover:bg-neutral-50 cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Link copied" : "Copy verify link"}
              </button>

              <Link
                href={`/verify/${data.receipt.code}`}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#5a31b2] shadow-xs ring-1 ring-[#5a31b2]/20 hover:bg-[#f4f1fb]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Open verifier
              </Link>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full bg-[#5a31b2] px-4 py-2 text-xs font-medium text-white shadow-xs hover:bg-[#4f2aa1] cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
          )}
        </div>

        {!loaded ? (
          <div className="h-96 rounded-2xl bg-white/70 animate-pulse" />
        ) : !data || !org ? (
          <div className="nd-surface-card p-10 text-center">
            <h1 className="nd-title text-3xl">Receipt not found</h1>
            <p className="mt-2 text-sm text-neutral-600">
              No issued receipt matches code{" "}
              <span className="font-mono font-semibold">{code}</span>.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/dashboard"
                className="rounded-full bg-[#5a31b2] px-5 py-2.5 text-xs font-medium text-white"
              >
                Open dashboard
              </Link>
            </div>
          </div>
        ) : (
          <ReceiptCard receipt={data.receipt} org={org} />
        )}
      </main>
    </div>
  );
}
