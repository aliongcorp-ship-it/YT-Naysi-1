// ============================================================================
// layout — the editorial system behind every panel, chart and number.
//
// One set of rules: 12 px inner margin, hairline grid at 0.16, mono labels at
// 0.2 em tracking, display figures in tabular columns, one accent per panel.
// Everything animates from a single 0..1 progress so a figure can be revealed
// on any word of the narration.
// ============================================================================
import React from 'react';
import { clamp01, easeOutCubic, hash, lerp, prog } from './matahari-script';
import { IDENTITY } from './matahari-script';
import { easeInOutCubic, easeOutQuint } from './motion';
import { Hatch, InkEdge } from './texture';

export const RULE = 'rgba(238,228,208,0.21)';
export const RULE_SOFT = 'rgba(238,228,208,0.14)';
export const LABEL = 'rgba(238,228,208,0.62)';
export const LABEL_DIM = 'rgba(238,228,208,0.44)';
export const INK = 'rgba(240,233,219,0.92)';

// ---------------------------------------------------------------------------
// panel
// ---------------------------------------------------------------------------

export const Figure: React.FC<{
  uid: string;
  x: number;
  y: number;
  w: number;
  h: number;
  index?: string;
  title: string;
  note?: string;
  footer?: string;
  color: string;
  p?: number;
  footerRight?: string;
  clip?: boolean;
  children: React.ReactNode;
}> = ({ uid, x, y, w, h, index, title, note, footer, color, p = 1, footerRight, clip = true, children }) => {
  const e = easeOutCubic(clamp01(p));
  const head = 34;
  const foot = footer || footerRight ? 22 : 0;
  const bodyY = y + head;
  const bodyH = h - head;
  // the header is measured, not guessed: a long title pushes the note out
  // (or drops it) instead of printing the two on top of each other.
  const idxW = index ? Math.max(20, index.length * 9) : 0;
  const titleX = x + (index ? 34 + idxW + 10 : 12);
  const titleW = title.length * 10.8;
  const noteRoom = x + w - 14 - (titleX + titleW) - 12;
  const noteFit = (fs: number) => (note ? note.length * (fs * 0.62 + fs * 0.16) : 1e9) <= noteRoom;
  const noteSize = !note ? 0 : noteFit(10.5) ? 10.5 : noteFit(9) ? 9 : 0;
  return (
    <g opacity={e}>
      {/* drop shadow + panel */}
      <rect x={x + 5} y={y + 8} width={w} height={h} fill="rgba(0,0,0,0.32)" />
      <rect x={x} y={y} width={w} height={h} fill="rgba(9,10,12,0.62)" stroke="rgba(238,228,208,0.22)" strokeWidth={1} />

      {/* corner ticks */}
      {[
        [x, y, 1, 1],
        [x + w, y, -1, 1],
        [x, y + h, 1, -1],
        [x + w, y + h, -1, -1],
      ].map(([cx, cy, sx, sy], k) => (
        <g key={k} stroke={color} strokeWidth={1.3} opacity={0.75}>
          <line x1={cx} y1={cy} x2={cx + sx * 11} y2={cy} />
          <line x1={cx} y1={cy} x2={cx} y2={cy + sy * 11} />
        </g>
      ))}

      {/* header */}
      <g>
        {index && (
          <>
            <rect x={x + 12} y={y + 11} width={16} height={2.6} fill={color} opacity={0.85} />
            <text x={x + 34} y={y + 18} fontFamily={IDENTITY.fontMono} fontSize={11} letterSpacing="0.22em" fill={color} opacity={0.9}>
              {index}
            </text>
          </>
        )}
        <text
          x={titleX}
          y={y + 18}
          fontFamily={IDENTITY.fontMono}
          fontSize={12.5}
          letterSpacing="0.24em"
          fill="rgba(238,228,208,0.8)"
        >
          {title}
        </text>
        {note && noteSize > 0 && (
          <text x={x + w - 14} y={y + 18} textAnchor="end" fontFamily={IDENTITY.fontMono} fontSize={noteSize} letterSpacing="0.16em" fill={LABEL_DIM}>
            {note}
          </text>
        )}
        <line x1={x + 12} y1={y + head - 8} x2={x + w - 12} y2={y + head - 8} stroke={RULE_SOFT} strokeWidth={1} />
      </g>

      {/* body */}
      {clip ? (
        <g>
          <defs>
            <clipPath id={`fig-${uid}`}>
              <rect x={x + 1} y={bodyY + 1} width={w - 2} height={Math.max(0, bodyH * easeOutQuint(clamp01((p - 0.05) / 0.85)))} />
            </clipPath>
          </defs>
          <g clipPath={`url(#fig-${uid})`}>{children}</g>
        </g>
      ) : (
        <g>{children}</g>
      )}

      {/* footer */}
      {foot > 0 && (
        <g>
          <line x1={x + 12} y1={y + h - foot - 2} x2={x + w - 12} y2={y + h - foot - 2} stroke={RULE_SOFT} strokeWidth={1} />
          {footer && (
            <text x={x + 12} y={y + h - 8} fontFamily={IDENTITY.fontMono} fontSize={10} letterSpacing="0.14em" fill={LABEL_DIM}>
              {footer}
            </text>
          )}
          {footerRight && (
            <text x={x + w - 12} y={y + h - 8} textAnchor="end" fontFamily={IDENTITY.fontMono} fontSize={10} letterSpacing="0.14em" fill={LABEL_DIM}>
              {footerRight}
            </text>
          )}
        </g>
      )}

      <Hatch x={x + 1} y={y + h - 4} w={w - 2} h={3} step={4} angle={0} color={color} opacity={0.32} width={1} />
      <InkEdge x={x} y={y} w={w} h={h} color={color} opacity={0.26 * e} seed={Math.round(y) % 13} width={1} progress={p} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// figures & numbers
// ---------------------------------------------------------------------------

export const KeyNumber: React.FC<{
  x: number;
  y: number;
  value: string;
  unit?: string;
  size: number;
  color: string;
  unitColor?: string;
  anchor?: 'start' | 'middle' | 'end';
  p?: number;
  label?: string;
  labelColor?: string;
  tracking?: string;
  weight?: number;
}> = ({ x, y, value, unit, size, color, unitColor, anchor = 'start', p = 1, label, labelColor, tracking = '-0.03em', weight = 400 }) => {
  const e = easeOutQuint(clamp01(p));
  const rise = (1 - e) * size * 0.22;
  return (
    <g opacity={easeOutCubic(clamp01(p * 1.6))}>
      <text
        x={x}
        y={y + rise}
        fill={color}
        fontFamily={IDENTITY.fontDisplay}
        fontSize={size}
        fontWeight={weight}
        letterSpacing={tracking}
        textAnchor={anchor}
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
      </text>
      {unit && (
        <text
          x={anchor === 'start' ? x + 8 : anchor === 'end' ? x - 8 : x}
          y={y - size * 0.42 + rise}
          fill={unitColor ?? color}
          fontFamily={IDENTITY.fontMono}
          fontSize={Math.max(12, size * 0.19)}
          letterSpacing="0.16em"
          textAnchor={anchor === 'middle' ? 'middle' : anchor}
          opacity={0.85}
        >
          {unit}
        </text>
      )}
      {label && (
        <text
          x={x}
          y={y + size * 0.3 + rise}
          fill={labelColor ?? LABEL}
          fontFamily={IDENTITY.fontMono}
          fontSize={Math.max(9, size * 0.075)}
          letterSpacing="0.2em"
          textAnchor={anchor}
        >
          {label}
        </text>
      )}
    </g>
  );
};

/** hairline plot grid. */
export const HairGrid: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  cols?: number;
  rows?: number;
  color?: string;
  opacity?: number;
}> = ({ x, y, w, h, cols = 4, rows = 4, color = RULE_SOFT, opacity = 1 }) => (
  <g opacity={opacity} stroke={color} strokeWidth={1}>
    {Array.from({ length: Math.max(0, cols - 1) }).map((_, k) => (
      <line key={`c${k}`} x1={x + (w * (k + 1)) / cols} y1={y} x2={x + (w * (k + 1)) / cols} y2={y + h} />
    ))}
    {Array.from({ length: Math.max(0, rows - 1) }).map((_, k) => (
      <line key={`r${k}`} x1={x} y1={y + (h * (k + 1)) / rows} x2={x + w} y2={y + (h * (k + 1)) / rows} />
    ))}
  </g>
);

/** axis with ticks, optional log scale. */
export const Axis: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  side?: 'bottom' | 'left';
  ticks?: readonly number[];
  labels?: readonly string[];
  labelSize?: number;
  progress?: number;
  log?: boolean;
  domain?: [number, number];
}> = ({ x, y, w, h, color = RULE, side = 'bottom', ticks = [], labels = [], labelSize = 10, progress = 1, log = false, domain }) => {
  const e = easeOutCubic(clamp01(progress));
  const at = (v: number) => {
    if (!domain) return 0;
    const [a, b] = domain;
    const pos = log ? (Math.log10(v) - Math.log10(Math.max(a, 1e-9))) / (Math.log10(b) - Math.log10(Math.max(a, 1e-9))) : (v - a) / (b - a);
    return clamp01(pos);
  };
  return (
    <g opacity={e}>
      {side === 'bottom' ? (
        <>
          <line x1={x} y1={y} x2={x + w * e} y2={y} stroke={color} strokeWidth={1.2} />
          {ticks.map((v, k) => {
            const px = x + w * (domain ? at(v) : k / Math.max(1, ticks.length - 1));
            return (
              <g key={k}>
                <line x1={px} y1={y} x2={px} y2={y + 7} stroke={color} strokeWidth={1.1} />
                {labels[k] && (
                  <text x={px} y={y + 22} textAnchor="middle" fontFamily={IDENTITY.fontMono} fontSize={labelSize} letterSpacing="0.12em" fill={LABEL}>
                    {labels[k]}
                  </text>
                )}
              </g>
            );
          })}
        </>
      ) : (
        <>
          <line x1={x} y1={y} x2={x} y2={y + h * e} stroke={color} strokeWidth={1.2} />
          {ticks.map((v, k) => {
            const py = y + h - h * (domain ? at(v) : k / Math.max(1, ticks.length - 1));
            return (
              <g key={k}>
                <line x1={x - 7} y1={py} x2={x} y2={py} stroke={color} strokeWidth={1.1} />
                {labels[k] && (
                  <text x={x - 11} y={py + 3.5} textAnchor="end" fontFamily={IDENTITY.fontMono} fontSize={labelSize} letterSpacing="0.1em" fill={LABEL}>
                    {labels[k]}
                  </text>
                )}
              </g>
            );
          })}
        </>
      )}
    </g>
  );
};

/** filled area + drawn line, used for the cooling curve and light-time ramps. */
export const AreaSeries: React.FC<{
  uid: string;
  points: readonly [number, number][];
  color: string;
  fillFrom?: string;
  fillTo?: string;
  width?: number;
  progress?: number;
  dots?: boolean;
  closed?: boolean;
}> = ({ uid, points, color, fillFrom = 'rgba(255,255,255,0.18)', fillTo = 'rgba(255,255,255,0)', width = 2.6, progress = 1, dots = false, closed = true }) => {
  if (points.length < 2) return null;
  const e = easeInOutCubic(clamp01(progress));
  const d = points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
  const baseY = Math.max(...points.map((p) => p[1]));
  const area = `${d} L ${points[points.length - 1][0].toFixed(1)} ${baseY.toFixed(1)} L ${points[0][0].toFixed(1)} ${baseY.toFixed(1)} Z`;
  const len = points.reduce((acc, p, i) => (i === 0 ? 0 : acc + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])), 0);
  return (
    <g>
      <defs>
        <linearGradient id={`area-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillFrom} />
          <stop offset="100%" stopColor={fillTo} />
        </linearGradient>
      </defs>
      {closed && <path d={area} fill={`url(#area-${uid})`} opacity={e} />}
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - e)} />
      {dots &&
        points.map(([px, py], k) => (
          <circle key={k} cx={px} cy={py} r={3} fill={color} opacity={clamp01(e * 1.4 - k * 0.04)} />
        ))}
    </g>
  );
};

/** label + value + proportional bar; the workhorse of every comparison plate. */
export const BarRow: React.FC<{
  x: number;
  y: number;
  w: number;
  label: string;
  value: string;
  frac: number;
  color: string;
  labelColor?: string;
  valueColor?: string;
  progress?: number;
  height?: number;
  barColor?: string;
  labelSize?: number;
}> = ({ x, y, w, label, value, frac, color, labelColor = LABEL, valueColor, progress = 1, height = 14, barColor, labelSize = 11 }) => {
  const e = easeInOutCubic(clamp01(progress));
  return (
    <g>
      <text x={x} y={y + height - 2} fontFamily={IDENTITY.fontMono} fontSize={labelSize} letterSpacing="0.18em" fill={labelColor}>
        {label}
      </text>
      <rect x={x + w * 0.34} y={y} width={w * 0.56} height={height} fill="rgba(238,228,208,0.05)" />
      <rect x={x + w * 0.34} y={y} width={w * 0.56 * clamp01(frac) * e} height={height} fill={barColor ?? color} />
      <line x1={x + w * 0.34} y1={y} x2={x + w * 0.34} y2={y + height} stroke="rgba(238,228,208,0.2)" strokeWidth={1} />
      <text x={x + w} y={y + height - 2} textAnchor="end" fontFamily={IDENTITY.fontMono} fontSize={labelSize} letterSpacing="0.08em" fill={valueColor ?? 'rgba(240,233,219,0.75)'}>
        {value}
      </text>
    </g>
  );
};

/** bracketed editorial callout: label, line and optional secondary line. */
export const Callout: React.FC<{
  x: number;
  y: number;
  title: string;
  body?: string;
  color: string;
  p?: number;
  size?: number;
  bodySize?: number;
  width?: number;
}> = ({ x, y, title, body, color, p = 1, size = 12, bodySize = 11, width = 220 }) => {
  const e = easeOutQuint(clamp01(p));
  return (
    <g opacity={easeOutCubic(p)}>
      <rect x={x} y={y - 9} width={2.5} height={body ? 32 : 16} fill={color} opacity={0.9} />
      <text x={x + 10} y={y} fontFamily={IDENTITY.fontMono} fontSize={size} letterSpacing="0.2em" fill={color}>
        {title}
      </text>
      {body && (
        <text x={x + 10} y={y + 17} fontFamily={IDENTITY.fontMono} fontSize={bodySize} letterSpacing="0.1em" fill={LABEL}>
          {body}
        </text>
      )}
      <line x1={x} y1={y + 26} x2={x + width * e} y2={y + 26} stroke={RULE_SOFT} strokeWidth={1} />
    </g>
  );
};

/** small legend row: swatch + text, laid out horizontally. */
export const Legend: React.FC<{
  x: number;
  y: number;
  items: readonly { color: string; label: string; kind?: 'line' | 'dash' | 'dot' }[];
  size?: number;
  gap?: number;
}> = ({ x, y, items, size = 9, gap = 16 }) => {
  let cursor = x;
  return (
    <g>
      {items.map((it, k) => {
        const w = it.label.length * size * 0.72 + 22;
        const el = (
          <g key={k} transform={`translate(${cursor} 0)`}>
            {it.kind === 'dash' ? (
              <line x1={0} y1={y} x2={16} y2={y} stroke={it.color} strokeWidth={1.6} strokeDasharray="4 3" />
            ) : it.kind === 'dot' ? (
              <circle cx={7} cy={y} r={3.4} fill={it.color} />
            ) : (
              <line x1={0} y1={y} x2={16} y2={y} stroke={it.color} strokeWidth={2.4} />
            )}
            <text x={22} y={y + 3} fontFamily={IDENTITY.fontMono} fontSize={size} letterSpacing="0.16em" fill={LABEL}>
              {it.label}
            </text>
          </g>
        );
        cursor += w + gap;
        return el;
      })}
    </g>
  );
};

/** vertical measuring scale: ticks every `minor`, label every `major`. */
export const Measure: React.FC<{
  x: number;
  y: number;
  h: number;
  color?: string;
  marks: readonly { at: number; label: string; accent?: boolean }[];
  progress?: number;
}> = ({ x, y, h, color = RULE, marks, progress = 1 }) => {
  const e = easeOutCubic(clamp01(progress));
  return (
    <g opacity={e}>
      <line x1={x} y1={y} x2={x} y2={y + h * e} stroke={color} strokeWidth={1.2} />
      {Array.from({ length: 13 }).map((_, k) => {
        const py = y + (h * k) / 12;
        const major = k % 3 === 0;
        return <line key={k} x1={x} y1={py} x2={x + (major ? 9 : 5)} y2={py} stroke={color} strokeWidth={1} />;
      })}
      {marks.map((m, k) => {
        const py = y + h * clamp01(m.at);
        return (
          <g key={k}>
            <line x1={x} y1={py} x2={x + 14} y2={py} stroke={m.accent ? '#E8C48A' : color} strokeWidth={m.accent ? 1.8 : 1.1} />
            <text x={x + 20} y={py + 3.5} fontFamily={IDENTITY.fontMono} fontSize={9.5} letterSpacing="0.12em" fill={m.accent ? '#E8C48A' : LABEL}>
              {m.label}
            </text>
          </g>
        );
      })}
    </g>
  );
};

/** deterministic scatter for star maps and dust fields inside panels. */
export const Scatter: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  count?: number;
  seed?: number;
  color?: string;
  minR?: number;
  maxR?: number;
  opacity?: number;
}> = ({ x, y, w, h, count = 40, seed = 7, color = 'rgba(226,238,244,0.7)', minR = 0.7, maxR = 1.9 , opacity = 0.6 }) => (
  <g opacity={opacity}>
    {Array.from({ length: count }).map((_, k) => (
      <circle
        key={k}
        cx={x + 6 + hash(k + seed, 91) * (w - 12)}
        cy={y + 6 + hash(k + seed, 92) * (h - 12)}
        r={minR + hash(k + seed, 93) * (maxR - minR)}
        fill={color}
        opacity={0.25 + hash(k + seed, 94) * 0.6}
      />
    ))}
  </g>
);

/** four-step scale bar with optional unit, drawn at the bottom of a plate. */
export const ScaleBar: React.FC<{
  x: number;
  y: number;
  w: number;
  label: string;
  color?: string;
  segments?: number;
  progress?: number;
}> = ({ x, y, w, label, color = LABEL, segments = 4, progress = 1 }) => {
  const e = easeOutCubic(clamp01(progress));
  const seg = w / segments;
  return (
    <g opacity={e}>
      {Array.from({ length: segments }).map((_, k) => (
        <rect key={k} x={x + k * seg} y={y} width={seg} height={5} fill={k % 2 === 0 ? color : 'rgba(238,228,208,0.1)'} opacity={0.55} />
      ))}
      <line x1={x} y1={y - 3} x2={x + w * e} y2={y - 3} stroke={color} strokeWidth={1} opacity={0.5} />
      <text x={x} y={y + 18} fontFamily={IDENTITY.fontMono} fontSize={9} letterSpacing="0.14em" fill={LABEL}>
        {label}
      </text>
    </g>
  );
};
