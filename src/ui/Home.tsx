import { useEffect, useMemo, useState } from 'react';
import { type LogEntry, MEAL_SLOTS, type MealSlot } from '../data/types';
import { addDays, todayStr } from '../lib/date';
import { addN, fmt, ZERO } from '../lib/foods';
import { DIET_LEVELS, BULK_LEVELS } from '../lib/metabolic';
import { recommend, slotBudgets } from '../lib/recommend';
import type { AppApi } from './App';
import { Card, ConfBadge, Kcal, MultiRing, Sparkline } from './components';
import { FastingMini } from './Fasting';
import { EnergyCells, HydrationChamber } from './QuantumInstruments';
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

const SLOT_ICON: Record<MealSlot, string> = { sarapan: '🌅', snack_pagi: '🍌', siang: '☀️', snack_sore: '🍵', malam: '🌙' };
const COLORS = { kcal: '#c7f84a', p: '#c084fc', c: '#5eead4', f: '#fbbf24' };

export function Home({ api }: { api: AppApi }) {
  const [editK, setEditK] = useState<string | null>(null);
  const [week, setWeek] = useState<LogEntry[]>([]);
  const { plan, logs, water, profile } = api;
  const total = useMemo(() => logs.reduce((t, l) => addN(t, l), ZERO), [logs]);
  const remaining = plan.targetKcal - total.kcal;
  const drank = water.reduce((s, w) => s + w.ml, 0);
  const now = new Date();
  const hour = now.getHours();
  const today = todayStr();
  const isToday = api.date === today;

  useEffect(() => {
    api.store.listLogs(addDays(today, -6), today).then(setWeek).catch(() => setWeek([]));
  }, [api.store, today, logs]);

  const recs = useMemo(
    () => recommend({ foods: api.foods, profile, plan, todayLogs: logs, recentFoodIds: api.recentIds, now, seed: api.session.userId }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api.foods, profile, plan.targetKcal, logs, api.recentIds, hour],
  );
  const budgets = useMemo(() => slotBudgets(plan, logs, hour), [plan, logs, hour]);
  const next = recs.find((r) => r.state === 'sekarang') ?? recs.find((r) => r.state === 'nanti');
  const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  const tip = TIPS[(now.getDate() + now.getHours()) % TIPS.length];
  const goalLabel = profile.goal === 'diet' ? `Diet ${DIET_LEVELS[profile.dietLevel].label.toLowerCase()}`
    : profile.goal === 'bulking' ? `Bulking ${BULK_LEVELS[profile.bulkLevel].label.toLowerCase()}` : 'Jaga berat';
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  return (
    <div className="page home">
      <header className="home-top">
        <div>
          <small className="muted">{now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })}</small>
          <h1>{greet}, {profile.name || 'kamu'}</h1>
        </div>
        <button className="avatar" onClick={() => api.go('profil')} aria-label="Profil & target">{(profile.name || 'K').trim().charAt(0).toUpperCase()}</button>
      </header>

      <div className="days" aria-label="Riwayat 7 hari">
        {days.map((d) => {
          const k = week.filter((l) => l.date === d).reduce((s, l) => s + l.kcal, 0);
          const ok = k >= plan.targetKcal * 0.85 && k <= plan.targetKcal * 1.1;
          const cls = d === api.date ? 'today' : ok ? 'done' : k > 0 ? 'half' : '';
          return (
            <button key={d} className={`day ${cls}`} onClick={() => api.setDate(d)} aria-label={`${d}: ${Math.round(k)} kkal`}>
              {new Date(d + 'T00:00').toLocaleDateString('id-ID', { weekday: 'short' }).slice(0, 3)}
              <i>{Number(d.slice(8))}</i>
            </button>
          );
        })}
      </div>

      <div className="home-grid">
        <Card className="hero-card">
          <div className="row-between">
            <span className="goalchip">{goalLabel} · target <Kcal v={plan.targetKcal} /> kkal{plan.custom ? ' (manual)' : ''}</span>
            <button className="icon-btn" onClick={() => setEditK(String(plan.targetKcal))} aria-label="Ubah target kalori">✏️</button>
          </div>
          {!isToday && <p className="muted tiny">Menampilkan {new Date(api.date + 'T00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short' })} · <button className="link tiny" onClick={() => api.setDate(today)}>kembali ke hari ini</button></p>}
          <div className="hero">
            <div className="nexus-reactor"><img className="nexus-reactor-art" src="/quantum/arc-housing.svg" alt=""/><MultiRing size={240} rings={[
              { value: total.kcal, max: plan.targetKcal, color: COLORS.kcal, width: 12 },
              { value: total.p, max: plan.proteinG, color: COLORS.p, width: 8 },
              { value: total.c, max: plan.carbG, color: COLORS.c, width: 7 },
              { value: total.f, max: plan.fatG, color: COLORS.f, width: 5 },
            ]}>
              <b className="ring-num"><Kcal v={Math.abs(remaining)} /></b>
              <span className="muted tiny ring-sub">{remaining >= 0 ? 'kkal sisa' : 'kkal lebih'}</span>
            </MultiRing></div>
            <div className="legend">
              <Legend tone="lime" color={COLORS.kcal} label="Kalori" v={total.kcal} max={plan.targetKcal} />
              <Legend tone="violet" color={COLORS.p} label="Protein" v={total.p} max={plan.proteinG} unit="g" />
              <Legend tone="cyan" color={COLORS.c} label="Karbo" v={total.c} max={plan.carbG} unit="g" />
              <Legend tone="amber" color={COLORS.f} label="Lemak" v={total.f} max={plan.fatG} unit="g" />
            </div>
          </div>
          <div className="eq">
            <div><b><Kcal v={plan.targetKcal} /></b>Target</div>
            <div><b>− <Kcal v={total.kcal} /></b>Makan</div>
            <div><b className={remaining >= 0 ? 'pos' : 'neg'}>= {remaining < 0 ? '−' : ''}<Kcal v={Math.abs(remaining)} /></b>{remaining >= 0 ? 'Sisa' : 'Lebih'}</div>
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

        <section className="card nexus-scan-card"><div><small className="nexus-overline">VISION LABORATORY</small><h2>Catat & scan makanan</h2><p className="muted small">Pencarian database, foto dan estimasi AI. Periksa porsi sebelum dicatat.</p><button className="btn primary" onClick={() => api.go('catat')}>Buka pencatatan</button></div><img src="/nexus/scanner.webp" alt="" /></section>
        <div className="duo">
          <section className="card mini">
            <button className="mini-head" onClick={() => api.go('air')} aria-label="Buka halaman hidrasi">
              <h3>💧 Air</h3><span className="muted tiny">Detail ›</span>
            </button>
            <HydrationChamber value={drank} max={plan.waterMl} />
            <div className="big">{fmt(drank / 1000, 2)} <small>/ {fmt(plan.waterMl / 1000, 1)} L</small></div>
            <EnergyCells value={drank} max={plan.waterMl} tone="cyan" />
            <div className="qbtn">
              {[250, 500].map((ml) => <button key={ml} onClick={() => api.addWater(ml)} aria-label={`Tambah ${ml} ml air`}>+{ml}</button>)}
            </div>
          </section>
          <FastingMini api={api} />
        </div>

        <section className="meals-sec">
          <div className="sec"><h2>Makanan {isToday ? 'hari ini' : 'tanggal ini'}</h2><button className="link" onClick={() => api.go('harian')}>Ledger ›</button></div>
          <Card>
            {MEAL_SLOTS.map((s) => {
              const items = logs.filter((l) => l.slot === s.id);
              const k = items.reduce((t, l) => t + l.kcal, 0);
              const lowConf = items.find((i) => i.conf === 'AI' || i.conf === 'E' || i.conf === 'C');
              return (
                <div key={s.id} className="meal">
                  <div className="ic" aria-hidden>{SLOT_ICON[s.id]}</div>
                  <div className="meal-main">
                    <b>{s.label}</b>
                    <small>
                      {items.length ? items.map((i) => i.name).join(', ') : `Saran: ±${budgets[s.id].budget.toLocaleString('id-ID')} kkal`}
                      {lowConf && <ConfBadge conf={lowConf.conf} />}
                    </small>
                  </div>
                  {items.length > 0 && <div className="k"><Kcal v={k} /><small>kkal</small></div>}
                  <button className={`add ${items.length ? 'filled' : ''}`} onClick={() => api.logFor(s.id)} aria-label={`Catat ${s.label.toLowerCase()}`}>+</button>
                </div>
              );
            })}
          </Card>
        </section>

        {next && (
          <section className="recs-sec">
            <div className="sec"><h2>Ide {next.label.toLowerCase()} · ±{next.budgetKcal} kkal</h2><button className="link" onClick={() => api.go('rekomendasi')}>Semua ›</button></div>
            <div className="sug-row">
              {next.suggestions.map((s) => <SuggestionCard key={s.key} s={s} slot={next.slot} api={api} />)}
            </div>
          </section>
        )}

        <WeightTrend api={api} />
        <Card title="Misi kebiasaan harian" className="nexus-missions">{([{label:'Catat sarapan',done: logs.some(l=>l.slot==='sarapan')},{label:'Catat makan siang',done: logs.some(l=>l.slot==='siang')},{label:'Catat makan malam',done: logs.some(l=>l.slot==='malam')},{label:'Catat hidrasi',done: drank>0}]).map(m=><div className="nexus-mission" key={m.label}><span className={m.done?'pos':'muted'}>{m.done?'✓':'○'}</span>{m.label}<span className="muted">{m.done?'Tercatat':'Belum'}</span></div>)}<p className="tiny muted">Misi menilai kebiasaan pencatatan, bukan jumlah kalori yang dibatasi.</p></Card>

        <div className="insight">💡 <span>{tip}</span></div>
      </div>
    </div>
  );
}

function Legend({ color, label, v, max, unit, tone }: { color: string; label: string; v: number; max: number; unit?: string; tone: 'lime' | 'violet' | 'cyan' | 'amber' }) {
  return (
    <div className="lg" style={{ ['--dot' as string]: color }}>
      <span>{label}</span>
      <b>{Math.round(v).toLocaleString('id-ID')}{unit ? ` ${unit}` : ''} <small>/ {Math.round(max).toLocaleString('id-ID')}</small></b>
      <EnergyCells value={v} max={max} tone={tone} />
    </div>
  );
}

/** Tren berat (dari arah C). Hanya tampil bila ada ≥ 2 catatan berat. */
function WeightTrend({ api }: { api: AppApi }) {
  const [range, setRange] = useState<7 | 30>(30);
  const from = addDays(todayStr(), -range);
  const pts = api.weights.filter((w) => w.date >= from);
  if (api.weights.length < 2) return null;
  const shown = pts.length >= 2 ? pts : api.weights.slice(-2);
  const first = shown[0]!;
  const last = shown[shown.length - 1]!;
  const delta = last.kg - first.kg;
  const good = api.profile.goal === 'diet' ? delta <= 0 : api.profile.goal === 'bulking' ? delta >= 0 : Math.abs(delta) < 1;
  return (
    <Card title="Tren berat" icon="⚖️" className="weight-card" action={
      <div className="seg small" role="group" aria-label="Rentang">
        {([7, 30] as const).map((r) => <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r} hari</button>)}
      </div>
    }>
      <div className="weight-head">
        <div className="big">{fmt(last.kg)} <small>kg</small></div>
        <span className={good ? 'pos' : 'warn'}>{delta > 0 ? '+' : ''}{fmt(delta)} kg</span>
        <span className="muted tiny">sejak {new Date(first.date + 'T00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
      </div>
      <Sparkline points={shown.map((w) => w.kg)} />
      <button className="link small" onClick={() => api.go('profil')}>Catat berat hari ini ›</button>
    </Card>
  );
}
