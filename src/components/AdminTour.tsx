"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Link2,
  Menu,
  QrCode,
  Sparkles,
  X,
} from "lucide-react";

const TOUR_STEPS = [
  {
    title: "Your menu lives on the logo",
    body: "Tap the VeriDue logo at the top-left anytime to open the menu and jump between Review Queue, Dues & Handouts, Issued Receipts, Logos & Branding, or Log out.",
    icon: Menu,
  },
  {
    title: "Upload your school & department logos",
    body: "Open Logos & Branding in the menu to add your university, faculty, and department crests. They’re automatically trimmed into crisp transparent PNGs for every receipt.",
    icon: ImagePlus,
  },
  {
    title: "Create a dues or handout link",
    body: "In Dues & Handouts, add the title, amount, and destination bank account. Share the generated link with students so they can submit their transfer proofs.",
    icon: Link2,
  },
  {
    title: "Review proofs in one tap",
    body: "Your default screen is the Review Queue. Every uploaded transfer receipt is automatically pre-checked for amount, recipient, and duplicate references before you approve.",
    icon: Sparkles,
  },
  {
    title: "Verify receipts instantly",
    body: "Tap the purple Verify button at the top-right to scan a student’s QR code or enter their receipt ID, then tap Mark Cleared or Mark Handout Collected.",
    icon: QrCode,
  },
];

export function AdminTour({
  open,
  onClose,
  onJumpToTab,
}: {
  open: boolean;
  onClose: () => void;
  onJumpToTab?: (tab: "queue" | "campaigns" | "ledger" | "logos") => void;
}) {
  const [step, setStep] = useState(0);

  if (!open) return null;

  const current = TOUR_STEPS[step];
  const Icon = current.icon;
  const isLast = step === TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      setStep(0);
      onClose();
      return;
    }
    const nextStep = step + 1;
    setStep(nextStep);
    if (onJumpToTab) {
      if (nextStep === 1) onJumpToTab("logos");
      else if (nextStep === 2) onJumpToTab("campaigns");
      else if (nextStep === 3) onJumpToTab("queue");
    }
  };

  const handleSkip = () => {
    setStep(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick setup tour"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)] space-y-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4f1fb] text-[#5a31b2]">
            <Icon className="h-5 w-5" />
          </span>

          <button
            type="button"
            onClick={handleSkip}
            aria-label="Close tour"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-neutral-600 hover:bg-black/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5a31b2]">
            Quick Tour · Step {step + 1} of {TOUR_STEPS.length}
          </p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#0b0b0b]">
            {current.title}
          </h2>
          <p className="mt-2.5 text-sm leading-[1.6] text-neutral-600">
            {current.body}
          </p>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-1.5">
          {TOUR_STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === step
                  ? "w-6 bg-[#5a31b2]"
                  : idx < step
                    ? "w-2 bg-[#5a31b2]/40"
                    : "w-2 bg-black/10"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/8">
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-full px-4 py-2 text-xs font-semibold text-neutral-500 hover:text-[#0b0b0b] cursor-pointer"
          >
            Skip
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="nd-pill nd-pill--sm"
          >
            <span>{isLast ? "Get started" : "Next"}</span>
            <span className="nd-pill-dot">
              {isLast ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              )}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
