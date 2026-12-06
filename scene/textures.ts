/**
 * Procedural textures, painted on <canvas> at load time.
 * This is what makes surfaces read as "real" (corrugated steel, grime,
 * asphalt, concrete joints, lit windows) without downloading any images.
 */
import * as THREE from "three";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement, opts: { color?: boolean; repeat?: [number, number] } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (opts.color !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...opts.repeat);
  }
  return t;
}

/** Sprinkle per-pixel noise over a canvas (cheap "grain" for surfaces). */
function grain(g: CanvasRenderingContext2D, w: number, h: number, amount: number) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

/* ─── Shipping container ─── */

/** Colour map: white base (tinted per container), steel frame, rust + grime. */
export function containerColorMap() {
  const [c, g] = canvas(512, 128);
  g.fillStyle = "#f2f2f0";
  g.fillRect(0, 0, 512, 128);
  // grime streaks running down from the roof rail
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 512;
    const len = 20 + Math.random() * 90;
    const grad = g.createLinearGradient(0, 6, 0, 6 + len);
    grad.addColorStop(0, `rgba(40,30,25,${0.08 + Math.random() * 0.12})`);
    grad.addColorStop(1, "rgba(40,30,25,0)");
    g.fillStyle = grad;
    g.fillRect(x, 6, 1 + Math.random() * 3, len);
  }
  // dirt along the bottom rail
  const dirt = g.createLinearGradient(0, 128, 0, 90);
  dirt.addColorStop(0, "rgba(45,35,28,0.35)");
  dirt.addColorStop(1, "rgba(45,35,28,0)");
  g.fillStyle = dirt;
  g.fillRect(0, 90, 512, 38);
  // rust spots
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(110,55,30,${0.08 + Math.random() * 0.18})`;
    g.beginPath();
    g.arc(Math.random() * 512, Math.random() * 128, 1 + Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // frame: roof/bottom rails and corner posts (darker, shows as structure)
  g.fillStyle = "rgba(0,0,0,0.28)";
  g.fillRect(0, 0, 512, 6);
  g.fillRect(0, 120, 512, 8);
  g.fillRect(0, 0, 10, 128);
  g.fillRect(502, 0, 10, 128);
  grain(g, 512, 128, 14);
  return toTexture(c);
}

/** Normal map: trapezoid corrugation, the signature look of a container wall. */
export function containerNormalMap() {
  const W = 512;
  const H = 128;
  const [c, g] = canvas(W, H);
  const img = g.createImageData(W, H);
  const ribs = 28;
  const period = W / ribs;
  const profile = (x: number) => {
    const p = (x % period) / period; // 0..1 across one rib
    if (p < 0.2) return p / 0.2; // slope up
    if (p < 0.5) return 1; // outer face
    if (p < 0.7) return 1 - (p - 0.5) / 0.2; // slope down
    return 0; // inner face
  };
  for (let y = 0; y < H; y++) {
    const flat = y < 6 || y > 119; // rails are flat
    for (let x = 0; x < W; x++) {
      const dh = flat || x < 10 || x > 501 ? 0 : (profile(x + 1) - profile(x - 1)) * 2.2;
      const nx = -dh;
      const len = Math.hypot(nx, 1);
      const i = (y * W + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = 128;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return toTexture(c, { color: false });
}

/* ─── Ground ─── */

export function asphaltMap(repeat: [number, number]) {
  const [c, g] = canvas(512, 512);
  g.fillStyle = "#4a4f53";
  g.fillRect(0, 0, 512, 512);
  // patches + oil stains
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? "20,22,24" : "90,94,96"},${0.05 + Math.random() * 0.08})`;
    g.beginPath();
    g.ellipse(Math.random() * 512, Math.random() * 512, 10 + Math.random() * 60, 6 + Math.random() * 30, Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  grain(g, 512, 512, 36);
  return toTexture(c, { repeat });
}

export function concreteMap(repeat: [number, number]) {
  const [c, g] = canvas(512, 512);
  g.fillStyle = "#7a7c79";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(30,30,30,${0.03 + Math.random() * 0.06})`;
    g.beginPath();
    g.ellipse(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 80, 10 + Math.random() * 40, Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // slab joints
  g.strokeStyle = "rgba(20,20,20,0.35)";
  g.lineWidth = 2;
  g.strokeRect(1, 1, 510, 510);
  g.beginPath();
  g.moveTo(256, 0);
  g.lineTo(256, 512);
  g.stroke();
  grain(g, 512, 512, 26);
  return toTexture(c, { repeat });
}

/* ─── Water ripples (tileable normal map for the Water shader) ─── */
export function waterNormalMap() {
  const N = 256;
  const [c, g] = canvas(N, N);
  const img = g.createImageData(N, N);
  const waves = Array.from({ length: 10 }, () => ({
    kx: Math.round((Math.random() - 0.5) * 16),
    ky: Math.round((Math.random() - 0.5) * 16) || 1,
    a: 0.3 + Math.random(),
    p: Math.random() * Math.PI * 2,
  }));
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let dx = 0;
      let dy = 0;
      for (const w of waves) {
        const phase = ((w.kx * x + w.ky * y) / N) * Math.PI * 2 + w.p;
        const k = Math.cos(phase) * w.a * 0.12;
        dx += k * w.kx;
        dy += k * w.ky;
      }
      const len = Math.hypot(dx, dy, 1);
      const i = (y * N + x) * 4;
      img.data[i] = (-dx / len * 0.5 + 0.5) * 255;
      img.data[i + 1] = (-dy / len * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = toTexture(c, { color: false });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ─── Ship accommodation windows ─── */
export function windowMaps() {
  const [c, g] = canvas(256, 256);
  const [e, ge] = canvas(256, 256);
  g.fillStyle = "#e4e3dd";
  g.fillRect(0, 0, 256, 256);
  ge.fillStyle = "#000";
  ge.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 9; col++) {
      const x = 10 + col * 27;
      const y = 18 + row * 34;
      g.fillStyle = "#1a2530";
      g.fillRect(x, y, 18, 12);
      if (Math.random() < 0.35) {
        ge.fillStyle = "#ffcf8a";
        ge.fillRect(x, y, 18, 12);
      }
    }
  }
  grain(g, 256, 256, 10);
  return { map: toTexture(c), emissiveMap: toTexture(e) };
}

/* ─── Soft glow for lamps (used as additive sprite) ─── */
export function glowTexture() {
  const [c, g] = canvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.2, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return toTexture(c);
}

/* ─── Painted text (ground markings, signs, container codes) ─── */
export function textTexture(
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  w = 1024,
  h = 256,
) {
  const [c, g] = canvas(w, h);
  draw(g, w, h);
  return toTexture(c);
}

export const STENCIL = (px: number) => `700 ${px}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
