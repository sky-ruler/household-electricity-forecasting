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
          <nav aria-label="Main Navigation" className="nav-desktop" style={{ flexWrap: "nowrap", justifyContent: "center" }}>
            {NAV_ROUTES.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    textDecoration: "none",
                    padding: "0.38rem 0.68rem",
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
            <Link
              href="/faqs"
              title="Priority Viva FAQs (What, Why, How)"
              className={`faq-pill btn-tactile ${pathname === "/faqs" ? "is-active" : ""}`}
            >
              FAQs
            </Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-viva-search"))}
              title="Search Viva Q&A (Press /)"
              aria-label="Search Viva Q&A (Press /)"
              className="btn-tactile"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.35rem 0.65rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--bg)",
                color: "var(--ink)",
                cursor: "pointer",
                fontSize: "var(--text-xs)",
                whiteSpace: "nowrap",
              }}
            >
              <span>Search Q&amp;A</span>
              <kbd
                className="mono-tabular"
                style={{
                  fontSize: "0.68rem",
                  padding: "0.05rem 0.3rem",
                  borderRadius: "3px",
                  border: "1px solid var(--border)",
                  backgroundColor: "var(--bg-sunken)",
                  color: "var(--ink-muted)",
                }}
              >
                /
              </kbd>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              aria-label={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              className="btn-tactile"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                padding: "0.35rem 0.65rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: "var(--bg)",
                color: "var(--ink)",
                cursor: "pointer",
                fontSize: "var(--text-xs)",
                whiteSpace: "nowrap",
              }}
            >
              {theme === "light" ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              )}
              <span>{theme === "light" ? "Dark Mode" : "Light Mode"}</span>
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
