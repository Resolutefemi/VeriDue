"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formatNaira, formatShortDate } from "@/lib/format";

export interface LiveReceiptViewData {
  code: string;
  badgeLabel: string;
  session: string;
  dateIssued: string;
  studentName: string;
  studentId: string;
  studentIdType: string;
  deptCode: string;
  level: string;
  amount: number;
  amountInWords: string;
  purpose: string;
  signatoryLeft: string;
  signatoryLeftLabel: string;
  status: string;
}

export interface LiveOrgViewData {
  header: string;
  chapterLabel?: string;
  addressLine: string;
  primaryColor: string;
  accentColor: string;
  schoolLogoUrl?: string | null;
  secondaryLogoUrl?: string | null;
}

const STATUS_BADGE: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  PENDING: { bg: "#d97706", text: "#ffffff", label: "PENDING" },
  APPROVED: { bg: "#16a34a", text: "#ffffff", label: "APPROVED" },
  VERIFIED: { bg: "#16a34a", text: "#ffffff", label: "VERIFIED" },
  CLEARED: { bg: "#5a31b2", text: "#ffffff", label: "CLEARED" },
  COLLECTED: { bg: "#0f766e", text: "#ffffff", label: "COLLECTED" },
  VOIDED: { bg: "#dc2626", text: "#ffffff", label: "VOIDED" },
};

function CrestSlot({
  logoUrl,
  alt,
  variant,
  primary,
  accent,
}: {
  logoUrl?: string | null;
  alt: string;
  variant: "left" | "right";
  primary: string;
  accent: string;
}) {
  if (logoUrl) {
    return (
      <div
        className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border-2 bg-white p-1 shadow-xs shrink-0 overflow-hidden"
        style={{ borderColor: primary }}
      >
        <img src={logoUrl} alt={alt} className="h-full w-full object-contain" />
      </div>
    );
  }

  return (
    <div
      className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border-2 bg-white shadow-xs shrink-0"
      style={{ borderColor: primary }}
    >
      {variant === "left" ? (
        <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true">
          <path
            d="M8 7H32V20C32 27.5 26.8 32 20 34.5C13.2 32 8 27.5 8 20V7Z"
            fill={accent}
          />
          <path
            d="M12 11H28V19.5C28 24.5 24.4 27.8 20 29.8C15.6 27.8 12 24.5 12 19.5V11Z"
            fill="#facc15"
            fillOpacity="0.92"
          />
          <path d="M20 11L25.5 21H14.5L20 11Z" fill={primary} />
        </svg>
      ) : (
        <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true">
          <circle cx="20" cy="20" r="16" fill={primary} fillOpacity="0.12" />
          <rect x="10" y="12" width="20" height="14" rx="2.5" fill={primary} />
          <rect x="13" y="15" width="14" height="8" rx="1" fill="#ffffff" />
          <circle cx="20" cy="19" r="2.2" fill={accent} />
        </svg>
      )}
    </div>
  );
}

export function ReceiptCard({
  receipt,
  org,
}: {
  receipt: LiveReceiptViewData;
  org: LiveOrgViewData;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const verifyPath = `/verify/${receipt.code}`;
  const statusStyle = STATUS_BADGE[receipt.status] ?? STATUS_BADGE.VERIFIED;

  useEffect(() => {
    let active = true;
    const target =
      typeof window !== "undefined"
        ? `${window.location.origin}${verifyPath}`
        : `https://deptage.app${verifyPath}`;

    QRCode.toDataURL(target, {
      width: 260,
      margin: 1,
      color: { dark: org.accentColor, light: "#ffffff" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [verifyPath, org.accentColor]);

  const watermarkText = `${receipt.studentName.toUpperCase()} • ${receipt.code} •`;

  return (
    <div
      className="receipt-print-sheet relative mx-auto w-full max-w-[920px] overflow-hidden rounded-2xl bg-white text-[#0f172a] shadow-[0_24px_60px_-24px_rgba(15,43,91,0.28)]"
      style={{ border: `2px solid ${org.primaryColor}` }}
    >
      {/* Dynamic diagonal watermark */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
        aria-hidden="true"
      >
        <div className="flex flex-col gap-12 -rotate-24 scale-150 opacity-[0.06]">
          {Array.from({ length: 8 }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="whitespace-nowrap text-[11px] font-bold tracking-[0.18em]"
              style={{ color: org.primaryColor }}
            >
              {Array.from({ length: 5 })
                .map(() => watermarkText)
                .join("   ")}
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 p-5 sm:p-8">
        {/* Header Row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <CrestSlot
              logoUrl={org.schoolLogoUrl}
              alt="School crest"
              variant="left"
              primary={org.primaryColor}
              accent={org.accentColor}
            />
            <CrestSlot
              logoUrl={org.secondaryLogoUrl}
              alt="Faculty or department logo"
              variant="right"
              primary={org.primaryColor}
              accent={org.accentColor}
            />
          </div>

          <div className="flex-1 sm:px-3 text-left sm:text-center">
            <h2
              className="text-base sm:text-[1.22rem] font-extrabold leading-[1.15] tracking-[-0.02em]"
              style={{ color: org.primaryColor }}
            >
              {org.header}
            </h2>
            {org.chapterLabel && (
              <p
                className="text-sm sm:text-[1.08rem] font-extrabold tracking-[-0.015em]"
                style={{ color: org.primaryColor }}
              >
                {org.chapterLabel}
              </p>
            )}
            <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-neutral-700">
              {org.addressLine}
            </p>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
            <p className="text-xs font-bold text-[#0f172a]">
              Receipt No:{" "}
              <span className="font-mono font-semibold">{receipt.code}</span>
            </p>
            <span
              className="inline-flex items-center rounded-md px-2.5 py-0.5 text-[10px] font-bold tracking-[0.08em]"
              style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}
            >
              {statusStyle.label}
            </span>
          </div>
        </div>

        {/* Navy Pill Badge */}
        <div className="mt-4 flex justify-center">
          <span
            className="inline-flex items-center rounded-full px-6 py-1.5 text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-white"
            style={{ backgroundColor: org.accentColor }}
          >
            {receipt.badgeLabel}
          </span>
        </div>

        {/* Split Body */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-[1fr_210px] gap-6 md:gap-0">
          <div className="md:pr-7 space-y-2.5 text-[13px] sm:text-[14px]">
            <div className="grid grid-cols-2 gap-4 border-b border-neutral-200 pb-2">
              <p>
                <span className="font-bold text-[#0f172a]">Session:</span>{" "}
                <span className="font-medium text-neutral-800">
                  {receipt.session}
                </span>
              </p>
              <p className="text-right">
                <span className="font-bold text-[#0f172a]">Date:</span>{" "}
                <span className="font-medium text-neutral-800">
                  {formatShortDate(receipt.dateIssued)}
                </span>
              </p>
            </div>

            <div className="border-b border-neutral-200 pb-2">
              <span className="font-bold text-[#0f172a]">Name:</span>{" "}
              <span className="font-semibold text-neutral-900">
                {receipt.studentName}
              </span>
            </div>

            <div className="border-b border-neutral-200 pb-2">
              <span className="font-bold text-[#0f172a]">
                {receipt.studentIdType === "JAMB"
                  ? "JAMB Reg No:"
                  : "Matric No:"}
              </span>{" "}
              <span className="font-mono font-medium text-neutral-900">
                {receipt.studentId}
              </span>
            </div>

            <div className="border-b border-neutral-200 pb-2">
              <span className="font-bold text-[#0f172a]">Dept / Level:</span>{" "}
              <span className="font-medium text-neutral-800">
                {receipt.deptCode} | {receipt.level}
              </span>
            </div>

            <div className="border-b border-neutral-200 pb-2">
              <span className="font-bold text-[#0f172a]">Paid Sum Of:</span>{" "}
              <span className="font-medium text-neutral-900">
                {receipt.amountInWords}{" "}
                <span className="font-semibold">
                  ({formatNaira(receipt.amount)})
                </span>
              </span>
            </div>

            <div className="border-b border-neutral-200 pb-2">
              <span className="font-bold text-[#0f172a]">For:</span>{" "}
              <span className="font-medium text-neutral-800">
                {receipt.purpose}
              </span>
            </div>

            <div className="pt-6 grid grid-cols-2 gap-8 sm:gap-12">
              <div className="text-center">
                <div
                  className="h-9 flex items-end justify-center pb-1 font-serif italic text-xl font-medium"
                  style={{ color: org.primaryColor }}
                >
                  {receipt.signatoryLeft}
                </div>
                <div className="border-t border-neutral-400 pt-1 text-xs font-bold text-[#0f172a]">
                  {receipt.signatoryLeftLabel}
                </div>
              </div>

              <div className="text-center">
                <div
                  className="h-9 flex items-end justify-center pb-1"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 120 32"
                    className="h-7 w-24"
                    fill="none"
                    stroke={org.primaryColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M8 22 C 20 6, 28 28, 38 14 C 46 6, 52 24, 64 16 C 72 10, 82 22, 96 15 C 102 12, 108 16, 114 14" />
                  </svg>
                </div>
                <div className="border-t border-neutral-400 pt-1 text-xs font-bold text-[#0f172a]">
                  Receiver
                </div>
              </div>
            </div>
          </div>

          {/* Right QR Verification Rail */}
          <div className="md:border-l md:border-dashed md:border-neutral-300 md:pl-6 flex flex-col items-center justify-center text-center">
            <div
              className="rounded-xl border-2 bg-white p-2 shadow-xs"
              style={{ borderColor: org.accentColor }}
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR verification code for ${receipt.code}`}
                  className="h-32 w-32 sm:h-36 sm:w-36 block"
                />
              ) : (
                <div className="h-32 w-32 sm:h-36 sm:w-36 animate-pulse rounded bg-neutral-100" />
              )}
            </div>
            <p className="mt-2.5 text-xs font-semibold text-[#0f172a]">
              Scan to verify online
            </p>
            <p className="mt-0.5 font-mono text-[10px] font-medium text-neutral-600">
              ID: {receipt.code}
            </p>
            <p className="mt-0.5 text-[10px] text-neutral-400">
              veridue.renance.app/verify
            </p>
          </div>
        </div>
      </div>

      {receipt.status === "VOIDED" && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="-rotate-18 rounded-xl border-4 border-red-600 px-8 py-2 text-4xl font-black tracking-[0.2em] text-red-600 opacity-85 bg-white/80">
            VOIDED
          </div>
        </div>
      )}
    </div>
  );
}
