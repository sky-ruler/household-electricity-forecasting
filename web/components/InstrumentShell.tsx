"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ROUTES = [
  { href: "/", label: "Overview" },
  { href: "/leakage", label: "Leakage Proof" },
  { href: "/data", label: "Data & Split" },
  { href: "/models", label: "Model Benchmark" },
  { href: "/forecast", label: "Forecast & Viva" },
];

export function InstrumentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mlc-p9-theme");
      const initial = saved === "dark" ? "dark" : "light";
      setTheme(initial);
      document.documentElement.setAttribute("data-theme", initial);
    } catch {
      setTheme("light");
    }
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem("mlc-p9-theme", next);
    } catch {
      // Ignore storage restrictions
    }
  };

  return (
    <div style={{ position: "relative", minHeight: "100vh" }}>
      <header
        style={{
          borderBottom: "1px solid var(--border)",
          backgroundColor: "var(--bg-elevated)",
          position: "sticky",
          top: 0,
          zIndex: 30,
        }}
      >
        <div
          style={{
            maxWidth: "1120px",
            margin: "0 auto",
            padding: "0.75rem clamp(1.25rem, 4vw, 2.5rem)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <Link
            href="/"
            style={{
              textDecoration: "none",
              color: "var(--ink)",
              display: "flex",
              flexDirection: "column",
              gap: "0.1rem",
              flexShrink: 0,
            }}
          >
            <span style={{ fontFamily: "var(--font-serif)", fontWeight: 700, fontSize: "var(--text-lg)", lineHeight: 1.15, whiteSpace: "nowrap" }}>
              Project 9
            </span>
            <span className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", lineHeight: 1.1, whiteSpace: "nowrap" }}>
              Group G.N-9 · UCI ID 235
            </span>
          </Link>

          {/* Desktop 5-Route Navigation */}
          <nav aria-label="Main Navigation" className="nav-desktop" style={{ flexWrap: "wrap", justifyContent: "center" }}>
            {NAV_ROUTES.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    textDecoration: "none",
                    padding: "0.4rem 0.78rem",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "var(--text-xs)",
                    fontWeight: active ? 600 : 500,
                    whiteSpace: "nowrap",
                    color: active ? "#fff" : "var(--ink-muted)",
                    backgroundColor: active ? "var(--accent)" : "transparent",
                    transition: "background-color var(--dur-fast) var(--ease-instrument)",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Controls + Mobile Menu Button */}
          <div style={{ display: "flex", gap: "0.45rem", alignItems: "center", flexShrink: 0 }}>
            <span className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--ink-muted)", whiteSpace: "nowrap" }}>
              <kbd>/</kbd> Q&amp;A
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="mono-tabular"
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--bg)",
                color: "var(--ink)",
                cursor: "pointer",
                fontSize: "var(--text-xs)",
              }}
            >
              {theme === "light" ? "Dark" : "Daylight"}
            </button>
            <button
              type="button"
              className="nav-mobile-btn mono-tabular"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-label="Toggle Navigation Menu"
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--bg)",
                color: "var(--ink)",
                cursor: "pointer",
                fontSize: "var(--text-xs)",
              }}
            >
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <nav
            aria-label="Mobile Navigation"
            style={{
              borderTop: "1px solid var(--border)",
              padding: "0.75rem clamp(1.25rem, 4vw, 2.5rem)",
              display: "flex",
              flexDirection: "column",
              gap: "0.4rem",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            {NAV_ROUTES.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    textDecoration: "none",
                    padding: "0.5rem 0.75rem",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "var(--text-sm)",
                    fontWeight: active ? 600 : 500,
                    color: active ? "#fff" : "var(--ink)",
                    backgroundColor: active ? "var(--accent)" : "var(--bg)",
                    border: "1px solid var(--border)",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </header>

      <main>{children}</main>
    </div>
  );
}
