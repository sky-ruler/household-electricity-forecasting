import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Project 9 — Household Electricity Prediction | Group G.N-9",
  description:
    "Leakage-free household electricity consumption prediction (UCI ID 235) with live FastAPI inference, 88.13% Any-Day/Time ensemble, and 1h-ahead forecasting.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0B0D10] text-[#F3F4F6]">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
          {children}
        </main>
        <footer className="border-t border-[#1E2530] py-5 text-xs text-[#9CA3AF]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2">
            <span>Group G.N-9 · UCI Dataset ID 235 (2,075,259 rows)</span>
            <span className="font-mono">Split: 70% Train / 15% Val / 15% Test · Seed 42</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
