"use client";

/**
 * The ONE persistent WebGL canvas. Mounted once, never remounted per
 * section. Loads assets (reporting real progress to the preloader),
 * builds the scene, links the master timeline to scroll, renders.
 *
 * If WebGL fails or the visitor prefers reduced motion, <html data-mode>
 * becomes "static" and the CSS shows the still illustrations instead.
 */
import { useEffect, useRef } from "react";
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FRAMING, LIGHT } from "@/scene/config";
import { loadAssets } from "@/scene/assets";
import { applyState, buildPort, followShadow } from "@/scene/build";
import { updateCamera } from "@/scene/camera";
import { buildTimeline, initialState } from "@/scene/timeline";

export function switchToStatic() {
  document.documentElement.dataset.mode = "static";
  window.dispatchEvent(new Event("yard:mode"));
  window.dispatchEvent(new Event("yard:ready"));
  ScrollTrigger.refresh();
}

const progress = (p: number) => window.dispatchEvent(new CustomEvent("yard:progress", { detail: p }));

export default function PortScene() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (document.documentElement.dataset.mode !== "3d") return;
    gsap.registerPlugin(ScrollTrigger);
    const host = hostRef.current!;
    let cancelled = false;
    let teardown: () => void = () => {};

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      switchToStatic();
      return;
    }
    const isMobile = window.innerWidth < FRAMING.mobileBreakpoint || matchMedia("(pointer: coarse)").matches;
    let dpr = Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHT.exposure;
    host.appendChild(renderer.domElement);

    // Give the preloader a moment to paint, then load
    loadAssets(renderer, progress).then((assets) => {
      if (cancelled) {
        renderer.dispose();
        return;
      }
      const rig = buildPort(renderer, assets, { shadows: !isMobile, reflections: !isMobile });
      const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 9000);
      const lookTarget = new THREE.Vector3();
      const state = initialState();
      const tl = buildTimeline(state);

      // One master timeline, scrubbed by the scroll position of #story
      const trigger = ScrollTrigger.create({
        trigger: "#story",
        start: "top top",
        end: "bottom bottom",
        scrub: true, // Lenis already smooths the scroll; keep the scene in exact sync
        animation: tl,
      });

      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (!w || !h) return;
        const f = w < FRAMING.mobileBreakpoint ? FRAMING.mobile : FRAMING.desktop;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.setViewOffset(w, h, f.offsetX * w, f.offsetY * h, w, h);
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(host);
      resize();

      let onScreen = true;
      const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
      io.observe(host);

      // Adaptive resolution: if frames are slow for ~1.5 s, render fewer pixels
      let slowFrames = 0;
      const tick = (_t: number, deltaMs: number) => {
        if (!onScreen) return;
        rig.tick(Math.min(deltaMs, 50) / 1000);
        applyState(rig, state);
        updateCamera(camera, state.t, rig.frames, lookTarget);
        followShadow(rig, lookTarget);
        renderer.render(rig.scene, camera);
        if (deltaMs > 26 && dpr > 1) {
          if (++slowFrames > 90) {
            dpr = Math.max(1, dpr - 0.25);
            renderer.setPixelRatio(dpr);
            resize();
            slowFrames = 0;
          }
        } else slowFrames = Math.max(0, slowFrames - 1);
      };
      gsap.ticker.add(tick);

      // Render one frame, then reveal the page
      applyState(rig, state);
      updateCamera(camera, state.t, rig.frames, lookTarget);
      renderer.compile(rig.scene, camera);
      renderer.render(rig.scene, camera);
      host.dataset.ready = "true";
      window.dispatchEvent(new Event("yard:ready"));

      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      const onMotion = (e: MediaQueryListEvent) => e.matches && (teardown(), switchToStatic());
      const onLost = (e: Event) => (e.preventDefault(), teardown(), switchToStatic());
      motion.addEventListener("change", onMotion);
      renderer.domElement.addEventListener("webglcontextlost", onLost);

      let torn = false;
      teardown = () => {
        if (torn) return;
        torn = true;
        gsap.ticker.remove(tick);
        trigger.kill();
        tl.kill();
        ro.disconnect();
        io.disconnect();
        motion.removeEventListener("change", onMotion);
        renderer.domElement.removeEventListener("webglcontextlost", onLost);
        rig.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    });

    return () => {
      cancelled = true;
      teardown();
    };
  }, []);

  return <div className="scene" ref={hostRef} />;
}
