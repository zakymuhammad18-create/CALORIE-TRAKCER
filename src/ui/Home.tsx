import { useEffect, useMemo, useState } from 'react';
import { type LogEntry, MEAL_SLOTS, type MealSlot } from '../data/types';
import { addDays, todayStr } from '../lib/date';
import { aggregateNutrition, fmt, formatKnown } from '../lib/foods';
import type { AppApi } from './App';
import { Card, ConfBadge, Kcal, Sparkline } from './components';
import { FastingMini } from './Fasting';

const SLOT_ICON: Record<MealSlot, string> = { sarapan: '🌅', snack_pagi: '🍌', siang: '☀️', snack_sore: '🍵', malam: '🌙' };

export function Home({ api }: { api: AppApi }) {
  const [week, setWeek] = useState<LogEntry[]>([]);
  const { logs, water, profile } = api;
  const total = useMemo(() => aggregateNutrition(logs), [logs]);
  const drank = water.reduce((s, w) => s + w.ml, 0);
  const now = new Date();
  const hour = now.getHours();
  const today = todayStr();
  const isToday = api.date === today;

  useEffect(() => {
    api.store.listLogs(addDays(today, -6), today).then(setWeek).catch(() => setWeek([]));
  }, [api.store, today, logs]);

  const greet = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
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
          const hasLog = week.some(l => l.date === d);
          const cls = d === api.date ? 'today' : hasLog ? 'done' : '';
          return (
            <button key={d} className={`day ${cls}`} onClick={() => api.setDate(d)} aria-label={hasLog ? `${d}: ${Math.round(k)} kkal tercatat` : `${d}: belum tercatat`}>
              {new Date(d + 'T00:00').toLocaleDateString('id-ID', { weekday: 'short' }).slice(0, 3)}
              <i>{Number(d.slice(8))}</i>
            </button>
          );
        })}
      </div>

      <div className="home-grid">
        <Card className="hero-card" title="Ringkasan catatan">
          <p className="muted small">Mode pencatatan netral · target otomatis dinonaktifkan.</p>
          {!isToday && <p className="muted tiny">Menampilkan {api.date} · <button className="link tiny" onClick={() => api.setDate(today)}>kembali ke hari ini</button></p>}
          {!logs.length ? <p className="muted">Belum ada catatan makanan.</p> : <>
            <div className="big"><Kcal v={total.kcal} /> <small>kkal tercatat</small></div>
            <div className="legend">
              <div className="lg"><span>Protein</span><b>{formatKnown(total.p, total.missing.p)} g</b></div>
              <div className="lg"><span>Karbo</span><b>{formatKnown(total.c, total.missing.c)} g</b></div>
              <div className="lg"><span>Lemak</span><b>{formatKnown(total.f, total.missing.f)} g</b></div>
            </div>
            {Object.values(total.missing).some(n => n > 0) && <p className="muted tiny">Sebagian nilai belum tersedia; jumlah di atas hanya yang diketahui.</p>}
          </>}
        </Card>

        <section className="card nexus-scan-card"><div><small className="nexus-overline">VISION LABORATORY</small><h2>Catat & scan makanan</h2><p className="muted small">Cari katalog atau masukkan label secara manual. Analisis AI sementara dinonaktifkan.</p><button className="btn primary" onClick={() => api.go('catat')}>Buka pencatatan</button></div><img src="/nexus/scanner.webp" alt="" /></section>
        <div className="duo">
          <section className="card mini">
            <button className="mini-head" onClick={() => api.go('air')} aria-label="Buka halaman hidrasi">
              <h3>💧 Air</h3><span className="muted tiny">Detail ›</span>
            </button>
            <div className="big">{fmt(drank / 1000, 2)} <small>L tercatat</small></div>
            <div className="qbtn">
              {[250, 500].map((ml) => <button key={ml} disabled={api.waterWriteBlocked} onClick={() => api.addWater(ml)} aria-label={`Tambah ${ml} ml air`}>+{ml}</button>)}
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
                      {items.length ? items.map((i) => i.name).join(', ') : 'Belum tercatat'}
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

        <WeightTrend api={api} />
        <Card title="Misi kebiasaan harian" className="nexus-missions">{([{label:'Catat sarapan',done: logs.some(l=>l.slot==='sarapan')},{label:'Catat makan siang',done: logs.some(l=>l.slot==='siang')},{label:'Catat makan malam',done: logs.some(l=>l.slot==='malam')},{label:'Catat hidrasi',done: drank>0}]).map(m=><div className="nexus-mission" key={m.label}><span className={m.done?'pos':'muted'}>{m.done?'✓':'○'}</span>{m.label}<span className="muted">{m.done?'Tercatat':'Belum'}</span></div>)}<p className="tiny muted">Misi menilai kebiasaan pencatatan, bukan jumlah kalori yang dibatasi.</p></Card>

      </div>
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
  return (
    <Card title="Tren berat" icon="⚖️" className="weight-card" action={
      <div className="seg small" role="group" aria-label="Rentang">
        {([7, 30] as const).map((r) => <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r} hari</button>)}
      </div>
    }>
      <div className="weight-head">
        <div className="big">{fmt(last.kg)} <small>kg</small></div>
        <span className="muted">{delta > 0 ? '+' : ''}{fmt(delta)} kg</span>
        <span className="muted tiny">sejak {new Date(first.date + 'T00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
      </div>
      <Sparkline points={shown.map((w) => w.kg)} />
      <button className="link small" onClick={() => api.go('profil')}>Catat berat hari ini ›</button>
    </Card>
  );
}
