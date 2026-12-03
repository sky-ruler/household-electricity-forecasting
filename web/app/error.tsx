"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="page-container">
      <div
        style={{
          padding: "var(--space-6)",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--accent)",
          borderRadius: "var(--radius-md)",
        }}
      >
        <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
          CLIENT RECOVERY BOUNDARY
        </p>
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.4rem 0" }}>
          Something interrupted this view
        </h2>
        <p style={{ fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
          {error?.message || "An unexpected client-side rendering issue occurred."}
        </p>
        <div style={{ display: "flex", gap: "var(--space-3)", marginTop: "var(--space-4)" }}>
          <button
            type="button"
            onClick={() => reset()}
            className="mono-tabular"
            style={{
              padding: "0.45rem 0.85rem",
              borderRadius: "var(--radius-sm)",
              border: "none",
              backgroundColor: "var(--accent)",
              color: "#fff",
              cursor: "pointer",
              fontSize: "var(--text-xs)",
            }}
          >
            Try again
          </button>
          <Link
            href="/"
            className="mono-tabular"
            style={{
              padding: "0.45rem 0.85rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: "var(--bg)",
              color: "var(--ink)",
              textDecoration: "none",
              fontSize: "var(--text-xs)",
            }}
          >
            Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}
