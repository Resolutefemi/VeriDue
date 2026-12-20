"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "./BrandMark";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/#features" },
  { label: "Verify", href: "/verify/lookup" },
  { label: "Dashboard", href: "/dashboard" },
];

export function Navbar() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [progress, setProgress] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, y / docHeight) : 0);
      setScrolled(y > 24);
      if (y > 180 && y > lastY) {
        setHidden(true);
      } else {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <div
        className="nd-progress no-print"
        style={{ transform: `scaleX(${progress})` }}
      />
      <header
        className={`no-print fixed inset-x-0 top-0 z-50 transition-transform duration-300 ${
          hidden ? "-translate-y-full" : "translate-y-0"
        } ${
          scrolled
            ? "bg-[#efefef]/85 backdrop-blur-md border-b border-black/5"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-[clamp(1rem,3vw,2.5rem)]">
          <Link href="/" className="shrink-0" aria-label="deptage home">
            <BrandLogo />
          </Link>

          <nav
            className="hidden md:flex items-center gap-7 absolute left-1/2 -translate-x-1/2"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href.split("#")[0]) &&
                    item.href !== "/#features";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative text-[0.82rem] font-medium tracking-[-0.01em] transition-opacity ${
                    active ? "opacity-100" : "opacity-55 hover:opacity-100"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute -bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#5a31b2]" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              title={soundOn ? "Mute subtle UI tone" : "Enable subtle UI tone"}
              aria-label="Toggle sound"
              className={`hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/5 text-[#0b0b0b] transition hover:bg-black/10 ${
                soundOn ? "nd-sound-playing" : ""
              }`}
            >
              <span className="flex items-end gap-[2px] h-3">
                <span className="nd-sound-bar" />
                <span className="nd-sound-bar" />
                <span className="nd-sound-bar" />
                <span className="nd-sound-bar" />
              </span>
            </button>

            <Link href="/dashboard" className="nd-pill nd-pill--sm">
              <span>Dashboard</span>
              <span className="nd-pill-dot">
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
              </span>
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
