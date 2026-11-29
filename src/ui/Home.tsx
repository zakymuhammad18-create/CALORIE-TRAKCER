import { useMemo, useState } from 'react';
import { MEAL_SLOTS } from '../data/types';
import { addN, ZERO } from '../lib/foods';
import { recommend } from '../lib/recommend';
import type { AppApi } from './App';
import { Card, Kcal, MacroBar, Ring } from './components';
import { FastingMini } from './Fasting';
import { SuggestionCard } from './Recs';

const TIPS = [
  'Protein tinggi membantu menjaga otot saat defisit dan bikin kenyang lebih lama.',
  'Minyak goreng 1 sendok makan ≈ 120 kkal. Catat tambahan minyak supaya hitungan tetap jujur.',
  'Es teh manis jumbo bisa 150–200 kkal. Coba ganti teh tawar atau "less sugar".',
  'Timbang berat badan di jam yang sama tiap pagi; lihat tren mingguan, bukan harian.',
  'Untuk bulking, tambah kalori dari makanan padat gizi: nasi, telur, susu, kacang.',
  'Nasi 1 centong ±100 g ≈ 130 kkal. Porsi warteg biasanya 2 centong.',
  'Kurang tidur meningkatkan rasa lapar. Usahakan tidur 7–8 jam.',
];

export function Home({ api }: { api: AppApi }) {
  const [editK, setEditK] = useState<string | null>(null);
  const { plan, logs, water, profile } = api;
  const total = useMemo(() => logs.reduce((t, l) => addN(t, l), ZERO), [logs]);
  const remaining = plan.targetKcal - total.kcal;
  const drank = water.reduce((s, w) => s + w.ml, 0);
  const now = new Date();
  const recs = useMemo(
    () => recommend({ foods: api.foods, profile, plan, todayLogs: logs, recentFoodIds: api.recentIds, now, seed: api.session.userId }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api.foods, profile, plan.targetKcal, logs, api.recentIds, now.getHours()],
  );
  const next = recs.find((r) => r.state === 'sekarang') ?? recs.find((r) => r.state === 'nanti');
  const hour = now.getHours();
  const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  const tip = TIPS[(now.getDate() + now.getHours()) % TIPS.length];

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">PERJALANAN SEHATMU</p>
          <h1 className="script">{greet}, {profile.name || 'kamu'}</h1>
          <p className="muted">
            {profile.goal === 'diet' ? 'Jaga defisit hari ini' : profile.goal === 'bulking' ? 'Penuhi surplus hari ini' : 'Jaga keseimbangan hari ini'} ·
            target {plan.targetKcal.toLocaleString('id-ID')} kkal
          </p>
        </div>
        <button className="btn primary" onClick={() => api.go('catat')}>+ Catat makanan</button>
      </header>

      <FastingMini api={api} />

      <div className="grid-home">
        <Card title="Kalori hari ini" icon="🔥" className="kcal-card">
          <div className="kcal-wrap">
            <Ring value={total.kcal} max={plan.targetKcal}>
              <b className="ring-num"><Kcal v={Math.abs(remaining)} /></b>
              <span className="muted small">{remaining >= 0 ? 'kkal tersisa' : 'kkal kelebihan'}</span>
            </Ring>
            <dl className="kcal-stats">
              <div><dt>🎯 Target{plan.custom ? ' (manual)' : ''} <button className="link tiny" onClick={() => setEditK(String(plan.targetKcal))} aria-label="Ubah target kalori">✏️</button></dt><dd><Kcal v={plan.targetKcal} /> kkal</dd></div>
              <div><dt>🍽️ Terpakai</dt><dd><Kcal v={total.kcal} /> kkal</dd></div>
              <div><dt>{remaining >= 0 ? '🌿 Sisa' : '⚠️ Lebih'}</dt><dd className={remaining >= 0 ? 'pos' : 'neg'}><Kcal v={Math.abs(remaining)} /> kkal</dd></div>
              <div><dt>📉 {plan.deltaKcal <= 0 ? 'Defisit' : 'Surplus'} rencana</dt><dd>{Math.abs(plan.deltaKcal)} kkal</dd></div>
            </dl>
          </div>
          {editK !== null && (
            <form className="row" onSubmit={async (e) => { e.preventDefault(); const v = Math.round(Number(editK)); if (v >= 500 && v <= 8000) { await api.saveProfile({ ...profile, customKcal: v }); setEditK(null); } }}>
              <input type="number" inputMode="numeric" min={500} max={8000} step={10} value={editK} onChange={(e) => setEditK(e.target.value)} aria-label="Target kalori (kkal)" />
              <button className="btn primary">Simpan</button>
              <button type="button" className="btn ghost" onClick={async () => { await api.saveProfile({ ...profile, customKcal: null }); setEditK(null); }}>Otomatis</button>
            </form>
          )}
          {profile.goal === 'bulking' && remaining > 0 && hour >= 18 && <p className="warn small">Masih kurang {Math.round(remaining)} kkal untuk surplus hari ini. Tambah satu snack padat energi.</p>}
          {profile.goal === 'diet' && remaining < 0 && <p className="warn small">Sudah melewati target. Defisit hari ini berkurang {Math.round(-remaining)} kkal; tidak apa-apa, lanjutkan besok.</p>}
        </Card>

        <Card title="Makronutrien" icon="🥩">
          <MacroBar label="Protein" value={total.p} target={plan.proteinG} color="linear-gradient(90deg,#c084fc,#f0abfc)" />
          <MacroBar label="Karbohidrat" value={total.c} target={plan.carbG} color="linear-gradient(90deg,#fb7185,#fda4af)" />
          <MacroBar label="Lemak" value={total.f} target={plan.fatG} color="linear-gradient(90deg,#f59e0b,#fde68a)" />
          <p className="muted tiny">Target protein {profile.goal === 'diet' ? 'tinggi untuk menjaga otot saat defisit' : profile.goal === 'bulking' ? 'untuk membangun otot' : 'harian'}.</p>
        </Card>

        <Card title="Hidrasi" icon="💧" action={<button className="link" onClick={() => api.go('air')}>Detail</button>}>
          <div className="water-mini">
            <Ring value={drank} max={plan.waterMl} size={110} stroke={10} color="#38bdf8">
              <b>{(drank / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} L</b>
              <span className="muted tiny">/ {(plan.waterMl / 1000).toLocaleString('id-ID')} L</span>
            </Ring>
            <div className="water-btns">
              {[250, 500].map((ml) => <button key={ml} className="btn soft" onClick={() => api.addWater(ml)}>+{ml} ml</button>)}
            </div>
          </div>
        </Card>
      </div>

      {next && (
        <Card title={`Rekomendasi ${next.label.toLowerCase()} (±${next.budgetKcal} kkal)`} icon="✨" action={<button className="link" onClick={() => api.go('rekomendasi')}>Semua waktu makan →</button>}>
          <div className="sug-row">
            {next.suggestions.map((s) => <SuggestionCard key={s.key} s={s} slot={next.slot} api={api} />)}
          </div>
          <p className="muted tiny">Pilihan berganti setiap jam dan menyesuaikan sisa kalorimu.</p>
        </Card>
      )}

      <Card title="Makanan hari ini" icon="📒" action={<button className="link" onClick={() => api.go('harian')}>Buka ledger →</button>}>
        <div className="slot-summary">
          {MEAL_SLOTS.map((s) => {
            const items = logs.filter((l) => l.slot === s.id);
            const k = items.reduce((t, l) => t + l.kcal, 0);
            return (
              <div key={s.id} className={`slot-pill ${items.length ? 'filled' : ''}`}>
                <span>{s.label}</span>
                <b>{items.length ? `${Math.round(k)} kkal` : '—'}</b>
                <small className="muted">{items.map((i) => i.name).join(', ') || 'Belum dicatat'}</small>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="insight">💡 <span>{tip}</span></div>
    </div>
  );
}
