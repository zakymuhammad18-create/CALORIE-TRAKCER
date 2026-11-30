import { useEffect, useMemo, useRef, useState } from 'react';
import { type LogEntry, MEAL_SLOTS, type MealSlot, slotForHour } from '../data/types';
import { todayStr, uid } from '../lib/date';
import {
  addN, type Basis, EXTRAS, extraNutrients, type Food, fmt, nutrientsFor, portionOptions, search, VENUE_LABEL, ZERO,
} from '../lib/foods';
import { lookupBarcode, searchOff } from '../lib/off';
import {
  componentNutrients, defaultGrams, gramsFromExtras, gramsToExtras, matchPlate, plateAutoOn, PLATE_ADDONS, PLATE_KEY,
  type PlateComponent, type PlateTemplate, plateLabel, plateTotal,
} from '../lib/plates';
import { AiPanel } from './AiLog';
import type { AppApi } from './App';
import { ConfBadge, Sheet } from './components';

type View = 'cari' | 'ai' | 'terakhir' | 'favorit' | 'buat';

export function LogFood({ api }: { api: AppApi }) {
  const [q, setQ] = useState('');
  const [view, setView] = useState<View>('cari');
  const [picked, setPicked] = useState<Food | null>(null);
  const [online, setOnline] = useState<{ state: 'idle' | 'loading' | 'done' | 'error'; items: Food[]; msg?: string }>({ state: 'idle', items: [] });
  const [scan, setScan] = useState(false);
  const [aiSeed, setAiSeed] = useState({ n: 0, text: '', auto: false });
  const askAi = (text: string) => { setAiSeed((x) => ({ n: x.n + 1, text, auto: true })); setView('ai'); };
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => { setOnline({ state: 'idle', items: [] }); }, [q]);

  const results = useMemo(() => (q.trim().length >= 2 ? search(api.index, q, 60, api.recentIds) : []), [api.index, q, api.recentIds]);
  const byId = useMemo(() => new Map(api.foods.map((f) => [f.id, f])), [api.foods]);
  const recent = api.recentIds.map((id) => byId.get(id)).filter((f): f is Food => !!f);
  const favs = [...api.favorites].map((id) => byId.get(id)).filter((f): f is Food => !!f);

  // Cari otomatis di Open Food Facts bila hasil lokal sedikit (produk kemasan dari seluruh dunia).
  useEffect(() => {
    if (view !== 'cari' || q.trim().length < 3 || results.length >= 8) return;
    const t = window.setTimeout(() => { void goOnline(); }, 900);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, view, results.length]);

  async function goOnline() {
    setOnline({ state: 'loading', items: [] });
    try {
      const items = await searchOff(q);
      setOnline({ state: 'done', items, msg: items.length ? undefined : 'Tidak ada produk dengan data gizi lengkap.' });
    } catch (e) {
      setOnline({ state: 'error', items: [], msg: (e as Error).message });
    }
  }

  const list = view === 'cari' ? results : view === 'terakhir' ? recent : view === 'favorit' ? favs : [];

  return (
    <div className="page">
      <header className="page-head">
        <h1>Catat makanan & minuman</h1>
        {api.slotHint && <p className="goalchip">Untuk {MEAL_SLOTS.find((s) => s.id === api.slotHint)?.label.toLowerCase()}</p>}
        <p className="muted">Cari dari 46.000+ makanan kaki lima, warteg, restoran, merchant mall, dan produk kemasan.</p>
      </header>

      <div className="search-bar">
        <span>🔍</span>
        <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setView('cari'); }} placeholder="mis. nasi goreng, ayam geprek, kopi susu gula aren, mekdi…" />
        {q && <button className="icon-btn" onClick={() => setQ('')} aria-label="Hapus">✕</button>}
        <button className="icon-btn" onClick={() => setView('ai')} title="Foto / teks AI" aria-label="Foto atau teks AI">📷</button>
        <button className="icon-btn" onClick={() => setScan(true)} title="Scan barcode" aria-label="Scan barcode">▥</button>
      </div>

      <div className="tabs">
        {([['cari', 'Hasil cari'], ['ai', '✨ Foto / teks AI'], ['terakhir', 'Terakhir'], ['favorit', 'Favorit'], ['buat', '+ Buat sendiri']] as [View, string][]).map(([k, l]) => (
          <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>
        ))}
      </div>

      {view === 'ai' ? (
        <AiPanel key={aiSeed.n} api={api} onPick={setPicked} initialText={aiSeed.text} autoRun={aiSeed.auto} />
      ) : view === 'buat' ? (
        <CustomFoodForm initialName={q} canShare={api.canShare} onSave={async (f, share) => { await api.saveCustomFood(f); if (share) api.shareFood(f, 'user'); setPicked(f); setView('cari'); }} />
      ) : (
        <>
          {view === 'cari' && q.trim().length < 2 && <p className="muted">Ketik minimal 2 huruf. Bisa pakai sebutan sehari-hari seperti “mekdi”, “nasgor”, “es teh”.</p>}
          <ul className="food-list">
            {list.map((f) => <FoodRow key={f.id} f={f} fav={api.favorites.has(f.id)} onPick={() => setPicked(f)} />)}
          </ul>
          {view === 'cari' && q.trim().length >= 2 && (
            <div className="online-box">
              {online.state === 'idle' && (
                <button className="btn soft" onClick={goOnline}>🌐 Cari “{q}” di Open Food Facts (produk kemasan)</button>
              )}
              {online.state === 'loading' && <p className="muted">Mencari online…</p>}
              {online.msg && <p className="muted">{online.msg}</p>}
              {online.items.length > 0 && (
                <>
                  <h3>Hasil online</h3>
                  <ul className="food-list">
                    {online.items.map((f) => <FoodRow key={f.id} f={f} fav={false} onPick={() => setPicked(f)} />)}
                  </ul>
                </>
              )}
              <button className="btn soft ai-ask" onClick={() => askAi(q)}>✨ Tidak ada yang pas? Hitung “{q}” dengan AI</button>
              <p className="muted small">Atau <button className="link" onClick={() => setView('buat')}>buat makanan sendiri</button> dari label kemasan atau info gerai.</p>
            </div>
          )}
          {view === 'terakhir' && recent.length === 0 && <p className="muted">Belum ada riwayat.</p>}
          {view === 'favorit' && favs.length === 0 && <p className="muted">Belum ada favorit. Tekan ☆ di detail makanan.</p>}
        </>
      )}

      <FoodSheet api={api} food={picked} onClose={() => setPicked(null)} />
      <BarcodeSheet open={scan} onClose={() => setScan(false)} onFound={(f) => { setScan(false); setPicked(f); }} />
    </div>
  );
}

function FoodRow({ f, fav, onPick }: { f: Food; fav: boolean; onPick: () => void }) {
  const base = f.b === 'porsi' ? 1 : (f.u?.[0]?.g ?? f.sg ?? 100);
  const nn = nutrientsFor(f, base);
  return (
    <li>
      <button className="food-row" onClick={onPick}>
        <div className="food-main">
          <b>{fav && '★ '}{f.n}</b>
          <small className="muted">{[f.m, VENUE_LABEL[f.v], f.b === 'porsi' ? f.sl : (f.u?.[0]?.l ?? f.sl)].filter(Boolean).join(' · ')}</small>
        </div>
        <div className="food-kcal">
          {nn ? <><b>{Math.round(nn.kcal)}</b><small>kkal</small></> : <small className="muted">isi manual</small>}
          <ConfBadge conf={f.conf} />
        </div>
      </button>
    </li>
  );
}

/** Detail + form jumlah. Dipakai juga untuk menyunting catatan (entry). */
export function FoodSheet({ api, food, entry, onClose }: { api: AppApi; food: Food | null; entry?: LogEntry; onClose: () => void }) {
  const open = food !== null;
  return (
    <Sheet open={open} onClose={onClose} title={entry ? 'Ubah catatan' : 'Tambah ke catatan'}>
      {food && <FoodForm key={food.id + (entry?.id ?? '')} api={api} food={food} entry={entry} onDone={onClose} />}
    </Sheet>
  );
}

function FoodForm({ api, food, entry, onDone }: { api: AppApi; food: Food; entry?: LogEntry; onDone: () => void }) {
  const opts = portionOptions(food);
  const [optId, setOptId] = useState<string>(entry ? 'custom' : opts[0]!.id);
  const [count, setCount] = useState(entry ? 1 : 1);
  const [custom, setCustom] = useState<string>(entry ? String(entry.amount) : String(opts[0]!.amount));
  const [extras, setExtras] = useState<Record<string, number>>(
    Object.fromEntries(Object.entries(entry?.extras ?? {}).filter(([k]) => !k.startsWith(PLATE_KEY))),
  );
  const [slot, setSlot] = useState<MealSlot>(entry?.slot ?? api.slotHint ?? slotForHour(new Date().getHours()));
  // "Isi piringmu": menu campur diurai per komponen. Catatan lama tanpa isi piring tetap memakai angka database.
  const tpl = useMemo(() => matchPlate(food), [food]);
  const savedGrams = entry ? gramsFromExtras(entry.extras) : null;
  const [plateOn, setPlateOn] = useState<boolean>(!!tpl && (entry ? !!savedGrams : plateAutoOn(food)));
  const [grams, setGrams] = useState<Record<string, number>>(() => savedGrams ?? (tpl ? defaultGrams(tpl) : {}));
  const [date, setDate] = useState(entry?.date ?? api.date);
  const [manual, setManual] = useState({ kcal: '', p: '', c: '', f: '' });
  const [showExtras, setShowExtras] = useState(Object.keys(entry?.extras ?? {}).length > 0);
  const [busy, setBusy] = useState(false);

  const usePlate = !!tpl && plateOn;
  const needsManual = food.kcal === null && !usePlate;
  const opt = opts.find((o) => o.id === optId);
  const amount = optId === 'custom' ? Number(custom.replace(',', '.')) : (opt?.amount ?? 0) * count;
  const effFood: Food = needsManual
    ? { ...food, b: 'porsi', kcal: Number(manual.kcal) || null, p: Number(manual.p) || 0, c: Number(manual.c) || 0, f: Number(manual.f) || 0 }
    : food;
  const effAmount = needsManual ? count : amount;
  const main = usePlate ? plateTotal(tpl!, grams) : nutrientsFor(effFood, effAmount);
  const extraTotal = Object.entries(extras).reduce((t, [id, qty]) => addN(t, extraNutrients(id, qty)), ZERO);
  const total = main ? addN(main, extraTotal) : null;
  const portionLabel = usePlate ? plateLabel(tpl!, grams) : needsManual
    ? `${count} porsi (diisi manual)`
    : optId === 'custom' ? `${fmt(amount)} ${food.b === 'porsi' ? 'porsi' : food.b}` : `${count > 1 ? `${count} × ` : ''}${opt?.label ?? ''}`;

  async function save() {
    if (!total) return;
    setBusy(true);
    try {
      if (food.id.startsWith('off-') && !api.foods.some((f) => f.id === food.id)) {
        await api.saveCustomFood({ ...food, custom: 1 });
        api.shareFood(food, 'off');
      }
      const e: LogEntry = {
        id: entry?.id ?? uid(),
        date,
        slot,
        foodId: food.id,
        name: food.n,
        merchant: food.m,
        amount: usePlate ? 1 : effAmount,
        basis: usePlate ? 'porsi' : effFood.b,
        portionLabel,
        extras: { ...Object.fromEntries(Object.entries(extras).filter(([, v]) => v > 0)), ...(usePlate ? gramsToExtras(grams) : {}) },
        kcal: Math.round(total.kcal * 10) / 10,
        p: Math.round(total.p * 10) / 10,
        c: Math.round(total.c * 10) / 10,
        f: Math.round(total.f * 10) / 10,
        conf: usePlate ? 'B' : needsManual ? 'U' : food.conf,
        isDrink: food.d === 1,
        createdAt: entry?.createdAt ?? new Date().toISOString(),
      };
      await api.saveLog(e);
      api.notify(`${food.n} · ${Math.round(e.kcal)} kkal tercatat di ${MEAL_SLOTS.find((s) => s.id === slot)?.label}`);
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="food-form">
      <div className="ff-head">
        <div>
          <h4>{food.n}</h4>
          <p className="muted small">{[food.m, food.cat].filter((x, i, a) => x && !(i === 1 && a[0] && x.includes(a[0]))).join(' · ')}</p>
          <ConfBadge conf={food.conf} />
          {food.ref && <p className="muted tiny">Dasar: {food.ref}</p>}
          {food.se && food.b !== 'porsi' && <p className="muted tiny">Porsi acuan adalah perkiraan umum. Ganti gram bila porsimu berbeda.</p>}
        </div>
        <button className="icon-btn star" onClick={() => api.toggleFavorite(food.id)} aria-label="Favorit">{api.favorites.has(food.id) ? '★' : '☆'}</button>
      </div>

      {tpl && !plateOn && (
        <button className="btn soft block" onClick={() => setPlateOn(true)}>🍽️ Urai isi piring ({tpl.name.toLowerCase()})</button>
      )}

      {usePlate ? (
        <PlateCard tpl={tpl!} grams={grams} setGrams={setGrams} dbKcal={food.kcal !== null ? nutrientsFor(food, food.b === 'porsi' ? 1 : (food.sg ?? 100))?.kcal ?? null : null}
          onOff={() => setPlateOn(false)} />
      ) : needsManual ? (
        <div className="manual">
          <p className="warn small">Gizi makanan ini belum tersedia. Isi dari label kemasan atau info gerai (per 1 porsi):</p>
          <div className="grid4">
            {(['kcal', 'p', 'c', 'f'] as const).map((k) => (
              <label key={k}>{k === 'kcal' ? 'Kalori' : k === 'p' ? 'Protein g' : k === 'c' ? 'Karbo g' : 'Lemak g'}
                <input type="number" inputMode="decimal" value={manual[k]} onChange={(e) => setManual({ ...manual, [k]: e.target.value })} />
              </label>
            ))}
          </div>
          <Stepper label="Jumlah porsi" value={count} step={0.5} min={0.5} onChange={setCount} />
        </div>
      ) : (
        <>
          <div className="field-label">Porsi</div>
          <div className="chips">
            {opts.map((o) => <button key={o.id} className={optId === o.id ? 'on' : ''} onClick={() => setOptId(o.id)}>{o.label}</button>)}
            <button className={optId === 'custom' ? 'on' : ''} onClick={() => setOptId('custom')}>Isi sendiri ({food.b === 'porsi' ? 'porsi' : food.b})</button>
          </div>
          {optId === 'custom' ? (
            <label>Jumlah ({food.b === 'porsi' ? 'porsi' : food.b === 'ml' ? 'ml' : 'gram'})
              <input type="number" inputMode="decimal" value={custom} onChange={(e) => setCustom(e.target.value)} />
            </label>
          ) : food.b !== 'porsi' && <Stepper label="Berapa kali" value={count} step={0.5} min={0.5} onChange={setCount} />}
        </>
      )}

      <button className="link" onClick={() => setShowExtras(!showExtras)}>{showExtras ? '− Sembunyikan tambahan' : '+ Tambahan (minyak, gula, kecap, nasi…)'}</button>
      {showExtras && (
        <div className="extras">
          {EXTRAS.map((x) => (
            <Stepper key={x.id} label={`${x.label} (${x.unit})`} value={extras[x.id] ?? 0} step={x.unit === 'sdt' ? 1 : 0.5} min={0}
              onChange={(v) => setExtras({ ...extras, [x.id]: v })}
              hint={extras[x.id] ? `+${Math.round(extraNutrients(x.id, extras[x.id]!).kcal)} kkal` : undefined} />
          ))}
        </div>
      )}

      <div className="grid2">
        <label>Waktu makan
          <select value={slot} onChange={(e) => setSlot(e.target.value as MealSlot)}>
            {MEAL_SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label>Tanggal<input type="date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value)} /></label>
      </div>

      <div className="nutri-total">
        {total ? (
          <>
            <div><b>{Math.round(total.kcal)}</b><small>kkal</small></div>
            <div><b>{fmt(total.p)}</b><small>protein g</small></div>
            <div><b>{fmt(total.c)}</b><small>karbo g</small></div>
            <div><b>{fmt(total.f)}</b><small>lemak g</small></div>
          </>
        ) : <p className="muted">Isi jumlah yang valid.</p>}
      </div>
      {total && <p className="muted tiny">Sisa setelah ini: {Math.round(api.plan.targetKcal - api.logs.filter((l) => l.id !== entry?.id).reduce((s, l) => s + l.kcal, 0) - total.kcal).toLocaleString('id-ID')} kkal (hari ini)</p>}

      <button className="btn primary block" disabled={!total || busy} onClick={save}>{busy ? 'Menyimpan…' : entry ? 'Simpan perubahan' : 'Tambah ke catatan'}</button>
    </div>
  );
}

export function Stepper({ label, value, step, min, onChange, hint }: { label: string; value: number; step: number; min: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <div className="stepper">
      <span>{label}{hint && <small className="muted"> {hint}</small>}</span>
      <div>
        <button onClick={() => onChange(Math.max(min, Math.round((value - step) * 100) / 100))} aria-label="Kurangi">−</button>
        <b>{fmt(value, 2)}</b>
        <button onClick={() => onChange(Math.round((value + step) * 100) / 100)} aria-label="Tambah">+</button>
      </div>
    </div>
  );
}

function CustomFoodForm({ initialName, canShare, onSave }: { initialName: string; canShare: boolean; onSave: (f: Food, share: boolean) => Promise<void> }) {
  const [v, setV] = useState({ n: initialName, m: '', b: 'porsi' as Basis, sg: '', kcal: '', p: '', c: '', f: '' });
  const [share, setShare] = useState(true);
  const ok = v.n.trim() && Number(v.kcal) > 0 && (v.b === 'porsi' || Number(v.sg) > 0);
  return (
    <form className="card" onSubmit={async (e) => {
      e.preventDefault();
      if (!ok) return;
      const per = v.b === 'porsi' ? 1 : 100 / Number(v.sg);
      await onSave({
        id: `u-${uid()}`, n: v.n.trim(), m: v.m.trim() || null, cat: 'Buatan sendiri', b: v.b,
        kcal: Number(v.kcal) * per, p: (Number(v.p) || 0) * per, c: (Number(v.c) || 0) * per, f: (Number(v.f) || 0) * per,
        conf: 'U', v: 'umum', s: ['utama', 'snack'], d: v.b === 'ml' ? 1 : 0, a: [], rec: 0,
        sg: v.b === 'porsi' ? undefined : Number(v.sg), sl: v.b === 'porsi' ? '1 porsi' : `1 sajian (${v.sg} ${v.b})`, custom: 1,
      }, canShare && share);
    }}>
      <h3>Buat makanan sendiri</h3>
      <p className="muted small">Isi dari label kemasan atau info gizi gerai. Tersimpan di akunmu dan muncul di pencarian.</p>
      <div className="grid2">
        <label className="span2">Nama<input required value={v.n} onChange={(e) => setV({ ...v, n: e.target.value })} /></label>
        <label className="span2">Merek / gerai (opsional)<input value={v.m} onChange={(e) => setV({ ...v, m: e.target.value })} /></label>
        <label>Takaran
          <select value={v.b} onChange={(e) => setV({ ...v, b: e.target.value as Basis })}>
            <option value="porsi">Per porsi</option><option value="g">Per sajian (gram)</option><option value="ml">Per sajian (ml)</option>
          </select>
        </label>
        {v.b !== 'porsi' && <label>Berat sajian ({v.b})<input type="number" inputMode="decimal" value={v.sg} onChange={(e) => setV({ ...v, sg: e.target.value })} /></label>}
      </div>
      <div className="grid4">
        <label>Kalori<input type="number" inputMode="decimal" required value={v.kcal} onChange={(e) => setV({ ...v, kcal: e.target.value })} /></label>
        <label>Protein g<input type="number" inputMode="decimal" value={v.p} onChange={(e) => setV({ ...v, p: e.target.value })} /></label>
        <label>Karbo g<input type="number" inputMode="decimal" value={v.c} onChange={(e) => setV({ ...v, c: e.target.value })} /></label>
        <label>Lemak g<input type="number" inputMode="decimal" value={v.f} onChange={(e) => setV({ ...v, f: e.target.value })} /></label>
      </div>
      {canShare && (
        <label className="check small"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /> Bagikan ke database bersama agar pengguna lain bisa menemukannya</label>
      )}
      <button className="btn primary" disabled={!ok}>Simpan & catat</button>
    </form>
  );
}

function BarcodeSheet({ open, onClose, onFound }: { open: boolean; onClose: () => void; onFound: (f: Food) => void }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window;

  async function find(c: string) {
    setMsg('Mencari…');
    const f = await lookupBarcode(c).catch(() => null);
    if (f) onFound(f);
    else setMsg('Produk tidak ditemukan atau data gizinya belum lengkap. Coba “Buat sendiri”.');
  }

  useEffect(() => {
    if (!open || !supported) return;
    let stream: MediaStream | null = null;
    let stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const det = new (window as any).BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        while (!stop && videoRef.current) {
          const codes = await det.detect(videoRef.current).catch(() => []);
          if (codes[0]?.rawValue) { stop = true; setCode(codes[0].rawValue); await find(codes[0].rawValue); break; }
          await new Promise((r) => setTimeout(r, 300));
        }
      } catch {
        setMsg('Kamera tidak bisa dibuka. Ketik nomor barcode di bawah.');
      }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title="Scan barcode">
      {supported ? <video ref={videoRef} className="scanner" muted playsInline /> : <p className="muted small">Peramban ini belum mendukung scan kamera. Ketik nomor barcode (angka di bawah garis).</p>}
      <form className="row" onSubmit={(e) => { e.preventDefault(); void find(code); }}>
        <input inputMode="numeric" placeholder="mis. 8992388101010" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn primary">Cari</button>
      </form>
      {msg && <p className="muted small">{msg}</p>}
    </Sheet>
  );
}

const PLATE_COLORS = ['#ff6fa8', '#c084fc', '#fbbf24', '#5eead4', '#86efac', '#38bdf8', '#fb923c', '#f472b6', '#a3e635', '#93c5fd'];

/** Kartu "Isi piringmu": komponen per gram, toggle komponen opsional, add-on universal. */
function PlateCard({ tpl, grams, setGrams, dbKcal, onOff }: {
  tpl: PlateTemplate; grams: Record<string, number>; setGrams: (g: Record<string, number>) => void; dbKcal: number | null; onOff: () => void;
}) {
  const total = plateTotal(tpl, grams);
  const addonsIn = PLATE_ADDONS.filter((a) => a.id in grams);
  const rows: { c: PlateComponent; addon: boolean }[] = [...tpl.components.map((c) => ({ c, addon: false })), ...addonsIn.map((c) => ({ c, addon: true }))];
  const color = (i: number) => PLATE_COLORS[i % PLATE_COLORS.length]!;
  const active = rows.filter(({ c }) => (grams[c.id] ?? 0) > 0);
  const set = (id: string, g: number | null) => {
    const next = { ...grams };
    if (g === null) delete next[id]; else next[id] = g;
    setGrams(next);
  };
  const clamp = (c: PlateComponent, g: number) => Math.min(c.gMax, Math.max(c.gMin, Math.round(g * 10) / 10));

  // donat piring: proporsi kalori per komponen
  const R = 34;
  const L = 2 * Math.PI * R;
  let off = 0;

  return (
    <section className="plate-card" aria-label="Isi piringmu">
      <div className="plate-top">
        <svg className="plate" viewBox="0 0 92 92" aria-hidden>
          <circle cx="46" cy="46" r="44" fill="#2c2156" />
          {rows.map(({ c }, i) => {
            const k = componentNutrients(c, grams[c.id] ?? 0).kcal;
            if (!(k > 0) || !(total.kcal > 0)) return null;
            const len = (k / total.kcal) * L;
            const el = <circle key={c.id} cx="46" cy="46" r={R} fill="none" stroke={color(i)} strokeWidth="16"
              strokeDasharray={`${len} ${L}`} strokeDashoffset={-off} transform="rotate(-90 46 46)" />;
            off += len;
            return el;
          })}
        </svg>
        <div className="plate-info">
          <h3>Isi piringmu</h3>
          <div className="tot">{Math.round(total.kcal).toLocaleString('id-ID')} kkal</div>
          <p>P {fmt(total.p, 0)} · K {fmt(total.c, 0)} · L {fmt(total.f, 0)} g · {active.length} komponen</p>
          <span className="badge badge-B">Dihitung per komponen</span>
        </div>
      </div>

      {rows.map(({ c, addon }, i) => {
        const canToggle = !!c.optional || addon;
        const on = canToggle ? c.id in grams : true;
        const g = grams[c.id] ?? (canToggle ? c.gDefault : 0);
        const k = componentNutrients(c, on ? g : c.gDefault).kcal;
        return (
          <div key={c.id} className={`comp ${on ? '' : 'off'}`}>
            {canToggle ? (
              <button className="comp-toggle" onClick={() => set(c.id, on ? null : c.gDefault)} aria-pressed={on}
                aria-label={on ? `Hapus ${c.label}` : `Tambah ${c.label}`} style={{ ['--sw' as string]: color(i) }}>
                {on ? '✓' : '+'}
              </button>
            ) : <i className="sw" style={{ background: color(i) }} aria-hidden />}
            <div className="comp-main">
              <b>{c.label}</b>
              <small>{Math.round(k)} kkal{on ? '' : ' · mati'}{c.hint && on ? ` · ${c.hint}` : ''}</small>
            </div>
            {on && (
              <div className="gstep">
                <button onClick={() => set(c.id, clamp(c, g - c.step))} disabled={g <= c.gMin} aria-label={`Kurangi ${c.label} ${c.step} gram`}>−</button>
                <label className="gval">
                  <input type="number" inputMode="decimal" min={c.gMin} max={c.gMax} value={g}
                    onChange={(e) => { const v = Number(e.target.value.replace(',', '.')); if (Number.isFinite(v)) set(c.id, Math.min(c.gMax, Math.max(0, v))); }}
                    aria-label={`${c.label} (gram)`} />
                  <small>g</small>
                </label>
                <button onClick={() => set(c.id, clamp(c, g + c.step))} disabled={g >= c.gMax} aria-label={`Tambah ${c.label} ${c.step} gram`}>+</button>
              </div>
            )}
          </div>
        );
      })}

      <div className="field-label">Tambah lauk / add-on</div>
      <div className="chips">
        {PLATE_ADDONS.filter((a) => !(a.id in grams)).map((a) => (
          <button key={a.id} onClick={() => set(a.id, a.gDefault)}>+ {a.label} <small className="muted">{Math.round(componentNutrients(a, a.gDefault).kcal)}</small></button>
        ))}
      </div>
      {tpl.note && <p className="muted tiny">{tpl.note}</p>}
      <p className="muted tiny">
        Gizi bahan: USDA FoodData Central & TKPI. {dbKcal !== null && <>Angka database menu ini {Math.round(dbKcal)} kkal. </>}
        <button className="link tiny" onClick={onOff}>Pakai angka database saja</button>
      </p>
    </section>
  );
}
