import { type ReactNode, useEffect } from 'react';
import { type Confidence, CONF_LABEL, fmt } from '../lib/foods';

export function Ring({ value, max, size = 180, stroke = 14, children, color = 'url(#ringGrad)' }: {
  value: number; max: number; size?: number; stroke?: number; children?: ReactNode; color?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const over = max > 0 && value > max;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="60%" stopColor="#a3e635" />
            <stop offset="100%" stopColor="#facc15" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.08)" strokeWidth={stroke} fill="none" />
        {value > 0 && <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke={over ? '#fb7185' : color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dasharray .6s ease' }}
        />}
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export function MacroBar({ label, value, target, color, unit = 'g' }: { label: string; value: number; target: number; color: string; unit?: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className="macro">
      <div className="macro-head">
        <span>{label}</span>
        <span className="muted"><b>{fmt(value, 0)}</b> / {fmt(target, 0)} {unit}</span>
      </div>
      <div className="bar"><div style={{ width: `${pct}%`, background: color }} /></div>
    </div>
  );
}

export function ConfBadge({ conf }: { conf: Confidence | null }) {
  if (!conf) return <span className="badge badge-none">Gizi belum ada</span>;
  return <span className={`badge badge-${conf}`} title={CONF_LABEL[conf]}>{CONF_LABEL[conf]}</span>;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup">✕</button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Card({ title, icon, action, children, className = '' }: { title?: string; icon?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          {title && <h2>{icon && <span className="card-icon">{icon}</span>}{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kcal({ v }: { v: number }) {
  return <>{Math.round(v).toLocaleString('id-ID')}</>;
}

export function Toast({ text, onUndo }: { text: string | null; onUndo?: () => void }) {
  if (!text) return null;
  return (
    <div className="toast" role="status">
      {text}
      {onUndo && <button className="link" onClick={onUndo}>Urungkan</button>}
    </div>
  );
}

/** Cincin berlapis (luar → dalam): tiap lapis value/max. Lapis yang melewati target berubah merah muda tua. */
export function MultiRing({ rings, size = 168, children }: {
  rings: { value: number; max: number; color: string; width: number }[]; size?: number; children?: ReactNode;
}) {
  const c = size / 2;
  let r = c - (rings[0]?.width ?? 14) / 2 - 1;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        {rings.map((x, i) => {
          if (i > 0) r -= rings[i - 1]!.width / 2 + x.width / 2 + 2;
          const len = 2 * Math.PI * r;
          const pct = x.max > 0 ? Math.min(1, x.value / x.max) : 0;
          return (
            <g key={i}>
              <circle cx={c} cy={c} r={r} fill="none" stroke={x.color} strokeOpacity={0.16} strokeWidth={x.width} />
              {pct > 0 && (
                <circle cx={c} cy={c} r={r} fill="none" stroke={x.max > 0 && x.value > x.max * 1.05 ? '#fb7185' : x.color} strokeWidth={x.width}
                  strokeLinecap="round" strokeDasharray={`${len * pct} ${len}`} transform={`rotate(-90 ${c} ${c})`}
                  style={{ transition: 'stroke-dasharray .6s ease' }} />
              )}
            </g>
          );
        })}
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

/** Garis tren sederhana (SVG, tanpa library). */
export function Sparkline({ points, color = '#5eead4', height = 70 }: { points: number[]; color?: string; height?: number }) {
  if (points.length < 2) return null;
  const W = 300;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const xy = points.map((v, i) => [(i / (points.length - 1)) * W, 6 + (1 - (v - min) / span) * (height - 12)] as const);
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const last = xy[xy.length - 1]!;
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="spark" preserveAspectRatio="none" aria-hidden>
      <path d={`${d} L${W},${height} L0,${height} Z`} fill={color} fillOpacity={0.12} />
      <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r={4} fill={color} />
    </svg>
  );
}
