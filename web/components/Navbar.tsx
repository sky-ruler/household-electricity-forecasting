"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/LogoMark";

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
        <Link href="/" className="flex items-center gap-2.5 group">
          <LogoMark className="w-7 h-7 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-semibold tracking-tight text-[#F3F4F6]">
              G.N-9
            </span>
            <span className="text-xs font-mono text-amber-400">Power ML</span>
          </div>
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
