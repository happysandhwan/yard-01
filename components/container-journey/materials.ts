/**
 * Shared textures + materials for the Container Journey scene.
 * Real scanned container steel (public/assets/textures/container_side) is
 * converted to a neutral weathering map so any paint colour can sit on it.
 * Everything is created once and reused (and disposed with the scene).
 */
import * as THREE from "three";

const SCAN = "/assets/textures/container_side";

let cache: ReturnType<typeof build> | null = null;

export function getJourneyMaterials() {
  if (!cache) cache = build();
  return cache;
}

export function disposeJourneyMaterials() {
  if (!cache) return;
  Object.values(cache.textures).forEach((t) => t.dispose());
  Object.values(cache.materials).forEach((m) => m.dispose());
  cache = null;
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Scanned paint → neutral, bright weathering (mean ≈ 0.92) that tints well. */
function weatheringMap(onReady: () => void) {
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  const img = new Image();
  img.onload = () => {
    const size = 1024;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0, size, size);
    const d = g.getImageData(0, 0, size, size);
    let sum = 0;
    for (let i = 0; i < d.data.length; i += 4) sum += 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
    const mean = sum / (d.data.length / 4);
    for (let i = 0; i < d.data.length; i += 4) {
      const l = 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
      const v = Math.max(0, Math.min(255, 236 + (l - mean) * 1.6));
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    }
    g.putImageData(d, 0, 0);
    tex.image = c;
    tex.needsUpdate = true;
    onReady();
  };
  img.onerror = onReady;
  img.src = `${SCAN}/color.jpg`;
  return tex;
}

function scanTexture(file: string, onReady: () => void) {
  const t = new THREE.TextureLoader().load(`${SCAN}/${file}`, onReady, undefined, onReady);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Black / yellow hazard stripes for spreader end beams. */
function stripes() {
  const t = canvasTexture(512, 64, (g) => {
    g.fillStyle = "#f1b41c";
    g.fillRect(0, 0, 512, 64);
    g.fillStyle = "#141414";
    for (let x = -64; x < 576; x += 64) {
      g.beginPath();
      g.moveTo(x, 64);
      g.lineTo(x + 32, 64);
      g.lineTo(x + 64, 0);
      g.lineTo(x + 32, 0);
      g.closePath();
      g.fill();
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function fontFamily() {
  if (typeof document === "undefined") return "Arial";
  return getComputedStyle(document.body).fontFamily || "Arial";
}

/** Portline mark + wordmark for the white container's long sides. */
function drawLogo(g: CanvasRenderingContext2D) {
  {
    g.clearRect(0, 0, 2048, 512);
    const h = 300;
    const y = 106;
    // two forward-slanted bars (same construction as the site logo)
    g.fillStyle = "#ff5800";
    const bar = (x: number) => {
      g.beginPath();
      g.moveTo(x + 0.28 * h, y);
      g.lineTo(x + 0.5 * h, y);
      g.lineTo(x + 0.25 * h, y + h);
      g.lineTo(x + 0.03 * h, y + h);
      g.closePath();
      g.fill();
    };
    bar(40);
    bar(40 + 0.44 * h);
    g.fillStyle = "#0b0b0b";
    g.font = `800 ${h * 1.02}px ${fontFamily()}`;
    g.textBaseline = "alphabetic";
    (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${-0.05 * h}px`;
    g.fillText("Portline", 40 + 1.08 * h, y + h * 0.9);
  }
}

function logo() {
  const t = canvasTexture(2048, 512, drawLogo);
  // Redraw once the brand font is available (the first draw may use a fallback)
  if (typeof document !== "undefined" && document.fonts)
    document.fonts.ready.then(() => {
      const g = (t.image as HTMLCanvasElement).getContext("2d");
      if (!g) return;
      drawLogo(g);
      t.needsUpdate = true;
    });
  return t;
}

/** ISO owner code + type plate, stencilled on the doors. */
export function markings(code: string, dark: boolean) {
  return canvasTexture(1024, 1024, (g) => {
    g.clearRect(0, 0, 1024, 1024);
    g.fillStyle = dark ? "rgba(20,20,20,0.92)" : "rgba(245,245,240,0.92)";
    g.font = `700 74px "Arial Narrow", Arial, sans-serif`;
    g.fillText(code, 60, 130);
    g.font = `700 64px "Arial Narrow", Arial, sans-serif`;
    g.fillText("45G1", 60, 215);
    g.font = `600 30px "Arial Narrow", Arial, sans-serif`;
    ["MAX. GROSS  32,500 KG", "TARE          3,780 KG", "NET          28,720 KG", "CU. CAP.        67.7 CU.M."].forEach((l, i) =>
      g.fillText(l, 60, 300 + i * 40),
    );
    // CSC plate
    g.fillStyle = dark ? "rgba(30,30,30,0.5)" : "rgba(240,240,236,0.6)";
    g.fillRect(60, 520, 200, 120);
  });
}

function build() {
  // Resolves once the scanned maps are decoded (frameloop="demand" needs a fresh frame then)
  let pending = 3;
  let resolve!: () => void;
  const ready = new Promise<void>((r) => (resolve = r));
  const done = () => --pending === 0 && resolve();
  const weathering = weatheringMap(done);
  const normal = scanTexture("normal.jpg", done);
  const rough = scanTexture("roughness.jpg", done);
  const stripeTex = stripes();
  const logoTex = logo();

  const paint = (color: string) =>
    new THREE.MeshStandardMaterial({
      color,
      map: weathering,
      normalMap: normal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughnessMap: rough,
      roughness: 0.62,
      metalness: 0.28,
    });

  const materials = {
    navy: paint("#1e2d4a"),
    orange: paint("#e0561a"),
    white: paint("#edefee"),
    castings: new THREE.MeshStandardMaterial({ color: "#2b2b2b", roughness: 0.55, metalness: 0.6 }),
    steelDark: new THREE.MeshStandardMaterial({ color: "#3a3d40", roughness: 0.45, metalness: 0.75 }),
    bars: new THREE.MeshStandardMaterial({ color: "#9a9c9c", roughness: 0.35, metalness: 0.9 }),
    stackerPaint: new THREE.MeshPhysicalMaterial({
      color: "#178aa6",
      roughness: 0.38,
      metalness: 0.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
    }),
    boom: new THREE.MeshPhysicalMaterial({ color: "#16181a", roughness: 0.45, metalness: 0.3, clearcoat: 0.35 }),
    spreaderYellow: new THREE.MeshPhysicalMaterial({ color: "#f1b41c", roughness: 0.42, metalness: 0.2, clearcoat: 0.4 }),
    stripes: new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.5, metalness: 0.2 }),
    chrome: new THREE.MeshStandardMaterial({ color: "#e8eaec", roughness: 0.12, metalness: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: "#141414", roughness: 0.92, metalness: 0 }),
    rim: new THREE.MeshStandardMaterial({ color: "#2a2c2e", roughness: 0.4, metalness: 0.7 }),
    rimSilver: new THREE.MeshStandardMaterial({ color: "#c9ccce", roughness: 0.25, metalness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#0f1820",
      roughness: 0.04,
      metalness: 0.1,
      transparent: true,
      opacity: 0.82,
      envMapIntensity: 1.6,
    }),
    truckPaint: new THREE.MeshPhysicalMaterial({
      color: "#17181a",
      roughness: 0.5,
      metalness: 0.35,
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
    }),
    chassisBlack: new THREE.MeshStandardMaterial({ color: "#121314", roughness: 0.6, metalness: 0.4 }),
    plasticBlack: new THREE.MeshStandardMaterial({ color: "#1c1d1f", roughness: 0.7, metalness: 0 }),
    light: new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff6e8", emissiveIntensity: 0.6, roughness: 0.1 }),
    tailLight: new THREE.MeshStandardMaterial({ color: "#8a0c0c", emissive: "#5a0505", emissiveIntensity: 0.4, roughness: 0.2 }),
    amber: new THREE.MeshStandardMaterial({ color: "#ff9d1c", emissive: "#a35500", emissiveIntensity: 0.3, roughness: 0.2 }),
    logo: new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, roughness: 0.55, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 }),
  };

  return {
    textures: { weathering, normal, rough, stripeTex, logoTex } as Record<string, THREE.Texture>,
    materials,
    ready,
  };
}

export type JourneyMaterials = ReturnType<typeof getJourneyMaterials>["materials"];
