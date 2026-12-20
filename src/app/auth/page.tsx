"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Registration hierarchy fields
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"admin" | "exco" | "class_rep">("admin");
  const [schoolName, setSchoolName] = useState("");
  const [schoolShortName, setSchoolShortName] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [facultyName, setFacultyName] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [departmentShortName, setDepartmentShortName] = useState("");
  const [receiptHeader, setReceiptHeader] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : {
              fullName,
              email,
              password,
              role,
              schoolName,
              schoolShortName,
              schoolAddress,
              facultyName,
              departmentName,
              departmentShortName,
              receiptHeader: receiptHeader || departmentName,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-2xl px-[clamp(1rem,3vw,2.5rem)] pt-24 pb-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="nd-eyebrow text-[#5a31b2]">Workspace Access</p>
            <h1 className="nd-title mt-2 text-[clamp(2.2rem,5vw,3.4rem)]">
              {mode === "register" ? "Create workspace." : "Welcome back."}
            </h1>
          </div>

          <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-black/8">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === "register"
                  ? "bg-[#5a31b2] text-white"
                  : "text-neutral-600"
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                mode === "login"
                  ? "bg-[#0b0b0b] text-white"
                  : "text-neutral-600"
              }`}
            >
              Log in
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="nd-surface-card p-6 sm:p-8 space-y-5"
        >
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {mode === "register" && (
            <>
              <div className="grid sm:grid-cols-[1fr_160px] gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as "admin" | "exco" | "class_rep")
                    }
                    className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3 py-2.5 text-sm outline-none"
                  >
                    <option value="admin">Admin / Fin Sec</option>
                    <option value="exco">Exco</option>
                    <option value="class_rep">Class Rep</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-black/8 space-y-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-400">
                  Institution Hierarchy (School → Faculty → Department)
                </p>

                <div className="grid sm:grid-cols-[1fr_140px] gap-4">
                  <input
                    type="text"
                    required
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="School / University name"
                    className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                  />
                  <input
                    type="text"
                    value={schoolShortName}
                    onChange={(e) => setSchoolShortName(e.target.value)}
                    placeholder="Abbrev."
                    className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#5a31b2]"
                  />
                </div>

                <input
                  type="text"
                  value={schoolAddress}
                  onChange={(e) => setSchoolAddress(e.target.value)}
                  placeholder="Campus address line (printed on receipts)"
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />

                <input
                  type="text"
                  required
                  value={facultyName}
                  onChange={(e) => setFacultyName(e.target.value)}
                  placeholder="Faculty name (e.g. Faculty of Engineering)"
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />

                <div className="grid sm:grid-cols-[1fr_140px] gap-4">
                  <input
                    type="text"
                    required
                    value={departmentName}
                    onChange={(e) => setDepartmentName(e.target.value)}
                    placeholder="Department or Association name"
                    className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                  />
                  <input
                    type="text"
                    value={departmentShortName}
                    onChange={(e) => setDepartmentShortName(e.target.value)}
                    placeholder="Code prefix"
                    className="rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#5a31b2]"
                  />
                </div>

                <input
                  type="text"
                  value={receiptHeader}
                  onChange={(e) => setReceiptHeader(e.target.value)}
                  placeholder="Receipt header title (optional, defaults to department)"
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
              </div>
            </>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="nd-pill w-full justify-center py-3"
          >
            <span>
              {loading
                ? "Please wait..."
                : mode === "register"
                  ? "Create workspace & continue"
                  : "Log in to dashboard"}
            </span>
            <span className="nd-pill-dot">
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
          </button>
        </form>
      </main>
    </div>
  );
}
