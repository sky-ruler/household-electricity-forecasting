"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import type { GalleryItem, VivaItem } from "@/lib/data/schemas";

interface GalleryVivaProps {
  gallery: GalleryItem[];
  viva: VivaItem[];
}

export function GalleryViva({ gallery, viva }: GalleryVivaProps) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [viewTable, setViewTable] = useState(false);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIdx((i) => (i === null ? null : (i + 1) % gallery.length));
      } else if (e.key === "ArrowLeft") {
        setLightboxIdx((i) => (i === null ? null : (i - 1 + gallery.length) % gallery.length));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx, gallery.length]);

  const activeItem = lightboxIdx !== null ? gallery[lightboxIdx] : null;

  return (
    <section
      data-section="gallery-viva"
      style={{
        padding: "var(--space-8) var(--space-6)",
        maxWidth: "74rem",
        margin: "0 auto",
        borderTop: "1px solid var(--border)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          flexWrap: "wrap",
          gap: "var(--space-4)",
          marginBottom: "var(--space-6)",
        }}
      >
        <div>
          <p className="mono-tabular" style={{ fontSize: "var(--text-xs)", color: "var(--accent)", margin: 0 }}>
            SECTION 7 · REQUIRED FIGURES &amp; VIVA Q&amp;A
          </p>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-xl)", margin: "0.25rem 0" }}>
            {gallery.length} Catalogue Figures &amp; {viva.length} Viva Answers
          </h2>
        </div>

        <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
          <Link
            href="/viva"
            className="mono-tabular"
            style={{
              padding: "0.45rem 0.75rem",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--accent-cool)",
              color: "#fff",
              textDecoration: "none",
              fontSize: "var(--text-xs)",
            }}
          >
            Open Full Viva Sheet (/viva)
          </Link>
          <button
            type="button"
            onClick={() => setViewTable((v) => !v)}
            className="mono-tabular"
            style={{
              padding: "0.45rem 0.7rem",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              backgroundColor: "var(--bg-elevated)",
              color: "var(--ink)",
              cursor: "pointer",
              fontSize: "var(--text-xs)",
            }}
          >
            {viewTable ? "Hide table" : "View as table"}
          </button>
        </div>
      </div>

      {/* 6-PNG grid mounted on warm-paper plate frame in dark mode (never inverted) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "var(--space-4)",
        }}
      >
        {gallery.map((item, idx) => (
          <figure
            key={item.filename}
            style={{
              margin: 0,
              padding: "var(--space-3)",
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              display: "flex",
              flexDirection: "column",
              gap: "0.5rem",
            }}
          >
            {/* Warm-paper plate (#F6F3EC) so matplotlib figures never invert or clash in dark mode */}
            <button
              type="button"
              onClick={() => setLightboxIdx(idx)}
              style={{
                padding: "0.35rem",
                backgroundColor: "#F6F3EC",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-sm)",
                cursor: "zoom-in",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.src}
                alt={item.title}
                style={{ width: "100%", height: "auto", display: "block" }}
              />
            </button>
            <figcaption>
              <div style={{ fontWeight: 600, fontSize: "var(--text-sm)" }}>{item.title}</div>
              <div style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", marginTop: "0.15rem" }}>
                {item.caption}
              </div>
            </figcaption>
          </figure>
        ))}
      </div>

      {viewTable && (
        <div
          style={{
            marginTop: "var(--space-4)",
            padding: "var(--space-4)",
            backgroundColor: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            overflowX: "auto",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "var(--text-sm)" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                <th style={{ padding: "0.45rem" }}>File</th>
                <th style={{ padding: "0.45rem" }}>Title</th>
                <th style={{ padding: "0.45rem" }}>Caption</th>
              </tr>
            </thead>
            <tbody>
              {gallery.map((g) => (
                <tr key={g.filename} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td className="mono-tabular" style={{ padding: "0.45rem" }}>{g.filename}</td>
                  <td style={{ padding: "0.45rem" }}>{g.title}</td>
                  <td style={{ padding: "0.45rem", color: "var(--ink-muted)" }}>{g.caption}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Lightbox rendered via Portal into document.body so parent transforms never trap position:fixed */}
      {activeItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            onClick={() => setLightboxIdx(null)}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(24, 23, 21, 0.85)",
              zIndex: 100,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              padding: "var(--space-4)",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: "60rem",
                width: "100%",
                maxHeight: "92vh",
                display: "flex",
                flexDirection: "column",
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                padding: "var(--space-4)",
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.65rem" }}>
                <strong style={{ fontFamily: "var(--font-serif)", fontSize: "var(--text-base)" }}>{activeItem.title}</strong>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx((i) => (i === null ? null : (i - 1 + gallery.length) % gallery.length))}
                    aria-label="Previous figure"
                    className="mono-tabular"
                    style={{
                      padding: "0.3rem 0.6rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: "var(--bg)",
                      color: "var(--ink)",
                      cursor: "pointer",
                      fontSize: "var(--text-xs)",
                    }}
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx((i) => (i === null ? null : (i + 1) % gallery.length))}
                    aria-label="Next figure"
                    className="mono-tabular"
                    style={{
                      padding: "0.3rem 0.6rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--border)",
                      backgroundColor: "var(--bg)",
                      color: "var(--ink)",
                      cursor: "pointer",
                      fontSize: "var(--text-xs)",
                    }}
                  >
                    Next →
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(null)}
                    aria-label="Close figure preview"
                    className="mono-tabular"
                    style={{
                      padding: "0.3rem 0.75rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid var(--accent)",
                      backgroundColor: "var(--accent)",
                      color: "#fff",
                      cursor: "pointer",
                      fontSize: "var(--text-xs)",
                      fontWeight: 700,
                    }}
                  >
                    Close ×
                  </button>
                </div>
              </div>
              <div style={{ backgroundColor: "#F6F3EC", padding: "0.5rem", borderRadius: "var(--radius-sm)", display: "flex", justifyContent: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeItem.src}
                  alt={activeItem.title}
                  style={{ maxWidth: "100%", maxHeight: "70vh", width: "auto", height: "auto", objectFit: "contain", display: "block" }}
                />
              </div>
              <p style={{ fontSize: "var(--text-xs)", color: "var(--ink-muted)", margin: "0.55rem 0 0 0" }}>
                {activeItem.caption}
              </p>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
