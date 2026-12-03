"use client";

import React from "react";

interface MechanicalRegisterProps {
  value: number;
  rmse: number;
  label: string;
  highlighted?: boolean;
}

export function MechanicalRegister({ value, rmse, label, highlighted = false }: MechanicalRegisterProps) {
  const formatted = value.toFixed(6); // e.g. "0.608668"
  const parts = formatted.split(".");
  const intPart = parts[0] ?? "0";
  const digits = (parts[1] ?? "000000").slice(0, 6).split("");

  const rmseFormatted = rmse.toFixed(6);

  return (
    <div
      style={{
        padding: "var(--space-6)",
        backgroundColor: "var(--bg-elevated)",
        border: highlighted ? "2px solid var(--accent)" : "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        transition: "border-color var(--dur-med) var(--ease-instrument)",
      }}
    >
      <div
        className="mono-tabular"
        style={{
          fontSize: "var(--text-xs)",
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: highlighted ? "var(--accent)" : "var(--ink-muted)",
          marginBottom: "var(--space-2)",
        }}
      >
        {label}
      </div>

      {/* Six-wheel mechanical register following "0." */}
      <div
        className="meter-readout"
        aria-label={`R squared ${formatted}`}
        style={{ fontSize: "clamp(2rem, 4.5vw, 3.6rem)", fontWeight: 600, lineHeight: 1.1 }}
      >
        <span>{intPart}.</span>
        <span style={{ display: "inline-flex", gap: "0.08em" }}>
          {digits.map((d, idx) => {
            const isGuard = idx >= 3;
            return (
              <span
                key={`${idx}-${d}`}
                className={isGuard ? "guard-digit" : undefined}
                style={{
                  display: "inline-block",
                  minWidth: "0.68em",
                  textAlign: "center",
                  padding: "0.08em 0.06em",
                  backgroundColor: "var(--bg-sunken)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  transitionDelay: `${idx * 45}ms`,
                  transitionProperty: "transform, opacity, color",
                  transitionDuration: "var(--dur-med)",
                  transitionTimingFunction: "var(--ease-instrument)",
                }}
              >
                {d}
              </span>
            );
          })}
        </span>
      </div>

      {/* Small register digits underneath for HGB RMSE */}
      <div
        className="meter-readout"
        style={{
          marginTop: "var(--space-3)",
          fontSize: "var(--text-sm)",
          color: "var(--ink-muted)",
        }}
      >
        <span>Winner Test RMSE</span>
        <strong style={{ color: "var(--ink)", marginLeft: "0.35rem" }}>{rmseFormatted.slice(0, 4)}</strong>
        <span className="guard-digit">{rmseFormatted.slice(4)}</span>
        <span className="unit">kW</span>
      </div>
    </div>
  );
}
