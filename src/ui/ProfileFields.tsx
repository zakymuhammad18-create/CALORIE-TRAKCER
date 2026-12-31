import {
  ACTIVITY, type Activity, type GoalType, PERSONA, type Persona, type Profile, validateProfile,
} from '../lib/metabolic';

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
      {err && <p className="err span2">{err}</p>}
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

/** Preferences only, never used for automated targets. */
export function GoalFields({ p, set }: { p: Profile; set: Set }) {
  const goals: { id: GoalType; label: string }[] = [
    { id: 'diet', label: 'Turun berat' },
    { id: 'jaga', label: 'Jaga berat' },
    { id: 'bulking', label: 'Naik berat' },
  ];
  return (
    <>
      <p className="muted small">Simpan tujuan pribadi sebagai preferensi opsional. Aplikasi tidak menentukan intensitas atau target gizi.</p>
      {p.ageYears >= 18 && !validateProfile(p) && <div className="choice-grid three">
        {goals.map(g => <button type="button" key={g.id} className={`choice center ${p.goal === g.id ? 'on' : ''}`} onClick={() => set({ goal: g.id })}>{g.label}</button>)}
      </div>}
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
    </div>
  );
}

export function PlanSummary({ p }: { p: Profile }) {
  if (validateProfile(p)) return null;
  return <p className="muted">Mode pencatatan netral aktif. Target dan saran otomatis menunggu kajian keselamatan. Jika memerlukan target pribadi, konsultasikan dengan tenaga kesehatan.</p>;
}

/** Keep overrides in existing profiles without rendering or applying them. */
export function TargetFields(_props: { p: Profile; set: Set }) {
  return <p className="muted small">Perubahan target kalori dan air dinonaktifkan sementara; pengaturan lama tidak dihapus.</p>;
}
