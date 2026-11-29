import { useState } from 'react';
import { prettyDate } from '../lib/date';
import type { AppApi } from './App';
import { Card, Ring } from './components';

const QUICK = [
  { ml: 150, label: 'Cangkir', icon: '☕' },
  { ml: 250, label: 'Gelas', icon: '🥛' },
  { ml: 330, label: 'Botol kecil', icon: '🧴' },
  { ml: 600, label: 'Botol sedang', icon: '🍶' },
  { ml: 1500, label: 'Botol besar', icon: '🫙' },
];

export function Water({ api }: { api: AppApi }) {
  const { water, plan, logs } = api;
  const [custom, setCustom] = useState('');
  const [editT, setEditT] = useState<string | null>(null);
  const drank = water.reduce((s, w) => s + w.ml, 0);
  const drinks = logs.filter((l) => l.isDrink && l.basis === 'ml').reduce((s, l) => s + l.amount, 0);
  const pct = plan.waterMl ? Math.round((drank / plan.waterMl) * 100) : 0;
  return (
    <div className="page">
      <header className="page-head">
        <h1>Hidrasi</h1>
        <p className="muted">{prettyDate(api.date)} · target {plan.waterMl.toLocaleString('id-ID')} ml air putih{api.profile.waterTargetMl ? ' (diatur manual)' : ' (otomatis: ±30 ml/kg + aktivitas)'} · <button className="link" onClick={() => setEditT(String(plan.waterMl))}>✏️ Ubah target</button></p>
        {editT !== null && (
          <form className="row" onSubmit={async (e) => { e.preventDefault(); const v = Math.round(Number(editT)); if (v >= 500 && v <= 8000) { await api.saveProfile({ ...api.profile, waterTargetMl: v }); setEditT(null); } }}>
            <input type="number" inputMode="numeric" min={500} max={8000} step={50} value={editT} onChange={(e) => setEditT(e.target.value)} aria-label="Target air (ml)" />
            <button className="btn primary">Simpan</button>
            <button type="button" className="btn ghost" onClick={async () => { await api.saveProfile({ ...api.profile, waterTargetMl: null }); setEditT(null); }}>Otomatis</button>
          </form>
        )}
      </header>
      <div className="grid-water">
        <Card className="water-card">
          <Ring value={drank} max={plan.waterMl} size={220} stroke={16} color="#38bdf8">
            <b className="ring-num">{drank.toLocaleString('id-ID')}</b>
            <span className="muted small">ml · {pct}%</span>
          </Ring>
          <p className="muted small center">{drank >= plan.waterMl ? 'Target air tercapai 🎉' : `Kurang ${(plan.waterMl - drank).toLocaleString('id-ID')} ml lagi`}</p>
          {drinks > 0 && <p className="muted tiny center">Ditambah {drinks.toLocaleString('id-ID')} ml dari minuman lain di ledger (tidak dihitung sebagai air putih).</p>}
        </Card>
        <Card title="Tambah air putih" icon="💧">
          <div className="water-quick">
            {QUICK.map((q) => (
              <button key={q.ml} className="water-btn" onClick={() => api.addWater(q.ml)}>
                <span>{q.icon}</span><b>{q.ml} ml</b><small>{q.label}</small>
              </button>
            ))}
          </div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); const v = Number(custom); if (v > 0 && v <= 3000) { void api.addWater(Math.round(v)); setCustom(''); } }}>
            <input type="number" inputMode="numeric" placeholder="Jumlah lain (ml)" value={custom} onChange={(e) => setCustom(e.target.value)} />
            <button className="btn primary">Tambah</button>
          </form>
        </Card>
      </div>
      <Card title="Riwayat hari ini">
        {water.length === 0 ? <p className="muted">Belum ada catatan air.</p> : (
          <ul className="ledger-list">
            {[...water].reverse().map((w) => (
              <li key={w.id}>
                <div className="food-main"><b>{w.ml} ml</b><small className="muted">{new Date(w.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small></div>
                <button className="icon-btn" onClick={() => api.deleteWater(w.id)} aria-label="Hapus">🗑</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
