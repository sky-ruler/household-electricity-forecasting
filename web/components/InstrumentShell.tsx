"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ZONE_LETTERS = ["A", "B", "C", "D", "E", "F"];
const ZONE_NUMBERS = ["1", "2", "3", "4", "5", "6", "7", "8"];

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
  const [present, setPresent] = useState(false);
  const [blanked, setBlanked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sheetIndex, setSheetIndex] = useState(1);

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

  useEffect(() => {
    document.documentElement.setAttribute("data-present", present ? "true" : "false");
    if (!present) {
      setBlanked(false);
      setElapsedSec(0);
    }
  }, [present]);

  useEffect(() => {
    if (!present) return;
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [present]);

  useEffect(() => {
    if (!present) return;
    const updateSheet = () => {
      const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
      if (sections.length === 0) return;
      let active = 1;
      sections.forEach((sec, idx) => {
        if (sec.getBoundingClientRect().top <= window.innerHeight * 0.45) {
          active = idx + 1;
        }
      });
      setSheetIndex(Math.min(7, active));
    };
    updateSheet();
    window.addEventListener("scroll", updateSheet, { passive: true });
    return () => window.removeEventListener("scroll", updateSheet);
  }, [present, pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        setPresent((prev) => !prev);
        return;
      }
      if (present && (e.key === "b" || e.key === "B")) {
        e.preventDefault();
        setBlanked((prev) => !prev);
        return;
      }
      if (
        present &&
        (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "ArrowUp" || e.key === "PageUp")
      ) {
        const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
        if (sections.length === 0) return;
        e.preventDefault();
        const currentIdx = sections.findIndex((s) => s.getBoundingClientRect().top >= -40);
        const base = currentIdx === -1 ? 0 : currentIdx;
        const delta = e.key === "ArrowDown" || e.key === "PageDown" ? 1 : -1;
        const nextIdx = Math.max(0, Math.min(sections.length - 1, base + delta));
        sections[nextIdx].scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [present]);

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

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, "0");
  const ss = String(elapsedSec % 60).padStart(2, "0");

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
            <button
              type="button"
              onClick={() => setPresent((v) => !v)}
              className="mono-tabular"
              style={{
                padding: "0.35rem 0.65rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                backgroundColor: present ? "var(--accent)" : "var(--bg)",
                color: present ? "#fff" : "var(--ink)",
                cursor: "pointer",
                fontSize: "var(--text-xs)",
              }}
              title="Toggle Present Mode (Shortcut: P)"
            >
              {present ? "Present: ON" : "Present (P)"}
            </button>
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

      {/* Present Mode Engineering Sheet Frame */}
      {present && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              inset: "3.4rem 0.5rem 0.5rem 0.5rem",
              border: "1px solid var(--border)",
              pointerEvents: "none",
              zIndex: 40,
            }}
          >
            <div
              className="mono-tabular"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(8, 1fr)",
                borderBottom: "1px solid var(--border)",
                fontSize: "0.65rem",
                color: "var(--ink-muted)",
                textAlign: "center",
                backgroundColor: "var(--bg)",
              }}
            >
              {ZONE_NUMBERS.map((n) => (
                <span key={n} style={{ padding: "0.1rem 0", borderRight: "1px solid var(--border)" }}>
                  {n}
                </span>
              ))}
            </div>
            <div
              className="mono-tabular"
              style={{
                position: "absolute",
                top: "1.2rem",
                bottom: 0,
                left: 0,
                width: "1.1rem",
                display: "grid",
                gridTemplateRows: "repeat(6, 1fr)",
                borderRight: "1px solid var(--border)",
                fontSize: "0.65rem",
                color: "var(--ink-muted)",
                alignItems: "center",
                textAlign: "center",
                backgroundColor: "var(--bg)",
              }}
            >
              {ZONE_LETTERS.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
          </div>

          <div
            className="mono-tabular"
            style={{
              position: "fixed",
              right: "1rem",
              bottom: "1rem",
              zIndex: 55,
              padding: "0.45rem 0.8rem",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              fontSize: "var(--text-xs)",
              display: "flex",
              gap: "0.9rem",
              boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
            }}
          >
            <span>GROUP G.N-9</span>
            <strong>SHEET {sheetIndex}/7</strong>
            <span>{mm}:{ss}</span>
          </div>
        </>
      )}

      {present && blanked && (
        <div
          onClick={() => setBlanked(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "var(--bg)",
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            padding: "var(--space-8)",
          }}
        >
          <p className="mono-tabular" style={{ color: "var(--ink-muted)", fontSize: "var(--text-xs)" }}>
            PRESENTATION BLANKED — PRESS &apos;B&apos; OR CLICK TO RESUME
          </p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.5rem 0" }}>
            Project 9 · Household Electricity Consumption Prediction
          </h2>
          <p className="mono-tabular" style={{ fontSize: "var(--text-sm)", color: "var(--accent)" }}>
            Group G.N-9 · SHEET {sheetIndex}/7 · {mm}:{ss}
          </p>
        </div>
      )}

      <main>{children}</main>
    </div>
  );
}
