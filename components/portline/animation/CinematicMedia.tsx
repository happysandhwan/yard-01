"use client";

/**
 * CinematicMedia — the replaceable media layer behind each section.
 *
 *   type "image"     Next.js optimised still (optional mobile art direction)
 *   type "video"     muted film (looping, or played once and held on its last
 *                    frame), paused while off-screen; optional portrait cut
 *   type "sequence"  canvas image sequence scrubbed by scroll through the
 *                    nearest <section> (frames: `${src}/0001.webp` …)
 *
 * It always fills its parent (absolute inset-0). Sections animate the
 * wrapper around it, never the media itself, so swapping a still for a
 * film or a frame sequence needs no layout or animation changes.
 */
import Image, { getImageProps, type StaticImageData } from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import { ScrollTrigger } from "@/lib/animations";

type Src = string | StaticImageData;

export type CinematicMediaProps = {
  type: "image" | "video" | "sequence";
  src: Src;
  alt: string;
  /** Portrait / small-screen crop (image, or video file for ≤ 767px). */
  mobileSrc?: Src;
  /** Poster still for video and sequence (shown until frames are ready). */
  poster?: string;
  /** Poster for the small-screen video cut. */
  mobilePoster?: string;
  /** Video: loop (default) or play once and hold the final frame. */
  loop?: boolean;
  /** Number of frames for type "sequence". */
  frameCount?: number;
  objectPosition?: string;
  mobileObjectPosition?: string;
  /** Above-the-fold media: preload and fetch with high priority. */
  preload?: boolean;
  sizes?: string;
  quality?: number;
  className?: string;
};

const fill = "absolute inset-0 h-full w-full object-cover";

export default function CinematicMedia(props: CinematicMediaProps) {
  if (props.type === "video") return <VideoMedia {...props} />;
  if (props.type === "sequence") return <SequenceMedia {...props} />;
  return <ImageMedia {...props} />;
}

/* ── Image ───────────────────────────────────────────────── */

function ImageMedia({
  src,
  mobileSrc,
  alt,
  objectPosition = "50% 50%",
  mobileObjectPosition,
  preload,
  sizes = "100vw",
  quality = 82,
  className = "",
}: CinematicMediaProps) {
  const placeholder = typeof src === "object" && src.blurDataURL ? "blur" : "empty";

  if (!mobileSrc) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        quality={quality}
        preload={preload}
        loading={preload ? "eager" : "lazy"}
        placeholder={placeholder}
        className={`${fill} ${className}`}
        style={
          {
            objectPosition: `var(--media-pos, ${objectPosition})`,
            "--media-pos-mobile": mobileObjectPosition ?? objectPosition,
          } as CSSProperties
        }
        data-media-img=""
      />
    );
  }

  // Art direction: a separate crop for portrait screens.
  const common = { alt, sizes, quality, fill: true } as const;
  const { props: desktop } = getImageProps({ ...common, src, preload });
  const { props: mobile } = getImageProps({ ...common, src: mobileSrc, preload });
  const { srcSet: desktopSet, ...imgProps } = desktop;
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktopSet} sizes={sizes} />
      <source media="(max-width: 767px)" srcSet={mobile.srcSet} sizes={sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from imgProps */}
      <img
        {...imgProps}
        className={`${fill} ${className}`}
        style={
          {
            ...imgProps.style,
            objectPosition: `var(--media-pos, ${objectPosition})`,
            "--media-pos-mobile": mobileObjectPosition ?? objectPosition,
          } as CSSProperties
        }
        fetchPriority={preload ? "high" : undefined}
        loading={preload ? "eager" : "lazy"}
        data-media-img=""
      />
    </picture>
  );
}

/* ── Video ───────────────────────────────────────────────── */

const srcOf = (s: Src) => (typeof s === "string" ? s : s.src);
const SMALL = "(max-width: 767px)";

function VideoMedia({
  src,
  mobileSrc,
  poster,
  mobilePoster,
  alt,
  objectPosition = "50% 50%",
  mobileObjectPosition,
  loop = true,
  preload,
  className = "",
}: CinematicMediaProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // the right poster for the screen (the attribute can't be art-directed)
    if (mobilePoster && matchMedia(SMALL).matches) video.poster = mobilePoster;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // poster only
    const io = new IntersectionObserver(([entry]) => {
      // a play-once film stays on its final frame instead of restarting
      if (entry.isIntersecting) {
        if (!video.ended) video.play().catch(() => {});
      } else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, [mobilePoster]);

  return (
    <video
      ref={ref}
      className={`${fill} ${className}`}
      style={
        {
          objectPosition: `var(--media-pos, ${objectPosition})`,
          "--media-pos-mobile": mobileObjectPosition ?? objectPosition,
        } as CSSProperties
      }
      poster={poster}
      muted
      loop={loop}
      playsInline
      preload={preload ? "auto" : "metadata"}
      aria-label={alt}
      data-media-video=""
    >
      {mobileSrc ? <source src={srcOf(mobileSrc)} type="video/mp4" media={SMALL} /> : null}
      <source src={srcOf(src)} type="video/mp4" />
    </video>
  );
}

/* ── Image sequence ──────────────────────────────────────── */

function SequenceMedia({ src, frameCount = 0, poster, alt, className = "" }: CinematicMediaProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || frameCount < 1) return;
    const base = typeof src === "string" ? src : src.src;
    const frames: HTMLImageElement[] = [];
    let current = -1;

    const draw = (index: number) => {
      const img = frames[index];
      if (!img?.complete || !img.naturalWidth) return;
      current = index;
      const { width: cw, height: ch } = canvas;
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      draw(Math.max(current, 0));
    };

    for (let i = 0; i < frameCount; i++) {
      const img = new window.Image();
      img.decoding = "async";
      img.src = `${base}/${String(i + 1).padStart(4, "0")}.webp`;
      if (i === 0) img.onload = resize;
      frames.push(img);
    }

    const trigger = ScrollTrigger.create({
      trigger: canvas.closest("section") ?? canvas,
      start: "top bottom",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        const index = Math.round(self.progress * (frameCount - 1));
        if (index !== current) draw(index);
      },
    });

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => {
      trigger.kill();
      ro.disconnect();
    };
  }, [src, frameCount]);

  return (
    <canvas
      ref={canvasRef}
      className={`${fill} ${className}`}
      role="img"
      aria-label={alt}
      style={poster ? { backgroundImage: `url(${poster})`, backgroundSize: "cover" } : undefined}
    />
  );
}
