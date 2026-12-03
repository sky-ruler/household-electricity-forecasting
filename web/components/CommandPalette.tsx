"use client";

import React, { useEffect, useMemo, useState } from "react";
import Fuse from "fuse.js";
import type { VivaItem } from "@/lib/data/schemas";

interface CommandPaletteProps {
  viva: VivaItem[];
}

function topicToHref(topic: string): string {
  const t = topic.toLowerCase();
  if (t.includes("regression") || t.includes("framing")) return "/";
  if (t.includes("missing") || t.includes("gap")) return "/data";
  if (t.includes("split") || t.includes("cyclical")) return "/data";
  if (t.includes("leakage")) return "/leakage";
  if (t.includes("overfitting") || t.includes("scaling")) return "/models";
  if (t.includes("selection") || t.includes("metrics")) return "/models";
  if (t.includes("residual")) return "/forecast";
  return "/viva";
}

export function CommandPalette({ viva }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const fuse = useMemo(
    () =>
      new Fuse(viva, {
        keys: ["topic", "q", "a"],
        threshold: 0.38,
      }),
    [viva]
  );

  const results = useMemo(() => {
    if (!query.trim()) return viva;
    return fuse.search(query).map((r) => r.item);
  }, [fuse, query, viva]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
      }
    };
    const onOpenEvent = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-viva-search", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-viva-search", onOpenEvent);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Viva Q&A Search"
      onClick={() => setOpen(false)}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(24, 23, 21, 0.72)",
        zIndex: 70,
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        paddingTop: "10vh",
        paddingLeft: "var(--space-4)",
        paddingRight: "var(--space-4)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "42rem",
          backgroundColor: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          overflow: "hidden",
          boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
        }}
      >
        <div style={{ padding: "var(--space-3)", borderBottom: "1px solid var(--border)", display: "flex", gap: "0.5rem" }}>
          <input
            autoFocus
            type="text"
            placeholder="Search 12 Viva Q&As (e.g. leakage, lag, overfitting, Adjusted R²)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              padding: "0.45rem 0.6rem",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg)",
              color: "var(--ink)",
              fontSize: "var(--text-sm)",
            }}
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mono-tabular"
            style={{
              padding: "0.4rem 0.65rem",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg)",
              color: "var(--ink)",
              cursor: "pointer",
              fontSize: "var(--text-xs)",
            }}
          >
            Esc
          </button>
        </div>

        <div
          style={{
            padding: "0.45rem var(--space-4)",
            borderBottom: "1px solid var(--border)",
            backgroundColor: "var(--bg-sunken)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "var(--text-xs)",
          }}
        >
          <span style={{ color: "var(--ink-muted)" }}>Want priority-ordered What / Why / How answers?</span>
          <a
            href="/faqs"
            onClick={() => setOpen(false)}
            className="mono-tabular"
            style={{ color: "var(--accent-cool)", fontWeight: 600, textDecoration: "none" }}
          >
            Open FAQs (/faqs) →
          </a>
        </div>

        <div style={{ maxHeight: "58vh", overflowY: "auto" }}>
          {results.map((item) => {
            const href = topicToHref(item.topic);
            return (
              <a
                key={item.id}
                href={href}
                onClick={() => setOpen(false)}
                style={{
                  display: "block",
                  padding: "var(--space-3) var(--space-4)",
                  borderBottom: "1px solid var(--border)",
                  textDecoration: "none",
                  color: "var(--ink)",
                }}
              >
                <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--accent)" }}>
                  #{item.id} · {item.topic} → {href}
                </div>
                <div style={{ fontWeight: 600, fontSize: "var(--text-sm)", margin: "0.15rem 0" }}>{item.q}</div>
                <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)" }}>{item.a}</div>
              </a>
            );
          })}
          {results.length === 0 && (
            <div style={{ padding: "var(--space-4)", fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
              No matching Viva questions.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
