export function LogoMark({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Architectural house gable + base frame */}
      <path
        d="M4.5 14.5L16 5L27.5 14.5"
        stroke="#F3F4F6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 13.5V25.5C7.5 26.0523 7.94772 26.5 8.5 26.5H23.5C24.0523 26.5 24.5 26.0523 24.5 25.5V13.5"
        stroke="#4B5563"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 3 Sub-meter load bars (Kitchen / Laundry / Heater-AC) */}
      <rect x="10.75" y="18.5" width="2.5" height="5.5" rx="0.75" fill="#F59E0B" />
      <rect x="14.75" y="14.5" width="2.5" height="9.5" rx="0.75" fill="#06B6D4" />
      <rect x="18.75" y="16.5" width="2.5" height="7.5" rx="0.75" fill="#10B981" />
      {/* Peak telemetry node at roof apex */}
      <circle cx="16" cy="5" r="1.75" fill="#F59E0B" />
    </svg>
  );
}
