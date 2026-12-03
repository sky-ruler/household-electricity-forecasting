"use client";

import React, { useEffect, useState } from "react";

export function InstrumentShell({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [present, setPresent] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("mlc-p9-theme");
    const initial = saved === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-present", present ? "true" : "false");
  }, [present]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        setPresent((prev) => !prev);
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
    window.localStorage.setItem("mlc-p9-theme", next);
  };

  return (
    <div>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "var(--space-3) var(--space-6)",
          borderBottom: "1px solid var(--border)",
          backgroundColor: "var(--bg-elevated)",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: "var(--space-3)" }}>
          <span style={{ fontFamily: "var(--font-serif)", fontWeight: 700, fontSize: "var(--text-lg)" }}>
            Project 9 · Group G.N-9
          </span>
          <span className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>
            UCI ID 235 · Household Electricity Instrument
          </span>
        </div>
        <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => setPresent((v) => !v)}
            style={{
              padding: "0.35rem 0.7rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: present ? "var(--accent)" : "var(--bg)",
              color: present ? "#fff" : "var(--ink)",
              cursor: "pointer",
              fontSize: "var(--text-xs)",
              fontFamily: "var(--font-mono)",
            }}
            title="Toggle Present Mode (Shortcut: P)"
          >
            {present ? "Present: ON (P)" : "Present (P)"}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            style={{
              padding: "0.35rem 0.7rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg)",
              color: "var(--ink)",
              cursor: "pointer",
              fontSize: "var(--text-xs)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {theme === "light" ? "Dark" : "Warm Paper"}
          </button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
