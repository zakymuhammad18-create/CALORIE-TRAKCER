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
