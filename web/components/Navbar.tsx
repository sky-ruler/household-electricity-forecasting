"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Zap } from "lucide-react";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/predict", label: "Predict" },
  { href: "/data", label: "Data & Leakage" },
  { href: "/models", label: "Models & Plots" },
  { href: "/viva", label: "Viva & Checklist" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E2530] bg-[#0B0D10]/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="w-7 h-7 rounded border border-amber-500/40 bg-amber-500/10 flex items-center justify-center text-amber-400">
            <Zap className="w-4 h-4" />
          </span>
          <span>G.N-9 · Power ML</span>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[#1A2029] text-amber-400 border border-[#2B3444]"
                    : "text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#12161C]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
