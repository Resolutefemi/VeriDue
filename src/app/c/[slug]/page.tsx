"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Upload,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { formatNaira } from "@/lib/format";

interface CampaignPayload {
  campaign: {
    id: string;
    slug: string;
    category: string;
    badgeLabel: string;
    courseCode: string | null;
    title: string;
    description: string | null;
    amount: number;
    session: string;
    level: string;
    bankName: string;
    accountNumber: string;
    accountName: string;
  };
  department: { name: string; logoUrl: string | null };
  faculty: { name: string; logoUrl: string | null };
  school: { name: string; logoUrl: string | null };
}

interface SubmissionResult {
  id: string;
  status: string;
  aiVerdict: string;
  duplicateFlag: boolean;
  summary: string;
  amountDetected: number | null;
}

export default function PublicCampaignSubmitPage() {
  const params = useParams<{ slug: string }>();
  const slug = decodeURIComponent(params.slug ?? "");
  const [data, setData] = useState<CampaignPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedAcct, setCopiedAcct] = useState(false);

  const [studentName, setStudentName] = useState("");
  const [studentIdType, setStudentIdType] = useState<"Matric" | "JAMB">("Matric");
  const [studentId, setStudentId] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [level, setLevel] = useState("200 Level");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [payingOnline, setPayingOnline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionResult | null>(null);

  useEffect(() => {
    fetch(`/api/campaigns/${encodeURIComponent(slug)}`)
      .then(async (r) => {
        if (!r.ok) return null;
        return (await r.json()) as CampaignPayload;
      })
      .then((json) => {
        setData(json);
        if (json && json.campaign.level !== "All Levels") {
          setLevel(json.campaign.level);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  const handlePayOnline = async () => {
    if (!studentName.trim() || !studentId.trim() || !level.trim() || !email.trim()) {
      setError(
        "Enter your full name, matric/JAMB number, level, and email first to pay online with Paystack."
      );
      return;
    }
    setError(null);
    setPayingOnline(true);
    try {
      const res = await fetch("/api/paystack/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignSlug: slug,
          studentName,
          studentId,
          studentIdType,
          deptCode,
          level,
          email,
          phone,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        authorizationUrl?: string;
      };
      if (!res.ok || !json.authorizationUrl) {
        setError(json.error || "Could not start Paystack checkout.");
        setPayingOnline(false);
        return;
      }
      window.location.href = json.authorizationUrl;
    } catch {
      setError("Network error starting Paystack checkout.");
      setPayingOnline(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proofFile) {
      setError("Please upload your bank transfer receipt image.");
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("campaignSlug", slug);
      formData.append("studentName", studentName);
      formData.append("studentIdType", studentIdType);
      formData.append("studentId", studentId);
      formData.append("deptCode", deptCode);
      formData.append("level", level);
      formData.append("email", email);
      formData.append("phone", phone);
      formData.append("proof", proofFile);

      const res = await fetch("/api/submissions", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        error?: string;
        submission?: SubmissionResult;
      };
      if (!res.ok || !json.submission) {
        setError(json.error || "Upload failed. Please try again.");
        setSubmitting(false);
        return;
      }

      setResult(json.submission);
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-[clamp(1rem,3vw,2.5rem)] pt-24 pb-20">
        {loading ? (
          <div className="h-80 rounded-3xl bg-white/70 animate-pulse" />
        ) : !data ? (
          <div className="nd-surface-card p-10 text-center">
            <h1 className="nd-title text-3xl">Payment link not found</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Double-check the link shared by your department exco or class rep.
            </p>
          </div>
        ) : result ? (
          <div className="nd-surface-card p-8 text-center">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
                result.aiVerdict === "LIKELY_VALID" && !result.duplicateFlag
                  ? "bg-emerald-100 text-emerald-700"
                  : result.aiVerdict === "MISMATCH" || result.duplicateFlag
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-700"
              }`}
            >
              {result.aiVerdict === "LIKELY_VALID" && !result.duplicateFlag ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <AlertTriangle className="h-7 w-7" />
              )}
            </div>
            <h1 className="nd-title mt-4 text-3xl">Proof Submitted</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Gemini pre-check result:{" "}
              <span className="font-semibold text-[#0b0b0b]">
                {result.aiVerdict.replace("_", " ")}
              </span>
            </p>
            <p className="mt-3 rounded-xl bg-neutral-50 border border-black/8 p-4 text-sm text-neutral-700">
              {result.summary}
            </p>
            <p className="mt-4 text-xs text-neutral-500">
              Your receipt proof is now in the review queue. Once confirmed,
              your official QR receipt will be issued.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Org & Bank Instructions Card */}
            <div className="nd-surface-card p-6 sm:p-8">
              <div className="flex items-center gap-3">
                {data.school.logoUrl && (
                  <img
                    src={data.school.logoUrl}
                    alt={data.school.name}
                    className="h-11 w-11 rounded-full object-contain border border-black/10 p-1 bg-white"
                  />
                )}
                {data.department.logoUrl && (
                  <img
                    src={data.department.logoUrl}
                    alt={data.department.name}
                    className="h-11 w-11 rounded-full object-contain border border-black/10 p-1 bg-white"
                  />
                )}
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5a31b2]">
                    {data.campaign.badgeLabel}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {data.school.name} · {data.faculty.name} ·{" "}
                    {data.department.name}
                  </p>
                </div>
              </div>

              <h1 className="nd-title mt-4 text-2xl sm:text-3xl">
                {data.campaign.courseCode
                  ? `${data.campaign.courseCode} — ${data.campaign.title}`
                  : data.campaign.title}
              </h1>
              <p className="mt-2 text-2xl font-bold text-[#0b0b0b] tabular-nums">
                {formatNaira(data.campaign.amount)}
              </p>

              <div className="mt-5 rounded-2xl bg-[#f4f1fb] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5a31b2]">
                    Transfer exact amount to
                  </p>
                  <p className="font-bold font-mono text-base mt-0.5">
                    {data.campaign.accountNumber}
                  </p>
                  <p className="text-xs text-neutral-700">
                    {data.campaign.accountName} · {data.campaign.bankName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      data.campaign.accountNumber
                    );
                    setCopiedAcct(true);
                    setTimeout(() => setCopiedAcct(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold shadow-xs cursor-pointer"
                >
                  {copiedAcct ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedAcct ? "Copied" : "Copy account"}
                </button>
              </div>
            </div>

            {/* Proof Upload Form */}
            <form
              onSubmit={handleSubmit}
              className="nd-surface-card p-6 sm:p-8 space-y-4"
            >
              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Student Full Name
                </label>
                <input
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-[150px_1fr] gap-3">
                <select
                  value={studentIdType}
                  onChange={(e) =>
                    setStudentIdType(e.target.value as "Matric" | "JAMB")
                  }
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3 py-2.5 text-sm outline-none"
                >
                  <option value="Matric">Matric No</option>
                  <option value="JAMB">JAMB (100L)</option>
                </select>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder={
                    studentIdType === "JAMB"
                      ? "JAMB registration number"
                      : "Matric number"
                  }
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm font-mono outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  placeholder="Department code (optional)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none"
                />
                <input
                  type="text"
                  required
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  placeholder="Level (e.g. 200 Level)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone (optional)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none"
                />
              </div>

              <button
                type="button"
                disabled={payingOnline}
                onClick={handlePayOnline}
                className="nd-pill w-full justify-center py-3"
              >
                <span>
                  {payingOnline
                    ? "Redirecting to Paystack..."
                    : `Pay ${formatNaira(data.campaign.amount)} instantly with Paystack`}
                </span>
                <span className="nd-pill-dot">
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-black/8" />
                <span className="mx-3 text-[10px] font-semibold uppercase tracking-[0.06em] text-neutral-400">
                  Or upload transfer proof
                </span>
                <div className="flex-grow border-t border-black/8" />
              </div>

              <label className="block rounded-2xl border-2 border-dashed border-black/15 bg-neutral-50 p-6 text-center cursor-pointer hover:border-[#5a31b2]/50">
                <Upload className="mx-auto h-6 w-6 text-[#5a31b2]" />
                <p className="mt-2 text-sm font-semibold">
                  {proofFile
                    ? proofFile.name
                    : "Upload transfer receipt screenshot"}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  PNG, JPG, WebP, or PDF · Automatically pre-checked for faster approval
                </p>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="sr-only"
                  onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-black/6 py-3 text-sm font-semibold text-[#0b0b0b] hover:bg-black/10 transition cursor-pointer"
              >
                <span>
                  {submitting
                    ? "Uploading proof..."
                    : "Submit transfer proof for review"}
                </span>
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
