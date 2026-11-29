import { useState } from 'react';
import { DEFAULT_PROFILE, type Profile, validateProfile } from '../lib/metabolic';
import { BodyFields, GoalFields, LifestyleFields, PlanSummary, PreferenceFields, TargetFields } from './ProfileFields';

const STEPS = ['Data tubuh', 'Keseharian', 'Tujuan', 'Ringkasan'];

export function Onboarding({ initialName, onDone }: { initialName: string; onDone: (p: Profile) => Promise<void> }) {
  const [p, setP] = useState<Profile>({ ...DEFAULT_PROFILE, name: initialName });
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const canNext = step !== 0 || !validateProfile(p);

  return (
    <div className="onboarding">
      <div className="brand">takaran<span>.</span></div>
      <div className="steps">
        {STEPS.map((s, i) => <span key={s} className={i === step ? 'on' : i < step ? 'done' : ''}>{i + 1}. {s}</span>)}
      </div>
      <section className="card">
        {step === 0 && (<><h2>Kenalan dulu</h2><p className="muted">Data ini dipakai menghitung BMR (energi saat istirahat) dan kebutuhan kalori harianmu.</p><BodyFields p={p} set={set} /></>)}
        {step === 1 && (<><h2>Keseharianmu</h2><p className="muted">Menentukan faktor aktivitas dan tempat makan yang direkomendasikan.</p><LifestyleFields p={p} set={set} /></>)}
        {step === 2 && (<><h2>Apa tujuanmu?</h2><GoalFields p={p} set={set} /><PreferenceFields p={p} set={set} /></>)}
        {step === 3 && (<><h2>Target harianmu, {p.name || 'kamu'}</h2><PlanSummary p={p} /><details className="small"><summary>Atur target kalori / air sendiri</summary><TargetFields p={p} set={set} /></details></>)}
        <div className="row-between">
          <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Kembali</button>
          {step < STEPS.length - 1 ? (
            <button className="btn primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Lanjut</button>
          ) : (
            <button className="btn primary" disabled={busy} onClick={async () => { setBusy(true); try { await onDone(p); } finally { setBusy(false); } }}>
              {busy ? 'Menyimpan…' : 'Mulai catat'}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
