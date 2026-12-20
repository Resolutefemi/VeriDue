"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  ImagePlus,
  Link2,
  LogOut,
  Menu,
  Plus,
  QrCode,
  ReceiptText,
  Search,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandMark";
import { AdminTour } from "@/components/AdminTour";
import { StudentPortal } from "@/components/StudentPortal";
import {
  InstitutionPicker,
  type InstitutionOption,
} from "@/components/InstitutionPicker";
import { formatNaira, paymentMethodLabel } from "@/lib/format";

interface WorkspaceInfo {
  role: string;
  department: {
    id: string;
    name: string;
    shortName: string;
    receiptHeader: string;
    logoUrl: string | null;
  };
  faculty: { id: string; name: string; logoUrl: string | null };
  school: { id: string; name: string; shortName: string; logoUrl: string | null };
}

interface CampaignRow {
  id: string;
  slug: string;
  category: string;
  badgeLabel: string;
  courseCode: string | null;
  title: string;
  amount: string;
  session: string;
  level: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

interface SubmissionRow {
  id: string;
  studentName: string;
  studentId: string;
  studentIdType: string;
  deptCode: string;
  level: string;
  campaignTitle: string;
  campaignAmount: number;
  campaignCategory: string;
  campaignCourseCode: string | null;
  proofUrl: string | null;
  transferReference: string | null;
  duplicateFlag: boolean;
  aiVerdict: string;
  status: string;
  aiScan: {
    amountDetected: number | null;
    senderName: string | null;
    recipientName: string | null;
    recipientAccount: string | null;
    bankName: string | null;
    transferReference: string | null;
    summary: string;
    confidence: number;
  } | null;
  createdAt: string;
}

interface ReceiptRow {
  code: string;
  studentName: string;
  studentId: string;
  studentIdType: string;
  purpose: string;
  amount: number;
  paymentMethod: string;
  status: string;
}

const VERDICT_STYLE: Record<string, string> = {
  LIKELY_VALID: "bg-emerald-100 text-emerald-800",
  NEEDS_REVIEW: "bg-amber-100 text-amber-800",
  MISMATCH: "bg-red-100 text-red-700",
};

const STATUS_STYLE: Record<string, string> = {
  VERIFIED: "bg-emerald-100 text-emerald-800",
  CLEARED: "bg-[#f4f1fb] text-[#5a31b2]",
  COLLECTED: "bg-teal-100 text-teal-800",
  VOIDED: "bg-red-100 text-red-700",
};

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{
    fullName: string;
    email: string;
    defaultRole?: string;
  } | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceInfo[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [tab, setTab] = useState<"queue" | "campaigns" | "ledger" | "logos">(
    "queue"
  );

  const [campaigns, setCampaigns] = useState<CampaignRow[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRow[]>([]);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [logoStatus, setLogoStatus] = useState<string | null>(null);

  // Create campaign form
  const [cat, setCat] = useState<"faculty_due" | "departmental_due" | "handout">(
    "handout"
  );
  const [courseCode, setCourseCode] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState(1500);
  const [level, setLevel] = useState("All Levels");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");

  // Manual cash receipt form
  const [cashCampaignId, setCashCampaignId] = useState("");
  const [cashName, setCashName] = useState("");
  const [cashIdType, setCashIdType] = useState<"Matric" | "JAMB">("Matric");
  const [cashId, setCashId] = useState("");
  const [cashLevel, setCashLevel] = useState("200 Level");
  const [cashDeptCode, setCashDeptCode] = useState("");

  // In-app workspace setup (for newly registered users with no workspace yet)
  const [selectedSchool, setSelectedSchool] = useState<InstitutionOption | null>(null);
  const [wsRole, setWsRole] = useState<
    "student" | "class_rep" | "exco" | "admin"
  >("student");
  const [wsFaculty, setWsFaculty] = useState("");
  const [wsDept, setWsDept] = useState("");
  const [wsAddress, setWsAddress] = useState("");
  const [wsHeader, setWsHeader] = useState("");
  const [wsError, setWsError] = useState<string | null>(null);
  const [wsSubmitting, setWsSubmitting] = useState(false);
  const [forceWorkspaceSetup, setForceWorkspaceSetup] = useState(false);
  const [viewAsStudent, setViewAsStudent] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const activeWs = workspaces[activeIdx] ?? null;

  const refreshMe = async () => {
    const res = await fetch("/api/auth/me");
    const json = (await res.json()) as {
      user: { fullName: string; email: string; defaultRole?: string } | null;
      workspaces: WorkspaceInfo[];
    };
    setUser(json.user);
    if (
      json.user?.defaultRole === "admin" ||
      json.user?.defaultRole === "exco" ||
      json.user?.defaultRole === "class_rep" ||
      json.user?.defaultRole === "student"
    ) {
      setWsRole(json.user.defaultRole);
    }
    setWorkspaces(json.workspaces || []);
    setLoading(false);
  };

  const refreshData = async (deptId: string) => {
    const [cRes, sRes, rRes] = await Promise.all([
      fetch(`/api/campaigns?departmentId=${deptId}`),
      fetch(`/api/submissions?departmentId=${deptId}`),
      fetch(`/api/receipts?departmentId=${deptId}`),
    ]);
    if (cRes.ok) {
      const cJson = (await cRes.json()) as { campaigns: CampaignRow[] };
      setCampaigns(cJson.campaigns);
      if (cJson.campaigns[0] && !cashCampaignId) {
        setCashCampaignId(cJson.campaigns[0].id);
      }
    }
    if (sRes.ok) {
      const sJson = (await sRes.json()) as { submissions: SubmissionRow[] };
      setSubmissions(sJson.submissions);
    }
    if (rRes.ok) {
      const rJson = (await rRes.json()) as { receipts: ReceiptRow[] };
      setReceipts(rJson.receipts);
    }
  };

  useEffect(() => {
    refreshMe();
  }, []);

  useEffect(() => {
    if (activeWs) {
      refreshData(activeWs.department.id);
      const tourKey = `deptage_tour_done_${activeWs.department.id}`;
      try {
        if (!window.localStorage.getItem(tourKey)) {
          setTourOpen(true);
        }
      } catch {
        // ignore storage errors
      }
    }
  }, [activeWs?.department.id]);

  const closeTour = () => {
    setTourOpen(false);
    if (activeWs) {
      try {
        window.localStorage.setItem(
          `deptage_tour_done_${activeWs.department.id}`,
          "1"
        );
      } catch {
        // ignore
      }
    }
  };

  const filteredReceipts = useMemo(() => {
    if (!search.trim()) return receipts;
    const q = search.toLowerCase();
    return receipts.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q) ||
        r.purpose.toLowerCase().includes(q)
    );
  }, [receipts, search]);

  const pendingSubmissions = submissions.filter((s) => s.status === "PENDING");

  const handleReview = async (id: string, decision: "APPROVE" | "REJECT") => {
    if (!activeWs) return;
    setBusyId(id);
    const res = await fetch(`/api/submissions/${id}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision }),
    });
    setBusyId(null);
    if (res.ok) refreshData(activeWs.department.id);
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWs) return;
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        departmentId: activeWs.department.id,
        category: cat,
        courseCode,
        title,
        amount,
        level,
        bankName,
        accountNumber,
        accountName,
      }),
    });
    if (res.ok) {
      setCourseCode("");
      setTitle("");
      setBankName("");
      setAccountNumber("");
      setAccountName("");
      setToast("Payment link created! Share it with your students.");
      setTimeout(() => setToast(null), 3500);
      refreshData(activeWs.department.id);
    }
  };

  const handleManualCash = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWs || !cashCampaignId) return;
    const res = await fetch("/api/receipts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: cashCampaignId,
        studentName: cashName,
        studentId: cashId,
        studentIdType: cashIdType,
        deptCode: cashDeptCode || activeWs.department.shortName,
        level: cashLevel,
        paymentMethod: "cash",
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { receipt?: { code?: string } };
      setCashName("");
      setCashId("");
      setToast(
        json.receipt?.code
          ? `Cash receipt ${json.receipt.code} issued!`
          : "Cash receipt issued!"
      );
      setTimeout(() => setToast(null), 3500);
      refreshData(activeWs.department.id);
    }
  };

  const handleLogoUpload = async (
    targetType: "school" | "faculty" | "department",
    file: File
  ) => {
    if (!activeWs) return;
    setLogoStatus(`Extracting & uploading ${targetType} logo to R2...`);
    const formData = new FormData();
    formData.append("targetType", targetType);
    formData.append("departmentId", activeWs.department.id);
    formData.append("file", file);

    const res = await fetch("/api/logos/process", {
      method: "POST",
      body: formData,
    });
    if (res.ok) {
      setLogoStatus(`Updated ${targetType} logo successfully!`);
      await refreshMe();
    } else {
      const json = (await res.json()) as { error?: string };
      setLogoStatus(json.error || "Logo upload failed.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#efefef]">
        <Navbar />
        <div className="mx-auto max-w-6xl pt-28 px-6">
          <div className="h-64 rounded-3xl bg-white/70 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
        <Navbar />
        <main className="mx-auto max-w-xl px-6 pt-32 pb-20 text-center">
          <div className="nd-surface-card p-10">
            <h1 className="nd-title text-3xl">Sign in to manage receipts</h1>
            <p className="mt-3 text-sm text-neutral-600">
              Sign in or create an account to set up your school, faculty, and
              department workspace.
            </p>
            <div className="mt-7 flex justify-center gap-3">
              <Link href="/auth" className="nd-pill px-6 py-3">
                <span>Create account / Log in</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (viewAsStudent) {
    return (
      <StudentPortal
        fullName={user.fullName}
        email={user.email}
        onSwitchToWorkspaceSetup={() => setViewAsStudent(false)}
      />
    );
  }

  if (!activeWs) {
    if (wsRole === "student" && !forceWorkspaceSetup) {
      return (
        <StudentPortal
          fullName={user.fullName}
          email={user.email}
          onSwitchToWorkspaceSetup={() => {
            setWsRole("class_rep");
            setForceWorkspaceSetup(true);
          }}
        />
      );
    }

    const handleCreateWorkspace = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedSchool) {
        setWsError("Please select your institution from the list.");
        return;
      }
      setWsError(null);
      setWsSubmitting(true);
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: wsRole,
          schoolName: selectedSchool.name,
          schoolShortName: selectedSchool.short,
          schoolAddress:
            wsAddress.trim() ||
            `${selectedSchool.name}, ${selectedSchool.state} State, Nigeria`,
          facultyName: wsFaculty,
          departmentName: wsDept,
          receiptHeader: wsHeader || wsDept,
          chapterLabel: `${selectedSchool.short} CHAPTER`,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setWsError(json.error || "Could not create workspace.");
        setWsSubmitting(false);
        return;
      }
      await refreshMe();
      setWsSubmitting(false);
    };

    return (
      <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
        <Navbar />
        <main className="mx-auto max-w-2xl px-[clamp(1rem,3vw,2.5rem)] pt-28 pb-20">
          <div className="mb-7">
            <p className="nd-eyebrow text-[#5a31b2]">
              Welcome, {user.fullName}
            </p>
            <h1 className="nd-title mt-2 text-[clamp(2.1rem,4.8vw,3.3rem)]">
              Set up your department.
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              Pick from all 1,100+ tertiary institutions and add your faculty
              and department to start issuing verifiable receipts.
            </p>
          </div>

          <form
            onSubmit={handleCreateWorkspace}
            className="nd-surface-card p-6 sm:p-8 space-y-5"
          >
            {wsError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
                {wsError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Your Role
              </label>
              <select
                value={wsRole}
                onChange={(e) =>
                  setWsRole(
                    e.target.value as
                      | "student"
                      | "class_rep"
                      | "exco"
                      | "admin"
                  )
                }
                className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
              >
                <option value="student">Student</option>
                <option value="class_rep">Class Representative</option>
                <option value="exco">Department / Faculty Exco</option>
                <option value="admin">Admin / Financial Secretary</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Institution (University / Polytechnic / College)
              </label>
              <InstitutionPicker
                value={selectedSchool}
                onSelect={(inst) => {
                  setSelectedSchool(inst);
                  if (!wsAddress) {
                    setWsAddress(`${inst.name}, ${inst.state} State, Nigeria`);
                  }
                }}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Faculty / School
                </label>
                <input
                  type="text"
                  required
                  value={wsFaculty}
                  onChange={(e) => setWsFaculty(e.target.value)}
                  placeholder="e.g. Faculty of Engineering"
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Department / Association
                </label>
                <input
                  type="text"
                  required
                  value={wsDept}
                  onChange={(e) => setWsDept(e.target.value)}
                  placeholder="e.g. Civil Engineering"
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Receipt Header Title (optional)
              </label>
              <input
                type="text"
                value={wsHeader}
                onChange={(e) => setWsHeader(e.target.value)}
                placeholder="Defaults to your department/association name"
                className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Campus Address (printed on receipts)
              </label>
              <input
                type="text"
                value={wsAddress}
                onChange={(e) => setWsAddress(e.target.value)}
                placeholder="Auto-filled from your selected institution"
                className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/auth/logout", { method: "POST" });
                  router.push("/auth");
                }}
                className="text-xs font-medium text-neutral-500 hover:text-[#0b0b0b] cursor-pointer"
              >
                Sign out
              </button>
              <button
                type="submit"
                disabled={wsSubmitting}
                className="nd-pill px-6 py-3"
              >
                <span>
                  {wsSubmitting ? "Creating workspace..." : "Launch workspace"}
                </span>
              </button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  const menuItems: Array<{
    id: "queue" | "campaigns" | "ledger" | "logos";
    label: string;
    count?: number;
    icon: typeof Sparkles;
  }> = [
    {
      id: "queue",
      label: "Review Queue",
      count: pendingSubmissions.length,
      icon: Sparkles,
    },
    {
      id: "campaigns",
      label: "Dues & Handouts",
      count: campaigns.length,
      icon: Link2,
    },
    {
      id: "ledger",
      label: "Issued Receipts",
      count: receipts.length,
      icon: ReceiptText,
    },
    {
      id: "logos",
      label: "Logos & Branding",
      icon: ImagePlus,
    },
  ];

  const activeLabel =
    menuItems.find((m) => m.id === tab)?.label ?? "Review Queue";

  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      {/* Dedicated Signed-In Header: deptage logo = Menu, Right pill = Verify */}
      <header className="fixed inset-x-0 top-0 z-50 h-16 bg-[#efefef]/90 backdrop-blur-md border-b border-black/6">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-[clamp(1rem,3vw,2.5rem)]">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open workspace menu"
            className="inline-flex items-center gap-2 rounded-full py-1.5 pl-1 pr-2.5 hover:bg-black/5 transition cursor-pointer"
          >
            <Menu className="h-4 w-4 text-neutral-600" />
            <BrandLogo />
          </button>

          <Link href="/verify/lookup" className="nd-pill nd-pill--sm">
            <span>Verify</span>
            <span className="nd-pill-dot">
              <QrCode className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
          </Link>
        </div>
      </header>

      {/* Slide-Over Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-[70] flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 flex w-[290px] max-w-[85vw] flex-col justify-between bg-white p-5 shadow-2xl"
            aria-label="Workspace navigation"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-black/8">
                <BrandLogo />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/5 hover:bg-black/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 rounded-2xl bg-[#f4f1fb] p-3.5">
                <p className="text-xs font-bold text-[#0b0b0b] truncate">
                  {activeWs.department.name}
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-600 truncate">
                  {activeWs.school.shortName} · {activeWs.faculty.name}
                </p>
                <p className="mt-2 text-[11px] font-medium text-[#5a31b2]">
                  {user.fullName} ({activeWs.role})
                </p>
              </div>

              {workspaces.length > 1 && (
                <select
                  value={activeIdx}
                  onChange={(e) => {
                    setActiveIdx(Number(e.target.value));
                    setMenuOpen(false);
                  }}
                  aria-label="Switch workspace"
                  className="mt-3 w-full rounded-xl bg-neutral-100 px-3 py-2 text-xs font-medium outline-none"
                >
                  {workspaces.map((w, i) => (
                    <option key={w.department.id} value={i}>
                      {w.department.name}
                    </option>
                  ))}
                </select>
              )}

              <nav className="mt-5 space-y-1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition cursor-pointer ${
                        active
                          ? "bg-[#5a31b2] text-white"
                          : "text-neutral-700 hover:bg-black/5"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="h-4 w-4" />
                        {item.label}
                      </span>
                      {typeof item.count === "number" && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-black/6 text-neutral-600"
                          }`}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-5 pt-4 border-t border-black/8 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setViewAsStudent(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-black/5 cursor-pointer"
                >
                  <ReceiptText className="h-4 w-4 text-[#5a31b2]" />
                  Student Wallet
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setTourOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-black/5 cursor-pointer"
                >
                  <HelpCircle className="h-4 w-4 text-[#5a31b2]" />
                  Quick tour
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                router.push("/auth");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-black/5 py-2.5 text-xs font-semibold text-[#0b0b0b] hover:bg-red-50 hover:text-red-700 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Log out
            </button>
          </aside>
        </div>
      )}

      {/* Guided Admin Onboarding Tour */}
      <AdminTour
        open={tourOpen}
        onClose={closeTour}
        onJumpToTab={(t) => setTab(t)}
      />

      <main className="mx-auto max-w-7xl px-[clamp(1rem,3vw,2.5rem)] pt-24 pb-20">
        {/* Clean Page Header */}
        <div className="flex flex-col gap-1">
          <p className="nd-eyebrow text-[#5a31b2]">
            {activeWs.school.name} · {activeWs.faculty.name}
          </p>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="nd-title mt-1 text-[clamp(2rem,4.5vw,3.3rem)]">
              {activeWs.department.name}
            </h1>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-neutral-600 ring-1 ring-black/8">
              {activeLabel}
            </span>
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            Signed in as {user.fullName} ({activeWs.role})
          </p>
        </div>

        {toast && (
          <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800">
            {toast}
          </div>
        )}

        {/* TAB 1: GEMINI REVIEW QUEUE */}
        {tab === "queue" && (
          <section className="mt-8 space-y-4">
            {submissions.length === 0 ? (
              <div className="nd-surface-card p-10 text-center">
                <Sparkles className="mx-auto h-7 w-7 text-[#5a31b2]" />
                <h2 className="mt-3 text-lg font-semibold">
                  No payment proofs submitted yet
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Create a faculty due, departmental due, or handout link and
                  share it with students. Every uploaded receipt is
                  automatically pre-checked here.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("campaigns")}
                  className="mt-5 rounded-full bg-[#5a31b2] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Create payment link
                </button>
              </div>
            ) : (
              submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="nd-surface-card p-5 sm:p-6 grid gap-5 md:grid-cols-[200px_1fr]"
                >
                  <a
                    href={sub.proofUrl || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-xl border border-black/10 bg-neutral-100 h-52 md:h-auto"
                  >
                    {sub.proofUrl ? (
                      <img
                        src={sub.proofUrl}
                        alt={`Proof from ${sub.studentName}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                        No image
                      </div>
                    )}
                  </a>

                  <div className="flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-[0.04em] ${
                            VERDICT_STYLE[sub.aiVerdict] ||
                            "bg-neutral-100 text-neutral-700"
                          }`}
                        >
                          AI: {sub.aiVerdict.replace("_", " ")}
                        </span>
                        {sub.duplicateFlag && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                            <AlertTriangle className="h-3 w-3" />
                            DUPLICATE REF
                          </span>
                        )}
                        <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[10px] font-semibold">
                          {sub.status}
                        </span>
                      </div>

                      <h3 className="mt-3 text-xl font-semibold">
                        {sub.studentName}
                      </h3>
                      <p className="text-xs font-mono text-neutral-500">
                        {sub.studentIdType}: {sub.studentId} · {sub.level} ·{" "}
                        {sub.campaignCourseCode
                          ? `${sub.campaignCourseCode} — `
                          : ""}
                        {sub.campaignTitle} ({formatNaira(sub.campaignAmount)})
                      </p>

                      {sub.aiScan && (
                        <div className="mt-3 rounded-xl bg-neutral-50 border border-black/8 p-3.5 text-xs space-y-1">
                          <p className="font-medium text-[#0b0b0b]">
                            {sub.aiScan.summary}
                          </p>
                          <p className="text-neutral-600">
                            Detected:{" "}
                            <span className="font-semibold">
                              {sub.aiScan.amountDetected != null
                                ? formatNaira(sub.aiScan.amountDetected)
                                : "—"}
                            </span>{" "}
                            · Ref:{" "}
                            <span className="font-mono">
                              {sub.aiScan.transferReference || "—"}
                            </span>{" "}
                            · To:{" "}
                            <span>{sub.aiScan.recipientName || "—"}</span>
                          </p>
                        </div>
                      )}
                    </div>

                    {sub.status === "PENDING" && (
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={busyId === sub.id}
                          onClick={() => handleReview(sub.id, "APPROVE")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve & Issue QR Receipt
                        </button>
                        <button
                          type="button"
                          disabled={busyId === sub.id}
                          onClick={() => handleReview(sub.id, "REJECT")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 2: CAMPAIGNS (FACULTY DUES, DEPT DUES, HANDOUTS) */}
        {tab === "campaigns" && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.15fr] items-start">
            <form
              onSubmit={handleCreateCampaign}
              className="nd-surface-card p-6 sm:p-8 space-y-4"
            >
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#5a31b2]" />
                Create Dues or Handout Link
              </h2>
              <select
                value={cat}
                onChange={(e) =>
                  setCat(
                    e.target.value as
                      | "faculty_due"
                      | "departmental_due"
                      | "handout"
                  )
                }
                className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm"
              >
                <option value="faculty_due">Faculty Due</option>
                <option value="departmental_due">Departmental Due</option>
                <option value="handout">Class Rep Handout</option>
              </select>

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={courseCode}
                  onChange={(e) => setCourseCode(e.target.value)}
                  placeholder="Course code (optional)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm"
                />
                <input
                  type="text"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  placeholder="Level (e.g. All Levels)"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-[1fr_160px] gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Annual Departmental Dues"
                    className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                    Amount
                  </label>
                  <div className="flex items-center rounded-xl border border-black/10 bg-[#f7f7f7] px-3">
                    <span className="text-sm font-semibold text-neutral-500 mr-1">
                      ₦
                    </span>
                    <input
                      type="number"
                      required
                      min={100}
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value) || 0)}
                      className="w-full bg-transparent py-2.5 text-sm font-semibold outline-none tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-black/8 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-400">
                  Destination Bank Account (used to verify transfers)
                </p>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Bank name (e.g. OPay, GTBank, Access)"
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="Account number"
                    className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm font-mono"
                  />
                  <input
                    type="text"
                    required
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="Account name"
                    className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-[#5a31b2] py-3 text-sm font-semibold text-white hover:bg-[#4f2aa1] cursor-pointer"
              >
                Create public submission link
              </button>
            </form>

            <div className="space-y-3">
              {campaigns.length === 0 ? (
                <div className="nd-surface-card p-8 text-center text-sm text-neutral-500">
                  No payment links created yet.
                </div>
              ) : (
                campaigns.map((c) => {
                  const linkPath = `/c/${c.slug}`;
                  return (
                    <div key={c.id} className="nd-surface-card p-5 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="rounded-full bg-[#f4f1fb] px-2.5 py-0.5 text-[10px] font-bold text-[#5a31b2]">
                            {c.badgeLabel}
                          </span>
                          <h3 className="mt-2 font-semibold">
                            {c.courseCode ? `${c.courseCode} — ` : ""}
                            {c.title}
                          </h3>
                          <p className="text-xs text-neutral-500">
                            {formatNaira(Number(c.amount))} · {c.level} ·{" "}
                            {c.bankName} {c.accountNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(
                              `${window.location.origin}${linkPath}`
                            );
                            setCopiedSlug(c.slug);
                            setTimeout(() => setCopiedSlug(null), 1800);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-3 py-1.5 text-xs font-semibold hover:bg-black/10 cursor-pointer shrink-0"
                        >
                          {copiedSlug === c.slug ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedSlug === c.slug ? "Copied" : "Copy link"}
                        </button>
                      </div>
                      <Link
                        href={linkPath}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#5a31b2] hover:underline"
                      >
                        Open student upload page
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ISSUED RECEIPTS + MANUAL CASH ENTRY */}
        {tab === "ledger" && (
          <div className="mt-8 space-y-6">
            {campaigns.length > 0 && (
              <form
                onSubmit={handleManualCash}
                className="nd-surface-card p-5 grid gap-3 sm:grid-cols-6 items-end"
              >
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                    Manual Cash Entry
                  </label>
                  <select
                    value={cashCampaignId}
                    onChange={(e) => setCashCampaignId(e.target.value)}
                    className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3 py-2 text-xs"
                  >
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.courseCode ? `${c.courseCode} — ` : ""}
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={cashName}
                  onChange={(e) => setCashName(e.target.value)}
                  placeholder="Student name"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3 py-2 text-xs"
                />
                <div className="flex gap-1.5">
                  <select
                    value={cashIdType}
                    onChange={(e) =>
                      setCashIdType(e.target.value as "Matric" | "JAMB")
                    }
                    className="w-20 rounded-xl border border-black/10 bg-[#f7f7f7] px-2 py-2 text-xs"
                  >
                    <option value="Matric">Matric</option>
                    <option value="JAMB">JAMB</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={cashId}
                    onChange={(e) => setCashId(e.target.value)}
                    placeholder="ID no"
                    className="flex-1 min-w-0 rounded-xl border border-black/10 bg-[#f7f7f7] px-2.5 py-2 text-xs font-mono"
                  />
                </div>
                <input
                  type="text"
                  value={cashLevel}
                  onChange={(e) => setCashLevel(e.target.value)}
                  placeholder="Level"
                  className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#0b0b0b] py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Issue Cash Slip
                </button>
              </form>
            )}

            <div className="nd-surface-card overflow-hidden">
              <div className="p-4 border-b border-black/8 flex items-center gap-2">
                <Search className="h-4 w-4 text-neutral-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search issued receipts..."
                  className="flex-1 bg-transparent text-xs outline-none"
                />
              </div>
              {/* Mobile Stacked Cards */}
              <div className="md:hidden divide-y divide-black/6">
                {filteredReceipts.map((r) => (
                  <div key={r.code} className="p-4 space-y-2.5">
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
                    <div>
                      <p className="text-sm font-semibold">{r.studentName}</p>
                      <p className="text-[11px] font-mono text-neutral-500">
                        {r.studentId} · {paymentMethodLabel(r.paymentMethod)}
                      </p>
                      <p className="mt-1 text-xs text-neutral-700 truncate">
                        {r.purpose}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-bold tabular-nums">
                        {formatNaira(r.amount)}
                      </span>
                      <div className="flex gap-1.5">
                        <Link
                          href={`/receipt/${r.code}`}
                          aria-label={`View receipt ${r.code}`}
                          className="inline-flex items-center gap-1 rounded-full bg-black/5 px-3 py-1.5 text-[11px] font-semibold"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Receipt
                        </Link>
                        <Link
                          href={`/verify/${r.code}`}
                          aria-label={`Verify receipt ${r.code}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#f4f1fb] px-3 py-1.5 text-[11px] font-semibold text-[#5a31b2]"
                        >
                          <QrCode className="h-3 w-3" />
                          Verify
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredReceipts.length === 0 && (
                  <p className="px-5 py-10 text-center text-xs text-neutral-500">
                    No issued receipts yet.
                  </p>
                )}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-50 text-[11px] font-semibold uppercase tracking-[0.06em] text-neutral-500">
                    <tr>
                      <th className="px-5 py-3">Code</th>
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">ID</th>
                      <th className="px-5 py-3">Purpose</th>
                      <th className="px-5 py-3">Amount</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Links</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/6">
                    {filteredReceipts.map((r) => (
                      <tr key={r.code}>
                        <td className="px-5 py-3 font-mono text-xs font-semibold">
                          {r.code}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-medium text-xs">{r.studentName}</p>
                          <p className="text-[10px] text-neutral-500">
                            {paymentMethodLabel(r.paymentMethod)}
                          </p>
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {r.studentId}
                        </td>
                        <td className="px-5 py-3 text-xs max-w-[200px] truncate">
                          {r.purpose}
                        </td>
                        <td className="px-5 py-3 text-xs font-medium tabular-nums">
                          {formatNaira(r.amount)}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              STATUS_STYLE[r.status] || "bg-neutral-100"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-1.5">
                            <Link
                              href={`/receipt/${r.code}`}
                              aria-label={`View receipt ${r.code}`}
                              title="View receipt"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/5 hover:bg-black/10"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                            <Link
                              href={`/verify/${r.code}`}
                              aria-label={`Verify receipt ${r.code}`}
                              title="Verify online"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f1fb] text-[#5a31b2]"
                            >
                              <QrCode className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredReceipts.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-5 py-10 text-center text-xs text-neutral-500"
                        >
                          No issued receipts yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: LOGOS & BRANDING (AUTO-EXTRACT -> CLOUDFLARE R2) */}
        {tab === "logos" && (
          <section className="mt-8 space-y-4">
            {logoStatus && (
              <div className="rounded-xl bg-[#f4f1fb] px-4 py-3 text-xs font-medium text-[#5a31b2]">
                {logoStatus}
              </div>
            )}
            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  type: "school" as const,
                  title: "School / University Logo",
                  name: activeWs.school.name,
                  url: activeWs.school.logoUrl,
                },
                {
                  type: "faculty" as const,
                  title: "Faculty Logo",
                  name: activeWs.faculty.name,
                  url: activeWs.faculty.logoUrl,
                },
                {
                  type: "department" as const,
                  title: "Department / Association Logo",
                  name: activeWs.department.name,
                  url: activeWs.department.logoUrl,
                },
              ].map((slot) => (
                <div
                  key={slot.type}
                  className="nd-surface-card p-6 flex flex-col items-center text-center"
                >
                  <div className="h-28 w-28 rounded-full border border-black/10 bg-neutral-50 flex items-center justify-center overflow-hidden p-2">
                    {slot.url ? (
                      <img
                        src={slot.url}
                        alt={slot.title}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <ImagePlus className="h-8 w-8 text-neutral-300" />
                    )}
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">{slot.title}</h3>
                  <p className="mt-1 text-xs text-neutral-500">{slot.name}</p>
                  <label className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#5a31b2] px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#4f2aa1]">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Upload & extract
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleLogoUpload(slot.type, f);
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
            <p className="text-xs text-neutral-500">
              Uploaded crests are automatically trimmed and normalized into
              crisp transparent PNGs for your receipts.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
