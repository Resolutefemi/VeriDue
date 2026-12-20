"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Lock } from "lucide-react";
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
  };
  department: { name: string; logoUrl: string | null };
  faculty: { name: string; logoUrl: string | null };
  school: { name: string; logoUrl: string | null };
}

export default function PublicCampaignPayPage() {
  const params = useParams<{ slug: string }>();
  const slug = decodeURIComponent(params.slug ?? "");
  const [data, setData] = useState<CampaignPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const [studentName, setStudentName] = useState("");
  const [studentIdType, setStudentIdType] = useState<"Matric" | "JAMB">("Matric");
  const [studentId, setStudentId] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [level, setLevel] = useState("200 Level");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [payingOnline, setPayingOnline] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handlePayOnline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentId.trim() || !level.trim() || !email.trim()) {
      setError(
        "Enter your full name, matric/JAMB number, level, and email to pay with Paystack."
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
        ) : (
          <div className="space-y-5">
            {/* Org & Amount Card */}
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
            </div>

            {/* Direct Paystack Checkout Form */}
            <form
              onSubmit={handlePayOnline}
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
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
              </div>

              <div className="grid sm:grid-cols-[150px_1fr] gap-3">
                <select
                  value={studentIdType}
                  onChange={(e) =>
                    setStudentIdType(e.target.value as "Matric" | "JAMB")
                  }
                  aria-label="ID type"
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
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#5a31b2]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={deptCode}
                  onChange={(e) => setDeptCode(e.target.value)}
                  placeholder="Department code (optional)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
                <input
                  type="text"
                  required
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  placeholder="Level (e.g. 200 Level)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (for receipt)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone (optional)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
              </div>

              <button
                type="submit"
                disabled={payingOnline}
                className="nd-pill w-full justify-center py-3"
              >
                <span>
                  {payingOnline
                    ? "Redirecting to Paystack..."
                    : `Pay ${formatNaira(data.campaign.amount)} with Paystack`}
                </span>
                <span className="nd-pill-dot">
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              </button>

              <p className="text-center text-[11px] text-neutral-500 inline-flex items-center justify-center gap-1.5 w-full">
                <Lock className="h-3 w-3 text-[#5a31b2]" />
                Verified QR receipt is issued automatically after payment
              </p>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
