"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  LogOut,
  QrCode,
  Search,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { formatNaira, paymentMethodLabel } from "@/lib/format";

interface StudentReceipt {
  code: string;
  purpose: string;
  amount: number;
  status: string;
  paymentMethod: string;
  dateIssued: string;
}

interface StudentSubmission {
  id: string;
  status: string;
  aiVerdict: string;
  duplicateFlag: boolean;
  campaignTitle: string;
  campaignAmount: number;
  campaignCourseCode: string | null;
  campaignSlug: string;
  reviewNote: string | null;
}

const STATUS_STYLE: Record<string, string> = {
  VERIFIED: "bg-emerald-100 text-emerald-800",
  CLEARED: "bg-[#f4f1fb] text-[#5a31b2]",
  COLLECTED: "bg-teal-100 text-teal-800",
  VOIDED: "bg-red-100 text-red-700",
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-700",
};

export function StudentPortal({
  fullName,
  email,
  onSwitchToWorkspaceSetup,
}: {
  fullName: string;
  email: string;
  onSwitchToWorkspaceSetup: () => void;
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState("");
  const [studentIdType, setStudentIdType] = useState<"Matric" | "JAMB">(
    "Matric"
  );
  const [receipts, setReceipts] = useState<StudentReceipt[]>([]);
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [lookupCode, setLookupCode] = useState("");

  const loadOverview = async () => {
    const res = await fetch("/api/student/overview");
    if (res.ok) {
      const json = (await res.json()) as {
        studentId: string;
        studentIdType: "Matric" | "JAMB";
        receipts: StudentReceipt[];
        submissions: StudentSubmission[];
      };
      setStudentId(json.studentId || "");
      setStudentIdType(json.studentIdType === "JAMB" ? "JAMB" : "Matric");
      setReceipts(json.receipts || []);
      setSubmissions(json.submissions || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleSaveId = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const res = await fetch("/api/student/overview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, studentIdType }),
    });
    setSaving(false);
    if (res.ok) {
      setSavedMsg("Saved! Matching receipts updated.");
      setTimeout(() => setSavedMsg(null), 3000);
      loadOverview();
    }
  };

  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-[clamp(1rem,3vw,2.5rem)] pt-24 pb-20 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="nd-eyebrow text-[#5a31b2]">Student Receipt Wallet</p>
            <h1 className="nd-title mt-2 text-[clamp(2rem,4.5vw,3.3rem)]">
              Hi, {fullName.split(" ")[0]}.
            </h1>
            <p className="mt-1 text-xs text-neutral-500">{email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToWorkspaceSetup}
              className="rounded-full bg-white px-4 py-2 text-xs font-semibold ring-1 ring-black/8 hover:bg-neutral-50 cursor-pointer"
            >
              Switch to Exco / Class Rep
            </button>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/auth");
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-medium ring-1 ring-black/8 hover:bg-neutral-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log out
            </button>
          </div>
        </div>

        {/* Save Matric / JAMB No + Quick Verify */}
        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={handleSaveId} className="nd-surface-card p-5 space-y-3">
            <p className="text-xs font-semibold text-[#0b0b0b]">
              Link your Matric or JAMB Number
            </p>
            <p className="text-[11px] text-neutral-500">
              All dues and handout receipts matching your email or ID number
              appear below automatically.
            </p>
            <div className="flex gap-2">
              <select
                value={studentIdType}
                onChange={(e) =>
                  setStudentIdType(e.target.value as "Matric" | "JAMB")
                }
                aria-label="ID type"
                className="w-24 rounded-xl border border-black/10 bg-[#f7f7f7] px-2.5 py-2 text-xs"
              >
                <option value="Matric">Matric</option>
                <option value="JAMB">JAMB</option>
              </select>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder={
                  studentIdType === "JAMB"
                    ? "JAMB reg number"
                    : "Matric number"
                }
                className="flex-1 min-w-0 rounded-xl border border-black/10 bg-[#f7f7f7] px-3 py-2 text-xs font-mono outline-none focus:border-[#5a31b2]"
              />
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#5a31b2] px-4 py-2 text-xs font-semibold text-white cursor-pointer shrink-0"
              >
                {saving ? "..." : "Save"}
              </button>
            </div>
            {savedMsg && (
              <p className="text-[11px] font-medium text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {savedMsg}
              </p>
            )}
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (lookupCode.trim()) {
                router.push(`/verify/${encodeURIComponent(lookupCode.trim())}`);
              }
            }}
            className="nd-surface-card p-5 space-y-3"
          >
            <p className="text-xs font-semibold text-[#0b0b0b]">
              Verify a Receipt Code
            </p>
            <p className="text-[11px] text-neutral-500">
              Enter any receipt ID to verify its live status online.
            </p>
            <div className="flex items-center gap-2 rounded-full bg-[#f7f7f7] p-1 pl-3 ring-1 ring-black/10">
              <Search className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="Receipt code"
                className="flex-1 bg-transparent text-xs font-mono outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-[#0b0b0b] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Verify
              </button>
            </div>
          </form>
        </div>

        {/* My Issued Receipts */}
        <section className="nd-surface-card p-5 sm:p-6">
          <h2 className="text-base font-semibold">
            My Receipts ({receipts.length})
          </h2>
          {loading ? (
            <div className="mt-4 h-24 rounded-xl bg-neutral-100 animate-pulse" />
          ) : receipts.length === 0 ? (
            <p className="mt-3 text-xs text-neutral-500">
              No issued receipts found yet for your email or linked Matric/JAMB
              number. Once your department or class rep approves a payment, it
              appears here automatically.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {receipts.map((r) => (
                <div
                  key={r.code}
                  className="rounded-2xl border border-black/8 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold">
                        {r.code}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          STATUS_STYLE[r.status] || "bg-neutral-100"
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-medium">{r.purpose}</p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {formatNaira(r.amount)} ·{" "}
                      {paymentMethodLabel(r.paymentMethod)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-black/6">
                    <Link
                      href={`/receipt/${r.code}`}
                      className="inline-flex items-center gap-1 rounded-full bg-black/5 px-3 py-1.5 text-[11px] font-semibold hover:bg-black/10"
                    >
                      <ExternalLink className="h-3 w-3" />
                      View receipt
                    </Link>
                    <Link
                      href={`/verify/${r.code}`}
                      className="inline-flex items-center gap-1 rounded-full bg-[#f4f1fb] px-3 py-1.5 text-[11px] font-semibold text-[#5a31b2] hover:bg-[#e8e0f7]"
                    >
                      <QrCode className="h-3 w-3" />
                      Verify
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* My Submitted Proofs */}
        <section className="nd-surface-card p-5 sm:p-6">
          <h2 className="text-base font-semibold">
            Submitted Payment Proofs ({submissions.length})
          </h2>
          {submissions.length === 0 ? (
            <p className="mt-3 text-xs text-neutral-500">
              No transfer proofs submitted yet. Use the payment link shared by
              your faculty, department, or class rep to upload a receipt.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-black/6">
              {submissions.map((s) => (
                <div
                  key={s.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#0b0b0b]">
                      {s.campaignCourseCode ? `${s.campaignCourseCode} — ` : ""}
                      {s.campaignTitle}
                    </p>
                    <p className="text-neutral-500">
                      {formatNaira(s.campaignAmount)} · Check:{" "}
                      {s.aiVerdict.replace("_", " ")}
                      {s.duplicateFlag ? " · Duplicate ref" : ""}
                    </p>
                    {s.reviewNote && (
                      <p className="text-[11px] text-neutral-600 mt-0.5">
                        {s.reviewNote}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      STATUS_STYLE[s.status] || "bg-neutral-100"
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
