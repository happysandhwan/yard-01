/**
 * The page. HTML owns the story: every chapter, heading and line of copy
 * lives here, so the page makes sense even if the 3D scene never runs.
 * The canvas (PortScene) sits in a sticky layer behind these sections.
 */
import type { CSSProperties, ReactNode } from "react";
import BeatTracker from "@/components/BeatTracker";
import ChapterNav from "@/components/ChapterNav";
import PortScene from "@/components/PortScene";
import {
  ArrivalIllustration,
  DispatchIllustration,
  OverviewIllustration,
  YardIllustration,
} from "@/components/Illustrations";
import { CHAPTERS, type ChapterId } from "@/scene/config";

/** Section height comes from config.ts so scroll length and timeline match. */
const screens = (id: ChapterId) =>
  ({ "--screens": CHAPTERS.find((c) => c.id === id)!.screens }) as CSSProperties;

function Figure({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <figure className="figure">
      {children}
      <figcaption className="mono">{caption}</figcaption>
    </figure>
  );
}

function Beat({ id, n, title, children }: { id: string; n: string; title: string; children: ReactNode }) {
  return (
    <li className="beat" data-beat={id}>
      <span className="beat__n mono">{n}</span>
      <span className="beat__title">{title}</span>
      <span className="beat__text">{children}</span>
    </li>
  );
}

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#arrival">
        Skip to the story
      </a>

      <header className="site-header">
        <a className="brand" href="#top" aria-label="YARD / 01, back to top">
          YARD <span className="brand__slash">/</span> 01
        </a>
        <ChapterNav />
      </header>

      <main id="story" className="story">
        <div className="stage" aria-hidden="true">
          <PortScene />
          <div className="stage__grid" />
        </div>

        {/* ── HERO ─────────────────────────────────────────── */}
        <section id="top" className="chapter chapter--hero" style={screens("hero")} aria-labelledby="hero-title">
          <div className="chapter__inner">
            <div className="copy copy--hero">
              <p className="kicker mono">Port operations field guide · Berth 01</p>
              <h1 id="hero-title" className="hero-title">
                From ship
                <br />
                to gate.
              </h1>
              <p className="lede">
                Every box in a port has a journey. Follow one orange container through YARD&nbsp;/&nbsp;01 — off the
                ship at golden hour, across the yard, and out onto the road.
              </p>
              <div className="hero-actions">
                <a className="btn" href="#arrival">
                  Start the journey <span aria-hidden="true">↓</span>
                </a>
                <p className="legend mono">
                  <span className="legend__swatch" aria-hidden="true" /> The container we follow
                </p>
              </div>
            </div>
            <Figure caption="Fig. 00 — The terminal: berth, quay crane, yard, gate.">
              <OverviewIllustration />
            </Figure>
          </div>
        </section>

        {/* ── 01 ARRIVAL ───────────────────────────────────── */}
        <section id="arrival" className="chapter" style={screens("arrival")} aria-labelledby="arrival-title" tabIndex={-1}>
          <div className="chapter__inner">
            <div className="copy">
              <p className="chapter-label mono">
                <span className="chapter-label__n">01</span> / Arrival
              </p>
              <h2 id="arrival-title">Every journey starts at the berth.</h2>
              <p>
                The ship is tied up at Berth&nbsp;01 after weeks at sea. High above the deck, the quay crane operator
                rolls out over our container and lowers the spreader to meet it.
              </p>
              <p className="next">
                <span className="mono">Next</span> The crane lifts it ashore.
              </p>
            </div>
            <Figure caption="Fig. 01 — Ship at berth, crane locked on.">
              <ArrivalIllustration />
            </Figure>
          </div>
        </section>

        {/* ── 02 YARD ──────────────────────────────────────── */}
        <section id="yard" className="chapter" style={screens("yard")} aria-labelledby="yard-title" tabIndex={-1}>
          <div className="chapter__inner">
            <div className="copy">
              <p className="chapter-label mono">
                <span className="chapter-label__n">02</span> / Yard
              </p>
              <h2 id="yard-title">Lift. Move. Stage.</h2>
              <ol className="beats" data-beats="yard">
                <Beat id="lift" n="A" title="Lift">
                  The spreader locks the corners and hoists the box clear of the deck.
                </Beat>
                <Beat id="move" n="B" title="Move">
                  The trolley runs back along the boom, over the quay.
                </Beat>
                <Beat id="stage" n="C" title="Stage">
                  The box is set down on a yard stack to wait for its truck.
                </Beat>
              </ol>
              <p className="next">
                <span className="mono">Next</span> A truck is called to the stack.
              </p>
            </div>
            <Figure caption="Fig. 02 — Crane transfer path, ship to stack.">
              <YardIllustration />
            </Figure>
          </div>
        </section>

        {/* ── 03 DISPATCH ──────────────────────────────────── */}
        <section id="dispatch" className="chapter" style={screens("dispatch")} aria-labelledby="dispatch-title" tabIndex={-1}>
          <div className="chapter__inner">
            <div className="copy">
              <p className="chapter-label mono">
                <span className="chapter-label__n">03</span> / Dispatch
              </p>
              <h2 id="dispatch-title">Out through the gate.</h2>
              <ol className="beats" data-beats="dispatch">
                <Beat id="load" n="A" title="Load">
                  A yard gantry moves the box from the stack onto a waiting truck.
                </Beat>
                <Beat id="roll" n="B" title="Roll">
                  The truck follows the lane to Gate&nbsp;03.
                </Beat>
                <Beat id="exit" n="C" title="Gate out">
                  Barrier up. The container leaves the terminal.
                </Beat>
              </ol>
              <a className="btn btn--ghost" href="#top">
                <span aria-hidden="true">↺</span> Replay journey
              </a>
            </div>
            <Figure caption="Fig. 03 — Gantry to truck, truck to gate.">
              <DispatchIllustration />
            </Figure>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <p>
          <span className="mono">YARD / 01</span> is a fictional terminal. A 3D storytelling study built with Next.js,
          Three.js and GSAP.
        </p>
        <a className="mono" href="#top">
          Back to top ↑
        </a>
      </footer>

      <BeatTracker />
    </>
  );
}
