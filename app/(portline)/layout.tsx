import type { Metadata, Viewport } from "next";
import type React from "react";
import { Manrope } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import SmoothScroll from "@/components/portline/animation/SmoothScroll";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Portline — Moving the world.",
  description:
    "Portline connects ports and cities around the world with reliable, efficient and responsible container shipping — ocean freight, warehousing and road transport.",
};

export const viewport: Viewport = {
  themeColor: "#f8f8f6",
};

/**
 * Adds `.motion` to <html> before first paint when the visitor accepts motion.
 * Animated elements are only hidden under `.motion`, so the page is fully
 * readable without JavaScript and with prefers-reduced-motion.
 */
const motionScript = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')}catch(e){}`;

export default function PortlineRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable} suppressHydrationWarning>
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
