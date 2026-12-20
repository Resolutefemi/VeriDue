import Link from "next/link";
import { Navbar } from "@/components/Navbar";

export default function PayRedirectPage() {
  return (
    <div className="min-h-screen bg-[#efefef] text-[#0b0b0b]">
      <Navbar />
      <main className="mx-auto max-w-xl px-6 pt-32 pb-20 text-center">
        <div className="nd-surface-card p-10">
          <h1 className="nd-title text-3xl">Use your department link</h1>
          <p className="mt-3 text-sm text-neutral-600">
            Faculty dues, departmental dues, and class-rep handouts each have
            their own live submission link (<code>/c/your-link</code>) where you
            upload your transfer receipt for instant Gemini pre-verification.
          </p>
          <div className="mt-7 flex justify-center gap-3">
            <Link href="/auth" className="nd-pill px-6 py-3">
              <span>Create a payment link</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
