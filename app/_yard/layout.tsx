import type { Metadata, Viewport } from "next";
import type React from "react";
import { Manrope } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

// One premium grotesk for everything: tight display headings, calm body.
const manrope = Manrope({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "YARD / 01 — Moving the world",
  description:
    "A cinematic scroll story: follow one orange container from the open ocean, through the port, onto the road.",
};

export const viewport: Viewport = {
  themeColor: "#071725",
};

/**
 * Runs before first paint and picks how the story is shown:
 *   "3d"       real-time WebGL (default when supported)
 *   "sequence" pre-rendered frames (add ?sequence, needs /public/sequence)
 *   "static"   stills + text: reduced motion, no WebGL, or no JavaScript
 * Add ?static to the URL to force the fallback for testing.
 */
const modeScript = `(function(){try{
var d=document.documentElement,q=location.search;
if(/[?&]static\\b/.test(q))return;
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
if(/[?&]sequence\\b/.test(q)){d.dataset.mode='sequence';d.classList.add('is-loading');return;}
var c=document.createElement('canvas');
var g=c.getContext('webgl2')||c.getContext('webgl');
if(!g)return;
var x=g.getExtension('WEBGL_lose_context');if(x)x.loseContext();
d.dataset.mode='3d';d.classList.add('is-loading');
}catch(e){}})();`;

export default function YardRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-mode="static" className={manrope.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: modeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
