import type { CSSProperties } from 'react';

export function energyRatio(value: number, max: number) {
  return Number.isFinite(value) && Number.isFinite(max) && max > 0 ? Math.max(0, value / max) : 0;
}
export function EnergyCells({ value, max, tone }: { value: number; max: number; tone: 'cyan' | 'violet' | 'amber' | 'lime' }) {
  const ratio = energyRatio(value, max);
  const percent = Math.min(100, ratio * 100);
  return <div className="quantum-cells" role="img" aria-label={`${Math.round(ratio * 100)}% dari target`}>
    <img src={`/quantum/energy-${tone}-empty.svg`} alt="" aria-hidden="true" />
    <img className="quantum-cells-fill" src={`/quantum/energy-${tone}-${ratio > 1 ? 'over' : 'full'}.svg`} alt="" aria-hidden="true" style={{clipPath: `inset(0 ${100-percent}% 0 0)`}} />
  </div>;
}
export function HydrationChamber({ value, max }: { value: number; max: number }) {
  const ratio = energyRatio(value, max);
  return <div className="quantum-water" aria-hidden="true">
    <img src="/quantum/hydration-housing.svg" alt="" />
    <div className="quantum-fluid-well"><div className="quantum-fluid" style={{height:`${Math.min(1,ratio)*100}%`}} /></div>
  </div>;
}
export function ChronoInstrument({ progress, phase }: { progress: number; phase: 'off' | 'puasa' | 'makan' | 'siap' }) {
  const ratio = Number.isFinite(progress) ? Math.min(1, Math.max(0,progress)) : 0;
  return <div className="quantum-chrono" aria-hidden="true" style={{'--chrono-angle':`${ratio*360}deg`,'--chrono-color':phase==='makan'?'#ffb755':'#b58aff'} as CSSProperties}>
    <img src="/quantum/chrono-housing.svg" alt="" />
    <span className="quantum-chrono-progress" />
  </div>;
}
