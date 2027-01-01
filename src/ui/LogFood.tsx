import {MerchantMenu} from './MerchantMenu';
import {findReferences, merchantCandidates} from '../lib/merchant';
import {GlobalFoods} from './GlobalFoods';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type LogEntry, MEAL_SLOTS, type MealSlot, slotForHour } from '../data/types';
import { todayStr, uid } from '../lib/date';
import {
  addN, addMeasured, roundMeasured, type Basis, EXTRAS, extraNutrients, type Food, fmt, normalize, nutrientsFor, readLabelNumber, validOptionalNutrient, portionOptions, searchDetailed,
  type SearchResult, VENUE_LABEL, ZERO,
} from '../lib/foods';
import { lookupBarcodeDetailed, searchOffDetailed } from '../lib/off';
import {
  correctedQuery, isAbortError, manualPlan, mergeOnline, ONLINE_SOURCES,
  type OnlinePlan, type OnlineSourceId, onlineSourceTag, rememberOnlineFood, type SourceTag,
} from '../lib/online';
import {
  componentNutrients, findComponent, defaultGrams, gramsFromExtras, gramsToExtras, matchPlate, PLATE_ADDONS, PLATE_KEY,
  type PlateComponent, type PlateTemplate, plateLabel, plateTotal,
} from '../lib/plates';
import type { WebSource } from '../lib/websearch';
import type { AiItem } from '../lib/ai';
import { AiPanel } from './AiLog';
import type { AppApi } from './App';
import { ConfBadge, Sheet } from './components';

export type LogApi = Pick<AppApi, 'index' | 'foods' | 'date' | 'logs' | 'favorites' | 'recentIds' |
  'saveLog' | 'editLogMetadata' | 'saveCustomFood' | 'toggleFavorite' | 'notify' | 'slotHint' | 'canShare'> & { plan?: AppApi['plan'] };

type View = 'global' | 'cari' | 'ai' | 'terakhir' | 'favorit' | 'buat';

const NO_RESULT: SearchResult = { items: [], exact: 0, corrected: 0, partial: 0, corrections: [] };

export function LogFood({ api }: { api: LogApi }) {
  const [label, setLabel] = useState<AiItem | null>(null);
  const [q, setQ] = useState('');
  const [view, setView] = useState<View>('cari');
  const [picked, setPicked] = useState<Food | null>(null);
  const [scan, setScan] = useState(false);
  const [aiSeed, setAiSeed] = useState({ n: 0, text: '', auto: false });
  const askAi = (text: string) => { setAiSeed((x) => ({ n: x.n + 1, text, auto: false })); setView('ai'); };
  const inputRef = useRef<HTMLInputElement>(null);
  const qKey = normalize(q);
  const online = useOnlineSearch(q);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuCount = useMemo(() => merchantCandidates(q).length, [q]);
  const off = online.state.off;
  const offerCatalog = off.s === 'error' || (off.s === 'done' && (!off.items.length || off.stale));

  useEffect(() => { if (api.canShare) inputRef.current?.focus(); }, [api.canShare]);

  const found = useMemo(
    () => (q.trim().length >= 2 ? searchDetailed(api.index, q, 60, api.recentIds) : NO_RESULT),
    [api.index, q, api.recentIds],
  );
  const byId = useMemo(() => new Map(api.foods.map((f) => [f.id, f])), [api.foods]);
  const recent = api.recentIds.map((id) => byId.get(id)).filter((f): f is Food => !!f);
  const favs = [...api.favorites].map((id) => byId.get(id)).filter((f): f is Food => !!f);

  // Privacy: never send partially typed search strings to an external provider.
  const isSearch = view === 'cari';
  const typed = q.trim();
  const main = found.items.slice(0, found.exact + found.corrected);
  const similar = found.items.slice(found.exact + found.corrected);
  const fixed = correctedQuery(q, found.corrections);
  const list = view === 'terakhir' ? recent : view === 'favorit' ? favs : [];

  return (
    <div className="page">
      <header className="page-head">
        <h1>Catat makanan & minuman</h1>
        {api.slotHint && <p className="goalchip">Untuk {MEAL_SLOTS.find((s) => s.id === api.slotHint)?.label.toLowerCase()}</p>}
        <p className="muted">Cari makanan dari katalog yang tersedia, atau masukkan informasi label sendiri.</p>
      </header>

      <div className="search-bar">
        <span>🔍</span>
        <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setLabel(null); setView('cari'); }} placeholder="mis. nasi goreng, ayam geprek, kopi susu gula aren, mekdi…" aria-label="Cari makanan atau minuman" />
        {q && <button className="icon-btn" onClick={() => setQ('')} aria-label="Hapus">✕</button>}
        {api.canShare && <button className="icon-btn" onClick={() => setView('ai')} title="Draft lokal" aria-label="Buka foto dan isi piring">📷</button>}
        {api.canShare && <button className="icon-btn" onClick={() => setScan(true)} title="Scan barcode" aria-label="Scan barcode">▥</button>}
      </div>

      <div className="tabs">
        {([['cari', 'Hasil cari'], ['ai', 'Foto & isi piring'], ['global','Produk AS'], ['terakhir', 'Terakhir'], ['favorit', 'Favorit'], ['buat', '+ Buat sendiri']] as [View, string][]).map(([k, l]) => (
          <button key={k} className={view === k ? 'on' : ''} onClick={() => { if (k !== 'buat') setLabel(null); setView(k); }}>{l}</button>
        ))}
      </div>

      {view === 'global' ? <GlobalFoods pick={setPicked} initialQuery={typed.slice(0, 80)}/> : view === 'ai' ? (
        <AiPanel key={aiSeed.n} api={api} initialText={aiSeed.text} onLabelManual={() => setView('buat')} />
      ) : view === 'buat' ? (
        <CustomFoodForm label={label} initialName={q} onSave={async (f) => { await api.saveCustomFood(f); setLabel(null); setPicked(f); setView('cari'); }} />
      ) : isSearch ? (
        <>
          {typed.length < 2 && <p className="muted">Ketik minimal 2 huruf. Bisa pakai sebutan sehari-hari seperti “mekdi”, “nasgor”, “es teh”.</p>}
          {typed.length >= 2 && typed.length <= 80 && (
            <div className="online-box">
              {menuCount > 0 && (
                <button className="link" onClick={() => { menuRef.current?.focus(); menuRef.current?.scrollIntoView({block: 'start'}); }}>
                  Lihat {menuCount} menu yang cocok dan sumber merchant ↓
                </button>
              )}
              <OnlineResults key={qKey} api={api} q={typed} local={found.items} online={online} onPick={setPicked} />
              {offerCatalog && !menuCount && (
                <button className="btn soft block" onClick={() => setView('global')}>
                  Cari “{typed}” di katalog USDA · produk AS
                </button>
              )}
              <p><a href={'https://www.google.com/search?q='+encodeURIComponent(typed+' menu resmi informasi gizi Indonesia')} target="_blank" rel="noreferrer">Cari menu di Google (kirim kata pencarian)</a></p>
              <button className="btn soft ai-ask" onClick={() => askAi(q)}>Tidak ada yang pas? Periksa draft lokal untuk “{typed}”</button>
              <p className="muted small">Atau <button className="link" onClick={() => setView('buat')}>buat makanan sendiri</button> dari label kemasan atau info gerai.</p>
            </div>
          )}
          {menuCount > 0 && (
            <div tabIndex={-1} ref={menuRef}>
              <MerchantMenu q={typed} foods={api.foods} pick={setPicked} edit={name=>{setQ(name);setLabel(null);setView('buat')}}/>
            </div>
          )}
          {fixed && (
            <p className="fix-note" role="status">
              {found.exact > 0 ? 'Termasuk hasil untuk' : 'Menampilkan hasil untuk'} “<b>{fixed}</b>” <span>(dari “{typed}”)</span>
            </p>
          )}
          {typed.length >= 2 && found.items.length === 0 && (
            <p className="muted small">Belum ketemu “{typed}” di katalog utama. {typed.length>80 ? 'Batasi pencarian online hingga 80 karakter.' : typed.length >= 3 ? 'Pilih pencarian online bila bersedia mengirim kata pencarian.' : 'Coba ejaan lain atau cari online.'}</p>
          )}
          {main.length > 0 && (
            <ul className="food-list">
              {main.map((f) => <FoodRow key={f.id} f={f} fav={api.favorites.has(f.id)} onPick={() => setPicked(f)} />)}
            </ul>
          )}
          {similar.length > 0 && (
            <>
              <p className="sec-label">Mirip <span>cocok sebagian kata</span></p>
              <ul className="food-list">
                {similar.map((f) => <FoodRow key={f.id} f={f} fav={api.favorites.has(f.id)} onPick={() => setPicked(f)} />)}
              </ul>
            </>
          )}
        </>
      ) : (
        <>
          <ul className="food-list">
            {list.map((f) => <FoodRow key={f.id} f={f} fav={api.favorites.has(f.id)} onPick={() => setPicked(f)} />)}
          </ul>
          {view === 'terakhir' && recent.length === 0 && <p className="muted">Belum ada riwayat.</p>}
          {view === 'favorit' && favs.length === 0 && <p className="muted">Belum ada favorit. Tekan ☆ di detail makanan.</p>}
        </>
      )}

      <FoodSheet api={api} food={picked} onClose={() => setPicked(null)} />
      <BarcodeSheet open={scan} onClose={() => setScan(false)} onFound={(f) => { setScan(false); setPicked(f); }} />
    </div>
  );
}

// ---------- Hasil online: komunitas, Open Food Facts, web ----------

type SrcState =
  | { s: 'idle' }
  | { s: 'loading' }
  | { s: 'done'; items: Food[]; grounded?: boolean; html?: string | null; sources?: WebSource[]; notFood?: boolean; partial?: boolean; stale?: true }
  | { s: 'error'; msg: string }
  | { s: 'login' };
type OnlineState = Record<OnlineSourceId, SrcState>;
const ONLINE_IDLE: OnlineState = { community: { s: 'idle' }, off: { s: 'idle' }, web: { s: 'idle' } };

interface OnlineSearch {
  state: OnlineState;
  /** Jalankan satu sumber untuk query saat ini. Tanpa `force`, sumber yang sudah dicari untuk query ini dilewati. */
  run: (src: OnlineSourceId, force?: boolean) => void;
}

/**
 * Status & permintaan per sumber. Tiap sumber punya AbortController sendiri: query berubah / komponen
 * dilepas → semua dibatalkan; hasil yang datang terlambat (controller sudah diganti) diabaikan.
 */
function useOnlineSearch(q: string): OnlineSearch {
  const qKey = normalize(q);
  // Status disimpan bersama query-nya: begitu query berubah, status lama langsung tidak terpakai
  // (tidak ada satu frame pun hasil query lama tampil di bawah query baru).
  const [store, setStore] = useState<{ key: string; src: OnlineState }>({ key: '', src: ONLINE_IDLE });
  const state = store.key === qKey ? store.src : ONLINE_IDLE;
  const ctrls = useRef<Partial<Record<OnlineSourceId, AbortController>>>({});
  const started = useRef<Partial<Record<OnlineSourceId, string>>>({});
  const latest = useRef({ q, qKey });
  latest.current = { q, qKey };

  const abortAll = useCallback(() => {
    for (const c of Object.values(ctrls.current)) c?.abort();
    ctrls.current = {};
    started.current = {};
  }, []);
  useEffect(() => {
    abortAll();
    // buang status query lama (mis. "loading" yang sudah dibatalkan) supaya tidak muncul lagi bila query kembali
    setStore((o) => (o.key === qKey ? o : { key: '', src: ONLINE_IDLE }));
  }, [qKey, abortAll]);
  useEffect(() => abortAll, [abortAll]);

  const run = useCallback((src: OnlineSourceId, force = false) => {
    const { q: raw, qKey: key } = latest.current;
    if (!key || (!force && started.current[src] === key)) return;
    started.current[src] = key;
    const put = (v: SrcState) =>
      setStore((o) => ({ key, src: { ...(o.key === key ? o.src : ONLINE_IDLE), [src]: v } }));
    if(src==='community')return;
    ctrls.current[src]?.abort();
    const ctrl = new AbortController();
    ctrls.current[src] = ctrl;
    put({ s: 'loading' });
    const query = raw.trim();
    const timeout = src==='web' ? setTimeout(()=>ctrl.abort(),9000):undefined;
    const job: Promise<SrcState> = src==='web'
      ?findReferences(query,ctrl.signal).then((sources)=>({s:'done' as const,items:[],sources}))
      .catch(()=>({s:'error' as const,msg:ctrl.signal.aborted?'Waktu pencarian referensi habis. Coba lagi.':navigator.onLine===false?'Perangkat offline. Hasil lokal tetap tersedia.':'Referensi belum dapat dimuat. Coba lagi.'})).finally(()=>clearTimeout(timeout))
      : searchOffDetailed(query, ctrl.signal)
      .then((r) => ({ s: 'done', items: r.items, stale:r.stale, partial: r.failedSources.length > 0 }));
    job.then(
      (v) => { if (ctrls.current[src] === ctrl && (src==='web'||!ctrl.signal.aborted)) put(v); },
      (e: unknown) => {
        if (ctrls.current[src] !== ctrl || ctrl.signal.aborted || isAbortError(e)) return;
        put({ s: 'error', msg: e instanceof Error && e.message ? e.message : 'Pencarian gagal. Coba lagi.' });
      },
    );
  }, []);

  return { state, run };
}

const SRC_META: Record<OnlineSourceId, { icon: string; title: string; loading: string }> = {
  community: { icon: '👥', title: 'Database komunitas', loading: 'Mencari menu yang dibagikan pengguna…' },
  off: { icon: '📦', title: 'Produk kemasan · Open Food Facts', loading: 'Mencari produk kemasan…' },
  web: { icon: '🌐', title: 'Referensi nama · Wikipedia Indonesia', loading: 'Mencari artikel…' },
};

const SHOW_FIRST = 5;

function OnlineResults({ api, q, local, online, onPick }: {
  api: LogApi; q: string; local: Food[]; online: OnlineSearch; onPick: (f: Food) => void;
}) {
  const { state, run } = online;
  const [more, setMore] = useState<Partial<Record<OnlineSourceId, boolean>>>({});
  const doneItems = (s: SrcState) => (s.s === 'done' ? s.items : []);
  const merged = useMemo(
    () => mergeOnline(local, { community: doneItems(state.community), off: doneItems(state.off), web: doneItems(state.web) }),
    [local, state],
  );
  const sources: OnlineSourceId[] = ['web','off'];
  const started = ONLINE_SOURCES.some((s) => state[s].s !== 'idle');
  const busy = ONLINE_SOURCES.some((s) => state[s].s === 'loading');
  const runPlan = (plan: OnlinePlan) => {
    for (const s of ONLINE_SOURCES) if (plan[s]) run(s, true);
  };
  const manual = { ...manualPlan(q, api.canShare), community: false, web: manualPlan(q,true).web };
  const canManual = ONLINE_SOURCES.some((s) => manual[s]);

  if (!started) {
    return (
      <button className="btn soft online-go" disabled={!canManual} onClick={() => runPlan(manual)}>
        🌐 Cari “{q}” online
        <small>{'Kirim kata pencarian ke Open Food Facts dan Wikipedia. Hindari data pribadi.'}</small>
      </button>
    );
  }

  return (
    <section className="online-card" aria-label="Hasil online">
      <div className="online-head">
        <h3>Hasil online</h3>
        <button className="btn soft sm" disabled={busy || !canManual} onClick={() => runPlan(manual)}>🌐 Cari online</button>
      </div>
      {sources.map((src) => {
        // Mode lokal: pencarian web butuh akun (401) → ajakan masuk, bukan error merah.
        const st: SrcState = state[src];
        const items = merged.items[src];
        const hidden = merged.hidden[src];
        const status = src==='web' && st.s==='done' ? {text:st.sources?.length?'Periksa kecocokan. Artikel tidak dipakai sebagai sumber nilai gizi.':'Tidak ada artikel terkait.',tone:'hint'}:statusOf(src, st, items.length, hidden);
        const shown = more[src] ? items : items.slice(0, SHOW_FIRST);
        return (
          <div key={src} className={`src src-${st.s}`} data-src={src}>
            <div className="src-head">
              <span className="src-ic" aria-hidden>{SRC_META[src].icon}</span>
              <div className="src-title">
                <b>{SRC_META[src].title}</b>
                <small className={`src-status ${status.tone}`} aria-live="polite">
                  {st.s === 'loading' && <i className="src-spin" aria-hidden />}
                  {status.text}
                </small>
              </div>
              {(st.s === 'error' || st.s === 'idle' || (st.s==='done' && st.stale)) && (
                <button className="btn soft sm" onClick={() => run(src, true)}>{st.s === 'idle' ? 'Cari' : 'Coba lagi'}</button>
              )}
            </div>
            {src==='web'&&st.s==='done'&&st.sources?.map(link=><p key={link.uri}><a href={link.uri} target="_blank" rel="noreferrer">{link.title}</a></p>)}
            {shown.length > 0 && (
              <ul className="food-list">
                {shown.map((f) => <FoodRow key={f.id} f={f} fav={api.favorites.has(f.id)} onPick={() => onPick(f)} tag={onlineSourceTag(f, src)} />)}
              </ul>
            )}
            {items.length > SHOW_FIRST && (
              <button className="link small" onClick={() => setMore({ ...more, [src]: !more[src] })}>
                {more[src] ? 'Tampilkan lebih sedikit' : `Tampilkan ${items.length - SHOW_FIRST} lagi`}
              </button>
            )}
            {src === 'web' && st.s === 'done' && st.grounded && items.length > 0 && (
              <WebAttribution html={st.html ?? null} sources={st.sources ?? []} />
            )}
          </div>
        );
      })}
    </section>
  );
}

function statusOf(src: OnlineSourceId, st: SrcState, shown: number, hidden: number): { text: string; tone: string } {
  switch (st.s) {
    case 'idle':
      return { text: src === 'web' ? 'Belum dicari · hemat kuota, tekan Cari' : 'Belum dicari', tone: '' };
    case 'loading':
      return { text: SRC_META[src].loading, tone: 'busy' };
    case 'login':
      return { text: 'Masuk untuk mencari menu restoran di web', tone: 'hint' };
    case 'error':
      return { text: st.msg, tone: 'err' };
    case 'done': {
      if(st.stale)return {text:'Sumber sedang tidak tersedia. Hasil tersimpan kurang dari 24 jam lalu. Periksa label.',tone:'hint'};
      if (shown > 0) {
        const extra = [hidden > 0 ? `${hidden} hasil serupa disembunyikan` : '', src === 'web' && st.grounded ? 'via Google Search' : ''].filter(Boolean);
        return { text: [`${shown} hasil`, ...extra].join(' · '), tone: 'ok' };
      }
      if (hidden > 0) return { text: 'Hasil serupa disembunyikan. Periksa katalog utama.', tone: '' };
      if (src === 'community') return { text: 'Belum ada yang membagikan menu ini', tone: '' };
      if (src === 'off') {
        return { text: st.partial ? 'Belum ada kecocokan. Sebagian sumber tidak merespons.' : 'Tidak ada produk dengan data gizi lengkap', tone: '' };
      }
      return { text: st.notFood ? 'Sepertinya bukan nama makanan/minuman' : 'Info gizinya tidak ketemu di web', tone: '' };
    }
  }
}

/**
 * Atribusi hasil Google Search (wajib menurut ketentuan Gemini API grounding):
 * "Search Suggestions" ditampilkan apa adanya di iframe ber-sandbox (tanpa skrip, tautan dibuka di tab baru),
 * plus daftar domain sumber.
 */
function WebAttribution({ html, sources }: { html: string | null; sources: WebSource[] }) {
  const list = sources.filter((s) => /^https:\/\//i.test(s.uri)).slice(0, 4);
  return (
    <div className="web-attr">
      {list.length > 0 && (
        <p className="tiny muted">
          Sumber:{' '}
          {list.map((s, i) => (
            <span key={s.uri}>
              {i > 0 && ' · '}
              <a href={s.uri} target="_blank" rel="noopener noreferrer">{s.domain || s.title || 'tautan'}</a>
            </span>
          ))}
        </p>
      )}
      {html && (
        <iframe className="gsuggest" title="Saran penelusuran Google" sandbox="allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer" srcDoc={`<base target="_blank">${html}`} />
      )}
    </div>
  );
}

function FoodRow({ f, fav, onPick, tag }: { f: Food; fav: boolean; onPick: () => void; tag?: SourceTag }) {
  const base = f.b === 'porsi' ? 1 : (f.u?.[0]?.g ?? f.sg ?? 100);
  const nn = nutrientsFor(f, base);
  return (
    <li>
      <button className="food-row" onClick={onPick}>
        <div className="food-main">
          <b>{fav && '★ '}{f.n}</b>
          <small className="muted">{[f.m, VENUE_LABEL[f.v], f.b === 'porsi' ? f.sl : (f.u?.[0]?.l ?? f.sl)].filter(Boolean).join(' · ')}</small>
          {tag && <small className={`src-tag${tag.official ? ' official' : ''}`}>{tag.text}</small>}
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
export function FoodSheet({ api, food, entry, onClose }: { api: LogApi; food: Food | null; entry?: LogEntry; onClose: () => void }) {
  const open = food !== null;
  return (
    <Sheet open={open} onClose={onClose} title={entry ? 'Ubah catatan' : 'Tambah ke catatan'}>
      {food && <FoodForm key={food.id + (entry?.id ?? '')} api={api} food={food} entry={entry} onDone={onClose} />}
    </Sheet>
  );
}

function FoodForm({ api, food, entry, onDone }: { api: LogApi; food: Food; entry?: LogEntry; onDone: () => void }) {
  const opts = portionOptions(food);
  const [optId, setOptId] = useState<string>(entry ? 'custom' : opts[0]!.id);
  const [count, setCount] = useState(entry ? 1 : 1);
  const [custom, setCustom] = useState<string>(entry ? String(entry.amount) : String(opts[0]!.amount));
  const [extras, setExtras] = useState<Record<string, number>>(
    Object.fromEntries(Object.entries(entry?.extras ?? {}).filter(([k]) => !k.startsWith(PLATE_KEY))),
  );
  const [slot, setSlot] = useState<MealSlot>(entry?.slot ?? api.slotHint ?? slotForHour(new Date().getHours()));
  // "Isi piringmu": menu campur diurai per komponen. Catatan lama tanpa isi piring tetap memakai angka database.
  const tpl = useMemo(() => food.labelVerified ? null : matchPlate(food), [food]);
  const savedGrams = entry ? gramsFromExtras(entry.extras) : null;
  const [plateOn, setPlateOn] = useState<boolean>(!!tpl && (entry ? !!savedGrams : false));
  const [grams, setGrams] = useState<Record<string, number>>(() => savedGrams ?? (tpl ? defaultGrams(tpl) : {}));
  const [date, setDate] = useState(entry?.date ?? api.date);
  const [manual, setManual] = useState({ kcal: '', p: '', c: '', f: '' });
  const [showExtras, setShowExtras] = useState(Object.keys(entry?.extras ?? {}).length > 0);
  const [busy, setBusy] = useState(false);
  const logId = useRef(entry?.id ?? uid());
  const created = useRef(new Date().toISOString());
  const savingRef = useRef(false);

  const usePlate = !!tpl && plateOn;
  const [saveError, setSaveError] = useState('');
  const needsManual = !usePlate && !nutrientsFor(food, 1);
  const opt = opts.find((o) => o.id === optId);
  const amount = optId === 'custom' ? Number(custom.replace(',', '.')) : (opt?.amount ?? 0) * count;
  const effFood: Food = needsManual
    ? { ...food, b: 'porsi', kcal: readLabelNumber(manual.kcal), p: readLabelNumber(manual.p), c: readLabelNumber(manual.c), f: readLabelNumber(manual.f) }
    : food;
  const effAmount = needsManual ? count : amount;
  const validPlate = !usePlate || Object.entries(grams).every(([id,g]) => !!findComponent(tpl!,id) && Number.isFinite(g) && g >= 0);
  const validManual = !needsManual || [manual.p,manual.c,manual.f].every(validOptionalNutrient);
  const main = usePlate ? (validPlate ? plateTotal(tpl!, grams) : null) : validManual ? nutrientsFor(effFood, effAmount) : null;
  const validExtras = Object.entries(extras).every(([id, qty]) => Number.isFinite(qty) && qty >= 0 && (qty === 0 || EXTRAS.some(x => x.id === id)));
  const extraTotal = Object.entries(extras).reduce((t, [id, qty]) => addN(t, extraNutrients(id, qty)), ZERO);
  const sum = main ? addMeasured(main, extraTotal) : null;
  const total = (usePlate || (Number.isFinite(effAmount) && effAmount > 0 && effAmount <= 10000)) && validExtras && sum && sum.kcal <= 20000 && Object.values(sum).every(v => v === null || (Number.isFinite(v) && v >= 0)) ? sum : null;
  const portionLabel = usePlate ? plateLabel(tpl!, grams) : needsManual
    ? `${count} porsi (diisi manual)`
    : optId === 'custom' ? `${fmt(amount)} ${food.b === 'porsi' ? 'porsi' : food.b}` : `${count > 1 ? `${count} × ` : ''}${opt?.label ?? ''}`;

  const cloudIncomplete = api.canShare && total && [total.p,total.c,total.f].includes(null);
  async function save() {
    if (cloudIncomplete || !total || busy || savingRef.current || !date || date > todayStr()) return;
    savingRef.current = true;
    setSaveError('');
    setBusy(true);
    try {
      // A private copy only. No publishing from the diary.
      if(api.canShare) await rememberOnlineFood(food, {
        isKnown: (id) => api.foods.some((f) => f.id === id),
        saveCustomFood: api.saveCustomFood,
      });
      const e: LogEntry = {
        id: logId.current,
        date,
        slot,
        foodId: food.id,
        name: food.n,
        merchant: food.m,
        amount: usePlate ? 1 : effAmount,
        basis: usePlate ? 'porsi' : effFood.b,
        portionLabel,
        extras: { ...Object.fromEntries(Object.entries(extras).filter(([, v]) => v > 0)), ...(usePlate ? gramsToExtras(grams) : {}) },
        ...roundMeasured(total),
        conf: usePlate ? 'B' : needsManual ? 'U' : food.conf,
        isDrink: food.d === 1,
        createdAt: entry?.createdAt ?? created.current,
      };
      await api.saveLog(e);
      api.notify(`${food.n} · ${Math.round(e.kcal)} kkal tercatat di ${MEAL_SLOTS.find((s) => s.id === slot)?.label}`);
      onDone();
    } catch {
      setSaveError('Penyimpanan belum terkonfirmasi. Periksa catatan dan koneksi. Data makro yang belum lengkap memerlukan dukungan penyimpanan; jangan isi nol jika tidak diketahui.');
    } finally {
      savingRef.current = false;
      setBusy(false);
    }
  }

  if (entry) return (
    <div className="food-form">
      <h4>{entry.name}</h4>
      <p className="muted small">Nilai gizi historis dipertahankan. Ubah tanggal dan waktu makan di sini; untuk koreksi komposisi, buat catatan pengganti secara eksplisit.</p>
      <p>{fmt(entry.kcal)} kkal · P {fmt(entry.p)} · K {fmt(entry.c)} · L {fmt(entry.f)} g</p>
      <label>Tanggal<input type="date" value={date} max={todayStr()} onChange={e => setDate(e.target.value)} /></label>
      <label>Waktu makan<select value={slot} onChange={e => setSlot(e.target.value as MealSlot)}>{MEAL_SLOTS.map(s => <option value={s.id} key={s.id}>{s.label}</option>)}</select></label>
      {saveError && <p role="alert" className="err">{saveError}</p>}
      <button className="btn primary block" disabled={busy || !date || date > todayStr()} onClick={async () => {
        if (savingRef.current) return;
        savingRef.current = true; setBusy(true); setSaveError('');
        try { await api.editLogMetadata(entry, date, slot); onDone(); }
        catch { setSaveError('Perubahan belum terkonfirmasi.'); }
        finally { savingRef.current = false; setBusy(false); }
      }}>Simpan perubahan</button>
    </div>
  );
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
          <p className="warn small">Energi belum tersedia. Isi energi per porsi dari sumber yang diketahui; makro boleh kosong. Masukkan 0 hanya jika tercantum.</p>
          <div className="grid4">
            {(['kcal', 'p', 'c', 'f'] as const).map((k) => (
              <label key={k}>{k === 'kcal' ? 'Kalori' : k === 'p' ? 'Protein g' : k === 'c' ? 'Karbo g' : 'Lemak g'}
                <input type="number" min="0" step="any" inputMode="decimal" value={manual[k]} onChange={(e) => setManual({ ...manual, [k]: e.target.value })} />
              </label>
            ))}
          </div>
          {!validManual && <p className="err">Isi makro dengan angka valid atau biarkan kosong jika tidak diketahui.</p>}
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

      <button className="link" onClick={() => setShowExtras(!showExtras)}>{showExtras ? '− Sembunyikan tambahan' : '+ Makanan tambahan yang benar-benar dikonsumsi'}</button>
      {food.labelVerified && showExtras && <p className="muted tiny">Angka label tidak berubah; tambahan ini terpisah dari produk berlabel.</p>}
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
      {total && [total.p,total.c,total.f].some(v => v === null) && <p className="muted tiny">— berarti belum diketahui, bukan nol.</p>}

      {saveError && <p className="err" role="alert">{saveError}</p>}
      {cloudIncomplete&&<p className="warn">Makro belum lengkap untuk jurnal cloud. Periksa label atau gunakan jurnal perangkat. Jangan mengganti angka yang tidak diketahui dengan nol.</p>}
      <button className="btn primary block" disabled={!!cloudIncomplete || !total || busy || !date || date > todayStr()} onClick={save}>{busy ? 'Menyimpan…' : entry ? 'Simpan perubahan' : 'Tambah ke catatan'}</button>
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

function CustomFoodForm({ initialName, label, onSave }: { initialName: string; label: AiItem | null; onSave: (f: Food) => Promise<void> }) {
  const [v, setV] = useState(label ? {
    n: label.name, m: '', b: label.unit as Basis, sg: String(label.grams), kcal: String(label.kcal),
    p: String(label.p), c: String(label.c), f: String(label.f),
  } : { n: initialName, m: '', b: 'porsi' as Basis, sg: '', kcal: '', p: '', c: '', f: '' });
  const [saving, setSaving] = useState(false);
  const [exactLabel, setExactLabel] = useState(!!label);
  const foodId = useRef(`u-${uid()}`);
  const [error, setError] = useState('');
  const size = v.b === 'porsi' ? 1 : readLabelNumber(v.sg);
  const per = v.b === 'porsi' ? 1 : size && size > 0 ? 100 / size : 0;
  const scaled = (x: string) => { const n = readLabelNumber(x); return n === null ? null : n * per; };
  const ok = v.n.trim() && Number.isFinite(per) && per > 0 && scaled(v.kcal) !== null && Number.isFinite(scaled(v.kcal) ?? NaN) &&
    [v.p,v.c,v.f].every(x => validOptionalNutrient(x) && (!x.trim() || Number.isFinite(scaled(x) ?? NaN)));
  return (
    <form className="card" onSubmit={async (e) => {
      e.preventDefault();
      if (!ok || saving) return;
      setSaving(true);
      setError('');
      try {
        await onSave({
          id: foodId.current, n: v.n.trim(), m: v.m.trim() || null, cat: exactLabel ? 'Label diperiksa pengguna' : 'Buatan sendiri', b: v.b,
          kcal: scaled(v.kcal), p: scaled(v.p), c: scaled(v.c), f: scaled(v.f),
          ...(exactLabel ? { labelVerified: true as const } : {}),
          conf: 'U', v: 'umum', s: ['utama', 'snack'], d: v.b === 'ml' ? 1 : 0, a: [], rec: 0,
          sg: v.b === 'porsi' ? undefined : size!, sl: v.b === 'porsi' ? '1 porsi' : `1 sajian (${v.sg} ${v.b})`, custom: 1,
        });
      } catch {
        setError('Makanan belum tersimpan. Periksa koneksi atau ruang perangkat.');
      } finally {
        setSaving(false);
      }
    }}>
      <h3>{label ? 'Periksa hasil baca label' : 'Buat makanan sendiri'}</h3>
      {label && <p className="warn small">AI bisa salah membaca. Cocokkan setiap angka dan satuan dengan kemasan, lalu atur jumlah yang dimakan di langkah berikutnya.</p>}
      <p className="muted small">Isi data per sajian dari label atau info gerai. Makro yang belum diketahui boleh kosong. Gunakan 0 hanya jika tertulis. Tanpa tambahan kalori dan tidak dibagikan ke komunitas.</p>
      <label className="check"><input type="checkbox" checked={exactLabel} onChange={e => setExactLabel(e.target.checked)} /> Angka sesuai label gizi yang terbaca, pada basis sajian yang sama.</label>
      <div className="grid2">
        <label className="span2">Nama<input required value={v.n} onChange={(e) => setV({ ...v, n: e.target.value })} /></label>
        <label className="span2">Merek / gerai (opsional)<input value={v.m} onChange={(e) => setV({ ...v, m: e.target.value })} /></label>
        <label>Takaran
          <select value={v.b} onChange={(e) => setV({ ...v, b: e.target.value as Basis })}>
            <option value="porsi">Per porsi</option><option value="g">Per sajian (gram)</option><option value="ml">Per sajian (ml)</option>
          </select>
        </label>
        {v.b !== 'porsi' && <label>Ukuran sajian ({v.b})<input type="number" min="0" step="any" inputMode="decimal" value={v.sg} onChange={(e) => setV({ ...v, sg: e.target.value })} /></label>}
      </div>
      <div className="grid4">
        <label>Kalori<input type="number" min="0" step="any" inputMode="decimal" required value={v.kcal} onChange={(e) => setV({ ...v, kcal: e.target.value })} /></label>
        <label>Protein g<input type="number" min="0" step="any" inputMode="decimal" value={v.p} onChange={(e) => setV({ ...v, p: e.target.value })} /></label>
        <label>Karbo g<input type="number" min="0" step="any" inputMode="decimal" value={v.c} onChange={(e) => setV({ ...v, c: e.target.value })} /></label>
        <label>Lemak g<input type="number" min="0" step="any" inputMode="decimal" value={v.f} onChange={(e) => setV({ ...v, f: e.target.value })} /></label>
      </div>
      {error && <p role="alert" className="err">{error}</p>}
      <button className="btn primary" disabled={!ok || saving}>{saving ? 'Menyimpan…' : 'Simpan & atur porsi'}</button>
    </form>
  );
}

function BarcodeSheet({ open, onClose, onFound }: { open: boolean; onClose: () => void; onFound: (f: Food) => void }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraRef = useRef<MediaStream | null>(null);
  const cameraCancelled = useRef(false);
  const requestRef = useRef<AbortController | null>(null);
  const stopCamera = () => {
    cameraCancelled.current = true;
    cameraRef.current?.getTracks().forEach(t => t.stop());
    cameraRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  };
  const supported = typeof window !== 'undefined' && 'BarcodeDetector' in window;

  async function find(c: string) {
    stopCamera();
    requestRef.current?.abort();
    const ctrl = new AbortController();
    requestRef.current = ctrl;
    setMsg('Mencari…');
    try {
      const r = await lookupBarcodeDetailed(c, ctrl.signal);
      if (ctrl.signal.aborted || requestRef.current !== ctrl) return;
      if (r.food) return onFound(r.food);
      setMsg(r.status === 'invalid' ? 'Nomor barcode minimal 8 angka.'
        : r.status === 'incomplete' ? 'Produknya ketemu, tapi data gizinya belum lengkap. Coba “Buat sendiri” dari label kemasan.'
        : 'Produk tidak ditemukan. Coba “Buat sendiri” dari label kemasan.');
    } catch (e) {
      if (!ctrl.signal.aborted) setMsg(e instanceof Error && e.message ? e.message : 'Gagal menghubungi Open Food Facts. Coba lagi.');
    }
  }

  useEffect(() => {
    if (!open) { requestRef.current?.abort(); return; }
    if (!supported) return () => requestRef.current?.abort();
    cameraCancelled.current = false;
    let stream: MediaStream | null = null;
    let stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stop || cameraCancelled.current || !videoRef.current) { stream.getTracks().forEach(t => t.stop()); return; }
        cameraRef.current = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const det = new (window as any).BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        while (!stop && !cameraCancelled.current && cameraRef.current && videoRef.current) {
          const codes = await det.detect(videoRef.current).catch(() => []);
          if (stop || cameraCancelled.current || !cameraRef.current) break;
          if (codes[0]?.rawValue) { stop = true; setCode(codes[0].rawValue); stopCamera(); setMsg('Barcode terbaca. Pilih Cari di Open Food Facts untuk mengirim kode.'); break; }
          await new Promise((r) => setTimeout(r, 300));
        }
      } catch {
        stopCamera();
        if (!stop) setMsg('Kamera tidak bisa dibuka. Ketik nomor barcode di bawah.');
      }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); stopCamera(); requestRef.current?.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Sheet open={open} onClose={onClose} title="Scan barcode">
      {supported ? <video ref={videoRef} className="scanner" muted playsInline /> : <p className="muted small">Peramban ini belum mendukung scan kamera. Ketik nomor barcode (angka di bawah garis).</p>}
      <form className="row" onSubmit={(e) => { e.preventDefault(); void find(code); }}>
        <input inputMode="numeric" placeholder="mis. 8992388101010" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn primary">Cari di Open Food Facts</button>
      </form>
      <p className="muted tiny">Kode produk hanya dikirim saat kamu memilih Cari; gambar kamera tidak dikirim.</p>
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
