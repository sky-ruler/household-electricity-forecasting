import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import { InstrumentShell } from "@/components/InstrumentShell";
import { CommandPalette } from "@/components/CommandPalette";
import { loadViva } from "@/lib/data/loader";
import "@/styles/tokens.css";

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Project 9 · Household Electricity Consumption Prediction (Group G.N-9)",
  description: "Honest 1-hour-ahead household electricity forecasting instrument built on UCI Dataset ID 235.",
};

const noFlashThemeScript = `
(function() {
  try {
    var t = localStorage.getItem('mlc-p9-theme');
    if (t === 'dark' || t === 'light') {
      document.documentElement.setAttribute('data-theme', t);
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const viva = loadViva();

  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${sourceSerif.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashThemeScript }} />
      </head>
      <body>
        <CommandPalette viva={viva} />
        <InstrumentShell>{children}</InstrumentShell>
      </body>
    </html>
  );
}
