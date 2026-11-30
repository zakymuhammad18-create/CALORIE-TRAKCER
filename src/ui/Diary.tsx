import { useEffect, useMemo, useState } from 'react';
import { type LogEntry, MEAL_SLOTS } from '../data/types';
import { addDays, prettyDate, todayStr } from '../lib/date';
import { addN, EXTRAS, type Food, fmt, ZERO } from '../lib/foods';
import type { AppApi } from './App';
import { Card, ConfBadge, Kcal } from './components';
import { FoodSheet } from './LogFood';

export function Diary({ api }: { api: AppApi }) {
  const { date, setDate, logs, plan } = api;
  const [editing, setEditing] = useState<{ food: Food; entry: LogEntry } | null>(null);
  const [week, setWeek] = useState<LogEntry[]>([]);
  const total = useMemo(() => logs.reduce((t, l) => addN(t, l), ZERO), [logs]);
  const byId = useMemo(() => new Map(api.foods.map((f) => [f.id, f])), [api.foods]);

  useEffect(() => {
    api.store.listLogs(addDays(date, -6), date).then(setWeek).catch(() => setWeek([]));
  }, [api.store, date, logs]);

  const days = Array.from({ length: 7 }, (_, i) => addDays(date, i - 6));
  const perDay = days.map((d) => week.filter((l) => l.date === d).reduce((s, l) => s + l.kcal, 0));
  const loggedDays = perDay.filter((k) => k > 0);
  const avg = loggedDays.length ? loggedDays.reduce((a, b) => a + b, 0) / loggedDays.length : 0;
  const weeklyDelta = loggedDays.reduce((s, k) => s + (k - api.plan.tdee), 0);
  const maxBar = Math.max(plan.targetKcal * 1.3, ...perDay);

  function edit(e: LogEntry) {
    const f = byId.get(e.foodId) ?? {
      id: e.foodId, n: e.name, m: e.merchant, cat: '', b: 'porsi' as const,
      kcal: e.kcal / (e.amount || 1), p: e.p / (e.amount || 1), c: e.c / (e.amount || 1), f: e.f / (e.amount || 1),
      conf: e.conf, v: 'umum' as const, s: [], d: e.isDrink ? 1 as const : 0 as const, a: [], rec: 0 as const, sl: '1 porsi',
    };
    setEditing({ food: f, entry: e });
  }

  return (
    <div className="page">
      <header className="page-head row-between">
        <div>
          <h1>Ledger harian</h1>
          <p className="muted">Semua yang kamu makan & minum, dengan kalori dan makro.</p>
        </div>
        <div className="date-nav">
          <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Hari sebelumnya">‹</button>
          <b>{prettyDate(date)}</b>
          <button className="icon-btn" disabled={date >= todayStr()} onClick={() => setDate(addDays(date, 1))} aria-label="Hari berikutnya">›</button>
        </div>
      </header>

      <div className="ledger-total card">
        <div><span className="muted">Target</span><b><Kcal v={plan.targetKcal} /></b></div>
        <div><span className="muted">Terpakai</span><b><Kcal v={total.kcal} /></b></div>
        <div><span className="muted">{plan.targetKcal - total.kcal >= 0 ? 'Sisa' : 'Lebih'}</span><b className={plan.targetKcal - total.kcal >= 0 ? 'pos' : 'neg'}><Kcal v={Math.abs(plan.targetKcal - total.kcal)} /></b></div>
        <div><span className="muted">P / K / L</span><b>{fmt(total.p, 0)} / {fmt(total.c, 0)} / {fmt(total.f, 0)} g</b></div>
      </div>

      {MEAL_SLOTS.map((s) => {
        const items = logs.filter((l) => l.slot === s.id);
        const k = items.reduce((t, l) => t + l.kcal, 0);
        return (
          <Card key={s.id} title={s.label} action={<span className="muted">{Math.round(k)} kkal</span>}>
            {items.length === 0 ? (
              <button className="link" onClick={() => api.logFor(s.id)}>+ Catat {s.label.toLowerCase()}</button>
            ) : (
              <ul className="ledger-list">
                {items.map((e) => (
                  <li key={e.id}>
                    <div className="food-main">
                      <b>{e.name}</b>
                      <small className="muted">
                        {[e.merchant, e.portionLabel, ...Object.entries(e.extras).filter(([id]) => !id.startsWith('pl.')).map(([id, q]) => `+${fmt(q)} ${EXTRAS.find((x) => x.id === id)?.unit ?? ''} ${EXTRAS.find((x) => x.id === id)?.label.toLowerCase() ?? id}`)].filter(Boolean).join(' · ')}
                      </small>
                      <small className="muted">P {fmt(e.p)} · K {fmt(e.c)} · L {fmt(e.f)} g <ConfBadge conf={e.conf} /></small>
                    </div>
                    <div className="ledger-actions">
                      <b>{Math.round(e.kcal)}</b>
                      <button className="icon-btn" onClick={() => edit(e)} aria-label="Ubah">✎</button>
                      <button className="icon-btn" onClick={() => api.deleteLog(e)} aria-label="Hapus">🗑</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}

      <Card title="7 hari terakhir" icon="📊">
        <div className="week-chart">
          {days.map((d, i) => {
            const k = perDay[i]!;
            return (
              <button key={d} className={`wbar ${d === date ? 'on' : ''}`} onClick={() => setDate(d)} title={`${Math.round(k)} kkal`}>
                <div className="wbar-track">
                  <div className="wbar-target" style={{ bottom: `${(plan.targetKcal / maxBar) * 100}%` }} />
                  <div className={`wbar-fill ${k > plan.targetKcal ? 'over' : ''}`} style={{ height: `${(k / maxBar) * 100}%` }} />
                </div>
                <small>{new Date(d + 'T00:00').toLocaleDateString('id-ID', { weekday: 'short' })}</small>
              </button>
            );
          })}
        </div>
        <p className="small">
          Rata-rata {Math.round(avg).toLocaleString('id-ID')} kkal/hari dari {loggedDays.length} hari tercatat.{' '}
          {loggedDays.length > 0 && (
            <>Total {weeklyDelta <= 0 ? 'defisit' : 'surplus'} terhadap TDEE: <b>{Math.abs(Math.round(weeklyDelta)).toLocaleString('id-ID')} kkal</b> (≈ {fmt(Math.abs(weeklyDelta) / 7700, 2)} kg).</>
          )}
        </p>
      </Card>

      <FoodSheet api={api} food={editing?.food ?? null} entry={editing?.entry} onClose={() => setEditing(null)} />
    </div>
  );
}
