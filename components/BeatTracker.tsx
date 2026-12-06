"use client";

/**
 * Highlights the current beat (Lift / Move / Stage, Load / Roll / Gate out)
 * in the chapter copy. It reads the same BEATS config as the 3D timeline,
 * so the text and the animation can never drift apart.
 * In static mode it does nothing: all beats are simply listed.
 */
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BEATS, TIMELINE_LENGTH, chapterWindows } from "@/scene/config";

type BeatChapter = keyof typeof BEATS;

function paint(time: number | null) {
  (Object.keys(BEATS) as BeatChapter[]).forEach((chapter) => {
    const items = document.querySelectorAll<HTMLElement>(`[data-beats="${chapter}"] [data-beat]`);
    if (time === null) {
      items.forEach((el) => el.removeAttribute("data-state"));
      return;
    }
    const [a, b] = chapterWindows(chapter).play;
    const f = (time - a) / (b - a);
    const beats = BEATS[chapter];
    let current = -1;
    beats.forEach((beat, i) => {
      if (f >= beat.from) current = i;
    });
    const finished = f >= beats[beats.length - 1].to;
    items.forEach((el, i) => {
      const state = i < current || (finished && i === current) ? "done" : i === current ? "active" : "todo";
      el.dataset.state = state;
    });
  });
}

export default function BeatTracker() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const is3d = () => document.documentElement.dataset.mode === "3d";
    const update = (self: ScrollTrigger) => paint(is3d() ? self.progress * TIMELINE_LENGTH : null);
    const st = ScrollTrigger.create({
      trigger: "#story",
      start: "top top",
      end: "bottom bottom",
      onUpdate: update,
      onRefresh: update,
    });
    const onMode = () => update(st);
    window.addEventListener("yard:mode", onMode);
    return () => {
      st.kill();
      window.removeEventListener("yard:mode", onMode);
    };
  }, []);
  return null;
}
