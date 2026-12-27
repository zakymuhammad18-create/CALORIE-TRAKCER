import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CloudStore } from '../data/cloud-store';
import { listCommunityFoods } from '../data/community';
import { LocalStore } from '../data/local-store';
import { alreadyMigrated, localData, type LocalData, markMigrated, migrateToCloud } from '../data/migrate';
import { supabase } from '../data/supabase';
import type { LogEntry, MealSlot, Store, WaterEntry, WeightEntry } from '../data/types';
import { addDays, todayStr, uid } from '../lib/date';
import { buildIndex, type Food, loadFoods } from '../lib/foods';
import { computePlan, type Profile } from '../lib/metabolic';
import { Auth, DeviceButton, type Session } from './Auth';
import { Toast } from './components';
import { NexusIcon } from './NexusIcon';
import { DeviceDiary } from './DeviceDiary';
import { Diary } from './Diary';
import { Home } from './Home';
import { LogFood } from './LogFood';
import { FastingPage } from './Fasting';
import { Onboarding } from './Onboarding';
import { ProfilePage } from './Profile';
import { Recs } from './Recs';
import { Water } from './Water';

export type Tab = 'beranda' | 'catat' | 'harian' | 'rekomendasi' | 'air' | 'puasa' | 'profil';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'beranda', label: 'Beranda', icon: '🏠' },
  { id: 'catat', label: 'Catat Makanan', icon: '🍽️' },
  { id: 'harian', label: 'Ledger Harian', icon: '📒' },
  { id: 'rekomendasi', label: 'Rekomendasi', icon: '✨' },
  { id: 'air', label: 'Hidrasi', icon: '💧' },
  { id: 'puasa', label: 'Puasa IF', icon: '⏳' },
  { id: 'profil', label: 'Profil & Target', icon: '🎯' },
];

/** Navigasi bawah di HP: 5 item, Catat jadi tombol + di tengah. Hidrasi & Rekomendasi dibuka dari Beranda. */
const MOBILE_TABS: { id: Tab; label: string; icon: string; fab?: boolean }[] = [
  { id: 'beranda', label: 'Beranda', icon: '🏠' },
  { id: 'harian', label: 'Ledger', icon: '📒' },
  { id: 'catat', label: 'Catat makanan', icon: '+', fab: true },
  { id: 'puasa', label: 'Puasa', icon: '⏳' },
  { id: 'profil', label: 'Profil', icon: '👤' },
];

export interface AppApi {
  store: Store;
  session: Session;
  profile: Profile;
  plan: ReturnType<typeof computePlan>;
  foods: Food[];
  index: ReturnType<typeof buildIndex>;
  date: string;
  setDate: (d: string) => void;
  logs: LogEntry[];
  water: WaterEntry[];
  weights: WeightEntry[];
  favorites: Set<string>;
  recentIds: string[];
  saveLog: (e: LogEntry) => Promise<void>;
  deleteLog: (e: LogEntry) => Promise<void>;
  addWater: (ml: number) => Promise<void>;
  deleteWater: (id: string) => Promise<void>;
  addWeight: (kg: number) => Promise<void>;
  saveProfile: (p: Profile) => Promise<void>;
  saveCustomFood: (f: Food) => Promise<void>;
  canShare: boolean;
  toggleFavorite: (id: string) => Promise<void>;
  go: (t: Tab) => void;
  /** Buka Catat dengan waktu makan terpilih (tombol + di kartu waktu makan). */
  logFor: (slot: MealSlot) => void;
  /** Waktu makan pilihan terakhir dari tombol +, dipakai form catat. */
  slotHint: MealSlot | null;
  notify: (text: string, undo?: () => void) => void;
  signOut: () => Promise<void>;
}

function storeFor(s: Session): Store {
  return s.mode === 'cloud' && supabase ? new CloudStore(supabase, s.userId) : new LocalStore(s.userId);
}

export function App() {
  const [device, setDevice] = useState(false);
  const openDevice = () => setDevice(true);
  if (device) return <DeviceDiary onExit={() => setDevice(false)} />;
  return <AccountApp openDevice={openDevice} />;
}

function AccountApp({ openDevice }: { openDevice: () => void }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        const u = data.session?.user;
        setSession(u ? { mode: 'cloud', userId: u.id, email: u.email ?? '' } : null);
      }).catch(() => setSession(null));
      const { data } = supabase.auth.onAuthStateChange((_e, s) => {
        const u = s?.user;
        setSession(u ? { mode: 'cloud', userId: u.id, email: u.email ?? '' } : null);
      });
      return () => data.subscription.unsubscribe();
    }
    try {
      const raw = localStorage.getItem('takaran/local-session');
      setSession(raw ? (JSON.parse(raw) as Session) : null);
    } catch {
      setSession(null);
    }
    return undefined;
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem('takaran/local-session');
    setSession(null);
  }, []);

  if (session === undefined) return <Splash openDevice={openDevice} text="Memuat…" />;
  if (session === null) return <Auth openDevice={openDevice} onLocal={(s) => { localStorage.setItem('takaran/local-session', JSON.stringify(s)); setSession(s); }} />;
  return <Main key={session.userId} session={session} openDevice={openDevice} signOut={signOut} />;
}

function Splash({ text, openDevice }: { text: string; openDevice?: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 4500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="splash">
      <div className="brand big">takaran<span>.</span></div>
      <p className="muted">{text}</p>
      {openDevice && slow && <DeviceButton openDevice={openDevice} />}
    </div>
  );
}

function Main({ session, signOut, openDevice }: { openDevice: () => void; session: Session; signOut: () => Promise<void> }) {
  const store = useMemo(() => storeFor(session), [session]);
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [baseFoods, setBaseFoods] = useState<Food[] | null>(null);
  const [custom, setCustom] = useState<Food[]>([]);
  const [community, setCommunity] = useState<Food[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTabRaw] = useState<Tab>('beranda');
  const [quickOpen, setQuickOpen] = useState(false);
  const quickToggle = useRef<HTMLButtonElement>(null);
  const [atmosphere, setAtmosphere] = useState(() => getAtmosphere());
  useEffect(() => {
    const timer = window.setInterval(() => setAtmosphere(getAtmosphere()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!quickOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setQuickOpen(false); quickToggle.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickOpen]);
  const [slotHint, setSlotHint] = useState<MealSlot | null>(null);
  const setTab = useCallback((t: Tab) => {
    setTabRaw(t);
    setQuickOpen(false);
    if (t !== 'catat') setSlotHint(null);
    window.scrollTo?.({ top: 0 });
  }, []);
  const [date, setDate] = useState(todayStr());
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [water, setWater] = useState<WaterEntry[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const [pendingLocal, setPendingLocal] = useState<LocalData[] | null>(null);
  const [migrating, setMigrating] = useState(false);

  const notify = useCallback((text: string, undo?: () => void) => {
    setToast({ text, undo });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 5000);
  }, []);

  useEffect(() => {
    Promise.all([store.getProfile(), loadFoods(), store.listCustomFoods(), store.listFavorites(), store.listWeights()])
      .then(([p, f, c, fav, w]) => {
        setProfile(p);
        setBaseFoods(f);
        setCustom(c);
        setFavorites(new Set(fav));
        setWeights(w);
      })
      .catch((e: Error) => setError(e.message));
    if (session.mode === 'cloud') {
      void listCommunityFoods().then(setCommunity);
      if (!alreadyMigrated(session.userId)) void localData().then((d) => setPendingLocal(d.length ? d : null)).catch(() => undefined);
    }
  }, [store, session.mode, session.userId]);

  const runMigration = async () => {
    if (!pendingLocal) return;
    setMigrating(true);
    try {
      const r = await migrateToCloud(store, pendingLocal);
      markMigrated(session.userId);
      setPendingLocal(null);
      const [p, c, fav, w] = await Promise.all([store.getProfile(), store.listCustomFoods(), store.listFavorites(), store.listWeights()]);
      setProfile(p); setCustom(c); setFavorites(new Set(fav)); setWeights(w);
      await refreshDay();
      notify(`Data lokal dipindahkan: ${r.logs} catatan makan, ${r.water} catatan air, ${r.weights} berat badan`);
    } catch (e) {
      notify(`Gagal memindahkan data: ${(e as Error).message}`);
    } finally {
      setMigrating(false);
    }
  };
  const skipMigration = () => { markMigrated(session.userId); setPendingLocal(null); };
  const migrateBanner = pendingLocal && (
    <div className="migrate-banner">
      <span>📦 Ada data dari <b>mode lokal</b> di perangkat ini ({pendingLocal.reduce((n, d) => n + d.logs.length, 0)} catatan makan{pendingLocal.some((d) => d.profile) ? ', profil & target' : ''}). Pindahkan ke akunmu supaya tersimpan di server?</span>
      <div className="row wrap">
        <button className="btn primary" disabled={migrating} onClick={() => void runMigration()}>{migrating ? 'Memindahkan…' : 'Pindahkan ke akun'}</button>
        <button className="btn ghost" disabled={migrating} onClick={skipMigration}>Abaikan</button>
      </div>
    </div>
  );

  const refreshDay = useCallback(async () => {
    try {
      const [l, w, recent] = await Promise.all([
        store.listLogs(date, date),
        store.listWater(date, date),
        store.listLogs(addDays(todayStr(), -14), todayStr()),
      ]);
      setLogs(l);
      setWater(w);
      const seen: string[] = [];
      for (const e of [...recent].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) if (!seen.includes(e.foodId)) seen.push(e.foodId);
      setRecentIds(seen.slice(0, 40));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [store, date]);

  useEffect(() => { void refreshDay(); }, [refreshDay]);

  const foods = useMemo(() => {
    if (!baseFoods) return [];
    const ids = new Set(custom.map((f) => f.id));
    return [...custom, ...community.filter((f) => !ids.has(f.id)), ...baseFoods];
  }, [baseFoods, custom, community]);
  const index = useMemo(() => buildIndex(foods), [foods]);

  if (error) return <Splash openDevice={openDevice} text="Data akun belum bisa dimuat. Coba muat ulang atau buka catatan perangkat." />;
  if (profile === undefined || baseFoods === null) return <Splash openDevice={openDevice} text="Menyiapkan database makanan…" />;
  if (profile === null && pendingLocal?.some((d) => d.profile)) {
    return <div className="page migrate-page"><div className="brand big">takaran<span>.</span></div>{migrateBanner}</div>;
  }
  if (profile === null) {
    return <Onboarding initialName={session.email.split('@')[0] ?? ''} onDone={async (p) => { await store.saveProfile(p); setProfile(p); }} />;
  }

  const plan = computePlan(profile);
  const api: AppApi = {
    store, session, profile, plan, foods, index, date, setDate, logs, water, weights, favorites, recentIds,
    saveLog: async (e) => { await store.saveLog(e); await refreshDay(); },
    deleteLog: async (e) => {
      await store.deleteLog(e.id);
      await refreshDay();
      notify(`${e.name} dihapus`, () => { void store.saveLog(e).then(refreshDay); setToast(null); });
    },
    addWater: async (ml) => {
      await store.addWater({ id: uid(), date, ml, at: new Date().toISOString() });
      await refreshDay();
    },
    deleteWater: async (id) => { await store.deleteWater(id); await refreshDay(); },
    addWeight: async (kg) => {
      await store.addWeight({ id: uid(), date: todayStr(), kg });
      setWeights(await store.listWeights());
      const next = { ...profile, weightKg: kg };
      await store.saveProfile(next);
      setProfile(next);
    },
    saveProfile: async (p) => { await store.saveProfile(p); setProfile(p); notify('Profil & target disimpan'); },
    saveCustomFood: async (f) => { await store.saveCustomFood(f); setCustom(await store.listCustomFoods()); },
    canShare: session.mode === 'cloud',
    toggleFavorite: async (id) => {
      const on = !favorites.has(id);
      await store.setFavorite(id, on);
      const s = new Set(favorites);
      if (on) s.add(id); else s.delete(id);
      setFavorites(s);
    },
    go: setTab,
    logFor: (slot) => { setTab('catat'); setSlotHint(slot); },
    slotHint,
    notify,
    signOut,
  };

  return (
    <div className={`app nexus-app nexus-${tab} quantum-app quantum-${atmosphere}`}>
      <aside className="sidebar">
        <div className="brand nexus-brand"><img src="/nexus/brand.webp" alt="TAKARAN NEXUS" /><small>AI Nutrition Operating System</small></div>
        <nav>
          {TABS.map((t) => (
            <button key={t.id} className={`nav-item ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'page' : undefined}>
              <span className="nav-icon"><NexusIcon tab={t.id} active={tab === t.id} /></span>{t.label}
            </button>
          ))}
        </nav>
        <div className="side-foot">
          <div className="muted small">{session.mode === 'cloud' ? `Masuk sebagai ${session.email}` : 'Mode lokal · data di perangkat ini'}</div>
        </div>
      </aside>
      <main className="content">
        {migrateBanner}
        {(tab === 'air' || tab === 'rekomendasi') && (
          <button className="back-link" onClick={() => setTab('beranda')}>‹ Beranda</button>
        )}
        {tab === 'beranda' && <Home api={api} />}
        {tab === 'catat' && <LogFood api={api} />}
        {tab === 'harian' && <Diary api={api} />}
        {tab === 'rekomendasi' && <Recs api={api} />}
        {tab === 'air' && <Water api={api} />}
        {tab === 'puasa' && <FastingPage api={api} />}
        {tab === 'profil' && <ProfilePage api={api} />}
      </main>
      <nav className="bottom-nav">
        {MOBILE_TABS.map((t) => t.fab ? (
          <button key={t.id} className={`fab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)} aria-label={t.label}>
            <span>+</span>
          </button>
        ) : (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)} aria-label={t.label} aria-current={tab === t.id ? 'page' : undefined}>
            <span><NexusIcon tab={t.id} active={tab === t.id} /></span>
            <small>{t.label}</small>
          </button>
        ))}
      </nav>
      <div className="quantum-quick">
        {quickOpen && <div id="quantum-action-menu" className="quantum-action-menu" role="group" aria-label="Akses cepat">
          {TABS.map(t => <button key={t.id} onClick={() => setTab(t.id)}><NexusIcon tab={t.id} active={tab === t.id} />{t.label}</button>)}
        </div>}
        <button ref={quickToggle} className="quantum-quick-toggle" aria-label={quickOpen ? 'Tutup akses cepat' : 'Buka akses cepat'} aria-expanded={quickOpen} aria-controls={quickOpen ? 'quantum-action-menu' : undefined} onClick={() => setQuickOpen(open => !open)}>{quickOpen ? '×' : '+'}</button>
      </div>
      <Toast text={toast?.text ?? null} onUndo={toast?.undo} />
    </div>
  );
}

function getAtmosphere() {
  const hour = new Date().getHours();
  return hour >= 5 && hour < 10 ? 'morning' : hour >= 10 && hour < 16 ? 'day' : hour >= 16 && hour < 19 ? 'sunset' : 'night';
}
