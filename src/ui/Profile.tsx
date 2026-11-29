import { useState } from 'react';
import { type Profile, validateProfile } from '../lib/metabolic';
import type { AppApi } from './App';
import { Card } from './components';
import { BodyFields, GoalFields, LifestyleFields, PlanSummary, PreferenceFields, TargetFields } from './ProfileFields';

export function ProfilePage({ api }: { api: AppApi }) {
  const [p, setP] = useState<Profile>(api.profile);
  const [kg, setKg] = useState('');
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));
  const dirty = JSON.stringify(p) !== JSON.stringify(api.profile);
  const w = api.weights;
  const first = w[0];
  const last = w[w.length - 1];

  return (
    <div className="page">
      <header className="page-head row-between">
        <div><h1>Profil & target</h1><p className="muted">Ubah data atau mode, target langsung dihitung ulang.</p></div>
        <button className="btn primary" disabled={!dirty || !!validateProfile(p)} onClick={() => api.saveProfile(p)}>Simpan</button>
      </header>
      <div className="grid-profile">
        <div>
          <Card title="Data tubuh" icon="🧍"><BodyFields p={p} set={set} /></Card>
          <Card title="Tujuan & intensitas" icon="🎯"><GoalFields p={p} set={set} /></Card>
          <Card title="Target harian (bisa diedit)" icon="✏️"><TargetFields p={p} set={set} /></Card>
          <Card title="Keseharian" icon="💼"><LifestyleFields p={p} set={set} /></Card>
          <Card title="Preferensi" icon="⚙️"><PreferenceFields p={p} set={set} /></Card>
        </div>
        <div>
          <Card title="Hasil perhitungan" icon="🧮" className="sticky"><PlanSummary p={p} /></Card>
          <Card title="Progres berat badan" icon="⚖️">
            <form className="row" onSubmit={async (e) => { e.preventDefault(); const v = Number(kg.replace(',', '.')); if (v >= 30 && v <= 250) { await api.addWeight(v); setP((x) => ({ ...x, weightKg: v })); setKg(''); api.notify('Berat tercatat, target diperbarui'); } }}>
              <input type="number" inputMode="decimal" step="0.1" placeholder="Berat hari ini (kg)" value={kg} onChange={(e) => setKg(e.target.value)} />
              <button className="btn primary">Catat</button>
            </form>
            {w.length > 1 && first && last && (
              <>
                <WeightChart points={w.map((x) => x.kg)} />
                <p className="small">{first.kg} kg → {last.kg} kg ({last.kg - first.kg > 0 ? '+' : ''}{(last.kg - first.kg).toFixed(1)} kg sejak {new Date(first.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })})</p>
              </>
            )}
            {w.length <= 1 && <p className="muted small">Catat berat tiap minggu untuk melihat tren. Target kalori ikut menyesuaikan berat terbaru.</p>}
          </Card>
          <Card title="Akun" icon="👤">
            <p className="muted small">{api.session.mode === 'cloud' ? `Masuk sebagai ${api.session.email}. Data tersimpan aman di server, hanya bisa dilihat akunmu.` : 'Mode lokal: data hanya di perangkat & peramban ini.'}</p>
            <button className="btn ghost" onClick={api.signOut}>Keluar</button>
          </Card>
          <p className="muted tiny">Sumber data: katalog NOURISH (USDA FoodData Central CC0, Open Food Facts ODbL, informasi gizi resmi merchant, perhitungan resep), dan estimasi. Aplikasi ini bukan pengganti saran tenaga kesehatan.</p>
        </div>
      </div>
    </div>
  );
}

function WeightChart({ points }: { points: number[] }) {
  const min = Math.min(...points) - 1;
  const max = Math.max(...points) + 1;
  const W = 300;
  const H = 90;
  const d = points.map((v, i) => `${i === 0 ? 'M' : 'L'}${(i / (points.length - 1)) * W},${H - ((v - min) / (max - min)) * H}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="weight-chart" preserveAspectRatio="none">
      <path d={d} fill="none" stroke="#5eead4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
