import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font: no requests to Google at runtime.
const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Network Security & Firewalls",
  description: "Abdul Rehman & Abid Hussain · Information Security · NUTECH",
};

export const viewport: Viewport = {
  themeColor: "#f4f1ea",
};

// Runs before first paint: sizes the 1920×1080 stage to the window (so the
// server HTML is already letterboxed correctly) and, when arriving at
// ?step=k, hides the step-0 HTML until the client has drawn step k.
const stageScript = `(function(){var r=document.documentElement;function f(){var w=innerWidth,h=innerHeight,s=Math.min(w/1920,h/1080);r.style.setProperty('--stage-scale',String(s));r.style.setProperty('--stage-left',Math.round((w-1920*s)/2)+'px');r.style.setProperty('--stage-top',Math.round((h-1080*s)/2)+'px')}f();addEventListener('resize',f);if(/[?&]step=[1-9]/.test(location.search))r.setAttribute('data-deck-wait','')})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: stageScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
