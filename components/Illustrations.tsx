/**
 * Lightweight static drawings, shown instead of the 3D scene when the
 * visitor prefers reduced motion, when WebGL is unavailable, or before
 * JavaScript runs. Plain SVG, no client code.
 */
const MIST = "#E8E7DF";
const SLATE = "#617585";
const ORANGE = "#FF6B35";

function Ground({ waterTo = 180 }: { waterTo?: number }) {
  return (
    <g>
      <rect x="0" y="206" width={waterTo} height="74" fill="#122333" />
      <rect x={waterTo} y="206" width={480 - waterTo} height="74" fill="#1F2E3B" />
      <line x1={waterTo} y1="206" x2="480" y2="206" stroke={MIST} strokeWidth="1.5" />
      {[30, 70, 110, 150].map((x) => (
        <line key={x} x1={x} y1={226 + (x % 3) * 8} x2={x + 22} y2={226 + (x % 3) * 8} stroke={MIST} opacity="0.15" />
      ))}
    </g>
  );
}

function Ship({ withBox = true }: { withBox?: boolean }) {
  return (
    <g>
      <polygon points="10,190 176,190 164,226 22,226" fill="#22313F" stroke={MIST} strokeWidth="1.2" />
      <rect x="16" y="146" width="24" height="44" fill="#cfd2cc" />
      <rect x="16" y="152" width="24" height="5" fill="#0D1721" />
      {[52, 74, 96, 140].map((x, i) => (
        <rect key={x} x={x} y={i % 2 ? 177 : 164} width="20" height={i % 2 ? 13 : 26} fill={SLATE} stroke="#0D1721" />
      ))}
      <rect x="118" y="177" width="20" height="13" fill={SLATE} stroke="#0D1721" />
      {withBox && <rect x="118" y="164" width="20" height="13" fill={ORANGE} />}
    </g>
  );
}

function QuayCrane({ trolleyX = 128, hookY = 150 }: { trolleyX?: number; hookY?: number }) {
  return (
    <g stroke={MIST} strokeWidth="1.6" fill="none">
      <line x1="200" y1="206" x2="200" y2="74" />
      <line x1="236" y1="206" x2="236" y2="74" />
      <line x1="200" y1="120" x2="236" y2="74" opacity="0.6" />
      <line x1="90" y1="72" x2="300" y2="72" strokeWidth="3" />
      <line x1="210" y1="72" x2="218" y2="40" />
      <line x1="226" y1="72" x2="218" y2="40" />
      <line x1="218" y1="40" x2="92" y2="70" opacity="0.6" />
      <line x1="218" y1="40" x2="298" y2="70" opacity="0.6" />
      <rect x={trolleyX - 8} y="74" width="16" height="6" fill={SLATE} />
      <line x1={trolleyX} y1="80" x2={trolleyX} y2={hookY} strokeWidth="1" />
      <rect x={trolleyX - 12} y={hookY} width="24" height="3" fill={SLATE} />
    </g>
  );
}

function YardStack({ x = 262 }: { x?: number }) {
  return (
    <g>
      <rect x={x} y="193" width="20" height="13" fill={SLATE} stroke="#0D1721" />
      <rect x={x + 24} y="180" width="20" height="26" fill="#3C5466" stroke="#0D1721" />
    </g>
  );
}

function Frame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label={label} className="figure__svg">
      <rect width="480" height="280" fill="#0D1721" />
      {children}
    </svg>
  );
}

export function OverviewIllustration() {
  return (
    <Frame label="Overview: a ship at the berth with the orange container on deck, a quay crane, a yard stack, a truck lane and the exit gate.">
      <Ground />
      <Ship />
      <QuayCrane trolleyX={260} hookY={110} />
      <YardStack x={300} />
      <g stroke={MIST} strokeWidth="1.4" fill="none">
        <line x1="430" y1="206" x2="430" y2="150" />
        <line x1="420" y1="150" x2="470" y2="150" strokeWidth="3" />
      </g>
      <text x="398" y="142" fill={MIST} fontFamily="monospace" fontSize="10">GATE 03</text>
      <text x="196" y="226" fill={MIST} fontFamily="monospace" fontSize="10" opacity="0.7">BERTH 01</text>
    </Frame>
  );
}

export function ArrivalIllustration() {
  return (
    <Frame label="Arrival: the quay crane trolley is above the orange container on the ship's deck, spreader lowered onto it.">
      <Ground />
      <Ship />
      <QuayCrane trolleyX={128} hookY={160} />
      <g stroke={ORANGE} strokeWidth="2" fill="none">
        <path d="M112 158 v-6 h6 M144 158 v-6 h-6 M112 183 v6 h6 M144 183 v6 h-6" />
      </g>
      <text x="196" y="226" fill={MIST} fontFamily="monospace" fontSize="10" opacity="0.7">BERTH 01</text>
    </Frame>
  );
}

export function YardIllustration() {
  const step = (x: number, y: number, n: string, label: string) => (
    <g>
      <circle cx={x} cy={y} r="9" fill="#0D1721" stroke={ORANGE} strokeWidth="1.5" />
      <text x={x} y={y + 3.5} fill={ORANGE} fontFamily="monospace" fontSize="10" textAnchor="middle">{n}</text>
      <text x={x + 14} y={y + 4} fill={MIST} fontFamily="monospace" fontSize="10">{label}</text>
    </g>
  );
  return (
    <Frame label="Yard: the container is lifted off the ship, moved along the crane boom over the quay, and lowered onto a yard stack.">
      <Ground />
      <Ship withBox={false} />
      <rect x="118" y="164" width="20" height="13" fill="none" stroke={MIST} strokeDasharray="3 3" opacity="0.5" />
      <QuayCrane trolleyX={272} hookY={177} />
      <YardStack x={262} />
      <rect x="262" y="180" width="20" height="13" fill={ORANGE} />
      <path d="M128 160 V100 H272 V176" fill="none" stroke={ORANGE} strokeWidth="1.6" strokeDasharray="4 4" />
      {step(128, 128, "1", "LIFT")}
      {step(172, 100, "2", "MOVE")}
      {step(272, 140, "3", "STAGE")}
    </Frame>
  );
}

export function DispatchIllustration() {
  return (
    <Frame label="Dispatch: a yard gantry has set the container on a truck, which drives along the lane and out through Gate 03.">
      <rect x="0" y="206" width="480" height="74" fill="#1F2E3B" />
      <line x1="0" y1="206" x2="480" y2="206" stroke={MIST} strokeWidth="1.5" />
      <line x1="0" y1="243" x2="480" y2="243" stroke={MIST} strokeDasharray="10 10" opacity="0.4" />
      <g stroke={MIST} strokeWidth="1.6" fill="none">
        <line x1="50" y1="206" x2="50" y2="100" />
        <line x1="150" y1="206" x2="150" y2="100" />
        <line x1="44" y1="100" x2="156" y2="100" strokeWidth="3" />
        <line x1="100" y1="104" x2="100" y2="150" strokeWidth="1" />
      </g>
      <rect x="64" y="193" width="20" height="13" fill={SLATE} stroke="#0D1721" />
      <g>
        <rect x="246" y="188" width="44" height="4" fill="#3a4b5a" />
        <rect x="248" y="166" width="40" height="22" fill={ORANGE} />
        <rect x="292" y="174" width="14" height="18" fill="#D9D8CF" />
        {[256, 268, 300].map((x) => (
          <circle key={x} cx={x} cy="198" r="5" fill="#0c1319" stroke={MIST} strokeWidth="1" />
        ))}
      </g>
      <path d="M318 182 h40 m-8 -6 l8 6 l-8 6" stroke={ORANGE} strokeWidth="1.8" fill="none" />
      <g stroke={MIST} strokeWidth="1.6" fill="none">
        <line x1="400" y1="206" x2="400" y2="130" />
        <line x1="392" y1="130" x2="470" y2="130" strokeWidth="3" />
        <line x1="404" y1="190" x2="430" y2="150" stroke={ORANGE} />
      </g>
      <rect x="408" y="108" width="62" height="18" fill="#0D1721" stroke={MIST} />
      <text x="414" y="121" fill={MIST} fontFamily="monospace" fontSize="10">GATE 03</text>
      <text x="112" y="230" fill={MIST} fontFamily="monospace" fontSize="10" opacity="0.7">LOAD</text>
      <text x="250" y="230" fill={MIST} fontFamily="monospace" fontSize="10" opacity="0.7">ROLL</text>
      <text x="390" y="230" fill={MIST} fontFamily="monospace" fontSize="10" opacity="0.7">GATE OUT</text>
    </Frame>
  );
}
