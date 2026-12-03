"use client";

import React, { useEffect, useId, useRef, useState } from "react";

interface TechPopoverProps {
  label: string;
  title?: string;
  children: React.ReactNode;
}

export function TechPopover({ label, title, children }: TechPopoverProps) {
  const [open, setOpen] = useState(false);
  const openTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const popId = useId();

  const clearTimers = () => {
    if (openTimer.current !== null) {
      window.clearTimeout(openTimer.current);
      openTimer.current = null;
    }
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearTimers();
    openTimer.current = window.setTimeout(() => setOpen(true), 150);
  };

  const handleMouseLeave = () => {
    clearTimers();
    closeTimer.current = window.setTimeout(() => setOpen(false), 200);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [open]);

  useEffect(() => () => clearTimers(), []);

  return (
    <span
      ref={wrapRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ position: "relative", display: "inline-flex", alignItems: "center", verticalAlign: "baseline" }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={popId}
        onClick={() => {
          clearTimers();
          setOpen((v) => !v);
        }}
        onFocus={() => {
          clearTimers();
          setOpen(true);
        }}
        className="mono-tabular"
        style={{
          fontSize: "0.72em",
          padding: "0.08rem 0.38rem",
          marginLeft: "0.35rem",
          borderRadius: "var(--radius-sm)",
          border: "1px dashed var(--border)",
          backgroundColor: open ? "var(--accent)" : "var(--bg-sunken)",
          color: open ? "#fff" : "var(--ink-muted)",
          cursor: "pointer",
          lineHeight: 1.35,
          transition: "background-color var(--dur-fast) var(--ease-instrument), color var(--dur-fast) var(--ease-instrument)",
        }}
      >
        {label}
      </button>

      {open && (
        <span
          id={popId}
          role="tooltip"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: 0,
            zIndex: 65,
            minWidth: "240px",
            maxWidth: "340px",
            padding: "0.65rem 0.8rem",
            backgroundColor: "var(--bg-elevated)",
            color: "var(--ink)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 10px 26px rgba(0,0,0,0.16)",
            fontSize: "0.76rem",
            lineHeight: 1.45,
            textAlign: "left",
            fontWeight: 400,
          }}
        >
          {title && (
            <div className="mono-tabular" style={{ fontSize: "0.7rem", color: "var(--accent)", fontWeight: 600, marginBottom: "0.25rem" }}>
              {title}
            </div>
          )}
          <div className="mono-tabular">{children}</div>
        </span>
      )}
    </span>
  );
}
