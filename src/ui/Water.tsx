import { useState } from 'react';
import { prettyDate } from '../lib/date';
import type { AppApi } from './App';
import { Card } from './components';

const QUICK = [
  { ml: 150, label: 'Cangkir', icon: '☕' },
  { ml: 250, label: 'Gelas', icon: '🥛' },
  { ml: 330, label: 'Botol kecil', icon: '🧴' },
  { ml: 600, label: 'Botol sedang', icon: '🍶' },
  { ml: 1500, label: 'Botol besar', icon: '🫙' },
];

export function Water({ api }: { api: AppApi }) {
  const { water, logs } = api;
  const [custom, setCustom] = useState('');
  const drank = water.reduce((s, w) => s + w.ml, 0);
  const drinks = logs.filter((l) => l.isDrink && l.basis === 'ml').reduce((s, l) => s + l.amount, 0);
  return (
    <div className="page">
      <header className="page-head">
        <h1>Hidrasi</h1>
        <p className="muted">{prettyDate(api.date)} · catat asupan air yang diminum tanpa target otomatis.</p>
      </header>
      <div className="grid-water">
        <Card className="water-card">
          <div className="big">{drank.toLocaleString('id-ID')} <small>ml air putih tercatat</small></div>
          {drinks > 0 && <p className="muted tiny center">Ditambah {drinks.toLocaleString('id-ID')} ml dari minuman lain di ledger (tidak dihitung sebagai air putih).</p>}
        </Card>
        <Card title="Tambah air putih" icon="💧">
          <div className="water-quick">
            {QUICK.map((q) => (
              <button key={q.ml} className="water-btn" disabled={api.waterWriteBlocked} onClick={() => api.addWater(q.ml)}>
                <span>{q.icon}</span><b>{q.ml} ml</b><small>{q.label}</small>
              </button>
            ))}
          </div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); const v = Number(custom); if (!api.waterWriteBlocked && Number.isSafeInteger(v) && v > 0 && v <= 3000) { void api.addWater(Math.round(v)); setCustom(''); } }}>
            <input type="number" inputMode="numeric" placeholder="Jumlah lain (ml)" value={custom} onChange={(e) => setCustom(e.target.value)} />
            <button className="btn primary" disabled={api.waterWriteBlocked}>Tambah</button>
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
