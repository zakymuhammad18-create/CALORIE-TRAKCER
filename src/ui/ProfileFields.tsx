import {
  ACTIVITY, type Activity, BULK_LEVELS, type BulkLevel, computePlan, DIET_LEVELS, type DietLevel, type GoalType,
  PERSONA, type Persona, type Profile, bmi, bmiCategory, validateProfile,
} from '../lib/metabolic';
import { fmt } from '../lib/foods';

type Set = (patch: Partial<Profile>) => void;

const num = (v: string) => (v === '' ? NaN : Number(v.replace(',', '.')));

export function BodyFields({ p, set }: { p: Profile; set: Set }) {
  const err = validateProfile(p);
  return (
    <div className="grid2">
      <label className="span2">Nama panggilan<input value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="mis. Zaky" /></label>
      <div className="span2">
        <div className="field-label">Jenis kelamin</div>
        <div className="seg">
          <button type="button" className={p.sex === 'pria' ? 'on' : ''} onClick={() => set({ sex: 'pria' })}>Pria</button>
          <button type="button" className={p.sex === 'wanita' ? 'on' : ''} onClick={() => set({ sex: 'wanita' })}>Wanita</button>
        </div>
      </div>
      <label>Usia (tahun)<input type="number" inputMode="numeric" value={Number.isNaN(p.ageYears) ? '' : p.ageYears} onChange={(e) => set({ ageYears: num(e.target.value) })} /></label>
      <label>Tinggi (cm)<input type="number" inputMode="decimal" value={Number.isNaN(p.heightCm) ? '' : p.heightCm} onChange={(e) => set({ heightCm: num(e.target.value) })} /></label>
      <label>Berat sekarang (kg)<input type="number" inputMode="decimal" step="0.1" value={Number.isNaN(p.weightKg) ? '' : p.weightKg} onChange={(e) => set({ weightKg: num(e.target.value) })} /></label>
      <label>Berat target (kg, opsional)<input type="number" inputMode="decimal" step="0.1" value={p.targetWeightKg ?? ''} onChange={(e) => set({ targetWeightKg: e.target.value === '' ? null : num(e.target.value) })} /></label>
      {err ? <p className="err span2">{err}</p> : <p className="muted span2 small">BMI {fmt(bmi(p))} · {bmiCategory(bmi(p))} (batas Asia-Pasifik)</p>}
    </div>
  );
}

export function LifestyleFields({ p, set }: { p: Profile; set: Set }) {
  return (
    <>
      <div className="field-label">Pekerjaan / keseharian</div>
      <div className="choice-grid">
        {(Object.keys(PERSONA) as Persona[]).map((k) => (
          <button type="button" key={k} className={`choice ${p.persona === k ? 'on' : ''}`}
            onClick={() => set({ persona: k, activity: p.persona === k ? p.activity : PERSONA[k].activity })}>
            <b>{PERSONA[k].label}</b><small>{PERSONA[k].hint}</small>
          </button>
        ))}
      </div>
      <div className="field-label">Tingkat aktivitas harian</div>
      <div className="choice-list">
        {(Object.keys(ACTIVITY) as Activity[]).map((k) => (
          <button type="button" key={k} className={`choice row ${p.activity === k ? 'on' : ''}`} onClick={() => set({ activity: k })}>
            <b>{ACTIVITY[k].label} <span className="muted">×{ACTIVITY[k].factor}</span></b><small>{ACTIVITY[k].hint}</small>
          </button>
        ))}
      </div>
    </>
  );
}

export function GoalFields({ p, set }: { p: Profile; set: Set }) {
  const valid = !validateProfile(p);
  const kcalFor = (patch: Partial<Profile>) => (valid ? computePlan({ ...p, ...patch }).targetKcal : 0);
  const floored = (patch: Partial<Profile>) => valid && computePlan({ ...p, ...patch }).floored;
  const goals: { id: GoalType; label: string; icon: string; hint: string }[] = [
    { id: 'diet', label: 'Diet', icon: '🔥', hint: 'Turun berat (defisit)' },
    { id: 'jaga', label: 'Jaga berat', icon: '⚖️', hint: 'Pertahankan' },
    { id: 'bulking', label: 'Bulking', icon: '💪', hint: 'Naik berat (surplus)' },
  ];
  return (
    <>
      <div className="choice-grid three">
        {goals.map((g) => (
          <button type="button" key={g.id} className={`choice center ${p.goal === g.id ? 'on' : ''}`} onClick={() => set({ goal: g.id })}>
            <span className="big-emoji">{g.icon}</span><b>{g.label}</b><small>{g.hint}</small>
          </button>
        ))}
      </div>
      {p.goal === 'diet' && (
        <>
          <div className="field-label">Seberapa cepat?</div>
          <div className="choice-list">
            {(Object.keys(DIET_LEVELS) as DietLevel[]).map((k) => (
              <button type="button" key={k} className={`choice row level ${p.dietLevel === k ? 'on' : ''} ${k === 'ekstrem' ? 'danger' : ''}`} onClick={() => set({ dietLevel: k })}>
                <div>
                  <b>{DIET_LEVELS[k].label} · −{DIET_LEVELS[k].kgPerWeek} kg/minggu</b>
                  <small>{DIET_LEVELS[k].note}</small>
                </div>
                <span className="level-kcal">{valid ? `${kcalFor({ dietLevel: k }).toLocaleString('id-ID')} kkal` : '—'}{floored({ dietLevel: k }) && <small className="muted"> batas bawah</small>}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {p.goal === 'bulking' && (
        <>
          <div className="field-label">Seberapa cepat?</div>
          <div className="choice-list">
            {(Object.keys(BULK_LEVELS) as BulkLevel[]).map((k) => (
              <button type="button" key={k} className={`choice row level ${p.bulkLevel === k ? 'on' : ''}`} onClick={() => set({ bulkLevel: k })}>
                <div>
                  <b>{BULK_LEVELS[k].label} · +{BULK_LEVELS[k].kgPerWeek} kg/minggu</b>
                  <small>{BULK_LEVELS[k].note}</small>
                </div>
                <span className="level-kcal">{valid ? `${kcalFor({ bulkLevel: k }).toLocaleString('id-ID')} kkal` : '—'}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export function PreferenceFields({ p, set }: { p: Profile; set: Set }) {
  return (
    <div className="grid2">
      <div className="span2">
        <div className="field-label">Rekomendasi menu</div>
        <div className="seg">
          {(['semua', 'beli', 'masak'] as const).map((k) => (
            <button type="button" key={k} className={p.prefer === k ? 'on' : ''} onClick={() => set({ prefer: k })}>
              {k === 'semua' ? 'Beli & masak' : k === 'beli' ? 'Beli saja' : 'Masak sendiri'}
            </button>
          ))}
        </div>
      </div>
      <label className="check span2"><input type="checkbox" checked={p.halalOnly} onChange={(e) => set({ halalOnly: e.target.checked })} /> Sembunyikan menu babi & minuman beralkohol dari rekomendasi</label>
      <label className="span2">Target air harian (ml, kosongkan = otomatis)
        <input type="number" inputMode="numeric" step="50" value={p.waterTargetMl ?? ''} onChange={(e) => set({ waterTargetMl: e.target.value === '' ? null : num(e.target.value) })} />
      </label>
    </div>
  );
}

export function PlanSummary({ p }: { p: Profile }) {
  if (validateProfile(p)) return null;
  const plan = computePlan(p);
  return (
    <div className="plan-summary">
      <div className="plan-big">
        <span className="muted">Target harian{plan.custom ? ' (diatur manual)' : ''}</span>
        <b>{plan.targetKcal.toLocaleString('id-ID')} <small>kkal</small></b>
        <span className={plan.deltaKcal < 0 ? 'neg' : plan.deltaKcal > 0 ? 'pos' : 'muted'}>
          {plan.deltaKcal < 0 ? `Defisit ${Math.abs(plan.deltaKcal)} kkal` : plan.deltaKcal > 0 ? `Surplus ${plan.deltaKcal} kkal` : 'Seimbang'}
        </span>
      </div>
      <div className="plan-grid">
        <div><span className="muted">BMR</span><b>{plan.bmr.toLocaleString('id-ID')}</b></div>
        <div><span className="muted">TDEE</span><b>{plan.tdee.toLocaleString('id-ID')}</b></div>
        <div><span className="muted">Protein</span><b>{plan.proteinG} g</b></div>
        <div><span className="muted">Karbo</span><b>{plan.carbG} g</b></div>
        <div><span className="muted">Lemak</span><b>{plan.fatG} g</b></div>
        <div><span className="muted">Air</span><b>{(plan.waterMl / 1000).toLocaleString('id-ID')} L</b></div>
      </div>
      {plan.weeksToTarget !== null && <p className="small">Perkiraan mencapai {p.targetWeightKg} kg dalam ±{plan.weeksToTarget} minggu ({plan.kgPerWeek > 0 ? '+' : ''}{plan.kgPerWeek.toLocaleString('id-ID')} kg/minggu).</p>}
      {plan.warnings.map((w) => <p key={w} className="warn small">⚠️ {w}</p>)}
      <p className="muted tiny">BMR: rumus Mifflin-St Jeor. Semua angka adalah estimasi; kebutuhan tiap orang bisa berbeda ±10%. Sesuaikan setelah 2–3 minggu berdasarkan perubahan berat nyata.</p>
    </div>
  );
}

/** Target harian yang bisa diedit sendiri: kalori dan air. Kosongkan = otomatis. */
export function TargetFields({ p, set }: { p: Profile; set: Set }) {
  const auto = computePlan({ ...p, customKcal: null, waterTargetMl: null });
  return (
    <div className="target-fields">
      <div className="grid2">
        <label>Target kalori harian (kkal)
          <input type="number" inputMode="numeric" min={500} max={8000} step={10} placeholder={`Otomatis: ${auto.targetKcal}`}
            value={p.customKcal ?? ''} onChange={(e) => set({ customKcal: e.target.value === '' ? null : Math.round(num(e.target.value)) || null })} />
        </label>
        <label>Target air harian (ml)
          <input type="number" inputMode="numeric" min={500} max={8000} step={50} placeholder={`Otomatis: ${auto.waterMl}`}
            value={p.waterTargetMl ?? ''} onChange={(e) => set({ waterTargetMl: e.target.value === '' ? null : Math.round(num(e.target.value)) || null })} />
        </label>
      </div>
      <div className="chips">
        {[-500, -250, 250, 500].map((d) => (
          <button key={d} type="button" onClick={() => set({ customKcal: Math.max(500, (p.customKcal ?? auto.targetKcal) + d) })}>{d > 0 ? '+' : ''}{d} kkal</button>
        ))}
        {(p.customKcal || p.waterTargetMl) && <button type="button" onClick={() => set({ customKcal: null, waterTargetMl: null })}>↺ Kembali ke otomatis</button>}
      </div>
      <p className="muted tiny">Kosongkan untuk memakai hitungan otomatis dari data tubuh dan tujuan. Protein, karbo, dan lemak menyesuaikan target kalori yang kamu pilih.</p>
    </div>
  );
}
