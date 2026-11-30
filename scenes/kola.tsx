// ============================================================================
// kola — film aktif. Satu sumbu: turun. Semua yang bergerak adalah objek:
// tanah, menara, batang bor, dinding lubang, gauge, pelat logam.
//
// Aturan yang dipakai di sini (docs/VISUAL-MEMORY.md):
//   · tidak ada partikel / debu / bintik bergerak — tekstur hanya statis
//   · setiap garis punya ujung, label, dan satuan
//   · satu angka besar per plat, sisanya keterangan
//   · gerak utama per bab: kamera turun; angka berhenti di takik
// ============================================================================
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

import {
  CH,
  P,
  PLATES,
  T,
  VIDEO_SPEC,
  CAPS,
  DEPTH_TICKS,
  FINDINGS,
  KOLA_FACTS,
  SCALE_ROWS,
  clamp01,
  depthY,
  easeInOutCubic,
  easeOutCubic,
  fmtM,
  hash,
  nf,
  prog,
} from './script';
import { CHAPTERS_CARDS } from './kola/cards';

const W = 1440;
const H = 2560;

// ---------------------------------------------------------------------------
// waktu
// ---------------------------------------------------------------------------

/** absolute seconds of the film at the current frame */
const useSec = (): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** index of the chapter that contains `sec` */
const chAt = (sec: number): number => {
  for (let i = CH.length - 1; i >= 0; i -= 1) if (sec >= CH[i].start) return i;
  return 0;
};

/** chapter-local time + duration */
const useChapter = (i: number) => {
  const sec = useSec();
  const c = CH[i];
  return { sec, t: sec - c.start, dur: c.dur, live: sec >= c.start && sec < c.end };
};

// ---------------------------------------------------------------------------
// tekstur statis (satu lapis, tidak bergerak)
// ---------------------------------------------------------------------------

const Grain: React.FC<{ opacity?: number; seed?: number }> = ({ opacity = 0.05, seed = 3 }) => {
  const frame = useCurrentFrame();
  const rows = 260;
  const cols = 146;
  const cells: React.ReactNode[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const v = hash(x * 7 + seed, y * 13 + seed, 1);
      if (v > 0.82) {
        cells.push(
          <rect
            key={`${x}-${y}`}
            x={x * 10}
            y={y * 10}
            width={10}
            height={10}
            fill={P.chalk}
            opacity={(v - 0.82) * 2.2}
          />,
        );
      }
    }
  }
  // frame dipakai supaya lapisan ini tidak di-cache sebagai gambar diam oleh
  // browser; nilainya konstan supaya tidak ada gerak acak.
  return (
    <g opacity={opacity} data-f={frame % 2}>
      {cells}
    </g>
  );
};

const Vignette: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      background:
        'radial-gradient(120% 78% at 50% 42%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.32) 78%, rgba(0,0,0,0.66) 100%)',
    }}
  />
);

// ---------------------------------------------------------------------------
// huruf
// ---------------------------------------------------------------------------

const Mono: React.FC<{
  x: number;
  y: number;
  text: string;
  size?: number;
  color?: string;
  tracking?: number;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  weight?: number;
}> = ({ x, y, text, size = 20, color = P.mist, tracking = 0.14, anchor = 'start', opacity = 1, weight = 400 }) => (
  <text
    x={x}
    y={y}
    fill={color}
    opacity={opacity}
    fontFamily={T.mono}
    fontSize={size}
    fontWeight={weight}
    letterSpacing={`${tracking}em`}
    textAnchor={anchor}
  >
    {text}
  </text>
);

const Display: React.FC<{
  x: number;
  y: number;
  text: string;
  size: number;
  color?: string;
  anchor?: 'start' | 'middle' | 'end';
  opacity?: number;
  tracking?: number;
}> = ({ x, y, text, size, color = P.chalk, anchor = 'start', opacity = 1, tracking = -0.02 }) => (
  <text
    x={x}
    y={y}
    fill={color}
    opacity={opacity}
    fontFamily={T.display}
    fontSize={size}
    fontWeight={700}
    letterSpacing={`${tracking}em`}
    textAnchor={anchor}
  >
    {text}
  </text>
);

// ---------------------------------------------------------------------------
// arsir 45° untuk batuan terpotong
// ---------------------------------------------------------------------------

export const Hatch: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  gap?: number;
  color: string;
  opacity?: number;
  angle?: number;
  id: string;
}> = ({ x, y, w, h, gap = 16, color, opacity = 0.16, angle = 45, id }) => {
  const span = w + h;
  const n = Math.ceil(span / gap);
  const lines: React.ReactNode[] = [];
  for (let k = 0; k <= n; k += 1) {
    const d = k * gap;
    lines.push(<line key={k} x1={d} y1={0} x2={d - h} y2={h} stroke={color} strokeWidth={1} />);
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle - 45})`} opacity={opacity}>
      <defs>
        <clipPath id={`hatch-${id}`}>
          <rect x={0} y={0} width={w} height={h} />
        </clipPath>
      </defs>
      <g clipPath={`url(#hatch-${id})`}>{lines}</g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// penggaris kedalaman: satu-satunya garis vertikal di film ini
// ---------------------------------------------------------------------------

const Ruler: React.FC<{
  top: number;
  bottom: number;
  depth: number;
  max?: number;
  step?: number;
  opacity?: number;
}> = ({ top, bottom, depth, max = KOLA_FACTS.depthM, step = 500, opacity = 1 }) => {
  const x = 104;
  const ticks: React.ReactNode[] = [];
  const majorEvery = step * 2;
  for (let d = 0; d <= max; d += step) {
    const y = top + (d / max) * (bottom - top);
    const major = d % majorEvery === 0;
    ticks.push(
      <line key={`t${d}`} x1={x} y1={y} x2={x + (major ? 26 : 13)} y2={y} stroke={P.mistDim} strokeWidth={major ? 1.6 : 1} opacity={0.75} />,
    );
    if (major) {
      ticks.push(<Mono key={`l${d}`} x={x + 34} y={y + 6} text={nf(d, 0)} size={16} color={P.mistDim} tracking={0.08} />);
    }
  }
  const yNow = top + (Math.min(depth, max) / max) * (bottom - top);
  return (
    <g opacity={opacity}>
      <line x1={x} y1={top} x2={x} y2={bottom} stroke={P.mistDim} strokeWidth={1.4} opacity={0.55} />
      {ticks}
      <g>
        <line x1={x - 18} y1={yNow} x2={x + 40} y2={yNow} stroke={P.orange} strokeWidth={3} />
        <circle cx={x} cy={yNow} r={7} fill={P.orange} />
        <Mono x={x + 44} y={yNow - 10} text={`${nf(depth, 0)} M`} size={18} color={P.orange} tracking={0.08} />
      </g>
    </g>
  );
};

export const KolaStage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ backgroundColor: P.deep }}>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `linear-gradient(180deg, ${P.coal} 0%, ${P.deep} 46%, #070A0D 100%)`,
      }}
    />
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="k-rock" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P.steelLit} />
          <stop offset="55%" stopColor={P.steel} />
          <stop offset="100%" stopColor="#182026" />
        </linearGradient>
        <linearGradient id="k-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={P.orange} stopOpacity={0.5} />
          <stop offset="100%" stopColor={P.orange} stopOpacity={0} />
        </linearGradient>
      </defs>
      {children}
      <Grain />
    </svg>
    <Vignette />
  </AbsoluteFill>
);

// ---------------------------------------------------------------------------
// bagian atas: identitas + kedalaman berjalan
// ---------------------------------------------------------------------------

const TopBar: React.FC<{ sec: number; depth: number }> = ({ sec, depth }) => {
  const i = chAt(sec) + 1;
  const p = clamp01(sec / CH[CH.length - 1].end);
  return (
    <g>
      <rect x={0} y={0} width={W} height={112} fill="rgba(6,9,12,0.55)" />
      <line x1={0} y1={112} x2={W} y2={112} stroke={P.steelLit} strokeWidth={1.4} opacity={0.6} />
      <Display x={88} y={78} text="NAYSI" size={44} tracking={0.16} />
      <rect x={88} y={92} width={190 * p} height={3} fill={P.orange} opacity={0.9} />
      <Mono x={W - 88} y={56} text={VIDEO_SPEC.topicWatermark} size={18} color={P.mist} anchor="end" tracking={0.2} />
      <Mono x={W - 88} y={86} text={`PLAT ${String(i).padStart(2, '0')} / 08`} size={18} color={P.mistDim} anchor="end" tracking={0.2} />
      <Mono x={W / 2} y={86} text={`${nf(depth, 0)} M`} size={22} color={P.orange} anchor="middle" tracking={0.16} />
    </g>
  );
};

export default KolaStage;

// ---------------------------------------------------------------------------
// objek 1 — menara bor di tundra
// ---------------------------------------------------------------------------

export const Derrick: React.FC<{
  x: number;
  groundY: number;
  height?: number;
  color?: string;
  draw?: number;
  snow?: number;
}> = ({ x, groundY, height = 520, color = P.steelLit, draw = 1, snow = 1 }) => {
  const half = height * 0.36;
  const apexY = groundY - height;
  const legs = [
    [x - half, groundY],
    [x, apexY],
    [x + half, groundY],
  ] as const;
  const p = easeOutCubic(draw);
  const rungs: React.ReactNode[] = [];
  const rows = 9;
  for (let k = 1; k <= rows; k += 1) {
    const f = k / (rows + 1);
    const yy = groundY - height * f;
    const w = half * (1 - f);
    if (p < f) break;
    rungs.push(<line key={`r${k}`} x1={x - w} y1={yy} x2={x + w} y2={yy} stroke={color} strokeWidth={2.4} opacity={0.8} />);
    if (k < rows) {
      const f2 = (k + 1) / (rows + 1);
      const yy2 = groundY - height * f2;
      const w2 = half * (1 - f2);
      rungs.push(
        <line key={`d${k}a`} x1={x - w} y1={yy} x2={x + w2} y2={yy2} stroke={color} strokeWidth={1.6} opacity={0.55} />,
        <line key={`d${k}b`} x1={x + w} y1={yy} x2={x - w2} y2={yy2} stroke={color} strokeWidth={1.6} opacity={0.55} />,
      );
    }
  }
  return (
    <g>
      {/* tanah */}
      <rect x={0} y={groundY} width={W} height={H - groundY} fill="#131A20" />
      <rect x={0} y={groundY + 150} width={W} height={H - groundY} fill="#101720" />
      <line x1={0} y1={groundY} x2={W} y2={groundY} stroke={P.mist} strokeWidth={2} opacity={0.8} />
      <Hatch id="ground1" x={0} y={groundY} w={W} h={H - groundY} gap={22} color={P.mistDim} opacity={0.1} />
      {/* salju */}
      <path
        d={`M 0 ${groundY} L 150 ${groundY - 18} L 300 ${groundY - 6} L 470 ${groundY - 26} L 640 ${groundY - 8} L 800 ${groundY - 20} L 980 ${groundY - 4} L 1140 ${groundY - 22} L 1290 ${groundY - 8} L 1440 ${groundY - 16} L 1440 ${groundY} Z`}
        fill={P.ice}
        opacity={0.55 * snow}
      />
      {/* kaki menara */}
      <g opacity={p}>
        <line x1={legs[0][0]} y1={legs[0][1]} x2={legs[1][0]} y2={legs[1][1]} stroke={color} strokeWidth={7} />
        <line x1={legs[2][0]} y1={legs[2][1]} x2={legs[1][0]} y2={legs[1][1]} stroke={color} strokeWidth={7} />
        <line x1={x - half} y1={groundY} x2={x + half} y2={groundY} stroke={color} strokeWidth={5} />
        {rungs}
        {/* platform puncak */}
        <rect x={x - 46} y={apexY - 26} width={92} height={26} fill={P.steel} stroke={color} strokeWidth={2} />
        <rect x={x - 9} y={apexY - 58} width={18} height={32} fill={P.steelLit} />
        {/* batang bor */}
        <line x1={x} y1={apexY} x2={x} y2={groundY + 8} stroke={P.chalkDim} strokeWidth={3} opacity={0.9} />
        <rect x={x - 14} y={groundY - 4} width={28} height={30} fill={P.steel} stroke={P.orange} strokeWidth={2} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 1b — potongan tanah tepat di bawah menara
// ---------------------------------------------------------------------------

const GroundCut: React.FC<{ x: number; y: number; w?: number; depth?: number; reveal?: number }> = ({
  x,
  y,
  w = 520,
  depth = 360,
  reveal = 1,
}) => {
  const p = easeOutCubic(reveal);
  const bands = [
    { h: depth * 0.2, tone: '#28323A', gap: 13 },
    { h: depth * 0.3, tone: '#1E272E', gap: 22 },
    { h: depth * 0.5, tone: '#161E25', gap: 32 },
  ];
  let acc = 0;
  return (
    <g clipPath="url(#ground-cut)">
      <defs>
        <clipPath id="ground-cut">
          <rect x={x} y={y} width={w} height={depth * p} />
        </clipPath>
      </defs>
      {bands.map((b, k) => {
        const yy = y + acc;
        acc += b.h;
        return (
          <g key={k}>
            <rect x={x} y={yy} width={w} height={b.h} fill={b.tone} />
            <Hatch id={`gc${k}`} x={x} y={yy} w={w} h={b.h} gap={b.gap} color={P.mist} opacity={0.22} />
          </g>
        );
      })}
      {[depth * 0.2, depth * 0.5].map((d) => (
        <line key={d} x1={x} y1={y + d} x2={x + w} y2={y + d} stroke={P.mistDim} strokeWidth={1.2} opacity={0.5} />
      ))}
      {/* lubang bor */}
      <rect x={x + w / 2 - 13} y={y} width={26} height={depth * p} fill="#05080A" />
      <line x1={x + w / 2 - 13} y1={y} x2={x + w / 2 - 13} y2={y + depth * p} stroke={P.chalk} strokeWidth={2} opacity={0.9} />
      <line x1={x + w / 2 + 13} y1={y} x2={x + w / 2 + 13} y2={y + depth * p} stroke={P.chalk} strokeWidth={2} opacity={0.9} />
      <Mono x={x} y={y + depth * p + 30} text="POTONGAN TANAH · SKALA DIPERBESAR" size={15} color={P.mistDim} tracking={0.14} />
      <Mono x={x + w / 2 + 26} y={y + depth * p - 12} text="Ø 23 CM" size={16} color={P.orange} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 2 — kolom kerak: tiga lapisan, satu lubang
// ---------------------------------------------------------------------------

interface Band {
  readonly from: number;
  readonly to: number;
  readonly name: string;
  readonly note: string;
  readonly tone: string;
  readonly gap: number;
}

const BANDS: readonly Band[] = [
  { from: 0, to: 1000, name: 'SEDIMEN', note: 'pasir, lempung, air tanah', tone: P.steelLit, gap: 14 },
  { from: 1000, to: 6000, name: 'GRANIT', note: 'batuan beku, keras, tua', tone: P.steel, gap: 20 },
  { from: 6000, to: 12262, name: 'GNEIS & BASALT', note: 'panas, mengalir di tekanan', tone: '#1C262C', gap: 30 },
];

export const CrustColumn: React.FC<{
  x: number;
  top: number;
  bottom: number;
  depth: number;
  labels?: boolean;
  reveal?: number;
  color?: string;
}> = ({ x, top, bottom, depth, labels = true, reveal = 1, color = P.orange }) => {
  const wLeft = 300;
  const wRight = 300;
  const coreW = 26;
  const p = easeOutCubic(reveal);
  const yNow = depthY(depth, top, bottom);
  const bodyH = (bottom - top) * p;
  return (
    <g>
      <defs>
        <clipPath id="crust-body">
          <rect x={x - wLeft} y={top} width={wLeft + coreW + wRight} height={bodyH} />
        </clipPath>
      </defs>
      <g clipPath="url(#crust-body)">
        {/* kiri: potongan batuan */}
        {BANDS.map((b, k) => {
          const y0 = depthY(b.from, top, bottom);
          const y1 = depthY(b.to, top, bottom);
          return (
            <g key={b.name}>
              <rect x={x - wLeft} y={y0} width={wLeft} height={Math.max(0, y1 - y0)} fill="url(#k-rock)" />
              <Hatch id={`b${k}`} x={x - wLeft} y={y0} w={wLeft} h={Math.max(0, y1 - y0)} gap={b.gap} color={P.mist} opacity={0.14} />
              <line x1={x - wLeft} y1={y1} x2={x + coreW + wRight} y2={y1} stroke={P.mist} strokeWidth={1.4} opacity={0.5} />
            </g>
          );
        })}
        {/* kanan: sisi lain lubang, lebih gelap */}
        {BANDS.map((b, k) => {
          const y0 = depthY(b.from, top, bottom);
          const y1 = depthY(b.to, top, bottom);
          return (
            <rect
              key={`r${b.name}`}
              x={x + coreW}
              y={y0}
              width={wRight}
              height={Math.max(0, y1 - y0)}
              fill="#101A20"
              stroke={P.steelLit}
              strokeWidth={1}
              opacity={0.92}
            />
          );
        })}
        <Hatch id="right" x={x + coreW} y={top} w={wRight} h={bodyH} gap={34} color={P.steelLit} opacity={0.5} />
      </g>

      {/* dinding lubang */}
      <rect x={x - coreW / 2} y={top} width={coreW} height={bodyH} fill="#05080A" />
      <line x1={x - coreW / 2} y1={top} x2={x - coreW / 2} y2={top + bodyH} stroke={P.chalk} strokeWidth={1.6} opacity={0.85} />
      <line x1={x + coreW / 2} y1={top} x2={x + coreW / 2} y2={top + bodyH} stroke={P.chalk} strokeWidth={1.6} opacity={0.85} />
      {/* selubung baja tiap 2 km */}
      {[2000, 4000, 6000, 8000, 10000, 12000].map((d) => {
        const yy = depthY(d, top, bottom);
        if (yy > top + bodyH) return null;
        return <rect key={d} x={x - coreW / 2 - 5} y={yy} width={coreW + 10} height={5} fill={P.steelLit} opacity={0.9} />;
      })}

      {labels && (
        <g>
          {BANDS.map((b) => {
            const y0 = depthY(b.from, top, bottom);
            const y1 = depthY(b.to, top, bottom);
            const cy = (y0 + y1) / 2;
            if (cy > top + bodyH - 20) return null;
            return (
              <g key={`lab-${b.name}`}>
                <line x1={x + coreW + wRight + 10} y1={cy} x2={x + coreW + wRight + 46} y2={cy} stroke={P.mistDim} strokeWidth={1.2} />
                <Mono x={x + coreW + wRight + 56} y={cy - 4} text={b.name} size={20} color={P.chalk} tracking={0.16} />
                <Mono x={x + coreW + wRight + 56} y={cy + 22} text={b.note} size={16} color={P.mistDim} tracking={0.04} />
              </g>
            );
          })}
        </g>
      )}

      {/* ujung bor */}
      <g opacity={p}>
        <line x1={x} y1={top} x2={x} y2={Math.min(yNow, top + bodyH)} stroke={P.chalk} strokeWidth={2} opacity={0.5} strokeDasharray="6 10" />
        <g transform={`translate(${x} ${Math.min(yNow, top + bodyH)})`}>
          <circle r={12} fill={P.orange} />
          <circle r={22} fill="none" stroke={P.orange} strokeWidth={2} opacity={0.7} />
          <Mono x={30} y={7} text={`${nf(depth, 0)} M`} size={18} color={P.orange} tracking={0.1} />
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 3 — pembanding skala, satu balok
// ---------------------------------------------------------------------------

export const ScaleBars: React.FC<{ x: number; y: number; w: number; reveal?: number; highlight?: number }> = ({
  x,
  y,
  w,
  reveal = 1,
  highlight = 3,
}) => {
  const max = KOLA_FACTS.depthM;
  const rowH = 78;
  return (
    <g>
      {SCALE_ROWS.map((r, k) => {
        const p = easeOutCubic(prog(reveal, k * 0.18, k * 0.18 + 0.5));
        const bw = (r.m / max) * w * p;
        const yy = y + k * rowH;
        const on = k === highlight;
        return (
          <g key={r.name} opacity={p}>
            <Mono x={x} y={yy - 14} text={r.name} size={19} color={on ? P.orange : P.mist} tracking={0.14} />
            <Mono x={x + w} y={yy - 14} text={`${nf(r.m, 0)} M`} size={19} color={on ? P.orange : P.mistDim} tracking={0.1} anchor="end" />
            <rect x={x} y={yy} width={w} height={18} fill="rgba(159,182,194,0.08)" />
            <rect x={x} y={yy} width={bw} height={18} fill={on ? P.orange : P.steelLit} opacity={on ? 0.95 : 0.8} />
          </g>
        );
      })}
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 4 — potongan lubang: 23 cm vs 1 m
// ---------------------------------------------------------------------------

export const HoleSection: React.FC<{ cx: number; cy: number; r: number; reveal?: number; showMetre?: boolean }> = ({
  cx,
  cy,
  r,
  reveal = 1,
  showMetre = true,
}) => {
  const p = easeOutCubic(reveal);
  const square = r * 8.7; // sisi 1 m = 4,35 × diameter 23 cm
  const sx = cx + r + 80;
  return (
    <g>
      {/* inti lubang, diperbesar */}
      <circle cx={cx} cy={cy} r={r} fill="#05080A" stroke={P.chalk} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={P.orange} strokeWidth={1.4} opacity={0.5 * p} />
      <defs>
        <clipPath id="core-clip">
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <path
        d={`M ${sx} ${cy - square / 2 + 120} L ${sx + square} ${cy - square / 2} L ${sx + square} ${cy + square / 2} L ${sx} ${cy + square / 2} Z`}
        fill="rgba(159,182,194,0.05)"
      />
      <g clipPath="url(#core-clip)">
        <Hatch id="core-surface" x={cx - r} y={cy - r} w={r * 2} h={r * 2} gap={9} color={P.steelLit} opacity={0.35 * p} />
      </g>
      <Mono x={cx} y={cy + r + 44} text="LUBANG · Ø 23 CM" size={20} color={P.chalk} anchor="middle" tracking={0.16} />
      <line x1={cx - r - 26} y1={cy} x2={cx + r + 26} y2={cy} stroke={P.orange} strokeWidth={1.6} opacity={0.8 * p} />
      <line x1={cx} y1={cy - r - 26} x2={cx} y2={cy + r + 26} stroke={P.orange} strokeWidth={1.6} opacity={0.8 * p} />

      {/* pembanding 1 meter */}
      <g opacity={showMetre ? p : 0}>
        <rect
          x={sx}
          y={cy - square / 2}
          width={square}
          height={square}
          fill="rgba(159,182,194,0.06)"
          stroke={P.mist}
          strokeWidth={2}
        />
        <Mono x={sx + square / 2} y={cy + square / 2 + 44} text="1 METER" size={20} color={P.mist} anchor="middle" tracking={0.16} />
        <Mono x={sx + square / 2} y={cy - square / 2 - 18} text={`${nf(4.3, 1)}× LEBIH LEBAR`} size={18} color={P.orange} anchor="middle" tracking={0.16} />
        <line x1={sx} y1={cy + square / 2 + 14} x2={sx + square} y2={cy + square / 2 + 14} stroke={P.mistDim} strokeWidth={1.4} />
        <line x1={sx} y1={cy + square / 2 + 6} x2={sx} y2={cy + square / 2 + 22} stroke={P.mistDim} strokeWidth={1.4} />
        <line x1={sx + square} y1={cy + square / 2 + 6} x2={sx + square} y2={cy + square / 2 + 22} stroke={P.mistDim} strokeWidth={1.4} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 4b — manusia dengan skala sama: 23 cm vs 1,7 m
// ---------------------------------------------------------------------------

const HumanScale: React.FC<{ x: number; y: number; h: number; reveal?: number }> = ({ x, y, h, reveal = 1 }) => {
  const p = easeOutCubic(reveal);
  const u = h / 17; // 1 unit = 10 cm, jadi tinggi 1,7 m
  return (
    <g opacity={p} transform={`translate(${x} ${y})`}>
      {/* kepala */}
      <circle cx={0} cy={-h + 9 * u * 0.1} r={0.9 * u} fill={P.mist} opacity={0.18} stroke={P.mist} strokeWidth={3} />
      {/* leher + badan + kaki: satu siluet, tanpa lengan terpisah */}
      <path
        d={`M ${-0.55 * u} ${-h + 1.75 * u}
            C ${-1.5 * u} ${-h + 2.2 * u} ${-2.0 * u} ${-h + 3.2 * u} ${-1.9 * u} ${-h + 4.6 * u}
            L ${-1.5 * u} ${-h + 7.2 * u}
            L ${-0.95 * u} ${-h + 9.6 * u}
            L ${-0.8 * u} ${-0.05 * u}
            L ${-0.1 * u} ${-0.05 * u}
            L ${0} ${-h + 9.4 * u}
            L ${0.1 * u} ${-0.05 * u}
            L ${0.8 * u} ${-0.05 * u}
            L ${0.95 * u} ${-h + 9.6 * u}
            L ${1.5 * u} ${-h + 7.2 * u}
            L ${1.9 * u} ${-h + 4.6 * u}
            C ${2.0 * u} ${-h + 3.2 * u} ${1.5 * u} ${-h + 2.2 * u} ${0.55 * u} ${-h + 1.75 * u}
            Z`}
        fill={P.mist}
        fillOpacity={0.16}
        stroke={P.mist}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {/* lengan menggantung di sisi badan */}
      <path
        d={`M ${-1.95 * u} ${-h + 4.7 * u} C ${-2.5 * u} ${-h + 6.4 * u} ${-2.4 * u} ${-h + 7.4 * u} ${-1.85 * u} ${-h + 8.1 * u}`}
        fill="none"
        stroke={P.mist}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d={`M ${1.95 * u} ${-h + 4.7 * u} C ${2.5 * u} ${-h + 6.4 * u} ${2.4 * u} ${-h + 7.4 * u} ${1.85 * u} ${-h + 8.1 * u}`}
        fill="none"
        stroke={P.mist}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <line x1={-1.6 * u} y1={18} x2={1.6 * u} y2={18} stroke={P.mistDim} strokeWidth={2} />
      <Mono x={0} y={56} text="1,7 M" size={20} color={P.mist} anchor="middle" tracking={0.16} />
      <Mono x={0} y={-h - 26} text="MANUSIA" size={17} color={P.mistDim} anchor="middle" tracking={0.2} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 4c — celah 23 cm di tanah, manusia di tepinya (skala sama)
// ---------------------------------------------------------------------------

const SlotScale: React.FC<{ x: number; groundY: number; w: number; drop: number; reveal?: number }> = ({
  x,
  groundY,
  w,
  drop,
  reveal = 1,
}) => {
  const p = easeOutCubic(reveal);
  return (
    <g>
      {/* tanah */}
      <rect x={0} y={groundY} width={W} height={H - groundY} fill="#141B21" opacity={p} />
      <Hatch id="slot-ground" x={0} y={groundY} w={W} h={drop + 60} gap={24} color={P.mist} opacity={0.14 * p} />
      <line x1={0} y1={groundY} x2={W} y2={groundY} stroke={P.mist} strokeWidth={2} opacity={0.85 * p} />
      {/* celah */}
      <rect x={x - w / 2} y={groundY} width={w} height={drop * p} fill="#04070A" />
      <line x1={x - w / 2} y1={groundY} x2={x - w / 2} y2={groundY + drop * p} stroke={P.chalk} strokeWidth={2.4} />
      <line x1={x + w / 2} y1={groundY} x2={x + w / 2} y2={groundY + drop * p} stroke={P.chalk} strokeWidth={2.4} />
      {/* ukuran di mulut celah */}
      <g opacity={easeOutCubic(prog(reveal, 0.4, 1))}>
        <line x1={x - w / 2} y1={groundY - 44} x2={x + w / 2} y2={groundY - 44} stroke={P.orange} strokeWidth={1.8} />
        <line x1={x - w / 2} y1={groundY - 54} x2={x - w / 2} y2={groundY - 34} stroke={P.orange} strokeWidth={1.8} />
        <line x1={x + w / 2} y1={groundY - 54} x2={x + w / 2} y2={groundY - 34} stroke={P.orange} strokeWidth={1.8} />
        <Mono x={x} y={groundY - 62} text="23 CM" size={18} color={P.orange} anchor="middle" tracking={0.2} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 5 — gauge suhu
// ---------------------------------------------------------------------------

export const Gauge: React.FC<{ x: number; y: number; h: number; value: number; reveal?: number }> = ({
  x,
  y,
  h,
  value,
  reveal = 1,
}) => {
  const p = easeOutCubic(reveal);
  const min = 0;
  const max = 200;
  const at = (v: number) => y + h - ((v - min) / (max - min)) * h;
  const v = Math.max(min, Math.min(max, value));
  const ticks: React.ReactNode[] = [];
  for (let k = 0; k <= 20; k += 1) {
    const vv = min + ((max - min) * k) / 20;
    const yy = at(vv);
    const major = k % 5 === 0;
    ticks.push(<line key={k} x1={x - (major ? 18 : 9)} y1={yy} x2={x} y2={yy} stroke={P.mistDim} strokeWidth={major ? 1.8 : 1} />);
    if (major) ticks.push(<Mono key={`t${k}`} x={x - 34} y={yy + 6} text={nf(vv, 0)} size={15} color={P.mistDim} anchor="end" tracking={0.04} />);
  }
  return (
    <g opacity={p}>
      <rect x={x - 26} y={y} width={26} height={h} fill="rgba(159,182,194,0.07)" stroke={P.mistDim} strokeWidth={1.4} />
      <rect x={x - 26} y={at(v)} width={26} height={y + h - at(v)} fill={P.orange} opacity={0.85} />
      <line x1={x} y1={y} x2={x} y2={y + h} stroke={P.chalk} strokeWidth={1.6} opacity={0.7} />
      {ticks}
      <line x1={x - 18} y1={at(100)} x2={x + 50} y2={at(100)} stroke={P.mist} strokeWidth={1.2} strokeDasharray="6 8" opacity={0.7} />
      <Mono x={x + 58} y={at(100) + 6} text="DUGAAN 100" size={15} color={P.mist} tracking={0.08} />
      <line x1={x - 18} y1={at(180)} x2={x + 50} y2={at(180)} stroke={P.orange} strokeWidth={2} />
      <Mono x={x + 58} y={at(180) + 6} text="TERUKUR 180" size={17} color={P.orange} tracking={0.08} />
      <Mono x={x - 26} y={y - 26} text="°C" size={22} color={P.chalk} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 6 — dinding yang menutup
// ---------------------------------------------------------------------------

export const Squeeze: React.FC<{ cx: number; top: number; h: number; open: number; reveal?: number }> = ({
  cx,
  top,
  h,
  open,
  reveal = 1,
}) => {
  const p = easeOutCubic(reveal);
  const half = 250;
  const gap = 22 + open * 104; // px: menyempit seiring waktu
  const bitY = top + h * 0.78;
  const lobe = (dir: -1 | 1, t: number) => {
    const pinch = 0.5 + 0.5 * Math.cos(t * Math.PI * 4); // tiga tonjolan batu
    return cx + dir * (gap / 2 + 46 * (1 - pinch) * (1 - open * 0.6));
  };
  const wall = (dir: -1 | 1) => {
    const x0 = cx + dir * half;
    const steps = 16;
    let d = `M ${x0} ${top}`;
    for (let k = 1; k <= steps; k += 1) {
      const t = k / steps;
      const y = top + t * h;
      d += ` L ${lobe(dir, t).toFixed(1)} ${y.toFixed(1)}`;
    }
    d += ` L ${x0} ${top + h} Z`;
    return d;
  };
  return (
    <g opacity={p}>
      <path d={wall(-1)} fill="url(#k-rock)" stroke={P.mistDim} strokeWidth={1.4} />
      <path d={wall(1)} fill="#101A20" stroke={P.mistDim} strokeWidth={1.4} />
      <Hatch id="sq-l" x={cx - half} y={top} w={half} h={h} gap={18} color={P.mist} opacity={0.14} />
      <Hatch id="sq-r" x={cx + gap / 2} y={top} w={half} h={h} gap={26} color={P.steelLit} opacity={0.4} />
      {/* poros bor */}
      <line x1={cx} y1={top - 70} x2={cx} y2={bitY - 34} stroke={P.chalk} strokeWidth={4} />
      <g transform={`translate(${cx} ${bitY})`}>
        <path d="M -20 -34 L 20 -34 L 12 10 L -12 10 Z" fill={P.steel} stroke={P.chalk} strokeWidth={2} />
        <path d="M -12 10 L 12 10 L 0 42 Z" fill={P.orange} />
      </g>
      {/* celah diukur di dasar */}
      <line x1={cx - gap / 2} y1={top + h + 40} x2={cx + gap / 2} y2={top + h + 40} stroke={P.orange} strokeWidth={1.6} />
      <line x1={cx - gap / 2} y1={top + h + 30} x2={cx - gap / 2} y2={top + h + 50} stroke={P.orange} strokeWidth={1.6} />
      <line x1={cx + gap / 2} y1={top + h + 30} x2={cx + gap / 2} y2={top + h + 50} stroke={P.orange} strokeWidth={1.6} />
      <Mono x={cx} y={top + h + 78} text="CELAH MENYEMPIT" size={17} color={P.orange} anchor="middle" tracking={0.16} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 6b — penampang lubang pada empat kedalaman: menyempit sampai tertutup
// ---------------------------------------------------------------------------

const HoleCollapse: React.FC<{ x: number; y: number; reveal?: number; squeeze?: number }> = ({
  x,
  y,
  reveal = 1,
  squeeze = 1,
}) => {
  const rows = [
    { depth: '11.200 M', w: 1.0, label: 'DINDING UTUH' },
    { depth: '11.600 M', w: 0.74, label: 'MULAI MENYEMPIT' },
    { depth: '12.000 M', w: 0.42, label: 'BOR TERJEPIT' },
    { depth: '12.262 M', w: 0.14, label: 'BERHENTI 1992' },
  ];
  const r0 = 128;
  return (
    <g>
      {rows.map((row, k) => {
        const p = easeOutCubic(prog(reveal, k * 0.16, k * 0.16 + 0.42));
        const yy = y + k * 214;
        const w = row.w * (1 - 0.25 * (1 - squeeze));
        const rx = Math.max(1.5, r0 * w);
        return (
          <g key={row.depth} opacity={p}>
            <Mono x={x - 220} y={yy + 6} text={row.depth} size={17} color={P.mistDim} tracking={0.1} />
            <line x1={x - 205} y1={yy} x2={x - 175} y2={yy} stroke={P.mistDim} strokeWidth={1.2} />
            <circle cx={x} cy={yy} r={r0} fill="none" stroke={P.steelLit} strokeWidth={1} strokeDasharray="4 8" opacity={0.55} />
            <ellipse cx={x} cy={yy} rx={rx} ry={r0 * 0.26} fill="#05080A" stroke={P.chalk} strokeWidth={2.4} />
            <Hatch id={`hc${k}`} x={x - rx} y={yy - r0 * 0.26} w={rx * 2} h={r0 * 0.52} gap={7} color={P.steelLit} opacity={0.4} />
            <line x1={x + r0 + 16} y1={yy} x2={x + r0 + 76} y2={yy} stroke={row.w > 0.1 ? P.orange : P.mistDim} strokeWidth={1.4} />
            <Mono
              x={x + r0 + 88}
              y={yy + 7}
              text={row.label}
              size={19}
              color={row.w > 0.1 ? P.orange : P.mist}
              tracking={0.12}
            />
          </g>
        );
      })}
      <Mono x={x} y={y - 96} text="PENAMPANG SKEMATIS · MAKIN KE BAWAH MAKIN SEMPIT" size={16} color={P.mistDim} anchor="middle" tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 7 — pelat logam penutup
// ---------------------------------------------------------------------------

export const SitePlate: React.FC<{ x: number; y: number; w: number; h: number; reveal?: number }> = ({
  x,
  y,
  w,
  h,
  reveal = 1,
}) => {
  const p = easeOutCubic(reveal);
  const bolts = [
    [x + 26, y + 26],
    [x + w - 26, y + 26],
    [x + 26, y + h - 26],
    [x + w - 26, y + h - 26],
  ] as const;
  return (
    <g opacity={p}>
      <rect x={x + 8} y={y + 12} width={w} height={h} fill="rgba(0,0,0,0.5)" />
      <rect x={x} y={y} width={w} height={h} fill="#2A3138" stroke={P.mistDim} strokeWidth={3} />
      <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} fill="none" stroke="#1A2026" strokeWidth={2} />
      {bolts.map(([bx, by], k) => (
        <g key={k}>
          <circle cx={bx} cy={by} r={9} fill="#3A4349" stroke="#161B20" strokeWidth={2} />
          <line x1={bx - 5} y1={by} x2={bx + 5} y2={by} stroke="#0E1216" strokeWidth={2} />
        </g>
      ))}
      <Display x={x + w / 2} y={y + h / 2 + 26} text="12 262" size={124} anchor="middle" color={P.chalk} tracking={0.02} />
      <Mono x={x + w / 2} y={y + h / 2 + 74} text="METER" size={26} anchor="middle" color={P.mist} tracking={0.4} />
      {/* karat */}
      <path d={`M ${x + 40} ${y + h - 30} L ${x + 90} ${y + h - 6} L ${x + 60} ${y + h - 4} Z`} fill={P.rust} opacity={0.5} />
      <path d={`M ${x + w - 120} ${y + 18} L ${x + w - 60} ${y + 44} L ${x + w - 96} ${y + 52} Z`} fill={P.rust} opacity={0.35} />
      {/* corong lubang di bawah pelat */}
      <ellipse cx={x + w / 2} cy={y + h + 26} rx={92} ry={20} fill="#05080A" stroke={P.mistDim} strokeWidth={2} />
      <Mono x={x + w / 2} y={y + h + 68} text="MULUT LUBANG · DILAS 1995" size={16} anchor="middle" color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// objek 8 — bumi, dengan takik 12 km yang tidak kelihatan
// ---------------------------------------------------------------------------

export const EarthCut: React.FC<{ cx: number; cy: number; r: number; reveal?: number }> = ({
  cx,
  cy,
  r,
  reveal = 1,
}) => {
  const p = easeOutCubic(reveal);
  const crust = Math.max(3, r * 0.018);
  return (
    <g opacity={p}>
      <defs>
        <radialGradient id="earth-ball" cx="0.35" cy="0.3" r="0.85">
          <stop offset="0%" stopColor="#2B3D47" />
          <stop offset="65%" stopColor="#16232A" />
          <stop offset="100%" stopColor="#0A1116" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="url(#earth-ball)" stroke={P.mist} strokeWidth={2} opacity={0.98} />
      <circle cx={cx} cy={cy} r={r - crust} fill="none" stroke={P.orange} strokeWidth={crust} opacity={0.55} />
      {/* benua: beberapa bentuk, bukan noise */}
      <path
        d={`M ${cx - r * 0.55} ${cy - r * 0.25} q ${r * 0.18} ${-r * 0.22} ${r * 0.4} ${-r * 0.02} q ${r * 0.12} ${r * 0.2} ${-r * 0.06} ${r * 0.34} q ${-r * 0.28} ${r * 0.12} ${-r * 0.34} ${-r * 0.32} Z`}
        fill="rgba(159,182,194,0.22)"
      />
      <path
        d={`M ${cx + r * 0.1} ${cy + r * 0.12} q ${r * 0.3} ${-r * 0.1} ${r * 0.36} ${r * 0.16} q ${-r * 0.02} ${r * 0.26} ${-r * 0.3} ${r * 0.22} q ${-r * 0.18} ${-r * 0.12} ${-r * 0.06} ${-r * 0.38} Z`}
        fill="rgba(159,182,194,0.18)"
      />
      {/* takik kedalaman: 12 km pada radius 6.371 km */}
      <g transform={`translate(${cx - r * 0.02} ${cy - r})`}>
        <line x1={0} y1={0} x2={0} y2={-70} stroke={P.orange} strokeWidth={2.4} />
        <line x1={-16} y1={0} x2={16} y2={0} stroke={P.orange} strokeWidth={3} />
        <Mono x={26} y={-54} text="12 KM" size={22} color={P.orange} tracking={0.12} />
        <Mono x={26} y={-26} text="= 0,19% RADIUS" size={17} color={P.mistDim} tracking={0.1} />
      </g>
      <Mono x={cx} y={cy + r + 54} text="6.371 KM KE PUSAT" size={20} color={P.mist} anchor="middle" tracking={0.2} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// keterangan: judul plat
// ---------------------------------------------------------------------------

const PlateHead: React.FC<{ i: number; reveal?: number }> = ({ i, reveal = 1 }) => {
  const p = PLATES[i - 1];
  const e = easeOutCubic(reveal);
  return (
    <g opacity={e}>
      <rect x={88} y={252} width={52} height={4} fill={P.orange} />
      <Mono x={88} y={296} text={`PLAT ${String(i).padStart(2, '0')} / 08`} size={20} color={P.orange} tracking={0.3} />
      <Display x={88} y={392} text={p.title} size={92} color={P.chalk} />
      <Mono x={92} y={446} text={p.kicker} size={26} color={P.mist} tracking={0.06} />
      <line x1={88} y1={486} x2={1352} y2={486} stroke={P.steelLit} strokeWidth={1.2} opacity={0.7} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// caption karaoke — HTML, bukan SVG: jarak antar kata dihitung oleh flexbox
// ---------------------------------------------------------------------------

const KolaCaptions: React.FC<{ sec: number }> = ({ sec }) => {
  const chapter = CHAPTERS_CARDS[chAt(sec)];
  if (!chapter) return null;
  const card = chapter.cards.find((c) => sec >= c.a - 0.02 && sec <= c.b + 0.22);
  if (!card) return null;
  const enter = easeOutCubic(prog(sec, card.a - 0.08, card.a + 0.12));
  const exit = 1 - prog(sec, card.b + 0.08, card.b + 0.24);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 150,
        height: 470,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
        padding: '0 92px 24px',
        pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(6,9,12,0) 0%, rgba(6,9,12,0.62) 42%, rgba(6,9,12,0.9) 100%)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          columnGap: 20,
          rowGap: 8,
          maxWidth: 1256,
          opacity: Math.max(0, Math.min(enter, exit)),
        }}
      >
        {card.cues.map((w, i) => {
          const active = sec >= w.a - 0.02 && sec <= w.b + 0.07;
          const said = sec > w.b + 0.07;
          return (
            <span
              key={i}
              style={{
                fontFamily: T.body,
                fontSize: active ? 70 : 68,
                fontWeight: active ? 800 : 700,
                lineHeight: 1.26,
                letterSpacing: '-0.01em',
                color: active ? P.orange : said ? P.chalk : 'rgba(230,237,240,0.32)',
                textShadow: '0 8px 28px rgba(0,0,0,0.85)',
                transition: 'none',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// angka besar: satu per plat
// ---------------------------------------------------------------------------

const BigNumber: React.FC<{
  value: string;
  unit: string;
  note: string;
  x?: number;
  y?: number;
  size?: number;
  reveal?: number;
  color?: string;
}> = ({ value, unit, note, x = 96, y = 1960, size = 190, reveal = 1, color = P.chalk }) => {
  const p = easeOutCubic(reveal);
  const dy = (1 - p) * 26;
  return (
    <g opacity={p} transform={`translate(0 ${dy})`}>
      <Display x={x} y={y} text={value} size={size} color={color} tracking={0.0} />
      {unit ? <Mono x={x + 6} y={y + 44} text={unit} size={28} color={P.orange} tracking={0.42} /> : null}
      <Mono x={x + 6} y={y + 96} text={note} size={22} color={P.mist} tracking={0.04} />
    </g>
  );
};

/** strip kecil: 12,262 km dari kerak 35 km */
const CrustStrip: React.FC<{ x: number; y: number; w: number; reveal?: number }> = ({ x, y, w, reveal = 1 }) => {
  const p = easeOutCubic(reveal);
  const frac = 12.262 / 35;
  return (
    <g opacity={p}>
      <rect x={x} y={y} width={w} height={16} fill="rgba(159,182,194,0.1)" stroke={P.mistDim} strokeWidth={1} />
      <rect x={x} y={y} width={w * frac} height={16} fill={P.orange} opacity={0.85} />
      <Mono x={x} y={y - 12} text="KEDALAMAN SG-3" size={16} color={P.orange} tracking={0.14} />
      <Mono x={x + w} y={y - 12} text="KERAK 35 KM" size={16} color={P.mist} anchor="end" tracking={0.14} />
      <Mono x={x} y={y + 46} text="BARU 35% JALAN MENEMBUS KERAK" size={16} color={P.mistDim} tracking={0.12} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// tiga temuan
// ---------------------------------------------------------------------------

const Drop: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 0 -58 C 34 -22 44 4 44 22 A 44 44 0 0 1 -44 22 C -44 4 -34 -22 0 -58 Z" fill={P.ice} opacity={0.9} />
    <path d="M 0 -58 C 34 -22 44 4 44 22 A 44 44 0 0 1 -44 22 C -44 4 -34 -22 0 -58 Z" fill="none" stroke={P.chalk} strokeWidth={2} opacity={0.8} />
    <ellipse cx={-12} cy={16} rx={9} ry={16} fill={P.chalk} opacity={0.45} />
  </g>
);

const Fossil: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => {
  const cells: React.ReactNode[] = [];
  for (let k = 0; k < 7; k += 1) {
    const a = (k / 7) * Math.PI * 2;
    cells.push(<circle key={k} cx={Math.cos(a) * 26} cy={Math.sin(a) * 26} r={7} fill={P.amber} opacity={0.75} />);
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={52} fill="#1B262C" stroke={P.mistDim} strokeWidth={2} />
      <circle r={52} fill="none" stroke={P.mist} strokeWidth={1} opacity={0.4} strokeDasharray="4 6" />
      <circle r={10} fill={P.amber} />
      {cells}
    </g>
  );
};

const FindingsRow: React.FC<{ y: number; reveal?: number }> = ({ y, reveal = 1 }) => {
  const cols = [300, 720, 1140];
  const p = (k: number) => easeOutCubic(prog(reveal, k * 0.2, k * 0.2 + 0.5));
  return (
    <g>
      <g opacity={p(0)}>
        <Drop x={cols[0]} y={y} />
        <Mono x={cols[0]} y={y + 132} text="AIR" size={22} color={P.chalk} anchor="middle" tracking={0.24} />
        <Mono x={cols[0]} y={y + 168} text="DI 12 KM, TETAP CAIR" size={17} color={P.mistDim} anchor="middle" tracking={0.1} />
      </g>
      <g opacity={p(1)}>
        <Fossil x={cols[1]} y={y} />
        <Mono x={cols[1]} y={y + 132} text="FOSIL MIKROBA" size={22} color={P.chalk} anchor="middle" tracking={0.14} />
        <Mono x={cols[1]} y={y + 168} text="BATUAN 2 MILIAR TAHUN" size={17} color={P.mistDim} anchor="middle" tracking={0.1} />
      </g>
      <g opacity={p(2)}>
        <Gauge x={cols[2] - 30} y={y - 120} h={300} value={180} reveal={prog(reveal, 0.5, 1)} />
        <Mono x={cols[2] - 30} y={y + 216} text="SUHU DASAR LUBANG" size={17} color={P.mistDim} anchor="middle" tracking={0.12} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 1 — Mei 1970
// ---------------------------------------------------------------------------

const Plate1: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t }) => {
  return (
    <g>
      <GroundCut x={430} y={1580} w={580} depth={380} reveal={prog(t, 2.4, 4.2)} />
      <Derrick x={720} groundY={1580} height={660} draw={prog(t, 0.4, 2.2)} snow={1} />
      {/* ukuran menara 60 m */}
      <g opacity={easeOutCubic(prog(t, 1.8, 2.8))}>
        <line x1={1012} y1={1580} x2={1012} y2={920} stroke={P.mist} strokeWidth={1.4} />
        <line x1={1002} y1={1580} x2={1022} y2={1580} stroke={P.mist} strokeWidth={1.6} />
        <line x1={1002} y1={920} x2={1022} y2={920} stroke={P.mist} strokeWidth={1.6} />
        <Mono x={1032} y={1258} text={`${KOLA_FACTS.towerM} M`} size={22} color={P.mist} tracking={0.12} />
      </g>
      <BigNumber value="0" unit="METER" note="TITIK NOL · SEMENANJUNG KOLA · 69°23′ LU" reveal={prog(t, 2.2, 3.4)} size={230} />
      <Mono x={1352} y={1000} text="TUNDRA" size={18} color={P.mistDim} anchor="end" tracking={0.24} />
      <Mono x={1352} y={1030} text="MUSIM DINGIN" size={18} color={P.mistDim} anchor="end" tracking={0.24} />
      <Ruler top={600} bottom={1500} depth={0} max={KOLA_FACTS.towerM} step={10} opacity={easeOutCubic(prog(t, 1.2, 2.4))} />
      <TopBar sec={sec} depth={0} />
      <PlateHead i={1} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text="SUMBER: KOLA SUPERDEEP BOREHOLE SG-3, 1970–1992" size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 2 — 12.262 meter
// ---------------------------------------------------------------------------

const Plate2: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t, dur }) => {
  const down = easeInOutCubic(prog(t, 0.3, Math.min(dur - 1.5, 16)));
  const depth = down * KOLA_FACTS.depthM;
  return (
    <g>
      <Ruler top={600} bottom={1740} depth={depth} />
      <CrustColumn x={560} top={600} bottom={1740} depth={depth} labels={false} reveal={prog(t, 0, 0.8)} />
      <ScaleBars x={860} y={920} w={430} reveal={prog(t, dur * 0.34, dur * 0.8)} highlight={3} />
      <BigNumber
        value={nf(Math.round(depth / 10) * 10, 0)}
        unit="METER"
        note="DARI PERMUKAAN — TURUN TERUS"
        reveal={prog(t, 0.2, 0.9)}
        size={158}
      />
      <TopBar sec={sec} depth={depth} />
      <PlateHead i={2} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text="SKALA: 1 MM LAYAR = 10 METER BATUAN" size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 3 — 23 sentimeter
// ---------------------------------------------------------------------------

const Plate3: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t }) => {
  return (
    <g>
      <SlotScale x={430} groundY={1420} w={Math.max(3, 114 * easeOutCubic(prog(t, 0.4, 1.6)))} drop={420} reveal={prog(t, 0.2, 1.2)} />
      <HumanScale x={980} y={1420} h={840} reveal={prog(t, 1.2, 2.4)} />
      <BigNumber value="23" unit="SENTIMETER" note="DIAMETER LUBANG — SELEBAR PIRING MAKAN" reveal={prog(t, 1.0, 2.0)} size={250} y={2060} />
      <g opacity={easeOutCubic(prog(t, 2.0, 3.2))}>
        <line x1={96} y1={1720} x2={1352} y2={1720} stroke={P.steelLit} strokeWidth={1} opacity={0.6} />
        <Mono x={96} y={1764} text={`JIKA LEBAR ${nf(1, 0)} METER, PANJANGNYA ${nf(53, 0)} KILOMETER`} size={20} color={P.mist} tracking={0.1} />
        <Mono x={96} y={1800} text="KARENA ITU TIDAK ADA YANG BISA TURUN." size={20} color={P.orange} tracking={0.1} />
      </g>
      <Mono x={1352} y={700} text="DIPERBESAR 3.000×" size={18} color={P.mistDim} anchor="end" tracking={0.18} />
      <TopBar sec={sec} depth={KOLA_FACTS.depthM} />
      <PlateHead i={3} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text={CAPS[3].toUpperCase()} size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 4 — kerak bumi
// ---------------------------------------------------------------------------

const Plate4: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t, dur }) => {
  const reveal = prog(t, 0, 2);
  return (
    <g>
      <CrustColumn x={700} top={600} bottom={1580} depth={KOLA_FACTS.depthM} labels reveal={reveal} />
      <g opacity={easeOutCubic(prog(t, 0.8, 2.0))}>
        <line x1={700} y1={1580} x2={700} y2={1700} stroke={P.mistDim} strokeWidth={1.4} strokeDasharray="6 8" />
        <line x1={620} y1={1700} x2={780} y2={1700} stroke={P.mist} strokeWidth={2} />
        <Mono x={700} y={1744} text="KERAK 35–40 KM" size={20} color={P.chalk} anchor="middle" tracking={0.16} />
        <Mono x={700} y={1776} text="BELUM TERTEMBUS" size={17} color={P.mistDim} anchor="middle" tracking={0.16} />
      </g>
      <BigNumber value="35–40" unit="KILOMETER" note="TEBAL KERAK BENUA DI TITIK INI" reveal={prog(t, 1.2, 2.2)} size={165} y={2040} />
      <CrustStrip x={96} y={1560} w={560} reveal={prog(t, 2.2, 3.2)} />
      <TopBar sec={sec} depth={KOLA_FACTS.depthM} />
      <PlateHead i={4} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text="RASIO: 12.262 / 35.000 = 0,35" size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 5 — air, fosil, 180 °C
// ---------------------------------------------------------------------------

const Plate5: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t, dur }) => {
  return (
    <g>
      <line x1={96} y1={780} x2={1352} y2={780} stroke={P.steelLit} strokeWidth={1} opacity={0.5} />
      <Mono x={96} y={752} text="DI KEDALAMAN 12 KM" size={18} color={P.mistDim} tracking={0.24} />
      <FindingsRow y={1020} reveal={prog(t, 0.2, 3.2)} />
      <BigNumber value="180" unit="DERAJAT CELSIUS" note="HAMPIR DUA KALI PERKIRAAN" reveal={prog(t, 2.4, 3.6)} size={220} />
      <g opacity={easeOutCubic(prog(t, 3.4, 4.6))}>
        <line x1={96} y1={1560} x2={1352} y2={1560} stroke={P.steelLit} strokeWidth={1} opacity={0.6} />
        <Mono x={96} y={1604} text="AIR YANG SEHARUSNYA MENGUAP, TETAP CAIR." size={22} color={P.chalk} tracking={0.06} />
        <Mono x={96} y={1640} text="TEKANAN MENAHANNYA DI BAWAH TANAH." size={22} color={P.mist} tracking={0.06} />
      </g>
      <TopBar sec={sec} depth={KOLA_FACTS.depthM} />
      <PlateHead i={5} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text="SUMBER: LAPORAN BOR SG-3, 1979–1984" size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 6 — 1989, berhenti
// ---------------------------------------------------------------------------

const Plate6: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t, dur }) => {
  return (
    <g>
      <HoleCollapse x={720} y={760} reveal={prog(t, 0.2, 3.2)} squeeze={easeInOutCubic(prog(t, 1.0, Math.min(dur - 1, 8)))} />
      <BigNumber value="1989" unit="" note="BOR BERHENTI — 12.262 M" reveal={prog(t, 1.6, 2.6)} size={200} />
      <g opacity={easeOutCubic(prog(t, 2.6, 3.8))}>
        <Mono x={96} y={1676} text="BATUAN DI KEDALAMAN ITU BERPERILAKU SEPERTI PLASTIK." size={21} color={P.chalk} tracking={0.05} />
        <Mono x={96} y={1712} text="DINDING LUBANG MENUTUP LEBIH CEPAT DARIPADA BOR MENGGALI." size={21} color={P.mist} tracking={0.05} />
      </g>
      <TopBar sec={sec} depth={KOLA_FACTS.depthM} />
      <PlateHead i={6} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text="22 TAHUN PENGEBORAN, 12.262 METER" size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 7 — sumur neraka
// ---------------------------------------------------------------------------

const Plate7: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t, dur }) => {
  return (
    <g>
      <SitePlate x={300} y={700} w={840} h={520} reveal={prog(t, 0, 1.6)} />
      {/* mikrofon dicoret: cerita rekaman palsu */}
      <g opacity={easeOutCubic(prog(t, 2.4, 3.4))} transform="translate(1150 1420)">
        <rect x={-44} y={-70} width={88} height={140} rx={44} fill="none" stroke={P.mist} strokeWidth={4} opacity={0.85} />
        <path d="M -70 10 A 70 70 0 0 0 70 10" fill="none" stroke={P.mist} strokeWidth={4} opacity={0.85} />
        <line x1={0} y1={80} x2={0} y2={124} stroke={P.mist} strokeWidth={4} opacity={0.85} />
        <line x1={-34} y1={124} x2={34} y2={124} stroke={P.mist} strokeWidth={4} opacity={0.85} />
        <line x1={-96} y1={-96} x2={96} y2={96} stroke={P.orange} strokeWidth={7} />
      </g>
      <Mono x={1150} y={1568} text="REKAMAN: TIDAK ADA" size={17} color={P.orange} anchor="middle" tracking={0.16} />
      <BigNumber value="1989" unit="" note="CERITA ITU DIMULAI, BUKAN DITEMUKAN" reveal={prog(t, 1.4, 2.4)} size={200} />
      <g opacity={easeOutCubic(prog(t, 3.2, 4.2))}>
        <line x1={96} y1={1660} x2={1352} y2={1660} stroke={P.steelLit} strokeWidth={1} opacity={0.6} />
        <Mono x={96} y={1704} text="TIDAK ADA REKAMAN. TIDAK ADA SUARA." size={24} color={P.orange} tracking={0.08} />
        <Mono x={96} y={1744} text="YANG ADA: SATU ARTIKEL MAJALAH, LALU RIBUAN SALINAN." size={20} color={P.mist} tracking={0.05} />
      </g>
      <TopBar sec={sec} depth={KOLA_FACTS.depthM} />
      <PlateHead i={7} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text="SUMBER: MAJALAH FIKSI FINLANDIA, 1989" size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// plat 8 — yang tersisa
// ---------------------------------------------------------------------------

const Plate8: React.FC<{ sec: number; t: number; dur: number }> = ({ sec, t, dur }) => {
  const r = 520 * easeOutCubic(prog(t, 0.2, 2.0));
  return (
    <g>
      <EarthCut cx={790} cy={1140} r={Math.max(40, r)} reveal={prog(t, 0.2, 1.6)} />
      <BigNumber value="6.371" unit="KILOMETER" note="JARAK KE PUSAT BUMI — BELUM PERNAH DILIHAT" reveal={prog(t, 1.8, 2.8)} size={185} />
      <g opacity={easeOutCubic(prog(t, 3.4, 4.6))}>
        <line x1={96} y1={1690} x2={1352} y2={1690} stroke={P.steelLit} strokeWidth={1} opacity={0.6} />
        <Mono x={96} y={1734} text="LUBANG TERDALAM MANUSIA: 0,19% DARI JALAN KE PUSAT." size={21} color={P.chalk} tracking={0.05} />
        <Mono x={96} y={1770} text="PELAT LOGAMNYA MASIH ADA. TIDAK ADA YANG TURUN LAGI." size={21} color={P.mist} tracking={0.05} />
      </g>
      <TopBar sec={sec} depth={KOLA_FACTS.depthM} />
      <PlateHead i={8} reveal={prog(t, 0, 0.6)} />
      <Mono x={96} y={2464} text="KOLA SG-3, MURMANSK · DITUTUP PERMANEN" size={16} color={P.mistDim} tracking={0.14} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// film
// ---------------------------------------------------------------------------

const PLATE_VIEWS = [Plate1, Plate2, Plate3, Plate4, Plate5, Plate6, Plate7, Plate8];

export const KolaFilm: React.FC = () => {
  const sec = useSec();
  const { durationInFrames, fps } = useVideoConfig();
  const i = chAt(sec);
  const c = CH[i];
  const t = sec - c.start;
  const View = PLATE_VIEWS[Math.min(i, PLATE_VIEWS.length - 1)];
  const fadeIn = prog(sec, 0, 0.6);
  const fadeOut = 1 - prog(sec, durationInFrames / fps - 0.8, durationInFrames / fps);
  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut) }}>
      <Audio src={staticFile(VIDEO_SPEC.audio)} />
      <KolaStage>
        <View sec={sec} t={t} dur={c.dur} />
      </KolaStage>
      <KolaCaptions sec={sec} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(4,6,8,0.55) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
