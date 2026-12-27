/**
 * Rekomendasi menu per waktu makan.
 *
 * Perbaikan dibanding NOURISH:
 *  1. Anggaran kalori dihitung PER WAKTU MAKAN dari sisa kalori hari ini,
 *     dibagi ke waktu makan yang belum lewat (bukan dari target total).
 *  2. Porsi makanan per-gram diskalakan (½–1½ porsi) supaya pas anggaran.
 *  3. Skor memperhitungkan profil pekerjaan (tempat makan yang realistis),
 *     tujuan (protein padat untuk diet, energi cukup untuk bulking),
 *     kualitas data, dan menu yang baru saja dimakan.
 *  4. Mode "Masak" menyusun piring dari makanan inti (nasi + lauk + sayur)
 *     dengan takaran rumah tangga, bukan hanya daftar bahan mentah.
 *  5. Pilihan berganti tiap jam secara deterministik (sama di semua perangkat
 *     pada jam yang sama), tanpa server dan tanpa biaya.
 */
import type { LogEntry, MealSlot } from '../data/types';
import { MEAL_SLOTS, slotForHour } from '../data/types';
import { type Food, type Nutrients, type Slot, type Venue, addN, looksNonHalal, completeNutrientsFor, ZERO } from './foods';
import type { Persona, Plan, Profile } from './metabolic';

export interface Suggestion {
  key: string;
  title: string;
  subtitle: string;
  venue: Venue | 'racik';
  items: { food: Food; amount: number; label: string }[];
  total: Nutrients;
}

export interface SlotRecommendation {
  slot: MealSlot;
  label: string;
  state: 'lewat' | 'sekarang' | 'nanti' | 'tercatat';
  budgetKcal: number;
  suggestions: Suggestion[];
}

export const VENUE_WEIGHT: Record<Persona, Record<Venue, number>> = {
  kantoran: { merchant: 0.85, warteg: 1, padang: 0.8, umum: 0.9, kakilima: 0.75, kemasan: 0.4, masak: 0.4 },
  lapangan: { merchant: 0.3, warteg: 1, padang: 1, umum: 0.95, kakilima: 0.9, kemasan: 0.4, masak: 0.4 },
  pelajar: { merchant: 0.45, warteg: 0.95, padang: 0.6, umum: 0.85, kakilima: 1, kemasan: 0.5, masak: 0.4 },
  guru: { merchant: 0.5, warteg: 0.9, padang: 0.7, umum: 1, kakilima: 0.85, kemasan: 0.4, masak: 0.6 },
  bos: { merchant: 1, warteg: 0.3, padang: 0.65, umum: 0.55, kakilima: 0.3, kemasan: 0.35, masak: 0.4 },
  lainnya: { merchant: 0.8, warteg: 0.9, padang: 0.8, umum: 0.9, kakilima: 0.85, kemasan: 0.4, masak: 0.5 },
};

const FOOD_SLOT: Record<MealSlot, Slot> = {
  sarapan: 'sarapan',
  snack_pagi: 'snack',
  siang: 'utama',
  snack_sore: 'snack',
  malam: 'utama',
};

/** FNV-1a: hash deterministik untuk rotasi. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function seededPick<T>(arr: T[], n: number, seed: string, keyOf: (t: T) => string): T[] {
  // Urutkan berdasarkan hash(seed + kunci) tapi tetap condong ke peringkat atas.
  const ranked = arr.map((t, i) => ({ t, r: (hash(`${seed}|${keyOf(t)}`) % 1000) / 1000 + i / arr.length }));
  ranked.sort((a, b) => a.r - b.r);
  return ranked.slice(0, n).map((x) => x.t);
}

/** Pembagian sisa kalori ke waktu makan yang belum lewat dan belum tercatat. */
export function slotBudgets(plan: Plan, logs: LogEntry[], hour: number): Record<MealSlot, { budget: number; state: SlotRecommendation['state'] }> {
  const eaten = logs.reduce((s, l) => s + l.kcal, 0);
  const remaining = Math.max(0, plan.targetKcal - eaten);
  const current = slotForHour(hour);
  const currentIdx = MEAL_SLOTS.findIndex((s) => s.id === current);
  const logged = new Set(logs.map((l) => l.slot));
  const open = MEAL_SLOTS.filter((s, i) => i >= currentIdx && !logged.has(s.id));
  const shareSum = open.reduce((s, x) => s + x.share, 0);
  const out = {} as Record<MealSlot, { budget: number; state: SlotRecommendation['state'] }>;
  MEAL_SLOTS.forEach((s, i) => {
    const state: SlotRecommendation['state'] = logged.has(s.id) ? 'tercatat' : i < currentIdx ? 'lewat' : i === currentIdx ? 'sekarang' : 'nanti';
    const budget = open.includes(s) && shareSum > 0 ? (remaining * s.share) / shareSum : plan.targetKcal * s.share;
    out[s.id] = { budget: Math.round(budget), state };
  });
  return out;
}

/** Merek impor yang ada di data Open Food Facts tapi jarang ditemui di minimarket Indonesia. */
const FOREIGN_BRANDS = /\b(quest|chobani|oikos|fage|fulfil|yava|clif|kind bar|premier protein|siggi|skyr|ehrmann|muller|müller|arla|danone us|trader joe|kirkland|great value|tesco|sainsbury|m&s|carrefour|lidl|aldi|nature valley|pure protein|barebells|grenade|myprotein)\b/i;

interface Ctx {
  profile: Profile;
  plan: Plan;
  recent: Set<string>;
}

function eligible(f: Food, slot: MealSlot, ctx: Ctx): boolean {
  if (f.kcal === null || f.p === null || f.c === null || f.f === null) return false;
  if (!(f.rec || f.core)) return false;
  if (f.conf === 'E' || f.conf === 'AI' || f.conf === null) return false;
  if (!f.s.includes(FOOD_SLOT[slot])) return false;
  const main = slot === 'siang' || slot === 'malam' || slot === 'sarapan';
  if (main && f.d) return false;
  if (f.v === 'masak' && !f.core) return false; // bahan mentah tidak ditawarkan sendirian
  // Menu gerai per-gram tanpa berat porsi resmi: porsi tebakan = angka palsu. Jangan direkomendasikan.
  if (f.v === 'merchant' && f.b !== 'porsi' && f.se) return false;
  if (ctx.profile.halalOnly && looksNonHalal(f)) return false;
  if (f.v === 'kemasan' && FOREIGN_BRANDS.test(`${f.m ?? ''} ${f.n}`)) return false; // jarang dijual di Indonesia
  if (ctx.profile.prefer === 'beli' && f.v === 'masak') return false;
  if (ctx.profile.prefer === 'masak') return false; // mode masak memakai racikan
  return true;
}

function fitAmount(f: Food, budget: number, allowDouble: boolean): { amount: number; label: string } | null {
  const fixed = f.b === 'porsi' || f.v === 'merchant' || f.v === 'kemasan';
  if (fixed) {
    // Porsi gerai/kemasan tidak bisa "dikurangi 25%": tawarkan 1 porsi (atau 2 saat bulking).
    const base = f.b === 'porsi' ? 1 : (f.sg ?? 100);
    const one = completeNutrientsFor(f, base)?.kcal;
    if (!one) return null;
    if (one > budget * 1.25 || one < budget * 0.35) return null;
    if (allowDouble && one * 2 <= budget * 1.1) return { amount: base * 2, label: `2 × ${f.sl}` };
    return { amount: base, label: f.sl };
  }
  const base = f.u?.[0]?.g ?? f.sg ?? 100;
  const perBase = completeNutrientsFor(f, base)?.kcal ?? 0;
  if (perBase <= 0) return null;
  let k = Math.round((budget / perBase) * 4) / 4;
  k = Math.min(f.core ? 2 : 1.5, Math.max(0.5, k));
  const amount = Math.round(base * k);
  const frac: Record<number, string> = { 0.5: '½', 0.75: '¾', 1.25: '1¼', 1.5: '1½', 1.75: '1¾', 2: '2' };
  const unit = (f.u?.[0]?.l ?? f.sl).replace(/\s*\(.*\)$/, '');
  const label = k === 1 ? (f.u?.[0]?.l ?? f.sl) : `${amount} ${f.b} (${frac[k] ?? k.toLocaleString('id-ID')} × ${unit})`;
  return { amount, label };
}

function score(f: Food, n: Nutrients, budget: number, ctx: Ctx): number {
  const fit = 1 - Math.min(1, Math.abs(n.kcal - budget) / Math.max(150, budget));
  const proteinRatio = n.kcal > 0 ? (n.p * 4) / n.kcal : 0; // porsi energi dari protein
  const fatRatio = n.kcal > 0 ? (n.f * 9) / n.kcal : 0;
  let s = fit * 50;
  if (ctx.profile.goal === 'diet') {
    s += Math.min(proteinRatio, 0.4) * 60;
    if (fatRatio > 0.45) s -= (fatRatio - 0.45) * 60;
  } else if (ctx.profile.goal === 'bulking') {
    s += Math.min(n.p, 40) * 0.5;
  } else {
    s += Math.min(proteinRatio, 0.3) * 40;
  }
  s += VENUE_WEIGHT[ctx.profile.persona][f.v] * 35;
  s += f.conf === 'A' ? 6 : f.conf === 'B' ? 4 : 0;
  if (ctx.recent.has(f.id)) s -= 25;
  if (f.d && n.c > 25 && n.p < 5) s -= 15; // minuman manis
  return s;
}

// ---------- Racikan "masak sendiri" dari makanan inti ----------

type Combo = { title: string; parts: [string, number][] };
const COMBOS: Record<Slot, Combo[]> = {
  sarapan: [
    { title: 'Oat susu pisang', parts: [['core-oat', 40], ['core-susu-lowfat', 200], ['core-pisang', 100]] },
    { title: 'Roti gandum telur', parts: [['core-roti-gandum', 60], ['core-telur-rebus', 100]] },
    { title: 'Nasi telur dadar', parts: [['core-nasi-putih', 100], ['core-telur-dadar', 60], ['core-sayur-bening', 150]] },
    { title: 'Ubi rebus & telur', parts: [['core-ubi-rebus', 130], ['core-telur-rebus', 50], ['core-kopi-hitam', 200]] },
    { title: 'Nasi merah tempe', parts: [['core-nasi-merah', 100], ['core-tempe', 50], ['core-telur-rebus', 50]] },
  ],
  snack: [
    { title: 'Pisang', parts: [['core-pisang', 100]] },
    { title: 'Apel', parts: [['core-apel', 150]] },
    { title: 'Telur rebus', parts: [['core-telur-rebus', 100]] },
    { title: 'Almond segenggam', parts: [['core-almond', 28]] },
    { title: 'Pepaya', parts: [['core-pepaya', 150]] },
    { title: 'Whey + susu', parts: [['core-whey', 30], ['core-susu-lowfat', 200]] },
    { title: 'Jagung rebus', parts: [['core-jagung-rebus', 100]] },
  ],
  utama: [
    { title: 'Nasi, dada ayam, brokoli', parts: [['core-nasi-putih', 150], ['core-dada-ayam', 100], ['core-brokoli', 80]] },
    { title: 'Nasi merah, ikan nila, sayur bening', parts: [['core-nasi-merah', 150], ['core-ikan-nila', 150], ['core-sayur-bening', 150]] },
    { title: 'Nasi, tempe, tahu, sayur bening', parts: [['core-nasi-putih', 150], ['core-tempe', 50], ['core-tahu-putih', 100], ['core-sayur-bening', 150]] },
    { title: 'Kentang, dada ayam, brokoli', parts: [['core-kentang-rebus', 200], ['core-dada-ayam', 120], ['core-brokoli', 80]] },
    { title: 'Nasi, daging sapi, sayur', parts: [['core-nasi-putih', 150], ['core-daging-sapi', 75], ['core-sayur-bening', 150]] },
    { title: 'Nasi, telur dadar, tempe', parts: [['core-nasi-putih', 150], ['core-telur-dadar', 60], ['core-tempe', 50]] },
  ],
};

function buildCombos(slot: MealSlot, budget: number, byId: Map<string, Food>): Suggestion[] {
  const out: Suggestion[] = [];
  for (const combo of COMBOS[FOOD_SLOT[slot]]) {
    const parts = combo.parts.map(([id, g]) => ({ food: byId.get(id), g })).filter((x): x is { food: Food; g: number } => !!x.food);
    if (parts.length !== combo.parts.length || parts.some(x => !completeNutrientsFor(x.food, x.g))) continue;
    const baseKcal = parts.reduce((s, x) => s + completeNutrientsFor(x.food, x.g)!.kcal, 0);
    // Skala karbohidrat/pokok dulu agar protein tetap.
    let k = Math.round((budget / baseKcal) * 4) / 4;
    k = Math.min(2, Math.max(0.5, k));
    const items = parts.map((x, i) => {
      const scale = i === 0 || parts.length === 1 ? k : Math.min(1.5, Math.max(1, k));
      const amount = Math.round(x.g * scale);
      return { food: x.food, amount, label: `${amount} ${x.food.b}` };
    });
    const total = items.reduce((t, it) => addN(t, completeNutrientsFor(it.food, it.amount)!), ZERO);
    out.push({
      key: `combo:${combo.title}`,
      title: combo.title,
      subtitle: items.map((it) => `${it.food.n.split(' (')[0]} ${it.label}`).join(' · '),
      venue: 'racik',
      items,
      total,
    });
  }
  return out;
}

export interface RecommendInput {
  foods: Food[];
  profile: Profile;
  plan: Plan;
  todayLogs: LogEntry[];
  recentFoodIds: string[];
  now: Date;
  seed: string;
  perSlot?: number;
}

export function recommend(input: RecommendInput): SlotRecommendation[] {
  const { foods, profile, plan, todayLogs, now, seed } = input;
  const perSlot = input.perSlot ?? 3;
  const ctx: Ctx = { profile, plan, recent: new Set(input.recentFoodIds) };
  const byId = new Map(foods.filter((f) => f.core).map((f) => [f.id, f]));
  const budgets = slotBudgets(plan, todayLogs, now.getHours());
  const hourKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`;

  return MEAL_SLOTS.map((s) => {
    const { budget, state } = budgets[s.id];
    const target = Math.max(80, budget);
    const cand: { sug: Suggestion; score: number }[] = [];

    if (profile.prefer !== 'beli') {
      for (const sug of buildCombos(s.id, target, byId)) {
        const fit = 1 - Math.min(1, Math.abs(sug.total.kcal - target) / Math.max(150, target));
        const pr = sug.total.kcal > 0 ? (sug.total.p * 4) / sug.total.kcal : 0;
        const bonus = profile.prefer === 'masak' ? 30 : VENUE_WEIGHT[profile.persona].masak * 20;
        cand.push({ sug, score: fit * 50 + Math.min(pr, 0.4) * 50 + bonus });
      }
    }
    if (profile.prefer !== 'masak') {
      for (const f of foods) {
        if (!eligible(f, s.id, ctx)) continue;
        const a = fitAmount(f, target, profile.goal === 'bulking' && (s.id === 'siang' || s.id === 'malam'));
        if (!a) continue;
        const n = completeNutrientsFor(f, a.amount);
        if (!n) continue;
        cand.push({
          score: score(f, n, target, ctx),
          sug: {
            key: f.id,
            title: f.n,
            subtitle: [f.m, a.label].filter(Boolean).join(' · '),
            venue: f.v,
            items: [{ food: f, amount: a.amount, label: a.label }],
            total: n,
          },
        });
      }
    }
    cand.sort((a, b) => b.score - a.score);
    // Ambil kandidat terbaik lalu rotasi per jam; jaga keragaman nama/merek.
    const pool: Suggestion[] = [];
    const seenNames = new Set<string>();
    for (const c of cand) {
      const nm = c.sug.title.toLowerCase().split(/[ ·(]/)[0] + '|' + (c.sug.items[0]?.food.m ?? '');
      if (seenNames.has(nm)) continue;
      seenNames.add(nm);
      pool.push(c.sug);
      if (pool.length >= 24) break;
    }
    const ordered = seededPick(pool, pool.length, `${seed}|${hourKey}|${s.id}`, (x) => x.key);
    const suggestions: Suggestion[] = [];
    const venues = new Map<string, number>();
    for (const x of ordered) {
      const used = venues.get(x.venue) ?? 0;
      if ((x.venue === 'kemasan' || x.venue === 'racik') && used >= 1 && profile.prefer !== 'masak') continue;
      if (used >= 2) continue; // campur tempat makan
      venues.set(x.venue, used + 1);
      suggestions.push(x);
      if (suggestions.length >= perSlot) break;
    }
    for (const x of ordered) {
      if (suggestions.length >= perSlot) break;
      if (!suggestions.includes(x)) suggestions.push(x);
    }
    return { slot: s.id, label: s.label, state, budgetKcal: budget, suggestions };
  });
}

/** Milidetik sampai rotasi berikutnya (awal jam berikutnya). */
export function msToNextRotation(now: Date): number {
  const next = new Date(now);
  next.setHours(now.getHours() + 1, 0, 0, 0);
  return next.getTime() - now.getTime();
}
