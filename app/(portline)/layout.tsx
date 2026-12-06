import type { Metadata, Viewport } from "next";
import type React from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import SmoothScroll from "@/components/portline/animation/SmoothScroll";

/* Type system: Geist (display + text, one variable file) and Geist Mono for
   technical labels: container codes, chapter numbers, captions. */
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

export const metadata: Metadata = {
  title: "Portline — Moving the world.",
  description:
    "Portline connects ports and cities around the world with reliable, efficient and responsible container shipping — ocean freight, warehousing and road transport.",
};

export const viewport: Viewport = {
  themeColor: "#f2f1ed",
};

/**
 * Adds `.motion` to <html> before first paint when the visitor accepts motion.
 * Animated elements are only hidden under `.motion`, so the page is fully
 * readable without JavaScript and with prefers-reduced-motion.
 */
const motionScript = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')}catch(e){}`;

export default function PortlineRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
      </head>
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
