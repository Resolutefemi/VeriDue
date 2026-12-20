"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BookOpen,
  Camera,
  CheckCircle2,
  FileText,
  Lock,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  formatNaira,
  formatShortDate,
  paymentMethodLabel,
} from "@/lib/format";

interface AuditEntry {
  id: string;
  action: string;
  actorName: string;
  note: string | null;
  createdAt: string;
}

interface VerifyPayload {
  canManage: boolean;
  receipt: {
    code: string;
    category: string;
    badgeLabel: string;
    session: string;
    dateIssued: string;
    studentName: string;
    studentId: string;
    studentIdType: string;
    deptCode: string;
    level: string;
    amount: number;
    purpose: string;
    paymentMethod: string;
    paymentReference: string | null;
    issuedByName: string;
    status: string;
    auditLog: AuditEntry[];
  };
  department: {
    name: string;
    chapterLabel: string;
    logoUrl: string | null;
  };
  faculty: { name: string; logoUrl: string | null };
  school: { name: string; logoUrl: string | null };
}

export default function VerifyPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = decodeURIComponent(params.code ?? "");

  const isLookup = code.trim().toLowerCase() === "lookup";
  const [data, setData] = useState<VerifyPayload | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [searchCode, setSearchCode] = useState(isLookup ? "" : code);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopScanner = () => {
    setScanning(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopScanner();
  }, []);

  const startScanner = async () => {
    setScanError(null);
    const Detector = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        };
      }
    ).BarcodeDetector;

    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setScanError(
        "Live camera scanning isn’t supported in this browser. Type the receipt code below or scan with your phone camera."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);

      setTimeout(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        const detector = new Detector({ formats: ["qr_code"] });

        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const found = await detector.detect(videoRef.current);
            if (found.length > 0 && found[0].rawValue) {
              const raw = found[0].rawValue.trim();
              const match = raw.match(/\/verify\/([^/?#]+)/i);
              const targetCode = match ? decodeURIComponent(match[1]) : raw;
              stopScanner();
              router.push(`/verify/${encodeURIComponent(targetCode)}`);
              return;
            }
          } catch {}
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, 100);
    } catch {
      setScanError("Camera access was denied. Please enter the code manually.");
      stopScanner();
    }
  };

  const load = () => {
    if (isLookup) {
      setData(null);
      setLoaded(true);
      return;
    }
    setLoaded(false);
    fetch(`/api/receipts/${encodeURIComponent(code)}`)
      .then(async (r) => (r.ok ? ((await r.json()) as VerifyPayload) : null))
      .then((json) => {
        setData(json);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  };

  useEffect(() => {
    setSearchCode(isLookup ? "" : code);
    load();
  }, [code, isLookup]);

  const updateStatus = async (
    status: "APPROVED" | "CLEARED" | "COLLECTED" | "VOIDED"
  ) => {
    if (!data) return;
    const note =
      status === "VOIDED"
        ? window.prompt("Reason for voiding this receipt?") || "Voided"
        : undefined;
    const res = await fetch(
      `/api/receipts/${encodeURIComponent(data.receipt.code)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note }),
      }
    );
    if (res.ok) load();
  };

  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-[clamp(1rem,3vw,2.5rem)] pt-24 pb-20">
        {/* Public Search Bar + Camera QR Scan */}
        <div className="mb-8 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (searchCode.trim()) {
                router.push(`/verify/${encodeURIComponent(searchCode.trim())}`);
              }
            }}
            className="flex items-center gap-2 rounded-full bg-white p-1.5 shadow-xs ring-1 ring-black/8"
          >
            <Search className="ml-3 h-4 w-4 text-neutral-400 shrink-0" />
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Enter receipt code to verify online"
              className="flex-1 min-w-0 bg-transparent px-2 text-sm outline-none font-mono"
            />
            <button
              type="button"
              onClick={scanning ? stopScanner : startScanner}
              aria-label="Scan QR code with camera"
              title="Scan QR code"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f1fb] text-[#5a31b2] hover:bg-[#e8e0f7] cursor-pointer shrink-0"
            >
              {scanning ? <X className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#5a31b2] px-5 py-2 text-xs font-medium text-white hover:bg-[#4f2aa1] cursor-pointer shrink-0"
            >
              Verify
            </button>
          </form>

          {scanError && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              {scanError}
            </p>
          )}

          {scanning && (
            <div className="relative overflow-hidden rounded-3xl bg-black aspect-[4/3] max-h-72 mx-auto">
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-44 w-44 rounded-2xl border-2 border-white/85 shadow-[0_0_0_999px_rgba(0,0,0,0.38)]" />
              </div>
              <p className="absolute bottom-3 inset-x-0 text-center text-xs font-medium text-white/90">
                Point camera at the receipt QR code
              </p>
            </div>
          )}
        </div>

        {!loaded ? (
          <div className="h-80 rounded-3xl bg-white/70 animate-pulse" />
        ) : isLookup ? (
          <div className="nd-surface-card p-10 text-center">
            <h1 className="nd-title text-3xl">Verify a receipt</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Enter a receipt ID above or tap the camera icon to scan the QR
              code printed on any receipt.
            </p>
          </div>
        ) : !data ? (
          <div className="nd-surface-card p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="nd-title mt-4 text-3xl">Unrecognized Receipt</h1>
            <p className="mt-2 text-sm text-neutral-600">
              Code <span className="font-mono font-semibold">{code}</span> does
              not exist in the live deptage database. Do not accept any
              screenshot bearing this ID.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Live Status Banner */}
            <div
              className="rounded-3xl p-6 sm:p-8 text-white shadow-sm"
              style={{
                backgroundColor:
                  data.receipt.status === "VOIDED"
                    ? "#b91c1c"
                    : data.receipt.status === "PENDING"
                      ? "#d97706"
                      : data.receipt.status === "CLEARED"
                        ? "#5a31b2"
                        : data.receipt.status === "COLLECTED"
                          ? "#0f766e"
                          : "#15803d",
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-[0.06em] uppercase">
                    {data.receipt.status === "VOIDED" ? (
                      <Ban className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {data.receipt.status === "PENDING" && "Pending Exco Confirmation"}
                    {data.receipt.status === "APPROVED" && "Confirmed & Approved"}
                    {data.receipt.status === "VERIFIED" && "Authentic & Valid"}
                    {data.receipt.status === "CLEARED" && "Already Cleared"}
                    {data.receipt.status === "COLLECTED" && "Handout Collected"}
                    {data.receipt.status === "VOIDED" && "Receipt Voided"}
                  </span>
                  <h1 className="nd-title mt-4 text-3xl sm:text-4xl">
                    {data.receipt.studentName}
                  </h1>
                  <p className="mt-1 font-mono text-sm text-white/80">
                    {data.receipt.studentIdType} No: {data.receipt.studentId} ·{" "}
                    {data.receipt.deptCode} | {data.receipt.level}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-xs text-white/70">Amount Paid</p>
                  <p className="text-2xl sm:text-3xl font-semibold tabular-nums">
                    {formatNaira(data.receipt.amount)}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-white/75">
                    {data.receipt.code}
                  </p>
                </div>
              </div>
            </div>

            {/* Public Authoritative Record */}
            <div className="nd-surface-card p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/8 pb-4">
                <div className="flex items-center gap-3">
                  {data.school.logoUrl && (
                    <img
                      src={data.school.logoUrl}
                      alt={data.school.name}
                      className="h-9 w-9 rounded-full object-contain border border-black/10 p-0.5 bg-white"
                    />
                  )}
                  {data.department.logoUrl && (
                    <img
                      src={data.department.logoUrl}
                      alt={data.department.name}
                      className="h-9 w-9 rounded-full object-contain border border-black/10 p-0.5 bg-white"
                    />
                  )}
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400">
                      Live Database Record
                    </p>
                    <p className="text-sm font-semibold text-[#0b0b0b]">
                      {data.school.name} · {data.department.name}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/receipt/${data.receipt.code}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-3.5 py-1.5 text-xs font-medium hover:bg-black/10"
                >
                  <FileText className="h-3.5 w-3.5" />
                  View receipt
                </Link>
              </div>

              <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-neutral-500">Purpose</dt>
                  <dd className="font-medium mt-0.5">{data.receipt.purpose}</dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Session / Date</dt>
                  <dd className="font-medium mt-0.5">
                    {data.receipt.session} ·{" "}
                    {formatShortDate(data.receipt.dateIssued)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Payment Method</dt>
                  <dd className="font-medium mt-0.5">
                    {paymentMethodLabel(data.receipt.paymentMethod)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-neutral-500">Issued By</dt>
                  <dd className="font-medium mt-0.5">
                    {data.receipt.issuedByName}
                  </dd>
                </div>
              </dl>

              {/* Authenticated Actions Only */}
              {data.canManage ? (
                data.receipt.status !== "VOIDED" && (
                  <div className="mt-7 pt-6 border-t border-black/8 flex flex-wrap items-center gap-2.5">
                    {data.receipt.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => updateStatus("APPROVED")}
                        className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Payment
                      </button>
                    )}
                    {data.receipt.category !== "handout" &&
                      (data.receipt.status === "VERIFIED" ||
                        data.receipt.status === "APPROVED") && (
                        <button
                          type="button"
                          onClick={() => updateStatus("CLEARED")}
                          className="inline-flex items-center gap-2 rounded-full bg-[#5a31b2] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#4f2aa1] cursor-pointer"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          Mark Cleared
                        </button>
                      )}
                    {data.receipt.category === "handout" &&
                      (data.receipt.status === "VERIFIED" ||
                        data.receipt.status === "APPROVED") && (
                        <button
                          type="button"
                          onClick={() => updateStatus("COLLECTED")}
                          className="inline-flex items-center gap-2 rounded-full bg-[#0f766e] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#115e59] cursor-pointer"
                        >
                          <BookOpen className="h-4 w-4" />
                          Mark Handout Collected
                        </button>
                      )}
                    <button
                      type="button"
                      onClick={() => updateStatus("VOIDED")}
                      className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Void receipt
                    </button>
                  </div>
                )
              ) : (
                <div className="mt-6 pt-5 border-t border-black/8 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" />
                    Public read-only verification (contact details hidden)
                  </span>
                  <Link
                    href="/auth"
                    className="font-semibold text-[#5a31b2] hover:underline"
                  >
                    Exco / Rep sign in →
                  </Link>
                </div>
              )}
            </div>

            {/* Audit Log (authenticated members only) */}
            {data.canManage && data.receipt.auditLog.length > 0 && (
              <div className="nd-surface-card p-6 sm:p-8">
                <h2 className="text-sm font-semibold">Audit Trail</h2>
                <ol className="mt-4 space-y-3 border-l border-black/10 pl-4">
                  {data.receipt.auditLog.map((entry) => (
                    <li key={entry.id} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-[#5a31b2] ring-4 ring-white" />
                      <p className="font-semibold">
                        {entry.action}{" "}
                        <span className="font-normal text-neutral-500">
                          by {entry.actorName}
                        </span>
                      </p>
                      {entry.note && (
                        <p className="mt-0.5 text-neutral-600">{entry.note}</p>
                      )}
                      <p className="mt-0.5 font-mono text-[10px] text-neutral-400">
                        {new Date(entry.createdAt).toLocaleString()}
                      </p>
                    </li>
                  ))}
                </ol>
                <div className="mt-6 pt-5 border-t border-black/8 flex justify-end">
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5a31b2] hover:underline"
                  >
                    Open full ledger
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
