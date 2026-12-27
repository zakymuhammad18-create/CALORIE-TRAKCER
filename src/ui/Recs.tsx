import { useEffect, useMemo, useState } from 'react';
import type { MealSlot } from '../data/types';
import { todayStr, uid } from '../lib/date';
import { fmt, completeNutrientsFor, VENUE_LABEL } from '../lib/foods';
import { PERSONA, type Persona, type Profile } from '../lib/metabolic';
import { msToNextRotation, recommend, type Suggestion } from '../lib/recommend';
import type { AppApi } from './App';
import { Card, ConfBadge } from './components';
import { FastingMini } from './Fasting';

const VENUE_ICON: Record<string, string> = {
  kakilima: '🛺', warteg: '🍛', padang: '🍲', merchant: '🏬', kemasan: '🏪', masak: '🍳', umum: '🥘', racik: '🍳',
};

export function SuggestionCard({ s, slot, api }: { s: Suggestion; slot: MealSlot; api: AppApi }) {
  const [done, setDone] = useState(false);
  async function logIt() {
    for (const it of s.items) {
      const n = completeNutrientsFor(it.food, it.amount);
      if (!n) return api.notify('Gizi belum lengkap. Periksa makanan terlebih dahulu.');
      await api.saveLog({
        id: uid(), date: todayStr(), slot, foodId: it.food.id, name: it.food.n, merchant: it.food.m,
        amount: it.amount, basis: it.food.b, portionLabel: it.label, extras: {},
        kcal: Math.round(n.kcal * 10) / 10, p: Math.round(n.p * 10) / 10, c: Math.round(n.c * 10) / 10, f: Math.round(n.f * 10) / 10,
        conf: it.food.conf, isDrink: it.food.d === 1, createdAt: new Date().toISOString(),
      });
    }
    setDone(true);
    api.setDate(todayStr());
    api.notify(`${s.title} dicatat (${Math.round(s.total.kcal)} kkal)`);
  }
  return (
    <div className="sug">
      <div className="sug-top">
        <span className="sug-venue">{VENUE_ICON[s.venue]} {s.venue === 'racik' ? 'Masak sendiri' : VENUE_LABEL[s.venue]}</span>
        <b className="sug-kcal">{Math.round(s.total.kcal)} kkal</b>
      </div>
      <h4>{s.title}</h4>
      <p className="muted small">{s.subtitle}</p>
      <p className="tiny">P {fmt(s.total.p, 0)} g · K {fmt(s.total.c, 0)} g · L {fmt(s.total.f, 0)} g {s.items.length === 1 && <ConfBadge conf={s.items[0]!.food.conf} />}</p>
      <button className="btn soft block" disabled={done} onClick={logIt}>{done ? '✓ Tercatat' : 'Catat ini'}</button>
    </div>
  );
}

export function Recs({ api }: { api: AppApi }) {
  const [now, setNow] = useState(new Date());
  const [persona, setPersona] = useState<Persona>(api.profile.persona);
  const [prefer, setPrefer] = useState<Profile['prefer']>(api.profile.prefer);
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const profile = { ...api.profile, persona, prefer };
  const todayLogs = api.date === todayStr() ? api.logs : [];
  const recs = useMemo(
    () => recommend({ foods: api.foods, profile, plan: api.plan, todayLogs, recentFoodIds: api.recentIds, now, seed: api.session.userId }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api.foods, persona, prefer, api.plan.targetKcal, todayLogs, api.recentIds, now.getHours()],
  );
  const mins = Math.ceil(msToNextRotation(now) / 60000);

  return (
    <div className="page">
      <header className="page-head">
        <h1>Rekomendasi menu hari ini</h1>
        <p className="muted">Disusun dari sisa kalorimu ({Math.max(0, Math.round(api.plan.targetKcal - todayLogs.reduce((s, l) => s + l.kcal, 0))).toLocaleString('id-ID')} kkal) dan dibagi ke waktu makan yang tersisa. Berganti dalam {mins} menit.</p>
      </header>
      <FastingMini api={api} />
      <div className="filters">
        <label>Untuk
          <select value={persona} onChange={(e) => setPersona(e.target.value as Persona)}>
            {(Object.keys(PERSONA) as Persona[]).map((k) => <option key={k} value={k}>{PERSONA[k].label}</option>)}
          </select>
        </label>
        <div className="seg small">
          {(['semua', 'beli', 'masak'] as const).map((k) => (
            <button key={k} className={prefer === k ? 'on' : ''} onClick={() => setPrefer(k)}>{k === 'semua' ? 'Semua' : k === 'beli' ? 'Beli' : 'Masak'}</button>
          ))}
        </div>
      </div>
      {recs.map((r) => (
        <Card key={r.slot} title={`${r.label}`} action={
          <span className={`slot-state ${r.state}`}>
            {r.state === 'tercatat' ? '✓ sudah dicatat' : r.state === 'lewat' ? 'terlewat' : r.state === 'sekarang' ? `sekarang · ±${r.budgetKcal} kkal` : `±${r.budgetKcal} kkal`}
          </span>
        }>
          {r.state === 'tercatat' || r.state === 'lewat' ? (
            <details>
              <summary className="muted small">Lihat saran</summary>
              <div className="sug-row">{r.suggestions.map((s) => <SuggestionCard key={s.key} s={s} slot={r.slot} api={api} />)}</div>
            </details>
          ) : (
            <div className="sug-row">{r.suggestions.map((s) => <SuggestionCard key={s.key} s={s} slot={r.slot} api={api} />)}</div>
          )}
        </Card>
      ))}
      <p className="muted tiny">Hanya makanan dengan data gizi terverifikasi atau dihitung dari resep yang direkomendasikan. Menu “Estimasi AI” tetap bisa dicari & dicatat, tetapi tidak disarankan otomatis.</p>
    </div>
  );
}
