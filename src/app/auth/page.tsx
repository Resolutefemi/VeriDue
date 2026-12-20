"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (opts: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  "850087098854-pni8gohld0isi8v8nhhnlcl5fuvi77q4.apps.googleusercontent.com";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register" | "forgot">("register");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [gsiReady, setGsiReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"admin" | "exco" | "class_rep" | "student">(
    "student"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch("/api/auth/google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ credential }),
        });
        const data = (await res.json()) as { error?: string };
        if (!res.ok) {
          setError(data.error || "Google sign-in failed.");
          setLoading(false);
          return;
        }
        router.push("/dashboard");
        router.refresh();
      } catch {
        setError("Network error during Google sign-in.");
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (!gsiReady || !window.google || !googleBtnRef.current) return;
    googleBtnRef.current.innerHTML = "";
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        if (response.credential) {
          handleGoogleCredential(response.credential);
        }
      },
    });
    window.google.accounts.id.renderButton(googleBtnRef.current, {
      theme: "outline",
      size: "large",
      shape: "pill",
      width: 340,
      text: mode === "register" ? "signup_with" : "signin_with",
    });
  }, [gsiReady, mode, handleGoogleCredential]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === "forgot") {
        const res = await fetch("/api/auth/forgot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json()) as {
          error?: string;
          message?: string;
        };
        setLoading(false);
        if (!res.ok) {
          setError(data.error || "Could not send reset link.");
          return;
        }
        setNotice(
          data.message ||
            "If an account exists for that email, a reset link has been sent."
        );
        return;
      }

      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { fullName, role, email, password };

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
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setGsiReady(true)}
      />
      <Navbar />
      <main className="mx-auto max-w-md px-[clamp(1rem,3vw,2.5rem)] pt-28 pb-20">
        <div className="mb-7 text-center">
          <p className="nd-eyebrow text-[#5a31b2]">VeriDue account</p>
          <h1 className="nd-title mt-2 text-[clamp(2.2rem,5vw,3.1rem)]">
            {mode === "register" ? "Create account." : "Welcome back."}
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            {mode === "register"
              ? "You’ll choose your school, faculty, and department inside the app."
              : "Sign in to manage receipts and payment proofs."}
          </p>
        </div>

        <div className="nd-surface-card p-6 sm:p-8 space-y-5">
          {/* Mode Switch */}
          <div className="grid grid-cols-2 rounded-full bg-neutral-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-full py-2 text-xs font-semibold cursor-pointer ${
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
              className={`rounded-full py-2 text-xs font-semibold cursor-pointer ${
                mode === "login"
                  ? "bg-[#0b0b0b] text-white"
                  : "text-neutral-600"
              }`}
            >
              Log in
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800">
              {notice}
            </div>
          )}

          {/* Google Identity Services Button */}
          <div className="flex justify-center min-h-[44px]" ref={googleBtnRef} />

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-black/8" />
            <span className="mx-3 text-[11px] font-medium text-neutral-400">
              OR
            </span>
            <div className="flex-grow border-t border-black/8" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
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
                      setRole(
                        e.target.value as
                          | "admin"
                          | "exco"
                          | "class_rep"
                          | "student"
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
              </>
            )}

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

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-neutral-700">
                    Password
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-[11px] font-medium text-[#5a31b2] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "register"
                      ? "Min. 6 characters"
                      : "Enter your password"
                  }
                  className="w-full rounded-xl border border-black/10 bg-[#f7f7f7] px-3.5 py-2.5 text-sm outline-none focus:border-[#5a31b2]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="nd-pill w-full justify-center py-3"
            >
              <span>
                {loading
                  ? "Please wait..."
                  : mode === "register"
                    ? "Create account"
                    : mode === "forgot"
                      ? "Send reset link"
                      : "Log in"}
              </span>
              <span className="nd-pill-dot">
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
