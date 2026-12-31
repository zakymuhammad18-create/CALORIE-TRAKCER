import { useEffect, useMemo, useState } from 'react';
import { LocalStore } from '../data/local-store';
import { type LogEntry, MEAL_SLOTS, type WaterEntry } from '../data/types';
import { addDays, prettyDate, todayStr, uid } from '../lib/date';
import { aggregateNutrition, buildIndex, type Food, fmt, formatKnown, loadFoods } from '../lib/foods';
import { ConfBadge, Toast } from './components';
import { LogFood, type LogApi } from './LogFood';
import './device-diary.css';

// Not an account or a migration source. Never register under takaran/local-id/.
const JOURNAL = 'device-journal-v1';
const PROBLEM = 'Penyimpanan perangkat bermasalah. Periksa izin dan ruang penyimpanan, lalu coba lagi.';
const ALL_DATES = ['0000-01-01', '9999-12-31'] as const;

// LocalStore falls back to [] on a read error. Check the underlying collections
// before each operation so that an unreadable journal cannot be overwritten.
function openJournal() {
  const storage = window.localStorage;
  for (const key of ['logs', 'water', 'custom-foods', 'favorites']) {
    const raw = storage.getItem(`takaran/${JOURNAL}/${key}`);
    if (raw === null) continue;
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data) || !data.every((row) => {
      if (key === 'favorites') return typeof row === 'string';
      if (!row || typeof row.id !== 'string') return false;
      if (key === 'custom-foods') return typeof row.n === 'string' && Array.isArray(row.a);
      if (typeof row.date !== 'string') return false;
      return key === 'water' ? Number.isFinite(row.ml) :
        typeof row.name === 'string' && Number.isFinite(row.kcal) && row.kcal >= 0 && [row.p,row.c,row.f].every(v => v === null || (Number.isFinite(v) && v >= 0));
    })) throw new Error(PROBLEM);
  }
  return new LocalStore(JOURNAL, storage);
}

async function readJournal() {
  const store = openJournal();
  const [logs, water, custom, favorites] = await Promise.all([
    store.listLogs(...ALL_DATES), store.listWater(...ALL_DATES),
    store.listCustomFoods(), store.listFavorites(),
  ]);
  return { logs, water, custom, favorites: new Set(favorites) };
}

type Journal = Awaited<ReturnType<typeof readJournal>>;
type Change = (store: LocalStore) => Promise<void>;

export function DeviceDiary({ onExit }: { onExit: () => void }) {
  const [journal, setJournal] = useState<Journal | null>(null);
  const [date, setDate] = useState(() => todayStr());
  const [adding, setAdding] = useState(false);
  const [volume, setVolume] = useState('250');
  const [catalog, setCatalog] = useState<Food[] | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

  useEffect(() => {
    let active = true;
    function refresh() {
      void readJournal().then((data) => {
        if (!active) return;
        setJournal(data);
        setError('');
      }).catch(() => { if (active) setError(PROBLEM); });
    }
    function sync(event: StorageEvent) {
      if (event.key === null || event.key.startsWith(`takaran/${JOURNAL}/`)) refresh();
    }
    refresh();
    window.addEventListener('storage', sync);
    return () => { active = false; window.removeEventListener('storage', sync); };
  }, []);

  // History and water remain usable even when the public catalog is unreachable.
  useEffect(() => {
    if (!adding || catalog) return;
    let active = true;
    void loadFoods().then((rows) => { if (active) setCatalog(rows); })
      .catch(() => { if (active) setCatalog([]); });
    return () => { active = false; };
  }, [adding, catalog]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 12000 : 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const custom = journal?.custom;
  const foods = useMemo(() => [...(custom ?? []), ...(catalog ?? [])], [custom, catalog]);
  const index = useMemo(() => buildIndex(foods), [foods]);
  const logs = journal?.logs.filter((l) => l.date === date) ?? [];
  const water = journal?.water.filter((w) => w.date === date) ?? [];
  const total = aggregateNutrition(logs);
  const ml = water.reduce((sum, w) => sum + w.ml, 0);
  const notify = (text: string, undo?: () => void) => setToast({ text, undo });
  const navigate = (toFood: boolean) => { setAdding(toFood); window.scrollTo({ top: 0 }); };

  async function persist(change: Change) {
    try {
      await change(openJournal());
    } catch {
      setError('Perubahan belum tersimpan. ' + PROBLEM);
      throw new Error(PROBLEM);
    }
    try {
      const next = await readJournal();
      setJournal((old) => old && JSON.stringify(old.custom) === JSON.stringify(next.custom)
        ? { ...next, custom: old.custom } : next);
      setError('');
    } catch {
      setError('Data tersimpan, tetapi tampilan belum diperbarui. Muat ulang sebelum mencoba lagi.');
    }
  }

  function edit(change: Change, message: string, restore?: Change) {
    void persist(change).then(() => {
      notify(message, restore ? () => {
        setToast(null);
        edit(restore, 'Catatan dikembalikan');
      } : undefined);
    }).catch(() => { /* persist displays the failure */ });
  }
  function remove(entry: LogEntry | WaterEntry) {
    if ('ml' in entry) {
      edit((s) => s.deleteWater(entry.id), 'Catatan air dihapus', async (s) => {
        if (!(await s.listWater(entry.date, entry.date)).some((w) => w.id === entry.id)) await s.addWater(entry);
      });
    } else {
      edit((s) => s.deleteLog(entry.id), 'Catatan makan dihapus', (s) => s.saveLog(entry));
    }
  }

  const api: LogApi | null = journal && {
    canShare: false, foods, index, date, logs, favorites: journal.favorites, slotHint: null,
    recentIds: [...new Set(journal.logs.slice().reverse().map((entry) => entry.foodId))].slice(0, 40),
    notify,
    saveLog: async (entry) => {
      if (!entry.date || entry.date > todayStr()) throw new Error('Periksa tanggal catatan.');
      await persist((s) => s.saveLog(entry));
      setDate(entry.date);
      navigate(false);
    },
    editLogMetadata: async (original, day, slot) => {
      if (!day || day > todayStr()) throw new Error('Periksa tanggal catatan.');
      await persist(s => s.editLogMetadata(original, day, slot));
      setDate(day);
      navigate(false);
    },
    saveCustomFood: (food) => persist((s) => s.saveCustomFood(food)),
    toggleFavorite: async (id) => {
      try { await persist((s) => s.setFavorite(id, !journal.favorites.has(id))); }
      catch { notify('Favorit belum tersimpan.'); }
    },
  };
  const size = Number(volume);
  const valid = Number.isSafeInteger(size) && size > 0 && size <= 3000;
  return (
    <main className="device-diary nexus-app">
      <header>
        <div className="row-between">
          <div className="brand">takaran<span>.</span></div>
          <button className="link" onClick={onExit}>Kembali ke akun</button>
        </div>
        <p className="small muted">Jurnal pribadi di browser ini, tanpa sinkronisasi. Siapa pun yang memakai browser ini bisa membukanya. Menghapus data situs akan menghapus jurnal.</p>
      </header>
      {error && <div role="alert" className="warn">{error} <button className="link" onClick={() => window.location.reload()}>Muat ulang</button></div>}
      {!journal && !error && <p role="status">Membuka jurnal…</p>}
      {api && (
        <div key={adding ? 'add' : 'day'} className="device-panel">
          {adding ? <>
            <button className="link" onClick={() => navigate(false)}>‹ Kembali ke jurnal</button>
            {!catalog && <p role="status">Memuat katalog…</p>}
            {catalog?.length === 0 && <p className="warn small">Katalog belum tersedia. Pilih Buat sendiri atau muat ulang saat tersambung.</p>}
            <LogFood api={api} />
          </> : <>
            <div className="row-between">
              <h1>{prettyDate(date)}</h1>
              <div className="device-dates">
                <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Hari sebelumnya">‹</button>
                <input aria-label="Tanggal jurnal" type="date" min="1900-01-01" max={todayStr()} value={date}
                  onChange={(e) => { if (e.target.value && e.target.validity.valid) setDate(e.target.value); }} />
                <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} disabled={date >= todayStr()} aria-label="Hari berikutnya">›</button>
              </div>
            </div>
            <section className="card device-totals" aria-label="Total harian">
              <div><small>Energi</small><strong>{fmt(total.kcal)} kkal</strong></div>
              <div><small>Protein</small><strong>{formatKnown(total.p,total.missing.p)} g</strong></div>
              <div><small>Karbohidrat</small><strong>{formatKnown(total.c,total.missing.c)} g</strong></div>
              <div><small>Lemak</small><strong>{formatKnown(total.f,total.missing.f)} g</strong></div>
            </section>
            <section className="card">
              <div className="row-between">
                <h2>Makanan & minuman</h2>
                <button className="btn primary" onClick={() => navigate(true)}>+ Catat makanan</button>
              </div>
              {!logs.length && <p className="muted small">Belum ada makanan atau minuman yang dicatat.</p>}
              <ul className="device-list">
                {logs.map((l) => <li key={l.id}>
                  <div><b>{l.name}</b> <ConfBadge conf={l.conf} />
                    <small>{MEAL_SLOTS.find((m) => m.id === l.slot)?.label} · {l.portionLabel}</small>
                  </div>
                  <b>{fmt(l.kcal)} kkal</b>
                  <button className="link" aria-label={`Hapus ${l.name}`} onClick={() => remove(l)}>Hapus</button>
                </li>)}
              </ul>
            </section>
            <section className="card">
              <div className="row-between"><h2>Air putih</h2><b>{fmt(ml)} ml</b></div>
              <form className="device-water" onSubmit={(e) => {
                e.preventDefault();
                if (!valid) return;
                const row = { id: uid(), date, ml: size, at: new Date().toISOString() };
                edit((s) => s.addWater(row), `${fmt(size)} ml air dicatat`, (s) => s.deleteWater(row.id));
              }}>
                <label>Volume (ml)<input type="number" required min={1} max={3000} step={1} inputMode="numeric"
                  value={volume} onChange={(e) => setVolume(e.target.value)} /></label>
                <button className="btn soft" disabled={!valid}>+ Catat air</button>
              </form>
              {water.length > 0 && <details>
                <summary>{water.length} catatan air putih</summary>
                <ul className="device-list">{water.map((w) => <li key={w.id}>
                  <div>{fmt(w.ml)} ml</div>
                  <button className="link" aria-label={`Hapus air ${fmt(w.ml)} ml`} onClick={() => remove(w)}>Hapus</button>
                </li>)}</ul>
              </details>}
            </section>
          </>}
        </div>
      )}
      <Toast text={toast?.text ?? null} onUndo={toast?.undo} />
    </main>
  );
}
