"use client";

/**
 * Pre-rendered cinematic mode: draws Blender-rendered frames on a canvas,
 * frame chosen by scroll position. Used when /public/sequence/manifest.json
 * exists AND either the URL has ?sequence or the device can't run WebGL.
 *
 * manifest.json: { "frames": 360, "path": "/sequence/frame_{i}.webp", "pad": 4 }
 *
 * Memory: frames are kept as small compressed blobs; only frames near the
 * playhead are decoded (an LRU of ~40 bitmaps), so 1080p × 360 frames fits.
 * Loading is progressive: every 16th frame first, then filling the gaps, so
 * scrubbing works almost immediately and sharpens as more frames arrive.
 */
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type Manifest = { frames: number; path: string; pad?: number };

export default function ImageSequence() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (root.dataset.mode !== "sequence" && root.dataset.mode !== "static") return;
    if (/[?&]static\b/.test(location.search)) return; // forced static test mode
    gsap.registerPlugin(ScrollTrigger);
    let alive = true;
    let trigger: ScrollTrigger | null = null;
    const bitmaps = new Map<number, ImageBitmap>();
    const ro = new ResizeObserver(() => draw());

    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let blobs: (Blob | null)[] = [];
    let target = 0;

    const decode = async (i: number) => {
      const blob = blobs[i];
      if (!blob || bitmaps.has(i)) return;
      const bmp = await createImageBitmap(blob);
      bitmaps.set(i, bmp);
      if (bitmaps.size > 40) {
        // forget the frame furthest from the playhead
        let far = -1;
        let farD = -1;
        bitmaps.forEach((_, k) => {
          const d = Math.abs(k - target);
          if (d > farD) (farD = d), (far = k);
        });
        bitmaps.get(far)?.close();
        bitmaps.delete(far);
      }
    };

    function draw() {
      if (!blobs.length) return;
      const w = canvas.clientWidth * Math.min(devicePixelRatio, 2);
      const h = canvas.clientHeight * Math.min(devicePixelRatio, 2);
      if (canvas.width !== w || canvas.height !== h) (canvas.width = w), (canvas.height = h);
      // nearest decoded frame to the target
      let best = -1;
      for (let d = 0; d < blobs.length && best < 0; d++) {
        if (bitmaps.has(target - d)) best = target - d;
        else if (bitmaps.has(target + d)) best = target + d;
      }
      if (best !== target) decode(target).then(() => alive && draw());
      const bmp = bitmaps.get(best);
      if (!bmp) return;
      const s = Math.max(w / bmp.width, h / bmp.height); // cover
      ctx.drawImage(bmp, (w - bmp.width * s) / 2, (h - bmp.height * s) / 2, bmp.width * s, bmp.height * s);
    }

    (async () => {
      let man: Manifest;
      try {
        const res = await fetch("/sequence/manifest.json", { cache: "no-cache" });
        if (!res.ok) throw new Error("no sequence");
        man = await res.json();
      } catch {
        if (root.dataset.mode === "sequence") {
          root.dataset.mode = "static";
          window.dispatchEvent(new Event("yard:mode"));
          window.dispatchEvent(new Event("yard:ready"));
          ScrollTrigger.refresh();
        }
        return;
      }
      if (!alive) return;
      root.dataset.mode = "sequence";
      window.dispatchEvent(new Event("yard:mode"));
      ScrollTrigger.refresh();

      const url = (i: number) => man.path.replace("{i}", String(i + 1).padStart(man.pad ?? 4, "0"));
      blobs = new Array(man.frames).fill(null);
      const order: number[] = [];
      for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < man.frames; i += step) if (!order.includes(i)) order.push(i);
      const firstPass = Math.ceil(man.frames / 16);
      let loaded = 0;

      trigger = ScrollTrigger.create({
        trigger: "#story",
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          target = Math.round(self.progress * (man.frames - 1));
          draw();
        },
      });
      ro.observe(canvas);

      // 6 parallel downloads
      let next = 0;
      const worker = async () => {
        while (alive && next < order.length) {
          const i = order[next++];
          try {
            const res = await fetch(url(i));
            if (res.ok) blobs[i] = await res.blob();
          } catch {
            /* missing frame: neighbours will be shown instead */
          }
          loaded++;
          if (loaded <= firstPass) {
            window.dispatchEvent(new CustomEvent("yard:progress", { detail: loaded / firstPass }));
            if (loaded === firstPass) {
              await decode(0);
              draw();
              window.dispatchEvent(new Event("yard:ready"));
            }
          }
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    })();

    return () => {
      alive = false;
      trigger?.kill();
      ro.disconnect();
      bitmaps.forEach((b) => b.close());
      bitmaps.clear();
    };
  }, []);

  return <canvas className="sequence" ref={canvasRef} />;
}
