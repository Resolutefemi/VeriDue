"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  FileCheck2,
  Fingerprint,
  Layers,
  Plus,
  QrCode,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { BrandLogo } from "./BrandMark";

const MARQUEE_ITEMS = [
  "FACULTIES",
  "DEPARTMENTS",
  "STUDENT UNIONS",
  "CLASS REPS",
  "PAYSTACK",
  "CLOUDFLARE",
  "SUPABASE",
  "UNIVERSITIES",
];

const FLAGSHIP_CARDS = [
  {
    id: "dues",
    title: "Dues Receipts",
    tagline: "Your paper receipt, rebuilt so nobody can edit it.",
    description:
      "Keep your faculty and departmental crests, navy receipt badge, dual signatures, and session details—now paired with a dynamic name watermark and a live QR code on the right.",
    color: "#508c87",
    href: "/dashboard",
    cta: "Preview receipt",
    icon: FileCheck2,
    specs: [
      "Twin university & association crests on every receipt",
      "Matric number for returning students, JAMB reg no for 100L",
      "Diagonal repeating watermark with payer name & receipt ID",
      "Print-ready PDF layout with clean A4/landscape framing",
    ],
  },
  {
    id: "verify",
    title: "Live QR Verify",
    tagline: "Scan once. See the real database record instantly.",
    description:
      "Forget hidden prompt-injection text or Photoshop checks. Every QR code opens an online verification page that pulls the true payer, amount, department, and clearance status.",
    color: "#2e5de6",
    href: "/verify/lookup",
    cta: "Open verifier",
    icon: QrCode,
    specs: [
      "Online verification directly from the authoritative ledger",
      "Instant catch if a name, level, or amount is edited on an image",
      "One-tap Mark Cleared prevents two students sharing one receipt",
      "Manual lookup by short code (e.g. RCP-26-0533) or matric no",
    ],
  },
  {
    id: "handouts",
    title: "Handout Ledger",
    tagline: "Built for class reps collecting cash or transfers in class.",
    description:
      "Create a handout listing in seconds. Record each student as they pay, issue an instant QR receipt, track who picked up their physical copy, and reconcile cash vs. transfer totals.",
    color: "#5b6cd6",
    href: "/dashboard",
    cta: "Open class-rep desk",
    icon: BookOpen,
    specs: [
      "Manual student entry with cash or bank transfer reference",
      "Instant shareable receipt link ready for WhatsApp groups",
      "Immutable audit trail logging which class rep issued each slip",
      "Mark Handout Collected toggle to stop double pickups",
    ],
  },
];

const TOOL_CARDS = [
  {
    title: "100L JAMB Ready",
    color: "#ff5a36",
    description:
      "Freshers without matric numbers pay and receive valid receipts using their JAMB registration number.",
    meta: "All levels · Live · Seamless ID link",
    domain: "pay.deptage.app",
    href: "/pay",
    icon: Fingerprint,
  },
  {
    title: "Audit Log",
    color: "#ff6a2c",
    description:
      "Every manual issuance, clearance scan, handout pickup, and void reason is timestamped and tied to an actor.",
    meta: "Class reps · Excos · Zero silent deletes",
    domain: "deptage.app/dashboard",
    href: "/dashboard",
    icon: ShieldCheck,
  },
  {
    title: "Multi-Dept",
    color: "#b4532a",
    description:
      "Each department or faculty owns its isolated workspace with custom logos, fee schedules, and signatories.",
    meta: "Tenant-isolated · Role based",
    domain: "deptage.app/dashboard",
    href: "/dashboard",
    icon: Layers,
  },
];

const PRINCIPLES = [
  {
    num: "01",
    color: "#ffe385",
    title: "Never trust pixels.",
    body: "Anyone can edit text on a screenshot in Canva. Every deptage receipt is backed by a live database record.",
    icon: ShieldCheck,
  },
  {
    num: "02",
    color: "#f2a4ec",
    title: "One scan to clear.",
    body: "Executives scan the QR code, match the name and matric number, and tap Mark Cleared in under a second.",
    icon: QrCode,
  },
  {
    num: "03",
    color: "#a5ccff",
    title: "Built for cash too.",
    body: "Handouts rarely run on cards alone. Class reps can log cash and transfers manually with full accountability.",
    icon: BookOpen,
  },
  {
    num: "04",
    color: "#b0e878",
    title: "Handover ready.",
    body: "Excos change every session. Roles and ledgers stay clean so next year’s team picks up right where you left off.",
    icon: Users,
  },
];

const FAQS = [
  {
    q: "What stops a student from editing their name onto a friend’s receipt?",
    a: "The image itself is never the proof. When an executive scans the QR code during clearance, their phone fetches the real name, matric/JAMB number, amount paid, and status straight from deptage’s database. An edited screenshot still opens the original friend’s record.",
  },
  {
    q: "How do class reps handle handout payments collected manually?",
    a: "A class rep creates a handout campaign (for example, Course Handout — ₦1,500). As students pay by cash or transfer, the rep enters their details and issues a verified handout receipt immediately, with an audit log showing who issued it and a toggle to mark the physical handout collected.",
  },
  {
    q: "Can 100-level students use deptage before getting matric numbers?",
    a: "Yes. Freshers can enter their JAMB registration number instead of a matric number so their faculty dues and handout receipts are valid from day one.",
  },
  {
    q: "What prevents two students from using the same real receipt?",
    a: "On the live verification page, executives can tap Mark Cleared (for dues) or Mark Handout Collected (for handouts). If the same QR code is presented again, deptage immediately flags when and by whom it was already used.",
  },
  {
    q: "Can multiple departments and faculties use the same platform?",
    a: "Yes. Every department workspace stores its own name, faculty, twin crests, address, signatories, fee amounts, and isolated receipt ledger scoped by department_id.",
  },
];

export function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [flippedCard, setFlippedCard] = useState<number | null>(null);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [joined, setJoined] = useState(false);

  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />

      {/* 1. HERO SECTION */}
      <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 px-[clamp(1rem,3vw,2.5rem)] overflow-hidden">
        <div className="mx-auto max-w-6xl text-center relative">
          {/* Top badge pill */}
          <div className="inline-flex items-center gap-2.5 rounded-full bg-white/85 backdrop-blur px-3.5 py-1.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_8px_24px_-12px_rgba(0,0,0,0.18)]">
            <span className="flex -space-x-1.5">
              <span className="h-5 w-5 rounded-md bg-[#508c87] ring-2 ring-white inline-flex items-center justify-center text-white">
                <FileCheck2 className="h-3 w-3" />
              </span>
              <span className="h-5 w-5 rounded-md bg-[#2e5de6] ring-2 ring-white inline-flex items-center justify-center text-white">
                <QrCode className="h-3 w-3" />
              </span>
              <span className="h-5 w-5 rounded-md bg-[#5b6cd6] ring-2 ring-white inline-flex items-center justify-center text-white">
                <BookOpen className="h-3 w-3" />
              </span>
            </span>
            <span className="text-[0.8rem] font-medium tracking-[-0.01em] text-neutral-700">
              Faculty Dues, Dept Dues, and Handouts
            </span>
          </div>

          {/* Hero H1 */}
          <h1 className="nd-display mt-8 text-[clamp(2.8rem,8.4vw,7.4rem)] text-[#0b0b0b]">
            Receipts that
            <br />
            hold up.
          </h1>

          {/* Subtitle */}
          <p className="mx-auto mt-6 max-w-xl text-[clamp(1rem,1.4vw,1.18rem)] leading-[1.5] text-neutral-600">
            Replace paper departmental dues, faculty slips, and class-rep handout
            books with QR-verified digital receipts checked online in seconds.
          </p>

          {/* Hero CTAs */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/dashboard" className="nd-pill">
              <span>See live receipt</span>
              <span className="nd-pill-dot">
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
            </Link>
            <Link href="/dashboard" className="nd-pill nd-pill--ghost">
              Open dashboard
            </Link>
          </div>

          {/* Micro trust note */}
          <p className="mt-6 text-[0.8rem] font-medium text-neutral-500">
            Online-only verification · Zero forged screenshots · Built for campus
            clearance
          </p>
        </div>

        {/* Floating Browser Mockup Strip (matching tekcify scrolled hero) */}
        <div className="mx-auto mt-16 md:mt-20 max-w-7xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-end">
          {[
            {
              url: "faculty.deptage.app",
              title: "Sample Receipt #0533",
              desc: "Twin crests, watermark & QR panel",
              rotate: "-rotate-2",
              badge: "VERIFIED",
              badgeColor: "#16a34a",
              href: "/dashboard",
            },
            {
              url: "verify.deptage.app",
              title: "Online QR Scanner",
              desc: "Real record fetched straight from DB",
              rotate: "rotate-1",
              badge: "LIVE CHECK",
              badgeColor: "#5a31b2",
              href: "/verify/lookup",
            },
            {
              url: "handouts.deptage.app",
              title: "Class Rep Ledger",
              desc: "Manual cash & transfer issuance",
              rotate: "-rotate-1",
              badge: "HANDOUTS",
              badgeColor: "#2e5de6",
              href: "/dashboard",
            },
            {
              url: "pay.deptage.app",
              title: "Student Dues Portal",
              desc: "Matric or 100L JAMB reg number",
              rotate: "rotate-2",
              badge: "₦4,000",
              badgeColor: "#508c87",
              href: "/pay",
            },
          ].map((frame) => (
            <Link
              key={frame.url}
              href={frame.href}
              className={`hm-frame block transition-transform duration-300 hover:rotate-0 hover:-translate-y-1.5 ${frame.rotate}`}
            >
              <div className="flex items-center gap-1.5 bg-[#f4f3f1] px-3 py-2 border-b border-black/5">
                <span className="h-2 w-2 rounded-full bg-black/15" />
                <span className="h-2 w-2 rounded-full bg-black/15" />
                <span className="h-2 w-2 rounded-full bg-black/15" />
                <span className="ml-2 truncate rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium text-neutral-500 border border-black/5">
                  {frame.url}
                </span>
              </div>
              <div className="p-4 bg-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0b0b0b]">
                    {frame.title}
                  </span>
                  <span
                    className="rounded px-1.5 py-0.5 text-[9px] font-bold tracking-[0.06em] text-white"
                    style={{ backgroundColor: frame.badgeColor }}
                  >
                    {frame.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-neutral-500">
                  {frame.desc}
                </p>
                <div className="mt-3 space-y-1.5">
                  <div className="h-2 w-full rounded bg-neutral-100" />
                  <div className="h-2 w-4/5 rounded bg-neutral-100" />
                  <div className="h-2 w-3/5 rounded bg-[#f4f1fb]" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 2. DARK EDITORIAL MANIFESTO & BELIEFS */}
      <section
        data-nd-theme="dark"
        className="on-dark bg-[#0a0914] text-white pt-20 pb-36 md:pt-32 md:pb-44 px-[clamp(1rem,3vw,2.5rem)]"
      >
        <div className="mx-auto max-w-7xl divide-y divide-white/10">
          {/* Manifesto Row 1 */}
          <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] pb-14 md:pb-20 items-end">
            <h2 className="nd-title text-[clamp(2.1rem,4.8vw,4.5rem)] leading-[1.04]">
              Replacing paper slips{" "}
              <span className="tt-mute">every student has to guard.</span>
            </h2>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="nd-title text-[clamp(2.2rem,4vw,3.4rem)] tabular-nums">
                  1 sec
                </p>
                <p className="mt-1 text-sm text-white/55">
                  Online QR verification time
                </p>
              </div>
              <div>
                <p className="nd-title text-[clamp(2.2rem,4vw,3.4rem)] tabular-nums">
                  100%
                </p>
                <p className="mt-1 text-sm text-white/55">
                  Server-verified ledger
                </p>
              </div>
            </div>
          </div>

          {/* Manifesto Row 2 */}
          <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] py-14 md:py-20 items-start">
            <h2 className="nd-title text-[clamp(2.1rem,4.8vw,4.5rem)] leading-[1.04]">
              We fixed the exact loophole{" "}
              <span className="tt-mute">screenshots create.</span>
            </h2>
            <div className="divide-y divide-white/10 border-t border-b border-white/10">
              {[
                {
                  name: "Faculty & Dept Dues",
                  sub: "Online checkout + automatic QR receipt",
                  href: "/pay",
                },
                {
                  name: "Class Rep Handouts",
                  sub: "Manual student entry for cash & transfers",
                  href: "/dashboard",
                },
                {
                  name: "Clearance Scanner",
                  sub: "Verify live & mark cleared once",
                  href: "/verify/lookup",
                },
              ].map((row) => (
                <Link
                  key={row.name}
                  href={row.href}
                  className="group flex items-center justify-between py-4 transition hover:bg-white/[0.03]"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{row.name}</p>
                    <p className="text-xs text-white/50">{row.sub}</p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-white/40 transition group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              ))}
            </div>
          </div>

          {/* Beliefs */}
          <dl className="pt-14 md:pt-20 space-y-10 md:space-y-12">
            {[
              {
                term: "Database over pixels.",
                desc: "Hidden text inside an image never stops Photoshop or Canva. Making the verification URL pull live data from deptage makes edited images useless.",
              },
              {
                term: "Built for how campus runs.",
                desc: "Some dues are paid online. Handouts are often paid cash in class. deptage handles both cleanly inside one searchable department ledger.",
              },
              {
                term: "Isolated by department.",
                desc: "Every faculty or departmental workspace has its own crests, signatories, fee schedule, and receipt numbering—no crossed records.",
              },
            ].map((b) => (
              <div
                key={b.term}
                className="grid gap-4 md:grid-cols-[1.4fr_1fr] items-baseline"
              >
                <dt className="nd-title text-[clamp(1.9rem,3.8vw,3.5rem)] leading-[1.04]">
                  {b.term}
                </dt>
                <dd className="text-[0.95rem] md:text-base leading-[1.6] text-white/60">
                  {b.desc}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 3. ROUNDED PAPER SHEET: MARQUEE + STACKED FLAGSHIP CARDS */}
      <section
        id="features"
        className="relative -mt-16 rounded-t-[2.5rem] md:rounded-t-[3.5rem] bg-[#efefef] pt-16 pb-20 md:pt-24 md:pb-32 px-[clamp(1rem,3vw,2.5rem)]"
      >
        {/* Marquee */}
        <div className="mx-auto max-w-6xl text-center">
          <p className="nd-eyebrow text-neutral-500">
            Built for associations, faculties, and class reps.
          </p>
        </div>
        <div className="nd-marquee-wrap mt-7 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          <div className="nd-marquee-track gap-12 items-center">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
              <span
                key={`${item}-${i}`}
                className="text-sm md:text-base font-semibold tracking-[0.06em] text-neutral-400 transition-colors hover:text-[#0b0b0b] whitespace-nowrap"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Section Header */}
        <div className="mx-auto mt-20 md:mt-28 max-w-6xl flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2 className="nd-display text-[clamp(3rem,9vw,8.5rem)]">
            <span className="tt-mute">What’s</span> live{" "}
            <span className="tt-mute">today.</span>
          </h2>
          <p className="max-w-xs text-[0.95rem] leading-[1.55] text-neutral-600 md:pb-2">
            Three tightly connected modules that cover dues collection, instant
            clearance scanning, and manual handout tracking.
          </p>
        </div>

        {/* 3 Sticky Stacked Flagship Cards */}
        <div className="mx-auto mt-14 md:mt-20 max-w-7xl space-y-8">
          {FLAGSHIP_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <article
                key={card.id}
                className="md:sticky"
                style={{ top: `calc(8vh + ${idx * 24}px)` }}
              >
                <div
                  className="ps-card nd-grain grid gap-10 p-7 sm:p-10 md:p-12 md:grid-cols-[1.05fr_1fr] items-center min-h-[min(78svh,680px)] text-white"
                  style={{ backgroundColor: card.color }}
                >
                  <div className="relative z-10 flex flex-col">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                      <Icon className="h-5 w-5 text-white" />
                    </span>

                    <h3 className="nd-title mt-6 text-[clamp(2.2rem,4.6vw,4rem)]">
                      {card.title}
                    </h3>
                    <p className="mt-3 text-base md:text-lg font-medium text-white/90">
                      {card.tagline}
                    </p>
                    <p className="mt-3 max-w-lg text-[0.95rem] leading-[1.6] text-white/75">
                      {card.description}
                    </p>

                    <ul className="mt-7 divide-y divide-white/15 border-t border-white/15">
                      {card.specs.map((spec) => (
                        <li
                          key={spec}
                          className="flex items-center gap-3 py-3 text-sm text-white/90"
                        >
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#0b0b0b]">
                            <Check className="h-3 w-3" strokeWidth={2.8} />
                          </span>
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-8">
                      <Link
                        href={card.href}
                        className="nd-pill nd-pill--light"
                      >
                        <span>{card.cta}</span>
                        <span className="nd-pill-dot">
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            strokeWidth={2.2}
                          />
                        </span>
                      </Link>
                    </div>
                  </div>

                  {/* Right visual mockup card */}
                  <div className="relative z-10 flex items-center justify-center">
                    <div className="w-full max-w-[360px] rounded-2xl bg-white text-[#0f172a] p-6 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.45)] -rotate-3 transition-transform duration-500 hover:rotate-0">
                      <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-neutral-400">
                            deptage live preview
                          </p>
                          <p className="text-sm font-bold text-[#0f2b5b]">
                            {card.title}
                          </p>
                        </div>
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: card.color }}
                        >
                          ONLINE
                        </span>
                      </div>
                      <div className="mt-5 flex flex-col items-center py-6 rounded-xl bg-neutral-50 border border-dashed border-neutral-300">
                        <Icon
                          className="h-14 w-14"
                          style={{ color: card.color }}
                          strokeWidth={1.6}
                        />
                        <p className="mt-3 font-mono text-xs font-semibold text-neutral-700">
                          RCP-26-0533
                        </p>
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Amaka Okafor · 200 Level
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-[11px] text-neutral-500">
                        <span>Session 26/27</span>
                        <span className="font-semibold text-[#0b0b0b]">
                          {card.cta} →
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. SMALLER TOOLS BENTO GRID */}
      <section className="py-20 md:py-32 px-[clamp(1rem,3vw,2.5rem)]">
        <div className="mx-auto max-w-6xl flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 className="nd-title text-[clamp(2.6rem,6vw,5.4rem)]">
            <span className="tt-mute">More built</span> in.
          </h2>
          <p className="max-w-xs text-[0.95rem] leading-[1.55] text-neutral-600">
            The small details that save hours during faculty clearance week.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOL_CARDS.map((tool, i) => {
            const Icon = tool.icon;
            const tilt =
              i === 0 ? "-rotate-3" : i === 1 ? "rotate-2" : "-rotate-2";
            return (
              <Link
                key={tool.title}
                href={tool.href}
                className="nd-surface-card group overflow-hidden flex flex-col"
              >
                <div
                  className="flex h-52 items-center justify-center p-6"
                  style={{
                    backgroundColor: `color-mix(in oklab, ${tool.color} 10%, white)`,
                  }}
                >
                  <div
                    className={`flex h-28 w-24 flex-col items-center justify-center rounded-2xl bg-white shadow-[0_18px_40px_-18px_rgba(0,0,0,0.28)] border border-black/5 transition-transform duration-300 group-hover:rotate-0 group-hover:-translate-y-1 ${tilt}`}
                  >
                    <Icon
                      className="h-9 w-9"
                      style={{ color: tool.color }}
                      strokeWidth={1.7}
                    />
                    <span className="mt-2 font-mono text-[9px] text-neutral-400">
                      DEPTAGE
                    </span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-semibold tracking-[-0.025em]">
                    {tool.title}
                  </h3>
                  <p className="mt-2 text-sm leading-[1.55] text-neutral-600 flex-1">
                    {tool.description}
                  </p>
                  <p className="mt-4 text-xs font-medium text-neutral-400">
                    {tool.meta}
                  </p>
                  <div className="mt-4 pt-4 border-t border-black/8 flex items-center justify-between">
                    <span className="text-xs font-medium text-neutral-700">
                      {tool.domain}
                    </span>
                    <span
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-white transition-transform group-hover:translate-x-0.5"
                      style={{ backgroundColor: tool.color }}
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 5. HOW DEPTAGE BUILDS — 4 FLIPPABLE PLAYING CARDS */}
      <section className="py-20 md:py-32 px-[clamp(1rem,3vw,2.5rem)]">
        <div className="mx-auto max-w-6xl text-center">
          <h2 className="nd-display text-[clamp(2.6rem,7vw,6.5rem)]">
            <span className="tt-mute">How</span> deptage{" "}
            <span className="tt-mute">works.</span>
          </h2>
          <p className="mt-4 text-[0.98rem] text-neutral-600">
            Four rules every receipt follows before it reaches a student. Hover
            or tap a card to flip it.
          </p>
        </div>

        <div className="mx-auto mt-14 grid max-w-6xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PRINCIPLES.map((card, i) => {
            const Icon = card.icon;
            const isFlipped = flippedCard === i;
            return (
              <div
                key={card.num}
                className="pc-scene"
                onClick={() => setFlippedCard(isFlipped ? null : i)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setFlippedCard(isFlipped ? null : i);
                  }
                }}
                aria-label={`Principle ${card.num}: ${card.title}`}
              >
                <div className={`pc-card ${isFlipped ? "is-flipped" : ""}`}>
                  {/* Card Back */}
                  <div className="pc-face nd-back flex flex-col justify-between p-6 text-white shadow-[0_24px_48px_-24px_rgba(0,0,0,0.45)]">
                    <div className="flex items-center justify-between text-xs font-mono text-white/50">
                      <span>DEPTAGE</span>
                      <span>{card.num}</span>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-semibold tracking-[-0.03em]">
                        Rule {card.num}
                      </p>
                      <p className="mt-1 text-xs text-white/45">
                        Hover or tap to reveal
                      </p>
                    </div>
                    <div className="flex justify-end">
                      <Icon className="h-5 w-5 text-white/40" />
                    </div>
                  </div>

                  {/* Card Front */}
                  <div
                    className="pc-face pc-front nd-grain flex flex-col justify-between p-6 text-[#0b0b0b] shadow-[0_24px_48px_-24px_rgba(0,0,0,0.28)]"
                    style={{ backgroundColor: card.color }}
                  >
                    <div className="flex items-center justify-between">
                      <Icon className="h-6 w-6" strokeWidth={1.8} />
                      <span className="font-mono text-xs font-semibold opacity-60">
                        {card.num}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-2xl font-semibold tracking-[-0.03em] leading-[1.08]">
                        {card.title}
                      </h3>
                      <p className="mt-3 text-sm leading-[1.5] text-black/75">
                        {card.body}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. TESTIMONIAL & STATS */}
      <section className="py-20 md:py-32 px-[clamp(1rem,3vw,2.5rem)]">
        <div className="mx-auto max-w-6xl">
          <h2 className="nd-title text-[clamp(2.6rem,6vw,5.4rem)]">
            In their words.
          </h2>

          <div className="nd-surface-card mt-10 p-8 sm:p-12">
            <blockquote className="text-[clamp(1.5rem,3.4vw,2.8rem)] font-medium leading-[1.16] tracking-[-0.025em] text-[#0b0b0b]">
              “Clearance used to take two days of squinting at handwritten
              receipt books. Now we scan the QR code, confirm the name and
              matric number, and tap cleared.”
            </blockquote>
            <div className="mt-8 pt-6 border-t border-black/8 flex items-center gap-3.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#5a31b2] text-white">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[#0b0b0b]">
                  Financial Secretary
                </p>
                <p className="text-xs text-neutral-500">
                  Faculty Students Association · Multi-Campus
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-12 border-t border-black/10 grid gap-8 sm:grid-cols-2">
            <div>
              <p className="nd-display text-[clamp(3rem,6vw,5rem)] tabular-nums">
                100%
              </p>
              <p className="mt-2 text-sm text-neutral-600">
                QR codes linked straight to the live department ledger
              </p>
            </div>
            <div>
              <p className="nd-display text-[clamp(3rem,6vw,5rem)] tabular-nums">
                2-in-1
              </p>
              <p className="mt-2 text-sm text-neutral-600">
                Dues checkout plus manual class-rep handout receipts
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. STICKY SPLIT FAQ */}
      <section className="py-24 md:py-36 px-[clamp(1rem,3vw,2.5rem)]">
        <div className="mx-auto max-w-6xl grid gap-12 md:grid-cols-[1fr_1.35fr] items-start">
          <div className="md:sticky md:top-28">
            <h2 className="nd-title text-[clamp(2.4rem,5vw,4.6rem)]">
              Questions,{" "}
              <span className="tt-mute">answered plainly.</span>
            </h2>
            <p className="mt-5 text-[0.95rem] text-neutral-600">
              Setting up a faculty or department? Reach out at{" "}
              <a
                href="mailto:hello@deptage.app"
                className="font-medium text-[#0b0b0b] underline decoration-black/25 underline-offset-4 hover:decoration-[#5a31b2]"
              >
                hello@deptage.app
              </a>
              .
            </p>
            <div className="mt-8">
              <span className="nd-sticker">No fake slips in the queue</span>
            </div>
          </div>

          <div className="border-t border-black/10">
            {FAQS.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div key={item.q} className="border-b border-black/10">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="group flex w-full items-center justify-between gap-4 py-6 text-left cursor-pointer"
                  >
                    <span className="text-base md:text-lg font-medium tracking-[-0.015em] transition-transform duration-200 group-hover:translate-x-1.5">
                      {item.q}
                    </span>
                    <span
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0b0b0b] shadow-xs transition-transform duration-300 ${
                        isOpen ? "rotate-[135deg]" : "rotate-0"
                      }`}
                    >
                      <Plus className="h-4 w-4" strokeWidth={2} />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="pb-6 pr-12 text-[0.95rem] leading-[1.6] text-neutral-600">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. PURE BLACK FOOTER */}
      <footer data-nd-theme="dark" className="on-dark bg-black text-white">
        {/* Interactive-style CTA Stage */}
        <div className="fc-stage px-[clamp(1rem,3vw,2.5rem)] pt-28 pb-24 md:pt-36 md:pb-28 text-center">
          <div className="mx-auto max-w-5xl">
            <h2 className="nd-display text-[clamp(3rem,9vw,8.6rem)]">
              Ready to ditch{" "}
              <span className="tt-mute">paper slips?</span>
            </h2>
            <p className="mx-auto mt-6 max-w-lg text-[0.98rem] text-white/60">
              Launch your department workspace, issue verifiable QR receipts,
              and track handout collections in one place.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Link href="/dashboard" className="nd-pill nd-pill--light">
                <span>Open dashboard</span>
                <span className="nd-pill-dot">
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              </Link>
              <a
                href="mailto:hello@deptage.app"
                className="nd-pill nd-pill--outline-dark"
              >
                <span>hello@deptage.app</span>
                <span className="nd-pill-dot">
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Main Footer Grid */}
        <div className="mx-auto max-w-7xl border-t border-white/10 px-[clamp(1rem,3vw,2.5rem)] py-16 md:py-20 grid gap-12 md:grid-cols-[1.2fr_2fr]">
          <div>
            <BrandLogo theme="dark" />
            <p className="mt-4 max-w-xs text-sm leading-[1.6] text-white/55">
              Online-verified digital receipts for university dues and class-rep
              handout payments.
            </p>
            <p className="mt-6 text-xs text-white/45">
              Get updates when new university features ship.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (newsletterEmail.trim()) setJoined(true);
              }}
              className="mt-3 flex max-w-sm items-center rounded-full bg-white/10 p-1.5 ring-1 ring-white/15"
            >
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 bg-transparent px-3.5 text-sm text-white placeholder:text-white/40 outline-none"
                aria-label="Email address"
              />
              <button
                type="submit"
                className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#0b0b0b] transition hover:bg-neutral-200 cursor-pointer"
              >
                {joined ? "Joined ✓" : "Join"}
              </button>
            </form>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
            {[
              {
                heading: "PRODUCT",
                links: [
                  { label: "Dues Receipts", href: "/dashboard" },
                  { label: "QR Verifier", href: "/verify/lookup" },
                  { label: "Handout Ledger", href: "/dashboard" },
                  { label: "Pay Dues", href: "/pay" },
                ],
              },
              {
                heading: "WORKSPACES",
                links: [
                  { label: "Faculty Due Demo", href: "/dashboard" },
                  { label: "Handout Demo", href: "/dashboard" },
                  { label: "100L JAMB Demo", href: "/dashboard" },
                ],
              },
              {
                heading: "RESOURCES",
                links: [
                  { label: "How it works", href: "/#features" },
                  { label: "Verify Receipt", href: "/verify/lookup" },
                  { label: "Support", href: "mailto:hello@deptage.app" },
                ],
              },
              {
                heading: "LEGAL",
                links: [
                  { label: "Privacy", href: "/" },
                  { label: "Terms", href: "/" },
                  { label: "Security", href: "/#features" },
                ],
              },
            ].map((col) => (
              <div key={col.heading}>
                <p className="text-[11px] font-medium tracking-[0.06em] text-white/40 uppercase">
                  {col.heading}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-white/75 transition hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Oversized Lowercase Wordmark */}
        <div className="mx-auto max-w-[1440px] px-[clamp(1rem,3vw,2.5rem)] pt-4 pb-8 overflow-hidden">
          <p
            className="select-none text-center font-semibold tracking-[-0.065em] leading-[0.82] text-white text-[clamp(4.5rem,23vw,21rem)]"
            aria-hidden="true"
          >
            deptage
          </p>
        </div>

        {/* Legal Bar */}
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row items-center justify-between px-[clamp(1rem,3vw,2.5rem)] py-6 text-xs text-white/45">
            <p>© 2026 deptage. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <span>Online QR-verified university receipts</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
